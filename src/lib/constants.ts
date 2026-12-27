export const TIMEFRAMES = ['D1', 'H4', 'H1', 'M30', 'M15', 'M5'] as const;
export const ZONE_LEVELS = TIMEFRAMES; // the EA saves zones on any of them
export const ZONE_STATUSES = ['fresh', 'touched', 'confirmed', 'invalidated'] as const;
export const ACTIVE_ZONE_STATUSES = ['fresh', 'touched'] as const;
export const ALERT_TYPES = ['BOS', 'MSS', 'NEW_ZONE', 'ZONE_TOUCH', 'CONFIRMATION'] as const;

export const ALERT_LABELS: Record<(typeof ALERT_TYPES)[number], string> = {
  BOS: 'Break of structure',
  MSS: 'Market structure shift',
  NEW_ZONE: 'New zone',
  ZONE_TOUCH: 'Price entered zone',
  CONFIRMATION: '15M confirmation',
};

/** The EA is considered online if it reported within this window. */
export const EA_ONLINE_MS = 3 * 60 * 1000;
