import { createRepertoireRepository } from '../../features/repertoires/repertoireRepository';
import { createSongRepository } from '../../features/songs/songRepository';
import { createBackupRepository } from '../../features/backup/backupRepository';
import { type Backup, parseBackup, serializeBackup } from '../../features/backup/format';
import { purgeExpiredTrash, runMigrations } from '../migrate';
import { MIGRATIONS } from '../migrations';
import { openTestDatabase } from './testDatabase';

let mockIds = 0;
jest.mock('../../services/id', () => ({ createId: () => `id-${(mockIds += 1)}` }));

const input = (title: string) => ({
  title,
  artist: 'Banda',
  originalKey: 'G',
  currentKey: 'Bb',
  capo: 3,
  content: '[G]letra (2x)',
  rhythm: 'D DU',
  tempo: 90,
  favorite: true,
});

async function openApp() {
  const db = openTestDatabase();
  await runMigrations(db);
  return {
    db,
    songs: createSongRepository(db),
    repertoires: createRepertoireRepository(db),
    backup: createBackupRepository(db),
  };
}
type App = Awaited<ReturnType<typeof openApp>>;

async function fill({ songs, repertoires }: App) {
  const [a, b, c] = [
    await songs.create(input('A')),
    await songs.create(input('B')),
    await songs.create(input('C')),
  ];
  const set = await repertoires.create({ name: 'Culto', date: '2026-12-27' });
  await repertoires.addSongs(set.id, [a.id, b.id, c.id, a.id]);
  const entries = await repertoires.listEntries(set.id);
  await repertoires.updateEntryOverrides(entries[1].id, { key: 'Eb', capo: 1 });
  return { a, b, c, set };
}
const titles = async (app: App, id: string) =>
  (await app.repertoires.listEntries(id)).map((entry) => entry.song.title).join('');
const file = async (app: App): Promise<Backup> => ({
  ...(await app.backup.read()),
  createdAt: '2026-12-22T12:00:00.000Z',
  settings: { themeMode: 'dark' },
});

describe('migrations', () => {
  it('updates an old database without touching its data', async () => {
    const db = openTestDatabase();
    const copy = jest.fn().mockResolvedValue(undefined);
    await runMigrations(db, MIGRATIONS.slice(0, 3), copy);
    expect(copy).not.toHaveBeenCalled();
    const before = await db.getAllAsync<object>('SELECT * FROM songs ORDER BY id');
    expect(before.length).toBeGreaterThan(0);

    await runMigrations(db, MIGRATIONS, copy);
    expect(copy).toHaveBeenCalledTimes(1);
    const after = await db.getAllAsync<object>('SELECT * FROM songs ORDER BY id');
    expect(after).toMatchObject(before);
    expect(await createSongRepository(db).list()).toHaveLength(before.length);
  });

  it('gives notes and recent songs to a database that has repertoires', async () => {
    const db = openTestDatabase();
    await runMigrations(db, MIGRATIONS.slice(0, 5));
    const [song] = await db.getAllAsync<{ id: string }>('SELECT id FROM songs');
    await db.runAsync("INSERT INTO repertoires VALUES ('r', 'Culto', NULL, '2026', '2026', NULL)");
    await db.runAsync("INSERT INTO repertoire_songs VALUES ('e', 'r', ?, 0, 'D', 2)", song.id);
    await runMigrations(db, MIGRATIONS, async () => undefined);
    expect(await createRepertoireRepository(db).listEntries('r')).toMatchObject([
      { songId: song.id, key: 'D', capo: 2, note: '' },
    ]);
  });

  it('goes back to the previous database when any step fails', async () => {
    const db = openTestDatabase();
    await runMigrations(db, MIGRATIONS.slice(0, 3));
    const dump = async () => [
      await db.getAllAsync('SELECT * FROM songs ORDER BY id'),
      await db.getAllAsync('SELECT name, sql FROM sqlite_master ORDER BY name'),
      await db.getFirstAsync('PRAGMA user_version'),
    ];
    const before = await dump();
    const broken = {
      version: 99,
      name: 'broken',
      up: async () => {
        await db.runAsync('DELETE FROM songs');
        throw new Error('falha');
      },
    };
    await expect(runMigrations(db, [...MIGRATIONS, broken], async () => undefined)).rejects.toThrow(
      'Suas cifras continuam guardadas',
    );
    expect(await dump()).toEqual(before);
  });

  it('still updates when the copy fails', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const db = openTestDatabase();
    await runMigrations(db, MIGRATIONS.slice(0, 3));
    const last = await runMigrations(db, MIGRATIONS, async () => Promise.reject(new Error('sem espaço')));
    expect(last).toBe(MIGRATIONS[MIGRATIONS.length - 1].version);
    error.mockRestore();
  });
});

describe('song list', () => {
  it('finds songs by the lyrics and lists the recent ones, without counting as an edit', async () => {
    const app = await openApp();
    const { a, b } = await fill(app);
    await app.songs.update(b.id, { ...input('B'), content: '[G]Can[D/F#]ção do violão' });
    const edited = await app.songs.getById(b.id);
    expect(await app.songs.list({ text: 'cancao do VIOLAO' })).toMatchObject([
      { id: b.id, match: { line: 'Canção do violão', start: 0, end: 16 } },
    ]);

    expect(await app.songs.list({ filter: 'recent' })).toEqual([]);
    await app.songs.markOpened(b.id);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await app.songs.markOpened(a.id);
    expect((await app.songs.list({ filter: 'recent' })).map((song) => song.title)).toEqual(['A', 'B']);
    expect(await app.songs.getById(b.id)).toEqual(edited);
    expect((await app.songs.list({ filter: 'favorites' })).map((song) => song.title)).toContain('C');
  });
});

describe('trash', () => {
  it('hides a deleted song and gives it back to its repertoires', async () => {
    const app = await openApp();
    const { b, set } = await fill(app);
    const before = await app.repertoires.listEntries(set.id);

    await app.songs.remove(b.id);
    expect(await app.songs.getById(b.id)).toBeNull();
    expect((await app.songs.list()).map((song) => song.title)).not.toContain('B');
    expect(await titles(app, set.id)).toBe('ACA');
    expect((await app.repertoires.list())[0].songCount).toBe(3);
    expect(await app.songs.listDeleted()).toMatchObject([{ id: b.id, name: 'B', detail: 'Banda' }]);

    await app.songs.restore(b.id);
    expect(await app.repertoires.listEntries(set.id)).toEqual(before);
    expect(await app.songs.listDeleted()).toEqual([]);
  });

  it('keeps the place of a deleted song when the list is reordered', async () => {
    const app = await openApp();
    const { b, set } = await fill(app);
    await app.songs.remove(b.id);
    const [a1, c, a2] = (await app.repertoires.listEntries(set.id)).map((entry) => entry.id);
    await app.repertoires.reorder(set.id, [c, a1, a2]);
    expect(await titles(app, set.id)).toBe('CAA');
    await app.songs.restore(b.id);
    expect(await titles(app, set.id)).toBe('CBAA');
  });

  it('restores a repertoire with its songs', async () => {
    const app = await openApp();
    const { set } = await fill(app);
    await app.repertoires.remove(set.id);
    expect(await app.repertoires.list()).toEqual([]);
    expect(await app.repertoires.getById(set.id)).toBeNull();
    await app.repertoires.restore(set.id);
    expect(await titles(app, set.id)).toBe('ABCA');
  });

  it('only cleans up after 30 days, and never what is in use', async () => {
    const app = await openApp();
    const { b, set } = await fill(app);
    await app.songs.remove(b.id);
    const day = 24 * 60 * 60 * 1000;
    await purgeExpiredTrash(app.db, new Date(Date.now() + 29 * day));
    expect(await app.songs.listDeleted()).toHaveLength(1);
    await purgeExpiredTrash(app.db, new Date(Date.now() + 31 * day));
    expect(await app.songs.listDeleted()).toHaveLength(0);
    expect(await titles(app, set.id)).toBe('ACA');
    await app.songs.purge((await app.songs.list())[0].id);
    expect((await app.songs.list()).length).toBeGreaterThanOrEqual(2);
  });
});

describe('repertoire', () => {
  it('is copied with its order, keys, capos and notes', async () => {
    const app = await openApp();
    const { b, c, set } = await fill(app);
    const [, second] = await app.repertoires.listEntries(set.id);
    await app.repertoires.updateEntryOverrides(second.id, { note: 'Só voz' });
    await app.songs.remove(c.id);
    const original = await app.repertoires.listEntries(set.id);
    const library = await app.songs.getById(b.id);

    const copy = await app.repertoires.duplicate(set.id, { name: 'Culto 2', date: null });
    const copied = await app.repertoires.listEntries(copy.id);
    // A song in the trash would come back only to one of the lists.
    expect(
      copied.map(({ song, position, key, capo, note }) => [song.title, position, key, capo, note]),
    ).toEqual([
      ['A', 0, null, null, ''],
      ['B', 1, 'Eb', 1, 'Só voz'],
      ['A', 2, null, null, ''],
    ]);

    await app.repertoires.updateEntryOverrides(copied[1].id, { key: 'D', note: '' });
    expect(await app.repertoires.listEntries(set.id)).toEqual(original);
    expect(await app.songs.getById(b.id)).toEqual(library);
    await expect(app.repertoires.duplicate('?', { name: 'X', date: null })).rejects.toThrow();
  });
});

describe('backup', () => {
  it('gives back the same library after reinstalling', async () => {
    const app = await openApp();
    const { c } = await fill(app);
    await app.songs.remove(c.id);
    const saved = await file(app);

    const reinstalled = await openApp();
    const opened = parseBackup(serializeBackup(saved));
    expect(opened).toEqual(saved);
    expect(await reinstalled.backup.plan(opened)).toMatchObject({ newRepertoires: 1, updatedSongs: 0 });
    await reinstalled.backup.restore(opened);
    expect(await reinstalled.backup.read()).toEqual(await app.backup.read());
  });

  it('does not duplicate or undo newer edits', async () => {
    const app = await openApp();
    const { a, b, set } = await fill(app);
    const saved = await file(app);
    saved.songs = saved.songs.map((song) => ({ ...song, updated_at: '2020-01-01T00:00:00.000Z' }));
    saved.repertoires = saved.repertoires.map((item) => ({
      ...item,
      updated_at: '2020-01-01T00:00:00.000Z',
    }));
    await app.songs.update(a.id, { ...input('A editada') });
    await app.songs.remove(b.id);
    const extra = await app.songs.create(input('Nova'));
    const total = (await app.songs.list()).length + 1;

    expect(await app.backup.plan(saved)).toMatchObject({ newSongs: 0, updatedSongs: 1 });
    await app.backup.restore(saved);
    expect(await app.songs.list()).toHaveLength(total);
    expect((await app.songs.getById(a.id))?.title).toBe('A editada');
    expect((await app.songs.getById(b.id))?.title).toBe('B');
    expect(await app.songs.getById(extra.id)).not.toBeNull();
    expect(await app.repertoires.listEntries(set.id)).toHaveLength(4);
  });

  it('opens a copy made before the notes existed', async () => {
    const app = await openApp();
    const { set } = await fill(app);
    const old = JSON.parse(serializeBackup(await file(app)));
    old.version = 1;
    old.entries.forEach((entry: { note?: string }) => delete entry.note);
    const other = await openApp();
    await other.backup.restore(parseBackup(JSON.stringify(old)));
    expect(await titles(other, set.id)).toBe('ABCA');
    expect((await other.repertoires.listEntries(set.id)).map((entry) => entry.note)).toEqual([
      '',
      '',
      '',
      '',
    ]);
  });

  it('brings back a key and a note changed only in the repertoire', async () => {
    const app = await openApp();
    const { set } = await fill(app);
    const before = await file(app);
    // The other device has the repertoire as it was; here only one song of the list changes.
    const other = await openApp();
    await other.backup.restore(before);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const [, second] = await app.repertoires.listEntries(set.id);
    await app.repertoires.updateEntryOverrides(second.id, { key: 'E' });
    await app.repertoires.updateEntryOverrides(second.id, { note: '  Entrar só com voz ' });
    const after = parseBackup(serializeBackup(await file(app)));
    expect(await other.backup.plan(after)).toMatchObject({ updatedRepertoires: 1 });
    await other.backup.restore(after);
    expect((await other.repertoires.listEntries(set.id))[1]).toMatchObject({
      key: 'E',
      capo: 1,
      note: 'Entrar só com voz',
    });
  });

  it('refuses damaged, foreign and future files', async () => {
    const app = await openApp();
    await fill(app);
    const text = serializeBackup(await file(app));
    for (const size of [40, 500, text.length - 1]) {
      expect(() => parseBackup(text.slice(0, size))).toThrow('incompleto ou danificado');
    }
    expect(() => parseBackup(text.replace('"capo":3', '"capo":99'))).toThrow('danificado');
    expect(() => parseBackup(text.replace('"entries":4', '"entries":5'))).toThrow('danificado');
    expect(() => parseBackup(text.replace('"version":2', '"version":3'))).toThrow('versão mais nova');
    expect(() => parseBackup('letra')).toThrow('não é uma cópia');
    expect(() => parseBackup('null')).toThrow('não é uma cópia');
  });

  it('changes nothing when writing fails half way', async () => {
    const app = await openApp();
    await fill(app);
    const saved = await file(app);
    const other = await openApp();
    const before = await other.backup.read();
    saved.songs[saved.songs.length - 1] = { ...saved.songs[0], id: 'x', capo: 50 };
    await expect(other.backup.restore(saved)).rejects.toThrow();
    expect(await other.backup.read()).toEqual(before);
  });
});

describe('shared repertoire', () => {
  const { favorite: _, ...song } = input('Recebida');

  it('saves everything together, once per song', async () => {
    const app = await openApp();
    const before = (await app.songs.list()).length;
    const set = await app.repertoires.importShared({
      name: 'Recebido',
      date: null,
      entries: [
        { song, key: 'D', capo: 2, note: 'Só voz' },
        { song, key: null, capo: null },
      ],
    });
    expect(await app.songs.list()).toHaveLength(before + 1);
    expect(await app.repertoires.listEntries(set.id)).toMatchObject([
      { key: 'D', capo: 2, note: 'Só voz' },
      { key: null, capo: null, note: '' },
    ]);
  });

  it('leaves nothing behind when a song is invalid', async () => {
    const app = await openApp();
    const before = await app.backup.read();
    await expect(
      app.repertoires.importShared({
        name: 'Recebido',
        date: null,
        entries: [
          { song, key: null, capo: null },
          { song: { ...song, title: '' }, key: null, capo: null },
        ],
      }),
    ).rejects.toThrow('Informe o título.');
    expect(await app.backup.read()).toEqual(before);
  });
});
