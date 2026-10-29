// pages/shared/hr/MapView.jsx — places without a map library (no extra download, nothing new to install):
// "Use my current location" for an office geofence, and punch locations as links that open Google Maps.
import { useState } from 'react'
import { fmtTime, getPosition } from './hrCore'

const mapsUrl = (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${Number(lat)},${Number(lng)}`

/** Office geofence: fills latitude / longitude from this device's GPS; shows the point on Google Maps. */
export function OfficeLocation({ lat, lng, radius, onPick }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const useHere = async () => {
    setBusy(true)
    setError('')
    try {
      const p = await getPosition({ timeout: 15000 })
      onPick({ lat: p.lat.toFixed(6), lng: p.lng.toFixed(6) })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const set = lat !== '' && lat != null && lng !== '' && lng != null
  return (
    <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 14, background: '#f8fafc' }}>
      <p style={{ fontSize: 12.5, color: '#64748b', margin: '0 0 10px' }}>
        Office staff can punch in only within {Number(radius) || 200} m of this point. Stand in the office and use your current
        location, or paste the latitude and longitude from Google Maps (right-click the office → the numbers at the top).
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="hr-btn hr-btn-outline hr-btn-sm" onClick={useHere} disabled={busy}>
          {busy ? 'Reading GPS…' : 'Use my current location'}
        </button>
        {set && <a className="hr-link" href={mapsUrl(lat, lng)} target="_blank" rel="noopener noreferrer">Check it on Google Maps ↗</a>}
      </div>
      {error && <p style={{ color: '#b42318', fontSize: 12.5, margin: '8px 0 0' }}>{error}</p>}
    </div>
  )
}

/** One day's punches with where each happened. */
export function PunchPlaces({ punches }) {
  if (!punches.length) return <p style={{ fontSize: 13, color: '#64748b' }}>No punches on this day.</p>
  return (
    <table className="hr-table">
      <thead><tr><th>Punch</th><th>Time</th><th>Where</th><th>Map</th></tr></thead>
      <tbody>
        {punches.map((p, i) => (
          <tr key={i} className="hr-row">
            <td style={{ fontWeight: 700, color: p.kind === 'IN' ? '#2E9E4A' : '#C2185B' }}>{p.kind}</td>
            <td>{fmtTime(p.at)}</td>
            <td>{p.location || p.source?.toLowerCase() || '—'}{p.distance != null ? ` · ${p.distance} m` : ''}{p.ok === false ? ' ⚠ outside the office area' : ''}</td>
            <td>{p.lat != null ? <a className="hr-link" href={mapsUrl(p.lat, p.lng)} target="_blank" rel="noopener noreferrer">Open ↗</a> : '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
