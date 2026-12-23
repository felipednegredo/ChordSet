import { chordText, type DisplayToken } from '../chords';
import { CHORD_WIDTHS, LYRIC_WIDTHS } from './fontMetrics';

/** Least space between two chords, in multiples of the font size. */
export const CHORD_GAP = 0.35;
/** For signs missing in the tables. */
const UNKNOWN_WIDTH = 0.7;

type Widths = Record<number, string>;

function byCharacter(widths: Widths): Map<string, number> {
  const map = new Map<string, number>();
  for (const [width, characters] of Object.entries(widths)) {
    for (const character of characters) map.set(character, Number(width) / 1000);
  }
  return map;
}

const CHORD = byCharacter(CHORD_WIDTHS);
const LYRIC = byCharacter(LYRIC_WIDTHS);

function measure(text: string, widths: Map<string, number>): number {
  let total = 0;
  for (const character of text) total += widths.get(character) ?? UNKNOWN_WIDTH;
  return total;
}

/** Width of a chord in multiples of the font size. */
export const chordWidth = (chord: string) => measure(chord, CHORD);
/** Width of a piece of lyrics in multiples of the font size. */
export const lyricWidth = (text: string) => measure(text, LYRIC);

/**
 * Space to add after each token of a line, in multiples of the font size. A chord
 * runs over the words after it, so "Em7" on "Eu" leaves no hole in the lyrics;
 * space is added only where it would touch the next chord or go past the end of
 * its word by more than `overhang` (the margin, if the line breaks there).
 * `label` gives the text shown for a chord.
 */
export function chordSpacing(
  words: DisplayToken[][],
  overhang: number,
  label: (chord: string) => string = chordText,
): number[][] {
  const spacing = words.map((word) => word.map(() => 0));
  const tokens = words.flatMap((word, w) => word.map((token, t) => ({ token, w, t })));
  /** What is left of the last chord and its gap after the current position. */
  let pending = 0;

  tokens.forEach(({ token, w, t }, index) => {
    if (token.chord !== null) {
      if (index > 0 && pending > 0) spacing[tokens[index - 1].w][tokens[index - 1].t] += pending;
      pending = chordWidth(label(token.chord)) + CHORD_GAP;
    }
    pending -= lyricWidth(token.text);
    const excess = pending - CHORD_GAP - overhang;
    if (t === words[w].length - 1 && excess > 0) {
      spacing[w][t] += excess;
      pending -= excess;
    }
  });
  return spacing;
}
