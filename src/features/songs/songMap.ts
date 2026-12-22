import { type ChordSheet, parseChordSheet, type SectionKind, splitLabelledSections } from '../chords';

/** One part of a song, as drawn on its tape. */
export interface SongPart {
  /** Position in `sheet.sections`. */
  section: number;
  kind: SectionKind;
  label: string;
  /** Lines with something written: the width of the part on the tape. */
  lines: number;
}

const KIND_LABEL: Record<SectionKind, string> = {
  default: 'Trecho',
  verse: 'Verso',
  chorus: 'Refrão',
  bridge: 'Ponte',
  intro: 'Intro',
  solo: 'Solo',
  tab: 'Tablatura',
};

/** Parts of a sheet that went through `splitLabelledSections`, in order. */
export function songParts(sheet: ChordSheet): SongPart[] {
  return sheet.sections.flatMap(({ kind, label, lines }, section) => {
    const written = lines.filter((line) => line.kind !== 'empty').length;
    if (written === 0) return [];
    return [{ section, kind, label: label ?? KIND_LABEL[kind], lines: written }];
  });
}

export function partsOfContent(content: string): SongPart[] {
  return songParts(splitLabelledSections(parseChordSheet(content)));
}
