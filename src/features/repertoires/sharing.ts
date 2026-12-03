import { formatIsoDate, parseBrazilianDate } from '../../services/dates';
import type { RepertoireInput, SongInput } from '../../types';
import { isValidKey } from '../chords';
import { validateSongInput } from '../songs/songValidation';

const PREFIX = 'CHORDSET:1:';
const LIMIT = 500000;

export interface SharedRepertoire extends RepertoireInput {
  entries: { song: SongInput; key: string | null; capo: number | null }[];
}

export function encodeRepertoire(value: SharedRepertoire): string {
  const code = PREFIX + JSON.stringify(value);
  if (code.length > LIMIT) throw new Error('Repertório muito grande para compartilhar.');
  return code;
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Código inválido.');
  return value as Record<string, unknown>;
}

function string(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Código inválido.');
  return value;
}

function capo(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 11)
    throw new Error('Capo inválido.');
  return value;
}

export function decodeRepertoire(text: string): SharedRepertoire {
  const start = text.indexOf(PREFIX);
  if (start < 0 || text.length > LIMIT + 1000) throw new Error('Código ChordSet inválido ou muito grande.');
  const data = object(JSON.parse(text.slice(start + PREFIX.length)));
  const name = string(data.name).trim();
  const date = data.date === null ? null : string(data.date);
  if (!name || name.length > 120 || (date !== null && parseBrazilianDate(formatIsoDate(date)) !== date))
    throw new Error('Nome ou data inválidos.');
  if (!Array.isArray(data.entries) || data.entries.length > 100)
    throw new Error('O limite é de 100 músicas por repertório compartilhado.');
  const entries = data.entries.map((item: unknown) => {
    const entry = object(item);
    const s = object(entry.song);
    const key = entry.key === null ? null : string(entry.key);
    if (key !== null && !isValidKey(key)) throw new Error('Tom inválido.');
    const tempo = s.tempo;
    if (tempo !== null && (typeof tempo !== 'number' || !Number.isInteger(tempo) || tempo < 40 || tempo > 200))
      throw new Error('BPM inválido.');
    const song = validateSongInput({
      title: string(s.title),
      artist: string(s.artist),
      originalKey: string(s.originalKey),
      currentKey: string(s.currentKey),
      capo: capo(s.capo),
      content: string(s.content),
      rhythm: string(s.rhythm),
      tempo,
      favorite: false,
    });
    return { song, key, capo: entry.capo === null ? null : capo(entry.capo) };
  });
  return { name, date, entries };
}
