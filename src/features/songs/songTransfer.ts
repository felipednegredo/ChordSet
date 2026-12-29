import { fromByteArray, toByteArray } from 'base64-js';
import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import { ValidationError } from '../../services/errors';
import type { SongInput } from '../../types';
import { MAX_CAPO } from '../chords';
import { validateSongInput } from './songValidation';

const format = 'chordset-songs-v1';
const chunk = 900;
const maxParts = 12;
export const maxBytes = 2_000_000;

function invalid(): never {
  throw new ValidationError('Pacote de cifras inválido ou incompleto. Peça um novo envio.');
}

function clean(song: SongInput) {
  if (
    !song ||
    [song.title, song.artist, song.originalKey, song.currentKey, song.content, song.rhythm].some(
      (v) => typeof v !== 'string',
    ) ||
    !Number.isInteger(song.capo) ||
    song.capo < 0 ||
    song.capo > MAX_CAPO ||
    (song.tempo !== null &&
      (typeof song.tempo !== 'number' ||
        !Number.isInteger(song.tempo) ||
        song.tempo < 40 ||
        song.tempo > 200))
  )
    invalid();
  // validateSongInput returns only the fields used by the editor.
  return validateSongInput({ ...song, favorite: false });
}

export function packSongs(songs: SongInput[]) {
  const text = JSON.stringify({ format, songs: songs.map(clean) });
  if (!songs.length || songs.length > 300 || strToU8(text).length > maxBytes)
    throw new ValidationError('Selecione menos cifras e envie em grupos de até 300.');
  return text;
}

export function unpackSongs(text: string): SongInput[] {
  try {
    if (text.length > maxBytes) invalid();
    const data = JSON.parse(text);
    if (data.format !== format || !Array.isArray(data.songs) || !data.songs.length || data.songs.length > 300)
      invalid();
    return data.songs.map(clean);
  } catch {
    return invalid();
  }
}

// Detect accidental mixing of frames from different transfers.
function checksum(bytes: Uint8Array) {
  let hash = 2166136261;
  for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
  return (hash >>> 0).toString(16);
}

export function qrFrames(text: string) {
  const bytes = strToU8(text);
  const encoded = fromByteArray(deflateSync(bytes));
  const total = Math.ceil(encoded.length / chunk);
  if (total > maxParts)
    throw new ValidationError('Muitas cifras para QR Code. Envie o arquivo por Bluetooth ou Wi-Fi.');
  const id = checksum(bytes);
  return Array.from(
    { length: total },
    (_, i) => `CS1:${id}:${total}:${i + 1}:${encoded.slice(i * chunk, (i + 1) * chunk)}`,
  );
}

export function qrReader() {
  const parts = new Map<number, string>();
  let group = '';
  return (frame: string) => {
    const match = /^CS1:([a-f0-9]{1,8}):(\d{1,2}):(\d{1,2}):([a-zA-Z0-9+/=]{1,900})$/.exec(frame);
    if (!match) invalid();
    const [, id, count, index, data] = match;
    const total = Number(count),
      part = Number(index);
    if (total > maxParts || part < 1 || part > total) invalid();
    if (group && group !== id + ':' + count)
      throw new ValidationError('Os códigos são de envios diferentes. Leia novamente desde o início.');
    group = id + ':' + count;
    parts.set(part, data);
    if (parts.size < total)
      return { progress: `${parts.size} de ${total} lidos. Mostre outro código.`, songs: null };
    const encoded = Array.from({ length: total }, (_, i) => parts.get(i + 1)).join('');
    const bytes = inflateSync(toByteArray(encoded), { out: new Uint8Array(maxBytes + 1) });
    if (bytes.length > maxBytes || checksum(bytes) !== id) invalid();
    return { progress: '', songs: unpackSongs(strFromU8(bytes)) };
  };
}
