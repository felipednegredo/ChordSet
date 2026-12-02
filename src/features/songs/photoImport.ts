import { isChordLine } from '../chords/parser';

export interface PhotoWord {
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const centerY = (word: PhotoWord) => (word.top + word.bottom) / 2;
const lineText = (row: PhotoWord[]) => row.map((word) => word.text).join(' ');

// Convert the horizontal position on the page to a column in the editable lyric.
function lyricColumn(left: number, lyrics: PhotoWord[]) {
  let column = 0;
  for (const word of lyrics) {
    if (left <= word.left) return column;
    if (left < word.right) {
      return column + Math.round(((left - word.left) * word.text.length) / (word.right - word.left));
    }
    column += word.text.length + 1;
  }
  return Math.max(0, column - 1);
}

function groupRows(words: PhotoWord[]) {
  const rows: PhotoWord[][] = [];
  for (const word of words.filter((item) => item.text.trim()).sort((a, b) => centerY(a) - centerY(b))) {
    const row = rows[rows.length - 1];
    const anchor = row?.[0];
    if (anchor && centerY(word) - centerY(anchor) <= (anchor.bottom - anchor.top) * 0.55) {
      row.push(word);
    } else {
      rows.push([word]);
    }
  }
  rows.forEach((row) => row.sort((a, b) => a.left - b.left));
  return rows;
}

export function photoToSheet(words: PhotoWord[]): string {
  const rows = groupRows(words);
  return rows
    .map((row, index) => {
      const text = lineText(row);
      const lyrics = rows[index + 1];
      if (!isChordLine(text) || !lyrics || isChordLine(lineText(lyrics))) return text;
      let aligned = '';
      for (const word of row) {
        const column = lyricColumn(word.left, lyrics);
        aligned = aligned.padEnd(Math.max(column, aligned.length ? aligned.length + 1 : 0)) + word.text;
      }
      return aligned;
    })
    .join('\n');
}

export interface PhotoMetadata {
  title?: string;
  artist?: string;
  key?: string;
  capo?: number;
}

export interface PhotoPage {
  columns: string[];
  metadata: PhotoMetadata;
  number?: number;
  checkCapo?: boolean;
}

// Find a vertical gutter wide enough to separate two sustained blocks of text.
function splitColumns(words: PhotoWord[]): PhotoWord[][] {
  const sorted = [...words].sort((a, b) => a.left - b.left);
  const left = sorted[0].left;
  const width = Math.max(...sorted.map((w) => w.right)) - left;
  let edge = left;
  let gap = width * 0.065;
  let split = 0;
  for (const word of sorted) {
    const center = (word.left + edge) / 2;
    if (word.left - edge > gap && center > left + width * 0.28 && center < left + width * 0.72) {
      split = word.left;
      gap = word.left - edge;
    }
    edge = Math.max(edge, word.right);
  }
  if (!split) return [words];
  const columns = [words.filter((w) => w.left < split), words.filter((w) => w.left >= split)];
  const ranges = columns.map((c) => [Math.min(...c.map((w) => w.top)), Math.max(...c.map((w) => w.bottom))]);
  if (
    columns.some((c) => groupRows(c).length < 3) ||
    Math.min(ranges[0][1], ranges[1][1]) <= Math.max(ranges[0][0], ranges[1][0])
  )
    return [words];
  return columns;
}

export function readPhotoPage(words: PhotoWord[]): PhotoPage {
  const rows = groupRows(words);
  const metadata: PhotoMetadata = {};
  let number: number | undefined;
  let checkCapo = false;
  const body: PhotoWord[] = [];
  const candidates: string[] = [];
  const headerLabel = /^(?:tom|ton|key|capo(?:traste)?|afina\S*|compos\S*|t[ií]tulo|artista)\s*[:：]?\s/i;
  const firstHeader = rows.findIndex((row, i) => i < 10 && headerLabel.test(lineText(row)));
  let header = firstHeader >= 0;
  for (const [index, row] of rows.entries()) {
    const text = lineText(row).normalize('NFKC');
    const footer = /^p[aá]gina\s+(\d+)\s*(?:de|\/)\s*\d+$/i.exec(text.trim());
    if (footer) {
      number = Number(footer[1]);
      continue;
    }
    if (header && index >= firstHeader && !headerLabel.test(text)) header = false;
    if (!header) {
      body.push(...row);
      continue;
    }
    const key = /\b(?:tom|ton|key)\s*[:：]?\s*([A-G](?:[#♯b♭])?m?)(?=\s|$)/i.exec(text);
    if (key) metadata.key = key[1][0].toUpperCase() + key[1].slice(1).replace('♯', '#').replace('♭', 'b');
    const capo = /\bcapo(?:traste)?\s*[:：]?\s*(?:casa\s*)?[（(]?\s*(\d{1,2})\b/i.exec(text);
    if (capo && Number(capo[1]) <= 11) metadata.capo = Number(capo[1]);
    else if (/\bcapo(?:traste)?\b/i.test(text)) checkCapo = true;
    const field = /^(t[ií]tulo|artista)\s*[:：]\s*(.+)$/i.exec(text);
    if (field) metadata[/^artista$/i.test(field[1]) ? 'artist' : 'title'] = field[2];
    if (index < firstHeader) {
      const name = lineText(row.filter((w) => !/cifras?$/i.test(w.text))).trim();
      if (name) candidates.push(name);
    }
  }
  if (candidates.length <= 2) {
    metadata.title ??= candidates[0];
    metadata.artist ??= candidates[1];
  }
  return { columns: body.length ? splitColumns(body).map(photoToSheet) : [], metadata, number, checkCapo };
}

export function assemblePhotoPages(pages: PhotoPage[], columns: boolean) {
  const metadata: PhotoMetadata = {};
  const content = pages
    .map((page) => {
      for (const field of ['title', 'artist', 'key'] as const) metadata[field] ??= page.metadata[field];
      metadata.capo ??= page.metadata.capo;
      return page.columns.filter((c) => c.trim()).join(columns ? '\n{column_break}\n' : '\n\n');
    })
    .filter(Boolean)
    .join(columns ? '\n{new_page}\n' : '\n\n');
  return { content, metadata };
}
