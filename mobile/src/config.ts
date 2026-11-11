// Settings baked in at build time (see .env.example). Nothing secret lives here — it is all visible in the browser.
const clean = (v: string | undefined) => (v || '').trim().replace(/\/+$/, '');

/** HR server address, e.g. https://hr-api.example.com — empty means "same site" (local development via the Vite proxy). */
export const API_URL = clean(import.meta.env.VITE_API_URL);

/** The client's company code. When set, workers only type their username and password. */
export const COMPANY_CODE = (import.meta.env.VITE_COMPANY_CODE || '').trim();

export const APP_NAME = (import.meta.env.VITE_APP_NAME || '').trim() || 'ApoCorp HR';

/** Shared-phone mode signs people out after this long without a tap. */
export const SHARED_IDLE_MS = 5 * 60 * 1000;
