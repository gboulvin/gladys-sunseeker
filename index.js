// -----------------------------------------------------------------------------
// Entry point of the Sunseeker integration: creates the SDK client, registers
// the handlers (src/app.js) BEFORE connect(), then connects. The cloud client
// lives in src/sunseeker.js, the logic in src/service.js.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { registerHandlers } from './src/app.js';

const gladys = new GladysIntegration();
registerHandlers(gladys);

logger.info('Starting the Sunseeker integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
