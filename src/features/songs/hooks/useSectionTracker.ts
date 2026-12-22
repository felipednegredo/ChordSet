import { type RefObject, useCallback, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView, View } from 'react-native';

/** A part counts as current once its name is this close to the top of the screen. */
const READING_LINE = 72;
/** Space left above the name of the part one jumps to. */
const TOP_MARGIN = 8;

/** Knows which part of the song is on screen and jumps to any other. */
export function useSectionTracker(scrollRef: RefObject<ScrollView | null>) {
  /** Parent of every section; positions are relative to it. */
  const contentRef = useRef<View>(null);
  const views = useRef(new Map<number, View>());
  const offsets = useRef(new Map<number, number>());
  /** The last parts may never reach the top: the chosen one stays marked until the person scrolls. */
  const chosen = useRef(false);
  const [current, setCurrent] = useState<number | null>(null);

  const sectionRef = useCallback((section: number, view: View | null) => {
    if (view) views.current.set(section, view);
    else {
      views.current.delete(section);
      offsets.current.delete(section);
    }
  }, []);

  const measure = useCallback(() => {
    const content = contentRef.current;
    if (!content) return;
    views.current.forEach((view, section) =>
      view.measureLayout(content, (_x, y) => {
        offsets.current.set(section, y);
      }),
    );
  }, []);

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (chosen.current) return;
    const y = event.nativeEvent.contentOffset.y + READING_LINE;
    let section: number | null = null;
    let top = -Infinity;
    offsets.current.forEach((offset, index) => {
      if (offset <= y && offset > top) {
        top = offset;
        section = index;
      }
    });
    setCurrent(section);
  }, []);

  const followScroll = useCallback(() => {
    chosen.current = false;
  }, []);

  const goTo = useCallback(
    (section: number) => {
      const offset = offsets.current.get(section);
      if (offset === undefined) return;
      chosen.current = true;
      setCurrent(section);
      scrollRef.current?.scrollTo({ y: Math.max(0, offset - TOP_MARGIN), animated: true });
    },
    [scrollRef],
  );

  return { contentRef, sectionRef, measure, onScroll, followScroll, goTo, current };
}
