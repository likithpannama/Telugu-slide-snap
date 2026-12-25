import type { AspectRatioId, SlideData } from '../constants/slideConfig';

export const SYNC_CHANNEL_NAME = 'telugu-slide-snap-sync';
export const SYNC_STORAGE_KEY = 'telugu-slide-snap-deck-state';

export interface SyncDeckPayload {
  slides: SlideData[];
  activeSlideIndex: number;
  ratioId: AspectRatioId;
  updatedAt: number;
}

export type SyncMessage =
  | { type: 'DECK_STATE'; payload: SyncDeckPayload }
  | { type: 'NAVIGATE_SLIDE'; payload: { activeSlideIndex: number } }
  | { type: 'PRESENTER_HELLO' }
  | { type: 'PRESENTER_BYE' }
  | { type: 'CLOSE_PRESENTER' };

export function saveDeckToStorage(payload: SyncDeckPayload): void {
  try {
    localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function loadDeckFromStorage(): SyncDeckPayload | null {
  try {
    const raw = localStorage.getItem(SYNC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SyncDeckPayload;
    if (!Array.isArray(parsed.slides) || parsed.slides.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createSyncChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) {
    return null;
  }
  try {
    return new BroadcastChannel(SYNC_CHANNEL_NAME);
  } catch {
    return null;
  }
}
