// Loads data for a screen. Answers are kept in memory only (never on disk) so switching tabs is instant;
// the screen shows the remembered answer at once and refreshes it in the background. Cleared on sign-out.
import { useCallback, useEffect, useRef, useState } from 'react';

const memory = new Map<string, unknown>();
export function clearMemory() {
  memory.clear();
}
export function forget(prefix: string) {
  for (const k of [...memory.keys()]) if (k.startsWith(prefix)) memory.delete(k);
}

export interface Loaded<T> {
  data: T | undefined;
  error: string | null;
  loading: boolean;      // first load, nothing to show yet
  refreshing: boolean;   // reloading while showing the remembered answer
  reload: () => Promise<void>;
}

export function useApi<T>(key: string | null, fetcher: () => Promise<T>): Loaded<T> {
  const [data, setData] = useState<T | undefined>(() => (key ? (memory.get(key) as T | undefined) : undefined));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shownKey, setShownKey] = useState(key);
  const fetcherRef = useRef(fetcher);
  const keyRef = useRef(key);
  const runId = useRef(0);

  // A different key (e.g. the next month): show what is remembered for it straight away (React's
  // "adjust state while rendering" pattern — no extra render pass through an effect).
  if (shownKey !== key) {
    setShownKey(key);
    setData(key ? (memory.get(key) as T | undefined) : undefined);
    setError(null);
  }

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const run = useCallback(async () => {
    const k = keyRef.current;
    if (!k) return;
    const id = ++runId.current;
    setBusy(true);
    try {
      const value = await fetcherRef.current();
      if (id !== runId.current) return;       // a newer request (e.g. the next month) already started
      memory.set(k, value);
      setData(value);
      setError(null);
    } catch (e) {
      if (id !== runId.current) return;
      setError((e as Error)?.message || 'Could not load.');
    } finally {
      if (id === runId.current) setBusy(false);
    }
  }, []);

  useEffect(() => {
    keyRef.current = key;
    if (key) void run();
  }, [key, run]);

  return { data, error, loading: busy && data === undefined, refreshing: busy && data !== undefined, reload: run };
}
