import {
  canonicalKey,
  isChordLine,
  isChordToken,
  isRealKey,
  isValidKey,
  MAX_CAPO,
  mod12,
  moveKey,
  noteToSemitone,
  parseChord,
} from '../chords';

/** What a page, a photo or a pasted text says about the key and the capo of its chords. */

const NOTE = '[A-G](?:[#♯b♭](?![a-z]))?m?(?![a-z#])';
/** "tom: D (forma dos acordes no tom de C)": the chords are written in C and sound in D. */
const SHAPES_KEY = new RegExp(`\\bforma[^\\n]{0,40}?\\b(?:de|em|:)\\s*(${NOTE})`, 'i');
const STATED_KEY = new RegExp(`\\b(?:tom|ton|key)\\s*[:：]\\s*(${NOTE})`, 'i');
/** In the header of a photo the colon is often not read. */
const STATED_KEY_LOOSE = new RegExp(`\\b(?:tom|ton|key)\\s*[:：]?\\s*(${NOTE})`, 'i');

function readKey(pattern: RegExp, text: string): string | null {
  const found = pattern.exec(text)?.[1];
  if (!found) return null;
  const key = found[0].toUpperCase() + found.slice(1).toLowerCase().replace('♯', '#').replace('♭', 'b');
  return isValidKey(key) ? key : null;
}

/** Key named next to "Tom", preferring the key of the shapes when both are there. */
export function readWrittenKey(text: string, loose = false): string | null {
  return readKey(SHAPES_KEY, text) ?? readKey(loose ? STATED_KEY_LOOSE : STATED_KEY, text);
}

export function readCapo(text: string): number | null {
  const match = /\bcapo(?:traste)?\b[^0-9\n]{0,20}(\d{1,2})(?!\d)/i.exec(text);
  const capo = match ? Number(match[1]) : 0;
  return match && capo <= MAX_CAPO ? capo : null;
}

function chordsOf(content: string): string[] {
  return content.split('\n').flatMap((line) => {
    const inline = [...line.matchAll(/\[([^\]]+)\]/g)].map((match) => match[1]).filter(isChordToken);
    const rest = line.replace(/\[[^\]]*\]/g, ' ');
    return inline.length === 0 && isChordLine(rest)
      ? rest.split(/[\s|()]+/).filter((token) => token && isChordToken(token))
      : inline;
  });
}

const MAJOR_SCALE: Record<number, string> = { 0: 'M', 2: 'm', 4: 'm', 5: 'M', 7: 'M', 9: 'm', 11: 'd' };
const MINOR_SCALE: Record<number, string> = { 0: 'm', 2: 'd', 3: 'M', 5: 'm', 7: 'mM', 8: 'M', 10: 'M' };

/**
 * Key that holds most of the chords, leaning to the ones that open and close
 * the song. A guess: the person confirms it.
 */
export function guessKey(content: string): string | null {
  const chords = chordsOf(content).flatMap((token) => {
    const chord = parseChord(token);
    const root = chord && noteToSemitone(chord.root);
    if (!chord || root === null) return [];
    const kind = /^(?:dim|[°º]|m7?\(?(?:b5|5-))/.test(chord.quality)
      ? 'd'
      : /^m(?!aj)/.test(chord.quality)
        ? 'm'
        : 'M';
    return [{ name: chord.root, root, kind }];
  });
  if (chords.length === 0) return null;

  let best = { score: -1, root: 0, minor: false };
  for (const minor of [false, true]) {
    const scale = minor ? MINOR_SCALE : MAJOR_SCALE;
    for (let root = 0; root < 12; root += 1) {
      const isTonic = (chord: (typeof chords)[number]) =>
        chord.root === root && chord.kind === (minor ? 'm' : 'M');
      const inKey = chords.filter((chord) => scale[mod12(chord.root - root)]?.includes(chord.kind)).length;
      const score =
        (6 * inKey + 3 * chords.filter(isTonic).length) / chords.length +
        (isTonic(chords[0]) ? 1.5 : 0) +
        (isTonic(chords[chords.length - 1]) ? 0.8 : 0);
      if (score > best.score) best = { score, root, minor };
    }
  }
  const suffix = best.minor ? 'm' : '';
  const written = chords.find((chord) => chord.root === best.root)?.name;
  if (written && isRealKey(written + suffix)) return written + suffix;
  return moveKey(`C${suffix}`, best.root);
}

/**
 * Key the chords are written in. Pages with a capo may name the key that sounds;
 * then the chords themselves tell.
 */
export function writtenKey(stated: string | null, content: string, capo: number): string | null {
  const guess = guessKey(content);
  if (!stated) return guess;
  return guess && capo > 0 && canonicalKey(guess) === moveKey(stated, -capo) ? guess : stated;
}

/** With a capo, chords kept as they were written sound higher. */
export function soundingKeyOf(key: string, capo: number): string {
  return capo > 0 ? moveKey(key, capo) : key;
}
