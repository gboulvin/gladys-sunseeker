// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Each one is
// declared in the manifest `scene_actions` (same `key`) and registered by
// index.js with `gladys.onSceneAction`. The handlers receive the RESOLVED
// fields; `device` is the external_id of the chosen mower. Throwing fails this
// action only.
//
// Scene TRIGGERS are fired by the service (src/service.js) when a status
// changes. Never fire one as a consequence of an action received here: a scene
// bound to that event would loop.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { COMMANDS } from './sunseeker.js';

const logger = createLogger({ name: 'scenes' });

function commandAction(command) {
  return async (service, { fields }) => {
    logger.info(`Scene action ${command} <- ${fields.device}`);
    await service.sendCommand(fields.device, command);
    return { sent: true };
  };
}

export const SCENE_ACTIONS = {
  start_mowing: commandAction(COMMANDS.START),
  pause_mowing: commandAction(COMMANDS.PAUSE),
  return_to_base: commandAction(COMMANDS.HOME),

  // Outputs the fresh status key and battery for the following actions.
  async refresh_status(service, { fields }) {
    logger.info(`Scene action refresh_status <- ${fields.device}`);
    const mower = await service.findMower(fields.device);
    if (!mower) {
      throw new Error(`Unknown mower: ${fields.device}`);
    }
    await service.refreshMower(mower);
    return { status: mower.status, battery: mower.battery ?? 0 };
  },
};
