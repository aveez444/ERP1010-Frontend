// pages/shared/finance/ReportCentre.jsx
// Report centre: save any report with its settings ("P&L, last month, Pune branch"), open it in one click,
// download it as Excel, and have it e-mailed every day / week / month.
import { useCallback, useEffect, useState } from 'react'
import { financeApi, saveBlob } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtAmt, fmtDateTime, ic, useToast } from './financeCore'
import { Alert, Card, EmptyState, Field, Grid, Icon, Modal, Page, PageBanner, Spinner } from './financeUI'
import { Pill } from './p2UI'

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function Preview({ view, onClose }) {
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { if (view) { setD(null); setErr(''); financeApi.previewReportView(view.id).then(setD).catch(e => setErr(apiError(e).message)) } }, [view])
  return (
    <Modal open={!!view} title={d?.title || view?.name} subtitle={d?.subtitle} onClose={onClose} width={1000}
      footer={<button className="fin-btn fin-btn-primary" onClick={async () => saveBlob(await financeApi.downloadReportView(view.id), `${view.name}.xlsx`)}><Icon d={ic.download} size={14} /> Excel</button>}>
      {err ? <Alert>{err}</Alert> : !d ? <Spinner /> : (
        <div style={{ overflow: 'auto', maxHeight: '60vh' }}>
          <table className="fin-table">
            <thead><tr>{d.columns.map(c => <th key={c.key} style={{ textAlign: c.type === 'amount' ? 'right' : 'left' }}>{c.label}</th>)}</tr></thead>
            <tbody>{d.rows.map((r, i) => (
              <tr key={i} className="fin-row" style={{ fontWeight: r._bold ? 700 : 400 }}>
                {d.columns.map(c => <td key={c.key} className={c.type === 'amount' ? 'fin-num' : ''} style={{ whiteSpace: c.key === 'name' || c.key === 'label' ? 'pre' : undefined }}>
                  {c.type === 'amount' ? (r[c.key] === undefined || r[c.key] === '' ? '' : fmtAmt(r[c.key])) : String(r[c.key] ?? '')}</td>)}
              </tr>
            ))}</tbody>
          </table>
          {d.total_rows > d.rows.length && <p style={{ fontSize: 12, color: MUTED }}>Showing the first {d.rows.length} of {d.total_rows} rows — the Excel file has them all.</p>}
        </div>
      )}
    </Modal>
  )
}

export default function ReportCentre() {
  const [toastNode, toast] = useToast()
  const [d, setD] = useState(null)
  const [branches, setBranches] = useState([])
  const [dims, setDims] = useState([])
  const [form, setForm] = useState(null)
  const [sched, setSched] = useState(null)
  const [preview, setPreview] = useState(null)
  const load = useCallback(() => financeApi.reportCenter().then(setD).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load(); financeApi.branches().then(setBranches).catch(() => {}); financeApi.dimensions().then(setDims).catch(() => {}) }, [load])
  if (!d) return <Page><Spinner /></Page>
  const meta = k => d.reports.find(r => r.key === k) || {}
  const setP = (k, v) => setForm(f => ({ ...f, params: { ...f.params, [k]: v } }))

  const saveView = async () => {
    try { await financeApi.saveReportView(form); toast('Saved'); setForm(null); load() } catch (e) { toast(apiError(e).message, 'error') }
  }
  const saveSched = async () => {
    try {
      const { id, ...p } = sched
      await financeApi.saveReportSchedule(id, p)
      toast(id ? 'Schedule updated' : `Scheduled — first e-mail ${d.email_ready ? 'goes out' : 'is prepared'} at the chosen time`)
      setSched(null)
      load()
    } catch (e) { toast(apiError(e).message, 'error') }
  }
  const describe = s => {
    const m = meta(s.report)
    const parts = []
    if (m.period) parts.push(d.periods[s.params.period || 'this_fy'] || '')
    if (m.as_of) parts.push(d.as_of[s.params.as_of || 'today'] || '')
    if (s.params.branch) parts.push(s.params.branch === 'HO' ? 'Head office' : branches.find(b => b.id === s.params.branch)?.name || 'a branch')
    if (s.params.dimension) parts.push(dims.find(x => x.id === s.params.dimension)?.name || 'tag')
    return parts.filter(Boolean).join(' · ')
  }
  const when = x => x.frequency === 'DAILY' ? `Every day at ${x.hour}:00` : x.frequency === 'WEEKLY' ? `Every ${WEEKDAYS[x.weekday]} at ${x.hour}:00` : `Every month on the ${x.day_of_month} at ${x.hour}:00`

  return (
    <Page>
      {toastNode}
      <PageBanner title="Report centre" compact subtitle="Saved report views, one-click Excel, and reports e-mailed on a schedule" />
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        {!d.email_ready && <Alert tone="warn" title="E-mail is not set up on the server">Scheduled reports are still made on time and kept below for download. To e-mail them, add the e-mail lines to backend\.env (the Phase 2 guide shows how).</Alert>}
        <Card title="Saved views" padded={false} actions={<button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setForm({ name: '', report: 'profit_loss', params: { period: 'last_month' }, shared: true })}><Icon d={ic.plus} size={14} /> Save a view</button>}>
          {d.saved.length === 0 ? <EmptyState title="No saved views yet" message='Save the reports you look at often — e.g. "Monthly P&L for the Pune branch" — and e-mail them to the directors every month.' /> : (
            <div>
              {d.saved.map(s => (
                <div key={s.id} style={{ padding: '14px 18px', borderTop: `1px solid ${BORDER}`, display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span><b style={{ color: PRIMARY }}>{s.name}</b> <span style={{ color: MUTED, fontSize: 12.5 }}>· {s.report_label}{describe(s) && ` · ${describe(s)}`}</span>
                      {!s.shared && <> <Pill>only me</Pill></>}<span style={{ display: 'block', fontSize: 11.5, color: MUTED }}>saved by {s.owner}</span></span>
                    <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setPreview(s)}><Icon d={ic.eye} size={14} /> Open</button>
                      <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={async () => { try { saveBlob(await financeApi.downloadReportView(s.id), `${s.name}.xlsx`) } catch (e) { toast(apiError(e).message, 'error') } }}><Icon d={ic.download} size={14} /> Excel</button>
                      {d.can_schedule && <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setSched({ saved_report: s.id, frequency: 'MONTHLY', weekday: 0, day_of_month: 1, hour: 9, recipients: '', is_active: true })}><Icon d={ic.clock} size={14} /> E-mail it…</button>}
                      {s.mine && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={async () => { if (window.confirm(`Delete "${s.name}" and its schedules?`)) { await financeApi.deleteReportView(s.id); load() } }}><Icon d={ic.trash} size={14} /></button>}
                    </span>
                  </div>
                  {s.schedules.map(x => (
                    <div key={x.id} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5, background: '#f8fafc', borderRadius: 8, padding: '7px 10px' }}>
                      <Icon d={ic.clock} size={13} /><b>{when(x)}</b><span>to {x.recipients}</span>
                      {!x.is_active && <Pill>paused</Pill>}
                      <span style={{ color: MUTED }}>next {fmtDateTime(x.next_run_at)}{x.last_status && ` · last: ${x.last_status}`}</span>
                      {d.can_schedule && <span style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
                        <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={async () => { try { const r = await financeApi.sendReportNow(x.id); toast(r.message || 'Sent'); load() } catch (e) { toast(apiError(e).message, 'error') } }}>Send now</button>
                        <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setSched({ ...x })}>Edit</button>
                        <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={async () => { await financeApi.deleteReportSchedule(x.id); load() }}><Icon d={ic.x} size={13} /></button>
                      </span>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </Card>
        {d.runs.length > 0 && (
          <Card title="Recently made" padded={false}>
            <div style={{ overflowX: 'auto' }}>
              <table className="fin-table">
                <thead><tr><th>When</th><th>Report</th><th>Result</th><th /></tr></thead>
                <tbody>{d.runs.map(r => (
                  <tr key={r.id} className="fin-row"><td style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(r.created_at)}</td><td>{r.name}</td>
                    <td style={{ fontSize: 12.5 }}><Pill color={r.status === 'FAILED' ? '#a51f1f' : '#067647'} bg={r.status === 'FAILED' ? '#fdf0f0' : '#ecfdf3'}>{r.status === 'DONE' ? 'E-mailed' : r.status === 'SAVED' ? 'Kept here' : 'Failed'}</Pill> {r.message}</td>
                    <td>{r.has_file && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={async () => saveBlob(await financeApi.reportRunFile(r.id), `${r.name}.xlsx`)}><Icon d={ic.download} size={14} /></button>}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <Modal open={!!form} title="Save a report view" onClose={() => setForm(null)} width={620}
        footer={<><button className="fin-btn fin-btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!form?.name?.trim()} onClick={saveView}>Save</button></>}>
        {form && (
          <div style={{ display: 'grid', gap: 12 }}>
            <Field label="Name" required><input className="fin-input" autoFocus value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Monthly P&L — Pune" /></Field>
            <Grid min={200}>
              <Field label="Report"><select className="fin-input" value={form.report} onChange={e => setForm(f => ({ ...f, report: e.target.value, params: meta(e.target.value).as_of ? { as_of: 'today' } : { period: 'last_month' } }))}>
                {d.reports.map(r => <option key={r.key} value={r.key}>{r.label}</option>)}</select></Field>
              {meta(form.report).period && <Field label="Period" hint="Worked out on the day the report is made"><select className="fin-input" value={form.params.period || 'this_fy'} onChange={e => setP('period', e.target.value)}>
                {Object.entries(d.periods).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>}
              {meta(form.report).as_of && <Field label="As on"><select className="fin-input" value={form.params.as_of || 'today'} onChange={e => setP('as_of', e.target.value)}>
                {Object.entries(d.as_of).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>}
              {form.params.period === 'custom' && <>
                <Field label="From"><input type="date" className="fin-input" value={form.params.from_date || ''} onChange={e => setP('from_date', e.target.value)} /></Field>
                <Field label="To"><input type="date" className="fin-input" value={form.params.to_date || ''} onChange={e => setP('to_date', e.target.value)} /></Field>
              </>}
              {form.params.as_of === 'custom' && <Field label="Date"><input type="date" className="fin-input" value={form.params.as_of_date || ''} onChange={e => setP('as_of_date', e.target.value)} /></Field>}
              {meta(form.report).scope && branches.length > 0 && <Field label="Branch"><select className="fin-input" value={form.params.branch || ''} onChange={e => setP('branch', e.target.value)}>
                <option value="">Whole company</option><option value="HO">Head office only</option>{branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>}
              {(meta(form.report).dimension || (meta(form.report).scope && dims.length > 0)) && <Field label={meta(form.report).dimension ? 'Tag type' : 'Only one tag (optional)'}>
                <select className="fin-input" value={form.params.dimension || ''} onChange={e => setForm(f => ({ ...f, params: { ...f.params, dimension: e.target.value, value: '' } }))}>
                  <option value="">{meta(form.report).dimension ? 'Choose…' : 'No'}</option>{dims.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>}
              {meta(form.report).scope && form.params.dimension && <Field label="Value"><select className="fin-input" value={form.params.value || ''} onChange={e => setP('value', e.target.value)}>
                <option value="">Choose…</option>{(dims.find(x => x.id === form.params.dimension)?.values || []).map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select></Field>}
            </Grid>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={form.shared} onChange={e => setForm(f => ({ ...f, shared: e.target.checked }))} /> Everyone who can see reports can use this view</label>
          </div>
        )}
      </Modal>

      <Modal open={!!sched} title="E-mail this report" subtitle="The Excel file is attached" onClose={() => setSched(null)} width={560}
        footer={<><button className="fin-btn fin-btn-outline" onClick={() => setSched(null)}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!sched?.recipients?.trim()} onClick={saveSched}>Save schedule</button></>}>
        {sched && (
          <div style={{ display: 'grid', gap: 12 }}>
            <Grid min={150}>
              <Field label="How often"><select className="fin-input" value={sched.frequency} onChange={e => setSched(s => ({ ...s, frequency: e.target.value }))}><option value="DAILY">Every day</option><option value="WEEKLY">Every week</option><option value="MONTHLY">Every month</option></select></Field>
              {sched.frequency === 'WEEKLY' && <Field label="On"><select className="fin-input" value={sched.weekday} onChange={e => setSched(s => ({ ...s, weekday: Number(e.target.value) }))}>{WEEKDAYS.map((w, i) => <option key={w} value={i}>{w}</option>)}</select></Field>}
              {sched.frequency === 'MONTHLY' && <Field label="Day of month"><select className="fin-input" value={sched.day_of_month} onChange={e => setSched(s => ({ ...s, day_of_month: Number(e.target.value) }))}>{Array.from({ length: 28 }, (_, i) => <option key={i + 1}>{i + 1}</option>)}</select></Field>}
              <Field label="At (hour)"><select className="fin-input" value={sched.hour} onChange={e => setSched(s => ({ ...s, hour: Number(e.target.value) }))}>{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{`${i}:00`}</option>)}</select></Field>
            </Grid>
            <Field label="Send to" required hint="E-mail addresses, separated by commas"><textarea className="fin-input" rows={2} value={sched.recipients} onChange={e => setSched(s => ({ ...s, recipients: e.target.value }))} placeholder="cfo@apocorp.in, director@apocorp.in" /></Field>
            {sched.id && <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={sched.is_active} onChange={e => setSched(s => ({ ...s, is_active: e.target.checked }))} /> Active</label>}
            <p style={{ fontSize: 12, color: MUTED, margin: 0 }}>Reports go out while the app is running (it checks every hour). Use "Send now" to try it straight away.</p>
          </div>
        )}
      </Modal>
      <Preview view={preview} onClose={() => setPreview(null)} />
    </Page>
  )
}
