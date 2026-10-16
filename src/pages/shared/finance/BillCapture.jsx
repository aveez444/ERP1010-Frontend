// pages/shared/finance/BillCapture.jsx
// AI bill capture: upload a supplier bill, check what was read, and turn it into a draft Purchase / Expense voucher.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtAmt, fmtDateTime, financeBase, ic, todayISO, useAccess, useLedgers, useToast } from './financeCore'
import { Alert, AmountInput, Card, EmptyState, Field, Grid, Icon, LedgerPicker, Page, PageBanner, Spinner } from './financeUI'
import { Pill, WarningList } from './p2UI'

const RATES = ['0', '0.25', '3', '5', '12', '18', '28', '40']
const STATUS_TONE = { READ: ['#1c5cab', '#eef5fd'], MANUAL: ['#8a5a00', '#fff8e8'], DRAFTED: ['#067647', '#ecfdf3'], DISCARDED: ['#64748b', '#f1f5f9'] }
const n = v => Number(v || 0)
const paise = v => Math.round(n(v) * 100)

/** Same arithmetic as the invoice screen and the server, so the preview total is what will be posted. */
function totals(form) {
  let taxable = 0, cgst = 0, sgst = 0, igst = 0
  form.items.forEach(it => {
    const amt = paise(it.amount)
    if (!it.ledger || amt <= 0) return
    taxable += amt
    const tax = Math.round(amt * n(it.gst_rate) / 100)
    if (form.inter_state) igst += tax
    else { const h = Math.round(tax / 2); cgst += h; sgst += tax - h }
  })
  const gross = taxable + cgst + sgst + igst
  const total = form.round_off ? Math.round(gross / 100) * 100 : gross
  const tds = form.tds?.enabled ? Math.round(paise(form.tds.base) * n(form.tds.rate) / 10000) * 100 : 0
  return { taxable: taxable / 100, cgst: cgst / 100, sgst: sgst / 100, igst: igst / 100, round: (total - gross) / 100, total: total / 100, tds: tds / 100, payable: (total - tds) / 100 }
}

function formFrom(cap) {
  const x = cap.extracted || {}
  const s = x.suggest || {}
  const items = (x.items?.length ? x.items : [{ description: 'As per bill', amount: x.taxable || '', gst_rate: '18' }])
    .map(i => ({ ledger: s.ledger || '', description: i.description || '', hsn: i.hsn || '', amount: i.amount || '', gst_rate: String(Number(i.gst_rate ?? 18)) }))
  const tds = s.tds && s.tds.applicable ? { enabled: true, ledger: s.tds.payable_ledger || '', rate: s.tds.rate, base: s.tds.base, section: s.tds.section, reason: s.tds.reason } : { enabled: false }
  return {
    voucher_type: s.voucher_type || 'PURCHASE', supplier: s.supplier || '', new_supplier: s.supplier ? null : { name: x.supplier_name || '', gstin: x.supplier_gstin || '', credit_days: 30 },
    invoice_number: x.invoice_number || '', invoice_date: x.invoice_date || todayISO(), due_date: s.due_date || x.due_date || '',
    inter_state: !!s.inter_state, round_off: true, items, tds, narration: '', bill_total: x.total || '',
  }
}

export default function BillCapture({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [params, setParams] = useSearchParams()
  const [list, setList] = useState(null)
  const [ai, setAi] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [drag, setDrag] = useState(false)
  const fileRef = useRef(null)
  const selected = params.get('bill')

  const load = useCallback(() => financeApi.captures().then(setList).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load(); financeApi.aiStatus().then(setAi).catch(() => {}) }, [load])

  const upload = async files => {
    if (!files?.length) return
    setUploading(true)
    try {
      let last
      for (const f of files) last = await financeApi.uploadBill(f)
      toast(files.length > 1 ? `${files.length} bills read` : 'Bill read — check the details')
      await load()
      if (last?.id) setParams({ bill: last.id })
    } catch (e) { toast(apiError(e).message, 'error') } finally { setUploading(false); if (fileRef.current) fileRef.current.value = '' }
  }

  const cap = list?.find(c => c.id === selected)
  return (
    <Page>
      {toastNode}
      <PageBanner title="Scan a bill" compact subtitle="Upload a supplier bill — it is read, checked and turned into a draft voucher for you to post"
        actions={can('voucher.create') && <button className="fin-btn" style={{ background: '#fff', color: PRIMARY, fontWeight: 700 }} disabled={uploading} onClick={() => fileRef.current?.click()}>
          <Icon d={ic.paperclip} size={14} color={PRIMARY} /> {uploading ? 'Reading…' : 'Upload bills'}</button>} />
      <input ref={fileRef} type="file" hidden multiple accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e => upload([...e.target.files])} />
      {ai && !ai.ready && (
        <div style={{ marginBottom: 14 }}>
          <Alert tone="info" title="Reading without AI">
            Computer-made PDFs (e-invoices, Tally / Zoho / Busy prints) are read from their text. Scanned bills and phone photos need AI —
            {ai.key_present ? ' switch it on in Finance Settings → Automation & AI.' : ' add an Anthropic API key and switch AI on (see the Phase 2 guide).'} Until then you can type them next to the picture.
          </Alert>
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '300px minmax(0, 1fr)', gap: 16, alignItems: 'start' }} className="cap-grid">
        <style>{'@media (max-width: 1000px) { .cap-grid { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <div onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
            onDrop={e => { e.preventDefault(); setDrag(false); upload([...e.dataTransfer.files]) }}
            onClick={() => fileRef.current?.click()} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') fileRef.current?.click() }}
            style={{ border: `2px dashed ${drag ? '#1e88e5' : '#cbd5e1'}`, background: drag ? '#eff6ff' : '#fff', borderRadius: 12, padding: '22px 14px', textAlign: 'center', cursor: 'pointer', color: MUTED, fontSize: 13 }}>
            <Icon d={ic.download} size={22} />
            <div style={{ fontWeight: 700, color: PRIMARY, marginTop: 6 }}>Drop bills here</div>
            <div style={{ fontSize: 12 }}>PDF, JPG or PNG · up to 12 MB · several at once</div>
          </div>
          <Card title="Recent bills" padded={false}>
            {!list ? <Spinner /> : list.length === 0 ? <p style={{ padding: 16, margin: 0, fontSize: 13, color: MUTED }}>No bills uploaded yet.</p> : (
              <div style={{ maxHeight: 520, overflowY: 'auto' }}>
                {list.map(c => {
                  const [color, bg] = STATUS_TONE[c.status] || STATUS_TONE.READ
                  const x = c.extracted || {}
                  return (
                    <button key={c.id} onClick={() => setParams({ bill: c.id })}
                      style={{ display: 'block', width: '100%', textAlign: 'left', border: 'none', borderBottom: `1px solid ${BORDER}`, padding: '10px 14px', cursor: 'pointer', background: c.id === selected ? '#eff6ff' : '#fff' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.supplier_name || c.supplier_name || c.file_name}</span>
                        <Pill color={color} bg={bg}>{c.status === 'DRAFTED' ? 'Drafted' : c.status === 'MANUAL' ? 'Type it' : c.status === 'DISCARDED' ? 'Discarded' : 'Check'}</Pill>
                      </div>
                      <div style={{ fontSize: 11.5, color: MUTED, marginTop: 2 }}>{x.invoice_number || '—'} · {n(x.total) ? `₹${fmtAmt(x.total)}` : 'amount not read'} · {fmtDateTime(c.created_at)}</div>
                      {c.warnings?.some(w => w.level === 'bad') && <div style={{ fontSize: 11.5, color: '#a51f1f', marginTop: 2 }}>{c.warnings.filter(w => w.level === 'bad').length} problem(s)</div>}
                    </button>
                  )
                })}
              </div>
            )}
          </Card>
        </div>
        {cap ? <Review key={cap.id} cap={cap} base={base} navigate={navigate} toast={toast} onChanged={load} canMasters={can('masters.manage')} />
          : <Card><EmptyState title="Upload a bill to start" message="It is read in seconds. You check the supplier, amounts and ledger, then create a draft voucher with the bill attached." /></Card>}
      </div>
    </Page>
  )
}

function Preview({ cap }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let u
    financeApi.captureFile(cap.id).then(res => { u = URL.createObjectURL(res.data); setUrl(u) }).catch(() => {})
    return () => { if (u) URL.revokeObjectURL(u) }
  }, [cap.id])
  if (!url) return <Spinner label="Loading the bill…" />
  return cap.content_type === 'application/pdf'
    ? <iframe title="Bill" src={url} style={{ width: '100%', height: 640, border: 'none', borderRadius: 8, background: '#f1f5f9' }} />
    : <img src={url} alt="Uploaded bill" style={{ width: '100%', borderRadius: 8, border: `1px solid ${BORDER}` }} />
}

function Review({ cap, base, navigate, toast, onChanged, canMasters }) {
  const { ledgers, byId } = useLedgers()
  const [form, setForm] = useState(() => formFrom(cap))
  const [warnings, setWarnings] = useState(cap.warnings || [])
  const [busy, setBusy] = useState(false)
  const t = useMemo(() => totals(form), [form])
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const setItem = (i, k, v) => setForm(f => ({ ...f, items: f.items.map((it, j) => (j === i ? { ...it, [k]: v } : it)) }))
  const done = cap.status === 'DRAFTED' && cap.voucher_id
  const x = cap.extracted || {}
  const billTotal = n(form.bill_total)
  const mismatch = billTotal && Math.abs(billTotal - t.total) > 1

  const recheck = async () => {
    try {
      const r = await financeApi.checkCapture(cap.id, { ...x, supplier: form.supplier || null, invoice_number: form.invoice_number, invoice_date: form.invoice_date,
        due_date: form.due_date, items: form.items, total: form.bill_total, cgst: t.cgst, sgst: t.sgst, igst: t.igst })
      setWarnings(r.warnings)
      if (r.suggest?.due_date && !form.due_date) set('due_date', r.suggest.due_date)
      toast(r.warnings.some(w => w.level === 'bad') ? 'Checked — see the problems' : 'Checked — looks right')
    } catch (e) { toast(apiError(e).message, 'error') }
  }
  const create = async () => {
    setBusy(true)
    try {
      const payload = { ...form, supplier: form.supplier || null, new_supplier: form.supplier ? null : form.new_supplier, tds: form.tds?.enabled ? form.tds : null }
      const r = await financeApi.draftFromCapture(cap.id, payload)
      toast('Draft voucher created — check and post it')
      onChanged()
      navigate(`${base}/vouchers/${r.voucher_id}/edit`)
    } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  const discard = async () => {
    try { await financeApi.discardCapture(cap.id); toast('Bill discarded'); onChanged() } catch (e) { toast(apiError(e).message, 'error') }
  }

  const itemFilter = form.voucher_type === 'EXPENSE' ? l => l.nature === 'EXPENSE' : l => ['EXPENSE', 'ASSET'].includes(l.nature) && !['BANK', 'CASH', 'CUSTOMER', 'VENDOR', 'TAX'].includes(l.kind)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.15fr)', gap: 14, alignItems: 'start' }} className="rev-grid">
      <style>{'@media (max-width: 1250px) { .rev-grid { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
      <Card title={cap.file_name} subtitle={`Read by ${cap.engine_label} · confidence ${cap.confidence}%`} padded={false} bodyStyle={{ padding: 10 }}>
        <Preview cap={cap} />
      </Card>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        {done && <Alert tone="success" title="Draft voucher created">This bill is {cap.voucher_number ? `voucher ${cap.voucher_number}` : 'a draft voucher'}. <button className="fin-link" onClick={() => navigate(`${base}/vouchers/${cap.voucher_id}`)}>Open it</button></Alert>}
        <WarningList items={warnings} onVoucher={id => navigate(`${base}/vouchers/${id}`)} />
        <Card title="Bill details" subtitle={x.suggest?.matched_by ? `Supplier matched by ${x.suggest.matched_by}` : 'Choose or create the supplier'}>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
            <Grid min={180}>
              <Field label="Voucher type">
                <select className="fin-input" value={form.voucher_type} disabled={done} onChange={e => set('voucher_type', e.target.value)}>
                  <option value="PURCHASE">Purchase (on credit)</option><option value="EXPENSE">Expense</option>
                </select>
              </Field>
              <Field label="Supplier" required>
                <LedgerPicker ledgers={ledgers} value={form.supplier} disabled={done} onChange={id => setForm(f => ({ ...f, supplier: id, inter_state: f.inter_state }))}
                  filter={l => l.kind === 'VENDOR' || (form.voucher_type === 'EXPENSE' && ['CASH', 'BANK'].includes(l.kind))} placeholder="Search suppliers" />
              </Field>
            </Grid>
            {!form.supplier && form.new_supplier && (
              <div style={{ background: '#f8fafc', border: `1px dashed ${BORDER}`, borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>New supplier {canMasters ? 'will be created' : '(ask someone who can create ledgers)'}</div>
                <Grid min={160}>
                  <Field label="Name"><input className="fin-input" value={form.new_supplier.name} onChange={e => set('new_supplier', { ...form.new_supplier, name: e.target.value })} /></Field>
                  <Field label="GSTIN"><input className="fin-input" maxLength={15} value={form.new_supplier.gstin} onChange={e => set('new_supplier', { ...form.new_supplier, gstin: e.target.value.toUpperCase() })} /></Field>
                  <Field label="Credit days"><input className="fin-input" inputMode="numeric" value={form.new_supplier.credit_days} onChange={e => set('new_supplier', { ...form.new_supplier, credit_days: e.target.value.replace(/\D/g, '') })} /></Field>
                </Grid>
              </div>
            )}
            <Grid min={150}>
              <Field label="Bill number" required><input className="fin-input" value={form.invoice_number} disabled={done} onChange={e => set('invoice_number', e.target.value)} /></Field>
              <Field label="Bill date"><input type="date" className="fin-input" value={form.invoice_date} disabled={done} onChange={e => set('invoice_date', e.target.value)} /></Field>
              <Field label="Due date"><input type="date" className="fin-input" value={form.due_date} disabled={done} onChange={e => set('due_date', e.target.value)} /></Field>
              <Field label="Bill total (as printed)"><AmountInput value={form.bill_total} onChange={v => set('bill_total', v)} /></Field>
            </Grid>
          </div>
        </Card>
        <Card title="Lines" subtitle={form.supplier && byId[form.supplier] ? `Ledger suggested from ${byId[form.supplier].name}'s earlier bills` : 'Choose the purchase / expense ledger'} padded={false}>
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr><th style={{ minWidth: 190 }}>Ledger</th><th>Description</th><th>HSN</th><th style={{ textAlign: 'right' }}>Taxable</th><th>GST %</th><th /></tr></thead>
              <tbody>
                {form.items.map((it, i) => (
                  <tr key={i}>
                    <td style={{ padding: 4 }}><LedgerPicker compact ledgers={ledgers} value={it.ledger} disabled={done} onChange={id => setItem(i, 'ledger', id)} filter={itemFilter} /></td>
                    <td style={{ padding: 4 }}><input className="fin-input" style={{ padding: '7px 9px' }} value={it.description} disabled={done} onChange={e => setItem(i, 'description', e.target.value)} /></td>
                    <td style={{ padding: 4, width: 90 }}><input className="fin-input" style={{ padding: '7px 9px' }} value={it.hsn} disabled={done} onChange={e => setItem(i, 'hsn', e.target.value)} /></td>
                    <td style={{ padding: 4, width: 130 }}><AmountInput compact value={it.amount} disabled={done} onChange={v => setItem(i, 'amount', v)} /></td>
                    <td style={{ padding: 4, width: 90 }}><select className="fin-input" style={{ padding: '7px 6px' }} value={it.gst_rate} disabled={done} onChange={e => setItem(i, 'gst_rate', e.target.value)}>{RATES.map(r => <option key={r} value={r}>{r}%</option>)}</select></td>
                    <td style={{ padding: 4 }}>{!done && form.items.length > 1 && <button className="fin-btn fin-btn-ghost" aria-label="Remove line" onClick={() => set('items', form.items.filter((_, j) => j !== i))}><Icon d={ic.trash} size={13} /></button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!done && <div style={{ padding: '8px 14px' }}><button className="fin-link" onClick={() => set('items', [...form.items, { ledger: form.items[0]?.ledger || '', description: '', hsn: '', amount: '', gst_rate: '18' }])}>+ Add line</button></div>}
          <div style={{ padding: '10px 16px', borderTop: `1px solid ${BORDER}`, display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center', fontSize: 13 }}>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={form.inter_state} disabled={done} onChange={e => set('inter_state', e.target.checked)} /> Supplier in another state (IGST)</label>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={form.round_off} disabled={done} onChange={e => set('round_off', e.target.checked)} /> Round off</label>
            {form.tds?.section && <label style={{ display: 'flex', gap: 6, alignItems: 'center' }} title={form.tds.reason}><input type="checkbox" checked={!!form.tds.enabled} disabled={done} onChange={e => set('tds', { ...form.tds, enabled: e.target.checked })} /> Deduct TDS {form.tds.rate}%</label>}
          </div>
          <div style={{ padding: '12px 16px', background: '#f8fafc', borderTop: `1px solid ${BORDER}`, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10, fontSize: 12.5 }}>
            {[['Taxable', t.taxable], [form.inter_state ? 'IGST' : 'CGST + SGST', form.inter_state ? t.igst : t.cgst + t.sgst], ['Round off', t.round], ['Total', t.total], ...(t.tds ? [['TDS', -t.tds], ['Payable to supplier', t.payable]] : [])].map(([k, v]) => (
              <div key={k}><div style={{ color: MUTED }}>{k}</div><div className="fin-num" style={{ textAlign: 'left', fontWeight: k === 'Total' ? 800 : 600, fontSize: k === 'Total' ? 16 : 13 }}>{v < 0 ? '−' : ''}₹{fmtAmt(Math.abs(v))}</div></div>
            ))}
          </div>
          {mismatch && <div style={{ padding: '0 16px 12px', background: '#f8fafc' }}><Alert tone="warn">These lines come to ₹{fmtAmt(t.total)}; the bill says ₹{fmtAmt(billTotal)}. Check the amounts and GST rates.</Alert></div>}
        </Card>
        {!done && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="fin-btn fin-btn-primary" disabled={busy} onClick={create}><Icon d={ic.check} size={14} /> {busy ? 'Creating…' : 'Create draft voucher'}</button>
            <button className="fin-btn fin-btn-outline" onClick={recheck}><Icon d={ic.refresh} size={14} /> Check again</button>
            {cap.status !== 'DISCARDED' && <button className="fin-btn fin-btn-danger" onClick={discard}>Discard</button>}
          </div>
        )}
      </div>
    </div>
  )
}
