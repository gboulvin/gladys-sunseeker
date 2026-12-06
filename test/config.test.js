import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, hasCredentials, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults without credentials', () => {
  const config = normalizeConfig();
  assert.equal(config.apptype, DEFAULT_CONFIG.apptype);
  assert.equal(config.region, 'EU');
  assert.equal(config.poll_frequency, 300);
  assert.equal(hasCredentials(config), false);
});

test('normalizeConfig keeps the user values and trims the e-mail', () => {
  const config = normalizeConfig({
    email: ' a@b.c ',
    password: 'pw',
    region: 'US',
    apptype: 'old',
  });
  assert.equal(config.email, 'a@b.c');
  assert.equal(config.region, 'US');
  assert.equal(config.apptype, 'old');
  assert.equal(hasCredentials(config), true);
});

test('normalizeConfig coerces and bounds the refresh interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 300);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 300);
});

test('an unknown region or app type falls back to the defaults', () => {
  const config = normalizeConfig({ region: 'XX', apptype: 'zzz' });
  assert.equal(config.region, 'EU');
  assert.equal(config.apptype, 'new');
});
