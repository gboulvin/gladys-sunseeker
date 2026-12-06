// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user in Gladys from the
// `config_schema` of `gladys-assistant-integration.json`. This module provides
// the defaults and normalizes the received object.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  // 'new' = wireless mowers (V, X, S series), 'old' = wired mowers.
  apptype: 'new',
  // Region of the account, wireless mowers only: 'EU' | 'US'.
  region: 'EU',
  // Seconds between two reads of a mower. Gladys polls at most once a minute:
  // slower intervals are applied by skipping polls (see src/service.js).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    email: typeof raw.email === 'string' ? raw.email.trim() : '',
    password: typeof raw.password === 'string' ? raw.password : '',
    apptype: raw.apptype === 'old' ? 'old' : 'new',
    region: raw.region === 'US' ? 'US' : 'EU',
    poll_frequency: Number.isFinite(poll) && poll >= 60 ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the account credentials are filled in. */
export function hasCredentials(config) {
  return Boolean(config.email && config.password);
}
