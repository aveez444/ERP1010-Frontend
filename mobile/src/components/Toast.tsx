// Short confirmation messages ("Leave request sent") that fade after a few seconds. Read out by screen readers.
import { useEffect, useState } from 'react';

type Toast = { id: number; text: string; tone: 'good' | 'bad' };
let next = 1;
let items: Toast[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

// eslint-disable-next-line react-refresh/only-export-components
export function toast(text: string, tone: 'good' | 'bad' = 'good') {
  const t = { id: next++, text, tone };
  items = [...items, t].slice(-3);
  emit();
  setTimeout(() => {
    items = items.filter((x) => x.id !== t.id);
    emit();
  }, 4000);
}

export function ToastHost() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const fn = () => setTick((n) => n + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return (
    <div className="toasts" aria-live="polite" aria-atomic="false">
      {items.map((t) => <div key={t.id} className={`toast toast-${t.tone}`}>{t.text}</div>)}
    </div>
  );
}
