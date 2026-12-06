import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDecipheriv } from 'node:crypto';
import {
  COMMANDS,
  STATUSES,
  createSunseekerClient,
  encryptPassword,
  modeToStatus,
} from '../src/sunseeker.js';

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

// Fake cloud: records the requests, answers by path.
function fakeFetch(routes) {
  const requests = [];
  const fetch = async (url, init) => {
    const { pathname } = new URL(url);
    requests.push({ url, pathname, ...init, parsed: init.body && safeParse(init.body) });
    const route = routes[pathname];
    return route ? route(init) : json({}, 404);
  };
  return { fetch, requests };
}
const safeParse = (body) => {
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
};
const login = () => json({ access_token: 'tok', user_id: 42, expires_in: 3600 });

const settings = { email: 'a@b.c', password: 'secret', apptype: 'new', region: 'EU' };

test('every status key is unique and the modes map to known statuses', () => {
  assert.equal(new Set(STATUSES).size, STATUSES.length);
  for (let mode = 0; mode <= 20; mode += 1) {
    assert.ok(STATUSES.includes(modeToStatus(mode)));
  }
  assert.equal(modeToStatus(2), 'working');
  assert.equal(modeToStatus(7), 'returning');
  assert.equal(modeToStatus(9), 'charging');
  assert.equal(modeToStatus(99), 'idle');
});

test('legacy modes: offline flag, mapping and error fallback', () => {
  assert.equal(modeToStatus(1, { legacy: true, online: 1 }), 'working');
  assert.equal(modeToStatus(1, { legacy: true, online: '0' }), 'offline');
  assert.equal(modeToStatus(9, { legacy: true, online: 1 }), 'error');
});

test('the password is encrypted the way the app does (AES-128-CBC)', () => {
  const key = Buffer.from('pigxpigxpigxpigx');
  const decipher = createDecipheriv('aes-128-cbc', key, key);
  const plain = Buffer.concat([
    decipher.update(Buffer.from(encryptPassword('s3cret!'), 'base64')),
    decipher.final(),
  ]).toString();
  assert.equal(plain, 's3cret!');
});

test('login, mower list and status on the EU wireless cloud', async () => {
  const { fetch, requests } = fakeFetch({
    '/api/auth/oauth/token': login,
    '/api/app_wireless_mower/device-user/getCustomDevice': () =>
      json({ code: 0, data: [{ deviceSn: 'SN1', deviceName: 'Lawn', modelName: 'X3' }] }),
    '/api/app_wireless_mower/device/getBysn': () =>
      json({ data: { electricity: 71.6, workStatusCode: 2, onlineFlag: 1 } }),
  });
  const client = createSunseekerClient(settings, { fetch });
  const [mower] = await client.listMowers();
  assert.deepEqual(mower, {
    sn: 'SN1',
    name: 'Lawn',
    model: 'X3',
    legacy: false,
    firmware: undefined,
  });
  assert.deepEqual(await client.getStatus(mower), { battery: 72, status: 'working' });

  assert.match(requests[0].url, /^https:\/\/wirefree-specific\.sk-robot\.com\/api\/auth/);
  assert.equal(requests[0].parsed.grant_type, 'password');
  assert.notEqual(requests[0].parsed.password, 'secret', 'the password is not sent in clear');
  assert.equal(requests[1].headers.Authorization, 'bearer tok');
});

test('the US region uses the US cloud, the wired app the old server', async () => {
  const seen = [];
  const fetch = async (url) => {
    seen.push(url);
    return json({ access_token: 't' });
  };
  await createSunseekerClient({ ...settings, region: 'US' }, { fetch }).login();
  await createSunseekerClient({ ...settings, apptype: 'old' }, { fetch }).login();
  assert.match(seen[0], /wirefree-specific-us\.sk-robot\.com/);
  assert.match(seen[1], /^https:\/\/server\.sk-robot\.com\/api\/auth\/oauth\/token$/);
});

test('a refused login throws a message without the credentials', async () => {
  const { fetch } = fakeFetch({ '/api/auth/oauth/token': () => json({ error: 'bad' }, 400) });
  await assert.rejects(createSunseekerClient(settings, { fetch }).login(), (err) => {
    assert.match(err.message, /login refused/);
    assert.ok(!err.message.includes('secret') && !err.message.includes('a@b.c'));
    return true;
  });
});

test('a 401 triggers one fresh login and a retry', async () => {
  let logins = 0;
  let calls = 0;
  const { fetch } = fakeFetch({
    '/api/auth/oauth/token': () => {
      logins += 1;
      return login();
    },
    '/api/app_wireless_mower/device/getBysn': () => {
      calls += 1;
      return calls === 1 ? json({}, 401) : json({ data: { electricity: 50, workStatusCode: 9 } });
    },
  });
  const client = createSunseekerClient(settings, { fetch });
  const status = await client.getStatus({ sn: 'SN1', legacy: false });
  assert.equal(status.status, 'charging');
  assert.equal(logins, 2);
});

test('an expired token is renewed before the next call', async () => {
  let logins = 0;
  let clock = 0;
  const { fetch } = fakeFetch({
    '/api/auth/oauth/token': () => {
      logins += 1;
      return login();
    },
    '/api/app_wireless_mower/device/getBysn': () => json({ data: { electricity: 1 } }),
  });
  const client = createSunseekerClient(settings, { fetch, now: () => clock });
  await client.getStatus({ sn: 'S', legacy: false });
  clock += 3_600_000;
  await client.getStatus({ sn: 'S', legacy: false });
  assert.equal(logins, 2);
});

test('commands carry the cmd and id of the wireless app, with the user id', async () => {
  const { fetch, requests } = fakeFetch({
    '/api/auth/oauth/token': login,
    '/api/iot_mower/wireless/device/action': () => json({ ok: true }),
  });
  const client = createSunseekerClient(settings, { fetch });
  const mower = { sn: 'SN1', legacy: false };
  await client.sendCommand(mower, COMMANDS.START);
  await client.sendCommand(mower, COMMANDS.PAUSE);
  await client.sendCommand(mower, COMMANDS.HOME);
  const bodies = requests.filter((r) => r.method === 'POST' && r.pathname.endsWith('/action'));
  assert.deepEqual(
    bodies.map((r) => r.parsed.cmd),
    ['start', 'pause', 'start_find_charger'],
  );
  assert.equal(bodies[0].parsed.appId, 42);
  assert.equal(bodies[0].parsed.deviceSn, 'SN1');
});

test('the wired app sends a bare mode, and a refusal is reported', async () => {
  const { fetch, requests } = fakeFetch({
    '/api/auth/oauth/token': login,
    '/api/app_mower/device/setWorkStatus': () => json({ ok: false, msg: 'busy' }),
  });
  const client = createSunseekerClient({ ...settings, apptype: 'old' }, { fetch });
  await assert.rejects(client.sendCommand({ sn: 'W1', legacy: true }, COMMANDS.HOME), /busy/);
  assert.equal(requests.at(-1).parsed.mode, 2);
});

test('an unknown command is refused', async () => {
  const client = createSunseekerClient(settings, { fetch: async () => json({}) });
  await assert.rejects(client.sendCommand({ sn: 'x' }, 'explode'), /Unknown command/);
});
