import { formatIsoDate, parseBrazilianDate } from '../../services/dates';
import type { RepertoireRow, SongRow } from '../../database/rows';
import { AppError } from '../../services/errors';
import { isValidKey, MAX_CAPO } from '../chords';

/**
 * Backup file (.chordset): readable JSON with every song, repertoire and setting.
 * Rows go in and out untouched, so restoring gives back exactly what was saved.
 */

const FORMAT = 'chordset-backup';
/** 1: songs, repertoires and settings. 2: notes in repertoires. 3: practice sessions. */
export const BACKUP_VERSION = 3;

export type BackupSong = SongRow & { deleted_at: string | null };
export type BackupRepertoire = RepertoireRow & { deleted_at: string | null };
export interface BackupEntry {
  id: string;
  repertoire_id: string;
  song_id: string;
  position: number;
  key: string | null;
  capo: number | null;
  note: string;
}

export interface BackupPractice {
  id: string;
  song_id: string | null;
  day: string;
  exercise: string;
  bpm: number | null;
  score: number | null;
  hits: number;
  evaluated: number;
  total: number;
  completed: number;
  detail: string;
}
export interface BackupData {
  practice?: BackupPractice[];
  songs: BackupSong[];
  repertoires: BackupRepertoire[];
  entries: BackupEntry[];
}

export interface Backup extends BackupData {
  createdAt: string;
  settings: unknown;
}

export function serializeBackup(backup: Backup): string {
  const { songs, repertoires, entries } = backup;
  return JSON.stringify({
    format: FORMAT,
    version: BACKUP_VERSION,
    // Checked when reading, so a damaged file is never half restored.
    counts: {
      songs: songs.length,
      repertoires: repertoires.length,
      entries: entries.length,
      practice: backup.practice?.length ?? 0,
    },
    practice: [],
    ...backup,
  });
}

class BackupError extends AppError {
  constructor(message: string) {
    super(message, 'validation');
  }
}

const damaged = () => new BackupError('Este arquivo está incompleto ou danificado. Nada foi alterado.');

type Row = Record<string, unknown>;
const isText = (value: unknown): value is string => typeof value === 'string';
const isTextOrNull = (value: unknown) => value === null || isText(value);
const isInteger = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
const isKey = (value: unknown) => isText(value) && isValidKey(value);

const isSong = (row: Row) =>
  [
    row.id,
    row.title,
    row.artist,
    row.content,
    row.rhythm,
    row.source_url,
    row.created_at,
    row.updated_at,
  ].every(isText) &&
  isKey(row.original_key) &&
  isKey(row.current_key) &&
  isInteger(row.capo, 0, MAX_CAPO) &&
  isInteger(row.favorite, 0, 1) &&
  (row.tempo === null || isInteger(row.tempo, 40, 200)) &&
  isTextOrNull(row.deleted_at);

const isRepertoire = (row: Row) =>
  [row.id, row.name, row.created_at, row.updated_at].every(isText) &&
  isTextOrNull(row.date) &&
  isTextOrNull(row.deleted_at);

const isEntry = (row: Row) =>
  [row.id, row.repertoire_id, row.song_id, row.note].every(isText) &&
  isInteger(row.position, 0, Number.MAX_SAFE_INTEGER) &&
  (row.key === null || isKey(row.key)) &&
  (row.capo === null || isInteger(row.capo, 0, MAX_CAPO));

export function validDetail(text: string) {
  try {
    const items: unknown = JSON.parse(text);
    return (
      Array.isArray(items) &&
      items.every(
        (i) =>
          i && typeof i.chord === 'string' && typeof i.hit === 'boolean' && typeof i.instrument === 'string',
      )
    );
  } catch {
    return false;
  }
}
const isPractice = (r: Row) =>
  isText(r.id) &&
  !!r.id &&
  isTextOrNull(r.song_id) &&
  isText(r.day) &&
  parseBrazilianDate(formatIsoDate(r.day)) === r.day &&
  isText(r.exercise) &&
  (r.bpm === null || isInteger(r.bpm, 30, 240)) &&
  (r.score === null || isInteger(r.score, 0, 100)) &&
  isInteger(r.total, 1, Number.MAX_SAFE_INTEGER) &&
  isInteger(r.evaluated, 0, Number(r.total)) &&
  isInteger(r.hits, 0, Number(r.evaluated)) &&
  isInteger(r.completed, 0, 1) &&
  isText(r.detail) &&
  validDetail(r.detail);
function readRows<T>(value: unknown, expected: unknown, isValid: (row: Row) => boolean): T[] {
  if (!Array.isArray(value) || value.length !== expected) throw damaged();
  if (!value.every((row) => row !== null && typeof row === 'object' && isValid(row as Row))) throw damaged();
  if (new Set(value.map((row: Row) => row.id)).size !== value.length) throw damaged();
  return value as T[];
}

/** Reads and checks a whole backup before anything is written. */
export function parseBackup(text: string): Backup {
  let raw: Row;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, '')) as Row;
  } catch {
    if (/^\uFEFF?\s*\{\s*"format"\s*:\s*"chordset-backup"/.test(text)) throw damaged();
    throw new BackupError('Este arquivo não é uma cópia de segurança do ChordSet.');
  }
  if (raw === null || typeof raw !== 'object' || raw.format !== FORMAT) {
    throw new BackupError('Este arquivo não é uma cópia de segurança do ChordSet.');
  }
  if (!isInteger(raw.version, 1, Number.MAX_SAFE_INTEGER)) throw damaged();
  if ((raw.version as number) > BACKUP_VERSION) {
    throw new BackupError(
      'Esta cópia foi feita por uma versão mais nova do ChordSet. Atualize o aplicativo e tente de novo. Nada foi alterado.',
    );
  }
  const counts = (raw.counts ?? {}) as Row;
  const songs = readRows<BackupSong>(raw.songs, counts.songs, isSong);
  const repertoires = readRows<BackupRepertoire>(raw.repertoires, counts.repertoires, isRepertoire);
  const savedEntries =
    raw.version === 1 && Array.isArray(raw.entries)
      ? raw.entries.map((entry: unknown) =>
          entry && typeof entry === 'object' ? { note: '', ...entry } : entry,
        )
      : raw.entries;
  const entries = readRows<BackupEntry>(savedEntries, counts.entries, isEntry);
  const songIds = new Set(songs.map((song) => song.id));
  const repertoireIds = new Set(repertoires.map((repertoire) => repertoire.id));
  if (!entries.every((entry) => songIds.has(entry.song_id) && repertoireIds.has(entry.repertoire_id))) {
    throw damaged();
  }
  const practice =
    raw.version === 3 ? readRows<BackupPractice>(raw.practice, counts.practice, isPractice) : [];
  if (!practice.every((s) => s.song_id === null || songIds.has(s.song_id))) throw damaged();
  if (!isText(raw.createdAt)) throw damaged();
  return { createdAt: raw.createdAt, settings: raw.settings, practice, songs, repertoires, entries };
}

export function backupFileName(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `ChordSet ${day} ${pad(date.getHours())}h${pad(date.getMinutes())}.chordset`;
}
