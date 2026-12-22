import { requireOptionalNativeModule } from 'expo';
import type { EventSubscription } from 'expo-modules-core';

/** Text sent by another app through the Android share menu (see modules/shared-text). */
export interface SharedText {
  text: string;
  subject?: string;
}

interface SharedTextModule {
  take(): SharedText | null;
  addListener(event: 'onSharedText', listener: () => void): EventSubscription;
}

const native = requireOptionalNativeModule<SharedTextModule>('SharedText');

let current: (SharedText & { id: string }) | null = null;
let nextId = 1;

/** Moves the shared text to memory and returns its id; a whole cifra does not fit in a route. */
export function takeSharedText(): { id: string; text: string } | null {
  const shared = native?.take();
  if (!shared) return null;
  current = { text: shared.text, subject: shared.subject ?? undefined, id: String(nextId++) };
  return current;
}

export function getSharedText(id: string | undefined): SharedText | null {
  return id !== undefined && current?.id === id ? current : null;
}

export function onSharedText(listener: () => void): () => void {
  const subscription = native?.addListener('onSharedText', listener);
  return () => subscription?.remove();
}
