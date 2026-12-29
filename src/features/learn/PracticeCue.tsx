import { useEffect, useState, type PropsWithChildren } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

/** A single short pulse, never part of the beat clock. */
export function PracticeCue({ children, signal }: { signal: string | number } & PropsWithChildren) {
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let active = true;
    const stop = () => {
      active = false;
      scale.stopAnimation();
      scale.setValue(1);
    };
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (reduced) => {
      if (reduced) stop();
    });
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (reduced || !active) return;
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.035, duration: 100, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 1, duration: 150, useNativeDriver: true }),
        ]).start();
      })
      .catch(() => undefined);
    return () => {
      stop();
      sub.remove();
    };
  }, [scale, signal]);
  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}
