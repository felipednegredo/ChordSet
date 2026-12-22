import { type RefObject, useCallback, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollView } from 'react-native';

import { nextPageOffset, pageEdges } from '../playback';

/** Turns a sheet page by page, keeping the last lines of a page on the next one. */
export function usePager(scrollRef: RefObject<ScrollView | null>) {
  const metrics = useRef({ offset: 0, viewport: 0, content: 0 });
  const [edges, setEdges] = useState({ atStart: true, atEnd: false });

  const update = useCallback((patch: Partial<typeof metrics.current>) => {
    metrics.current = { ...metrics.current, ...patch };
    const next = pageEdges(metrics.current);
    setEdges((current) =>
      current.atStart === next.atStart && current.atEnd === next.atEnd ? current : next,
    );
  }, []);

  return {
    ...edges,
    turn: useCallback(
      (direction: 1 | -1) =>
        scrollRef.current?.scrollTo({ y: nextPageOffset(metrics.current, direction), animated: true }),
      [scrollRef],
    ),
    onScroll: useCallback(
      (event: NativeSyntheticEvent<NativeScrollEvent>) =>
        update({ offset: event.nativeEvent.contentOffset.y }),
      [update],
    ),
    onLayout: useCallback(
      (event: LayoutChangeEvent) => update({ viewport: event.nativeEvent.layout.height }),
      [update],
    ),
    onContentSizeChange: useCallback((_width: number, content: number) => update({ content }), [update]),
  };
}
