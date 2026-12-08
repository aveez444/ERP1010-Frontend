// pages/shared/production/ShiftLog.jsx — supervisor's screen: log the shift for every running step in one place.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { PRIMARY, errorText, input, qty, today, Page, PageBanner, Card, Btn, ic, Field, Table, Row, EmptyRow, Tabs } from '../erpUI'
import { LogsTable } from './WOEditor'
import { PriorityTag, n, useOperators, useWorkCentres } from './prodUI'

export default function ShiftLog({ role = 'employee' }) {
  const operators = useOperators()
  const wcs = useWorkCentres()
  const [head, setHead] = useState({ log_date: today(), shift: 'GENERAL', work_centre: '' })
  const [rows, setRows] = useState([])
  const [logs, setLogs] = useState([])
  const [tab, setTab] = useState('enter')
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState({})

  const loadFloor = () => api.get('/production/shop-floor/', { params: { work_centre: head.work_centre || undefined } })
    .then(r => setRows((r.data || []).map(x => ({ ...x, operator: '', good_qty: '', reject_qty: '', reject_reason: '', minutes: '' })))).catch(e => setToast(errorText(e)))
  const loadLogs = () => api.get('/production/logs/', { params: { date: head.log_date, shift: head.shift === 'ALL' ? undefined : head.shift, page_size: 200 } })
    .then(r => setLogs(r.data?.results || r.data || [])).catch(() => {})
  useEffect(() => { loadFloor() }, [head.work_centre])
  useEffect(() => { loadLogs() }, [head.log_date, head.shift])

  const set = (i, k, v) => setRows(rs => rs.map((r, j) => j === i ? { ...r, [k]: v } : r))
  const save = async (r, i) => {
    setBusy(b => ({ ...b, [r.operation]: true }))
    try {
      await api.post('/production/logs/', { operation: r.operation, log_date: head.log_date, shift: head.shift === 'ALL' ? 'GENERAL' : head.shift,
        operator: r.operator || null, work_centre: r.work_centre || null, good_qty: r.good_qty || 0, reject_qty: r.reject_qty || 0,
        reject_reason: r.reject_reason, minutes: r.minutes || 0 })
      setToast(`Saved ${r.wo_number} op ${r.sequence}.`)
      loadFloor(); loadLogs()
    } catch (e) { setToast(errorText(e)) } finally { setBusy(b => ({ ...b, [r.operation]: false })) }
  }
  const del = async l => {
    if (!window.confirm('Delete this shift log?')) return
    try { await api.delete(`/production/logs/${l.id}/`); loadFloor(); loadLogs() } catch (e) { setToast(errorText(e)) }
  }

  const cell = { ...input, padding: '7px 9px' }
  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner eyebrow="Production · Shift log" title="Shift log" subtitle="Pieces made, rejected and time spent per step. Each step can only pass what the step before it passed." />
      <Card>
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ width: 170 }}><Field label="Date"><input type="date" style={input} value={head.log_date} onChange={e => setHead({ ...head, log_date: e.target.value })} /></Field></div>
          <div style={{ width: 150 }}><Field label="Shift">
            <select style={input} value={head.shift} onChange={e => setHead({ ...head, shift: e.target.value })}>{['GENERAL', 'A', 'B', 'C'].map(s => <option key={s} value={s}>{s === 'GENERAL' ? 'General' : `Shift ${s}`}</option>)}</select></Field></div>
          <div style={{ width: 240 }}><Field label="Machine / work centre">
            <select style={input} value={head.work_centre} onChange={e => setHead({ ...head, work_centre: e.target.value })}><option value="">All</option>{wcs.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}</select></Field></div>
          <div style={{ marginBottom: 14 }}><Btn icon={ic.undo} onClick={() => { loadFloor(); loadLogs() }}>Refresh</Btn></div>
        </div>
      </Card>
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[['enter', `Running steps (${rows.length})`], ['done', `Logged this shift (${logs.length})`]]} />
        {tab === 'enter' ? (
          <>
            <Table head={<><th>Work order / step</th><th>Machine</th><th style={{ textAlign: 'right' }}>Ready</th><th>Operator</th>
              <th style={{ width: 90 }}>Good</th><th style={{ width: 90 }}>Rejected</th><th>Reason</th><th style={{ width: 100 }}>Minutes</th><th /></>}>
              {rows.length === 0 ? <EmptyRow cols={9} text="No in-house steps waiting." hint="Release work orders and issue material first." />
                : rows.map((r, i) => {
                  const std = n(r.std_minutes_per_piece) * (n(r.good_qty) + n(r.reject_qty))
                  return (
                    <Row key={r.operation}>
                      <td><b style={{ color: PRIMARY }}>{r.wo_number}</b><PriorityTag p={r.priority} /> · Op {r.sequence} {r.name}<div style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' }}>{r.part_no} · done {qty(r.done)}/{qty(r.quantity)}</div></td>
                      <td>{r.work_centre_code || '—'}</td>
                      <td className="erp-num" style={{ textAlign: 'right', fontWeight: 700 }}>{qty(r.ready)}</td>
                      <td><select style={{ ...cell, minWidth: 140 }} value={r.operator} onChange={e => set(i, 'operator', e.target.value)}><option value="">—</option>{operators.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></td>
                      <td style={{ padding: '8px 4px' }}><input type="number" style={cell} value={r.good_qty} onChange={e => set(i, 'good_qty', e.target.value)} /></td>
                      <td style={{ padding: '8px 4px' }}><input type="number" style={cell} value={r.reject_qty} onChange={e => set(i, 'reject_qty', e.target.value)} /></td>
                      <td style={{ padding: '8px 4px' }}><input style={{ ...cell, minWidth: 120 }} disabled={!n(r.reject_qty)} value={r.reject_reason} onChange={e => set(i, 'reject_reason', e.target.value)} /></td>
                      <td style={{ padding: '8px 4px' }}><input type="number" style={cell} value={r.minutes} placeholder={std ? std.toFixed(0) : ''} onChange={e => set(i, 'minutes', e.target.value)} /></td>
                      <td><Btn small variant="primary" icon={ic.save} disabled={busy[r.operation] || !(n(r.good_qty) || n(r.reject_qty) || n(r.minutes))} onClick={() => save(r, i)}>Save</Btn></td>
                    </Row>
                  )
                })}
            </Table>
            <div style={{ paddingTop: 12, fontSize: 12, color: '#94a3b8' }}>Grey number in Minutes = standard time for the pieces entered.</div>
          </>
        ) : <LogsTable logs={logs} showWo onDelete={del} bare />}
      </Card>
    </Page>
  )
}
