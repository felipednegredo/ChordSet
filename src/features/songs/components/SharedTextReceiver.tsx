import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { onSharedText, takeSharedText } from '../sharedText';

/** Opens the right screen when another app shares a text with ChordSet. */
export function SharedTextReceiver() {
  const router = useRouter();

  useEffect(() => {
    const open = () => {
      const shared = takeSharedText();
      if (!shared) return;
      const params = { shared: shared.id };
      if (shared.text.trimStart().startsWith('CHORDSET:')) {
        router.navigate({ pathname: '/repertoires', params });
      } else {
        // Always a new form, so a cifra being typed is not replaced.
        router.push({ pathname: '/song/new', params });
      }
    };
    // The navigator is mounted right after this component.
    const first = setTimeout(open, 0);
    const stop = onSharedText(open);
    return () => {
      clearTimeout(first);
      stop();
    };
  }, [router]);

  return null;
}
