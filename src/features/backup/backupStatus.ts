import { storage } from '../settings/settingsStorage';

const STATUS_KEY = 'chordset.backup.v1';
/** New songs without a backup before the app suggests one. */
export const REMINDER_SONGS = 10;

export interface BackupStatus {
  lastBackupAt: string | null;
  /** When the person asked to be reminded later. */
  snoozedAt: string | null;
}

export function loadBackupStatus(): BackupStatus {
  try {
    const raw = JSON.parse(storage.getItemSync(STATUS_KEY) ?? '{}') as Partial<BackupStatus>;
    return { lastBackupAt: raw.lastBackupAt ?? null, snoozedAt: raw.snoozedAt ?? null };
  } catch {
    return { lastBackupAt: null, snoozedAt: null };
  }
}

export function saveBackupStatus(patch: Partial<BackupStatus>): void {
  storage.setItemSync(STATUS_KEY, JSON.stringify({ ...loadBackupStatus(), ...patch }));
}

/** Songs added after this date have no copy and were not announced yet. */
export function reminderStart({ lastBackupAt, snoozedAt }: BackupStatus): string | null {
  return [lastBackupAt, snoozedAt].reduce((a, b) => (a === null || (b !== null && b > a) ? b : a), null);
}
