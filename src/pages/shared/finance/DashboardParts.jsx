// pages/shared/finance/DashboardParts.jsx
// Visual building blocks of the Finance Command Centre (components only — helpers live in dashboardCore.js).
import { useState } from 'react'
import { BORDER, INK, MUTED, PRIMARY, fmtAmt } from './financeCore'
import { AGE_BUCKETS, AGE_RAMP, GRAD_COLOR, HEAT_RAMP, SERIES, SEVERITY, inrShort, num, shortDate } from './dashboardCore'

/** Shared gradient fills for every chart on the page (an SVG gradient can be used by any SVG in the document). */
export function ChartGradients() {
  const bar = (id, c) => <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c} stopOpacity={0.95} /><stop offset="100%" stopColor={c} stopOpacity={0.35} /></linearGradient>
  const area = (id, c) => <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c} stopOpacity={0.42} /><stop offset="55%" stopColor={c} stopOpacity={0.16} /><stop offset="100%" stopColor={c} stopOpacity={0.02} /></linearGradient>
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>{bar('fin-g-in', SERIES.blue)}{bar('fin-g-out', SERIES.orange)}{bar('fin-g-net', SERIES.aqua)}{area('fin-a-in', SERIES.blue)}{area('fin-a-net', SERIES.aqua)}</defs>
    </svg>
  )
}

export function DashStyles() {
  return (
    <>
    <ChartGradients />
    <style>{`
      .cc-panel { background: #fff; border: 1px solid ${BORDER}; border-radius: 16px; box-shadow: 0 1px 2px rgba(15,23,42,.04), 0 6px 18px rgba(15,23,42,.05); min-width: 0; display: flex; flex-direction: column; }
      .cc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 16px 20px 0; flex-wrap: wrap; }
      .cc-title { margin: 0; font-size: 14.5px; font-weight: 700; color: ${PRIMARY}; letter-spacing: -.1px; display: flex; align-items: center; gap: 8px; }
      .cc-sub { margin: 3px 0 0; font-size: 12px; color: ${MUTED}; }
      .cc-body { padding: 14px 20px 18px; flex: 1; min-width: 0; }
      .cc-grid { display: grid; gap: 16px; margin-bottom: 16px; }
      .cc-g-kpi { grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr)); }
      .cc-g-21 { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
      .cc-g-11 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .cc-g-111 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      @media (max-width: 1180px) { .cc-g-21, .cc-g-111 { grid-template-columns: minmax(0, 1fr); } }
      @media (max-width: 860px) { .cc-g-11 { grid-template-columns: minmax(0, 1fr); } }
      .cc-kpi { background: #fff; border: 1px solid ${BORDER}; border-radius: 14px; padding: 15px 16px 12px; text-align: left; cursor: pointer; transition: box-shadow .15s, transform .15s, border-color .15s; font-family: inherit; min-width: 0; position: relative; overflow: hidden; }
      .cc-kpi:hover { box-shadow: 0 10px 24px rgba(15,23,42,.09); transform: translateY(-1px); border-color: #cbd5e1; }
      .cc-kpi-label { font-size: 11px; font-weight: 700; color: ${MUTED}; text-transform: uppercase; letter-spacing: .06em; margin: 0; }
      .cc-kpi-value { font-size: 24px; font-weight: 800; color: ${INK}; letter-spacing: -.6px; margin: 6px 0 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .cc-delta { display: inline-flex; align-items: center; gap: 3px; font-size: 11.5px; font-weight: 700; padding: 2px 7px; border-radius: 20px; }
      .cc-vital { padding: 10px 14px; border-radius: 12px; background: #f8fafc; border: 1px solid #eef2f6; min-width: 0; }
      .cc-vital b { display: block; font-size: 17px; font-weight: 800; color: ${INK}; letter-spacing: -.3px; margin-top: 2px; white-space: nowrap; }
      .cc-vital span { font-size: 11px; font-weight: 600; color: ${MUTED}; text-transform: uppercase; letter-spacing: .05em; }
      .cc-vital small { display: block; font-size: 11px; color: ${MUTED}; margin-top: 1px; }
      .cc-list-row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 0; border: none; border-bottom: 1px solid #f1f5f9; background: none; cursor: pointer; text-align: left; font-family: inherit; }
      .cc-list-row:last-child { border-bottom: none; }
      .cc-list-row:hover .cc-row-name { color: #1e88e5; }
      .cc-row-name { font-size: 13px; font-weight: 600; color: ${INK}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .cc-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 20px; white-space: nowrap; }
      .cc-seg { display: inline-flex; background: #f1f5f9; border-radius: 9px; padding: 3px; gap: 2px; flex-wrap: wrap; }
      .cc-seg button { border: none; background: none; font: inherit; font-size: 12px; font-weight: 600; color: ${MUTED}; padding: 5px 10px; border-radius: 7px; cursor: pointer; white-space: nowrap; }
      .cc-seg button[aria-pressed="true"] { background: #fff; color: ${PRIMARY}; box-shadow: 0 1px 3px rgba(15,23,42,.12); }
      .cc-tip { background: #0f1f30; color: #e2e8f0; border-radius: 10px; padding: 10px 12px; font-size: 12px; box-shadow: 0 10px 30px rgba(0,0,0,.25); min-width: 170px; }
      .cc-tip-title { font-weight: 700; color: #fff; margin-bottom: 6px; }
      .cc-tip-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-top: 3px; }
      .cc-tip-row i { width: 9px; height: 9px; border-radius: 3px; display: inline-block; margin-right: 6px; }
      .cc-legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12px; color: #475569; font-weight: 500; }
      .cc-legend span { display: inline-flex; align-items: center; gap: 6px; }
      .cc-legend i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
      .cc-legend i.cc-line { height: 3px; border-radius: 2px; width: 14px; }
      .cc-heat-cell { width: 100%; aspect-ratio: 1; border-radius: 3px; }
      .cc-scroll { overflow-y: auto; }
      .cc-scroll::-webkit-scrollbar { width: 5px; }
      @keyframes cc-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
      .cc-live { width: 7px; height: 7px; border-radius: 50%; background: #22c55e; display: inline-block; animation: cc-pulse 2s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) { .cc-live { animation: none; } .cc-kpi { transition: none; } }
    `}</style>
    </>
  )
}

export function Panel({ id, title, subtitle, icon, actions, children, style, bodyStyle }) {
  return (
    <section id={id} className="cc-panel" style={{ scrollMarginTop: 16, ...style }}>
      {(title || actions) && (
        <header className="cc-head">
          <div style={{ minWidth: 0 }}>
            <h2 className="cc-title">{icon}{title}</h2>
            {subtitle && <p className="cc-sub">{subtitle}</p>}
          </div>
          {actions && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>{actions}</div>}
        </header>
      )}
      <div className="cc-body" style={bodyStyle}>{children}</div>
    </section>
  )
}

/** Tiny inline trend line — decoration for a KPI tile, so no axes or tooltip. */
export function Sparkline({ values, color = '#2a78d6', height = 34 }) {
  const pts = values.map(num)
  if (pts.length < 2) return <div style={{ height }} />
  const w = 120
  const min = Math.min(...pts)
  const max = Math.max(...pts)
  const span = max - min || 1
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * w, height - 3 - ((v - min) / span) * (height - 6)])
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const id = `spark-${color.slice(1)}`
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" style={{ width: '100%', height, display: 'block' }} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".22" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${height} L0,${height} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

/** Change badge. goodWhenUp decides whether a rise is green or red (a rise in payables is not good news). */
export function Delta({ value, goodWhenUp = true, suffix = '%', label }) {
  if (value === null || value === undefined || !Number.isFinite(value)) return <span className="cc-delta" style={{ background: '#f1f5f9', color: MUTED }}>— {label}</span>
  const up = value > 0
  const flat = Math.abs(value) < 0.05
  const good = flat ? null : up === goodWhenUp
  const color = good === null ? '#475569' : good ? '#006300' : '#a51f1f'
  const bg = good === null ? '#f1f5f9' : good ? '#ecf8ec' : '#fdf0f0'
  return (
    <span className="cc-delta" style={{ background: bg, color }}>
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        <path d={flat ? 'M5 12h14' : up ? 'M12 19V5M5 12l7-7 7 7' : 'M12 5v14M19 12l-7 7-7-7'} />
      </svg>
      {flat ? '0' : Math.abs(value) > 999 ? '999+' : Math.abs(value).toLocaleString('en-IN', { maximumFractionDigits: 1 })}{suffix}
      {label && <span style={{ fontWeight: 500, opacity: .85 }}>&nbsp;{label}</span>}
    </span>
  )
}

export function KpiTile({ label, value, delta, sub, spark, sparkColor, onClick, accent, title }) {
  return (
    <button type="button" className="cc-kpi" onClick={onClick} title={title}>
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: accent || 'transparent' }} />
      <p className="cc-kpi-label">{label}</p>
      <p className="cc-kpi-value">{value}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minHeight: 22 }}>
        {delta}
        {sub && <span style={{ fontSize: 11.5, color: MUTED }}>{sub}</span>}
      </div>
      {spark && <div style={{ marginTop: 8 }}><Sparkline values={spark} color={sparkColor} /></div>}
    </button>
  )
}

export function SeverityIcon({ severity, size = 16 }) {
  const s = SEVERITY[severity] || SEVERITY.info
  const path = {
    critical: 'M12 8v5M12 16.5h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
    serious: 'M12 8v5M12 16.5h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
    warning: 'M12 8v5M12 16.5h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
    info: 'M12 16v-5M12 7.5h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
    good: 'M20 6 9 17l-5-5',
  }[severity] || ''
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={s.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-label={s.label} role="img" style={{ flexShrink: 0 }}>
      <path d={path} />
    </svg>
  )
}

export function SeverityPill({ severity, children }) {
  const s = SEVERITY[severity] || SEVERITY.info
  return <span className="cc-pill" style={{ background: s.bg, color: s.ink }}><SeverityIcon severity={severity} size={12} />{children ?? s.label}</span>
}

/** Books-health score ring (0–100). */
export function HealthRing({ score, grade, size = 132 }) {
  const r = 52
  const c = 2 * Math.PI * r
  const tone = score >= 90 ? SEVERITY.good : score >= 75 ? { color: '#2a78d6', ink: '#1c5cab' } : score >= 55 ? SEVERITY.warning : SEVERITY.critical
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }} role="img" aria-label={`Books health ${score} out of 100, ${grade}`}>
      <svg viewBox="0 0 120 120" width={size} height={size}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#eef2f6" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={tone.color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${(c * score) / 100} ${c}`} transform="rotate(-90 60 60)" style={{ transition: 'stroke-dasharray .8s ease' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <div>
          <div style={{ fontSize: 32, fontWeight: 800, color: INK, letterSpacing: -1, lineHeight: 1 }}>{score}</div>
          <div style={{ fontSize: 11, fontWeight: 700, color: tone.ink, marginTop: 4 }}>{grade}</div>
        </div>
      </div>
    </div>
  )
}

/** Custom recharts tooltip in the dashboard style. rows: [{name, value, color, line}] */
export function ChartTip({ active, payload, label, title, format = v => `₹${fmtAmt(v)}`, extra }) {
  if (!active || !payload?.length) return null
  return (
    <div className="cc-tip">
      <div className="cc-tip-title">{title ? title(label, payload) : label}</div>
      {payload.filter(p => p.value !== undefined && p.value !== null).map(p => (
        <div key={p.dataKey} className="cc-tip-row">
          <span><i style={{ background: GRAD_COLOR[p.color] || GRAD_COLOR[p.fill] || p.color || p.stroke || p.fill }} />{p.name}</span>
          <b className="fin-num">{format(p.value, p)}</b>
        </div>
      ))}
      {extra && extra(payload)}
    </div>
  )
}

export function Legend({ items }) {
  return (
    <div className="cc-legend">
      {items.map(i => <span key={i.label}><i className={i.line ? 'cc-line' : ''} style={{ background: i.color }} />{i.label}</span>)}
    </div>
  )
}

/** One stacked bar of ageing buckets with a hover readout, plus a labelled legend. */
export function AgeingBar({ summary }) {
  const [hover, setHover] = useState(null)
  const total = num(summary.total)
  const parts = AGE_BUCKETS.map((b, i) => ({ ...b, value: num(summary[b.key]), color: AGE_RAMP[i] }))
  return (
    <div>
      <div style={{ display: 'flex', height: 16, gap: 2, borderRadius: 6, overflow: 'hidden', background: '#f1f5f9' }} role="img"
        aria-label={parts.map(p => `${p.label} ${inrShort(p.value)}`).join(', ')}>
        {total > 0 && parts.filter(p => p.value > 0).map(p => (
          <div key={p.key} onMouseEnter={() => setHover(p.key)} onMouseLeave={() => setHover(null)}
            style={{ flex: `${p.value} 0 0`, minWidth: 4, background: p.color, opacity: hover && hover !== p.key ? .45 : 1, transition: 'opacity .15s', cursor: 'default' }} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))', gap: 8, marginTop: 12 }}>
        {parts.map(p => (
          <div key={p.key} onMouseEnter={() => setHover(p.key)} onMouseLeave={() => setHover(null)}
            style={{ padding: '6px 8px', borderRadius: 8, background: hover === p.key ? '#f1f5f9' : 'transparent', transition: 'background .15s' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: MUTED, fontWeight: 600 }}>
              <i style={{ width: 9, height: 9, borderRadius: 3, background: p.color, display: 'inline-block' }} />{p.label}
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: INK, marginTop: 2 }}>{inrShort(p.value)}</div>
            <div style={{ fontSize: 11, color: MUTED }}>{total ? `${Math.round((p.value / total) * 100)}%` : '—'}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Horizontal bars for a ranked list (one series → one colour). */
export function BarList({ rows, color = '#2a78d6', onClick, valueLabel = r => inrShort(r.amount) }) {
  const max = Math.max(...rows.map(r => num(r.amount)), 1)
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {rows.map(r => (
        <button key={r.name} type="button" onClick={() => onClick?.(r)} disabled={!onClick || !r.id}
          style={{ border: 'none', background: 'none', padding: 0, textAlign: 'left', cursor: onClick && r.id ? 'pointer' : 'default', fontFamily: 'inherit' }}
          title={`${r.name}: ₹${fmtAmt(r.amount)}${r.share != null ? ` (${r.share}%)` : ''}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12.5, marginBottom: 4 }}>
            <span style={{ color: '#334155', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
            <span style={{ color: INK, fontWeight: 700, whiteSpace: 'nowrap' }}>{valueLabel(r)}{r.share != null && <span style={{ color: MUTED, fontWeight: 500 }}> · {r.share}%</span>}</span>
          </div>
          <div style={{ height: 8, background: '#f1f5f9', borderRadius: 4 }}>
            <div style={{ width: `${Math.max(1.5, (num(r.amount) / max) * 100)}%`, height: '100%', background: color, borderRadius: 4, transition: 'width .6s ease' }} />
          </div>
        </button>
      ))}
    </div>
  )
}

/** GitHub-style posting activity grid: columns are weeks, rows Monday → Sunday. */
export function Heatmap({ days }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(...days.map(d => d.count), 1)
  const level = c => (c === 0 ? 0 : Math.min(HEAT_RAMP.length - 1, 1 + Math.floor(((c - 1) / max) * (HEAT_RAMP.length - 1))))
  const weeks = []
  days.forEach((d, i) => { (weeks[Math.floor(i / 7)] ||= []).push(d) })
  const total = days.reduce((s, d) => s + d.count, 0)
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: `22px repeat(${weeks.length}, minmax(0, 1fr))`, gap: 3 }}>
        {['Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map((lbl, row) => (
          <div key={`r${row}`} style={{ display: 'contents' }}>
            <span style={{ fontSize: 9.5, color: MUTED, alignSelf: 'center' }}>{lbl}</span>
            {weeks.map((w, col) => {
              const d = w[row]
              if (!d) return <span key={col} />
              return (
                <span key={col} className="cc-heat-cell" onMouseEnter={() => setHover(d)} onMouseLeave={() => setHover(null)}
                  style={{ background: HEAT_RAMP[level(d.count)], outline: hover === d ? `2px solid ${PRIMARY}` : 'none', outlineOffset: 1 }}
                  aria-label={`${shortDate(d.date)}: ${d.count} vouchers`} />
              )
            })}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, fontSize: 11.5, color: MUTED, gap: 10, flexWrap: 'wrap' }}>
        <span style={{ minHeight: 16 }}>{hover ? <><b style={{ color: INK }}>{hover.count}</b> voucher{hover.count === 1 ? '' : 's'} on {new Date(`${hover.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}</> : <><b style={{ color: INK }}>{total}</b> vouchers in {weeks.length} weeks</>}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>Less {HEAT_RAMP.map(c => <i key={c} style={{ width: 10, height: 10, borderRadius: 2, background: c, display: 'inline-block' }} />)} More</span>
      </div>
    </div>
  )
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="cc-seg" role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}{o.count != null && <span style={{ marginLeft: 5, opacity: .7 }}>{o.count}</span>}
        </button>
      ))}
    </div>
  )
}
