import { isChordLine } from '../chords/parser';

export interface PhotoWord {
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const centerY = (word: PhotoWord) => (word.top + word.bottom) / 2;
const lineText = (row: PhotoWord[]) => row.map((word) => word.text).join(' ');

// Convert the horizontal position on the page to a column in the editable lyric.
function lyricColumn(left: number, lyrics: PhotoWord[]) {
  let column = 0;
  for (const word of lyrics) {
    if (left <= word.left) return column;
    if (left < word.right) {
      return column + Math.round(((left - word.left) * word.text.length) / (word.right - word.left));
    }
    column += word.text.length + 1;
  }
  return Math.max(0, column - 1);
}

export function photoToSheet(words: PhotoWord[]): string {
  const rows: PhotoWord[][] = [];
  for (const word of words.filter((item) => item.text.trim()).sort((a, b) => centerY(a) - centerY(b))) {
    const row = rows[rows.length - 1];
    const anchor = row?.[0];
    if (anchor && centerY(word) - centerY(anchor) <= (anchor.bottom - anchor.top) * 0.55) {
      row.push(word);
    } else {
      rows.push([word]);
    }
  }
  rows.forEach((row) => row.sort((a, b) => a.left - b.left));
  return rows
    .map((row, index) => {
      const text = lineText(row);
      const lyrics = rows[index + 1];
      if (!isChordLine(text) || !lyrics || isChordLine(lineText(lyrics))) return text;
      let aligned = '';
      for (const word of row) {
        const column = lyricColumn(word.left, lyrics);
        aligned = aligned.padEnd(Math.max(column, aligned.length ? aligned.length + 1 : 0)) + word.text;
      }
      return aligned;
    })
    .join('\n');
}
