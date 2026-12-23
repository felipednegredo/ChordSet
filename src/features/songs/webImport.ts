import { AppError } from '../../services/errors';
import { isChordLine } from '../chords';
import { readCapo, readWrittenKey, writtenKey } from './sheetHints';

/**
 * Imports a chord sheet from a web page (Cifra Club, Cifras, or any site that
 * shows the cifra inside a <pre> block). The page is downloaded once; the song
 * is then stored locally and works offline like any other. When the site refuses
 * the download, the app stops: the person opens the page in the browser and
 * shares or pastes the text (see {@link readSharedText}).
 *
 * Parsing is pure TypeScript (no DOM in React Native) so it is unit tested
 * with HTML fixtures.
 */

export interface ImportedSong {
  title: string;
  artist: string;
  /** Key in which the cifra is written, when the page states it or it can be guessed. */
  key: string | null;
  capo: number;
  /** Chords-over-lyrics text, with tablatures wrapped in {sot}/{eot}. */
  content: string;
  sourceUrl: string;
}

/** Larger pages are not chord sheets (and could exhaust memory on old phones). */
const MAX_HTML_LENGTH = 3_000_000;
const TIMEOUT_MS = 15_000;

export type ImportFailure = 'address' | 'offline' | 'blocked' | 'missing' | 'no-sheet' | 'server';

export class ImportError extends AppError {
  constructor(
    message: string,
    readonly reason: ImportFailure,
    cause?: unknown,
  ) {
    super(message, 'network', cause);
    this.name = 'ImportError';
  }
}

/** The app says who it is, so each site can decide whether to answer. */
const HEADERS = {
  'User-Agent': 'ChordSet (Android; importa uma cifra a pedido do usuario)',
  Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
};

/** Accepts "cifraclub.com.br/artista/musica" or a full URL. Returns null when it is not http(s). */
export function normalizeImportUrl(input: string): string | null {
  let text = input.trim();
  // Links shared from a browser often come with the page title before the URL.
  const embedded = /https?:\/\/\S+/i.exec(text);
  if (embedded) text = embedded[0];
  // The fragment ("#instrument=guitar&key=8" on Cifra Club) is never sent to the server.
  text = text.replace(/#.*$/, '');
  if (!text) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`;
  const match = /^(https?):\/\/([^/?#\s]+)([^\s]*)$/i.exec(text);
  if (!match || !match[2].includes('.')) return null;
  return `${match[1].toLowerCase()}://${match[2].toLowerCase()}${match[3]}`;
}

export function hostOf(url: string): string {
  return (/^https?:\/\/([^/?#:]+)/i.exec(url)?.[1] ?? '').toLowerCase().replace(/^(www|m)\./, '');
}

/**
 * Search page of Cifra Club, to be opened in the browser. The app never requests it: the person picks
 * the song and the version there and shares the text. Null when there is nothing to search for.
 */
export function cifraClubSearchUrl(text: string): string | null {
  const query = text.trim().replace(/\s+/g, ' ');
  return query ? `https://www.cifraclub.com.br/?q=${encodeURIComponent(query)}` : null;
}

/** The accented letters of HTML, from their name: "atilde" of "a" is "ã". */
const ACCENTS: Record<string, string> = {
  grave: '\u0300',
  acute: '\u0301',
  circ: '\u0302',
  tilde: '\u0303',
  uml: '\u0308',
  ring: '\u030a',
  cedil: '\u0327',
};

const NAMED_ENTITIES: Record<string, string> = {
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  bull: '•',
  middot: '·',
  sharp: '#',
  num: '#',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  ordm: 'º',
  ordf: 'ª',
  deg: '°',
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, body: string) => {
    if (body[0] === '#') {
      const code =
        body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    }
    const accented = /^([a-z])(grave|acute|circ|tilde|uml|ring|cedil)$/i.exec(body);
    if (accented) return (accented[1] + ACCENTS[accented[2].toLowerCase()]).normalize('NFC');
    return NAMED_ENTITIES[body.toLowerCase()] ?? entity;
  });
}

/** Removes tags but keeps the text columns intact (important for chords over lyrics). */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]*>/g, ''),
  )
    .replace(/ /g, ' ')
    .replace(/\r\n?/g, '\n');
}

function inlineText(html: string | undefined): string {
  return html ? htmlToText(html).replace(/\s+/g, ' ').trim() : '';
}

/** Inner HTML of the first element whose opening tag matches `openTag`. */
function firstElement(html: string, tag: string, attributePattern: RegExp): string | undefined {
  const pattern = new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)</${tag}>`, 'gi');
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    if (attributePattern.test(match[1])) return match[2];
  }
  return undefined;
}

function metaContent(html: string, property: string): string {
  for (const [tag] of html.matchAll(/<meta\b(?:"[^"]*"|'[^']*'|[^>"'])*>/gi)) {
    const attribute = (name: string) => {
      // The value may hold the other kind of quote: "Don't".
      const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag);
      return match?.[1] ?? match?.[2] ?? '';
    };
    if ([attribute('property'), attribute('name')].includes(property))
      return decodeEntities(attribute('content')).trim();
  }
  return '';
}

const INLINE_CHORD = /\[[A-G][^\]\s]{0,9}\]/;
const hasChords = (line: string) =>
  INLINE_CHORD.test(line) || isChordLine(line.replace(/^\s*\[[^\]]*\]/, ''));

/** The <pre> with the most chords (then the most text): on chord sites that is the cifra. */
function largestPre(html: string): string | null {
  let best: { text: string; chords: number } | null = null;
  for (const match of html.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi)) {
    const text = htmlToText(match[1]);
    const chords = text.split('\n').filter(hasChords).length;
    if (
      !best ||
      chords > best.chords ||
      (chords === best.chords && text.trim().length > best.text.trim().length)
    )
      best = { text, chords };
  }
  return best && best.text.trim() ? best.text : null;
}

/** Fewer lines with chords than this in a page without <pre> is not a cifra. */
const MIN_CHORD_LINES = 4;

/** Cifra written in paragraphs: everything from the first line with chords to the last one. */
function looseSheet(html: string): string | null {
  const body = html
    .replace(/<(script|style|head|nav|footer|noscript)\b[\s\S]*?<\/\1>/gi, '\n')
    // Line breaks and indentation of the source next to a tag are not part of the text.
    .replace(/(<br\s*\/?>|<(?:p|div|li|section)\b[^>]*>)\s*\n[ \t]*/gi, '$1')
    .replace(/\n[ \t]+(?=<)/g, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/(?:div|li|h[1-6]|tr|section)>/gi, '\n');
  const lines = htmlToText(body).split('\n');
  const marked = lines.flatMap((line, i) => (hasChords(line) ? [i] : []));
  if (marked.length < MIN_CHORD_LINES) return null;
  let start = marked[0];
  while (start > 0 && !lines[start - 1].trim()) start -= 1;
  // The name of the part that opens the song.
  if (/^\s*\[[^\]]+\]\s*$/.test(lines[start - 1] ?? '')) start -= 1;
  return lines.slice(start, marked[marked.length - 1] + 2).join('\n');
}

const TAB_LINE = /^\s*[A-Ga-g][#b]?\s*\|.*[-|]/;
/** Cifra Club splits long tablatures in "Parte 1 de 4" blocks. */
const TAB_PART_LINE = /^\s*parte\s+\d+\s+de\s+\d+\s*$/i;

/**
 * Cleans the cifra text: trims blank edges, removes trailing spaces and wraps
 * runs of tablature lines (E|---3---|) so they are shown in a monospace block.
 */
export function cleanSheetText(text: string): string {
  const lines = text
    .split('\n')
    .map((line) => line.replace(/\t/g, '    ').replace(/\s+$/, ''))
    .filter((line) => !TAB_PART_LINE.test(line));
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();

  const out: string[] = [];
  let inTab = false;
  for (const line of lines) {
    const isTab = TAB_LINE.test(line);
    if (isTab && !inTab) out.push('{start_of_tab}');
    if (!isTab && inTab) out.push('{end_of_tab}');
    inTab = isTab;
    out.push(line);
  }
  if (inTab) out.push('{end_of_tab}');
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

/** "Tempo Perdido - Legião Urbana - Cifra Club" → title and artist. */
function splitPageTitle(pageTitle: string): { title: string; artist: string } {
  const parts = pageTitle
    .replace(/\((?:cifra|cifras?|tab|letra|acordes|chords)[^)]*\)/gi, '')
    .split(/\s+[-–|]\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length >= 3) parts.pop(); // site name
  return { title: parts[0] ?? '', artist: parts[1] ?? '' };
}

/** Extracts the song from the page HTML. Throws {@link ImportError} when there is no cifra. */
export function parseSongPage(page: string, url: string): ImportedSong {
  const html = page.replace(/<!--[\s\S]*?-->/g, '');
  const pre = largestPre(html) ?? looseSheet(html);
  if (!pre) {
    throw new ImportError(
      'Não encontrei uma cifra nesta página. Abra a página da música (não a do artista) ou cole o texto da cifra.',
      'no-sheet',
    );
  }
  const content = cleanSheetText(pre);

  // Cifra Club: <h1 class="t1">Title</h1> <h2 class="t3"><a>Artist</a></h2>
  let title = inlineText(firstElement(html, 'h1', /class=["'][^"']*\bt1\b/i));
  let artist = inlineText(firstElement(html, 'h2', /class=["'][^"']*\bt3\b/i));
  if (!title || !artist) {
    const fromTitle = splitPageTitle(
      metaContent(html, 'og:title') || inlineText(firstElement(html, 'title', /.*/)),
    );
    title ||= fromTitle.title || inlineText(firstElement(html, 'h1', /.*/));
    artist ||= fromTitle.artist;
  }

  const pageText = inlineText(
    html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<pre\b[\s\S]*?<\/pre>/gi, ' '),
  );
  const tom = inlineText(firstElement(html, 'span', /id=["']cifra_tom["']/i));
  const capoText = inlineText(firstElement(html, 'span', /id=["']cifra_capo["']/i));
  const capo = readCapo(capoText || pageText) ?? readCapo(content) ?? 0;
  const stated = readWrittenKey(tom) ?? readWrittenKey(pageText) ?? readWrittenKey(content);
  return {
    title,
    artist,
    key: writtenKey(stated, content, capo),
    capo,
    content,
    sourceUrl: url,
  };
}

/** Reads what came from the Android share menu or was pasted: the cifra itself, not a page. */
export function readSharedText(text: string, subject = ''): ImportedSong {
  let body = text.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
  // Chrome sends the selection between quotes followed by the page address.
  const link = /\n?[ \t]*(https?:\/\/\S+)\s*$/i.exec(body);
  if (link) body = body.slice(0, link.index);
  const quoted = /^\s*["“]([\s\S]*)["”]\s*$/.exec(body);
  if (quoted) body = quoted[1];

  const content = cleanSheetText(body);
  if (!content) throw new ImportError('Não há texto para importar.', 'no-sheet');
  const { title, artist } = splitPageTitle(subject);
  const capo = readCapo(content) ?? 0;
  return {
    title,
    artist,
    key: writtenKey(readWrittenKey(content), content, capo),
    capo,
    content,
    sourceUrl: link ? (normalizeImportUrl(link[1]) ?? '') : '',
  };
}

/** True when the shared text is only a link (maybe with a title), so there is a page to import. */
export function isSharedLink(text: string): boolean {
  const lines = text
    .trim()
    .split('\n')
    .filter((line) => line.trim());
  return lines.length <= 2 && /https?:\/\/\S+\s*$/i.test(text) && !lines.some(isChordLine);
}

const OFFLINE_MESSAGE = 'Sem resposta do site. Verifique sua conexão com a internet.';

/** Bytes 0x80 to 0x9F of windows-1252, the only ones that differ from Latin-1. */
const WINDOWS_1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';

function decodeLatin1(bytes: Uint8Array): string {
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return text.replace(/[\u0080-\u009f]/g, (c) => WINDOWS_1252[c.charCodeAt(0) - 0x80]);
}

/** Old cifra sites are not in UTF-8; read as if they were, every accent would be lost. */
export function decodePage(bytes: Uint8Array, contentType: string): string {
  const head = decodeLatin1(bytes.subarray(0, 4096));
  const charset =
    /charset\s*=\s*["']?([\w-]+)/i.exec(contentType) ?? /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(head);
  return /^(?:iso-8859-1|iso-8859-15|latin-?1|windows-1252|cp1252)$/i.test(charset?.[1] ?? '')
    ? decodeLatin1(bytes)
    : new TextDecoder().decode(bytes);
}

async function download(url: string, fetchImpl: typeof fetch): Promise<{ status: number; html: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetchImpl(url, { signal: controller.signal, headers: HEADERS });
    const bytes = new Uint8Array(await response.arrayBuffer());
    return { status: response.status, html: decodePage(bytes, response.headers.get('content-type') ?? '') };
  } catch (error) {
    throw new ImportError(OFFLINE_MESSAGE, 'offline', error);
  } finally {
    clearTimeout(timer);
  }
}

const BLOCKED_STATUSES = new Set([401, 403, 429]);

/** Access check ("Just a moment...") sent instead of the page. */
export function isChallengePage(html: string): boolean {
  return /cf-chl|challenge-platform|cf-turnstile|<title>\s*(?:just a moment|um momento|attention required)/i.test(
    html,
  );
}

/** Downloads a song page once and reads it. A refusal is final: nothing else is tried. */
export async function importSongFromUrl(
  input: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ImportedSong> {
  const url = normalizeImportUrl(input);
  if (!url) throw new ImportError('Endereço inválido. Cole o link da página da cifra.', 'address');

  const { status, html } = await download(url, fetchImpl);
  const challenged = !largestPre(html)?.trim() && isChallengePage(html);
  if (BLOCKED_STATUSES.has(status) || challenged) {
    throw new ImportError('Este site não permite importar direto pelo aplicativo.', 'blocked');
  }
  if (status === 404 || status === 410) {
    throw new ImportError('Página não encontrada. Confira o link.', 'missing');
  }
  if (status < 200 || status >= 300) {
    throw new ImportError(`O site está com problema (erro ${status}). Tente mais tarde.`, 'server');
  }
  if (html.length > MAX_HTML_LENGTH) {
    throw new ImportError('A página é grande demais para ser uma cifra.', 'no-sheet');
  }
  return parseSongPage(html, url);
}
