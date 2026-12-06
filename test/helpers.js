// Shared test fixtures: a fake Sunseeker client, no network.
export function fakeClient({ statuses = {}, mowers } = {}) {
  const sent = [];
  const calls = { status: 0 };
  const list = mowers ?? [{ sn: 'SN123', name: 'Garden', model: 'X3', legacy: false }];
  const client = {
    sent,
    calls,
    statuses,
    async listMowers() {
      return list.map((m) => ({ ...m }));
    },
    async getStatus(mower) {
      calls.status += 1;
      return client.statuses[mower.sn] ?? { battery: 80, status: 'charging' };
    },
    async sendCommand(mower, command) {
      sent.push({ sn: mower.sn, command });
    },
  };
  return client;
}
