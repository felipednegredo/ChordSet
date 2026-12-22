import { reminderStart } from '../backupStatus';

test('counts from the last backup or the last "later", whichever is newer', () => {
  expect(reminderStart({ lastBackupAt: null, snoozedAt: null })).toBeNull();
  expect(reminderStart({ lastBackupAt: '2026-01-02', snoozedAt: null })).toBe('2026-01-02');
  expect(reminderStart({ lastBackupAt: null, snoozedAt: '2026-01-01' })).toBe('2026-01-01');
  expect(reminderStart({ lastBackupAt: '2026-01-02', snoozedAt: '2026-01-05' })).toBe('2026-01-05');
});
