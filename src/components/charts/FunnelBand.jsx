// components/charts/FunnelBand.jsx
// The reference funnel: each stage in a column (label + big number, divider lines between), and under them one
// band that narrows stage by stage, shaded amber → white → blue, with the conversion % at every step.
import { useId } from 'react'
import { BORDER, FONT, INK, MUTED, count } from './theme'

// showRates={false} hides the step %s for flows that are not a strict funnel (a stage can outnumber the one before).
export function FunnelBand({ stages, height = 104, valueFormat = count, onStageClick, showRates = true, colors = ['#FFB300', '#FFF4D6', '#FFFFFF', '#CFE0FF', '#2F7BFF'] }) {
  const uid = useId().replace(/:/g, '')
  const n = stages.length
  const top = Number(stages[0]?.value) || 0
  // Band thickness at each stage centre: square-root scale so small stages stay visible, never below 14%.
  const thick = stages.map(s => (top ? Math.max(0.14, Math.sqrt(Math.max(Number(s.value) || 0, 0) / top)) : 0.14))
  const W = 1000
  const H = 100
  const xs = stages.map((_, i) => ((i + 0.5) * W) / n)
  const pts = [[0, thick[0]], ...xs.map((x, i) => [x, thick[i]]), [W, thick[n - 1]]]
  const topEdge = pts.map(([x, t]) => [x, (H - t * H) / 2])
  const botEdge = [...pts].reverse().map(([x, t]) => [x, (H + t * H) / 2])
  const smooth = edge => edge.map(([x, y], i) => {
    if (i === 0) return `M${x},${y}`
    const [px, py] = edge[i - 1]
    const mx = (px + x) / 2
    return `C${mx},${py} ${mx},${y} ${x},${y}`
  }).join(' ')
  const path = `${smooth(topEdge)} L${botEdge[0][0]},${botEdge[0][1]} ${smooth(botEdge).slice(1)} Z`
  const rate = i => {
    const prev = Number(stages[i - 1]?.value) || 0
    const cur = Number(stages[i]?.value) || 0
    if (stages[i].rate !== undefined && stages[i].rate !== null) return `${Math.round(Number(stages[i].rate))}%`
    return prev ? `${Math.round((cur / prev) * 100)}%` : '—'
  }
  return (
    <div style={{ fontFamily: FONT, position: 'relative' }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {stages.map((s, i) => (
          <button key={s.label} type="button" onClick={onStageClick ? () => onStageClick(s, i) : undefined}
            title={s.hint || `${s.label}: ${valueFormat(s.value)}`}
            style={{ textAlign: 'left', background: 'none', border: 'none', padding: '2px 14px 12px', cursor: onStageClick ? 'pointer' : 'default',
              borderLeft: i ? `1px solid ${BORDER}` : 'none', minWidth: 0, fontFamily: FONT }}>
            <div style={{ fontSize: 11.5, color: '#4B5563', letterSpacing: '0.02em' }}>{s.label}</div>
            <div style={{ fontSize: 'clamp(14px, 1.45vw, 22px)', color: INK, marginTop: 8, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere', lineHeight: 1.2 }}>
              {valueFormat(s.value)}
            </div>
            {s.sub && <div style={{ fontSize: 11.5, color: MUTED, marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.sub}</div>}
          </button>
        ))}
      </div>
      <div style={{ position: 'relative', height }}>
        {/* divider lines continue through the band */}
        {stages.slice(1).map((_, i) => (
          <div key={i} style={{ position: 'absolute', top: 0, bottom: 0, left: `${((i + 1) * 100) / n}%`, borderLeft: `1px solid ${BORDER}` }} />
        ))}
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={height} style={{ display: 'block' }} role="img"
          aria-label={stages.map(s => `${s.label} ${valueFormat(s.value)}`).join(', ')}>
          <defs>
            <linearGradient id={`${uid}-f`} x1="0" y1="0" x2="1" y2="0">
              {colors.map((c, i) => <stop key={i} offset={`${(i * 100) / (colors.length - 1)}%`} stopColor={c} />)}
            </linearGradient>
          </defs>
          <path d={path} fill={`url(#${uid}-f)`} />
        </svg>
        {showRates && stages.slice(1).map((s, i) => (
          <span key={s.label} style={{ position: 'absolute', top: 2, left: `calc(${((i + 1) * 100) / n}% - 44px)`, width: 38, textAlign: 'right',
            fontSize: 12.5, color: INK, fontVariantNumeric: 'tabular-nums' }}>{rate(i + 1)}</span>
        ))}
      </div>
    </div>
  )
}
