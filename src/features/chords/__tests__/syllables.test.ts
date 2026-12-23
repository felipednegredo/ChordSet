import { syllableStarts } from '../syllables';

const split = (word: string) => {
  const starts = syllableStarts(word);
  return starts.map((start, i) => word.slice(start, starts[i + 1])).join('-');
};

describe('syllableStarts', () => {
  it.each([
    'Quem',
    'Je-sus',
    'ma-ra-vi-lho-so',
    'glo-ri-o-so',
    'pre-sen-ça',
    'a-le-gri-a',
    'i-gual',
    'co-ra-ção',
    'mãe',
    'a-qui',
    'guer-ra',
    'a-gu-do',
    'prai-a',
    'ra-i-nha',
    'ca-ir',
    'a-in-da',
    'rei-no',
    'Deus',
    'sa-ú-de',
    'pás-sa-ro',
    'Ye-shu-a',
    'hmm',
  ])('%s', (word) => expect(split(word.replace(/-/g, ''))).toBe(word));
});
