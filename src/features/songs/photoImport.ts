import { isChordToken, isNeutralToken } from '../chords/chord';
import { isChordLine } from '../chords/parser';
import { readCapo, readWrittenKey, writtenKey } from './sheetHints';

export interface PhotoWord {
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const centerY = (word: PhotoWord) => (word.top + word.bottom) / 2;
const lineText = (row: PhotoWord[]) => row.map((word) => word.text).join(' ');
const height = (word: PhotoWord) => word.bottom - word.top;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/** How much the lines go down (or up) per pixel to the right, from neighbouring words. */
function measureSlope(words: PhotoWord[]): number {
  const slopes: number[] = [];
  for (const word of words) {
    let next: PhotoWord | undefined;
    for (const other of words) {
      const gap = other.left - word.right;
      const size = Math.min(height(word), height(other));
      if (gap < -size * 0.3 || gap > size * 2.5) continue;
      if (Math.abs(centerY(other) - centerY(word)) > size * 0.6) continue;
      if (!next || other.left < next.left) next = other;
    }
    if (!next) continue;
    const run = (next.left + next.right - word.left - word.right) / 2;
    if (run > 0) slopes.push((centerY(next) - centerY(word)) / run);
  }
  return slopes.length < 4 ? 0 : median(slopes);
}

/** Levels the page: photos are rarely straight, and a tilt of 2 degrees already mixes the lines. */
export function straighten(words: PhotoWord[]): PhotoWord[] {
  const slope = measureSlope(words);
  if (Math.abs(slope) < 0.003) return words;
  return words.map((word) => {
    const x = (word.left + word.right) / 2;
    const y = centerY(word) - slope * x;
    const shift = slope * centerY(word);
    // The box of a tilted word is taller than the word.
    const half = Math.max(height(word) - Math.abs(slope) * (word.right - word.left), height(word) * 0.5) / 2;
    return { ...word, left: word.left + shift, right: word.right + shift, top: y - half, bottom: y + half };
  });
}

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

/** Follows each line from left to right, so what is left of a tilt or a curved page is harmless. */
function groupRows(words: PhotoWord[]) {
  const rows: PhotoWord[][] = [];
  for (const word of words.filter((item) => item.text.trim()).sort((a, b) => a.left - b.left)) {
    let best: PhotoWord[] | undefined;
    let distance = Infinity;
    for (const row of rows) {
      const last = row[row.length - 1];
      const apart = Math.abs(centerY(word) - centerY(last));
      if (apart < distance && apart <= Math.max(height(word), height(last)) * 0.55) {
        best = row;
        distance = apart;
      }
    }
    if (best) best.push(word);
    else rows.push([word]);
  }
  const middle = (row: PhotoWord[]) => row.reduce((sum, word) => sum + centerY(word), 0) / row.length;
  return rows.sort((a, b) => middle(a) - middle(b));
}

/** Notes have no accents: "À" is a speck above an A. */
const withoutAccents = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** What a sharp sign becomes when it is not read well: "D/FH", "Fitm", "CtHm7", "D/F4%". */
const BROKEN_SHARP = /^([ACDFG])(?:[tHikuZ4%fg*$£¥&]{1,3})(?=$|[m/\d(M°º+])/;
/** After the bar of "D/F#" there is only a note, so anything stuck to it was a sharp. */
const BROKEN_BASS = /^([ACDFG])[^#b\s]{1,2}$/;
/** The bar itself read as a letter: "AICH" is "A/C#". */
const BROKEN_BAR = /^([A-G][#b]?m?7?)[Il|1](?=[A-G])/;
const SHARP_SIGNS = /[♯＃]/g;

/** The chord a badly read token stands for, or null. */
function repairChord(token: string): string | null {
  const text = withoutAccents(token)
    .replace(SHARP_SIGNS, '#')
    .replace(/♭/g, 'b')
    .replace(/[.,;:]+$/, '');
  if (isChordToken(text)) return text;
  if (text === '6') return 'G';
  if (/^([A-G])\1$/i.test(text)) return text[0].toUpperCase();
  const fixed = text
    .replace(BROKEN_BAR, '$1/')
    .split('/')
    .map((part, i) => (i > 0 ? part.replace(BROKEN_BASS, '$1#') : part.replace(BROKEN_SHARP, '$1#')))
    .join('/');
  return fixed !== text && isChordToken(fixed) ? fixed : null;
}

/** "D7 (4)" was one chord: the opening parenthesis fools the reader. */
function joinExtensions(row: PhotoWord[]): PhotoWord[] {
  const out: PhotoWord[] = [];
  for (const word of row) {
    const last = out[out.length - 1];
    const joined = last && `${last.text}${word.text}`;
    if (
      last &&
      /^\([#b+-]?\d{1,2}[+-]?\)$/.test(word.text) &&
      word.left - last.right < height(word) &&
      isChordToken(joined!)
    )
      out[out.length - 1] = { ...last, text: joined!, right: word.right };
    else out.push(word);
  }
  return out;
}

const SECTION_WORD =
  'intro|refr[aã]o|ponte|solo|final|verso|parte|estrofe|pr[eé]-refr[aã]o|interl[uú]dio|coro';
/** "[Introl": the closing bracket read as a letter. */
const BROKEN_LABEL = new RegExp(`^(\\[(?:.*\\s)?(?:${SECTION_WORD}))[lI1|jJ]$`, 'i');

/**
 * Repairs a line that is clearly made of chords. One bad character would turn it
 * into lyrics and lose the place of all its chords. `repaired` receives the chords
 * that were guessed, for the person to check.
 */
function repairChordRow(row: PhotoWord[], repaired: string[]): PhotoWord[] {
  let start = 0;
  const words = row.map((word) => ({ ...word }));
  if (words[0].text.startsWith('[')) {
    const end = words.findIndex((word, i) => {
      const fixed = lineText(words.slice(0, i + 1)).replace(BROKEN_LABEL, '$1]');
      return fixed.endsWith(']');
    });
    if (end < 0) return row;
    if (!words[end].text.endsWith(']')) words[end].text = `${words[end].text.slice(0, -1)}]`;
    start = end + 1;
  }
  const label = words.slice(0, start);
  const body = joinExtensions(words.slice(start));
  if (body.length === 0) return label;

  const guessed: string[] = [];
  let certain = 0;
  const fixed = body.map((word) => {
    if (isNeutralToken(word.text)) return word;
    if (isChordToken(word.text)) {
      certain += 1;
      return word;
    }
    const chord = repairChord(word.text);
    if (chord === null) return null;
    // "Fim" alone may be a word; with a number or a bass note it can only be a chord.
    if (/[\d/]/.test(chord)) certain += 1;
    guessed.push(chord);
    return { ...word, text: chord };
  });
  if (certain === 0 || fixed.some((word) => word === null)) return start ? [...label, ...body] : body;
  repaired.push(...guessed);
  return [...label, ...(fixed as PhotoWord[])];
}

/** Blank line between two rows when the space there is clearly larger than usual. */
function blankBefore(rows: PhotoWord[][]): boolean[] {
  const tops = rows.map((row) => median(row.map(centerY)));
  const steps = tops.slice(1).map((top, i) => top - tops[i]);
  const usual = median(steps);
  return rows.map((_, i) => i > 0 && rows.length > 3 && steps[i - 1] > usual * 1.55);
}

export function photoToSheet(words: PhotoWord[], repaired: string[] = []): string {
  const rows = groupRows(words).map((row) => repairChordRow(row, repaired));
  const blank = blankBefore(rows);
  return rows
    .map((row, index) => {
      const text = lineText(row);
      const lyrics = rows[index + 1];
      const space = blank[index] ? '\n' : '';
      if (!isChordLine(text) || !lyrics || blank[index + 1]) return space + text;
      const below = lineText(lyrics);
      if (isChordLine(below) || below.startsWith('[')) return space + text;
      let aligned = '';
      for (const word of row) {
        const column = lyricColumn(word.left, lyrics);
        aligned = aligned.padEnd(Math.max(column, aligned.length ? aligned.length + 1 : 0)) + word.text;
      }
      return space + aligned;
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
  /** Chords that were hard to read and were guessed. */
  repaired?: string[];
}

/** Rows allowed to cross the space between columns: titles, stains and shadows read as text. */
const CROSSING_ROWS = 0.15;

/** Finds a vertical band, near the middle, that almost no line crosses: the space between two columns. */
function splitColumns(words: PhotoWord[]): PhotoWord[][] {
  const left = Math.min(...words.map((word) => word.left));
  const width = Math.max(...words.map((word) => word.right)) - left;
  const allowed = Math.floor(groupRows(words).length * CROSSING_ROWS);
  const STEPS = 200;
  let best = { size: 0, middle: 0 };
  let start = -1;
  for (let i = 0; i <= STEPS; i += 1) {
    const x = left + (width * i) / STEPS;
    const free = i < STEPS && words.filter((word) => word.left < x && word.right > x).length <= allowed;
    if (free && start < 0) start = i;
    if (free || start < 0) continue;
    const size = (i - start) / STEPS;
    const middle = (i + start) / 2 / STEPS;
    if (size > best.size && middle > 0.28 && middle < 0.72) best = { size, middle };
    start = -1;
  }
  if (best.size < 0.06) return [words];
  const cut = left + width * best.middle;
  const isLeft = (word: PhotoWord) => (word.left + word.right) / 2 < cut;
  const columns = [words.filter(isLeft), words.filter((word) => !isLeft(word))];
  const counts = columns.map((column) => groupRows(column).length);
  if (Math.min(...counts) < Math.max(3, Math.max(...counts) * 0.15)) return [words];
  const tops = columns.map((column) => Math.min(...column.map((word) => word.top)));
  const bottoms = columns.map((column) => Math.max(...column.map((word) => word.bottom)));
  return Math.min(...bottoms) > Math.max(...tops) ? columns : [words];
}

/** Takes out of a page without "Tom:" the large line at the top, when there is one. */
function takeTitle(words: PhotoWord[]): string | undefined {
  const rows = groupRows(words);
  if (rows.length < 4) return undefined;
  const text = lineText(rows[0]);
  const size = median(rows[0].map(height));
  if (size < median(words.map(height)) * 1.3 || isChordLine(text) || text.startsWith('[')) return undefined;
  for (const word of rows[0]) words.splice(words.indexOf(word), 1);
  return text;
}

export function readPhotoPage(photo: PhotoWord[]): PhotoPage {
  const words = straighten(photo);
  const rows = groupRows(words);
  const metadata: PhotoMetadata = {};
  let number: number | undefined;
  let checkCapo = false;
  const body: PhotoWord[] = [];
  const candidates: string[] = [];
  const headerLabel =
    /^(?:tom|ton|key|capo(?:traste)?|afina\S*|compos\S*|t[ií]tulo|artista)(?:\s*[:：]\s*|\s+)\S/i;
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
    metadata.key ??= readWrittenKey(withoutAccents(text), true) ?? undefined;
    const capo = readCapo(text);
    if (capo !== null) metadata.capo = capo;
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
  if (firstHeader < 0) metadata.title = takeTitle(body);
  const repaired: string[] = [];
  const columns = body.length ? splitColumns(body).map((column) => photoToSheet(column, repaired)) : [];
  return { columns, metadata, number, checkCapo, repaired };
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
  const key = writtenKey(metadata.key ?? null, content, metadata.capo ?? 0);
  if (key) metadata.key = key;
  return {
    content,
    metadata,
    repaired: [...new Set(pages.flatMap((page) => page.repaired ?? []))],
    checkCapo: metadata.capo === undefined && pages.some((page) => page.checkCapo),
  };
}
