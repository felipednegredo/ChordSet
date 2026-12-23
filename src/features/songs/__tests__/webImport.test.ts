import { parseChordSheet } from '../../chords';
import {
  cifraClubSearchUrl,
  cleanSheetText,
  decodeEntities,
  decodePage,
  hostOf,
  ImportError,
  importSongFromUrl,
  isChallengePage,
  isSharedLink,
  normalizeImportUrl,
  parseSongPage,
  readSharedText,
} from '../webImport';
import { computePlaybackDisplay } from '../playback';
import { guessKey, readCapo, soundingKeyOf, writtenKey } from '../sheetHints';

const CIFRA_CLUB_PAGE = `<!DOCTYPE html>
<html lang="pt-BR"><head>
<title>Tempo Perdido - Legião Urbana - Cifra Club</title>
<meta property="og:title" content="Tempo Perdido - Legião Urbana - Cifra Club">
<script>var tom = "tom: X";</script>
</head><body>
<div class="g-1 g-fix cifra">
  <h1 class="t1">Tempo Perdido</h1>
  <h2 class="t3"><a href="/legiao-urbana/">Legião Urbana</a></h2>
  <div class="cifra_cnt">
    <span id="cifra_tom">tom: <a class="js-modal-trigger" href="#" title="alterar o tom">C</a></span>
    <span id="cifra_capo">Capotraste na 2ª casa</span>
    <pre>[Intro] <b>C</b>  <b>Am</b>

Parte 1 de 2
<span class="tablatura"><span class="cnt">E|-----------------|
B|---1-----1-------|</span></span>

<b>C</b>             <b>Am</b>
  Todos os dias quando acordo
     <b>F</b>         <b>G</b>
Não tenho mais o tempo que passou
&nbsp;
[Refr&atilde;o]
<b>Dm7(9)</b>  <b>G7/B</b>
Somos tão jovens</pre>
  </div>
</div>
<pre>x</pre>
</body></html>`;

describe('normalizeImportUrl', () => {
  it.each([
    [
      'https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/',
      'https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/',
    ],
    ['cifraclub.com.br/legiao-urbana/tempo-perdido', 'https://cifraclub.com.br/legiao-urbana/tempo-perdido'],
    ['  HTTPS://M.CifraClub.com.br/a/b  ', 'https://m.cifraclub.com.br/a/b'],
    ['Tempo Perdido - Cifra Club https://www.cifraclub.com.br/x/y/', 'https://www.cifraclub.com.br/x/y/'],
    [
      'https://www.cifraclub.com.br/joao-mano/melhor-que-a-vida/principal.html#instrument=guitar&key=8',
      'https://www.cifraclub.com.br/joao-mano/melhor-que-a-vida/principal.html',
    ],
  ])('%s', (input, expected) => {
    expect(normalizeImportUrl(input)).toBe(expected);
  });

  it.each(['', 'tempo perdido', 'ftp://site.com/a', 'javascript:alert(1)'])('rejects %p', (input) => {
    expect(normalizeImportUrl(input)).toBeNull();
  });

  it('extracts the host', () => {
    expect(hostOf('https://m.cifraclub.com.br/a')).toBe('cifraclub.com.br');
  });
});

describe('cifraClubSearchUrl', () => {
  it.each([
    ['Tempo Perdido', 'https://www.cifraclub.com.br/?q=Tempo%20Perdido'],
    ['  Lanterna   dos\nAfogados ', 'https://www.cifraclub.com.br/?q=Lanterna%20dos%20Afogados'],
    ['Só & Você? #1', 'https://www.cifraclub.com.br/?q=S%C3%B3%20%26%20Voc%C3%AA%3F%20%231'],
  ])('%p', (input, expected) => {
    expect(cifraClubSearchUrl(input)).toBe(expected);
  });

  it.each(['', '   '])('has nothing to open for %p', (input) => {
    expect(cifraClubSearchUrl(input)).toBeNull();
  });
});

describe('decodeEntities', () => {
  it('decodes named and numeric entities', () => {
    expect(decodeEntities('Refr&atilde;o &amp; &#233; &#xE7; &lt;b&gt;')).toBe('Refrão & é ç <b>');
  });
});

describe('parseSongPage (Cifra Club)', () => {
  const song = parseSongPage(CIFRA_CLUB_PAGE, 'https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/');

  it('reads title, artist, key and capo', () => {
    expect(song.title).toBe('Tempo Perdido');
    expect(song.artist).toBe('Legião Urbana');
    expect(song.key).toBe('C');
    expect(song.capo).toBe(2);
  });

  it('keeps chords aligned over the lyrics', () => {
    const lines = song.content.split('\n');
    const chordLine = lines.indexOf('C             Am');
    expect(chordLine).toBeGreaterThan(-1);
    expect(lines[chordLine + 1]).toBe('  Todos os dias quando acordo');
  });

  it('wraps tablatures and produces a sheet the viewer understands', () => {
    expect(song.content).toContain(
      '{start_of_tab}\nE|-----------------|\nB|---1-----1-------|\n{end_of_tab}',
    );
    const sheet = parseChordSheet(song.content);
    const kinds = sheet.sections.map((section) => section.kind);
    expect(kinds).toContain('tab');
    const lyricLines = sheet.sections.flatMap((s) => s.lines).filter((line) => line.kind === 'lyrics');
    expect(lyricLines[0]).toMatchObject({ kind: 'lyrics' });
    const first = lyricLines[0].kind === 'lyrics' ? lyricLines[0].segments : [];
    expect(first.map((segment) => segment.chord)).toEqual(expect.arrayContaining(['C', 'Am']));
    expect(first.map((segment) => segment.lyrics).join('')).toContain('Todos os dias quando acordo');
    expect(song.content).not.toContain('Parte 1 de 2');
  });
});

describe('parseSongPage (generic sites)', () => {
  it('falls back to the page title and to the first chord for the key', () => {
    const html = `<html><head><title>Asa Branca - Luiz Gonzaga (Cifra) | Cifras</title></head>
      <body><pre>
Am        Dm
Quando olhei a terra ardendo
</pre></body></html>`;
    const song = parseSongPage(html, 'https://www.cifras.com.br/x');
    expect(song).toMatchObject({ title: 'Asa Branca', artist: 'Luiz Gonzaga', key: 'Am', capo: 0 });
  });

  it('reads "Tom: G" written in the page', () => {
    const html = '<h1>Música</h1><p>Tom: G</p><pre>G  D\nla la</pre>';
    expect(parseSongPage(html, 'https://site.com/a').key).toBe('G');
  });

  it('fails with a helpful message when there is no cifra', () => {
    expect(() => parseSongPage('<html><body><p>Artista</p></body></html>', 'https://a.com')).toThrow(
      ImportError,
    );
  });
});

describe('cleanSheetText / guessKey', () => {
  it('trims blank edges and collapses big gaps', () => {
    expect(cleanSheetText('\n\n  \nG\nla\n\n\n\nD\nlo   \n\n')).toBe('G\nla\n\nD\nlo');
  });

  it('guesses minor keys and skips labels', () => {
    expect(guessKey('[Intro] x\nF#m7  D\nletra')).toBe('F#m');
    expect(guessKey('só letra')).toBeNull();
  });
});

describe('importSongFromUrl', () => {
  const answer = (body: string, status = 200) => jest.fn().mockResolvedValue(new Response(body, { status }));
  const CHALLENGE_PAGE =
    '<html><head><title>Just a moment...</title></head><body><script src="/cdn-cgi/challenge-platform/x.js"></script></body></html>';

  it('downloads the page once, saying it is ChordSet', async () => {
    const fetchMock = answer(CIFRA_CLUB_PAGE);
    const song = await importSongFromUrl('cifraclub.com.br/legiao-urbana/tempo-perdido/', fetchMock);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://cifraclub.com.br/legiao-urbana/tempo-perdido/');
    expect(options.headers['User-Agent']).toMatch(/^ChordSet/);
    expect(options.headers['User-Agent']).not.toMatch(/Mozilla|Chrome/);
    expect(song).toMatchObject({ title: 'Tempo Perdido', sourceUrl: url });
  });

  it.each([
    [401, '', 'blocked'],
    [403, CHALLENGE_PAGE, 'blocked'],
    [429, '', 'blocked'],
    [503, CHALLENGE_PAGE, 'blocked'],
    [200, CHALLENGE_PAGE, 'blocked'],
    [404, '', 'missing'],
    [500, '', 'server'],
    [200, '<p>sem cifra</p>', 'no-sheet'],
  ])('status %s %s stops at once: %s', async (status, body, reason) => {
    const fetchMock = answer(body, status);
    await expect(
      importSongFromUrl('https://www.cifraclub.com.br/a/b/principal.html', fetchMock),
    ).rejects.toMatchObject({ reason });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('tells offline and invalid addresses apart', async () => {
    const offline = jest.fn().mockRejectedValue(new TypeError('offline'));
    await expect(importSongFromUrl('a.com/x', offline)).rejects.toMatchObject({ reason: 'offline' });
    await expect(importSongFromUrl('não é link', offline)).rejects.toMatchObject({ reason: 'address' });
    expect(offline).toHaveBeenCalledTimes(1);
  });

  it('does not take a real page for an access check', () => {
    expect(isChallengePage(CIFRA_CLUB_PAGE)).toBe(false);
  });
});

describe('pages as they really are', () => {
  it('reads old sites that are not in UTF-8', () => {
    const page = '<meta charset="iso-8859-1"><title>Canção - João</title><pre>G  D\nCoração</pre>';
    const bytes = Uint8Array.from(page, (c) => c.charCodeAt(0));
    expect(decodePage(bytes, '')).toBe(page);
    expect(decodePage(bytes, 'text/html; charset=ISO-8859-1')).toBe(page);
    expect(decodePage(new TextEncoder().encode('Canção'), 'text/html')).toBe('Canção');
    expect(decodePage(Uint8Array.of(0x93, 0x41, 0x94), 'text/html; charset=windows-1252')).toBe('“A”');
  });

  it('keeps apostrophes of the title', () => {
    const html = `<meta property="og:title" content="Don't Stop - Banda"><pre>G  D\nla la</pre>`;
    expect(parseSongPage(html, 'https://a.com')).toMatchObject({ title: "Don't Stop", artist: 'Banda' });
  });

  it('prefers the <pre> with chords to a longer one', () => {
    const html = `<pre>${'texto qualquer '.repeat(20)}</pre><pre>G  D\nla la</pre>`;
    expect(parseSongPage(html, 'https://a.com').content).toBe('G  D\nla la');
  });

  it('reads a cifra written in paragraphs, without the text around it', () => {
    const html = `<html><head><title>Canção - Banda</title></head><body><nav>Menu<br>Entrar</nav>
      <h1>Canção</h1><p>Leia a história da música.</p>
      <p>[Refrão]<br>
G&nbsp;&nbsp;&nbsp;&nbsp;D<br>
Canto alto<br>
Em&nbsp;&nbsp;&nbsp;C<br>
Outra vez</p><p>G<br>Mais um<br>D<br>verso aqui</p><p>Comentários</p><p>Muito bom!</p></body></html>`;
    expect(parseSongPage(html, 'https://a.com').content).toBe(
      '[Refrão]\nG    D\nCanto alto\nEm   C\nOutra vez\n\nG\nMais um\nD\nverso aqui',
    );
  });

  it('still refuses a page that only mentions some chords', () => {
    const html = '<p>Aprenda os acordes</p><p>G</p><p>D</p><p>Comentários</p>';
    expect(() => parseSongPage(html, 'https://a.com')).toThrow(ImportError);
  });
});

describe('key and capo', () => {
  it.each([
    ['Tom: D (forma dos acordes no tom de C) Capotraste na 2ª casa', 'C', 2],
    ['tom: D Capotraste na 2ª casa', 'C', 2],
    ['tom: C Capotraste na 2ª casa', 'C', 2],
    ['tom: C. Roda de Capoeira 2024', 'C', 0],
  ])('%s', (header, key, capo) => {
    const song = parseSongPage(`<p>${header}</p><pre>C  Am\nla la\nF  G\nla la\nC</pre>`, 'https://a.com');
    expect(song).toMatchObject({ key, capo });
    // The chords appear exactly as the page shows them.
    const sounding = soundingKeyOf(song.key!, song.capo);
    expect(computePlaybackDisplay({ originalKey: key, soundingKey: sounding, capo }).semitones).toBe(0);
  });

  it('guesses the key by all the chords, not by the first', () => {
    expect(guessKey('D7  G  C\nla\nEm  C  D\nla\nG')).toBe('G');
    expect(guessKey('[Intro] F  C  G  C\nAm  F  G  C')).toBe('C');
    expect(guessKey('[Bb]la [Eb]la [F]la [Bb]la')).toBe('Bb');
    expect(guessKey('Am  G  F  E7\nla\nAm')).toBe('Am');
  });

  it('ignores a capo that cannot exist', () => {
    expect(readCapo('Capo 25')).toBeNull();
    expect(writtenKey(null, 'letra', 0)).toBeNull();
  });
});

describe('readSharedText', () => {
  const sheet = 'C             Am\n  Todos os dias quando acordo\nTom: C\nCapo na 2ª casa';

  it('reads the selection Chrome shares', () => {
    const song = readSharedText(
      `"${sheet}"\n https://www.cifraclub.com.br/a/b/#:~:text=C,acordo`,
      'Tempo Perdido - Legião Urbana - Cifra Club',
    );
    expect(song).toEqual({
      title: 'Tempo Perdido',
      artist: 'Legião Urbana',
      key: 'C',
      capo: 2,
      content: sheet,
      sourceUrl: 'https://www.cifraclub.com.br/a/b/',
    });
  });

  it('reads plain text without title or link', () => {
    expect(readSharedText(sheet)).toMatchObject({ title: '', artist: '', content: sheet, sourceUrl: '' });
    expect(() => readSharedText(' \n')).toThrow('Não há texto');
  });

  it('recognises a shared page link', () => {
    expect(isSharedLink('Tempo Perdido - Cifra Club\nhttps://www.cifraclub.com.br/a/b/')).toBe(true);
    expect(isSharedLink('https://a.com/b')).toBe(true);
    expect(isSharedLink(`"${sheet}"\nhttps://a.com/b`)).toBe(false);
    expect(isSharedLink('G  D\nhttps://a.com/b')).toBe(false);
  });
});
