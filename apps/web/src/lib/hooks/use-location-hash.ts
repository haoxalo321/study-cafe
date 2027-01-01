import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}
const read = () => window.location.hash.slice(1);
const onServer = () => null;

/** Phần sau `#` của URL, không kèm `#`. null = đang dựng trên server (server không nhận phần này). */
export const useLocationHash = (): string | null => useSyncExternalStore(subscribe, read, onServer);
