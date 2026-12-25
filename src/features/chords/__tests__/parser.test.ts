import {
  hasSameText,
  isChordLine,
  normalizeToChordPro,
  parseChordSheet,
  parseInlineChords,
  toChordPro,
} from '../parser';
import {
  collectChords,
  simplifySheet,
  splitLabelledSections,
  toDisplayWords,
  transposeSheet,
} from '../sheet';
import { labelKind } from '../sectionKind';

const SAMPLE = `{title: Grande é o Senhor}
{artist: Exemplo}
{key: G}
{capo: 2}

[G]Grande é o Senhor
[C]Digno de louvor
[Em]Na cidade do nosso Deus
[D]Seu santo monte`;

describe('parseInlineChords', () => {
  it('separates chords from lyrics', () => {
    expect(parseInlineChords('[G]Grande é o [C]Senhor')).toEqual([
      { chord: 'G', lyrics: 'Grande é o ' },
      { chord: 'C', lyrics: 'Senhor' },
    ]);
  });

  it('keeps lyrics before the first chord', () => {
    expect(parseInlineChords('Oh [Am]vem')).toEqual([
      { chord: null, lyrics: 'Oh ' },
      { chord: 'Am', lyrics: 'vem' },
    ]);
  });

  it('handles consecutive chords and chords at the end', () => {
    expect(parseInlineChords('[G][D/F#]fim[C]')).toEqual([
      { chord: 'G', lyrics: '' },
      { chord: 'D/F#', lyrics: 'fim' },
      { chord: 'C', lyrics: '' },
    ]);
  });
});

describe('parseChordSheet', () => {
  it('reads ChordPro metadata directives', () => {
    const sheet = parseChordSheet(SAMPLE);
    expect(sheet.metadata).toEqual({
      title: 'Grande é o Senhor',
      artist: 'Exemplo',
      key: 'G',
      capo: 2,
      extra: {},
    });
  });

  it('produces lyric lines with chord segments', () => {
    const sheet = parseChordSheet(SAMPLE);
    const lines = sheet.sections[0].lines.filter((line) => line.kind === 'lyrics');
    expect(lines).toHaveLength(4);
    expect(lines[0]).toEqual({ kind: 'lyrics', segments: [{ chord: 'G', lyrics: 'Grande é o Senhor' }] });
    expect(lines[2]).toEqual({
      kind: 'lyrics',
      segments: [{ chord: 'Em', lyrics: 'Na cidade do nosso Deus' }],
    });
  });

  it('drops blank lines at the start and end of sections', () => {
    const sheet = parseChordSheet('{title: X}\n\n\n{sov}\n\n[G]a\n\n[C]b\n\n{eov}\n\n');
    expect(sheet.sections).toEqual([
      {
        kind: 'verse',
        label: null,
        lines: [
          { kind: 'lyrics', segments: [{ chord: 'G', lyrics: 'a' }] },
          { kind: 'empty' },
          { kind: 'lyrics', segments: [{ chord: 'C', lyrics: 'b' }] },
        ],
      },
    ]);
  });

  it('creates sections from start/end directives', () => {
    const sheet = parseChordSheet('[C]verso\n{soc}\n[F]refrão\n{eoc}\n{sot}\ne|---0---|\n{eot}');
    expect(sheet.sections.map((s) => s.kind)).toEqual(['default', 'chorus', 'tab']);
    expect(sheet.sections[1].label).toBe('Refrão');
    expect(sheet.sections[2].lines).toEqual([{ kind: 'tab', text: 'e|---0---|' }]);
  });

  it('parses comments, labels and ignores # lines', () => {
    const sheet = parseChordSheet('{c: Suave}\n# nota interna\n[Refrão]\n[Intro] G  D  Em');
    expect(sheet.sections[0].lines).toEqual([
      { kind: 'comment', text: 'Suave' },
      { kind: 'label', text: 'Refrão' },
      { kind: 'label', text: 'Intro' },
      {
        kind: 'chords',
        chords: [
          { chord: 'G', column: 0 },
          { chord: 'D', column: 3 },
          { chord: 'Em', column: 6 },
        ],
      },
    ]);
  });

  it('merges plain chords written above the lyrics', () => {
    const sheet = parseChordSheet('G          C\nGrande é o Senhor');
    expect(sheet.sections[0].lines[0]).toEqual({
      kind: 'lyrics',
      segments: [
        { chord: 'G', lyrics: 'Grande é o ' },
        { chord: 'C', lyrics: 'Senhor' },
      ],
    });
  });

  it('keeps chord-only lines when no lyrics follow', () => {
    const sheet = parseChordSheet('G  D  | Em  C (2x)\n\nLetra');
    expect(sheet.sections[0].lines[0]).toEqual({
      kind: 'chords',
      chords: [
        { chord: 'G', column: 0 },
        { chord: 'D', column: 3 },
        { chord: 'Em', column: 8 },
        { chord: 'C', column: 12 },
      ],
      marks: [
        { text: '|', column: 6 },
        { text: '(2x)', column: 14 },
      ],
    });
  });
});

describe('isChordLine', () => {
  it('detects chord-only lines', () => {
    expect(isChordLine('G  D/F#  Em7  C9')).toBe(true);
    expect(isChordLine('Am  |  F  |  C  G  (2x)')).toBe(true);
  });

  it('rejects lyrics', () => {
    expect(isChordLine('Grande é o Senhor')).toBe(false);
    expect(isChordLine('A casa é sua')).toBe(false);
    expect(isChordLine('')).toBe(false);
  });
});

describe('transposeSheet', () => {
  it('transposes every chord without touching lyrics', () => {
    const sheet = transposeSheet(parseChordSheet('[G]Grande [D/F#]é\nC  Em\n'), 2);
    expect(sheet.sections[0].lines[0]).toEqual({
      kind: 'lyrics',
      segments: [
        { chord: 'A', lyrics: 'Grande ' },
        { chord: 'E/G#', lyrics: 'é' },
      ],
    });
    expect(sheet.sections[0].lines[1]).toEqual({
      kind: 'chords',
      chords: [
        { chord: 'D', column: 0 },
        { chord: 'F#m', column: 3 },
      ],
    });
  });
});

describe('simplifySheet / collectChords', () => {
  it('simplifies chords and lists them once, in order', () => {
    const sheet = simplifySheet(parseChordSheet('[Am7(9)]Grande [G7M]é [Am7]o\nD/F#  Am  (2x)\n'));
    expect(collectChords(sheet)).toEqual(['Am', 'G', 'D']);
  });
});

describe('toDisplayWords', () => {
  it('groups syllables of the same word and splits on spaces', () => {
    const words = toDisplayWords(parseInlineChords('[G]Gran[D]de é'));
    expect(words).toEqual([
      [
        { chord: 'G', text: 'Gran' },
        { chord: 'D', text: 'de ' },
      ],
      [{ chord: null, text: 'é' }],
    ]);
  });
});

describe('toDisplayWords with chords on spaces', () => {
  it('moves a chord placed on a space to the following word', () => {
    const words = toDisplayWords([
      { chord: 'C', lyrics: 'em cima' },
      { chord: 'G', lyrics: ' da' },
    ]);
    expect(words).toEqual([
      [{ chord: 'C', text: 'em ' }],
      [{ chord: null, text: 'cima ' }],
      [{ chord: 'G', text: 'da' }],
    ]);
  });
});

describe('normalizeToChordPro', () => {
  it('converts chords-over-lyrics to inline ChordPro', () => {
    expect(normalizeToChordPro('{title: Teste}\nG          C\nGrande é o Senhor')).toBe(
      '{title: Teste}\n[G]Grande é o [C]Senhor',
    );
  });

  it.each([
    ['  D          Bm    A', 'Quem é como Tu, Jesus', '[D]Quem é como [Bm]Tu, Je[A]sus'],
    ['     G                  D', 'Não há ninguém além de Ti', 'Não [G]há ninguém além de [D]Ti'],
    ['            Bm           A', 'Que é manso e humilde assim', 'Que é manso [Bm]e humilde as[A]sim'],
    [
      '     G                    A  D/F#',
      'Não há ninguém igual a Ti',
      'Não [G]há ninguém igual a Ti [A] [D/F#]',
    ],
    ['     Bm  A', 'Não há', 'Não [Bm]há [A]'],
    ['        G7M       A', 'Maravilhoso, admirável', 'Maravi[G7M]lhoso, admi[A]rável'],
    ['        D/F#      Bm  A', 'Tão sublime, glorioso', 'Tão su[D/F#]blime, glori[Bm]oso [A]'],
    ['        G7M              A', 'Tua presença é mais desejável', 'Tua pre[G7M]sença é mais dese[A]jável'],
    [
      '              Bm       A    G',
      'Melhor que a vida é o teu amor',
      'Melhor que a [Bm]vida é o [A]teu a[G]mor',
    ],
    ['A      D/F#', '  Não há', '[A]  Não [D/F#]há'],
    ['          Bm  A', 'Não há igual', 'Não há i[Bm]gual [A]'],
    ['Em          D      A', 'Ah, como espero o dia', '[Em]Ah, como es[D]pero o [A]dia'],
    [
      '              Em    D/F#         A',
      'Em que a alegria enfim será completa',
      'Em que a ale[Em]gria en[D/F#]fim será com[A]pleta',
    ],
    ['G D', 'Sol', '[G]So[D]l'],
    ['    G', 'cima da mesa', 'cima [G]da mesa'],
  ])('puts the chords of "%s" on the syllables of "%s"', (chords, lyrics, expected) => {
    const source = `${chords}\n${lyrics}`;
    expect(normalizeToChordPro(source)).toBe(expected);
    expect(hasSameText(source, expected)).toBe(true);
    expect(normalizeToChordPro(expected)).toBe(expected);
    // What is shown is the same before and after converting.
    expect(parseChordSheet(source)).toEqual(parseChordSheet(expected));
  });

  it('round-trips inline ChordPro', () => {
    const source = '[G]Grande é o Senhor\n{start_of_chorus}\n[C]Digno\n{end_of_chorus}';
    expect(normalizeToChordPro(source)).toBe(source);
  });
});

/** What the screen draws: sections with their names, without blank lines. */
const shown = (source: string) =>
  splitLabelledSections(parseChordSheet(source)).sections.map(({ lines, ...section }) => ({
    ...section,
    lines: lines.filter((line) => line.kind !== 'empty'),
  }));

describe('labels become sections when converting', () => {
  it.each([
    [
      'known and unknown names',
      '[Refrão Final]\n\nG\nSol\n\n[Pré-refrão]\n\nD\nLá\n',
      '{start_of_chorus: Refrão Final}\n[G]Sol\n{end_of_chorus}\n\n{start_of_part: Pré-refrão}\n[D]Lá\n{end_of_part}\n',
    ],
    [
      'chords next to the name',
      '[Solo] G  A\n       D  Bm\n\n[Ponte]\nletra',
      '{start_of_solo: Solo}\n[G]  [A]\n[D]  [Bm]\n{end_of_solo}\n\n{start_of_bridge: Ponte}\nletra\n{end_of_bridge}',
    ],
    [
      'tablature',
      '[Tab - Solo]\n\n   [G]\n{start_of_tab}\nE|--3--|\n[x]\n{end_of_tab}\n\n[Ponte]\nG\nSol',
      '{start_of_part: Tab - Solo}\n   [G]\n{end_of_part}\n{start_of_tab}\nE|--3--|\n[x]\n{end_of_tab}\n\n{start_of_bridge: Ponte}\n[G]Sol\n{end_of_bridge}',
    ],
    ['repeats', '[Refrão] (2x)', '{start_of_chorus: Refrão (2x)}\n{end_of_chorus}'],
    ['sections already written', '{soc}\n[Refrão]\n[G]oi\n{eoc}', '{soc}\n[Refrão]\n[G]oi\n{eoc}'],
    [
      'page breaks',
      '[Refrão]\n[G]oi\n\n{new_page}\n[D]oi',
      '{start_of_chorus: Refrão}\n[G]oi\n{end_of_chorus}\n\n{new_page}\n[D]oi',
    ],
  ])('%s', (_, source, expected) => {
    expect(normalizeToChordPro(source)).toBe(expected);
    expect(hasSameText(source, expected)).toBe(true);
    expect(normalizeToChordPro(expected)).toBe(expected);
  });

  it('shows the same parts before and after', () => {
    const source =
      '[Intro] D  G\n\n[Primeira Parte]\n\nD\nQuem\n\n[Refrão]\n\nG\nSol\n\n[Tab - Solo]\n\n[G]\n{sot}\nE|-3-|\n{eot}\n\n[Final]\nD\nfim';
    expect(shown(normalizeToChordPro(source))).toEqual(shown(source));
  });

  it('exports a part with any name', () => {
    const source = '{start_of_part: Final}\n[G]Sol\n{end_of_part}';
    expect(toChordPro(parseChordSheet(source))).toBe(source);
  });
});

describe('content is never lost', () => {
  it('keeps bars, repeats and spacing of a labelled chord line', () => {
    const converted = normalizeToChordPro('[Intro] G D | Em C (2x)');
    expect(converted).toBe('{start_of_intro: Intro}\n[G] [D] | [Em] [C] (2x)\n{end_of_intro}');
    expect(normalizeToChordPro(converted)).toBe(converted);
    expect(shown(converted)).toEqual(shown('[Intro] G D | Em C (2x)'));
  });

  it('keeps comments, unknown directives and blank lines as typed', () => {
    const source = '# nota\n{x_meu: 1}\n\n\n{sot}\nE|--3--|\n{eot}\n  verso solto';
    expect(normalizeToChordPro(source)).toBe(source);
  });

  it('keeps signs written above a lyric as annotations', () => {
    const converted = normalizeToChordPro('G     | D  (2x)\nQuando a noite');
    expect(converted).toBe('[G]Quando [*|]a [D]no[*(2x)]ite');
    expect(collectChords(parseChordSheet(converted))).toEqual(['G', 'D']);
    expect(transposeSheet(parseChordSheet(converted), 2)).toMatchObject({
      sections: [
        { lines: [{ segments: [{ chord: 'A' }, { chord: '*|' }, { chord: 'E' }, { chord: '*(2x)' }] }] },
      ],
    });
  });

  it('does not put chords over a comment line', () => {
    const sheet = parseChordSheet('G  D\n# nota\nletra');
    expect(sheet.sections[0].lines.map((line) => line.kind)).toEqual(['chords', 'lyrics']);
  });

  it('writes signs when exporting a sheet', () => {
    expect(toChordPro(parseChordSheet('||: G  D :|| (2x)'))).toBe('||: [G]  [D] :|| (2x)');
  });

  it('notices missing text', () => {
    expect(hasSameText('G D\nletra', '[G]le[D]tra')).toBe(true);
    expect(hasSameText('G D (2x)', '[G] [D]')).toBe(false);
  });

  it('converts 100 generated sheets without losing text or chords', () => {
    const chords = [
      'G',
      'D/F#',
      'Em7',
      'C7M(9)',
      'A7/9',
      'Bm7(b5)',
      'F#°',
      'Bb',
      '(G D)',
      '||: C :||',
      'E|A',
    ];
    const words = ['Senhor', 'eu', 'vou', 'além', 'coração,', 'não', 'é', '(ooh)', 'pra', 'casa'];
    let seed = 7;
    const next = (max: number) => (seed = (seed * 16807) % 2147483647) % max;
    const some = (list: string[], count: number) =>
      Array.from({ length: count }, () => list[next(list.length)] + ' '.repeat(1 + next(6))).join('');
    const blocks = [
      () => `${some(chords, 1 + next(4))}\n${some(words, 1 + next(7))}`,
      () => `[Refrão]\n${some(chords, 3)}(2x)`,
      () => `[Intro] ${some(chords, 3)}| ${some(chords, 2)}(3x)`,
      () => `${' '.repeat(next(9))}${some(chords, 2)}|\n${' '.repeat(next(5))}${some(words, 4)}`,
      () => `# ${some(words, 2)}\n`,
      () => `{sot}\nE|--${next(9)}--|\nB|-----|\n{eot}`,
      () => `[G]${some(words, 2)}[D]${some(words, 1)}\n${some(words, 3)}`,
      () => `{c: ${some(words, 2)}}`,
    ];
    for (let n = 0; n < 100; n += 1) {
      const source = Array.from({ length: 12 }, () => blocks[next(blocks.length)]()).join('\n');
      const converted = normalizeToChordPro(source);
      expect(hasSameText(source, converted)).toBe(true);
      expect(collectChords(parseChordSheet(converted))).toEqual(collectChords(parseChordSheet(source)));
      expect(normalizeToChordPro(converted)).toBe(converted);
      expect(shown(converted)).toEqual(shown(source));
    }
  });
});

describe('common notations', () => {
  it.each(['||: G D :||', '(G D)', 'G|D|Em|C', '(C(add9))', 'G  D  :|'])('%s is a chord line', (line) => {
    expect(isChordLine(line)).toBe(true);
  });

  it.each(['E|-----------|', 'B|---1---|', 'e|--', '(ooh)', 'A (casa)'])('%s is not', (line) => {
    expect(isChordLine(line)).toBe(false);
  });

  it('reads the label attribute of sections', () => {
    expect(parseChordSheet('{start_of_chorus label="Refrão 1"}\n[G]oi\n{eoc}').sections).toMatchObject([
      { kind: 'chorus', label: 'Refrão 1' },
    ]);
    expect(parseChordSheet('{soc: label="Final"}\n[G]oi\n{eoc}').sections[0].label).toBe('Final');
  });
});

describe('labels as sections', () => {
  it('turns pasted labels into sections until the next label', () => {
    const sheet = splitLabelledSections(
      parseChordSheet('[Intro] G D\n\nG\nverso\n[Refrão 2x]\nC\nrefrão\n\n[Ponte]\nD\nfim'),
    );
    expect(sheet.sections.map(({ kind, label }) => [kind, label])).toEqual([
      ['intro', 'Intro'],
      ['chorus', 'Refrão 2x'],
      ['bridge', 'Ponte'],
    ]);
  });

  it.each([
    ['REFRÃO', 'chorus'],
    ['Pré-refrão', 'default'],
    ['Solo de guitarra', 'solo'],
    ['Introdução', 'intro'],
    ['Primeira Parte', 'verse'],
    ['Final', 'default'],
  ])('%s → %s', (label, kind) => expect(labelKind(label)).toBe(kind));
});
