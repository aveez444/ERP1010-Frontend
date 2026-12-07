// pages/shared/production/Planning.jsx — MRP: what to make or buy, how much and by when. Worked out fresh on each run.
import { Fragment, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, outlineBtn, primaryBtn, qty, td, th, PageHeader, Tabs } from '../engineering/engUI'
import { Stat } from '../jobwork/jwUI'
import { n } from './prodUI'

const SOURCE = {
  SALES: 'Customer order', WORK_ORDER: 'Work order', PLANNED: 'Planned make', PURCHASE_ORDER: 'Purchase order', INDENT: 'Indent',
}
const MODE = { make: ['#dbeafe', '#1d4ed8', 'MAKE'], buy: ['#ede9fe', '#6d28d9', 'BUY'], none: ['#fee2e2', '#b91c1c', '?'] }

function ModePill({ mode }) {
  const [bg, fg, label] = MODE[mode] || MODE.none
  return <span style={{ background: bg, color: fg, padding: '2px 9px', borderRadius: 99, fontSize: 11, fontWeight: 700 }}>{label}</span>
}

export default function Planning({ role = 'employee' }) {
  const navigate = useNavigate()
  const manager = role === 'manager'
  const [d, setD] = useState(null)
  const [busy, setBusy] = useState(true)
  const [tab, setTab] = useState('action')
  const [open, setOpen] = useState({})
  const [pick, setPick] = useState({})          // item_id -> quantity to convert
  const [made, setMade] = useState(null)
  const [toast, setToast] = useState(null)

  const [runNo, setRunNo] = useState(0)
  useEffect(() => {
    api.get('/production/planning/mrp/')
      .then(r => { setD(r.data); setPick({}) })
      .catch(e => setToast(errorText(e)))
      .finally(() => setBusy(false))
  }, [runNo])
  const run = () => { setBusy(true); setRunNo(x => x + 1) }

  const convert = () => {
    const lines = d.items.filter(r => pick[r.item_id] !== undefined).map(r => ({
      item: r.item_id, quantity: pick[r.item_id], need_date: r.need_date, order_by: r.order_by, sales_ref: r.sales_refs[0] || '',
    }))
    if (!lines.length) return
    setBusy(true)
    api.post('/production/planning/mrp/', { lines })
      .then(r => { setMade(r.data); run() })
      .catch(e => { setToast(errorText(e)); setBusy(false) })
  }

  if (!d) return <div style={{ fontFamily: FONT, padding: 20, color: '#94a3b8' }}>{toast || 'Running MRP…'}</div>
  const s = d.summary
  const rows = tab === 'action' ? d.items.filter(r => n(r.suggested_qty) > 0 || r.message) : d.items
  const picked = Object.keys(pick).length
  const canPick = r => manager && n(r.suggested_qty) > 0 && r.mode !== 'none'
  const toggleAll = on => setPick(on ? Object.fromEntries(rows.filter(canPick).map(r => [r.item_id, r.suggested_qty])) : {})

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Production planning (MRP)"
        subtitle="Open customer orders, material still to issue and reorder levels, against stock, open work orders, POs and indents. Top-level items first; making an item creates demand for its components.">
        <button style={outlineBtn} disabled={busy} onClick={run}>{busy ? 'Working…' : 'Run again'}</button>
        <button style={outlineBtn} onClick={() => navigate(`/${role}/production/capacity`)}>Machine load</button>
        {manager && <button style={{ ...primaryBtn, opacity: picked ? 1 : 0.5 }} disabled={!picked || busy} onClick={convert}>Create documents ({picked})</button>}
      </PageHeader>

      {made && (
        <div style={{ ...card, padding: '12px 16px', background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
          <div style={{ fontWeight: 700, color: '#15803d', marginBottom: 4 }}>Created</div>
          {made.work_orders.map(w => (
            <div key={w.id} style={{ fontSize: 13 }}>
              Draft work order <a style={{ color: '#2563eb', cursor: 'pointer', fontWeight: 600 }} onClick={() => navigate(`/${role}/production/work-orders/${w.id}`)}>{w.wo_number}</a> — {qty(w.quantity)} × {w.part_no}
            </div>
          ))}
          {made.indent && <div style={{ fontSize: 13 }}>Purchase indent <b>{made.indent.indent_number}</b> (draft, {made.indent.lines} lines): submit it from Purchase for approval.</div>}
          <button style={{ border: 'none', background: 'none', color: '#64748b', cursor: 'pointer', padding: 0, marginTop: 6, fontSize: 12 }} onClick={() => setMade(null)}>dismiss</button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 20 }}>
        <Stat label="Items planned" value={s.items} sub={`Run ${new Date(d.run_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`} />
        <Stat label="To make" value={s.to_make} tone={s.to_make ? 'amber' : 'green'} />
        <Stat label="To buy" value={s.to_buy} tone={s.to_buy ? 'amber' : 'green'} />
        <Stat label="Should have started" value={s.late} tone={s.late ? 'red' : 'green'} sub="order-by date passed" />
        <Stat label="Can't plan" value={s.problems} tone={s.problems ? 'red' : undefined} sub="no BOM / not purchasable" />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[['action', 'Needs action'], ['all', 'All planned items']]} />
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>
            {manager && <th style={th}><input type="checkbox" checked={picked > 0 && picked === rows.filter(canPick).length} onChange={e => toggleAll(e.target.checked)} /></th>}
            <th style={th}>Item</th><th style={th}></th>
            <th style={{ ...th, textAlign: 'right' }}>On hand</th><th style={{ ...th, textAlign: 'right' }}>Demand</th>
            <th style={{ ...th, textAlign: 'right' }}>Coming in</th><th style={{ ...th, textAlign: 'right' }}>Safety</th>
            <th style={{ ...th, textAlign: 'right' }}>Short</th><th style={{ ...th, textAlign: 'right' }}>Suggested</th>
            <th style={th}>Needed by</th><th style={th}>Start / order by</th><th style={th}></th>
          </tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan={12} style={{ ...td, textAlign: 'center', color: '#15803d', padding: 30 }}>Nothing to make or buy: demand is covered.</td></tr>
              : rows.map(r => {
                const sel = pick[r.item_id] !== undefined
                return (
                  <Fragment key={r.item_id}>
                    <tr style={{ background: sel ? '#f8fafc' : undefined }}>
                      {manager && <td style={td}>{canPick(r) && <input type="checkbox" checked={sel} onChange={e => setPick(p => {
                        const x = { ...p }; if (e.target.checked) x[r.item_id] = r.suggested_qty; else delete x[r.item_id]; return x
                      })} />}</td>}
                      <td style={{ ...td, paddingLeft: 12 + r.level * 14 }}>
                        <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.part_no}</span>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>{r.name}</div>
                        {r.message && <div style={{ fontSize: 11.5, color: '#b91c1c', fontWeight: 600 }}>{r.message}</div>}
                      </td>
                      <td style={td}><ModePill mode={r.mode} /></td>
                      <td style={{ ...td, textAlign: 'right' }}>{qty(r.on_hand)}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{qty(r.total_demand)}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{qty(r.total_supply)}</td>
                      <td style={{ ...td, textAlign: 'right', color: '#64748b' }}>{n(r.safety_stock) ? qty(r.safety_stock) : '—'}</td>
                      <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: n(r.net) > 0 ? '#b91c1c' : '#15803d' }}>{n(r.net) > 0 ? qty(r.net) : '—'}</td>
                      <td style={{ ...td, textAlign: 'right' }}>
                        {sel ? <input style={{ ...input, width: 90, textAlign: 'right', padding: '4px 6px' }} type="number" min="0" value={pick[r.item_id]}
                          onChange={e => setPick(p => ({ ...p, [r.item_id]: e.target.value }))} />
                          : <b>{n(r.suggested_qty) ? `${qty(r.suggested_qty)} ${r.unit}` : '—'}</b>}
                      </td>
                      <td style={td}>{n(r.suggested_qty) ? dateIN(r.need_date) : '—'}</td>
                      <td style={{ ...td, color: r.late ? '#b91c1c' : undefined, fontWeight: r.late ? 700 : 400 }}>
                        {n(r.suggested_qty) ? dateIN(r.order_by) : '—'}
                        {n(r.suggested_qty) > 0 && <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 400 }}>lead time {r.lead_time_days} d</div>}
                      </td>
                      <td style={td}><button style={{ border: 'none', background: 'none', color: '#2563eb', cursor: 'pointer', fontSize: 12 }}
                        onClick={() => setOpen(o => ({ ...o, [r.item_id]: !o[r.item_id] }))}>{open[r.item_id] ? 'hide' : 'why?'}</button></td>
                    </tr>
                    {open[r.item_id] && (
                      <tr><td colSpan={12} style={{ ...td, background: '#f8fafc', padding: '10px 16px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                          <Pegging title="Demand" rows={r.demand} empty="No demand: planned for the safety stock only." />
                          <Pegging title="Coming in" rows={r.supply} empty="Nothing open." />
                        </div>
                      </td></tr>
                    )}
                  </Fragment>
                )
              })}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 12, color: '#94a3b8' }}>
        Make lines become draft work orders (dated from the need date and the item's lead time); buy lines go together on one draft purchase indent.
        Set reorder levels, reorder quantities and lead times on the item master.
      </div>
    </div>
  )
}

function Pegging({ title, rows, empty }) {
  return (
    <div>
      <div style={{ fontWeight: 700, color: PRIMARY, fontSize: 12.5, marginBottom: 4 }}>{title}</div>
      {rows.length === 0 ? <div style={{ fontSize: 12, color: '#94a3b8' }}>{empty}</div> : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {rows.map((x, i) => (
              <tr key={i}>
                <td style={{ fontSize: 12, padding: '3px 6px', color: '#64748b' }}>{SOURCE[x.type] || x.type}{x.firm === false ? ' (draft)' : ''}</td>
                <td style={{ fontSize: 12, padding: '3px 6px', fontWeight: 600 }}>{x.ref}</td>
                <td style={{ fontSize: 12, padding: '3px 6px', textAlign: 'right' }}>{qty(x.qty)}</td>
                <td style={{ fontSize: 12, padding: '3px 6px' }}>{dateIN(x.date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
