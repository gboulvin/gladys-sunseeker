import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { externalIds } from '../src/devices/mower.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { createService } from '../src/service.js';
import { fakeClient } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

function setup() {
  const gladys = createFakeGladys();
  const client = fakeClient();
  const service = createService(gladys, { createClient: () => client });
  service.configure(normalizeConfig({ email: 'a@b.c', password: 'pw' }));
  return { service, client, device: externalIds(gladys, 'SN123').device };
}

test('start, pause and return actions send the matching command', async () => {
  const { service, client, device } = setup();
  const outputs = [];
  for (const key of ['start_mowing', 'pause_mowing', 'return_to_base']) {
    outputs.push(await SCENE_ACTIONS[key](service, { fields: { device } }));
  }
  assert.deepEqual(
    client.sent.map((s) => s.command),
    ['start', 'pause', 'home'],
  );
  assert.deepEqual(outputs, [{ sent: true }, { sent: true }, { sent: true }]);
});

test('refresh_status outputs the fresh status and battery', async () => {
  const { service, device } = setup();
  assert.deepEqual(await SCENE_ACTIONS.refresh_status(service, { fields: { device } }), {
    status: 'charging',
    battery: 80,
  });
});

test('actions fail on an unknown mower or a refused command', async () => {
  const { service, client, device } = setup();
  await assert.rejects(SCENE_ACTIONS.start_mowing(service, { fields: { device: 'ext:x:y' } }));
  await assert.rejects(SCENE_ACTIONS.refresh_status(service, { fields: { device: 'ext:x:y' } }));
  client.sendCommand = async () => {
    throw new Error('refused');
  };
  await assert.rejects(SCENE_ACTIONS.start_mowing(service, { fields: { device } }), /refused/);
});

test('every output an action returns is declared in the manifest', async () => {
  const { service, device } = setup();
  for (const declaration of manifest.scene_actions) {
    const result = await SCENE_ACTIONS[declaration.key](service, { fields: { device } });
    const declared = declaration.outputs.map((o) => o.key);
    for (const key of Object.keys(result)) {
      assert.ok(declared.includes(key), `${declaration.key} returns undeclared "${key}"`);
    }
  }
});

test('trigger data only carries keys the triggers declare', async () => {
  const gladys = createFakeGladys();
  const client = fakeClient();
  const service = createService(gladys, { createClient: () => client });
  service.configure(normalizeConfig({ email: 'a@b.c', password: 'pw' }));
  await service.discover();
  const mower = service.getMowers()[0];
  await service.refreshMower(mower);
  client.statuses.SN123 = { battery: 5, status: 'error' };
  await service.refreshMower(mower);
  assert.equal(gladys.fake.sceneEvents.length, 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} would be dropped`);
      assert.notEqual(typeof value, 'object');
    }
    // A status filter must accept the status the trigger fires with.
    const options = trigger.fields.find((f) => f.key === 'status').options.map((o) => o.value);
    assert.ok(options.includes(data.status));
  }
});
