import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { apiOrigin, BASE, contentSecurityPolicy, precacheList } from './pwa';

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

interface VercelConfig {
  rewrites: { source: string; destination: string }[];
  headers: { source: string; headers: { key: string; value: string }[] }[];
}

describe('PWA build settings', () => {
  it('accepts https and local addresses only', () => {
    expect(apiOrigin('https://hr-api.example.com/')).toBe('https://hr-api.example.com');
    expect(apiOrigin('http://127.0.0.1:8010')).toBe('http://127.0.0.1:8010');
    expect(apiOrigin('')).toBe('');
    expect(() => apiOrigin('http://hr-api.example.com')).toThrow(/https/);
    expect(() => apiOrigin('not a url')).toThrow(/valid address/);
  });

  it('lets the page talk only to itself and the HR server', () => {
    const csp = contentSecurityPolicy('https://hr-api.example.com');
    expect(csp).toContain("connect-src 'self' https://hr-api.example.com");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');
  });

  it('keeps every offline file under /m/ (never the ERP pages)', () => {
    const list = precacheList(['assets/index-abc.js', 'assets/index-abc.css', 'assets/x.js.map']);
    expect(list.every((f) => f.startsWith(BASE))).toBe(true);
    expect(list).toContain('/m/index.html');
    expect(list).toContain('/m/assets/index-abc.js');
    expect(list).not.toContain('/m/assets/x.js.map');
  });
});

describe('ERP vercel.json (hosting of /m/)', () => {
  const vercel = JSON.parse(read('../../vercel.json')) as VercelConfig;
  const env = read('../.env.production');
  const apiUrl = /^VITE_API_URL=(.*)$/m.exec(env)?.[1]?.trim() ?? '';

  it('sends /m/ pages to the HR app before the ERP catch-all', () => {
    const sources = vercel.rewrites.map((r) => r.source);
    const app = sources.indexOf('/m/(.*)');
    expect(app).toBeGreaterThanOrEqual(0);
    expect(vercel.rewrites[app].destination).toBe('/m/index.html');
    expect(app).toBeLessThan(sources.indexOf('/(.*)'));
  });

  it('uses the same security policy as the app build (same HR server)', () => {
    const block = vercel.headers.find((h) => h.source === '/m/(.*)');
    const header = (k: string) => block?.headers.find((x) => x.key === k)?.value;
    expect(header('Content-Security-Policy')).toBe(contentSecurityPolicy(apiOrigin(apiUrl)));
    expect(header('X-Frame-Options')).toBe('DENY');
    expect(header('Permissions-Policy')).toContain('geolocation=(self)');
  });

  it('never caches the service worker or index.html', () => {
    const cache = (src: string) => vercel.headers.find((h) => h.source === src)?.headers.find((x) => x.key === 'Cache-Control')?.value;
    expect(cache('/m/sw.js')).toBe('no-cache');
    expect(cache('/m/index.html')).toBe('no-cache');
    expect(cache('/m/assets/(.*)')).toMatch(/immutable/);
  });
});
