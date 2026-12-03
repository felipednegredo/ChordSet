import { formatIsoDate, parseBrazilianDate } from '../../services/dates';
import type {
  Repertoire,
  RepertoireEntry,
  RepertoireInput,
  RepertoireRepository,
  SongInput,
  SongRepository,
} from '../../types';
import { isValidKey } from '../chords';
import { validateSongInput } from '../songs/songValidation';

const PREFIX = 'CHORDSET:1\n';
const MAX_LENGTH = 2000000;
const MAX_SONGS = 300;

interface SharedEntry {
  song: SongInput;
  key: string | null;
  capo: number | null;
}

export interface SharedRepertoire extends RepertoireInput {
  entries: SharedEntry[];
}

function invalid(): never {
  throw new Error('Mensagem de repertório inválida ou incompatível.');
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid();
  return value as Record<string, unknown>;
}

function str(value: unknown): string {
  if (typeof value !== 'string') return invalid();
  return value;
}

function capo(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 12) return invalid();
  return value;
}

export function parseSharedRepertoire(text: string): SharedRepertoire {
  const raw = text.trim();
  if (!raw.startsWith(PREFIX) || raw.length > MAX_LENGTH) return invalid();
  const data = record(JSON.parse(raw.slice(PREFIX.length)));
  const name = str(data.name).trim();
  const date = data.date === null ? null : str(data.date);
  if (!name || name.length > 120 || (date !== null && parseBrazilianDate(formatIsoDate(date)) !== date))
    return invalid();
  if (!Array.isArray(data.entries) || data.entries.length > MAX_SONGS) return invalid();
  const entries = data.entries.map((item: unknown): SharedEntry => {
    const entry = record(item);
    const song = record(entry.song);
    const key = entry.key === null ? null : str(entry.key);
    if (key !== null && !isValidKey(key)) return invalid();
    const tempo = song.tempo;
    if (tempo !== null && (typeof tempo !== 'number' || !Number.isFinite(tempo))) return invalid();
    return {
      song: validateSongInput({
        title: str(song.title),
        artist: str(song.artist),
        originalKey: str(song.originalKey),
        currentKey: str(song.currentKey),
        capo: capo(song.capo),
        content: str(song.content),
        rhythm: str(song.rhythm),
        tempo,
        favorite: false,
      }),
      key,
      capo: entry.capo === null ? null : capo(entry.capo),
    };
  });
  return { name, date, entries };
}

export async function exportRepertoire(
  repertoire: Repertoire,
  entries: RepertoireEntry[],
  songs: SongRepository,
): Promise<string> {
  const items: SharedEntry[] = [];
  for (const entry of entries) {
    const song = await songs.getById(entry.songId);
    if (!song) throw new Error('Uma cifra não foi encontrada.');
    items.push({
      song: {
        title: song.title,
        artist: song.artist,
        originalKey: song.originalKey,
        currentKey: song.currentKey,
        capo: song.capo,
        content: song.content,
        rhythm: song.rhythm,
        tempo: song.tempo,
      },
      key: entry.key,
      capo: entry.capo,
    });
  }
  const message = PREFIX + JSON.stringify({ name: repertoire.name, date: repertoire.date, entries: items });
  parseSharedRepertoire(message);
  return message;
}

export async function importRepertoire(
  payload: SharedRepertoire,
  songs: SongRepository,
  repertoires: RepertoireRepository,
): Promise<Repertoire> {
  const created: string[] = [];
  const reused = new Map<string, string>();
  const repertoire = await repertoires.create({ name: payload.name, date: payload.date });
  try {
    const ids: string[] = [];
    for (const entry of payload.entries) {
      const fingerprint = JSON.stringify(entry.song);
      let id = reused.get(fingerprint);
      if (!id) {
        id = (await songs.create(entry.song)).id;
        created.push(id);
        reused.set(fingerprint, id);
      }
      ids.push(id);
    }
    await repertoires.addSongs(repertoire.id, ids);
    const entries = await repertoires.listEntries(repertoire.id);
    for (const [index, entry] of entries.entries()) {
      const { key, capo } = payload.entries[index];
      await repertoires.updateEntryOverrides(entry.id, { key, capo });
    }
    return repertoire;
  } catch (error) {
    await repertoires.remove(repertoire.id);
    for (const id of created) await songs.remove(id);
    throw error;
  }
}
