// -----------------------------------------------------------------------------
// Client of the Sunseeker cloud API (the one the Sunseeker mobile app uses).
//
// The endpoints and payloads are the ones documented by the community Home
// Assistant integration (https://github.com/Sdahl1234/Sunseeker-lawn-mower):
// Sunseeker publishes no official API. Everything goes through an injectable
// `fetch`, so the tests never touch the network.
//
// Never log the password, the tokens or the raw responses of the login.
// -----------------------------------------------------------------------------

import { createCipheriv } from 'node:crypto';

export const APP_TYPES = { NEW: 'new', OLD: 'old' };
export const REGIONS = { EU: 'EU', US: 'US' };

const URLS = {
  old: 'https://server.sk-robot.com/api',
  new_EU: 'https://wirefree-specific.sk-robot.com/api',
  new_US: 'https://wirefree-specific-us.sk-robot.com/api',
};

const CMD_PATH = '/iot_mower/wireless/device/';
const CMD_PATH_V1 = '/app_wirelessv1_mower/wirelessv1/device/';

// Constant of the Sunseeker app: it only obfuscates the password in transit.
const OAUTH_KEY = Buffer.from('pigxpigxpigxpigx');
const BASIC_AUTH = 'Basic YXBwOmFwcA==';
const REQUEST_TIMEOUT_MS = 15_000;

// Commands the integration can send, and what the cloud expects for each.
export const COMMANDS = {
  START: 'start',
  PAUSE: 'pause',
  HOME: 'home',
};

const NEW_APP_COMMANDS = {
  [COMMANDS.START]: { cmd: 'start', id: 'startWork', mode: 1 },
  [COMMANDS.PAUSE]: { cmd: 'pause', id: 'pauseWork', mode: 0 },
  [COMMANDS.HOME]: { cmd: 'start_find_charger', id: 'startFindCharger', mode: 2 },
};

// Status keys are forever (scenes store them): never rename one.
export const STATUSES = [
  'unknown',
  'idle',
  'working',
  'paused',
  'auto_mapping',
  'map_paused',
  'error',
  'returning',
  'return_paused',
  'charging',
  'charged',
  'remote_control',
  'sleeping',
  'offline',
  'continue_cutting',
  'locating',
  'updating',
  'stuck',
  'stopped',
  'edge_confirming',
  'pin_entry',
];

// `workStatusCode` of the wireless mowers.
const MODE_STATUS = [
  'unknown',
  'idle',
  'working',
  'paused',
  'auto_mapping',
  'map_paused',
  'error',
  'returning',
  'return_paused',
  'charging',
  'charged',
  'remote_control',
  'sleeping',
  'offline',
  'continue_cutting',
  'locating',
  'updating',
  'stuck',
  'stopped',
  'edge_confirming',
  'pin_entry',
];

// `workStatusCode` of the wired (old) mowers and of the V1 models.
const LEGACY_MODE_STATUS = {
  0: 'idle',
  1: 'working',
  2: 'returning',
  3: 'charging',
  5: 'pin_entry',
  6: 'updating',
  7: 'working',
};

/**
 * Translate the `workStatusCode` (and the online flag) into a status key.
 */
export function modeToStatus(mode, { legacy = false, online } = {}) {
  const code = Number(mode) || 0;
  if (legacy) {
    if (online === 0 || online === '0' || online === false) {
      return 'offline';
    }
    return LEGACY_MODE_STATUS[code] ?? 'error';
  }
  return MODE_STATUS[code] ?? 'idle';
}

/**
 * Encrypt the password the way the Sunseeker app does (AES-128-CBC, base64).
 */
export function encryptPassword(password) {
  const cipher = createCipheriv('aes-128-cbc', OAUTH_KEY, OAUTH_KEY);
  return Buffer.concat([cipher.update(password, 'utf8'), cipher.final()]).toString('base64');
}

export class SunseekerError extends Error {
  constructor(message, { status } = {}) {
    super(message);
    this.name = 'SunseekerError';
    this.status = status;
  }
}

/**
 * Create a client. `settings`: { email, password, apptype, region }.
 * `options.fetch` replaces the global fetch (tests); `options.now` the clock.
 */
export function createSunseekerClient(settings, { fetch = globalThis.fetch, now = Date.now } = {}) {
  const legacyApp = settings.apptype === APP_TYPES.OLD;
  const baseUrl = legacyApp
    ? URLS.old
    : URLS[`new_${settings.region === REGIONS.US ? 'US' : 'EU'}`];
  let session = null; // { accessToken, userId, expiresAt }

  async function request(method, path, { headers = {}, json, form, auth = true } = {}) {
    const finalHeaders = {
      'User-Agent': 'okhttp/4.8.1',
      'Accept-Language': 'en',
      ...headers,
    };
    if (auth) {
      finalHeaders.Authorization = `bearer ${session.accessToken}`;
    }
    let body;
    if (json !== undefined) {
      finalHeaders['Content-Type'] = 'application/json';
      body = JSON.stringify(json);
    } else if (form !== undefined) {
      finalHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
      body = new URLSearchParams(form).toString();
    }
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: finalHeaders,
      body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    let data = null;
    try {
      data = await response.json();
    } catch {
      // Not JSON: handled by the status check below.
    }
    return { response, data };
  }

  async function login() {
    const credentials = {
      grant_type: 'password',
      scope: 'server',
      username: settings.email,
    };
    let result;
    if (legacyApp) {
      result = await request('POST', '/auth/oauth/token', {
        auth: false,
        headers: { Authorization: BASIC_AUTH },
        form: { ...credentials, password: settings.password },
      });
    } else {
      const query = new URLSearchParams({
        ...credentials,
        password: encryptPassword(settings.password),
      });
      result = await request('POST', `/auth/oauth/token?${query}`, {
        auth: false,
        headers: { Authorization: BASIC_AUTH, version: '1.9.0', app: 'brand' },
        json: { ...credentials, password: encryptPassword(settings.password) },
      });
    }
    const { response, data } = result;
    if (!response.ok || !data?.access_token) {
      throw new SunseekerError('Sunseeker login refused: check the e-mail and the password.', {
        status: response.status,
      });
    }
    session = {
      accessToken: data.access_token,
      userId: data.user_id,
      expiresAt: now() + (Number(data.expires_in) || 3600) * 1000,
    };
  }

  // Log in again a minute before the token expires.
  async function ensureSession() {
    if (!session || now() >= session.expiresAt - 60_000) {
      await login();
    }
  }

  // Run an authenticated call; a refused token triggers one fresh login.
  async function call(method, path, options) {
    await ensureSession();
    let result = await request(method, path, options);
    if (result.response.status === 401) {
      await login();
      result = await request(method, path, options);
    }
    if (!result.response.ok) {
      throw new SunseekerError(`Sunseeker request failed (HTTP ${result.response.status}).`, {
        status: result.response.status,
      });
    }
    return result.data;
  }

  return {
    login,

    /** The mowers of the account: [{ sn, name, model, firmware }]. */
    async listMowers() {
      const path = legacyApp
        ? '/mower/device-user/list'
        : '/app_wireless_mower/device-user/getCustomDevice?all=true';
      const body = await call('GET', path);
      if (body?.code !== 0 || !Array.isArray(body.data)) {
        throw new SunseekerError('Sunseeker returned no mower list.');
      }
      return body.data
        .filter((item) => item.deviceSn)
        .map((item) => {
          const model = String(item.deviceModelName ?? item.modelName ?? '');
          return {
            sn: String(item.deviceSn),
            name: String(item.deviceName || model || item.deviceSn),
            model,
            legacy: legacyApp || /^V1/.test(String(item.modelName ?? model)),
            firmware: item.firmwareVersion ? String(item.firmwareVersion) : undefined,
          };
        });
    },

    /** Battery (%) and status key of one mower. */
    async getStatus(mower) {
      const path = legacyApp
        ? `/mower/device/getBysn?sn=${encodeURIComponent(mower.sn)}`
        : `/app_wireless_mower/device/getBysn?sn=${encodeURIComponent(mower.sn)}`;
      const body = await call('GET', path);
      const data = body?.data;
      if (!data) {
        throw new SunseekerError('Sunseeker returned no status for this mower.');
      }
      const battery = Number(data.electricity);
      return {
        battery: Number.isFinite(battery) ? Math.max(0, Math.min(100, Math.round(battery))) : null,
        status: modeToStatus(data.workStatusCode, {
          legacy: mower.legacy,
          online: data.onlineFlag,
        }),
      };
    },

    /** Send start / pause / home to one mower. */
    async sendCommand(mower, command) {
      const spec = NEW_APP_COMMANDS[command];
      if (!spec) {
        throw new SunseekerError(`Unknown command: ${command}`);
      }
      let path;
      let json;
      if (legacyApp) {
        // The wired mowers take a bare mode: 1 start, 0 pause, 2 home.
        path = '/app_mower/device/setWorkStatus';
        json = { deviceSn: mower.sn, mode: spec.mode };
      } else {
        path = `${mower.legacy ? CMD_PATH_V1 : CMD_PATH}action`;
        json = {
          cmd: spec.cmd,
          deviceSn: mower.sn,
          id: spec.id,
          method: 'action',
        };
      }
      await ensureSession();
      // The app id of the payload is the account user id.
      json.appId = session.userId;
      const body = await call('POST', path, { json });
      if (body?.ok === false) {
        throw new SunseekerError(`The mower refused the command: ${body.msg ?? 'unknown reason'}`);
      }
    },
  };
}
