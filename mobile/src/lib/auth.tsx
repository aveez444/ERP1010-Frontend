// Who is signed in. Login → /api/accounts/login/, then /api/hr/me/ for the name, role and employee record.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { SHARED_IDLE_MS } from '../config';
import * as api from './api';
import { clearSession, readSession, sessionMode, writeSession, type SessionMode } from './storage';
import type { Me } from './types';
import { clearMemory } from './useApi';

type Status = 'signedOut' | 'signedIn';

interface AuthValue {
  status: Status;
  me: Me | null;
  meError: string | null;
  shared: boolean;
  signIn: (company: string, username: string, password: string, mode: SessionMode) => Promise<void>;
  signOut: (reason?: string) => Promise<void>;
  reloadMe: () => Promise<void>;
  /** Message to show on the sign-in screen (e.g. "Your session has ended"). */
  notice: string | null;
}

const AuthContext = createContext<AuthValue | null>(null);

function savedMe(): Me | null {
  try {
    const raw = readSession('me');
    return raw ? (JSON.parse(raw) as Me) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(() => (readSession('access') ? 'signedIn' : 'signedOut'));
  const [me, setMe] = useState<Me | null>(() => (readSession('access') ? savedMe() : null));
  const [meError, setMeError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [shared, setShared] = useState(() => sessionMode() === 'shared');

  const reset = useCallback((message: string | null) => {
    clearSession();
    clearMemory();
    setMe(null);
    setMeError(null);
    setStatus('signedOut');
    setNotice(message);
  }, []);

  const reloadMe = useCallback(async () => {
    try {
      const m = await api.hr.get<Me>('me/');
      setMe(m);
      setMeError(null);
      writeSession({ me: JSON.stringify(m) });
    } catch (e) {
      if (e instanceof api.ApiError && e.status === 401) return;     // onSignedOut handles it
      setMeError((e as Error).message);
    }
  }, []);

  // The server ended the session (expired / switched off) → back to the sign-in screen.
  useEffect(() => api.onSignedOut(() => reset('Your session has ended. Please sign in again.')), [reset]);

  // Refresh the profile once on start (opens instantly from the saved copy).
  const started = useRef(false);
  useEffect(() => {
    if (started.current || status !== 'signedIn') return;
    started.current = true;
    void reloadMe();
  }, [status, reloadMe]);

  const signOut = useCallback(async (reason?: string) => {
    await api.logout();
    reset(reason ?? null);
  }, [reset]);

  // Shared phones: sign out after a few minutes without a tap.
  useEffect(() => {
    if (status !== 'signedIn' || !shared) return;
    let timer = window.setTimeout(() => void signOut('Signed out after 5 minutes without use (shared phone).'), SHARED_IDLE_MS);
    const bump = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void signOut('Signed out after 5 minutes without use (shared phone).'), SHARED_IDLE_MS);
    };
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, bump));
    };
  }, [status, shared, signOut]);

  const signIn = useCallback(async (company: string, username: string, password: string, mode: SessionMode) => {
    await api.login(company, username, password, mode);
    clearMemory();
    let m: Me;
    try {
      m = await api.hr.get<Me>('me/');
    } catch (e) {
      clearSession();
      const msg = (e as Error).message;
      throw new api.ApiError(e instanceof api.ApiError && e.status === 403
        ? `Signed in, but HR is not available for this login: ${msg}`
        : msg, e instanceof api.ApiError ? e.status : 0);
    }
    writeSession({ me: JSON.stringify(m) }, mode);
    started.current = true;
    setMe(m);
    setMeError(null);
    setShared(mode === 'shared');
    setNotice(null);
    setStatus('signedIn');
  }, []);

  const value = useMemo<AuthValue>(() => ({ status, me, meError, shared, signIn, signOut, reloadMe, notice }),
    [status, me, meError, shared, signIn, signOut, reloadMe, notice]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth must be used inside <AuthProvider>');
  return v;
}
