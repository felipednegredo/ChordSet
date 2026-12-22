import { canonicalKey, moveKey } from './spelling';

export const MAX_CAPO = 11;

export function clampCapo(capo: number): number {
  if (!Number.isFinite(capo)) return 0;
  return Math.min(MAX_CAPO, Math.max(0, Math.round(capo)));
}

/**
 * Key of the chord shapes played when a capo is used.
 * Example: sounding key B with capo 2 → shapes in A.
 */
export function shapesKey(soundingKey: string, capo: number): string {
  return capo > 0 ? moveKey(soundingKey, -capo) : canonicalKey(soundingKey);
}
