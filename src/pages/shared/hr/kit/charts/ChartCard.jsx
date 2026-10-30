// components/charts/ChartCard.jsx
// The card every dashboard chart sits in: title (+ "open" arrow), filters under the title, legend on the right.
import { BORDER, FONT, INK, MUTED, SURFACE } from './theme'

const openIcon = (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><path d="M15 3h6v6" /><path d="M10 14L21 3" />
  </svg>
)

export function ChartCard({ title, subtitle, onOpen, openLabel = 'Open', filters, legend, actions, children, style, bodyStyle }) {
  return (
    <section style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 10, padding: '20px 22px', fontFamily: FONT,
      minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14, boxShadow: '0 1px 2px rgba(16,24,40,0.04)', ...style }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 19, fontWeight: 500, color: INK, letterSpacing: '0.01em' }}>{title}</h3>
            {onOpen && (
              <button type="button" onClick={onOpen} title={openLabel} aria-label={openLabel}
                style={{ border: 'none', background: 'none', padding: 2, cursor: 'pointer', color: INK, display: 'inline-flex' }}>
                {openIcon}
              </button>
            )}
          </div>
          {subtitle && <div style={{ fontSize: 12.5, color: MUTED, marginTop: 3 }}>{subtitle}</div>}
          {filters && <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 10, alignItems: 'center' }}>{filters}</div>}
        </div>
        {(legend || actions) && <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>{legend}{actions}</div>}
      </header>
      <div style={{ minWidth: 0, ...bodyStyle }}>{children}</div>
    </section>
  )
}

/** A "Jan 2025 - Dec 2025 ⌄" style selector (native select, styled flat as in the reference). */
export function ChartFilter({ value, onChange, options, label }) {
  return (
    <label style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', fontFamily: FONT }}>
      <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)}
        style={{ appearance: 'none', border: 'none', background: 'transparent', fontSize: 13.5, color: INK, letterSpacing: '0.02em',
          padding: '2px 22px 2px 0', cursor: 'pointer', fontFamily: FONT }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
        style={{ position: 'absolute', right: 2, pointerEvents: 'none' }} aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
    </label>
  )
}

/** Legend with rounded square swatches (labels stay in ink, the swatch carries the colour). */
export function Legend({ items }) {
  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center', fontFamily: FONT }}>
      {items.map(it => (
        <span key={it.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, color: '#374151' }}>
          <span style={{ width: 13, height: 13, borderRadius: 3, background: it.color, flexShrink: 0 }} />
          {it.label}
        </span>
      ))}
    </div>
  )
}

export function ChartEmpty({ text = 'No data for this period yet', height = 220 }) {
  return (
    <div style={{ height, display: 'grid', placeItems: 'center', color: MUTED, fontSize: 13, fontFamily: FONT,
      background: 'repeating-linear-gradient(135deg, #FAFBFC, #FAFBFC 10px, #F5F6F8 10px, #F5F6F8 20px)', borderRadius: 8 }}>
      {text}
    </div>
  )
}

export function ChartSkeleton({ height = 220 }) {
  return <div style={{ height, borderRadius: 8, background: 'linear-gradient(90deg, #F3F4F6, #ECEEF1, #F3F4F6)', backgroundSize: '200% 100%' }} />
}
