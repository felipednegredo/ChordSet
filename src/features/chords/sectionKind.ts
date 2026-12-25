import type { SectionKind } from './types';

const LABEL_KINDS: [RegExp, SectionKind][] = [
  [/^(?:refr[aã]o|coro|chorus)\b/, 'chorus'],
  [/^(?:ponte|bridge)\b/, 'bridge'],
  [/^(?:solo|interl[uú]dio|instrumental|riff)\b/, 'solo'],
  [/^(?:intro|introdu[cç][aã]o)(?![a-z])/, 'intro'],
  [/^(?:verso|verse|estrofe|(?:primeira|segunda|terceira|quarta) (?:parte|estrofe)|parte)\b/, 'verse'],
];

/** Section meant by a label written in the text: "Refrão 2x" → chorus. */
export function labelKind(label: string): SectionKind {
  const text = label.trim().toLowerCase();
  // "\b" does not see "ã" as a letter, hence the padding after the word.
  return LABEL_KINDS.find(([pattern]) => pattern.test(`${text} `))?.[1] ?? 'default';
}
