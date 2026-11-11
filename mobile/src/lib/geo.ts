// Phone location for punching. Uses the browser's GPS (needs https — Azure gives that automatically).
// The server is the judge: it measures the distance to the office again and accepts or refuses the punch.
// The check here only warns the worker BEFORE they tap, with the same formula as apps/hr/attendance.py.

export interface Position {
  lat: number;
  lng: number;
  accuracy: number | null;
}

export class LocationError extends Error {
  readonly code: 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'insecure';
  constructor(code: LocationError['code'], message: string) {
    super(message);
    this.name = 'LocationError';
    this.code = code;
  }
}

export function getPosition(timeoutMs = 15_000): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      reject(new LocationError('insecure', 'Location only works on a secure (https) address.'));
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new LocationError('unsupported', 'This browser cannot share your location. Try Chrome or Safari.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Number.isFinite(p.coords.accuracy) ? Math.round(p.coords.accuracy) : null }),
      (err) => {
        if (err.code === 1) reject(new LocationError('denied', 'Location is blocked. Allow location for this site in your browser settings, then try again.'));
        else if (err.code === 3) reject(new LocationError('timeout', 'Could not get your location in time. Step outside or near a window and try again.'));
        else reject(new LocationError('unavailable', 'Your location is not available. Turn on GPS / Location on your phone and try again.'));
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 },
    );
  });
}

/** Has the worker already allowed location? ('granted' | 'denied' | 'prompt' | 'unknown') */
export async function locationPermission(): Promise<'granted' | 'denied' | 'prompt' | 'unknown'> {
  try {
    if (!navigator.permissions?.query) return 'unknown';
    const s = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
    return s.state as 'granted' | 'denied' | 'prompt';
  } catch {
    return 'unknown';
  }
}

/** Metres between two points (haversine), as on the server. */
export function distanceM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Server rule: inside when distance ≤ radius + min(accuracy, 100 m). */
export function insideOffice(pos: Position, office: { lat: number | null; lng: number | null; radius: number } | null | undefined) {
  if (!office || office.lat == null || office.lng == null) return null;
  const distance = distanceM(pos.lat, pos.lng, office.lat, office.lng);
  return { distance, inside: distance <= office.radius + Math.min(pos.accuracy ?? 0, 100) };
}

export function fmtDistance(m: number | null | undefined): string {
  if (m == null || !Number.isFinite(m)) return '?';
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.floor(m)} m`;   // same as the server's fmt_distance
}
