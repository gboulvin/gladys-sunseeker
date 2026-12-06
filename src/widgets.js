// -----------------------------------------------------------------------------
// Dashboard widget: the state of one mower (battery, status) and the three
// shortcuts start / pause / return to base. Declared in the manifest `widgets`;
// the content is declarative (the core renders it, no HTML).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { COMMANDS } from './sunseeker.js';
import { FEATURE, externalIds } from './devices/mower.js';
import { statusColor, statusLabel } from './statuses.js';

const logger = createLogger({ name: 'widgets' });

export const MOWER_WIDGET = 'mower';

const ACTIONS = {
  start: COMMANDS.START,
  pause: COMMANDS.PAUSE,
  home: COMMANDS.HOME,
};

const L = (en, fr, de, es) => ({ en, fr, de, es });

// The chosen mower (widget setting), else the first one of the account.
async function pickMower(service, settings) {
  if (typeof settings?.device === 'string' && settings.device) {
    return service.findMower(settings.device);
  }
  if (service.getMowers().length === 0 && service.isConfigured()) {
    await service.discover();
  }
  return service.getMowers()[0];
}

export const WIDGETS = {
  [MOWER_WIDGET]: {
    async get(service, gladys, { settings }) {
      logger.debug(`onWidgetGet <- ${MOWER_WIDGET}`);
      const mower = await pickMower(service, settings);
      if (!mower) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: L(
                'No mower found: check the configuration.',
                'Aucune tondeuse trouvée : vérifiez la configuration.',
                'Kein Mäher gefunden: Konfiguration prüfen.',
                'No se encontró ningún cortacésped: revise la configuración.',
              ),
            },
          ],
        };
      }
      const ids = externalIds(gladys, mower.sn);
      const button = (key, label, style) => ({
        type: 'button',
        label,
        style,
        // `params` are declared here and sent back as-is.
        action: { key, params: { device: ids.device } },
      });
      return {
        ttl_seconds: 60,
        components: [
          // LIVE tile: follows the published battery state.
          {
            type: 'value',
            label: L('Battery', 'Batterie', 'Akku', 'Batería'),
            icon: 'battery',
            device_feature: ids.feature(FEATURE.BATTERY),
          },
          {
            type: 'status',
            items: [
              {
                label: mower.name,
                icon: 'activity',
                value: statusLabel(mower.status ?? 'unknown'),
                color: statusColor(mower.status ?? 'unknown'),
              },
            ],
          },
          button('start', L('Start', 'Démarrer', 'Starten', 'Iniciar'), 'primary'),
          button('pause', L('Pause', 'Pause', 'Pause', 'Pausa'), 'secondary'),
          button('home', L('Home', 'Base', 'Station', 'Base'), 'secondary'),
        ],
      };
    },

    async action(service, _gladys, { actionKey, params }) {
      logger.info(`onWidgetAction <- ${MOWER_WIDGET}.${actionKey}`);
      const command = ACTIONS[actionKey];
      if (!command) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      await service.sendCommand(params.device, command);
      return L('Command sent.', 'Commande envoyée.', 'Befehl gesendet.', 'Comando enviado.');
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
