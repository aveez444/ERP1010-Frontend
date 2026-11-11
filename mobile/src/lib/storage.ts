// Where the sign-in is kept on this device.
//  • Personal phone ("device" mode): localStorage, so the worker stays signed in.
//  • Shared phone ("shared" mode): sessionStorage, wiped when the browser tab closes (plus an idle sign-out).
// HR data itself is never written here — only the tokens, the company id and the small profile used to draw the header.
const PREFIX = 'apohr.';
export type SessionMode = 'device' | 'shared';

const SESSION_KEYS = ['access', 'refresh', 'tenant', 'me', 'mode'] as const;
export type SessionKey = (typeof SESSION_KEYS)[number];

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback; // private mode / blocked storage: behave as "not saved"
  }
}

const local = () => safe(() => window.localStorage, null);
const tab = () => safe(() => window.sessionStorage, null);

export function readSession(key: SessionKey): string | null {
  return safe(() => tab()?.getItem(PREFIX + key) ?? local()?.getItem(PREFIX + key) ?? null, null);
}

export function sessionMode(): SessionMode {
  return safe(() => (tab()?.getItem(PREFIX + 'mode') === 'shared' ? 'shared' : 'device'), 'device');
}

export function writeSession(values: Partial<Record<SessionKey, string>>, mode: SessionMode = sessionMode()) {
  const store = mode === 'shared' ? tab() : local();
  safe(() => {
    if (mode === 'shared') tab()?.setItem(PREFIX + 'mode', 'shared');
    for (const [k, v] of Object.entries(values)) {
      if (k === 'mode') continue;
      if (v === undefined) continue;
      store?.setItem(PREFIX + k, v);
    }
  }, undefined);
}

export function clearSession() {
  safe(() => {
    for (const k of SESSION_KEYS) {
      tab()?.removeItem(PREFIX + k);
      local()?.removeItem(PREFIX + k);
    }
  }, undefined);
}

/** Small conveniences that survive sign-out (company code, last username on a personal phone). */
export function readPref(key: 'company' | 'username'): string {
  return safe(() => local()?.getItem(PREFIX + 'pref.' + key) || '', '');
}

export function writePref(key: 'company' | 'username', value: string) {
  safe(() => (value ? local()?.setItem(PREFIX + 'pref.' + key, value) : local()?.removeItem(PREFIX + 'pref.' + key)), undefined);
}
