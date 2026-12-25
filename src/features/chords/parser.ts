import { isAnnotation, isChordToken, isNeutralToken } from './chord';
import { labelKind } from './sectionKind';
import { chordAnchor } from './syllables';
import type {
  ChordSegment,
  ChordSheet,
  PositionedChord,
  PositionedMark,
  SectionKind,
  SheetLine,
  SheetMetadata,
  SheetSection,
} from './types';

/**
 * ChordPro-inspired parser.
 *
 * Supported input:
 *  - Inline chords:            [G]Grande é o [C]Senhor
 *  - Directives:               {title: ...} {t: ...} {artist: ...} {key: ...} {capo: ...}
 *                              {comment: ...} {c: ...} {soc}/{eoc} {sov}/{eov} {sob}/{eob} {sot}/{eot}
 *                              {start_of_chorus: Refrão 2} {start_of_chorus label="Refrão 2"}
 *                              {start_of_part: Pré-refrão}/{end_of_part} for any other named part
 *  - Section labels:           [Refrão]   [Intro] G D Em C
 *  - Bars and repeats:         ||: G D | Em C :||   (G D) (2x)
 *  - Chords over lyrics:       plain chord line followed by a lyric line (common in pasted cifras);
 *                              each chord goes to the start of the syllable below it
 *  - Annotations:              [*(2x)] is shown above the lyrics but is not a chord
 *  - Comment lines:            # this line is not shown
 */

const DIRECTIVE_PATTERN = /^\{\s*([a-zA-Z_][a-zA-Z_0-9]*)\s*(?::\s*(.*?))?\s*\}$/;
/** ChordPro 6 attribute syntax, accepted only for sections so a lyric in braces is never hidden. */
const SECTION_ATTRIBUTES_PATTERN = /^\{\s*([a-zA-Z_]+)\s*:?\s+label\s*=\s*["“](.*?)["”]\s*\}$/;
const INLINE_CHORD_PATTERN = /\[([^\]]*)\]/g;
const LEADING_LABEL_PATTERN = /^\[([^\]]+)\](.*)$/;

const DIRECTIVE_ALIASES: Record<string, string> = {
  t: 'title',
  st: 'subtitle',
  c: 'comment',
  ci: 'comment',
  cb: 'comment',
  comment_italic: 'comment',
  comment_box: 'comment',
  highlight: 'comment',
  soc: 'start_of_chorus',
  eoc: 'end_of_chorus',
  sov: 'start_of_verse',
  eov: 'end_of_verse',
  sob: 'start_of_bridge',
  eob: 'end_of_bridge',
  sot: 'start_of_tab',
  eot: 'end_of_tab',
};

const SECTION_START: Record<string, SectionKind> = {
  start_of_chorus: 'chorus',
  start_of_verse: 'verse',
  start_of_bridge: 'bridge',
  start_of_intro: 'intro',
  start_of_solo: 'solo',
  start_of_tab: 'tab',
  start_of_part: 'default',
};

const SECTION_END = new Set([
  'end_of_chorus',
  'end_of_verse',
  'end_of_bridge',
  'end_of_intro',
  'end_of_solo',
  'end_of_tab',
  'end_of_part',
]);

const DEFAULT_SECTION_LABELS: Record<SectionKind, string | null> = {
  default: null,
  verse: null,
  chorus: 'Refrão',
  bridge: 'Ponte',
  intro: 'Intro',
  solo: 'Solo',
  tab: 'Tablatura',
};

interface TokenPosition {
  token: string;
  column: number;
}

function tokenize(line: string): TokenPosition[] {
  const tokens: TokenPosition[] = [];
  const pattern = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    tokens.push({ token: match[0], column: match.index });
  }
  return tokens;
}

/** One string of a tablature ("E|-----|"), which would otherwise look like a chord and bars. */
const TAB_STRING = /^\s*[A-Ga-g][#b]?\s*:?\|+\s*-/;

interface ChordLine {
  chords: PositionedChord[];
  marks: PositionedMark[];
}

/** Separates parentheses and bars written without spaces: "G|D|Em", "(G", "D)". */
function splitGluedToken({ token, column }: TokenPosition): TokenPosition[] {
  const out: TokenPosition[] = [];
  let offset = column;
  const push = (text: string) => {
    if (text) out.push({ token: text, column: offset });
    offset += text.length;
  };
  for (const part of token.split(/(:?\|+:?)/)) {
    if (isNeutralToken(part)) {
      push(part);
      continue;
    }
    const lead = /^\(+/.exec(part)?.[0] ?? '';
    let body = part.slice(lead.length);
    let tail = '';
    while (body.endsWith(')') && body.split(')').length > body.split('(').length) {
      body = body.slice(0, -1);
      tail += ')';
    }
    push(lead);
    push(body);
    push(tail);
  }
  return out;
}

/** Reads a line made only of chords and signs. Null when there is anything else in it. */
function readChordLine(line: string): ChordLine | null {
  if (line.includes('[') || TAB_STRING.test(line)) return null;
  const chords: PositionedChord[] = [];
  const marks: PositionedMark[] = [];
  for (const { token, column } of tokenize(line).flatMap(splitGluedToken)) {
    if (isNeutralToken(token)) marks.push({ text: token, column });
    else if (isChordToken(token)) chords.push({ chord: token, column });
    else return null;
  }
  return { chords, marks };
}

/** Same as {@link readChordLine} for lines already in ChordPro: "[G] [D] | [Em] [C] (2x)". */
function readInlineChordLine(line: string): ChordLine | null {
  const chords: PositionedChord[] = [];
  const marks: PositionedMark[] = [];
  let column = 0;
  for (const { chord, lyrics } of parseInlineChords(line)) {
    if (chord !== null) {
      if (!isChordToken(chord)) return null;
      chords.push({ chord, column });
      column += chord.length;
    }
    const signs = readChordLine(lyrics);
    if (!signs || signs.chords.length > 0) return null;
    marks.push(...signs.marks.map((mark) => ({ ...mark, column: column + mark.column })));
    column += lyrics.length;
  }
  return chords.length > 0 ? { chords, marks } : null;
}

/** A plain line (without brackets) made only of chords and neutral tokens like "|" or "(2x)". */
export function isChordLine(line: string): boolean {
  return (readChordLine(line)?.chords.length ?? 0) > 0;
}

function chordLine({ chords, marks }: ChordLine): SheetLine {
  return marks.length > 0 ? { kind: 'chords', chords, marks } : { kind: 'chords', chords };
}

/** Chords and signs written above a lyric; the signs become annotations so they are kept. */
function chordsAbove({ chords, marks }: ChordLine): PositionedChord[] {
  return [...chords, ...marks.map(({ text, column }) => ({ chord: `*${text}`, column }))];
}

/** True when `next` is the lyric that belongs to the chord line above it. */
function isLyricBelow(next: string | undefined): next is string {
  return (
    next !== undefined &&
    next.trim() !== '' &&
    !next.includes('[') &&
    !next.includes('{') &&
    !next.trimStart().startsWith('#') &&
    !isChordLine(next)
  );
}

function cleanLine(line: string): string {
  return line.replace(/\t/g, '    ').replace(/\s+$/, '');
}

/** Parses a line with inline `[Chord]` annotations into segments. */
export function parseInlineChords(line: string): ChordSegment[] {
  const segments: ChordSegment[] = [];
  let lastIndex = 0;
  let currentChord: string | null = null;
  let match: RegExpExecArray | null;
  INLINE_CHORD_PATTERN.lastIndex = 0;

  while ((match = INLINE_CHORD_PATTERN.exec(line)) !== null) {
    const lyrics = line.slice(lastIndex, match.index);
    if (currentChord !== null || lyrics.length > 0) {
      segments.push({ chord: currentChord, lyrics });
    }
    currentChord = match[1].trim();
    lastIndex = match.index + match[0].length;
  }

  const tail = line.slice(lastIndex);
  if (currentChord !== null || tail.length > 0) {
    segments.push({ chord: currentChord, lyrics: tail });
  }
  return segments;
}

/** Moves each chord to the syllable it is played on, never past or onto the one before it. */
function anchorChords(sorted: PositionedChord[], lyrics: string): PositionedChord[] {
  let previous = -1;
  return sorted.map(({ chord, column }) => {
    const anchor = chordAnchor(lyrics, column);
    // Two chords on the same syllable: the second one stays where it was written.
    previous = anchor > previous ? anchor : Math.max(column, previous);
    return { chord, column: previous };
  });
}

/** Merges a chord line placed above a lyric line into inline segments. */
export function mergeChordsOverLyrics(chords: PositionedChord[], text: string): ChordSegment[] {
  const sorted = anchorChords(
    [...chords].sort((a, b) => a.column - b.column),
    text,
  );
  // A chord after the last word is played after it, so it does not touch the word.
  const hasTrailing = sorted.some(({ column }) => column >= text.length);
  const lyrics = hasTrailing ? `${text} ` : text;
  if (hasTrailing) {
    for (const item of sorted) if (item.column >= text.length) item.column = lyrics.length;
  }
  const segments: ChordSegment[] = [];
  const firstColumn = sorted[0]?.column ?? 0;

  if (firstColumn > 0 && lyrics.slice(0, firstColumn).length > 0) {
    segments.push({ chord: null, lyrics: lyrics.slice(0, firstColumn) });
  }

  sorted.forEach((item, index) => {
    const next = sorted[index + 1];
    const start = item.column;
    const end = next ? next.column : lyrics.length;
    let text = start < lyrics.length ? lyrics.slice(start, Math.max(start, end)) : '';
    // Chord placed beyond the end of the lyrics or stacked on the same word: keep them apart.
    if (text === '' && next) text = ' ';
    segments.push({ chord: item.chord, lyrics: text });
  });

  return segments;
}

function parseDirective(line: string): { name: string; value: string } | null {
  const labelled = SECTION_ATTRIBUTES_PATTERN.exec(line.trim());
  if (labelled) {
    const name = DIRECTIVE_ALIASES[labelled[1].toLowerCase()] ?? labelled[1].toLowerCase();
    if (name in SECTION_START) return { name, value: labelled[2].trim() };
  }
  const match = DIRECTIVE_PATTERN.exec(line.trim());
  if (!match) return null;
  const rawName = match[1].toLowerCase();
  return { name: DIRECTIVE_ALIASES[rawName] ?? rawName, value: (match[2] ?? '').trim() };
}

function applyMetadata(metadata: SheetMetadata, name: string, value: string): void {
  switch (name) {
    case 'title':
    case 'subtitle':
    case 'artist':
    case 'key':
      metadata[name] = value;
      return;
    case 'capo':
    case 'tempo': {
      const parsed = Number.parseInt(value, 10);
      if (Number.isFinite(parsed)) metadata[name] = parsed;
      return;
    }
    default:
      metadata.extra[name] = value;
  }
}

/**
 * Handles "[Refrão]" or "[Intro] G D". Returns null when the bracket is a chord.
 */
function parseLeadingLabel(line: string): { label: string; rest: string; line: ChordLine } | null {
  const match = LEADING_LABEL_PATTERN.exec(line.trim());
  if (!match) return null;
  const label = match[1].trim();
  const rest = match[2];
  if (isChordToken(label)) return null;
  const chords = readChordLine(rest.trim()) ?? readInlineChordLine(rest.trim());
  return chords ? { label, rest, line: chords } : null;
}

export function parseChordSheet(source: string): ChordSheet {
  const metadata: SheetMetadata = { extra: {} };
  const sections: SheetSection[] = [];
  let current: SheetSection = { kind: 'default', label: null, lines: [] };

  let pendingBreak: SheetSection['breakBefore'];
  const pushLine = (line: SheetLine) => current.lines.push(line);
  const closeSection = () => {
    while (current.lines[current.lines.length - 1]?.kind === 'empty') current.lines.pop();
    if (current.lines.length > 0 || current.kind !== 'default' || current.label) {
      if (pendingBreak) current.breakBefore = pendingBreak;
      pendingBreak = undefined;
      sections.push(current);
    }
    current = { kind: 'default', label: null, lines: [] };
  };

  const lines = source.replace(/\r\n?/g, '\n').split('\n');

  for (let i = 0; i < lines.length; i += 1) {
    const raw = cleanLine(lines[i]);

    const directive = parseDirective(raw);
    if (directive) {
      const { name, value } = directive;
      if (name === 'column_break' || name === 'new_page') {
        closeSection();
        pendingBreak = name;
      } else if (name in SECTION_START) {
        closeSection();
        const kind = SECTION_START[name];
        current = { kind, label: value || DEFAULT_SECTION_LABELS[kind], lines: [] };
      } else if (SECTION_END.has(name)) {
        closeSection();
      } else if (name === 'comment') {
        pushLine({ kind: 'comment', text: value });
      } else if (name === 'chorus') {
        pushLine({ kind: 'label', text: value || 'Refrão' });
      } else {
        applyMetadata(metadata, name, value);
      }
      continue;
    }

    if (current.kind === 'tab') {
      pushLine({ kind: 'tab', text: raw });
      continue;
    }

    if (raw.trim() === '') {
      // Blank lines only matter between content, not at the start of a section.
      if (current.lines.length > 0) pushLine({ kind: 'empty' });
      continue;
    }

    if (raw.trimStart().startsWith('#')) continue;

    const label = parseLeadingLabel(raw);
    if (label) {
      pushLine({ kind: 'label', text: label.label });
      if (label.rest.trim() !== '') {
        pushLine(chordLine(label.line));
      }
      continue;
    }

    const plain = readChordLine(raw);
    if (plain && plain.chords.length > 0) {
      const next = lines[i + 1];
      if (isLyricBelow(next)) {
        const segments = mergeChordsOverLyrics(chordsAbove(plain), cleanLine(next));
        pushLine({ kind: 'lyrics', segments });
        i += 1;
      } else {
        pushLine(chordLine(plain));
      }
      continue;
    }

    const inline = raw.includes('[') ? readInlineChordLine(raw) : null;
    if (inline) {
      pushLine(chordLine(inline));
      continue;
    }

    pushLine({ kind: 'lyrics', segments: parseInlineChords(raw) });
  }

  closeSection();
  return { metadata, sections };
}

/** Extracts only the metadata directives (useful when importing a .cho/.chopro file). */
export function extractMetadata(source: string): SheetMetadata {
  return parseChordSheet(source).metadata;
}

/** "G  D | Em (2x)" → "[G]  [D] | [Em] (2x)": signs and columns stay where they were. */
function bracketChords({ chords, marks = [] }: { chords: PositionedChord[]; marks?: PositionedMark[] }) {
  let out = '';
  let column = 0;
  for (const item of sortByColumn(chords, marks)) {
    const gap = Math.max(item.column - column, 0);
    out += ' '.repeat(gap) + (item.isChord ? `[${item.text}]` : item.text);
    column += gap + item.text.length;
  }
  return out;
}

/** Chords and signs of a line in reading order. */
export function sortByColumn(chords: PositionedChord[], marks: PositionedMark[] = []) {
  return [
    ...chords.map(({ chord, column }) => ({ text: chord, column, isChord: true })),
    ...marks.map(({ text, column }) => ({ text, column, isChord: false })),
  ].sort((a, b) => a.column - b.column);
}

function serializeSegments(segments: ChordSegment[]): string {
  return segments.map((s) => `${s.chord !== null ? `[${s.chord}]` : ''}${s.lyrics}`).join('');
}

function serializeLine(line: SheetLine): string {
  switch (line.kind) {
    case 'lyrics':
      return serializeSegments(line.segments);
    case 'chords':
      return bracketChords(line);
    case 'label':
      return `[${line.text}]`;
    case 'comment':
      return `{comment: ${line.text}}`;
    case 'tab':
      return line.text;
    case 'empty':
      return '';
  }
}

const SECTION_DIRECTIVES: Record<SectionKind, [string, string]> = {
  default: ['start_of_part', 'end_of_part'],
  verse: ['start_of_verse', 'end_of_verse'],
  chorus: ['start_of_chorus', 'end_of_chorus'],
  bridge: ['start_of_bridge', 'end_of_bridge'],
  intro: ['start_of_intro', 'end_of_intro'],
  solo: ['start_of_solo', 'end_of_solo'],
  tab: ['start_of_tab', 'end_of_tab'],
};

/**
 * Serialises a sheet back to ChordPro text, for exporting. Lines that are not
 * part of the sheet ("# comments") are not written: to rewrite what the person
 * typed, use {@link normalizeToChordPro}.
 */
export function toChordPro(sheet: ChordSheet, options: { includeMetadata?: boolean } = {}): string {
  const out: string[] = [];
  if (options.includeMetadata) {
    const { title, subtitle, artist, key, capo, tempo, extra } = sheet.metadata;
    if (title) out.push(`{title: ${title}}`);
    if (subtitle) out.push(`{subtitle: ${subtitle}}`);
    if (artist) out.push(`{artist: ${artist}}`);
    if (key) out.push(`{key: ${key}}`);
    if (capo !== undefined) out.push(`{capo: ${capo}}`);
    if (tempo !== undefined) out.push(`{tempo: ${tempo}}`);
    Object.entries(extra).forEach(([name, value]) => out.push(`{${name}: ${value}}`));
  }

  sheet.sections.forEach((section) => {
    if (section.breakBefore) out.push(`{${section.breakBefore}}`);
    const isNamed = section.kind !== 'default' || section.label !== null;
    const [start, end] = SECTION_DIRECTIVES[section.kind];
    if (isNamed) {
      const hasCustomLabel = section.label && section.label !== DEFAULT_SECTION_LABELS[section.kind];
      out.push(hasCustomLabel ? `{${start}: ${section.label}}` : `{${start}}`);
    }
    section.lines.forEach((line) => out.push(serializeLine(line)));
    if (isNamed) out.push(`{${end}}`);
  });

  return out.join('\n');
}

/** Text of a label that can become a section: "[Refrão] (2x)" is named "Refrão (2x)". */
function sectionLabel(line: string): { name: string; chords: ChordLine | null; indent: number } | null {
  const found = parseLeadingLabel(line);
  if (!found || !found.label || isAnnotation(found.label)) return null;
  const rest = found.rest.trim();
  if (found.line.chords.length === 0) {
    return { name: rest ? `${found.label} ${rest}` : found.label, chords: null, indent: 0 };
  }
  return { name: found.label, chords: found.line, indent: line.length - rest.length };
}

/**
 * Converts any supported input (including chords-over-lyrics) to inline ChordPro.
 * Works on the text itself: chord lines get their chords inline, labels such as
 * "[Refrão]" become sections ({start_of_chorus: Refrão}) and everything else is
 * copied as typed.
 */
export function normalizeToChordPro(source: string): string {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  /** Section already written with directives: its lines are never moved to another section. */
  let written: string | null = null;
  /** Directive that ends the section opened by a label. */
  let pendingEnd: string | null = null;
  /** Width of "[Solo] " before the chords, removed from the lines aligned under them. */
  let indent = 0;

  const closeLabelled = () => {
    if (!pendingEnd) return;
    let end = out.length;
    while (out[end - 1] === '') end -= 1;
    out.splice(end, 0, `{${pendingEnd}}`);
    pendingEnd = null;
  };

  for (let i = 0; i < lines.length; i += 1) {
    let line = cleanLine(lines[i]);
    const directive = parseDirective(line);

    if (directive) {
      const { name } = directive;
      const isEnd = SECTION_END.has(name);
      if (name in SECTION_START || isEnd || ['chorus', 'column_break', 'new_page'].includes(name)) {
        closeLabelled();
        if (name !== 'chorus') written = name in SECTION_START ? name : null;
      }
      out.push(line);
      continue;
    }
    if (written === 'start_of_tab') {
      out.push(line);
      continue;
    }

    const label = written ? null : sectionLabel(line);
    if (label) {
      closeLabelled();
      const [start, end] = SECTION_DIRECTIVES[labelKind(label.name)];
      out.push(`{${start}: ${label.name}}`);
      if (label.chords) out.push(bracketChords(label.chords));
      pendingEnd = end;
      indent = label.indent;
      // The label no longer needs a blank line to stand out.
      while (i + 1 < lines.length && lines[i + 1].trim() === '') {
        if (label.chords) break;
        i += 1;
      }
      continue;
    }

    const isAligned = indent > 0 && line.trim() !== '' && line.slice(0, indent).trim() === '';
    if (!isAligned || !(isChordLine(line) || readInlineChordLine(line))) indent = 0;
    const plain = readChordLine(line);
    if (plain && plain.chords.length > 0) {
      const next = lines[i + 1];
      if (isLyricBelow(next)) {
        out.push(serializeSegments(mergeChordsOverLyrics(chordsAbove(plain), cleanLine(next))));
        i += 1;
        indent = 0;
      } else {
        out.push(bracketChords(plain).slice(indent));
      }
      continue;
    }
    line = line.slice(indent);
    const inner = /^(\s*\[[^\]]+\]\s*)(\S.*)$/.exec(line);
    const afterLabel = inner && parseLeadingLabel(line) ? readChordLine(inner[2]) : null;
    out.push(inner && afterLabel ? inner[1] + bracketChords(afterLabel) : line);
  }
  closeLabelled();
  return out.join('\n');
}

/** True when both texts have the same letters, ignoring spaces, brackets, order and how sections are marked. */
export function hasSameText(a: string, b: string): boolean {
  const letters = (text: string) =>
    [
      ...text
        .replace(/^[ \t]*\{(?:start|end)_of_\w+(?::(.*))?\}[ \t]*$/gm, (_, label?: string) => label ?? '')
        .replace(/[\s[\]*]/g, ''),
    ]
      .sort()
      .join('');
  return letters(a) === letters(b);
}
