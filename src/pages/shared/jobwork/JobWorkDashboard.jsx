// pages/shared/jobwork/JobWorkDashboard.jsx — what is lying at job workers, how old it is, and how they perform.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, money, outlineBtn, primaryBtn, qty, td, th, Field, Modal, PageHeader, Row, Tabs } from '../engineering/engUI'
import { LevelPill, Stat } from './jwUI'

export default function JobWorkDashboard({ role = 'employee' }) {
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [tab, setTab] = useState('ageing')
  const [level, setLevel] = useState('')
  const [open, setOpen] = useState({})
  const [toast, setToast] = useState(null)
  const [showSettings, setShowSettings] = useState(false)

  const load = () => api.get('/jobwork/dashboard/').then(r => setD(r.data)).catch(e => setToast(errorText(e)))
  useEffect(() => { load() }, [])

  if (!d) return <div style={{ fontFamily: FONT, padding: 20, color: '#94a3b8' }}>{toast || 'Loading…'}</div>
  const c = d.level_counts || {}
  const rows = (d.ageing || []).filter(r => !level || r.level === level)

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Job Work" subtitle="Goods at job workers stay ours. Under GST, inputs must come back within 1 year and capital goods within 3 years.">
        <button style={outlineBtn} onClick={() => navigate(`/${role}/jobwork/itc04`)}>ITC-04</button>
        {role === 'manager' && <button style={outlineBtn} onClick={() => setShowSettings(true)}>Settings</button>}
        <button style={primaryBtn} onClick={() => navigate(`/${role}/jobwork/orders/new`)}>+ New job-work order</button>
      </PageHeader>

      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 20 }}>
        <Stat label="Value lying at job workers" value={money(d.value_at_job_workers)} sub={`${d.open_challans} open challan(s)`} />
        <Stat label="Open job-work orders" value={d.open_orders} />
        <Stat label="Follow up / chase now" value={`${c.due || 0} / ${c.warning || 0}`} tone={(c.warning || 0) > 0 ? 'amber' : undefined}
          sub={`Reminders at ${d.settings?.alert_days?.replaceAll(',', ', ')} days`} />
        <Stat label="GST limit crossed" value={c.overdue || 0} tone={(c.overdue || 0) > 0 ? 'red' : 'green'} sub="Receive, or treat as supplied" />
        <Stat label="Receipts not yet billed" value={d.unbilled_receipts} sub={money(d.unbilled_amount)} />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[['ageing', 'Challan ageing'], ['stock', 'Stock at job workers'], ['loss', 'Job worker performance']]} />

      {tab === 'ageing' && (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <select style={{ ...input, maxWidth: 220 }} value={level} onChange={e => setLevel(e.target.value)}>
              <option value="">All open challans</option><option value="overdue">GST limit crossed</option>
              <option value="warning">Chase now</option><option value="due">Follow up</option><option value="ok">On time</option>
            </select>
          </div>
          <div style={{ ...card, overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th style={th}>Challan</th><th style={th}>Date</th><th style={th}>Job worker</th><th style={th}>Item</th><th style={th}>Batch / heat</th>
                <th style={{ ...th, textAlign: 'right' }}>Pending</th><th style={{ ...th, textAlign: 'right' }}>Value</th><th style={th}>Must return by</th><th style={th}>Status</th></tr></thead>
              <tbody>
                {rows.length === 0 ? <tr><td colSpan={9} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>Nothing pending with job workers.</td></tr>
                  : rows.map(r => (
                    <Row key={r.line_id} onClick={() => navigate(`/${role}/jobwork/challans/${r.challan_id}`)}>
                      <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{r.challan_number}<div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>{r.jwo_number}</div></td>
                      <td style={td}>{dateIN(r.challan_date)}</td><td style={td}>{r.vendor_name}</td>
                      <td style={td}><span style={{ fontFamily: 'monospace' }}>{r.part_no}</span><div style={{ fontSize: 11.5, color: '#64748b' }}>{r.item_name}</div></td>
                      <td style={td}>{r.batch_no || '—'}{r.heat_no && r.heat_no !== r.batch_no ? ` · ${r.heat_no}` : ''}</td>
                      <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{qty(r.pending)}<span style={{ color: '#94a3b8', fontWeight: 400 }}> / {qty(r.sent)}</span></td>
                      <td style={{ ...td, textAlign: 'right' }}>{money(r.pending_value)}</td>
                      <td style={td}>{dateIN(r.due_date)}<div style={{ fontSize: 11, color: r.days_left < 0 ? '#b91c1c' : '#94a3b8' }}>{r.days_left < 0 ? `${-r.days_left} days late` : `${r.days_left} days left`}</div></td>
                      <td style={td}><LevelPill level={r.level} days={r.days_out} /></td>
                    </Row>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'stock' && (
        <div style={{ ...card, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Job worker</th><th style={{ ...th, textAlign: 'right' }}>Pieces</th><th style={{ ...th, textAlign: 'right' }}>Value</th><th style={th}>Open challans</th><th style={th}>Oldest</th></tr></thead>
            <tbody>
              {(d.at_job_workers || []).length === 0 ? <tr><td colSpan={5} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No stock at job workers.</td></tr>
                : d.at_job_workers.map(v => (
                  <FragmentRows key={v.warehouse_id} v={v} open={open[v.warehouse_id]} toggle={() => setOpen(o => ({ ...o, [v.warehouse_id]: !o[v.warehouse_id] }))} />
                ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'loss' && (
        <div style={{ ...card, overflow: 'auto' }}>
          <div style={{ padding: '12px 16px 0', fontSize: 12.5, color: '#64748b' }}>From all receipts so far: how many of the pieces each job worker processed came back good. Lowest yield first.</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Job worker</th><th style={th}>Process</th><th style={{ ...th, textAlign: 'right' }}>Processed</th><th style={{ ...th, textAlign: 'right' }}>Good</th>
              <th style={{ ...th, textAlign: 'right' }}>Spoiled by JW</th><th style={{ ...th, textAlign: 'right' }}>Material defects</th><th style={{ ...th, textAlign: 'right' }}>Process loss</th>
              <th style={{ ...th, textAlign: 'right' }}>Yield</th><th style={{ ...th, textAlign: 'right' }}>Charges</th><th style={{ ...th, textAlign: 'right' }}>Debit notes</th></tr></thead>
            <tbody>
              {(d.process_loss || []).length === 0 ? <tr><td colSpan={10} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No receipts yet.</td></tr>
                : d.process_loss.map((r, i) => (
                  <tr key={i}>
                    <td style={td}>{r.vendor_name}</td><td style={td}>{r.process}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(r.processed)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.good)}</td>
                    <td style={{ ...td, textAlign: 'right', color: Number(r.jw_reject) ? '#b91c1c' : undefined }}>{qty(r.jw_reject)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(r.material_reject)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.loss)}</td>
                    <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: r.yield_pct !== null && Number(r.yield_pct) < 95 ? '#b91c1c' : '#15803d' }}>{r.yield_pct === null ? '—' : `${Number(r.yield_pct).toFixed(1)}%`}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{money(r.charges)}</td><td style={{ ...td, textAlign: 'right' }}>{money(r.debit_notes)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {showSettings && <SettingsModal initial={d.settings} onClose={() => setShowSettings(false)} onSaved={() => { setShowSettings(false); load() }} />}
    </div>
  )
}

function FragmentRows({ v, open, toggle }) {
  return (
    <>
      <Row onClick={toggle}>
        <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{open ? '▾' : '▸'} {v.vendor_name}<div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>{v.warehouse_code}</div></td>
        <td style={{ ...td, textAlign: 'right' }}>{qty(v.quantity)}</td><td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{money(v.value)}</td>
        <td style={td}>{v.open_challans}</td><td style={td}><LevelPill level={v.worst_level} days={v.oldest_days} /></td>
      </Row>
      {open && v.items.map((it, i) => (
        <tr key={i} style={{ background: '#f8fafc' }}>
          <td style={{ ...td, paddingLeft: 34 }}><span style={{ fontFamily: 'monospace' }}>{it.part_no}</span> <span style={{ color: '#64748b' }}>{it.item_name}</span>{it.batch_no ? <span style={{ color: '#94a3b8' }}> · {it.batch_no}</span> : null}</td>
          <td style={{ ...td, textAlign: 'right' }}>{qty(it.quantity)}</td><td style={{ ...td, textAlign: 'right' }}>{money(it.value)}</td><td style={td} /><td style={td} />
        </tr>
      ))}
    </>
  )
}

function SettingsModal({ initial, onClose, onSaved }) {
  const [f, setF] = useState({ ...initial })
  const [err, setErr] = useState('')
  const save = () => api.patch('/jobwork/settings/', f).then(onSaved).catch(e => setErr(errorText(e)))
  return (
    <Modal title="Job-work settings" onClose={onClose}>
      <Field label="Reminder days after the challan date" hint="Managers are notified once at each step, and again when the GST limit is crossed.">
        <input style={input} value={f.alert_days || ''} onChange={e => setF({ ...f, alert_days: e.target.value })} placeholder="180,270,330" />
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Inputs must return within (days)"><input type="number" style={input} value={f.input_limit_days} onChange={e => setF({ ...f, input_limit_days: e.target.value })} /></Field>
        <Field label="Capital goods within (days)"><input type="number" style={input} value={f.capital_goods_limit_days} onChange={e => setF({ ...f, capital_goods_limit_days: e.target.value })} /></Field>
      </div>
      <Field label="ITC-04 filing" hint="Half-yearly if annual turnover is above ₹5 crore, otherwise yearly.">
        <select style={input} value={f.itc04_frequency} onChange={e => setF({ ...f, itc04_frequency: e.target.value })}>
          <option value="HALF_YEARLY">Half-yearly (Apr–Sep by 25 Oct, Oct–Mar by 25 Apr)</option>
          <option value="ANNUAL">Yearly (by 25 Apr)</option>
        </select>
      </Field>
      <Field label="Usual GST % on job-work charges"><input type="number" style={input} value={f.default_tax_pct} onChange={e => setF({ ...f, default_tax_pct: e.target.value })} /></Field>
      {err && <div style={{ color: '#b91c1c', fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><button style={outlineBtn} onClick={onClose}>Cancel</button><button style={primaryBtn} onClick={save}>Save</button></div>
    </Modal>
  )
}
