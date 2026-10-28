// pages/shared/finance/p2UI.jsx
// Small building blocks shared by the Phase 2 pages (components only).
import { Fragment } from 'react'
import { BORDER, MUTED, PRIMARY } from './financeCore'

const VOUCHER_NO = /\b[A-Z]{3}\/\d{2}-\d{2}\/\d{3,6}\b/g

/** **bold** and voucher numbers (clickable when a link is known) inside one line of text. */
function Inline({ text, links, onVoucher }) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g)
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>
    const out = []
    let last = 0
    p.replace(VOUCHER_NO, (m, idx) => {
      out.push(p.slice(last, idx))
      out.push(links?.[m] && onVoucher
        ? <button key={`${i}-${idx}`} className="fin-link" onClick={() => onVoucher(links[m])}>{m}</button>
        : m)
      last = idx + m.length
      return m
    })
    out.push(p.slice(last))
    return <Fragment key={i}>{out}</Fragment>
  })
}

/** Renders the assistant's small Markdown subset (paragraphs, bullet and numbered lists, tables, bold). No HTML is ever injected. */
export function Markdown({ text, links, onVoucher }) {
  const blocks = String(text || '').split(/\n{2,}/)
  return (
    <div style={{ display: 'grid', gap: 10, fontSize: 13.5, lineHeight: 1.55 }}>
      {blocks.map((b, i) => {
        const lines = b.split('\n').filter(Boolean)
        if (lines.length >= 2 && lines[0].trim().startsWith('|') && /^\|?[\s:|-]+$/.test(lines[1].trim())) {
          const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())
          const head = cells(lines[0])
          const rows = lines.slice(2).map(cells)
          return (
            <div key={i} style={{ overflowX: 'auto' }}>
              <table className="fin-table" style={{ fontSize: 12.5 }}>
                <thead><tr>{head.map((h, k) => <th key={k}>{h}</th>)}</tr></thead>
                <tbody>{rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j} className={/^[−-]?₹|^\d/.test(c) ? 'fin-num' : ''}><Inline text={c} links={links} onVoucher={onVoucher} /></td>)}</tr>)}</tbody>
              </table>
            </div>
          )
        }
        if (lines.length && lines.every(l => /^\s*\d+[.)]\s+/.test(l))) {
          return <ol key={i} style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 5, listStyleType: 'decimal' }}>{lines.map((l, k) => <li key={k}><Inline text={l.replace(/^\s*\d+[.)]\s+/, '')} links={links} onVoucher={onVoucher} /></li>)}</ol>
        }
        if (lines.every(l => /^\s*[-•*]\s+/.test(l))) {
          return <ul key={i} style={{ margin: 0, paddingLeft: 20, listStyleType: 'disc' }}>{lines.map((l, k) => <li key={k}><Inline text={l.replace(/^\s*[-•*]\s+/, '')} links={links} onVoucher={onVoucher} /></li>)}</ul>
        }
        return <p key={i} style={{ margin: 0 }}>{lines.map((l, k) => <Fragment key={k}>{k > 0 && <br />}<Inline text={l.replace(/^#+\s*/, '')} links={links} onVoucher={onVoucher} /></Fragment>)}</p>
      })}
    </div>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" style={{ display: 'flex', gap: 2, borderBottom: `1px solid ${BORDER}`, marginBottom: 16, overflowX: 'auto' }}>
      {tabs.map(([k, label, count]) => (
        <button key={k} role="tab" aria-selected={value === k} className={`fin-tab ${value === k ? 'fin-tab-active' : ''}`} onClick={() => onChange(k)}>
          {label}{count ? <span className="fin-count">{count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function Tile({ label, value, sub, tone, onClick }) {
  const color = { good: '#067647', bad: '#b42318', warn: '#8a5a00' }[tone] || PRIMARY
  return (
    <div onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
      onKeyDown={e => { if (onClick && e.key === 'Enter') onClick() }}
      style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '14px 16px', cursor: onClick ? 'pointer' : 'default', minWidth: 0 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '.05em' }}>{label}</div>
      <div className="fin-num" style={{ textAlign: 'left', fontSize: 22, fontWeight: 800, marginTop: 4, color, overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

export function Pill({ children, color = '#475569', bg = '#f1f5f9' }) {
  return <span style={{ fontSize: 11, fontWeight: 700, color, background: bg, padding: '2px 8px', borderRadius: 10, whiteSpace: 'nowrap' }}>{children}</span>
}

export const WARN_STYLE = {
  bad: { color: '#a51f1f', bg: '#fdf0f0', border: '#f5c2c2', label: 'Problem' },
  warn: { color: '#8a5a00', bg: '#fff8e8', border: '#fde7a6', label: 'Check' },
  info: { color: '#1c5cab', bg: '#eef5fd', border: '#cde2fb', label: 'Note' },
}

export function WarningList({ items, onVoucher }) {
  if (!items?.length) return null
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      {items.map((w, i) => {
        const s = WARN_STYLE[w.level] || WARN_STYLE.info
        return (
          <div key={i} style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.color, borderRadius: 8, padding: '8px 11px', fontSize: 12.5, display: 'flex', gap: 8 }}>
            <strong style={{ whiteSpace: 'nowrap' }}>{s.label}</strong>
            <span style={{ flex: 1 }}>{w.text}{w.voucher_id && onVoucher && <> <button className="fin-link" onClick={() => onVoucher(w.voucher_id)}>Open</button></>}</span>
          </div>
        )
      })}
    </div>
  )
}
