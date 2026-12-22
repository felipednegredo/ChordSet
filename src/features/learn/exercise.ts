import {
  chordPitches,
  getChordInstrument,
  getFingerings,
  isAnnotation,
  mod12,
  noteToSemitone,
  semitoneToNote,
  type ChordInstrumentId,
  type ChordSheet,
} from '../chords';

export interface Target {
  label: string;
  shape: string;
  pitches: number[];
  midi?: number;
  lyric?: string;
}

export function passages(sheet: ChordSheet) {
  const result: { label: string; chords: string[]; lyrics: string[] }[] = [];
  for (const section of sheet.sections) {
    let label = section.label;
    let chords: string[] = [];
    let lyrics: string[] = [];
    let pending: number[] = [];
    function flush() {
      if (chords.length) result.push({ label: label ?? `Trecho ${result.length + 1}`, chords, lyrics });
      chords = [];
      lyrics = [];
      pending = [];
    }
    for (const line of section.lines) {
      if (line.kind === 'label') {
        flush();
        label = line.text;
      }
      if (line.kind === 'chords') {
        pending = [];
        for (const item of line.chords) {
          pending.push(chords.length);
          chords.push(item.chord);
          lyrics.push('');
        }
      }
      if (line.kind === 'lyrics') {
        if (!line.segments.some((segment) => segment.chord)) {
          const text = line.segments
            .map((segment) => segment.lyrics)
            .join('')
            .trim();
          if (text && pending.length) {
            for (const index of pending) lyrics[index] = text;
            pending = [];
          } else if (text && lyrics.length) {
            lyrics[lyrics.length - 1] = [lyrics[lyrics.length - 1], text].filter(Boolean).join('\n');
          }
        } else {
          pending = [];
          let prefix = '';
          for (const segment of line.segments) {
            if (segment.chord && !isAnnotation(segment.chord)) {
              chords.push(segment.chord);
              lyrics.push((prefix + segment.lyrics).trim());
              prefix = '';
            } else {
              prefix += segment.lyrics;
            }
          }
        }
      }
    }
    flush();
  }
  return result;
}

export function chordTargets(shapes: string[], capo: number, lyrics: string[] = []): Target[] {
  return shapes.flatMap((shape, index) => {
    const chord = chordPitches(shape);
    return chord
      ? [
          {
            shape,
            label: shape,
            pitches: chord.pitchClasses.map((p) => mod12(p + capo)),
            lyric: lyrics[index],
          },
        ]
      : [];
  });
}

export function stringTargets(shape: string, instrument: ChordInstrumentId, capo: number): Target[] {
  const strings = getChordInstrument(instrument).strings;
  const frets = getFingerings(shape, instrument)[0]?.frets ?? [];
  return frets.flatMap((fret, i) => {
    if (fret < 0) return [];
    const midi = strings[i] + fret + capo;
    return [
      {
        shape,
        midi,
        pitches: [mod12(midi)],
        label: `${strings.length - i}ª corda · ${semitoneToNote(midi)}${Math.floor(midi / 12) - 1}`,
      },
    ];
  });
}

// One entry per attack: beats until the next attack, optionally followed by sounding beats.
export function readRhythm(text: string, count: number) {
  const values = text
    .trim()
    .split(/\s+/)
    .map((token) => {
      if (!/^\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?$/.test(token)) return null;
      const [gap, hold] = token.replace(/,/g, '.').split('/').map(Number);
      return gap >= 0.25 && gap <= 32 && (hold === undefined || (hold > 0 && hold <= gap))
        ? { gap, hold }
        : null;
    });
  if ((values.length !== 1 && values.length !== count) || values.some((v) => !v)) return null;
  return Array.from({ length: count }, (_, i) => values[values.length === 1 ? 0 : i]!);
}

export interface Timing {
  gap: number;
  hold?: number;
}
export interface Take {
  at: number;
  end: number;
  correct: boolean | null;
  clarity: number | null;
}
export function grade(targets: Target[], takes: (Take | undefined)[], timing: Timing[] | null, bpm: number) {
  const beat = 60000 / bpm;
  let start = 0;
  return targets.map((target, i) => {
    const take = takes[i];
    const previous = takes[i - 1];
    const gap = take && previous ? take.at - previous.at : null;
    const delta = gap !== null && timing && i > 0 ? gap - timing[i - 1].gap * beat : null;
    const offset = timing && take ? take.at - start : null;
    const hold = timing?.[i].hold;
    const duration = take ? take.end - take.at : null;
    start += (timing?.[i].gap ?? 0) * beat;
    return {
      target,
      take,
      gap,
      delta,
      offset,
      duration,
      holdError: duration !== null && hold !== undefined ? duration - hold * beat : null,
    };
  });
}

/** Explicit scientific pitch notation for a melody exercise, in concert pitch. */
export function melodyTargets(text: string): Target[] {
  const targets: Target[] = [];
  for (const token of text.trim().split(/\s+/)) {
    const match = /^([A-G][b#]?)([2-6])$/.exec(token);
    if (!match) return [];
    const midi =
      (Number(match[2]) + 1) * 12 +
      noteToSemitone(match[1][0])! +
      (match[1].endsWith('#') ? 1 : match[1].endsWith('b') ? -1 : 0);
    if (midi < 36 || midi > 88) return [];
    targets.push({ shape: '', label: token, midi, pitches: [mod12(midi)] });
  }
  return targets;
}
