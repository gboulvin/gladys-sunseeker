import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { externalIds } from '../src/devices/mower.js';
import { createService } from '../src/service.js';
import { MOWER_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { fakeClient } from './helpers.js';

const widget = WIDGETS[MOWER_WIDGET];

function setup() {
  const gladys = createFakeGladys();
  const client = fakeClient();
  const service = createService(gladys, { createClient: () => client });
  service.configure(normalizeConfig({ email: 'a@b.c', password: 'pw' }));
  return { gladys, service, client };
}

test('the widget content is valid and shows the mower', async () => {
  const { gladys, service } = setup();
  await service.discover();
  await service.refreshMower(service.getMowers()[0]);
  const content = await widget.get(service, gladys, { settings: {} });
  assert.deepEqual(validateWidgetContent(content), []);
  const tile = content.components.find((c) => c.device_feature);
  assert.equal(tile.device_feature, externalIds(gladys, 'SN123').feature('battery'));
  const buttons = content.components.filter((c) => c.type === 'button');
  assert.deepEqual(
    buttons.map((b) => b.action.key),
    ['start', 'pause', 'home'],
  );
});

test('the widget honours the chosen device and the empty state is valid', async () => {
  const { gladys, service } = setup();
  const device = externalIds(gladys, 'SN123').device;
  const content = await widget.get(service, gladys, { settings: { device } });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'button'));

  const empty = createService(gladys, { createClient: () => fakeClient() });
  empty.configure(normalizeConfig());
  const emptyContent = await widget.get(empty, gladys, { settings: {} });
  assert.deepEqual(validateWidgetContent(emptyContent), []);
});

test('the buttons send the commands', async () => {
  const { gladys, service, client } = setup();
  const params = { device: externalIds(gladys, 'SN123').device };
  for (const actionKey of ['start', 'pause', 'home']) {
    const toast = await widget.action(service, gladys, { actionKey, params });
    assert.ok(toast.en);
  }
  assert.deepEqual(
    client.sent.map((s) => s.command),
    ['start', 'pause', 'home'],
  );
  await assert.rejects(widget.action(service, gladys, { actionKey: 'nope', params }));
});

test('refreshWidgets nudges every widget', () => {
  const nudged = [];
  refreshWidgets({ requestWidgetRefresh: (key) => nudged.push(key) });
  assert.deepEqual(nudged, [MOWER_WIDGET]);
});
