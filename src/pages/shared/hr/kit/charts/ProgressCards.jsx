// components/charts/ProgressCards.jsx
// Leader-board style list: one card per person / item with a thick bar and "value / out of" under it.
import { FONT, INK, MUTED, NAVY, TRACK } from './theme'

export function ProgressCards({ rows, color = NAVY, maxHeight, onRowClick, empty = 'Nothing to show yet' }) {
  if (!rows?.length) return <div style={{ color: MUTED, fontSize: 13, padding: '24px 0', textAlign: 'center', fontFamily: FONT }}>{empty}</div>
  return (
    <div style={{ display: 'grid', gap: 12, maxHeight, overflowY: maxHeight ? 'auto' : undefined, padding: 2, fontFamily: FONT }}>
      {rows.map((r, i) => {
        const pctFill = r.max ? Math.max(0, Math.min(100, (Number(r.value) / Number(r.max)) * 100)) : 0
        return (
          <div key={r.key ?? i} onClick={onRowClick ? () => onRowClick(r) : undefined} role={onRowClick ? 'button' : undefined}
            style={{ background: '#fff', borderRadius: 8, padding: '14px 18px 12px', boxShadow: '0 1px 4px rgba(15,23,42,0.10)',
              border: '1px solid #EEF0F3', cursor: onRowClick ? 'pointer' : 'default' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
              <span style={{ fontSize: 13.5, color: INK, fontWeight: 500 }}>{r.name}</span>
              {r.badge && <span style={{ fontSize: 11.5, color: MUTED }}>{r.badge}</span>}
            </div>
            <div style={{ height: 13, background: TRACK, borderRadius: 7, overflow: 'hidden', margin: '10px 0 8px' }}
              role="progressbar" aria-valuenow={Math.round(pctFill)} aria-valuemin={0} aria-valuemax={100} aria-label={r.name}>
              <div style={{ width: `${pctFill}%`, height: '100%', borderRadius: 7, background: r.color || `linear-gradient(90deg, ${color}, ${color}E6)` }} />
            </div>
            <div style={{ textAlign: 'right', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
              <span style={{ color: NAVY, fontWeight: 600 }}>{r.valueText ?? r.value}</span>
              {r.maxText && <span style={{ color: MUTED }}> / {r.maxText}</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
