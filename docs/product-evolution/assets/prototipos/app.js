/* eslint-disable no-unused-vars -- estas funções são chamadas pelos onclick gerados no HTML */
/* Protótipo de design do ChordSet. Não é código de produção.
   Funciona de verdade: transposição, capo, graus, navegação, rolagem, metrônomo com som, tap tempo,
   conversão de texto colado, reordenação e atalhos de pedal. Simulado: microfone (afinador e treino). */
'use strict';

// ---------- Dados ----------
const S = (n, t, ...l) => ({ n, t, l });
const MUSICAS = [
  {
    id: 1,
    titulo: 'Caminho de Volta',
    artista: 'Demonstração',
    orig: 'G',
    tom: 'G',
    capo: 0,
    bpm: 76,
    comp: 4,
    dur: 245,
    afin: 'Padrão',
    nivel: 'Fácil',
    fav: true,
    tags: ['Voz e violão', 'Ensaio'],
    s: [
      S('Intro', 'solo', '|G D/F# Em7 C7M(9) x2'),
      S(
        'Verso 1',
        'verso',
        '[G]Quando a noite che[D/F#]gar devagar',
        '[Em7]Eu vou lembrar do caminho de [C7M(9)]volta',
        '[G]Cada estrada que eu [D/F#]pude trilhar',
        '[Am7(11)]Me ensinou a abrir outra [D7(4)]por[D7]ta',
      ),
      S(
        'Refrão',
        'refrao',
        '[C]E eu canto alto [G/B]outra vez',
        '[Am7]Para o vento levar a can[G]ção',
        '[C]E eu canto, e tal[G/B]vez',
        '[F7M]Você ouça do outro [D7(4)]lado, então',
      ),
      S(
        'Verso 2',
        'verso',
        '[G]Quando o dia nascer sobre o [D/F#]mar',
        '[Em7]Vou guardar o que a noite me [C7M(9)]trouxe',
        '[G]Uma casa, um violão, um lu[D/F#]gar',
        '[Am7(11)]E a canção que o silêncio não [D7(4)]trou[D7]xe',
      ),
      S(
        'Refrão',
        'refrao',
        '[C]E eu canto alto [G/B]outra vez',
        '[Am7]Para o vento levar a can[G]ção',
        '[C]E eu canto, e tal[G/B]vez',
        '[F7M]Você ouça do outro [D7(4)]lado, então',
      ),
      S(
        'Ponte',
        'ponte',
        '[Em7]Se a chuva apagar os si[Bm7]nais',
        '[C]Eu volto pela memó[G/B]ria',
        '[Am7]Quem anda não fica pra [D7]trás',
      ),
      S('Refrão final', 'refrao', '[C]E eu canto alto [G/B]outra vez', '[Am7]Para o vento levar a can[G]ção'),
    ],
  },
  {
    id: 2,
    titulo: 'Amazing Grace',
    artista: 'John Newton (domínio público)',
    orig: 'G',
    tom: 'A',
    capo: 2,
    bpm: 72,
    comp: 3,
    dur: 210,
    afin: 'Padrão',
    nivel: 'Fácil',
    fav: true,
    tags: ['Culto'],
    s: [
      S(
        'Verso 1',
        'verso',
        'A[G]mazing [G7]grace, how [C]sweet the [G]sound',
        'That [G]saved a [Em]wretch like [D]me',
        'I [G]once was [G7]lost, but [C]now am [G]found',
        'Was [Em]blind, but [D]now I [G]see',
      ),
      S(
        'Verso 2',
        'verso',
        "'Twas [G]grace that [G7]taught my [C]heart to [G]fear",
        'And [G]grace my [Em]fears re[D]lieved',
        'How [G]precious [G7]did that [C]grace ap[G]pear',
        'The [Em]hour I [D]first be[G]lieved',
      ),
    ],
  },
  {
    id: 3,
    titulo: 'Luar do Sertão',
    artista: 'Catulo da Paixão Cearense (domínio público)',
    orig: 'D',
    tom: 'D',
    capo: 0,
    bpm: 88,
    comp: 2,
    dur: 190,
    afin: 'Padrão',
    nivel: 'Fácil',
    fav: false,
    tags: ['Roda'],
    s: [
      S('Intro', 'solo', '|D A7 D'),
      S(
        'Refrão',
        'refrao',
        'Não [D]há, ó gente, ó [A7]não',
        'Luar como este do ser[D]tão',
        'Não [D]há, ó gente, ó [A7]não',
        'Luar como este do ser[D]tão',
      ),
    ],
  },
  {
    id: 4,
    titulo: 'Ó Abre Alas',
    artista: 'Chiquinha Gonzaga (domínio público)',
    orig: 'C',
    tom: 'C',
    capo: 0,
    bpm: 120,
    comp: 2,
    dur: 130,
    afin: 'Padrão',
    nivel: 'Fácil',
    fav: false,
    tags: ['Roda'],
    s: [
      S(
        'Refrão',
        'refrao',
        '[C]Ó abre [G7]alas',
        'Que eu quero pas[C]sar',
        '[C]Ó abre [G7]alas',
        'Que eu quero pas[C]sar',
      ),
    ],
  },
  {
    id: 5,
    titulo: 'Estudo em Fá',
    artista: 'Demonstração',
    orig: 'F',
    tom: 'F',
    capo: 0,
    bpm: 92,
    comp: 4,
    dur: 180,
    afin: 'Padrão',
    nivel: 'Médio',
    fav: false,
    tags: ['Estudo'],
    s: [
      S('Parte A', 'verso', '|F Bb C7 F', '|Dm7 Gm7 C7 F7M'),
      S('Parte B', 'ponte', '|Bb C/Bb Am7 Dm7', '|Gm7 C7 F'),
    ],
  },
];
const REPS = [
  {
    id: 1,
    nome: 'Culto de domingo',
    quando: 'dom., 27 de dezembro, 19h',
    itens: [
      { m: 2, tom: 'A', capo: 2, nota: 'Começa só voz' },
      { m: 1, tom: 'E', capo: 0, nota: 'Repetir refrão final' },
      { m: 5, tom: 'F', capo: 0, nota: '' },
      { m: 3, tom: 'C', capo: 0, nota: '' },
    ],
  },
  {
    id: 2,
    nome: 'Roda de sábado',
    quando: 'sáb., 2 de janeiro, 16h',
    itens: [
      { m: 3, tom: 'D', capo: 0, nota: '' },
      { m: 4, tom: 'C', capo: 0, nota: '' },
    ],
  },
];
const mus = (id) => MUSICAS.find((m) => m.id === +id) || MUSICAS[0];
const rep = (id) => REPS.find((r) => r.id === +id) || REPS[0];

// ---------- Música ----------
const SUS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const BEM = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const TONS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const pc = (n) => {
  const i = SUS.indexOf(n);
  return i >= 0 ? i : BEM.indexOf(n);
};
const usaBemol = (tom) => ['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb'].includes(tom);
const nota = (i, tom) => (usaBemol(tom) ? BEM : SUS)[((i % 12) + 12) % 12];
const RX = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/;
function transpor(ac, d, tom) {
  const m = RX.exec(ac);
  return m ? nota(pc(m[1]) + d, tom) + m[2] + (m[3] ? '/' + nota(pc(m[3]) + d, tom) : '') : ac;
}
const GRAUS = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
function grau(ac, tom) {
  const m = RX.exec(ac);
  if (!m) return ac;
  const g = (n) => GRAUS[(pc(n) - pc(tom) + 12) % 12];
  return g(m[1]) + m[2].replace(/^m(?!aj)/, '-') + (m[3] ? '/' + g(m[3]) : '');
}
const simples = (ac) => {
  const m = RX.exec(ac);
  return m ? m[1] + (/^m(?!aj)/.test(m[2]) ? 'm' : /^7(?!M)/.test(m[2]) ? '7' : '') : ac;
};

const ABERTAS = {
  C: 'x32010',
  D: 'xx0232',
  E: '022100',
  G: '320003',
  A: 'x02220',
  Am: 'x02210',
  Em: '022000',
  Dm: 'xx0231',
  C7: 'x32310',
  D7: 'xx0212',
  E7: '020100',
  G7: '320001',
  A7: 'x02020',
  B7: 'x21202',
  Em7: '022030',
  Am7: 'x02010',
  Dm7: 'xx0211',
  C7M: 'x32000',
  F7M: 'xx3210',
  G7M: '320002',
  D7M: 'xx0222',
  A7M: 'x02120',
  'D/F#': '200232',
  'G/B': 'x20003',
  'C/E': '032010',
  'C7M(9)': 'x32430',
  'Am7(11)': '5x553x',
  'D7(4)': 'xx0213',
};
const FE = {
  '': [0, 2, 2, 1, 0, 0],
  m: [0, 2, 2, 0, 0, 0],
  7: [0, 2, 0, 1, 0, 0],
  m7: [0, 2, 0, 0, 0, 0],
  '7M': [0, 2, 1, 1, 0, 0],
};
const FA = {
  '': [-1, 0, 2, 2, 2, 0],
  m: [-1, 0, 2, 2, 1, 0],
  7: [-1, 0, 2, 0, 2, 0],
  m7: [-1, 0, 2, 0, 1, 0],
  '7M': [-1, 0, 2, 1, 2, 0],
};
function posicoes(ac) {
  const out = [];
  if (ABERTAS[ac]) out.push([...ABERTAS[ac]].map((c) => (c === 'x' ? -1 : +c)));
  const m = RX.exec(ac);
  if (!m || m[3]) return out;
  const q = m[2] in FE ? m[2] : null;
  if (q === null) return out;
  const barra = (forma, cordaSolta) => {
    const f = (pc(m[1]) - cordaSolta + 12) % 12 || 12;
    return forma.map((x) => (x < 0 ? -1 : x + f));
  };
  return out.concat([barra(FE[q], 4), barra(FA[q], 9)].sort((a, b) => Math.max(...a) - Math.max(...b)));
}
function diagrama(ac, i = 0) {
  const ps = posicoes(ac);
  if (!ps.length)
    return `<div class="diag"><b>${ac}</b><p class="small muted" style="max-width:150px">Posição não incluída neste protótipo</p></div>`;
  const p = ps[i % ps.length];
  const on = p.filter((x) => x > 0);
  const base = Math.max(...p) <= 4 ? 1 : Math.min(...on);
  let g = '';
  for (let c = 0; c < 6; c++) g += `<path d="M${20 + c * 18} 20V120"/>`;
  for (let f = 0; f < 5; f++) g += `<path d="M20 ${20 + f * 25}H110"/>`;
  const pts = p
    .map((x, c) =>
      x > 0
        ? `<circle cx="${20 + c * 18}" cy="${20 + (x - base) * 25 + 12.5}" r="7.5" fill="var(--text)" stroke="none"/>`
        : `<text x="${20 + c * 18}" y="13" text-anchor="middle" font-size="13" fill="var(--muted)" stroke="none">${x < 0 ? '×' : '○'}</text>`,
    )
    .join('');
  const nome = p.map((x) => (x < 0 ? 'não toca' : x === 0 ? 'solta' : 'casa ' + x)).join(', ');
  return `<div class="diag"><b>${ac}</b><svg viewBox="0 0 126 126" role="img" aria-label="${ac}: da sexta à primeira corda, ${nome}" stroke="var(--control)" fill="none">${g}${base === 1 ? '<path d="M19 20H111" stroke="var(--text)" stroke-width="4"/>' : `<text x="2" y="37" font-size="13" fill="var(--text)" stroke="none">${base}ª</text>`}${pts}</svg><span class="small muted">${(i % ps.length) + 1} de ${ps.length}</span></div>`;
}

// ---------- Ícones ----------
const D = {
  inicio: 'M3 11 12 4l9 7M6 9v11h12V9',
  bib: 'M5 4v16M9 4v16M13 5l5 15',
  rep: 'M4 6h10M4 12h10M4 18h6M18 6v10M18 16a2 2 0 1 1-2-2',
  prat: 'M4 20 9 9M9 9l3-5 3 5 5 11M9 9h6M8 14h8',
  volta: 'M15 5l-7 7 7 7',
  mais: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  busca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5',
  ajuste: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  fav: 'M12 4l2.5 5.2 5.5.8-4 4 1 5.6-5-2.7-5 2.7 1-5.6-4-4 5.5-.8z',
  edit: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',
  play: 'M7 4l12 8-12 8z',
  pausa: 'M8 5v14M16 5v14',
  palco: 'M4 4h16v11H4zM8 20h8M12 15v5',
  afin: 'M8 3v7a4 4 0 0 0 8 0V3M12 14v7',
  metro: 'M9 4h6l4 16H5zM12 15l5-9',
  acorde: 'M5 5h14v15H5zM5 10h14M5 15h14M12 5v15',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M6 11a6 6 0 0 0 12 0M12 17v4',
  mover: 'M5 8h14M5 12h14M5 16h14',
  fecha: 'M6 6l12 12M18 6 6 18',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7',
  foto: 'M4 7h4l2-3h4l2 3h4v12H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7',
  arq: 'M6 3h8l4 4v14H6zM14 3v4h4',
  cadeado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  aberto: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.8-1',
  sobe: 'M12 19V5M6 11l6-6 6 6',
  desce: 'M12 5v14M6 13l6 6 6-6',
  letra: 'M4 18 9 6l5 12M6 14h6M16 18l2.5-7 2.5 7M17 16h3',
  som: 'M4 10v4h4l5 4V6L8 10zM17 9a4 4 0 0 1 0 6',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${D[n]}"/></svg>`;
const ib = (n, rot, ac, extra = '') =>
  `<button class="ib" aria-label="${rot}" onclick="${ac}" ${extra}>${ic(n)}</button>`;
const esc = (t) =>
  t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- Estado ----------
const E = {
  fs: 20,
  exibir: 'tudo',
  nota: 'cifra',
  simples: false,
  vel: 1,
  rolando: false,
  trava: false,
  fita: true,
  alvo: 90,
  trecho: 2,
  bpm: 76,
  comp: 4,
  soa: false,
  mudos: [],
  cents: -18,
  corda: 1,
  dic: ['C', ''],
  pos: {},
  busca: '',
  filtro: 'Todas',
  seg: false,
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const folha = $('#folha');
let ctx = null; // música aberta: { m, tom, capo, rep, i }
let raf = 0;

const min = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const fita = (m) =>
  `<div class="fita" role="img" aria-label="Seções: ${m.s.map((x) => x.n).join(', ')}">${m.s.map((x) => `<i class="${x.t}" style="flex-grow:${x.l.length}"></i>`).join('')}</div>`;
const abas = (a) =>
  `<nav class="tabs" aria-label="Principal">${[
    ['inicio', 'Início'],
    ['biblioteca', 'Biblioteca', 'bib'],
    ['repertorios', 'Repertórios', 'rep'],
    ['praticar', 'Praticar', 'prat'],
  ]
    .map(([h, t, i]) => `<a href="#/${h}" ${a === h ? 'aria-current="page"' : ''}>${ic(i || h)}${t}</a>`)
    .join('')}</nav>`;
const casca = (corpo, aba) => {
  app.className = 'nav';
  app.innerHTML = `<main id="m">${corpo}</main>${abas(aba)}`;
};
const interna = (titulo, corpo, dir = '', dock = '') => {
  app.className = '';
  app.innerHTML = `<header class="top">${ib('volta', 'Voltar', 'history.back()')}<h2 class="grow cut">${titulo}</h2>${dir}</header><main id="m">${corpo}</main>${dock}`;
};

// ---------- Telas ----------
const linhaMusica = (m, href = `#/cifra/${m.id}`) =>
  `<div style="display:flex;align-items:center;border-bottom:1px solid var(--line)"><a class="row grow" style="border:0" href="${href}"><span class="tom" aria-label="Tom ${m.tom}">${m.tom}</span><span class="grow"><strong class="cut">${m.titulo}</strong><span class="muted small cut" style="display:block">${m.artista}</span>${fita(m)}</span></a>${ib('fav', m.fav ? 'Remover dos favoritos' : 'Favoritar', `fav(${m.id})`, `aria-pressed="${m.fav}"`)}</div>`;

const T = {
  inicio() {
    const m = mus(1),
      r = REPS[0];
    const total = r.itens.reduce((a, x) => a + mus(x.m).dur, 0);
    casca(
      `<div class="page wide"><header class="top" style="padding:0;margin-right:-10px"><h1 class="grow" style="padding-left:0">ChordSet</h1>${ib('busca', 'Buscar', "ir('biblioteca')")}${ib('ajuste', 'Ajustes', "ir('ajustes')")}</header>
    <div class="split"><section><div class="agora"><p class="muted">Continuar de onde parou</p><p class="t">${m.titulo}</p><p class="muted">Tom ${m.tom}, ${m.bpm} BPM. Parou no Verso 2.</p>${fita(m)}<div class="btns"><a class="btn main" href="#/cifra/1">Abrir cifra</a><a class="btn alt" href="#/treino">Treinar</a></div></div>
    <div class="tools"><a class="tool" href="#/afinador">${ic('afin')}Afinador</a><a class="tool" href="#/metronomo">${ic('metro')}Metrônomo</a><a class="tool" href="#/acordes">${ic('acorde')}Acordes</a><a class="tool" href="#/importar">${ic('mais')}Nova cifra</a></div></section>
    <section class="sec" style="margin-top:24px"><div class="sech"><h2>Próximo repertório</h2><a class="link btn" style="padding:0" href="#/repertorio/1">Ver tudo</a></div><p><strong>${r.nome}</strong>, ${r.quando}</p><p class="muted small">${r.itens.length} músicas, cerca de ${Math.round(total / 60)} minutos</p>
    <ol style="list-style:none;padding:0;margin:10px 0 16px">${r.itens.map((x, i) => `<li style="display:flex;gap:12px;padding:6px 0;align-items:baseline"><span class="num" style="color:var(--chord);width:32px;font-size:20px">${x.tom}</span><span class="cut">${mus(x.m).titulo}</span></li>`).join('')}</ol><a class="btn alt full" href="#/palco/1/0">${ic('palco')}Abrir no palco</a></section></div>
    <section class="sec"><h2>Favoritas</h2>${MUSICAS.filter((x) => x.fav)
      .map((x) => linhaMusica(x))
      .join('')}</section></div>`,
      'inicio',
    );
  },
  biblioteca() {
    const norm = (t) =>
      t
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    const q = norm(E.busca.trim());
    const achou = MUSICAS.map((m) => {
      if (E.filtro === 'Favoritas' && !m.fav) return null;
      if (!['Todas', 'Favoritas'].includes(E.filtro) && !m.tags.includes(E.filtro)) return null;
      if (!q || norm(m.titulo + ' ' + m.artista).includes(q)) return { m };
      for (const s of m.s)
        for (const l of s.l) {
          const limpa = l.replace(/\[[^\]]*\]/g, '');
          if (norm(limpa).includes(q)) return { m, t: `${s.n}: “${esc(limpa)}”` };
        }
      return null;
    }).filter(Boolean);
    casca(
      `<div class="page wide"><header class="top" style="padding:0;margin-right:-10px"><h1 class="grow" style="padding-left:0">Biblioteca</h1>${ib('mais', 'Nova cifra', "ir('importar')")}</header>
    <label class="field">${ic('busca')}<input id="q" type="search" placeholder="Título, artista ou trecho da letra" aria-label="Buscar" value="${esc(E.busca)}" oninput="E.busca=this.value;const p=this.selectionStart;T.biblioteca();const n=$('#q');n.focus();n.setSelectionRange(p,p)"></label>
    <div class="opts scroll-x" style="margin-top:12px" role="group" aria-label="Filtros">${['Todas', 'Favoritas', 'Culto', 'Ensaio', 'Roda', 'Estudo'].map((f) => `<button class="opt" aria-pressed="${E.filtro === f}" onclick="E.filtro='${f}';T.biblioteca()">${f}</button>`).join('')}</div>
    <div class="sech" style="margin-top:12px"><p class="muted small">${achou.length} ${achou.length === 1 ? 'cifra' : 'cifras'}</p><button class="link" onclick="abrir('ordem')">Recentes primeiro</button></div>
    ${achou.map(({ m, t }) => linhaMusica(m) + (t ? `<p class="small muted" style="padding:8px 0 12px 60px">${t}</p>` : '')).join('') || `<div style="padding:32px 0"><h2>Nada encontrado para “${esc(E.busca)}”</h2><p class="muted" style="margin:8px 0 16px">Confira a grafia ou traga a cifra para a biblioteca.</p><a class="btn main" href="#/importar">Adicionar cifra</a></div>`}</div>`,
      'biblioteca',
    );
  },
  musica(id) {
    const m = mus(id);
    const em = REPS.filter((r) => r.itens.some((x) => x.m === m.id));
    interna(
      '',
      `<div class="page"><h1 style="font-size:44px">${m.titulo}</h1><p class="muted" style="margin:4px 0 18px">${m.artista}</p>${fita(m).replace('class="fita"', 'class="fita" style="zoom:2"')}
    <div class="btns" style="margin-top:20px"><a class="btn main" href="#/cifra/${m.id}">Abrir cifra</a><a class="btn alt" href="#/treino">Treinar</a></div>
    <dl><div><dt>Tom atual</dt><dd style="color:var(--chord)">${m.tom}</dd></div><div><dt>Tom original</dt><dd>${m.orig}</dd></div><div><dt>Capo</dt><dd>${m.capo ? 'Casa ' + m.capo : 'Sem capo'}</dd></div><div><dt>Andamento</dt><dd>${m.bpm} BPM</dd></div><div><dt>Compasso</dt><dd>${m.comp}/4</dd></div><div><dt>Duração</dt><dd>${min(m.dur)}</dd></div><div><dt>Afinação</dt><dd>${m.afin}</dd></div><div><dt>Nível</dt><dd>${m.nivel}</dd></div></dl><button class="link" onclick="abrir('perfil')">Editar informações</button>
    <section class="sec"><h2>Etiquetas</h2><div class="opts">${m.tags.map((t) => `<button class="opt" onclick="E.filtro='${t}';ir('biblioteca')">${t}</button>`).join('')}<button class="opt" onclick="abrir('perfil')">Adicionar</button></div></section>
    <section class="sec"><h2>Nos repertórios</h2>${
      em
        .map((r) => {
          const x = r.itens.find((y) => y.m === m.id);
          return `<a class="row" href="#/repertorio/${r.id}"><span class="tom">${x.tom}</span><span class="grow"><strong>${r.nome}</strong><span class="muted small">${r.quando}</span></span></a>`;
        })
        .join('') || '<p class="muted">Ainda não está em nenhum repertório.</p>'
    }</section>
    <section class="sec"><h2>Versões</h2><a class="row" href="#/cifra/${m.id}"><span class="grow"><strong>Principal</strong><span class="muted small">Com sétimas e baixos</span></span></a><button class="link" onclick="abrir('versao')">Criar versão a partir desta</button></section></div>`,
      ib('fav', 'Favoritar', `fav(${m.id})`, `aria-pressed="${m.fav}"`) +
        ib('share', 'Exportar', "abrir('exportar')") +
        ib('edit', 'Editar', "ir('importar')"),
    );
  },
  cifra(id) {
    const m = mus(id);
    if (!ctx || ctx.m !== m || ctx.rep) ctx = { m, tom: m.tom, capo: m.capo };
    interna(
      `<a href="#/musica/${m.id}" style="color:inherit;text-decoration:none">${m.titulo}</a>`,
      '',
      ib('fav', 'Favoritar', `fav(${m.id})`, `aria-pressed="${m.fav}"`) +
        ib('palco', 'Abrir no palco', `ir('palco/0/${m.id}')`) +
        ib('ajuste', 'Exibição', "abrir('exibir')"),
      '<div class="dock" id="dock"></div>',
    );
    pintar();
    dock();
    ajusta();
  },
  palco(r, i) {
    const R = +r ? rep(r) : null;
    const x = R ? R.itens[+i] : null;
    const m = R ? mus(x.m) : mus(i);
    ctx = { m, tom: x ? x.tom : m.tom, capo: x ? x.capo : m.capo, rep: R, i: +i, palco: true };
    const nx = R && R.itens[+i + 1];
    app.className = 'palco';
    app.innerHTML = `<header class="head"><span class="k">${ctx.tom}</span><div class="grow"><p class="t cut">${m.titulo}</p><p class="muted small cut">${R ? `${+i + 1} de ${R.itens.length}` : 'Música avulsa'}${ctx.capo ? `, capo na casa ${ctx.capo}` : ''}${x && x.nota ? `. ${x.nota}` : ''}</p></div>${ib(E.trava ? 'cadeado' : 'aberto', E.trava ? 'Destravar: segure' : 'Travar a tela', 'travar()', `aria-pressed="${E.trava}"`)}${ib('fecha', 'Sair do palco', "if(!E.trava)history.back();else avisar('Tela travada. Segure o cadeado para liberar.')")}</header><div class="scrollbar" aria-hidden="true"><i></i></div><main id="m"></main><div class="dock" id="dock"></div>`;
    pintar();
    dock();
    ajusta();
    const c = $('.ib[aria-pressed]');
    let h;
    c.onpointerdown = () => {
      if (E.trava)
        h = setTimeout(() => {
          E.trava = false;
          rota();
        }, 700);
    };
    c.onpointerup = () => clearTimeout(h);
    void nx;
  },
  repertorios() {
    casca(
      `<div class="page wide"><header class="top" style="padding:0;margin-right:-10px"><h1 class="grow" style="padding-left:0">Repertórios</h1>${ib('share', 'Receber repertório', "abrir('receber')")}${ib('mais', 'Novo repertório', "abrir('novorep')")}</header>
    <section><h2 style="margin-top:12px">Próximos</h2>${REPS.map((r) => `<a class="row" href="#/repertorio/${r.id}" style="min-height:92px"><span style="width:58px;flex:none;text-align:center"><span class="num" style="font-size:34px;line-height:1;display:block">${/\d+/.exec(r.quando)[0]}</span><span class="small muted">${r.quando.slice(0, 4)}</span></span><span class="grow"><strong style="font-size:19px">${r.nome}</strong><span class="muted small" style="display:block">${r.itens.length} músicas, ${Math.round(r.itens.reduce((a, x) => a + mus(x.m).dur, 0) / 60)} min</span><span class="small cut" style="display:block">${r.itens.map((x) => mus(x.m).titulo).join(', ')}</span></span></a>`).join('')}</section>
    <section class="sec"><h2>Anteriores</h2><div class="row"><span class="grow"><strong>Ensaio de quinta</strong><span class="muted small">qui., 17 de dezembro, 6 músicas</span></span><button class="btn alt" onclick="abrir('novorep')">Repetir</button></div></section></div>`,
      'repertorios',
    );
  },
  repertorio(id) {
    const r = rep(id);
    const total = r.itens.reduce((a, x) => a + mus(x.m).dur, 0);
    interna(
      '',
      `<div class="page"><h1 style="font-size:44px">${r.nome}</h1><p class="muted" style="margin:4px 0 16px">${r.quando}. ${r.itens.length} músicas, ${min(total)} no total</p><div class="btns"><a class="btn main" href="#/palco/${r.id}/0">${ic('palco')}Abrir no palco</a><button class="btn alt" onclick="abrir('exportar')">${ic('share')}Enviar</button></div>
    <div id="lista" style="margin-top:16px">${r.itens
      .map((x, i) => {
        const m = mus(x.m);
        return `<div class="row" data-i="${i}" style="min-height:84px;gap:10px"><span class="pos">${i + 1}</span><button class="grow" onclick="ir('palco/${r.id}/${i}')"><strong class="cut">${m.titulo}</strong><span class="small muted cut" style="display:block">${min(m.dur)}${x.nota ? `. ${x.nota}` : ''}</span></button><button class="keybtn" aria-label="Tom ${x.tom}${x.capo ? ', capo ' + x.capo : ''}. Alterar só neste repertório" onclick="tomItem(${r.id},${i})">${x.tom}${x.capo ? `<small>capo ${x.capo}</small>` : ''}</button><button class="ib drag" aria-label="Mover ${m.titulo}. Use as setas para cima e para baixo" data-i="${i}">${ic('mover')}</button></div>`;
      })
      .join('')}</div>
    <button class="btn alt full" style="margin-top:16px" onclick="abrir('adicionar')">${ic('mais')}Adicionar músicas</button><p class="muted small" style="margin-top:16px">Tom, capo e anotações valem só neste repertório. A cifra da biblioteca não muda.</p></div>`,
      ib('ajuste', 'Opções do repertório', "abrir('oprep')"),
    );
    arrastar(r);
  },
  importar() {
    interna(
      'Nova cifra',
      `<div class="page wide"><div class="split"><section><div class="tools" style="margin-top:0"><button class="tool" onclick="$('#txt').focus()">${ic('edit')}Colar</button><button class="tool" onclick="abrir('foto')">${ic('foto')}Foto</button><button class="tool" onclick="abrir('arquivo')">${ic('arq')}Arquivo</button><button class="tool" onclick="abrir('site')">${ic('share')}Site</button></div>
    <textarea id="txt" aria-label="Texto da cifra" spellcheck="false" oninput="converter()">${EXEMPLO}</textarea></section><section><div id="rev" aria-live="polite"></div></section></div></div>`,
      '',
      `<div class="dock"><div class="bar"><button class="go" onclick="ir('cifra/1')" style="min-height:52px">Salvar na biblioteca</button></div></div>`,
    );
    converter();
  },
  praticar() {
    casca(
      `<div class="page wide"><header class="top" style="padding:0"><h1 style="padding-left:0">Praticar</h1></header><div class="split"><section><div class="agora"><p class="muted">Retomar treino</p><p class="t">Troca C para G/B</p><p class="muted">Caminho de Volta, refrão. Última vez a 72 BPM.</p><a class="btn main full" style="margin-top:16px" href="#/treino">Continuar a 76 BPM</a></div>
    <div class="tools"><a class="tool" href="#/afinador">${ic('afin')}Afinador</a><a class="tool" href="#/metronomo">${ic('metro')}Metrônomo</a><a class="tool" href="#/acordes">${ic('acorde')}Acordes</a><a class="tool" href="#/treino">${ic('mic')}Ritmo</a></div></section>
    <section class="sec" style="margin-top:24px"><h2>Suas músicas em estudo</h2>${[1, 5].map((i) => linhaMusica(mus(i), '#/treino')).join('')}</section></div>
    <section class="sec"><h2>Esta semana</h2><p>48 minutos em 4 dias. A meta é 60 minutos.</p><div class="fita" style="margin-top:12px;zoom:2" role="img" aria-label="80 por cento da meta"><i class="refrao" style="flex-grow:4"></i><i style="flex-grow:1"></i></div></section></div>`,
      'praticar',
    );
  },
  treino() {
    const m = mus(1);
    interna(
      'Treinar',
      `<div class="page"><h1 style="font-size:40px">${m.titulo}</h1><section class="sec" style="margin-top:20px"><h2>Trecho</h2><p class="muted small">Toque em uma seção para repetir só ela</p><nav class="mapa" style="padding:8px 0">${m.s.map((s, i) => `<button class="${s.t}" style="flex-grow:${s.l.length}" ${i === E.trecho ? 'aria-current="true"' : ''} onclick="E.trecho=${i};T.treino()"><span>${s.n}</span></button>`).join('')}</nav></section>
    <section class="sec" style="margin-top:20px"><h2>O que treinar</h2><div class="opts">${['Troca de acordes', 'Ritmo', 'Corda por corda', 'Notas'].map((t, i) => `<button class="opt" aria-pressed="${!i}" onclick="$$('.opt',this.parentNode).forEach(b=>b.ariaPressed=b===this)">${t}</button>`).join('')}</div></section>
    <section class="sec" style="margin-top:20px"><h2>Andamento</h2><div class="step"><div>Começar em</div><div>${ib('menos', 'Diminuir', 'passo("bpm",-4)')}<span class="num" id="v-bpm">${E.bpm}</span>${ib('mais', 'Aumentar', 'passo("bpm",4)')}</div></div><div class="step"><div>Chegar a</div><div>${ib('menos', 'Diminuir', 'passo("alvo",-4)')}<span class="num" id="v-alvo">${E.alvo}</span>${ib('mais', 'Aumentar', 'passo("alvo",4)')}</div></div><p class="muted small">Sobe 4 BPM a cada duas repetições completas.</p></section></div>`,
      '',
      `<div class="dock"><div class="bar"><button class="go" style="min-height:52px" onclick="ir('tocando')">Começar com contagem de 4</button></div></div>`,
    );
  },
  tocando() {
    const acs = ['C', 'G/B', 'Am7', 'G'];
    interna(
      'Refrão, 76 BPM',
      `<div class="page metro"><p class="sim">Simulação: o microfone não é usado neste protótipo</p><div class="tempos" style="height:56px">${[0, 1, 2, 3].map(() => '<button tabindex="-1" aria-hidden="true"></button>').join('')}</div><p class="muted" id="rot">Prepare-se</p><p class="num" id="ac" style="font-size:min(36vw,170px);line-height:1;color:var(--chord)">${acs[0]}</p><p class="muted">Depois</p><p class="num" id="dep" style="font-size:44px">${acs[1]}</p><div id="dg"></div></div>`,
      '',
      `<div class="dock"><div class="bar"><button class="go" style="min-height:52px" onclick="ir('resultado')">Encerrar e ver resultado</button></div></div>`,
    );
    let n = -4;
    tocar(76, 4, (b) => {
      const c = Math.floor(n / 4);
      $$('.tempos button').forEach((e, i) => e.classList.toggle('on', i === b));
      if ($('#ac') && n >= 0) {
        $('#ac').textContent = acs[c % 4];
        $('#rot').textContent = 'Toque agora';
        $('#dep').textContent = acs[(c + 1) % 4];
      } else if ($('#ac')) $('#ac').textContent = 4 + n + 1;
      if (b === 0 && $('#dg')) $('#dg').innerHTML = diagrama(acs[Math.max(0, c + 1) % 4]);
      n++;
    });
  },
  resultado() {
    interna(
      'Resultado',
      `<div class="page"><h1 style="font-size:40px">A troca de C para G/B ainda atrasa</h1><p class="muted" style="margin:8px 0 20px">Refrão, 8 repetições a 76 BPM</p>
    <h2>Tempo de cada troca</h2><p class="muted small" style="margin-bottom:12px">A linha marca o tempo disponível antes do acorde seguinte</p><div class="trocas">${[
      ['C G/B', 78, '0,62 s', 1],
      ['G/B Am7', 44, '0,35 s'],
      ['Am7 G', 36, '0,29 s'],
      ['G C', 30, '0,24 s'],
    ]
      .map(
        ([p, w, t, x]) =>
          `<div class="troca ${x ? 'pior' : ''}"><span class="par">${p.replace(' ', ' → ')}</span><span class="trk"><i style="width:${w}%"></i></span><span class="num">${t}</span></div>`,
      )
      .join('')}</div>
    <a class="btn main full" href="#/tocando">Repetir só C → G/B a 68 BPM</a>
    <section class="sec"><h2>Medidas</h2>${[
      ['Acordes reconhecidos', '27 de 32', '3 ficaram sem leitura e não contam como erro'],
      ['Ritmo', '± 48 ms', 'Desvio típico em relação ao pulso, com latência calibrada'],
      ['Sustentação', '82%', 'Do tempo escrito, em média'],
      ['Afinação do instrumento', '4 cents abaixo', 'Corda 2 (B) é a mais baixa'],
    ]
      .map(
        ([a, b, c]) =>
          `<div class="med"><div class="sech"><span>${a}</span><span class="num">${b}</span></div><p class="muted small">${c}</p></div>`,
      )
      .join(
        '',
      )}<div class="med"><div class="sech"><span>Clareza do som</span><span class="num muted">Sem leitura</span></div><p class="muted small">O ambiente estava ruidoso demais para medir</p></div></section>
    <p class="aviso" style="margin-top:20px">São estimativas feitas pelo microfone. Ruído, eco e outros instrumentos mudam o resultado.</p><p class="sim">Valores de exemplo, não vêm de uma medição real.</p></div>`,
      ib('share', 'Compartilhar', "abrir('exportar')"),
    );
  },
  afinador() {
    interna(
      'Afinador',
      `<div class="page afin"><div class="sech"><button class="btn alt" onclick="abrir('afinacao')">Violão, padrão</button><button class="link" onclick="abrir('a4')">A4 = 440 Hz</button></div><div id="af"></div><label class="sim">Simulação: arraste para mudar a nota ouvida<input type="range" min="-50" max="50" value="${E.cents}" oninput="E.cents=+this.value;afinar()"></label></div>`,
    );
    afinar();
  },
  metronomo() {
    interna(
      'Metrônomo',
      `<div class="page metro"><p class="bpm" id="v-bpm">${E.bpm}</p><p class="muted">batidas por minuto</p><input type="range" min="30" max="240" value="${E.bpm}" aria-label="Andamento" oninput="E.bpm=+this.value;$('#v-bpm').textContent=E.bpm;if(E.soa)ligar(true)">
    <div class="tempos" role="group" aria-label="Tempos do compasso. Toque para silenciar">${Array.from({ length: E.comp }, (_, i) => `<button class="${E.mudos.includes(i) ? 'mudo' : ''}" aria-pressed="${!E.mudos.includes(i)}" aria-label="Tempo ${i + 1}" onclick="mudo(${i})"></button>`).join('')}</div>
    <div class="opts" style="justify-content:center">${[2, 3, 4, 6].map((c) => `<button class="opt" aria-pressed="${E.comp === c}" onclick="E.comp=${c};E.mudos=[];const s=E.soa;T.metronomo();if(s)ligar(true)">${c === 6 ? '6/8' : c + '/4'}</button>`).join('')}</div>
    <div class="btns" style="margin-top:26px"><button class="btn alt" onclick="tap()">Bater o tempo</button><button class="btn main" id="lig" onclick="ligar(!E.soa)">${E.soa ? 'Parar' : 'Iniciar'}</button></div><p class="muted small" style="margin-top:20px">O som é gerado pelo navegador. Toque em um tempo para silenciá-lo.</p></div>`,
    );
  },
  acordes() {
    const [r, q] = E.dic;
    const nome = r + q;
    const escalas = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], '7M': [0, 4, 7, 11] }[
      q
    ];
    interna(
      'Acordes',
      `<div class="page wide"><div class="split"><section><div class="keys" style="grid-template-columns:repeat(6,1fr)">${TONS.map((t) => `<button aria-pressed="${t === r}" onclick="E.dic[0]='${t}';T.acordes()">${t}</button>`).join('')}</div><div class="opts" style="margin:16px 0">${[
        ['', 'Maior'],
        ['m', 'Menor'],
        ['7', '7'],
        ['m7', 'm7'],
        ['7M', '7M'],
      ]
        .map(
          ([v, t]) =>
            `<button class="opt" aria-pressed="${v === q}" onclick="E.dic[1]='${v}';T.acordes()">${t}</button>`,
        )
        .join('')}</div>
    <h1 style="font-size:64px;color:var(--chord)">${nome}</h1><p>Notas: ${escalas.map((x) => nota(pc(r) + x, r)).join(', ')}</p></section><section style="margin-top:20px"><h2>Posições no violão</h2><div class="opts scroll-x" style="margin-top:12px">${posicoes(
      nome,
    )
      .map((_, i) => diagrama(nome, i))
      .join('')}</div><h2 class="sec">Nas suas músicas</h2>${
      MUSICAS.filter((m) => acordesDe(m).includes(nome))
        .map((m) => linhaMusica(m))
        .join('') || '<p class="muted">Nenhuma cifra da biblioteca usa este acorde.</p>'
    }</section></div></div>`,
    );
  },
  ajustes() {
    const claro = document.documentElement.dataset.theme === 'claro';
    interna(
      'Ajustes',
      `<div class="page"><section><h2>Aparência</h2><div class="opts" style="margin:8px 0 12px">${[
        ['escuro', 'Escuro'],
        ['claro', 'Claro'],
      ]
        .map(
          ([v, t]) =>
            `<button class="opt" aria-pressed="${(v === 'claro') === claro}" onclick="tema('${v}');T.ajustes()">${t}</button>`,
        )
        .join(
          '',
        )}</div><div class="step"><div>Tamanho da letra nas cifras</div><div>${ib('menos', 'Diminuir', 'passo("fs",-2)')}<span class="num" id="v-fs">${E.fs}</span>${ib('mais', 'Aumentar', 'passo("fs",2)')}</div></div></section>
    <section class="sec"><h2>Seus dados</h2><p class="muted small">Última cópia de segurança: nunca</p><div class="btns" style="margin:12px 0"><button class="btn main" onclick="abrir('backup')">Fazer cópia agora</button><button class="btn alt" onclick="abrir('backup')">Restaurar</button></div></section>
    <section class="sec"><h2>Instrumento</h2><button class="sw" role="switch" aria-checked="false" onclick="this.ariaChecked=this.ariaChecked!=='true'">Diagramas para canhoto</button><button class="sw" role="switch" aria-checked="true" onclick="this.ariaChecked=this.ariaChecked!=='true'">Vibrar quando a corda afinar</button></section>
    <section class="sec"><h2>Palco</h2><button class="sw" role="switch" aria-checked="true" onclick="this.ariaChecked=this.ariaChecked!=='true'">Brilho máximo ao entrar no palco</button><button class="row" onclick="abrir('pedal')"><span class="grow"><strong>Pedal Bluetooth</strong><span class="muted small">Seta direita avança, seta esquerda volta</span></span></button></section>
    <section class="sec"><h2>Microfone</h2><button class="row" onclick="abrir('latencia')"><span class="grow"><strong>Calibrar latência</strong><span class="muted small">Melhora a medida de ritmo neste aparelho</span></span></button></section></div>`,
    );
  },
};

// ---------- Cifra ----------
const acordesDe = (m) => {
  const d = pc(m.tom) - pc(m.orig) - m.capo,
    o = new Set();
  m.s.forEach((s) =>
    s.l.forEach((l) =>
      (l[0] === '|' ? l.slice(1).split(' ') : [...l.matchAll(/\[([^\]]+)\]/g)].map((x) => x[1])).forEach(
        (a) => RX.test(a) && o.add(transpor(a, d, m.tom)),
      ),
    ),
  );
  return [...o];
};
function mostra(a) {
  if (!RX.test(a)) return a;
  const { m, tom, capo } = ctx;
  if (E.nota === 'graus') return grau(a, m.orig);
  const forma = nota(pc(tom) - capo, tom);
  const t = transpor(a, pc(forma) - pc(m.orig), TONS[pc(forma)]);
  return E.simples ? simples(t) : t;
}
function pintar() {
  const main = $('#m');
  const { m, tom, capo } = ctx;
  const ac = (a) => {
    const t = mostra(a);
    return `<button class="c" onclick="acorde('${t}')">${E.nota === 'graus' ? t.replace(/^(b?\d)(-?)([^/]*)/, '$1$2<sup>$3</sup>') : t}</button>`;
  };
  const corpo = m.s
    .map(
      (s, i) =>
        `<section id="s${i}"><span class="fitatag ${s.t}">${s.n}</span>${s.l
          .map((l) => {
            if (l[0] === '|')
              return `<div class="ln cl">${l
                .slice(1)
                .split(' ')
                .map((a) => (/^x\d/.test(a) ? `<span class="rep">${a.slice(1)} vezes</span>` : ac(a)))
                .join('')}</div>`;
            const seg = [];
            l.split(/\[([^\]]+)\]/).forEach((p, k) =>
              k % 2 ? seg.push([p, '']) : seg.length ? (seg[seg.length - 1][1] = p) : p && seg.push(['', p]),
            );
            let h = '',
              w = '';
            const fecha = () => {
              if (w) h += `<span class="w">${w}</span>`;
              w = '';
            };
            seg.forEach(([a, t]) =>
              (t.match(/\S*\s*/g) || []).filter(Boolean).forEach((p, k) => {
                w += `<span class="g">${a && !k ? ac(a) : '<span class="c"></span>'}<span class="l">${esc(p)}</span></span>`;
                if (/\s$/.test(p)) fecha();
              }),
            );
            fecha();
            return `<div class="ln">${h}</div>`;
          })
          .join('')}</section>`,
    )
    .join('');
  const cap =
    capo && !ctx.palco
      ? `<p class="muted small" style="padding-top:8px">Capo na casa ${capo}. Você toca as formas de ${nota(pc(tom) - capo, tom)} e soa em ${tom}.</p>`
      : '';
  main.innerHTML = `<div class="sheet ${E.exibir === 'letra' ? 'so-letra' : E.exibir === 'acordes' ? 'so-acordes' : ''}" style="--fs:${E.fs + (ctx.palco ? 2 : 0)}px">${cap}${corpo}</div>`;
  main.onscroll = marcar;
  main.onclick = (e) => {
    if (!e.target.closest('button') && E.rolando) rolar(false);
  };
  ajusta();
  toque(main);
}
function ajusta() {
  const m = $('#m');
  if (!ctx || !$('.sheet')) return;
  const dois = innerWidth >= 900 && ctx.m.s.length > 2;
  app.classList.toggle('two', dois);
  $$('.g').forEach((g) => {
    g.style.marginRight = '';
    g.style.minWidth = '';
  });
  $$('.w.semac').forEach((w) => w.classList.remove('semac'));
  // O acorde fica solto sobre a letra e só pede espaço quando encostaria no acorde seguinte.
  $$('.ln:not(.cl)').forEach((l) => {
    const cs = $$('button.c', l);
    cs.forEach((x, i) => {
      const pr = cs[i + 1],
        g = x.parentNode;
      if (!pr) {
        if (!g.parentNode.nextElementSibling) g.style.minWidth = x.offsetWidth + 'px';
        return;
      }
      const a = x.getBoundingClientRect(),
        b = pr.getBoundingClientRect();
      if (Math.abs(a.top - b.top) < 4 && a.right + 6 > b.left)
        g.style.marginRight = a.right + 6 - b.left + 'px';
    });
    // Trecho quebrado que não tem acorde não reserva altura de acorde.
    const ws = $$('.w', l),
      linhas = {};
    ws.forEach((w) => (linhas[Math.round(w.getBoundingClientRect().bottom)] ||= []).push(w));
    Object.values(linhas)
      .filter((g) => !g.some((w) => $('button.c', w)))
      .forEach((g) => g.forEach((w) => w.classList.add('semac')));
  });
  $('.sheet').style.height = dois ? m.clientHeight + 'px' : '';
  marcar();
}
const doisModo = () => app.classList.contains('two');
const paginas = () => Math.max(1, Math.round($('#m').scrollWidth / $('#m').clientWidth));
const secaoAtual = () => {
  const b = $('#m').getBoundingClientRect();
  const k = $$('.sheet section').findIndex((s) => {
    const r = s.getBoundingClientRect();
    return doisModo() ? r.right > b.left : r.bottom > b.top + 60;
  });
  return k < 0 ? ctx.m.s.length - 1 : k;
};
function marcar() {
  const m = $('#m'),
    k = secaoAtual();
  $$('#dock .mapa button').forEach((b, i) =>
    i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'),
  );
  const p = $('.scrollbar i');
  if (p)
    p.style.width =
      (doisModo()
        ? (100 * (Math.round(m.scrollLeft / m.clientWidth) + 1)) / paginas()
        : (100 * m.scrollTop) / Math.max(1, m.scrollHeight - m.clientHeight)) + '%';
}
function dock() {
  const d = $('#dock');
  if (!d || !ctx) return;
  const { m, tom, capo, rep: R, i } = ctx;
  const nx = R && R.itens[i + 1];
  const mapa = `<nav class="mapa" aria-label="Seções da música">${m.s.map((s, k) => `<button class="${s.t}" style="flex-grow:${s.l.length}" onclick="secao(${k})"><span>${s.n}</span></button>`).join('')}</nav>`;
  const barra = E.rolando
    ? `<button onclick="vel(-0.1)">${ic('menos')}Mais lento</button><button aria-live="polite"><b>${Math.round(E.vel * 100)}%</b>do andamento</button><button onclick="vel(0.1)">${ic('mais')}Mais rápido</button><button class="go" onclick="rolar(false)">${ic('pausa')}Pausar</button>`
    : `<button onclick="abrir('tom')" aria-label="Tom ${tom}. Alterar"><b style="color:var(--chord)">${tom}</b>Tom</button><button onclick="abrir('tom')" aria-label="Capo ${capo || 'nenhum'}. Alterar"><b>${capo || 'Não'}</b>Capo</button>${ctx.palco ? '' : `<button onclick="ir('treino')">${ic('mic')}Treinar</button>`}<button onclick="abrir('mais')">${ic('ajuste')}Mais</button><button class="go" onclick="rolar(true)">${ic('play')}Rolar</button>`;
  d.innerHTML = `<div class="dockrow">${mapa}<div class="bar">${barra}</div></div>${nx && !E.rolando ? `<button class="prox" onclick="proxima(1)"><span class="muted">A seguir</span><strong class="grow cut">${mus(nx.m).titulo}</strong><span class="tom">${nx.tom}</span></button>` : ''}`;
  marcar();
}
function secao(k) {
  const m = $('#m');
  if (doisModo())
    return void (m.scrollLeft =
      Math.floor(
        (m.scrollLeft + $('#s' + k).getBoundingClientRect().left - m.getBoundingClientRect().left) /
          m.clientWidth,
      ) * m.clientWidth);
  m.scrollTo({
    top: $('#s' + k).offsetTop - m.offsetTop,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  });
}
function rolar(on) {
  cancelAnimationFrame(raf);
  E.rolando = on;
  dock();
  if (!on) return;
  const m = $('#m');
  let ant = performance.now(),
    y = m.scrollTop,
    frac = m.scrollLeft / m.scrollWidth;
  const passo2 = (t) => {
    if (!E.rolando || !m.isConnected) return;
    if (doisModo()) {
      frac += (E.vel * (t - ant)) / 1000 / ctx.m.dur;
      ant = t;
      if (frac >= 1) return rolar(false);
      m.scrollLeft = Math.floor(frac * paginas()) * m.clientWidth;
      raf = requestAnimationFrame(passo2);
      return;
    }
    const total = m.scrollHeight - m.clientHeight;
    y += (total / ctx.m.dur) * E.vel * ((t - ant) / 1000);
    ant = t;
    if (Math.abs(m.scrollTop - y) > 4) y = m.scrollTop;
    m.scrollTop = y;
    if (y >= total) return rolar(false);
    raf = requestAnimationFrame(passo2);
  };
  raf = requestAnimationFrame(passo2);
}
const vel = (d) => {
  E.vel = Math.min(2, Math.max(0.3, +(E.vel + d).toFixed(1)));
  dock();
};
// Avança pela última linha inteira visível, para nunca cortar um verso.
function pagina(dir) {
  const m = $('#m');
  if (doisModo()) {
    const p = Math.round(m.scrollLeft / m.clientWidth) + dir;
    if (p < 0 || p >= paginas()) return proxima(dir);
    m.scrollLeft = p * m.clientWidth;
    return;
  }
  const fim = m.scrollTop >= m.scrollHeight - m.clientHeight - 4;
  if (dir > 0 && fim) return proxima(1);
  if (dir < 0 && m.scrollTop <= 4) return proxima(-1);
  if (dir < 0) return void (m.scrollTop -= m.clientHeight * 0.8);
  const base = m.getBoundingClientRect();
  const ls = $$('.ln', m);
  const ult = ls.filter((l) => l.getBoundingClientRect().bottom <= base.bottom).pop();
  m.scrollTop = ult
    ? Math.max(m.scrollTop + 40, m.scrollTop + ult.getBoundingClientRect().top - base.top - 8)
    : m.scrollTop + m.clientHeight * 0.8;
}
function proxima(d) {
  if (ctx && ctx.rep && ctx.rep.itens[ctx.i + d]) location.replace(`#/palco/${ctx.rep.id}/${ctx.i + d}`);
}
function travar() {
  if (E.trava) return avisar('Segure o cadeado para liberar');
  E.trava = true;
  const y = $('#m').scrollTop;
  T.palco(ctx.rep ? ctx.rep.id : 0, ctx.rep ? ctx.i : ctx.m.id);
  $('#m').scrollTop = y;
  avisar('Tela travada. O pedal continua funcionando.');
}
function avisar(t) {
  $$('.lockmsg').forEach((x) => x.remove());
  const d = document.createElement('div');
  d.className = 'lockmsg';
  d.setAttribute('role', 'status');
  d.innerHTML = `<span>${t}</span>`;
  document.body.append(d);
  setTimeout(() => d.remove(), 2200);
}
function toque(main) {
  let x0, y0, dist, fs0;
  main.ontouchstart = (e) => {
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
    if (e.touches.length === 2) {
      dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
      fs0 = E.fs;
    }
  };
  main.ontouchmove = (e) => {
    if (e.touches.length === 2 && dist) {
      const n = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
      E.fs = Math.round(Math.min(40, Math.max(14, (fs0 * n) / dist)));
      $('.sheet').style.setProperty('--fs', E.fs + 'px');
    }
  };
  main.ontouchend = (e) => {
    if (dist) {
      dist = 0;
      return ajusta();
    }
    const dx = e.changedTouches[0].clientX - x0,
      dy = e.changedTouches[0].clientY - y0;
    if (ctx.palco && !E.trava && Math.abs(dx) > 90 && Math.abs(dy) < 50) proxima(dx < 0 ? 1 : -1);
  };
}
addEventListener(
  'click',
  (e) => {
    if (E.trava && ctx && ctx.palco && !e.target.closest('.head')) {
      e.stopPropagation();
      e.preventDefault();
      avisar('Tela travada. Segure o cadeado para liberar.');
    }
  },
  true,
);
addEventListener('keydown', (e) => {
  if (folha.open || /INPUT|TEXTAREA/.test(e.target.tagName) || !ctx || !$('.sheet')) return;
  if (['ArrowRight', 'PageDown', 'ArrowDown', ' '].includes(e.key)) {
    e.preventDefault();
    pagina(1);
  }
  if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(e.key)) {
    e.preventDefault();
    pagina(-1);
  }
});

// ---------- Folhas ----------
const cab = (t) => `<div class="sech"><h2>${t}</h2>${ib('fecha', 'Fechar', 'folha.close()')}</div>`;
const mudaTom = (t) => {
  ctx.tom = t;
  pintar();
  dock();
  abrir('tom');
};
const mudaCapo = (d) => {
  ctx.capo = Math.min(11, Math.max(0, ctx.capo + d));
  pintar();
  dock();
  abrir('tom');
};
const F = {
  tom: () =>
    cab('Tom e capo') +
    `<div class="keys">${TONS.map((t) => `<button aria-pressed="${pc(t) === pc(ctx.tom)}" onclick="mudaTom('${t}')">${t}</button>`).join('')}</div><div class="step" style="margin-top:12px"><div>Capo</div><div>${ib('menos', 'Diminuir capo', 'mudaCapo(-1)')}<span class="num">${ctx.capo || 'Não'}</span>${ib('mais', 'Aumentar capo', 'mudaCapo(1)')}</div></div><p style="margin:4px 0 14px">${ctx.capo ? `Você toca formas de <strong>${nota(pc(ctx.tom) - ctx.capo, ctx.tom)}</strong> e a música soa em <strong>${ctx.tom}</strong>.` : `A música soa em <strong>${ctx.tom}</strong>.`}</p><button class="btn alt full" onclick="mudaTom('${ctx.m.orig}')">Voltar ao original (${ctx.m.orig})</button>${ctx.rep ? '<p class="muted small" style="margin-top:12px">Vale só neste repertório.</p>' : ''}`,
  exibir: () =>
    cab('Exibição') +
    `<div class="step"><div>Tamanho da letra</div><div>${ib('menos', 'Diminuir', 'letra(-2)')}<span class="num">${E.fs}</span>${ib('mais', 'Aumentar', 'letra(2)')}</div></div><p class="muted small">Você também pode abrir ou fechar dois dedos sobre a cifra.</p><h2 style="margin:18px 0 8px">Mostrar</h2><div class="opts">${[
      ['tudo', 'Letra e acordes'],
      ['letra', 'Só letra'],
      ['acordes', 'Só acordes'],
    ]
      .map(
        ([v, t]) =>
          `<button class="opt" aria-pressed="${E.exibir === v}" onclick="opc('exibir','${v}')">${t}</button>`,
      )
      .join('')}</div><h2 style="margin:18px 0 8px">Escrever acordes como</h2><div class="opts">${[
      ['cifra', 'Cifra (G, D/F#)'],
      ['graus', 'Graus (1, 5/7)'],
    ]
      .map(
        ([v, t]) =>
          `<button class="opt" aria-pressed="${E.nota === v}" onclick="opc('nota','${v}')">${t}</button>`,
      )
      .join(
        '',
      )}</div><button class="sw" style="margin-top:12px" role="switch" aria-checked="${E.simples}" onclick="opc('simples',!E.simples)">Simplificar acordes</button>`,
  mais: () =>
    cab(ctx.m.titulo) +
    [
      ['afin', 'Afinar', "ir('afinador')"],
      ['metro', `Metrônomo a ${ctx.m.bpm} BPM`, `E.bpm=${ctx.m.bpm};E.comp=${ctx.m.comp};ir('metronomo')`],
      ['letra', 'Exibição da cifra', "abrir('exibir')"],
      ['acorde', 'Todos os acordes da música', "abrir('todos')"],
      ['rep', 'Adicionar a um repertório', "abrir('oprep')"],
      ['arq', 'Informações da música', `ir('musica/${ctx.m.id}')`],
    ]
      .map(
        ([i, t, a]) =>
          `<button class="row" style="min-height:58px" onclick="folha.close();${a}">${ic(i)}<span>${t}</span></button>`,
      )
      .join(''),
  todos: () =>
    cab('Acordes da música') +
    `<div class="opts scroll-x">${[
      ...new Set(
        ctx.m.s
          .flatMap((s) =>
            s.l.flatMap((l) =>
              l[0] === '|' ? l.slice(1).split(' ') : [...l.matchAll(/\[([^\]]+)\]/g)].map((x) => x[1]),
            ),
          )
          .filter((a) => RX.test(a))
          .map(mostra),
      ),
    ]
      .map((a) => diagrama(a, 0))
      .join('')}</div>`,
  ordem: () =>
    cab('Ordenar por') +
    ['Recentes primeiro', 'Título', 'Artista', 'Tom', 'Andamento']
      .map((t) => `<button class="row" style="min-height:56px" onclick="folha.close()">${t}</button>`)
      .join(''),
};
const TX = {
  perfil: [
    'Informações da música',
    'Aqui ficam título, artista, tom original, andamento, compasso, duração, afinação, nível e etiquetas, com o que o app detectou marcado como sugestão.',
  ],
  versao: [
    'Criar versão',
    'Copia a cifra com outro nome, por exemplo “Acústica”. Tom, capo e texto passam a ser independentes. O histórico continua na mesma música.',
  ],
  exportar: [
    'Enviar',
    'Arquivo do ChordSet (.chordset), ChordPro (.cho) ou PDF para impressão. Um QR Code serve para listas pequenas. Nada passa por servidor.',
  ],
  receber: [
    'Receber repertório',
    'Abra o arquivo .chordset recebido ou aponte a câmera para o QR Code. Antes de salvar, o app mostra quais músicas já existem na biblioteca.',
  ],
  novorep: [
    'Novo repertório',
    'Nome, data e músicas. Pode começar vazio ou copiar um repertório anterior com tons e capos.',
  ],
  oprep: [
    'Repertório',
    'Duplicar, mudar nome e data, imprimir, ver alterações, excluir com opção de desfazer.',
  ],
  adicionar: [
    'Adicionar músicas',
    'Busca na biblioteca inteira, com seleção múltipla. As escolhidas entram no fim da lista.',
  ],
  foto: [
    'Fotografar cifra',
    'Várias páginas, em ordem. A leitura acontece no aparelho. O resultado passa pela mesma revisão desta tela.',
  ],
  arquivo: [
    'Abrir arquivo',
    'ChordPro (.cho, .pro), texto (.txt) ou uma cópia do ChordSet. Pode selecionar vários de uma vez.',
  ],
  site: [
    'Trazer de um site',
    'Abra a página no navegador, copie a cifra e cole aqui, ou use Compartilhar e escolha ChordSet. Se o site não permitir a leitura, o app avisa e não tenta contornar.',
  ],
  afinacao: [
    'Instrumento e afinação',
    'Violão, baixo, ukulele, cavaquinho e bandolim, com afinações alternativas e as que você criar.',
  ],
  a4: ['Referência', 'De 415 a 466 Hz.'],
  backup: [
    'Cópia de segurança',
    'Gera um arquivo com músicas, repertórios e ajustes. Você escolhe onde guardar. Restaurar mostra um resumo e nunca apaga antes de conferir o arquivo.',
  ],
  pedal: [
    'Pedal Bluetooth',
    'Pise em um pedal para o app aprender a tecla. Neste protótipo, use as setas ou Page Down no teclado dentro do palco.',
  ],
  latencia: [
    'Calibrar latência',
    'O app toca oito cliques e escuta o retorno pelo microfone. Leva dez segundos.',
  ],
};
function abrir(n, html) {
  folha.innerHTML = `<div class="fold">${html || (F[n] ? F[n]() : cab(TX[n][0]) + `<p>${TX[n][1]}</p><p class="sim">Descrito, mas não montado neste protótipo.</p><button class="btn main full" style="margin-top:12px" onclick="folha.close()">Entendi</button>`)}</div>`;
  if (!folha.open) folha.showModal();
}
folha.onclick = (e) => {
  if (e.target === folha) folha.close();
};
function acorde(a) {
  if (ctx.palco && E.trava) return;
  E.pos[a] ??= 0;
  const g = E.nota === 'graus';
  abrir(
    '',
    cab(g ? 'Grau ' + a : a) +
      (g
        ? '<p>Volte para a notação em cifra para ver a posição dos dedos.</p>'
        : diagrama(a, E.pos[a]) +
          `<div class="btns"><button class="btn alt" onclick="E.pos['${a}']++;acorde('${a}')">Outra posição</button><button class="btn main" onclick="folha.close()">Fechar</button></div>`),
  );
}
const opc = (k, v) => {
  E[k] = v;
  pintar();
  abrir('exibir');
};
const letra = (d) => {
  E.fs = Math.min(40, Math.max(14, E.fs + d));
  pintar();
  abrir('exibir');
};
const passo = (k, d) => {
  E[k] += d;
  $('#v-' + k).textContent = E[k];
};
function tomItem(r, i) {
  const x = rep(r).itens[i],
    m = mus(x.m);
  abrir(
    '',
    cab(m.titulo) +
      `<div class="keys">${TONS.map((t) => `<button aria-pressed="${t === x.tom}" onclick="rep(${r}).itens[${i}].tom='${t}';T.repertorio(${r});tomItem(${r},${i})">${t}</button>`).join('')}</div><div class="step" style="margin-top:10px"><div>Capo</div><div>${ib('menos', 'Diminuir capo', `capoItem(${r},${i},-1)`)}<span class="num">${x.capo || 'Não'}</span>${ib('mais', 'Aumentar capo', `capoItem(${r},${i},1)`)}</div></div><p class="muted">Na biblioteca: ${m.tom}${m.capo ? `, capo ${m.capo}` : ''}. Aqui a mudança vale só para este repertório.</p>`,
  );
}
function capoItem(r, i, d) {
  const x = rep(r).itens[i];
  x.capo = Math.min(11, Math.max(0, x.capo + d));
  T.repertorio(r);
  tomItem(r, i);
}
function arrastar(r) {
  const move = (a, b) => {
    if (b < 0 || b >= r.itens.length) return false;
    r.itens.splice(b, 0, r.itens.splice(a, 1)[0]);
    return true;
  };
  $$('.drag').forEach((h) => {
    h.onkeydown = (e) => {
      const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const a = +h.dataset.i;
      if (move(a, a + d)) {
        T.repertorio(r.id);
        $$('.drag')[a + d].focus();
      }
    };
    h.onpointerdown = (e) => {
      const linha = h.closest('.row'),
        a = +h.dataset.i,
        alt = linha.offsetHeight,
        y = e.clientY;
      h.setPointerCapture(e.pointerId);
      linha.classList.add('lift');
      let alvo = a;
      h.onpointermove = (v) => {
        const dy = v.clientY - y;
        linha.style.transform = `translateY(${dy}px)`;
        alvo = Math.min(r.itens.length - 1, Math.max(0, a + Math.round(dy / alt)));
        $$('#lista .row').forEach((o, i) => {
          if (o !== linha)
            o.style.transform =
              i > a && i <= alvo ? `translateY(${-alt}px)` : i < a && i >= alvo ? `translateY(${alt}px)` : '';
        });
      };
      h.onpointerup = h.onpointercancel = () => {
        move(a, alvo);
        T.repertorio(r.id);
      };
    };
  });
}

// ---------- Importação: conversão determinística do texto colado ----------
const EXEMPLO = `Caminho de Volta
Tom: G

[Intro] G  D/F#  Em7  C7M(9) (2x)

[Verso 1]
G              D/F#
Quando a noite chegar devagar
Em7                    C7M(9)
Eu vou lembrar do caminho de volta

[Refrão]
C              G/B
E eu canto alto outra vez
E
Am7                   G
Para o vento levar a canção`;
const AC = /^[A-G][#b]?(?:m|maj|dim|aug|sus|°|º|\+)?\d*M?(?:\([^)]*\))?(?:\/[A-G][#b]?)?$/;
function converter() {
  const ls = $('#txt').value.split('\n');
  const eh = (l) => {
    const t = l
      .trim()
      .split(/\s+/)
      .filter((x) => x && !/^(\||\(?\d+x\)?|:\||\|\|)$/.test(x));
    return t.length > 0 && t.every((x) => AC.test(x));
  };
  let tit = '',
    tom = '',
    secs = 0,
    linhas = 0,
    sec = 'verso',
    h = '';
  const duv = [];
  for (let i = 0; i < ls.length; i++) {
    let l = ls[i];
    if (!l.trim()) continue;
    const mt = /^Tom:\s*(\S+)/i.exec(l);
    if (mt) {
      tom = mt[1];
      continue;
    }
    if (!tit && !eh(l) && l[0] !== '[') {
      tit = l.trim();
      continue;
    }
    const ms = /^\[([^\]]+)\]\s*(.*)$/.exec(l);
    if (ms && !AC.test(ms[1])) {
      secs++;
      sec = /refr/i.test(ms[1])
        ? 'refrao'
        : /ponte/i.test(ms[1])
          ? 'ponte'
          : /intro|solo/i.test(ms[1])
            ? 'solo'
            : 'verso';
      h += `<p style="margin-top:14px"><span class="fitatag ${sec}">${esc(ms[1])}</span></p>`;
      l = ms[2];
      if (!l) continue;
    }
    linhas++;
    if (eh(l)) {
      if (l.trim().length === 1) {
        duv.push([i + 1, l.trim()]);
        h += `<div style="background:var(--surface);padding:4px 8px"><b class="num" style="color:var(--chord)">${l.trim()}</b> <span class="small">acorde ou letra?</span></div>`;
        continue;
      }
      const prox = ls[i + 1];
      if (prox && prox.trim() && !eh(prox) && prox[0] !== '[')
        h += `<pre style="margin:4px 0;font:14px/1.35 ui-monospace,monospace;overflow-x:auto"><b style="color:var(--chord)">${esc(l)}</b>\n${esc(ls[++i])}</pre>`;
      else
        h += `<pre style="margin:4px 0;font:14px ui-monospace,monospace"><b style="color:var(--chord)">${esc(l.trim())}</b></pre>`;
    } else h += `<p style="font:14px ui-monospace,monospace">${esc(l)}</p>`;
  }
  $('#rev').innerHTML =
    `<dl style="margin-top:12px"><div><dt>Título</dt><dd>${esc(tit) || 'Falta preencher'}</dd></div><div><dt>Tom</dt><dd>${esc(tom) || 'Falta preencher'}</dd></div><div><dt>Seções</dt><dd>${secs}</dd></div></dl>${duv.length ? `<p class="aviso">Confira a linha ${duv.map((d) => d[0]).join(', ')}: “${duv[0][1]}” pode ser um acorde ou uma palavra.</p>` : linhas ? '<p class="aviso" style="border-color:var(--ok)">Nenhuma linha em dúvida.</p>' : '<p class="aviso">Cole uma cifra para ver a prévia.</p>'}<div style="padding:8px 0 20px">${h}</div>`;
}

// ---------- Som ----------
let ac = null,
  timer = 0;
function clique(t, forte) {
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.frequency.value = forte ? 1600 : 1000;
  g.gain.setValueAtTime(0.4, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + 0.06);
}
// Agenda com antecedência pelo relógio do áudio; a tela apenas acompanha.
function tocar(bpm, comp, cb) {
  parar();
  ac ||= new AudioContext();
  ac.resume();
  let prox = ac.currentTime + 0.1,
    b = 0;
  timer = setInterval(() => {
    while (prox < ac.currentTime + 0.15) {
      const k = b % comp;
      if (!E.mudos.includes(k)) clique(prox, k === 0);
      setTimeout(() => cb(k), Math.max(0, (prox - ac.currentTime) * 1000));
      prox += 60 / bpm;
      b++;
    }
  }, 25);
}
function parar() {
  clearInterval(timer);
  timer = 0;
}
function ligar(on) {
  E.soa = on;
  if (on)
    tocar(
      E.bpm,
      E.comp,
      (k) =>
        E.soa &&
        $$('.tempos button').forEach((x, i) => x.classList.toggle('on', i === k && !E.mudos.includes(i))),
    );
  else {
    parar();
    $$('.tempos button').forEach((x) => x.classList.remove('on'));
  }
  if ($('#lig')) $('#lig').textContent = on ? 'Parar' : 'Iniciar';
}
function mudo(i) {
  E.mudos = E.mudos.includes(i) ? E.mudos.filter((x) => x !== i) : [...E.mudos, i];
  T.metronomo();
}
let taps = [];
function tap() {
  const t = performance.now();
  if (taps.length && t - taps[taps.length - 1] > 2000) taps = [];
  taps.push(t);
  taps = taps.slice(-6);
  if (taps.length > 1) {
    E.bpm = Math.min(240, Math.max(30, Math.round((60000 * (taps.length - 1)) / (t - taps[0]))));
    $('#v-bpm').textContent = E.bpm;
    $('input[type=range]').value = E.bpm;
    if (E.soa) ligar(true);
  }
}

function afinar() {
  const c = E.cents,
    ok = Math.abs(c) <= 3,
    cor = ok ? 'var(--ok)' : c < 0 ? 'var(--low)' : 'var(--high)';
  const cordas = [
      ['E', 6],
      ['A', 5],
      ['D', 4],
      ['G', 3],
      ['B', 2],
      ['E', 1],
    ],
    [n, num] = cordas[E.corda],
    y = 95 - c * 1.5;
  $('#af').innerHTML =
    `<p class="n" style="margin-top:16px;color:${ok ? cor : 'var(--text)'}">${n}</p><svg class="corda" viewBox="0 0 400 190" preserveAspectRatio="none" role="img" aria-label="${c} cents"><rect x="0" y="86" width="400" height="18" fill="var(--tape-soft)"/><path d="M0 95 Q200 ${2 * y - 95} 400 95" fill="none" stroke="${cor}" stroke-width="${7 - E.corda * 0.8}" vector-effect="non-scaling-stroke"/></svg><p class="st" role="status" style="color:${cor}">${ok ? 'Afinada' : c < 0 ? 'Baixa. Aperte a corda' : 'Alta. Solte a corda'}</p><p class="muted num" style="font-size:20px">${c > 0 ? '+' : ''}${c} cents</p><div class="cordas">${cordas.map(([a, k], i) => `<button aria-pressed="${i === E.corda}" aria-label="Corda ${k}, ${a}" onclick="E.corda=${i};afinar()">${a}<small>${k}ª</small></button>`).join('')}</div>`;
  void num;
}

// ---------- Rotas ----------
const fav = (id) => {
  const m = mus(id);
  m.fav = !m.fav;
  const y = $('#m').scrollTop;
  rota();
  $('#m').scrollTop = y;
};
const ir = (h) => {
  if (folha.open) folha.close();
  location.hash = '#/' + h;
};
const tema = (t) => {
  document.documentElement.dataset.theme = t;
};
function rota() {
  const [n, ...a] = (location.hash.slice(2) || 'inicio').split('/');
  cancelAnimationFrame(raf);
  E.rolando = false;
  E.soa = false;
  parar();
  if (n !== 'palco') E.trava = false;
  if (folha.open) folha.close();
  if (!['cifra', 'palco'].includes(n)) ctx = null;
  (T[n] || T.inicio)(...a);
}
addEventListener('hashchange', rota);
addEventListener('resize', ajusta);
const par = new URLSearchParams(location.search);
if (par.get('tema') === 'claro') tema('claro');
document.fonts.ready.then(ajusta);
rota();
