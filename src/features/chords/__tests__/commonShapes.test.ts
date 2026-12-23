import { findFingerings } from '../diagrams';
import { MAJOR_KEYS } from '../spelling';

const QUALITIES = ['', 'm', '7', 'm7', '7M'];

/**
 * First guitar shape of the 60 most played chords. The same table is in
 * `docs/product-evolution/diagramas-60-acordes.md` for a musician to review:
 * change both together.
 */
const SHAPES: Record<(typeof MAJOR_KEYS)[number], string> = {
  C: 'x32010 x35543 x32310 x35343 x32000',
  Db: 'x46664 x46654 x46464 x46454 x46564',
  D: 'xx0232 xx0231 xx0212 xx0211 xx0222',
  Eb: 'x68886 x68876 x68686 x68676 xx1333',
  E: '022100 022000 020100 020000 021100',
  F: '133211 133111 131211 131111 xx3210',
  'F#': '244322 244222 242322 242222 243322',
  G: '320003 355333 320001 353333 320002',
  Ab: '466544 466444 464544 464444 465544',
  A: 'x02220 x02210 x02020 x02010 x02120',
  Bb: 'x13331 x13321 x13131 x13121 x13231',
  B: 'x24442 x24432 x21202 x20202 x24342',
};

const shapesOf = (root: string) =>
  QUALITIES.map((quality) =>
    findFingerings(root + quality, 'guitar')[0]
      .frets.map((fret) => (fret < 0 ? 'x' : fret))
      .join(''),
  );

describe('the 60 most played guitar chords', () => {
  it.each(MAJOR_KEYS)('%s', (root) => {
    expect(shapesOf(root).join(' ')).toBe(SHAPES[root]);
  });
});
