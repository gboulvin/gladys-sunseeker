// -----------------------------------------------------------------------------
// The Sunseeker service: owns the cloud client and the list of mowers, and
// turns what the cloud says into Gladys states and scene events. index.js,
// the scene actions and the widget all go through it.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { hasCredentials } from './config.js';
import { createSunseekerClient } from './sunseeker.js';
import { FEATURE, buildDevice, externalIds } from './devices/mower.js';

const logger = createLogger({ name: 'service' });

// Scene trigger keys, as declared in the manifest `scene_triggers` field.
export const STATUS_CHANGED_TRIGGER = 'mower_status_changed';
export const PROBLEM_TRIGGER = 'mower_problem';
export const SCENE_TRIGGER_KEYS = [STATUS_CHANGED_TRIGGER, PROBLEM_TRIGGER];

// Statuses that need the owner's attention.
export const PROBLEM_STATUSES = ['error', 'stuck', 'offline'];

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;
const HEARTBEAT_MS = 30 * 60 * 1000;

export function createService(gladys, { createClient = createSunseekerClient } = {}) {
  let config = null;
  let client = null;
  const mowers = new Map(); // serial number -> { sn, name, model, legacy, status, battery }
  const lastReads = new Map();

  function requireClient() {
    if (!client) {
      throw new Error('Sunseeker is not configured: fill in the e-mail and the password.');
    }
    return client;
  }

  const service = {
    /** Apply a (new) configuration. */
    configure(newConfig) {
      config = newConfig;
      client = hasCredentials(config) ? createClient(config) : null;
      mowers.clear();
      lastReads.clear();
    },

    isConfigured: () => client !== null,

    /** Check the credentials and count the mowers (the "test" button). */
    async testConnection() {
      const found = await requireClient().listMowers();
      return found.length;
    },

    /** Ask the cloud for the mowers: the discovery payloads of Gladys. */
    async discover() {
      if (!client) {
        return [];
      }
      const found = await client.listMowers();
      for (const mower of found) {
        mowers.set(mower.sn, { ...mowers.get(mower.sn), ...mower });
      }
      return found.map((mower) => buildDevice(gladys, mower));
    },

    getMowers: () => [...mowers.values()],

    /** The mower behind a device external_id (discovers first when needed). */
    async findMower(deviceExternalId) {
      const lookup = () =>
        [...mowers.values()].find((m) => externalIds(gladys, m.sn).device === deviceExternalId);
      if (!lookup() && client) {
        await service.discover();
      }
      return lookup();
    },

    /**
     * Read one mower and publish its battery and status; fire the scene
     * triggers when the status changed since the last read.
     */
    async refreshMower(mower) {
      const reading = await requireClient().getStatus(mower);
      const previous = mower.status;
      mower.status = reading.status;
      mower.battery = reading.battery;
      lastReads.set(mower.sn, Date.now());

      const ids = externalIds(gladys, mower.sn);
      const states = [
        { device_feature_external_id: ids.feature(FEATURE.STATUS), text: reading.status },
      ];
      if (reading.battery !== null) {
        states.push({
          device_feature_external_id: ids.feature(FEATURE.BATTERY),
          state: reading.battery,
        });
      }
      await gladys.publishChangedStates(states, { heartbeat: HEARTBEAT_MS });

      // No event on the very first read: nothing "changed" yet.
      if (previous !== undefined && previous !== reading.status) {
        const data = { device: ids.device, status: reading.status, previous_status: previous };
        if (reading.battery !== null) {
          data.battery = reading.battery;
        }
        await gladys.publishSceneEvent(STATUS_CHANGED_TRIGGER, data);
        if (PROBLEM_STATUSES.includes(reading.status)) {
          const { previous_status: _previous, ...problem } = data;
          await gladys.publishSceneEvent(PROBLEM_TRIGGER, problem);
        }
      }
      return mower;
    },

    /** `onPoll`: read the mower at the interval of the config. */
    async poll(device) {
      const mower = await service.findMower(device.external_id);
      if (!mower) {
        return false;
      }
      const lastRead = lastReads.get(mower.sn);
      if (
        lastRead !== undefined &&
        Date.now() - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
      ) {
        return false;
      }
      await service.refreshMower(mower);
      return true;
    },

    /** Refresh every mower now (scene action, dashboard). Failures are logged. */
    async refreshAll() {
      if (mowers.size === 0 && client) {
        await service.discover();
      }
      for (const mower of mowers.values()) {
        try {
          await service.refreshMower(mower);
        } catch (err) {
          logger.warn(`Refresh of ${mower.sn} failed: ${err.message}`);
        }
      }
    },

    /** Send start / pause / home to the mower of a device. */
    async sendCommand(deviceExternalId, command) {
      const mower = await service.findMower(deviceExternalId);
      if (!mower) {
        throw new Error(`Unknown mower: ${deviceExternalId}`);
      }
      logger.info(`Command ${command} -> mower ${mower.sn}`);
      await requireClient().sendCommand(mower, command);
      return mower;
    },
  };
  return service;
}
