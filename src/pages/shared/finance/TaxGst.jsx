// pages/shared/finance/TaxGst.jsx
// GST returns straight from the books: GSTR-1, GSTR-3B, GSTR-2B matching, e-invoice and e-way bill JSON.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi, saveBlob } from './financeApi'
import { BORDER, MONTHS_ISO, MUTED, PRIMARY, apiError, exportExcel, fmtAmt, fmtDate, financeBase, ic, useAccess, useToast } from './financeCore'
import { Alert, Card, EmptyState, Field, Grid, Icon, Modal, Page, PageBanner, Spinner } from './financeUI'

const TABS = [['gstr1', 'GSTR-1 (sales)'], ['gstr3b', 'GSTR-3B (summary & payment)'], ['2b', 'GSTR-2B matching'], ['edocs', 'E-invoice & e-way bill']]
const lastMonth = () => MONTHS_ISO(2)[1].value
const Tile = ({ label, value, tone, sub }) => (
  <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '13px 15px' }}>
    <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</div>
    <div style={{ fontSize: 20, fontWeight: 800, marginTop: 3, color: tone || '#0f172a' }}>{value}</div>
    {sub && <div style={{ fontSize: 11.5, color: MUTED }}>{sub}</div>}
  </div>
)

export default function TaxGst({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'gstr1'
  const period = params.get('period') || lastMonth()
  const gstin = params.get('gstin') || ''
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [gstins, setGstins] = useState([])
  useEffect(() => { financeApi.gstins().then(setGstins).catch(() => {}) }, [])
  const set = patch => setParams({ tab, period, ...(gstin ? { gstin } : {}), ...patch })

  return (
    <Page>
      {toastNode}
      <PageBanner title="GST" subtitle="Returns prepared from your posted vouchers — review, download the JSON, upload on the GST portal"
        actions={<>
          {gstins.length > 1 && <select className="fin-input" aria-label="GSTIN" value={gstin} onChange={e => set({ gstin: e.target.value })} style={{ width: 250, background: '#fff' }}>
            {gstins.map((g, i) => <option key={g.gstin || i} value={i === 0 ? '' : g.gstin}>{g.name} · {g.gstin || 'no GSTIN'}</option>)}</select>}
          <select className="fin-input" aria-label="Return period" value={period} onChange={e => set({ period: e.target.value })} style={{ width: 190, background: '#fff' }}>
          {MONTHS_ISO(18).map(m => <option key={m.value} value={m.value}>{m.label}</option>)}</select></>} compact />
      <div role="tablist" style={{ display: 'flex', gap: 2, borderBottom: `1px solid ${BORDER}`, marginBottom: 14, overflowX: 'auto', background: '#fff', borderRadius: '10px 10px 0 0', padding: '0 8px' }}>
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`fin-tab ${tab === k ? 'fin-tab-active' : ''}`} onClick={() => set({ tab: k })}>{l}</button>)}
      </div>
      {tab === 'gstr1' && <Gstr1 period={period} gstin={gstin} can={can} toast={toast} navigate={navigate} base={base} />}
      {tab === 'gstr3b' && <Gstr3b period={period} gstin={gstin} can={can} toast={toast} />}
      {tab === '2b' && <TwoB period={period} gstin={gstin} can={can} toast={toast} navigate={navigate} base={base} />}
      {tab === 'edocs' && <EDocs period={period} can={can} toast={toast} navigate={navigate} base={base} />}
    </Page>
  )
}

function FiledBar({ kind, period, gstin, saved, can, toast, onSaved }) {
  const [arn, setArn] = useState(saved?.arn || '')
  useEffect(() => setArn(saved?.arn || ''), [saved])
  const mark = filed => financeApi.saveGstReturn(kind, { period, gstin: gstin || undefined, is_filed: filed, arn }).then(() => { toast(filed ? 'Marked as filed' : 'Snapshot saved'); onSaved() }).catch(e => toast(apiError(e).message, 'error'))
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      {saved?.is_filed ? <span style={{ fontSize: 12.5, fontWeight: 700, color: '#067647' }}>✓ Filed {saved.filed_on ? fmtDate(saved.filed_on) : ''}{saved.arn ? ` · ARN ${saved.arn}` : ''}</span> : can('tax.manage') && <>
        <input className="fin-input" style={{ width: 170, padding: '6px 9px' }} placeholder="ARN after filing" value={arn} onChange={e => setArn(e.target.value)} aria-label="ARN" />
        <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={!arn} onClick={() => mark(true)}>Mark as filed</button>
      </>}
    </div>
  )
}

/* ─────────────── GSTR-1 ─────────────── */
function Gstr1({ period, gstin, can, toast, navigate, base }) {
  const [d, setD] = useState(null)
  const load = useCallback(() => { setD(null); financeApi.gstReturn('GSTR1', period, gstin).then(setD).catch(e => toast(apiError(e).message, 'error')) }, [period, gstin, toast])
  useEffect(() => { load() }, [load])
  if (!d) return <Spinner />
  const s = d.summary
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Grid min={170}>
        <Tile label="Documents" value={s.documents} sub={Object.entries(s.sections).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(' · ') || 'none'} />
        <Tile label="Taxable value" value={`₹${fmtAmt(s.taxable)}`} />
        <Tile label="IGST" value={`₹${fmtAmt(s.igst)}`} /><Tile label="CGST" value={`₹${fmtAmt(s.cgst)}`} /><Tile label="SGST" value={`₹${fmtAmt(s.sgst)}`} />
        <Tile label="HSN lines" value={s.hsn_lines} />
      </Grid>
      {d.warnings.length > 0 && <Alert tone="warn" title="Fix before filing"><ul style={{ margin: 0, paddingLeft: 18 }}>{d.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></Alert>}
      <Card title={`GSTR-1 — ${s.period}`} subtitle="Every sales invoice and credit note of the month, sorted into the return's tables" padded={false}
        actions={<>
          <FiledBar kind="GSTR1" period={period} gstin={gstin} saved={d.saved} can={can} toast={toast} onSaved={load} />
          <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => exportExcel(`GSTR-1 ${s.period}`, '', [
            { key: 'section', label: 'Table' }, { key: 'number', label: 'Invoice no.' }, { key: 'date', label: 'Date' }, { key: 'party', label: 'Party' }, { key: 'gstin', label: 'GSTIN' },
            { key: 'pos', label: 'POS' }, { key: 'taxable', label: 'Taxable', type: 'amount' }, { key: 'igst', label: 'IGST', type: 'amount' }, { key: 'cgst', label: 'CGST', type: 'amount' },
            { key: 'sgst', label: 'SGST', type: 'amount' }, { key: 'value', label: 'Invoice value', type: 'amount' }], d.table)}><Icon d={ic.download} size={13} /> Excel</button>
          <button className="fin-btn fin-btn-primary fin-btn-sm" disabled={!s.documents} onClick={() => financeApi.gstReturnJson('GSTR1', period, gstin).then(r => saveBlob(r, `GSTR1_${period}.json`))}><Icon d={ic.download} size={13} /> Portal JSON</button>
        </>}>
        {d.table.length === 0 ? <EmptyState title="No sales in this month" /> : (
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr><th>Table</th><th>Invoice</th><th>Date</th><th>Customer</th><th>GSTIN</th><th>POS</th><th style={{ textAlign: 'right' }}>Taxable</th><th style={{ textAlign: 'right' }}>IGST</th><th style={{ textAlign: 'right' }}>CGST</th><th style={{ textAlign: 'right' }}>SGST</th><th style={{ textAlign: 'right' }}>Value</th></tr></thead>
              <tbody>{d.table.map(r => (
                <tr key={r.voucher_id} className="fin-row fin-row-click" onClick={() => navigate(`${base}/vouchers/${r.voucher_id}`)}>
                  <td><span className="fin-kbd">{r.section}</span></td><td style={{ fontWeight: 600 }}>{r.number}</td><td>{fmtDate(r.date)}</td><td>{r.party}</td>
                  <td style={{ fontSize: 12, color: MUTED }}>{r.gstin || 'Unregistered'}</td><td>{r.pos}</td>
                  {['taxable', 'igst', 'cgst', 'sgst', 'value'].map(k => <td key={k} className="fin-num">{fmtAmt(r[k])}</td>)}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
      <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Validate the JSON with the GST offline tool before uploading — the portal changes its format from time to time. Invoices to unregistered buyers go to B2CS unless they are inter-state and above ₹1 lakh (B2CL).</p>
    </div>
  )
}

/* ─────────────── GSTR-3B ─────────────── */
function Gstr3b({ period, gstin, can, toast }) {
  const [d, setD] = useState(null)
  const load = useCallback(() => { setD(null); financeApi.gstReturn('GSTR3B', period, gstin).then(setD).catch(e => toast(apiError(e).message, 'error')) }, [period, gstin, toast])
  useEffect(() => { load() }, [load])
  if (!d) return <Spinner />
  const s = d.summary
  const heads = ['igst', 'cgst', 'sgst']
  const row = (label, obj, strong) => (
    <tr className="fin-row"><td style={{ fontWeight: strong ? 700 : 500 }}>{label}</td>{heads.map(h => <td key={h} className="fin-num" style={{ fontWeight: strong ? 700 : 400 }}>{fmtAmt(obj[h])}</td>)}
      <td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(heads.reduce((a, h) => a + Number(obj[h] || 0), 0))}</td></tr>
  )
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Grid min={190}>
        <Tile label="Outward taxable value" value={`₹${fmtAmt(s.outward_taxable)}`} sub={Number(s.nil_exempt) ? `Nil / exempt ₹${fmtAmt(s.nil_exempt)}` : undefined} />
        <Tile label="Tax on sales" value={`₹${fmtAmt(heads.reduce((a, h) => a + Number(s.liability[h]), 0))}`} />
        <Tile label="Input tax credit" value={`₹${fmtAmt(heads.reduce((a, h) => a + Number(s.itc[h]), 0))}`} />
        <Tile label="Pay in cash" value={`₹${fmtAmt(s.total_cash)}`} tone={Number(s.total_cash) ? '#a51f1f' : '#067647'} sub={`Due 20th of next month`} />
      </Grid>
      <Card title={`GSTR-3B — ${s.period}`} subtitle="Tax on sales, minus input credit (used in the order the law requires), gives the cash to pay" padded={false}
        actions={<>
          <FiledBar kind="GSTR3B" period={period} gstin={gstin} saved={d.saved} can={can} toast={toast} onSaved={load} />
          <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => financeApi.gstReturnJson('GSTR3B', period, gstin).then(r => saveBlob(r, `GSTR3B_${period}.json`))}><Icon d={ic.download} size={13} /> Portal JSON</button>
        </>}>
        <table className="fin-table">
          <thead><tr><th /><th style={{ textAlign: 'right' }}>IGST</th><th style={{ textAlign: 'right' }}>CGST</th><th style={{ textAlign: 'right' }}>SGST</th><th style={{ textAlign: 'right' }}>Total</th></tr></thead>
          <tbody>
            {row('3.1(a) Tax on outward supplies', s.liability)}
            {row('4(A)(5) Input tax credit available', s.itc)}
            {row('6.1 Payable in cash', s.cash_payable, true)}
            {row('Credit carried to next month', s.credit_carried_forward)}
          </tbody>
        </table>
        {Object.keys(s.utilised).length > 0 && (
          <div style={{ padding: '10px 20px', fontSize: 12.5, color: '#475569' }}>
            Credit used: {Object.entries(s.utilised).map(([k, v]) => `${k.replace('->', ' credit → ').toUpperCase()} ₹${fmtAmt(v)}`).join(' · ')}
          </div>
        )}
      </Card>
      {s.notes.map((n, i) => <Alert key={i} tone="info">{n}</Alert>)}
    </div>
  )
}

/* ─────────────── GSTR-2B ─────────────── */
function TwoB({ period, gstin, can, toast, navigate, base }) {
  const [d, setD] = useState(null)
  const [filter, setFilter] = useState('ALL')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)
  const load = useCallback(() => { setD(null); financeApi.gstr2b(period, gstin).then(setD).catch(e => toast(apiError(e).message, 'error')) }, [period, gstin, toast])
  useEffect(() => { load() }, [load])
  const upload = async f => {
    if (!f) return
    setBusy(true)
    try { await financeApi.importGstr2b(period, f, gstin); toast('GSTR-2B imported and matched'); load() } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  if (!d) return <Spinner />
  const r = d.report
  const tone = { MATCHED: ['Matched', '#067647', '#ecfdf3'], MISMATCH: ['Tax differs', '#8a5a00', '#fff8e8'], NOT_IN_BOOKS: ['Not in our books', '#a51f1f', '#fdf0f0'] }
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 13, color: '#334155' }}>Download GSTR-2B for the month from the GST portal (JSON or Excel) and upload it here. Every supplier invoice is matched against your purchase entries.</span>
          <input ref={fileRef} type="file" accept=".json,.xlsx" hidden onChange={e => { upload(e.target.files?.[0]); e.target.value = '' }} />
          <button className="fin-btn fin-btn-primary" disabled={!can('tax.manage') || busy} onClick={() => fileRef.current?.click()}><Icon d={ic.download} size={14} /> {busy ? 'Matching…' : 'Upload GSTR-2B'}</button>
        </div>
      </Card>
      {!r ? <Card><EmptyState title="No GSTR-2B uploaded for this month" /></Card> : (
        <>
          <Grid min={180}>
            <Tile label="ITC as per 2B" value={`₹${fmtAmt(r.summary.itc_as_per_2b)}`} />
            <Tile label="ITC in our books" value={`₹${fmtAmt(r.summary.itc_as_per_books)}`} />
            <Tile label="Matched" value={r.summary.matched} tone="#067647" />
            <Tile label="Tax differs" value={r.summary.mismatch} tone={r.summary.mismatch ? '#8a5a00' : undefined} />
            <Tile label="In 2B, not booked" value={r.summary.not_in_books} sub={`₹${fmtAmt(r.summary.itc_not_booked)} credit you could claim`} />
            <Tile label="Booked, not in 2B" value={r.summary.books_only} tone={r.summary.books_only ? '#a51f1f' : undefined} sub={`₹${fmtAmt(r.summary.itc_at_risk)} credit at risk`} />
          </Grid>
          {r.books_only.length > 0 && (
            <Card title="Credit at risk — supplier has not filed these bills" subtitle="Chase the supplier to file GSTR-1, or hold their payment until they do" padded={false}>
              <table className="fin-table"><thead><tr><th>Supplier</th><th>GSTIN</th><th>Bill no.</th><th>Date</th><th style={{ textAlign: 'right' }}>Value</th><th style={{ textAlign: 'right' }}>GST</th></tr></thead>
                <tbody>{r.books_only.map(b => (
                  <tr key={b.voucher_id} className="fin-row fin-row-click" onClick={() => navigate(`${base}/vouchers/${b.voucher_id}`)}>
                    <td style={{ fontWeight: 600 }}>{b.supplier}</td><td style={{ fontSize: 12 }}>{b.gstin || '—'}</td><td>{b.bill_number}</td><td>{fmtDate(b.date)}</td>
                    <td className="fin-num">{fmtAmt(b.value)}</td><td className="fin-num" style={{ color: '#a51f1f', fontWeight: 700 }}>{fmtAmt(b.tax)}</td></tr>))}</tbody></table>
            </Card>
          )}
          <Card title="Supplier invoices in GSTR-2B" padded={false} actions={<div style={{ display: 'flex', gap: 6 }}>
            {['ALL', 'MATCHED', 'MISMATCH', 'NOT_IN_BOOKS'].map(s => <button key={s} className={`fin-chip ${filter === s ? 'fin-chip-on' : ''}`} onClick={() => setFilter(s)}>{s === 'ALL' ? 'All' : tone[s][0]}</button>)}
          </div>}>
            <div style={{ overflowX: 'auto' }}>
              <table className="fin-table"><thead><tr><th>Supplier</th><th>Invoice</th><th>Date</th><th style={{ textAlign: 'right' }}>Taxable</th><th style={{ textAlign: 'right' }}>GST</th><th>Status</th><th>Our voucher</th><th style={{ textAlign: 'right' }}>Difference</th></tr></thead>
                <tbody>{r.lines.filter(l => filter === 'ALL' || l.status === filter).map(l => {
                  const [label, c, bg] = tone[l.status]
                  return (
                    <tr key={l.id} className="fin-row">
                      <td><div style={{ fontWeight: 600, fontSize: 12.5 }}>{l.supplier_name || l.supplier_gstin}</div><div style={{ fontSize: 11, color: MUTED }}>{l.supplier_gstin}{!l.itc_available ? ' · ITC not available' : ''}</div></td>
                      <td>{l.doc_type === 'CDN' ? 'Note ' : ''}{l.doc_number}</td><td>{fmtDate(l.doc_date)}</td>
                      <td className="fin-num">{fmtAmt(l.taxable)}</td><td className="fin-num">{fmtAmt(l.tax)}</td>
                      <td><span style={{ fontSize: 11, fontWeight: 700, color: c, background: bg, padding: '2px 8px', borderRadius: 10, whiteSpace: 'nowrap' }}>{label}</span></td>
                      <td>{l.voucher_id ? <button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => navigate(`${base}/vouchers/${l.voucher_id}`)}>{l.voucher_number}</button> : '—'}</td>
                      <td className="fin-num" style={{ color: Number(l.difference) ? '#a51f1f' : MUTED }}>{Number(l.difference) ? fmtAmt(l.difference) : '—'}</td>
                    </tr>)
                })}</tbody></table>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}

/* ─────────────── E-invoice & e-way bill ─────────────── */
function EDocs({ period, can, toast, navigate, base }) {
  const [rows, setRows] = useState(null)
  const [open, setOpen] = useState(null)
  const load = useCallback(() => { setRows(null); financeApi.gstInvoices(period).then(setRows).catch(e => toast(apiError(e).message, 'error')) }, [period, toast])
  useEffect(() => { load() }, [load])
  if (!rows) return <Spinner />
  return (
    <>
      <Card title="Sales documents" subtitle="Download the e-invoice JSON, upload it on the IRP, then paste the IRN back here. Same for e-way bills." padded={false}>
        {rows.length === 0 ? <EmptyState title="No sales documents this month" /> : (
          <table className="fin-table">
            <thead><tr><th>Date</th><th>Invoice</th><th>Customer</th><th style={{ textAlign: 'right' }}>Amount</th><th>E-invoice</th><th>E-way bill</th></tr></thead>
            <tbody>{rows.map(v => (
              <tr key={v.id} className="fin-row">
                <td>{fmtDate(v.date)}</td>
                <td><button className="fin-link" onClick={() => navigate(`${base}/vouchers/${v.id}`)}>{v.number}</button></td>
                <td><div>{v.party}</div><div style={{ fontSize: 11, color: MUTED }}>{v.gstin || 'Unregistered'}</div></td>
                <td className="fin-num">{fmtAmt(v.amount)}</td>
                <td>{v.irn ? <span style={{ fontSize: 12, color: '#067647', fontWeight: 700 }} title={v.irn}>✓ IRN {v.irn.slice(0, 10)}…</span>
                  : <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={!v.gstin} onClick={() => setOpen({ kind: 'einvoice', v })}>Prepare</button>}</td>
                <td>{v.ewb_number ? <span style={{ fontSize: 12, color: '#067647', fontWeight: 700 }}>✓ {v.ewb_number}</span>
                  : <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setOpen({ kind: 'ewaybill', v })}>Prepare</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Card>
      {open && <EDocModal kind={open.kind} voucher={open.v} can={can} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); toast('Saved'); load() }} />}
    </>
  )
}

export function EDocModal({ kind, voucher, can, onClose, onSaved }) {
  const [d, setD] = useState(null)
  const [f, setF] = useState({})
  const [err, setErr] = useState(null)
  const params = kind === 'ewaybill' ? { transport_mode: f.transport_mode, distance_km: f.distance_km, transporter_id: f.transporter_id, transporter_name: f.transporter_name, vehicle_number: f.vehicle_number } : {}
  const load = useCallback(() => financeApi.eDoc(kind, voucher.id, params).then(x => { setD(x); if (kind === 'ewaybill' && !f.loaded) setF({ ...x.transport, ...(x.saved || {}), loaded: true }); if (kind === 'einvoice' && !f.loaded) setF({ ...(x.saved || {}), loaded: true }) }).catch(e => setErr(apiError(e).message)),
    [kind, voucher.id, JSON.stringify(params)]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [load])
  const save = () => financeApi.saveEDoc(kind, voucher.id, f).then(onSaved).catch(e => setErr(apiError(e).message))
  // Direct connection (Phase 3): generate the IRN / e-way bill here instead of uploading JSON.
  const [gsp, setGsp] = useState(null)
  const [qr, setQr] = useState(null)
  const [busy, setBusy] = useState(false)
  const [cancelling, setCancelling] = useState(null)
  useEffect(() => { financeApi.gspStatus().then(setGsp).catch(() => setGsp({ mode: 'OFF' })) }, [])
  const hasIrn = !!(d?.saved?.irn && !d?.saved?.is_cancelled)
  useEffect(() => { if (kind === 'einvoice' && hasIrn && d?.saved?.signed_qr) financeApi.gspQr(voucher.id).then(setQr).catch(() => {}) }, [kind, hasIrn, d, voucher.id])
  const direct = async (act, payload) => {
    setBusy(true)
    setErr(null)
    try {
      const r = await financeApi.gspAction(voucher.id, act, payload)
      if (act === 'irn') setQr({ qr: r.qr, irn: r.irn, ack_number: r.ack_number, ack_date: r.ack_date, sandbox: r.mode === 'SANDBOX' })
      setF(x => ({ ...x, loaded: false }))
      setCancelling(null)
      await load()
    } catch (e) { setErr(apiError(e).message) } finally { setBusy(false) }
  }
  const live = gsp && gsp.mode !== 'OFF'
  const title = kind === 'einvoice' ? `E-invoice — ${voucher.number || voucher.voucher_number}` : `E-way bill — ${voucher.number || voucher.voucher_number}`
  return (
    <Modal open title={title} width={720} onClose={onClose}
      footer={<>
        <button className="fin-btn fin-btn-outline" onClick={onClose}>Close</button>
        <button className="fin-btn fin-btn-outline" disabled={!d} onClick={() => financeApi.eDocJson(kind, voucher.id, params).then(r => saveBlob(r, `${kind}.json`))}><Icon d={ic.download} size={13} /> Download JSON</button>
        {can('tax.manage') && !live && <button className="fin-btn fin-btn-primary" onClick={save}>Save</button>}
        {can('tax.manage') && live && kind === 'einvoice' && !hasIrn && <button className="fin-btn fin-btn-primary" disabled={busy || !d || d.errors.length > 0} onClick={() => direct('irn')}>{busy ? 'Generating…' : 'Generate IRN now'}</button>}
        {can('tax.manage') && live && kind === 'einvoice' && hasIrn && <button className="fin-btn fin-btn-danger" disabled={busy} onClick={() => setCancelling({ reason: '2', remark: '' })}>Cancel IRN</button>}
        {can('tax.manage') && live && kind === 'ewaybill' && <button className="fin-btn fin-btn-primary" disabled={busy || !f.distance_km} onClick={() => direct('eway', f)}>{busy ? 'Generating…' : d?.saved?.ewb_number ? 'Generate again' : 'Generate e-way bill now'}</button>}
      </>}>
      {!d ? <Spinner /> : (
        <div style={{ display: 'grid', gap: 12 }}>
          {err && <Alert>{err}</Alert>}
          {d.errors.length > 0 ? <Alert tone="warn" title="Fix these first — the portal will reject the file"><ul style={{ margin: 0, paddingLeft: 18 }}>{d.errors.map((e, i) => <li key={i}>{e}</li>)}</ul></Alert>
            : <Alert tone="success">All required details are present.</Alert>}
          {kind === 'ewaybill' && (
            <Grid min={180}>
              <Field label="Mode"><select className="fin-input" value={f.transport_mode || '1'} onChange={e => setF({ ...f, transport_mode: e.target.value })}><option value="1">Road</option><option value="2">Rail</option><option value="3">Air</option><option value="4">Ship</option></select></Field>
              <Field label="Distance (km)" required><input className="fin-input" value={f.distance_km || ''} onChange={e => setF({ ...f, distance_km: e.target.value.replace(/\D/g, '') })} /></Field>
              <Field label="Vehicle no."><input className="fin-input" value={f.vehicle_number || ''} onChange={e => setF({ ...f, vehicle_number: e.target.value.toUpperCase() })} placeholder="MH12AB1234" /></Field>
              <Field label="Transporter GSTIN / ID"><input className="fin-input" value={f.transporter_id || ''} onChange={e => setF({ ...f, transporter_id: e.target.value.toUpperCase() })} /></Field>
              <Field label="Transporter name"><input className="fin-input" value={f.transporter_name || ''} onChange={e => setF({ ...f, transporter_name: e.target.value })} /></Field>
              {live ? (d?.saved?.ewb_number && <Field label="E-way bill no."><input className="fin-input" readOnly value={`${d.saved.ewb_number}${d.saved.valid_upto ? ` · valid till ${new Date(d.saved.valid_upto).toLocaleString('en-IN')}` : ''}`} /></Field>)
                : <Field label="E-way bill no. (after generating)"><input className="fin-input" value={f.ewb_number || ''} onChange={e => setF({ ...f, ewb_number: e.target.value })} /></Field>}
            </Grid>
          )}
          {kind === 'einvoice' && !live && (
            <Grid min={200}>
              <Field label="IRN (from the IRP)"><input className="fin-input" value={f.irn || ''} onChange={e => setF({ ...f, irn: e.target.value })} /></Field>
              <Field label="Ack no."><input className="fin-input" value={f.ack_number || ''} onChange={e => setF({ ...f, ack_number: e.target.value })} /></Field>
              <Field label="Ack date"><input type="datetime-local" className="fin-input" value={(f.ack_date || '').slice(0, 16)} onChange={e => setF({ ...f, ack_date: e.target.value })} /></Field>
            </Grid>
          )}
          <details><summary style={{ cursor: 'pointer', fontSize: 12.5, color: PRIMARY, fontWeight: 600 }}>Preview the JSON</summary>
            <pre style={{ fontSize: 11, background: '#f8fafc', border: `1px solid ${BORDER}`, borderRadius: 8, padding: 10, maxHeight: 260, overflow: 'auto' }}>{JSON.stringify(d.payload, null, 2)}</pre>
          </details>
          {live && gsp.mode === 'SANDBOX' && <Alert tone="warn" title="Practice mode">Numbers made here come from the built-in simulator and are NOT registered with the government — do not print them on real invoices.</Alert>}
          {kind === 'einvoice' && qr?.qr && (
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', border: `1px solid ${BORDER}`, borderRadius: 10, padding: 12 }}>
              <img src={qr.qr} alt="Signed e-invoice QR code" style={{ width: 150, height: 150 }} />
              <div style={{ fontSize: 12.5, display: 'grid', gap: 4, minWidth: 0 }}>
                <b>IRN</b><code style={{ wordBreak: 'break-all' }}>{qr.irn}</code>
                <span>Ack {qr.ack_number} · {qr.ack_date ? new Date(qr.ack_date).toLocaleString('en-IN') : ''}</span>
                <span style={{ color: MUTED }}>Print this QR code on the invoice.</span>
              </div>
            </div>
          )}
          {kind === 'ewaybill' && live && <Alert tone="info">The e-way bill is made from this invoice's e-invoice (IRN) — generate the IRN first if you have not.</Alert>}
          {cancelling && (
            <div style={{ display: 'grid', gap: 8, border: '1px solid #fecaca', borderRadius: 10, padding: 12, background: '#fef2f2' }}>
              <b style={{ fontSize: 13 }}>Cancel the IRN (allowed within 24 hours)</b>
              <Grid min={180}>
                <Field label="Reason"><select className="fin-input" value={cancelling.reason} onChange={e => setCancelling(c => ({ ...c, reason: e.target.value }))}>
                  <option value="1">Duplicate</option><option value="2">Data entry mistake</option><option value="3">Order cancelled</option><option value="4">Other</option></select></Field>
                <Field label="Remark"><input className="fin-input" value={cancelling.remark} onChange={e => setCancelling(c => ({ ...c, remark: e.target.value }))} /></Field>
              </Grid>
              <div style={{ display: 'flex', gap: 8 }}><button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setCancelling(null)}>Back</button>
                <button className="fin-btn fin-btn-danger fin-btn-sm" disabled={busy} onClick={() => direct('cancel', cancelling)}>Cancel IRN</button></div>
            </div>
          )}
          <p style={{ margin: 0, fontSize: 12, color: MUTED }}>{live
            ? (gsp.mode === 'LIVE' ? 'Connected to the e-invoice system through your GSP — the number comes back in a few seconds.' : 'Practice mode is on in Finance Settings → Automation & AI.')
            : <>Direct generation is off. Upload the JSON on {kind === 'einvoice' ? 'einvoice1.gst.gov.in' : 'ewaybillgst.gov.in'} (bulk upload) and save the number back here — or switch on the direct connection in Finance Settings → Automation &amp; AI.</>}</p>
        </div>
      )}
    </Modal>
  )
}
