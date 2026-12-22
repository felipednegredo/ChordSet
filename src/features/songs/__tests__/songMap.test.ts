import { partsOfContent } from '../songMap';

describe('partsOfContent', () => {
  it('lists the parts in order with their length', () => {
    const parts = partsOfContent(
      '[Intro]\nG  D\n\n[Refrão]\nC\nCanto alto\nG\nOutra vez\n\n[Ponte]\n[Em]Se for longa',
    );
    expect(parts.map(({ kind, label, lines }) => [kind, label, lines])).toEqual([
      ['intro', 'Intro', 1],
      ['chorus', 'Refrão', 2],
      ['bridge', 'Ponte', 1],
    ]);
  });

  it('has nothing to draw for an empty song', () => {
    expect(partsOfContent('')).toEqual([]);
    expect(partsOfContent('\n\n')).toEqual([]);
  });
});
