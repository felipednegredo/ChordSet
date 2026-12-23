import { parseChord } from './chord';
import { simplifyChord } from './harmony';
import { type Spelling, spellChord } from './spelling';
import type { ChordSegment, ChordSheet, SectionKind, SheetLine, SheetSection } from './types';

/** Returns a new sheet with `map` applied to every chord. The input is not mutated. */
export function mapSheetChords(sheet: ChordSheet, map: (chord: string) => string): ChordSheet {
  const mapLine = (line: SheetLine): SheetLine => {
    if (line.kind === 'lyrics') {
      return {
        kind: 'lyrics',
        segments: line.segments.map((s) => ({
          chord: s.chord === null ? null : map(s.chord),
          lyrics: s.lyrics,
        })),
      };
    }
    if (line.kind === 'chords') {
      return { ...line, chords: line.chords.map((c) => ({ ...c, chord: map(c.chord) })) };
    }
    return line;
  };

  return {
    metadata: sheet.metadata,
    sections: sheet.sections.map((section) => ({ ...section, lines: section.lines.map(mapLine) })),
  };
}

/**
 * Returns a new sheet with every chord transposed. The input is not mutated.
 * Without transposition the chords stay as the author wrote them, unless a key is given to rewrite them.
 */
export function transposeSheet(
  sheet: ChordSheet,
  semitones: number,
  spelling: Spelling = 'sharp',
): ChordSheet {
  if (semitones % 12 === 0 && typeof spelling === 'string') return sheet;
  return mapSheetChords(sheet, (chord) => spellChord(chord, semitones, spelling));
}

/** Replaces extended chords with basic triads (see {@link simplifyChord}). */
export function simplifySheet(sheet: ChordSheet): ChordSheet {
  return mapSheetChords(sheet, simplifyChord);
}

const LABEL_KINDS: [RegExp, SectionKind][] = [
  [/^(?:refr[aã]o|coro|chorus)\b/, 'chorus'],
  [/^(?:ponte|bridge)\b/, 'bridge'],
  [/^(?:solo|interl[uú]dio|instrumental|riff)\b/, 'solo'],
  [/^(?:intro|introdu[cç][aã]o)(?![a-z])/, 'intro'],
  [/^(?:verso|verse|estrofe|(?:primeira|segunda|terceira|quarta) (?:parte|estrofe)|parte)\b/, 'verse'],
];

/** Section meant by a label written in the text: "Refrão 2x" → chorus. */
export function labelKind(label: string): SectionKind {
  const text = label.trim().toLowerCase();
  // "\b" does not see "ã" as a letter, hence the padding after the word.
  return LABEL_KINDS.find(([pattern]) => pattern.test(`${text} `))?.[1] ?? 'default';
}

/**
 * Turns the labels of pasted cifras ("[Refrão]") into real sections, so they look
 * the same as {soc}/{eoc}. A labelled section goes until the next label.
 */
export function splitLabelledSections(sheet: ChordSheet): ChordSheet {
  const sections = sheet.sections.flatMap((section): SheetSection[] => {
    if (section.kind !== 'default') return [section];
    const parts: SheetSection[] = [{ ...section, lines: [] }];
    for (const line of section.lines) {
      if (line.kind === 'label') parts.push({ kind: labelKind(line.text), label: line.text, lines: [] });
      else parts[parts.length - 1].lines.push(line);
    }
    if (parts.length > 1 && parts[0].lines.length === 0) {
      parts.shift();
      if (section.breakBefore) parts[0].breakBefore = section.breakBefore;
    }
    return parts;
  });
  return { metadata: sheet.metadata, sections };
}

/** Chords of a sheet, in order of first appearance, with how many times each one is played. */
export function countChords(sheet: ChordSheet): Map<string, number> {
  const count = new Map<string, number>();
  const add = (chord: string | null) => {
    if (chord !== null && parseChord(chord)) count.set(chord, (count.get(chord) ?? 0) + 1);
  };
  for (const section of sheet.sections) {
    for (const line of section.lines) {
      if (line.kind === 'lyrics') line.segments.forEach((s) => add(s.chord));
      if (line.kind === 'chords') line.chords.forEach((c) => add(c.chord));
    }
  }
  return count;
}

/** Distinct chords of a sheet, in order of first appearance (used for the diagram strip). */
export function collectChords(sheet: ChordSheet): string[] {
  return [...countChords(sheet).keys()];
}

export interface DisplayToken {
  chord: string | null;
  text: string;
}

/**
 * Splits segments into word-sized tokens so the renderer can wrap long lines
 * at word boundaries while keeping each chord above the right syllable.
 * Tokens that belong to the same word (e.g. "Gran[D]de") are grouped together
 * so a line break never splits a word.
 */
export function toDisplayWords(segments: ChordSegment[]): DisplayToken[][] {
  const words: DisplayToken[][] = [];
  let currentWord: DisplayToken[] = [];

  const flush = () => {
    if (currentWord.length > 0) words.push(currentWord);
    currentWord = [];
  };

  segments.forEach((segment) => {
    let lyrics = segment.lyrics;
    // A chord placed on the space before a word belongs to that word ("cima [G] da" → G over "da").
    const leading = /^\s+/.exec(lyrics)?.[0] ?? '';
    if (leading && segment.chord !== null && lyrics.length > leading.length) {
      if (currentWord.length > 0) currentWord[currentWord.length - 1].text += leading;
      flush();
      lyrics = lyrics.slice(leading.length);
    }

    const pieces = lyrics.match(/\S+\s*|\s+/g) ?? [''];
    pieces.forEach((piece, index) => {
      const chord = index === 0 ? segment.chord : null;
      if (/^\s/.test(piece)) flush();
      currentWord.push({ chord, text: piece });
      if (/\s$/.test(piece)) flush();
    });
  });

  flush();
  return words;
}

/** Plain lyrics of a line, used when chords are hidden. */
export function lyricsOnly(segments: ChordSegment[]): string {
  return segments.map((s) => s.lyrics).join('');
}

export function hasChords(sheet: ChordSheet): boolean {
  return sheet.sections.some((section) =>
    section.lines.some(
      (line) =>
        line.kind === 'chords' || (line.kind === 'lyrics' && line.segments.some((s) => s.chord !== null)),
    ),
  );
}
