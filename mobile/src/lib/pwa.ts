// Installable app (PWA): registers the service worker in production builds, tells the screen when a new version is
// ready, and keeps the browser's "Install app" prompt so the app can offer it with its own button.
import { useEffect, useState } from 'react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type Listener = () => void;
const listeners = new Set<Listener>();
let installEvent: InstallPromptEvent | null = null;
let waitingWorker: ServiceWorker | null = null;
const emit = () => listeners.forEach((fn) => fn());

export function registerServiceWorker() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e as InstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    emit();
  });
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', async () => {
    try {
      // Scoped to the HR app (/m/) so it never touches the ERP pages on the same site.
      const base = import.meta.env.BASE_URL;
      const reg = await navigator.serviceWorker.register(`${base}sw.js`, { scope: base });
      const track = (w: ServiceWorker | null) => {
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) {
            waitingWorker = w;
            emit();
          }
        });
      };
      if (reg.waiting && navigator.serviceWorker.controller) {
        waitingWorker = reg.waiting;
        emit();
      }
      reg.addEventListener('updatefound', () => track(reg.installing));
      // Phones keep PWAs open for days: look for a new version every hour.
      window.setInterval(() => void reg.update().catch(() => undefined), 60 * 60 * 1000);
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloaded) return;
        reloaded = true;
        window.location.reload();
      });
    } catch {
      /* the app still works without offline support */
    }
  });
}

export function applyUpdate() {
  waitingWorker?.postMessage('SKIP_WAITING');
}

export async function promptInstall(): Promise<boolean> {
  if (!installEvent) return false;
  const ev = installEvent;
  installEvent = null;
  emit();
  await ev.prompt();
  return (await ev.userChoice).outcome === 'accepted';
}

export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** { canInstall, updateReady } — re-renders when either changes. */
export function usePwa() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return { canInstall: !!installEvent, updateReady: !!waitingWorker };
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}
