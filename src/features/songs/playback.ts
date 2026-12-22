import {
  canonicalKey,
  isRealKey,
  mod12,
  moveKey,
  preferredAccidental,
  semitonesBetweenKeys,
  shapesKey,
  type Spelling,
} from '../chords';

export interface PlaybackInput {
  /** Key the content was written in. */
  originalKey: string;
  /** Key that should sound (library current key or repertoire override). */
  soundingKey: string;
  capo: number;
}

export interface PlaybackDisplay {
  /** Semitones applied to every chord of the content. */
  semitones: number;
  /** Key of the chord shapes shown on screen (differs from soundingKey when a capo is used). */
  shapesKey: string;
  /** How the chords are written: the signature of `shapesKey`, or as typed when nothing moves. */
  spelling: Spelling;
}

/**
 * Chords are displayed as the shapes to play: with capo N they are moved
 * N semitones down so the result still sounds in `soundingKey`.
 */
export function computePlaybackDisplay({ originalKey, soundingKey, capo }: PlaybackInput): PlaybackDisplay {
  const raw = semitonesBetweenKeys(originalKey, soundingKey) - capo;
  const semitones = mod12(raw) > 6 ? mod12(raw) - 12 : mod12(raw);
  if (semitones === 0 && isRealKey(originalKey)) {
    return { semitones, shapesKey: originalKey, spelling: preferredAccidental(originalKey) };
  }
  const shapes = shapesKey(soundingKey, capo);
  return { semitones, shapesKey: shapes, spelling: { key: shapes } };
}

/** Moves the sounding key, going back to the author's spelling when it reaches the original key. */
export function stepKey(soundingKey: string, delta: number, originalKey: string): string {
  const next = moveKey(soundingKey, delta);
  return next === canonicalKey(originalKey) && isRealKey(originalKey) ? originalKey : next;
}

/** Pixels per second for each auto-scroll level (1..10). */
export const AUTO_SCROLL_SPEEDS = [6, 10, 14, 19, 25, 32, 40, 50, 62, 76] as const;

export function autoScrollPixelsPerSecond(level: number): number {
  const index = Math.min(AUTO_SCROLL_SPEEDS.length, Math.max(1, Math.round(level))) - 1;
  return AUTO_SCROLL_SPEEDS[index];
}

export interface PageMetrics {
  offset: number;
  viewport: number;
  content: number;
}

/** Part of a page that stays on screen when it is turned, so no line is lost. */
const PAGE_OVERLAP = 0.15;

const lastOffset = ({ viewport, content }: PageMetrics) => Math.max(0, content - viewport);

export function nextPageOffset(metrics: PageMetrics, direction: 1 | -1): number {
  const target = metrics.offset + direction * metrics.viewport * (1 - PAGE_OVERLAP);
  return Math.min(lastOffset(metrics), Math.max(0, target));
}

export function pageEdges(metrics: PageMetrics): { atStart: boolean; atEnd: boolean } {
  const measured = metrics.viewport > 0 && metrics.content > 0;
  return { atStart: metrics.offset <= 4, atEnd: measured && metrics.offset >= lastOffset(metrics) - 4 };
}
