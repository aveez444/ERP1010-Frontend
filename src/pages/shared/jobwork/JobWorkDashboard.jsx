// pages/shared/jobwork/JobWorkDashboard.jsx — what is lying at job workers, how old it is, and how they perform.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import {
  PRIMARY, dateIN, errorText, input, money, qty,
  Field, Modal, Page, PageBanner, Card, FilterBar, Toolbar, Btn, ic, Table, Row, EmptyRow, Stat, StatGrid, Loading,
} from '../erpUI'
import { LevelPill } from './jwUI'

const LEVEL_FILTER = [['', 'All open challans'], ['overdue', 'GST limit crossed'], ['warning', 'Chase now'], ['due', 'Follow up'], ['ok', 'On time']]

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

  if (!d) return toast ? <Page><Card><div style={{ color: '#dc2626', fontSize: 13 }}>{toast}</div></Card></Page> : <Loading />
  const c = d.level_counts || {}
  const rows = (d.ageing || []).filter(r => !level || r.level === level)

  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Job Work · Overview"
        title="Job Work"
        subtitle="Goods at job workers stay ours. Under GST, inputs must come back within 1 year and capital goods within 3 years."
        actions={<>
          <Btn variant="glass" icon={ic.file} onClick={() => navigate(`/${role}/jobwork/itc04`)}>ITC-04</Btn>
          {role === 'manager' && <Btn variant="glass" icon={ic.scale} onClick={() => setShowSettings(true)}>Settings</Btn>}
          <Btn variant="white" icon={ic.plus} onClick={() => navigate(`/${role}/jobwork/orders/new`)}>New job-work order</Btn>
        </>}
      />

      <StatGrid min={190}>
        <Stat label="Value lying at job workers" value={money(d.value_at_job_workers)} sub={`${d.open_challans} open challan(s)`} highlight />
        <Stat label="Open job-work orders" value={d.open_orders} />
        <Stat label="Follow up / chase now" value={`${c.due || 0} / ${c.warning || 0}`} tone={(c.warning || 0) > 0 ? 'amber' : undefined}
          sub={`Reminders at ${d.settings?.alert_days?.replaceAll(',', ', ')} days`} />
        <Stat label="GST limit crossed" value={c.overdue || 0} tone={(c.overdue || 0) > 0 ? 'red' : 'green'} sub="Receive, or treat as supplied" />
        <Stat label="Receipts not yet billed" value={d.unbilled_receipts} sub={money(d.unbilled_amount)} />
      </StatGrid>

      <Card>
        <FilterBar value={tab} onChange={setTab} tabs={[['ageing', 'Challan ageing'], ['stock', 'Stock at job workers'], ['loss', 'Job worker performance']]} />

        {tab === 'ageing' && (
          <>
            <Toolbar>
              <select style={{ ...input, width: 230 }} value={level} onChange={e => setLevel(e.target.value)}>
                {LEVEL_FILTER.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Toolbar>
            <Table head={<><th>Challan</th><th>Date</th><th>Job worker</th><th>Item</th><th>Batch / heat</th>
              <th style={{ textAlign: 'right' }}>Pending</th><th style={{ textAlign: 'right' }}>Value</th><th>Must return by</th><th>Status</th></>}>
              {rows.length === 0 ? <EmptyRow cols={9} text="Nothing pending with job workers." />
                : rows.map(r => (
                  <Row key={r.line_id} onClick={() => navigate(`/${role}/jobwork/challans/${r.challan_id}`)}>
                    <td style={{ fontWeight: 700, color: PRIMARY }}>{r.challan_number}<div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>{r.jwo_number}</div></td>
                    <td>{dateIN(r.challan_date)}</td><td>{r.vendor_name}</td>
                    <td><span style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{r.part_no}</span><div style={{ fontSize: 11.5, color: '#64748b' }}>{r.item_name}</div></td>
                    <td>{r.batch_no || '—'}{r.heat_no && r.heat_no !== r.batch_no ? ` · ${r.heat_no}` : ''}</td>
                    <td className="erp-num" style={{ textAlign: 'right', fontWeight: 600 }}>{qty(r.pending)}<span style={{ color: '#94a3b8', fontWeight: 400 }}> / {qty(r.sent)}</span></td>
                    <td className="erp-num" style={{ textAlign: 'right' }}>{money(r.pending_value)}</td>
                    <td>{dateIN(r.due_date)}<div style={{ fontSize: 11, color: r.days_left < 0 ? '#dc2626' : '#94a3b8', fontWeight: r.days_left < 0 ? 600 : 400 }}>{r.days_left < 0 ? `${-r.days_left} days late` : `${r.days_left} days left`}</div></td>
                    <td><LevelPill level={r.level} days={r.days_out} /></td>
                  </Row>
                ))}
            </Table>
          </>
        )}

        {tab === 'stock' && (
          <Table head={<><th>Job worker</th><th style={{ textAlign: 'right' }}>Pieces</th><th style={{ textAlign: 'right' }}>Value</th><th>Open challans</th><th>Oldest</th></>}>
            {(d.at_job_workers || []).length === 0 ? <EmptyRow cols={5} text="No stock at job workers." />
              : d.at_job_workers.map(v => (
                <FragmentRows key={v.warehouse_id} v={v} open={open[v.warehouse_id]} toggle={() => setOpen(o => ({ ...o, [v.warehouse_id]: !o[v.warehouse_id] }))} />
              ))}
          </Table>
        )}

        {tab === 'loss' && (
          <>
            <div style={{ fontSize: 12.5, color: '#64748b', marginBottom: 14 }}>From all receipts so far: how many of the pieces each job worker processed came back good. Lowest yield first.</div>
            <Table head={<><th>Job worker</th><th>Process</th><th style={{ textAlign: 'right' }}>Processed</th><th style={{ textAlign: 'right' }}>Good</th>
              <th style={{ textAlign: 'right' }}>Spoiled by JW</th><th style={{ textAlign: 'right' }}>Material defects</th><th style={{ textAlign: 'right' }}>Process loss</th>
              <th style={{ textAlign: 'right' }}>Yield</th><th style={{ textAlign: 'right' }}>Charges</th><th style={{ textAlign: 'right' }}>Debit notes</th></>}>
              {(d.process_loss || []).length === 0 ? <EmptyRow cols={10} text="No receipts yet." />
                : d.process_loss.map((r, i) => (
                  <Row key={i}>
                    <td style={{ fontWeight: 600 }}>{r.vendor_name}</td><td>{r.process}</td>
                    <td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.processed)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.good)}</td>
                    <td className="erp-num" style={{ textAlign: 'right', color: Number(r.jw_reject) ? '#dc2626' : undefined }}>{qty(r.jw_reject)}</td>
                    <td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.material_reject)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.loss)}</td>
                    <td className="erp-num" style={{ textAlign: 'right', fontWeight: 700, color: r.yield_pct !== null && Number(r.yield_pct) < 95 ? '#dc2626' : '#0a9e6e' }}>{r.yield_pct === null ? '—' : `${Number(r.yield_pct).toFixed(1)}%`}</td>
                    <td className="erp-num" style={{ textAlign: 'right' }}>{money(r.charges)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{money(r.debit_notes)}</td>
                  </Row>
                ))}
            </Table>
          </>
        )}
      </Card>

      {showSettings && <SettingsModal initial={d.settings} onClose={() => setShowSettings(false)} onSaved={() => { setShowSettings(false); load() }} />}
    </Page>
  )
}

function FragmentRows({ v, open, toggle }) {
  return (
    <>
      <Row onClick={toggle}>
        <td style={{ fontWeight: 700, color: PRIMARY }}><span style={{ display: 'inline-block', width: 14, color: '#94a3b8' }}>{open ? '▾' : '▸'}</span>{v.vendor_name}<div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500, marginLeft: 14 }}>{v.warehouse_code}</div></td>
        <td className="erp-num" style={{ textAlign: 'right' }}>{qty(v.quantity)}</td><td className="erp-num" style={{ textAlign: 'right', fontWeight: 600 }}>{money(v.value)}</td>
        <td>{v.open_challans}</td><td><LevelPill level={v.worst_level} days={v.oldest_days} /></td>
      </Row>
      {open && v.items.map((it, i) => (
        <tr key={i} style={{ background: '#f8fafc' }}>
          <td style={{ paddingLeft: 34 }}><span style={{ fontFamily: 'monospace' }}>{it.part_no}</span> <span style={{ color: '#64748b' }}>{it.item_name}</span>{it.batch_no ? <span style={{ color: '#94a3b8' }}> · {it.batch_no}</span> : null}</td>
          <td className="erp-num" style={{ textAlign: 'right' }}>{qty(it.quantity)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{money(it.value)}</td><td /><td />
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
      {err && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
        <Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" icon={ic.save} onClick={save}>Save</Btn>
      </div>
    </Modal>
  )
}
