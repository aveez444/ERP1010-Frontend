// pages/shared/hr/MapView.jsx — a small React wrapper around Leaflet (free map tiles, no API key).
// <MapView markers lines circles fitKey height onMapClick />
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'   // only downloaded with the HR pages that show a map
import { useEffect, useRef } from 'react'

// Free OpenStreetMap tiles (fine for an office's own use). For heavy use set VITE_MAP_TILES to a paid provider's URL.
const TILES = import.meta.env.VITE_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTR = import.meta.env.VITE_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

function pinHtml({ label = '', color = '#122C41', ring, size = 34, pulse, square, icon }) {
  const r = square ? 8 : size
  return `<div style="position:relative;width:${size}px;height:${size}px;">
    ${pulse ? `<span style="position:absolute;inset:-6px;border-radius:50%;animation:hr-pulse 1.8s infinite;"></span>` : ''}
    <div style="width:${size}px;height:${size}px;border-radius:${r}px;background:${color};color:#fff;display:grid;place-items:center;
      font:700 ${Math.round(size * 0.36)}px Inter,sans-serif;border:3px solid ${ring || '#fff'};box-shadow:0 3px 10px rgba(0,0,0,.35);">${icon || label}</div>
  </div>`
}

export default function MapView({ markers = [], lines = [], circles = [], height = 420, fitKey, center = [19.0, 74.2], zoom = 7, onMapClick, style, rounded = true }) {
  const el = useRef(null)
  const map = useRef(null)
  const layer = useRef(null)
  const fitted = useRef(null)
  const lastFit = useRef(null)      // {bounds | center, at} — re-applied once the box gets its real size
  const clickRef = useRef(onMapClick)
  useEffect(() => { clickRef.current = onMapClick }, [onMapClick])

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: true }).setView(center, zoom)
    L.tileLayer(TILES, { attribution: ATTR, maxZoom: 19 }).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    m.on('click', e => clickRef.current?.(e.latlng))
    map.current = m
    const ro = new ResizeObserver(() => {
      m.invalidateSize()
      const f = lastFit.current
      if (f && Date.now() - f.at < 2500) {
        if (f.center) m.setView(f.center, 14)
        else m.fitBounds(f.bounds, { padding: [40, 40], maxZoom: 15 })
      }
    })
    ro.observe(el.current)
    return () => { ro.disconnect(); m.remove(); map.current = null }
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = map.current
    const g = layer.current
    if (!m || !g) return
    g.clearLayers()
    const pts = []
    circles.forEach(c => {
      if (c.lat == null) return
      L.circle([c.lat, c.lng], { radius: c.radius || 200, color: c.color || '#1565C0', weight: 1.5, fillOpacity: c.fill ?? 0.08, dashArray: c.dash }).addTo(g)
        .bindTooltip(c.label || '', { direction: 'top', opacity: c.label ? 0.9 : 0 })
    })
    lines.forEach(l => {
      if (!l.points?.length) return
      L.polyline(l.points, { color: l.color || '#1565C0', weight: l.weight || 4, opacity: l.opacity ?? 0.85, dashArray: l.dash, lineCap: 'round' }).addTo(g)
      if (l.fit !== false) l.points.forEach(p => pts.push(p))
    })
    markers.forEach(mk => {
      if (mk.lat == null || mk.lng == null) return
      const size = mk.size || 34
      const icon = L.divIcon({ className: '', html: mk.html || pinHtml(mk), iconSize: [size, size], iconAnchor: [size / 2, size / 2] })
      const marker = L.marker([mk.lat, mk.lng], { icon, zIndexOffset: mk.z || 0, title: mk.title || '' }).addTo(g)
      if (mk.popup) marker.bindPopup(mk.popup, { maxWidth: 280 })
      if (mk.tooltip) marker.bindTooltip(mk.tooltip, { direction: 'top', offset: [0, -size / 2] })
      if (mk.onClick) marker.on('click', () => mk.onClick(mk))
      if (mk.fit !== false) pts.push([mk.lat, mk.lng])
    })
    if (fitKey !== undefined && fitted.current !== fitKey && pts.length) {
      fitted.current = fitKey
      if (pts.length === 1) {
        m.setView(pts[0], 14)
        lastFit.current = { center: pts[0], at: Date.now() }
      } else {
        const b = L.latLngBounds(pts)
        m.fitBounds(b, { padding: [40, 40], maxZoom: 15 })
        lastFit.current = { bounds: b, at: Date.now() }
      }
    }
  }, [markers, lines, circles, fitKey])

  return <div ref={el} style={{ height, width: '100%', borderRadius: rounded ? 12 : 0, overflow: 'hidden', zIndex: 0, background: '#e8eef3', ...style }} />
}
