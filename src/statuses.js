// Human labels (en, fr, de, es) and widget colors of the status keys of
// src/sunseeker.js (STATUSES). The Gladys status feature holds the key itself.

import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';

const L = (en, fr, de, es) => ({ en, fr, de, es });

export const STATUS_LABELS = {
  unknown: L('Unknown', 'Inconnu', 'Unbekannt', 'Desconocido'),
  idle: L('Idle', 'Au repos', 'Bereit', 'En reposo'),
  working: L('Mowing', 'Tonte en cours', 'Mäht', 'Cortando'),
  paused: L('Paused', 'En pause', 'Pausiert', 'En pausa'),
  auto_mapping: L('Mapping', 'Cartographie', 'Kartierung', 'Mapeando'),
  map_paused: L('Mapping paused', 'Cartographie en pause', 'Kartierung pausiert', 'Mapeo en pausa'),
  error: L('Error', 'Erreur', 'Fehler', 'Error'),
  returning: L('Returning to base', 'Retour à la base', 'Fährt zur Station', 'Volviendo a la base'),
  return_paused: L('Return paused', 'Retour en pause', 'Rückfahrt pausiert', 'Regreso en pausa'),
  charging: L('Charging', 'En charge', 'Lädt', 'Cargando'),
  charged: L('Fully charged', 'Chargée', 'Voll geladen', 'Carga completa'),
  remote_control: L('Remote control', 'Télécommande', 'Fernsteuerung', 'Control remoto'),
  sleeping: L('Sleeping', 'En veille', 'Schlafmodus', 'Suspendido'),
  offline: L('Offline', 'Hors ligne', 'Offline', 'Sin conexión'),
  continue_cutting: L('Resuming', 'Reprise de la tonte', 'Setzt Mähen fort', 'Reanudando'),
  locating: L('Locating', 'Localisation', 'Ortung', 'Localizando'),
  updating: L('Updating', 'Mise à jour', 'Aktualisierung', 'Actualizando'),
  stuck: L('Stuck', 'Bloquée', 'Festgefahren', 'Atascada'),
  stopped: L('Stopped', 'Arrêtée', 'Gestoppt', 'Detenida'),
  edge_confirming: L(
    'Confirming edge',
    'Confirmation du bord',
    'Randbestätigung',
    'Confirmando borde',
  ),
  pin_entry: L('PIN required', 'Code PIN requis', 'PIN erforderlich', 'PIN requerido'),
};

const COLORS = {
  working: WIDGET_COLORS.SUCCESS,
  continue_cutting: WIDGET_COLORS.SUCCESS,
  returning: WIDGET_COLORS.INFO,
  charging: WIDGET_COLORS.INFO,
  charged: WIDGET_COLORS.SUCCESS,
  paused: WIDGET_COLORS.WARNING,
  return_paused: WIDGET_COLORS.WARNING,
  map_paused: WIDGET_COLORS.WARNING,
  pin_entry: WIDGET_COLORS.WARNING,
  error: WIDGET_COLORS.DANGER,
  stuck: WIDGET_COLORS.DANGER,
  offline: WIDGET_COLORS.DANGER,
};

export const statusLabel = (status) => STATUS_LABELS[status] ?? STATUS_LABELS.unknown;
export const statusColor = (status) => COLORS[status] ?? WIDGET_COLORS.NEUTRAL;
