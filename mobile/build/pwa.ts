// Build-time plugin: writes the service worker next to the app.
//   dist/m/sw.js   offline app shell for /m/ only (never stores HR data - see build/sw.template.js)
// Hosting: the ERP's Vercel site serves this app under /m/. Its routing and security headers live in the ERP's
// vercel.json (build/vercel.test.ts checks they match contentSecurityPolicy() below).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

/** Where the app lives on the ERP site. The service worker, manifest and router all use this. */
export const BASE = '/m/';

/** Origin of the HR API ("https://hr-api.example.com"), or '' when the API is served from the same site. */
export function apiOrigin(apiUrl: string): string {
  const url = (apiUrl || '').trim();
  if (!url) return '';
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`VITE_API_URL is not a valid address: "${url}". Example: https://hr-api.example.com`);
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  if (parsed.protocol !== 'https:' && !local) {
    throw new Error(`VITE_API_URL must start with https:// (got "${url}"). Phones block GPS and logins on plain http.`);
  }
  return parsed.origin;
}

export function contentSecurityPolicy(origin: string): string {
  const api = origin ? ` ${origin}` : '';
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${api}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

/** Files the service worker keeps on the phone, all under BASE. */
export function precacheList(bundleFiles: string[], base = BASE): string[] {
  const files = bundleFiles.filter((f) => /\.(js|css|svg|png|woff2?)$/.test(f) && !f.endsWith('.map')).map((f) => base + f);
  const shell = ['', 'index.html', 'manifest.webmanifest', 'favicon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/wordmark.png']
    .map((f) => base + f);
  return [...new Set([...shell, ...files])];
}

export function pwaPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'apocorp-pwa',
    apply: 'build',
    configResolved() {
      if (!apiOrigin(env.VITE_API_URL || '')) {
        console.warn('\n  ⚠  VITE_API_URL is empty - the app will call /api on its own site. '
          + 'For the live site, VITE_API_URL in .env.production must be the ERP backend address.\n');
      }
    },
    generateBundle(_options, bundle) {
      const template = readFileSync(fileURLToPath(new URL('./sw.template.js', import.meta.url)), 'utf8');
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('__VERSION__', Date.now().toString(36))
          .replaceAll('__BASE__', BASE)
          .replace('__PRECACHE__', JSON.stringify(precacheList(Object.keys(bundle)))),
      });
    },
  };
}
