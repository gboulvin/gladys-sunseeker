import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { registerHandlers } from '../src/app.js';

test('a Gladys error right after the connection does not escape the connected listener', async () => {
  const gladys = createFakeGladys();
  registerHandlers(gladys);
  const read = gladys.getConfig.bind(gladys);
  let reads = 0;
  gladys.getConfig = async () => {
    reads += 1;
    if (reads > 1) throw new Error('GET /config failed (503)');
    return read();
  };
  await gladys.connect();
  assert.equal(reads, 2);
});

test('a refused connection status does not escape the connected listener', async (t) => {
  const gladys = createFakeGladys();
  registerHandlers(gladys);
  const status = t.mock.method(gladys, 'setConnectionStatus', async () => {
    throw new Error('POST /status failed (503)');
  });
  await gladys.connect();
  assert.equal(status.mock.callCount(), 1);
});
