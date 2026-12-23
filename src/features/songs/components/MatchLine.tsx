import { AppText } from '../../../components';
import type { SongMatch } from '../../../types';

/** Verse in which a search found the song, with what was searched for in bold. */
export function MatchLine({ match: { line, start, end } }: { match: SongMatch }) {
  // The found part has to be seen even when the line does not fit.
  const from = start > 18 ? line.lastIndexOf(' ', start - 12) + 1 : 0;
  return (
    <AppText variant="caption" color="textMuted" numberOfLines={1}>
      {from > 0 ? '… ' : ''}
      {line.slice(from, start)}
      <AppText variant="label">{line.slice(start, end)}</AppText>
      {line.slice(end)}
    </AppText>
  );
}
