// Talks to the real ApoCorp HR API — the same endpoints the HR website and the phone app use:
//   POST /api/accounts/login/            {company_code, username, password} → {access, refresh, tenant_id, …}
//   POST /api/accounts/token/refresh/    (standalone HR only; the ERP has none and keeps tokens valid for 30 days)
//   POST /api/accounts/logout/           {refresh}
//   /api/hr/…                            every HR call, with "Authorization: Bearer" + "X-Tenant-ID"
import { API_URL } from '../config';
import { clearSession, readSession, writeSession, type SessionMode } from './storage';

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const TIMEOUT_MS = 20_000;
const UPLOAD_TIMEOUT_MS = 60_000;

/** Turns any error body from either backend into one short sentence a worker can read. */
export function messageFrom(data: unknown, status: number): string {
  if (status >= 500) return 'The HR server had a problem. Please try again in a minute.';
  if (status === 404) return 'Not found — this may have been removed.';
  if (data == null || data === '') return `Request failed (${status}).`;
  if (typeof data === 'string') {
    return /<html|<!doctype/i.test(data) ? `Request failed (${status}).` : data.slice(0, 200);
  }
  if (typeof data === 'object') {
    const d = data as Record<string, unknown>;
    for (const key of ['detail', 'error', 'message', 'non_field_errors']) {
      const v = d[key];
      if (typeof v === 'string' && v) return v;
      if (Array.isArray(v) && v.length) return String(v[0]);
    }
    const first = Object.entries(d)[0];
    if (first) {
      const [field, v] = first;
      const msg = Array.isArray(v) ? v[0] : typeof v === 'object' ? JSON.stringify(v) : v;
      return `${field.replace(/_/g, ' ')}: ${String(msg)}`;
    }
  }
  return `Request failed (${status}).`;
}

type Listener = () => void;
const signedOutListeners = new Set<Listener>();
/** Called when the server says the sign-in is no longer valid (expired, switched off, signed out elsewhere). */
export function onSignedOut(fn: Listener): () => void {
  signedOutListeners.add(fn);
  return () => signedOutListeners.delete(fn);
}

export const apiUrl = (path: string) => `${API_URL}${path}`;

async function send(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(apiUrl(path), { ...init, signal: ctrl.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
  } catch (e) {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    if ((e as Error)?.name === 'AbortError') throw new ApiError('The HR server is taking too long to answer. Check your internet and try again.', 0);
    throw new ApiError(offline ? 'You are offline. Connect to the internet and try again.' : 'Cannot reach the HR server. Check your internet connection.', 0);
  } finally {
    clearTimeout(timer);
  }
}

async function readBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// One refresh at a time, shared by every request that hit a 401 together.
let refreshing: Promise<boolean> | null = null;
function refreshToken(): Promise<boolean> {
  if (!refreshing) {
    refreshing = (async () => {
      const refresh = readSession('refresh');
      if (!refresh) return false;
      try {
        const res = await send('/api/accounts/token/refresh/', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ refresh }),
        }, TIMEOUT_MS);
        if (!res.ok) return false;          // ERP: 404 (no refresh endpoint) → sign in again
        const d = (await readBody(res)) as { access?: string; refresh?: string } | null;
        if (!d?.access) return false;
        writeSession({ access: d.access, ...(d.refresh ? { refresh: d.refresh } : {}) });
        return true;
      } catch {
        return false;
      }
    })().finally(() => { refreshing = null; });
  }
  return refreshing;
}

function endSession() {
  clearSession();
  signedOutListeners.forEach((fn) => fn());
}

export type Body = Record<string, unknown> | FormData | undefined;

export async function request<T = unknown>(method: string, path: string, body?: Body, retried = false): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = readSession('access');
  const tenant = readSession('tenant');
  if (token) headers.Authorization = `Bearer ${token}`;
  if (tenant) headers['X-Tenant-ID'] = tenant;
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  const res = await send(path, {
    method, headers, body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
  }, isForm ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS);

  const isAuthCall = path.startsWith('/api/accounts/');
  if (res.status === 401 && !isAuthCall && token) {
    if (!retried && (await refreshToken())) return request<T>(method, path, body, true);
    endSession();
    throw new ApiError('Your session has ended. Please sign in again.', 401);
  }
  const data = await readBody(res);
  if (!res.ok) throw new ApiError(messageFrom(data, res.status), res.status);
  return data as T;
}

type Params = Record<string, string | number | boolean | null | undefined>;
export function query(params?: Params): string {
  if (!params) return '';
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  const s = qs.toString();
  return s ? `?${s}` : '';
}

/** Everything under /api/hr/ */
export const hr = {
  get: <T = unknown>(path: string, params?: Params) => request<T>('GET', `/api/hr/${path}${query(params)}`),
  post: <T = unknown>(path: string, body?: Body) => request<T>('POST', `/api/hr/${path}`, body ?? {}),
};

export interface LoginAnswer {
  access: string;
  refresh: string;
  tenant_id: string;
  role?: string;
}

export async function login(company: string, username: string, password: string, mode: SessionMode): Promise<LoginAnswer> {
  clearSession();
  let d: LoginAnswer;
  try {
    d = await request<LoginAnswer>('POST', '/api/accounts/login/', { company_code: company.trim(), username: username.trim(), password });
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 405)) {
      throw new ApiError('This app is not connected to an HR server. Ask your IT team to check the server address.', e.status);
    }
    throw e;
  }
  if (!d?.access || !d?.tenant_id) throw new ApiError('The server answered in an unexpected way. Check the server address.', 0);
  writeSession({ access: d.access, refresh: d.refresh || '', tenant: String(d.tenant_id) }, mode);
  return d;
}

export async function logout(): Promise<void> {
  const refresh = readSession('refresh');
  try {
    if (refresh && readSession('access')) await request('POST', '/api/accounts/logout/', { refresh });
  } catch {
    /* already signed out on the server, or offline — the device copy is removed below either way */
  }
  clearSession();
}
