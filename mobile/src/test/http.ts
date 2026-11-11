// Test helper: a fake HR server for fetch(). Routes are matched on "METHOD /path" (query string ignored).
import { vi } from 'vitest';

export type Handler = (req: { url: URL; method: string; body: unknown; headers: Headers }) => { status?: number; body?: unknown } | undefined;

export interface FakeServer {
  calls: { method: string; path: string; search: URLSearchParams; body: unknown; headers: Headers }[];
  on: (route: string, handler: Handler | { status?: number; body?: unknown }) => void;
}

export function fakeServer(): FakeServer {
  const routes = new Map<string, Handler>();
  const calls: FakeServer['calls'] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), 'http://localhost');
    const method = (init.method || 'GET').toUpperCase();
    const headers = new Headers(init.headers);
    let body: unknown = init.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        /* keep text */
      }
    }
    calls.push({ method, path: url.pathname, search: url.searchParams, body, headers });
    const handler = routes.get(`${method} ${url.pathname}`);
    const res = handler ? handler({ url, method, body, headers }) : { status: 404, body: { detail: 'Not found.' } };
    const status = res?.status ?? 200;
    const text = res?.body === undefined ? '' : typeof res.body === 'string' ? res.body : JSON.stringify(res.body);
    return new Response(status === 204 ? null : text, { status, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return {
    calls,
    on(route, handler) {
      routes.set(route, typeof handler === 'function' ? handler : () => handler);
    },
  };
}

/** Pretend a worker is already signed in on this phone. */
export function signedIn(me: unknown) {
  localStorage.setItem('apohr.access', 'test-access');
  localStorage.setItem('apohr.refresh', 'test-refresh');
  localStorage.setItem('apohr.tenant', '7');
  localStorage.setItem('apohr.me', JSON.stringify(me));
}
