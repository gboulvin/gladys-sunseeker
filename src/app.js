// -----------------------------------------------------------------------------
// SDK wiring of the Sunseeker integration: every handler, registered BEFORE
// connect(). Kept apart from index.js so the tests can run it against the
// SDK's fake Gladys. The cloud client lives in sunseeker.js, the logic in
// service.js.
// -----------------------------------------------------------------------------

import { logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig, hasCredentials } from './config.js';
import { BUTTON_COMMANDS } from './devices/mower.js';
import { SCENE_ACTIONS } from './scenes.js';
import { createService } from './service.js';
import { WIDGETS, refreshWidgets } from './widgets.js';

/**
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 */
export function registerHandlers(gladys) {
  const service = createService(gladys);
  let config = normalizeConfig();
  service.configure(config);

  const T = (en, fr, de, es) => ({ en, fr, de, es });

  // Publish the mowers of the account; a failure is reported in the status.
  async function publishDevices() {
    const devices = await service.discover();
    await gladys.publishDiscoveredDevices(devices);
    return devices.length;
  }

  // --- Discovery -----------------------------------------------------------------
  gladys.onScanRequest(async () => {
    logger.info('onScanRequest -> publishing the mowers');
    await publishDevices();
  });

  // --- Commands: the buttons start / pause / home ---------------------------------
  gladys.onSetValue(async (device, feature) => {
    const key = feature.external_id.split(':').pop();
    const command = BUTTON_COMMANDS[key];
    if (!command) {
      throw new Error(`No command handler for ${feature.external_id}`);
    }
    logger.info(`onSetValue <- ${device.external_id} ${command}`);
    await service.sendCommand(device.external_id, command);
    refreshWidgets(gladys);
  });

  // --- Polling: battery and status -------------------------------------------------
  gladys.onPoll(async (device) => {
    if (!(await service.poll(device))) {
      logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
    } else {
      refreshWidgets(gladys);
    }
  });

  // --- Manifest action: the "test the connection" button ---------------------------
  gladys.onAction('test_connection', async () => {
    if (!service.isConfigured()) {
      return T(
        'Fill in the e-mail and the password first.',
        "Renseignez d'abord l'e-mail et le mot de passe.",
        'Trage zuerst E-Mail und Passwort ein.',
        'Introduzca primero el correo y la contraseña.',
      );
    }
    const count = await service.testConnection();
    return T(
      `Connected: ${count} mower(s) found.`,
      `Connecté : ${count} tondeuse(s) trouvée(s).`,
      `Verbunden: ${count} Mäher gefunden.`,
      `Conectado: ${count} cortacésped(es) encontrado(s).`,
    );
  });

  // --- Scene actions and widgets ---------------------------------------------------
  for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
    gladys.onSceneAction(actionKey, (fields) => handler(service, { fields }));
  }

  for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
    gladys.onWidgetGet(widgetKey, (request) => widget.get(service, gladys, request));
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(service, gladys, { actionKey, params, settings }),
    );
  }

  // --- Configuration updated by the user -------------------------------------------
  gladys.onConfigUpdated(async (newConfig) => {
    logger.info('onConfigUpdated -> new configuration received');
    config = normalizeConfig(newConfig);
    service.configure(config);
    await initialize();
  });

  // Publish the mowers and report the connection status.
  async function initialize() {
    if (!hasCredentials(config)) {
      await gladys.setConnectionStatus(
        false,
        T(
          'Fill in the Sunseeker e-mail and password.',
          "Renseignez l'e-mail et le mot de passe Sunseeker.",
          'Sunseeker-E-Mail und Passwort eintragen.',
          'Introduzca el correo y la contraseña de Sunseeker.',
        ),
      );
      return;
    }
    try {
      await publishDevices();
      await service.refreshAll();
      refreshWidgets(gladys);
      await gladys.setConnectionStatus(true);
    } catch (err) {
      // Never log more than the message: the login carries credentials.
      logger.error(`Sunseeker initialization failed: ${err.message}`);
      await gladys
        .setConnectionStatus(
          false,
          T(
            'Sunseeker connection failed, check the e-mail, the password and the logs.',
            "Connexion à Sunseeker impossible, vérifiez l'e-mail, le mot de passe et les logs.",
            'Verbindung zu Sunseeker fehlgeschlagen: E-Mail, Passwort und Logs prüfen.',
            'Falló la conexión con Sunseeker: revise el correo, la contraseña y los logs.',
          ),
        )
        .catch(() => {});
    }
  }

  // Nobody awaits this listener: an error escaping it would stop the container.
  // When Gladys refuses the read, the SDK still holds the configuration it read
  // just before emitting 'connected'.
  const onConnected = async () => {
    config = normalizeConfig(await gladys.getConfig().catch(() => gladys.config));
    service.configure(config);
    await initialize();
  };
  gladys.on('connected', () =>
    onConnected().catch((err) => logger.error(`Start failed: ${err.message}`)),
  );

  gladys.handleShutdown((signal) => {
    logger.info(`Received ${signal} -> graceful shutdown`);
  });
}
