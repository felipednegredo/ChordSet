import { formatIsoDate, parseBrazilianDate } from '../../services/dates';
import type { Repertoire, RepertoireEntry, RepertoireImport, SongRepository } from '../../types';
import { isValidKey, MAX_CAPO } from '../chords';
import { validateSongInput } from '../songs/songValidation';

const PREFIX = 'CHORDSET:1\n';
const MAX_LENGTH = 2000000;
const MAX_SONGS = 300;

type SharedEntry = RepertoireImport['entries'][number];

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
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > MAX_CAPO)
    return invalid();
  return value;
}

export function parseSharedRepertoire(text: string): RepertoireImport {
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
      // Missing in what older versions of the app send.
      note: entry.note === undefined ? '' : str(entry.note),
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
      ...(entry.note && { note: entry.note }),
    });
  }
  const message = PREFIX + JSON.stringify({ name: repertoire.name, date: repertoire.date, entries: items });
  parseSharedRepertoire(message);
  return message;
}
