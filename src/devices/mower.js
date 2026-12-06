// -----------------------------------------------------------------------------
// Device type: ROBOT MOWER.
//
// One Gladys device per mower of the account. The platform id is the serial
// number of the mower (`deviceSn`): it never changes, unlike the name.
// Features: battery (%), status (text), and three buttons: start, pause, home.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { COMMANDS } from '../sunseeker.js';

export const DEVICE_TYPE = 'mower';

// Feature keys are forever (Gladys keys the history on them).
export const FEATURE = {
  BATTERY: 'battery',
  STATUS: 'status',
  START: 'start',
  PAUSE: 'pause',
  HOME: 'home',
};

// Button feature -> command sent to the cloud.
export const BUTTON_COMMANDS = {
  [FEATURE.START]: COMMANDS.START,
  [FEATURE.PAUSE]: COMMANDS.PAUSE,
  [FEATURE.HOME]: COMMANDS.HOME,
};

const BUTTON_NAMES = {
  [FEATURE.START]: 'Start mowing',
  [FEATURE.PAUSE]: 'Pause',
  [FEATURE.HOME]: 'Return to base',
};

const button = (ids, key) => ({
  name: BUTTON_NAMES[key],
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.BUTTON,
  type: DEVICE_FEATURE_TYPES.BUTTON.CLICK,
  min: 0,
  max: 1,
  read_only: false,
  has_feedback: false,
  keep_history: false,
});

export function externalIds(gladys, sn) {
  return gladys.externalIds(DEVICE_TYPE, sn);
}

/** The discovery payload of one mower ({ sn, name, model }). */
export function buildDevice(gladys, mower) {
  const ids = externalIds(gladys, mower.sn);
  return {
    name: mower.name,
    external_id: ids.device,
    // Polled once a minute at most; the user's interval is applied by skipping.
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Battery',
        external_id: ids.feature(FEATURE.BATTERY),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Status',
        external_id: ids.feature(FEATURE.STATUS),
        category: DEVICE_FEATURE_CATEGORIES.TEXT,
        type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
        min: 0,
        max: 0,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      button(ids, FEATURE.START),
      button(ids, FEATURE.PAUSE),
      button(ids, FEATURE.HOME),
    ],
  };
}
