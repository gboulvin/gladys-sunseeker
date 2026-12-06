import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { FEATURE, externalIds } from '../src/devices/mower.js';
import { PROBLEM_TRIGGER, STATUS_CHANGED_TRIGGER, createService } from '../src/service.js';
import { fakeClient } from './helpers.js';

const credentials = normalizeConfig({ email: 'a@b.c', password: 'pw' });

function setup(clientOptions) {
  const gladys = createFakeGladys();
  const client = fakeClient(clientOptions);
  const service = createService(gladys, { createClient: () => client });
  service.configure(credentials);
  return { gladys, client, service };
}

test('without credentials the service discovers nothing and refuses commands', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, { createClient: () => fakeClient() });
  service.configure(normalizeConfig());
  assert.equal(service.isConfigured(), false);
  assert.deepEqual(await service.discover(), []);
  await assert.rejects(service.testConnection(), /not configured/);
});

test('discovery builds one device per mower, with the full feature contract', async () => {
  const { gladys, service } = setup({
    mowers: [
      { sn: 'A', name: 'Front', model: 'X3', legacy: false },
      { sn: 'B', name: 'Back', model: 'S1', legacy: false },
    ],
  });
  const devices = await service.discover();
  assert.equal(devices.length, 2);
  assert.equal(devices[0].external_id, externalIds(gladys, 'A').device);
  for (const feature of devices[0].features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.name} lacks ${key}`);
    }
  }
  const keys = devices[0].features.map((f) => f.external_id.split(':').pop());
  assert.deepEqual(keys, Object.values(FEATURE));
  // The fake Gladys validates the payload on publication.
  await gladys.publishDiscoveredDevices(devices);
});

test('a refresh publishes battery and status, and fires no event on the first read', async () => {
  const { gladys, service } = setup();
  const [mower] = [(await service.discover(), service.getMowers()[0])];
  await service.refreshMower(mower);
  const ids = externalIds(gladys, 'SN123');
  assert.equal(gladys.fake.lastState(ids.feature(FEATURE.BATTERY)), 80);
  assert.equal(gladys.fake.lastState(ids.feature(FEATURE.STATUS)), 'charging');
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a status change fires mower_status_changed, a problem fires mower_problem too', async () => {
  const { gladys, client, service } = setup();
  await service.discover();
  const mower = service.getMowers()[0];
  await service.refreshMower(mower);

  client.statuses.SN123 = { battery: 60, status: 'working' };
  await service.refreshMower(mower);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [STATUS_CHANGED_TRIGGER],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.previous_status, 'charging');
  assert.equal(gladys.fake.sceneEvents[0].data.status, 'working');

  client.statuses.SN123 = { battery: 59, status: 'stuck' };
  await service.refreshMower(mower);
  assert.deepEqual(
    gladys.fake.sceneEvents.slice(1).map((e) => e.key),
    [STATUS_CHANGED_TRIGGER, PROBLEM_TRIGGER],
  );

  await service.refreshMower(mower); // unchanged: nothing new
  assert.equal(gladys.fake.sceneEvents.length, 3);
});

test('a mower without a battery reading publishes no battery state', async () => {
  const { gladys, client, service } = setup();
  client.statuses.SN123 = { battery: null, status: 'idle' };
  await service.discover();
  await service.refreshMower(service.getMowers()[0]);
  const ids = externalIds(gladys, 'SN123');
  assert.equal(gladys.fake.lastState(ids.feature(FEATURE.BATTERY)), undefined);
});

test('the poll reads at the interval of the config and skips in between', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const { gladys, client, service } = setup();
  const device = { external_id: externalIds(gladys, 'SN123').device };
  assert.equal(await service.poll(device), true);
  t.mock.timers.tick(60_000);
  assert.equal(await service.poll(device), false, 'one minute: not due (300 s interval)');
  t.mock.timers.tick(240_000);
  assert.equal(await service.poll(device), true);
  assert.equal(client.calls.status, 2);
});

test('polling an unknown device does nothing', async () => {
  const { service } = setup();
  assert.equal(await service.poll({ external_id: 'ext:x:mower:nope' }), false);
});

test('commands reach the cloud client, an unknown mower is refused', async () => {
  const { gladys, client, service } = setup();
  await service.sendCommand(externalIds(gladys, 'SN123').device, 'start');
  assert.deepEqual(client.sent, [{ sn: 'SN123', command: 'start' }]);
  await assert.rejects(service.sendCommand('ext:x:mower:nope', 'start'), /Unknown mower/);
});

test('refreshAll survives a failing mower', async () => {
  const { service, client } = setup();
  client.getStatus = async () => {
    throw new Error('cloud down');
  };
  await service.refreshAll();
});
