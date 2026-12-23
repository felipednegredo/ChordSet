/**
 * Where a chord written above a lyric belongs. In a pasted cifra the chord sits
 * over the vowel ("Bm" over the "u" of "Tu"); in ChordPro it opens the syllable
 * ("[Bm]Tu"). The division is the Portuguese one, by spelling alone: good enough
 * to place a chord, not a hyphenation dictionary.
 */

const LETTER = /[A-Za-zÀ-ÖØ-öø-ÿ]/;
const VOWEL = /[aeiouáàâãäéèêëíìîïóòôõöúùûü]/;
/** Consonants that open a syllable together: "gló-ria", "fi-lho". */
const ONSET_PAIR = /^(?:[bcdfgptv][lr]|[clnpst]h)$/;
/** "i" and "u" that do not join the vowel before them: "ra-i-nha", "ca-ir", "a-in-da". */
const STRESSED_GLIDE = /^[iu](?:nh|[lmnrz](?![aeiouáàâãéêíóôõúh]))/;

/** Indexes where each syllable of the word starts. */
export function syllableStarts(word: string): number[] {
  const text = word.toLowerCase();
  const isNucleus = (i: number): boolean => {
    const next = text[i + 1] ?? '';
    // "que", "igual": the "u" is part of the consonant.
    if (text[i] === 'u' && /[qg]/.test(text[i - 1] ?? '') && VOWEL.test(next)) return false;
    if (text[i] === 'y') return !VOWEL.test(next);
    return VOWEL.test(text[i]);
  };
  const joinsPrevious = (i: number): boolean => {
    const pair = text.slice(i - 1, i + 1);
    if (/^(?:ã[eo]|õe)$/.test(pair)) return true;
    return /^(?:[aeoáàâéêóôu]i|[aeoáàâéêóôi]u)$/.test(pair) && !STRESSED_GLIDE.test(text.slice(i));
  };

  const starts = [0];
  let previous = -1;
  let glided = false;
  for (let i = 0; i < text.length; i += 1) {
    if (!isNucleus(i)) continue;
    if (previous === i - 1 && previous >= 0 && !glided && joinsPrevious(i)) {
      glided = true;
    } else {
      if (previous >= 0) {
        let start = i;
        if (start - 1 > previous && text[start - 1] === 'u') start -= 1;
        if (start - 1 > previous) start -= 1;
        if (start - 1 > previous && ONSET_PAIR.test(text.slice(start - 1, start + 1))) start -= 1;
        starts.push(start);
      }
      glided = false;
    }
    previous = i;
  }
  return starts;
}

/**
 * Index of the lyric where a chord written at `column` belongs: the start of the
 * syllable below it, or of the next word when it is over the space just before it.
 * Returns the length of the lyric for a chord after the last word.
 */
export function chordAnchor(lyrics: string, column: number): number {
  const gap = /^[,.;:!?…)]*(?:\s(?=\S)|\s*$)/.exec(lyrics.slice(column));
  if (gap) return Math.min(column + gap[0].length, lyrics.length);
  if (!LETTER.test(lyrics[column])) return column;

  let start = column;
  while (start > 0 && LETTER.test(lyrics[start - 1])) start -= 1;
  let end = column;
  while (end < lyrics.length && LETTER.test(lyrics[end])) end += 1;
  const starts = syllableStarts(lyrics.slice(start, end));
  return start + Math.max(...starts.filter((index) => start + index <= column));
}
