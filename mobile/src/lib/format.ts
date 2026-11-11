// Dates, times and numbers. Calendar dates ("2026-11-05") are handled as plain dates — never through time zones —
// so a day can never slip to the day before. Times of day come from the server as full ISO timestamps.

export const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" for a local Date. */
export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local Date at midnight for "YYYY-MM-DD". */
export function parseISODate(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(s: string, days: number): string {
  const d = parseISODate(s);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = MONTHS.map((m) => m.slice(0, 3));
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "5 Nov 2026", or "5 Nov" with noYear / "Thu, 5 Nov" with weekday. */
export function fmtDate(s: string | null | undefined, opts: { noYear?: boolean; weekday?: boolean } = {}): string {
  if (!s) return '—';
  const d = parseISODate(s);
  const base = `${d.getDate()} ${MON[d.getMonth()]}${opts.noYear ? '' : ` ${d.getFullYear()}`}`;
  return opts.weekday ? `${DAYS[d.getDay()].slice(0, 3)}, ${base}` : base;
}

export function weekday(s: string): string {
  return DAYS[parseISODate(s).getDay()];
}

/** "5 – 7 Nov 2026", "5 Nov 2026", "28 Nov – 2 Dec 2026". */
export function fmtRange(start: string, end: string): string {
  if (!end || start === end) return fmtDate(start);
  const a = parseISODate(start);
  const b = parseISODate(end);
  if (a.getFullYear() !== b.getFullYear()) return `${fmtDate(start)} – ${fmtDate(end)}`;
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} – ${fmtDate(end)}`;
  return `${fmtDate(start, { noYear: true })} – ${fmtDate(end)}`;
}

/** "09:05 AM" for an ISO timestamp (shown in this phone's time zone). */
export function fmtTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).replace(/am|pm/, (x) => x.toUpperCase());
}

/** 545 → "9h 05m"; 40 → "40m". */
export function hm(minutes: number | null | undefined): string {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  const h = Math.floor(m / 60);
  return h ? `${h}h ${pad(m % 60)}m` : `${m}m`;
}

/** "12.50" → "12.5", "3.00" → "3". Keeps up to 2 decimals. */
export function num(v: string | number | null | undefined): string {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  return String(Math.round(n * 100) / 100);
}

/** Indian rupee amount without decimals: 125000 → "₹1,25,000". */
export function inr(v: string | number | null | undefined): string {
  const n = Number(v);
  return `₹${(Number.isFinite(n) ? n : 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function days(v: string | number | null | undefined): string {
  const n = num(v);
  return `${n} ${n === '1' ? 'day' : 'days'}`;
}

export function greeting(d: Date): string {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function initials(name: string | null | undefined): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}
