// pages/shared/finance/Inventory.jsx
// Inventory linked to the books: stock summary with margins, stock items, godowns, stock journals
// (transfer / count adjustment / consumption), item ledger and the month-end closing-stock journal.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import {
  BORDER, MUTED, apiError, exportExcel, fmtAmt, fmtDate, financeBase, fyStartISO, ic, todayISO, useAccess, useLedgers, useToast,
} from './financeCore'
import { Alert, Card, DateRangeBar, EmptyState, Field, Grid, Icon, LedgerPicker, Modal, Page, PageBanner, Spinner } from './financeUI'
import { Pill, Tabs, Tile } from './p2UI'

const qty = v => { const n = Number(v || 0); return Number.isInteger(n) ? n.toLocaleString('en-IN') : n.toLocaleString('en-IN', { maximumFractionDigits: 3 }) }
const UNITS = ['NOS', 'PCS', 'KGS', 'GMS', 'MTR', 'LTR', 'BOX', 'SET', 'PAC', 'TON', 'SQM', 'CBM', 'BAG', 'ROL', 'DOZ', 'OTH']
const blankItem = { name: '', category: '', unit: 'NOS', hsn: '', gst_rate: '18', is_service: false, sales_ledger: '', purchase_ledger: '',
  sale_rate: '', purchase_rate: '', reorder_level: '', opening_qty: '', opening_value: '', opening_godown: '', is_active: true }

/* ─────────────── Stock summary ─────────────── */
function Summary({ godowns, onItem, enabled }) {
  const [range, setRange] = useState([fyStartISO(), todayISO()])
  const [godown, setGodown] = useState('')
  const [d, setD] = useState(null)
  useEffect(() => { setD(null); financeApi.stockSummary({ from_date: range[0], to_date: range[1], godown: godown || undefined }).then(setD).catch(() => setD({ rows: [], totals: {} })) }, [range, godown])
  const xl = () => exportExcel('Stock summary', `${fmtDate(range[0])} to ${fmtDate(range[1])}${godown ? ` · ${d.godown}` : ''}`, [
    { key: 'name', label: 'Item' }, { key: 'unit', label: 'Unit' }, { key: 'opening_qty', label: 'Opening qty' }, { key: 'in_qty', label: 'In' },
    { key: 'out_qty', label: 'Out' }, { key: 'closing_qty', label: 'Closing qty' }, { key: 'avg_rate', label: 'Avg cost', type: 'amount' },
    { key: 'closing_value', label: 'Closing value', type: 'amount' }, { key: 'sale_value', label: 'Sales', type: 'amount' }, { key: 'gross_margin', label: 'Gross margin', type: 'amount' },
  ], d.rows)
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      {!enabled && <Alert tone="warn" title="Stock keeping is switched off">Switch it on in Finance Settings → Automation &amp; AI → Inventory. Until then, item rows on vouchers do not move stock.</Alert>}
      <Card>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <DateRangeBar from={range[0]} to={range[1]} onChange={(f, t) => setRange([f, t])} />
          <Field label="Godown" style={{ width: 180 }}>
            <select className="fin-input" value={godown} onChange={e => setGodown(e.target.value)}>
              <option value="">All godowns</option>{godowns.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </Field>
          {d?.rows?.length > 0 && <button className="fin-btn fin-btn-outline" onClick={xl}><Icon d={ic.download} size={14} /> Excel</button>}
        </div>
      </Card>
      {!d ? <Spinner /> : <>
        <Grid min={180}>
          <Tile label="Closing stock value" value={`₹${fmtAmt(d.totals.closing_value)}`} sub="weighted average cost" />
          <Tile label="Sales in the period" value={`₹${fmtAmt(d.totals.sale_value)}`} />
          <Tile label="Gross margin" value={`₹${fmtAmt(d.totals.gross_margin)}`} tone={Number(d.totals.gross_margin) < 0 ? 'bad' : 'good'}
            sub={Number(d.totals.sale_value) ? `${(Number(d.totals.gross_margin) / Number(d.totals.sale_value) * 100).toFixed(1)}% of sales` : null} />
          <Tile label="Below re-order level" value={d.below_reorder || 0} tone={d.below_reorder ? 'warn' : 'good'} sub={d.negative ? `${d.negative} item(s) below zero` : null} />
        </Grid>
        <Card padded={false}>
          {d.rows.length === 0 ? <EmptyState title="No stock items yet" message="Add items under Stock items, then pick them on the item rows of purchase and sales vouchers." /> : (
            <div style={{ overflowX: 'auto' }}>
              <table className="fin-table">
                <thead><tr><th>Item</th><th style={{ textAlign: 'right' }}>Opening</th><th style={{ textAlign: 'right' }}>In</th><th style={{ textAlign: 'right' }}>Out</th>
                  <th style={{ textAlign: 'right' }}>Closing</th><th style={{ textAlign: 'right' }}>Avg cost</th><th style={{ textAlign: 'right' }}>Value</th>
                  <th style={{ textAlign: 'right' }}>Margin</th></tr></thead>
                <tbody>{d.rows.map(r => (
                  <tr key={r.id} className="fin-row fin-row-click" onClick={() => onItem(r)}>
                    <td><b>{r.name}</b> <span style={{ color: MUTED, fontSize: 12 }}>{r.unit}</span>
                      {r.below_reorder && <> <Pill color="#8a5a00" bg="#fff8e8">re-order</Pill></>}{r.negative && <> <Pill color="#a51f1f" bg="#fdf0f0">below zero</Pill></>}
                      {r.category && <div style={{ fontSize: 11.5, color: MUTED }}>{r.category}</div>}</td>
                    <td className="fin-num">{qty(r.opening_qty)}</td><td className="fin-num">{qty(r.in_qty)}</td><td className="fin-num">{qty(r.out_qty)}</td>
                    <td className="fin-num" style={{ fontWeight: 700 }}>{qty(r.closing_qty)}</td><td className="fin-num">{fmtAmt(r.avg_rate)}</td>
                    <td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(r.closing_value)}</td>
                    <td className="fin-num" style={{ color: Number(r.gross_margin) < 0 ? '#b42318' : undefined }}>{r.margin_pct === null ? '—' : `${r.margin_pct}%`}</td>
                  </tr>
                ))}</tbody>
                <tfoot><tr><td>Total</td><td /><td /><td /><td /><td /><td className="fin-num">{fmtAmt(d.totals.closing_value)}</td><td /></tr></tfoot>
              </table>
            </div>
          )}
        </Card>
      </>}
    </div>
  )
}

/* ─────────────── Item ledger ─────────────── */
function ItemLedger({ item, onClose, onVoucher }) {
  const [d, setD] = useState(null)
  useEffect(() => { if (item) financeApi.itemLedger(item.id, { from_date: fyStartISO(), to_date: todayISO() }).then(setD).catch(() => setD(null)) }, [item])
  return (
    <Modal open={!!item} title={item?.name} subtitle="Every movement this year, at weighted-average cost" onClose={() => { setD(null); onClose() }} width={900}>
      {!d ? <Spinner /> : (
        <div style={{ overflowX: 'auto' }}>
          <table className="fin-table">
            <thead><tr><th>Date</th><th>What</th><th>Voucher / note</th><th>Godown</th><th style={{ textAlign: 'right' }}>In</th><th style={{ textAlign: 'right' }}>Out</th>
              <th style={{ textAlign: 'right' }}>Cost</th><th style={{ textAlign: 'right' }}>Balance</th></tr></thead>
            <tbody>
              <tr><td colSpan={7} style={{ color: MUTED }}>Opening</td><td className="fin-num">{qty(d.opening_qty)} · ₹{fmtAmt(d.opening_value)}</td></tr>
              {d.rows.map(r => (
                <tr key={r.id} className="fin-row" style={{ opacity: r.cancelled ? 0.45 : 1 }}>
                  <td>{fmtDate(r.date)}</td><td>{r.kind_label}{r.cancelled && ' (cancelled)'}</td>
                  <td>{r.voucher_id ? <button className="fin-link" onClick={() => onVoucher(r.voucher_id)}>{r.voucher_number}</button> : null} {r.party}</td>
                  <td>{r.godown}</td><td className="fin-num">{Number(r.qty_in) ? qty(r.qty_in) : ''}</td><td className="fin-num">{Number(r.qty_out) ? qty(r.qty_out) : ''}</td>
                  <td className="fin-num">{fmtAmt(r.value)}</td><td className="fin-num">{qty(r.balance_qty)} · ₹{fmtAmt(r.balance_value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  )
}

/* ─────────────── Stock items ─────────────── */
function Items({ canEdit, godowns, toast }) {
  const { ledgers } = useLedgers()
  const [rows, setRows] = useState(null)
  const [search, setSearch] = useState('')
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => financeApi.stockItems({ search: search || undefined }).then(setRows).catch(e => toast(apiError(e).message, 'error')), [search, toast])
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [load])
  const set = (k, v) => setEdit(e => ({ ...e, [k]: v }))
  const save = async () => {
    setBusy(true)
    try {
      const { id, code, sales_ledger_name, purchase_ledger_name, ...p } = edit // eslint-disable-line no-unused-vars
      const clean = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === '' && !['name', 'category', 'hsn', 'unit'].includes(k) ? (['sales_ledger', 'purchase_ledger', 'opening_godown'].includes(k) ? null : 0) : v]))
      await financeApi.saveStockItem(id, clean)
      toast(id ? 'Item updated' : 'Item added')
      setEdit(null)
      load()
    } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  return (
    <Card title="Stock items" padded={false} actions={<>
      <input className="fin-input" style={{ width: 220 }} placeholder="Search name, HSN, category" value={search} onChange={e => setSearch(e.target.value)} />
      {canEdit && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setEdit({ ...blankItem })}><Icon d={ic.plus} size={14} /> New item</button>}
    </>}>
      {!rows ? <Spinner /> : rows.length === 0 ? <EmptyState title="No items" message="Add the goods you buy and sell. Services can be added too — they are billed but never counted." /> : (
        <div style={{ overflowX: 'auto' }}>
          <table className="fin-table">
            <thead><tr><th>Code</th><th>Name</th><th>Unit</th><th>HSN</th><th style={{ textAlign: 'right' }}>GST %</th><th style={{ textAlign: 'right' }}>Sale rate</th><th style={{ textAlign: 'right' }}>Re-order at</th><th /></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.id} className="fin-row">
                <td style={{ fontSize: 12, color: MUTED }}>{r.code}</td>
                <td><b>{r.name}</b> {r.is_service && <Pill>service</Pill>} {!r.is_active && <Pill>off</Pill>}{r.category && <div style={{ fontSize: 11.5, color: MUTED }}>{r.category}</div>}</td>
                <td>{r.unit}</td><td>{r.hsn}</td><td className="fin-num">{Number(r.gst_rate)}</td><td className="fin-num">{fmtAmt(r.sale_rate)}</td><td className="fin-num">{qty(r.reorder_level)}</td>
                <td>{canEdit && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setEdit({ ...r, sales_ledger: r.sales_ledger || '', purchase_ledger: r.purchase_ledger || '', opening_godown: r.opening_godown || '' })}><Icon d={ic.edit} size={14} /> Edit</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <Modal open={!!edit} title={edit?.id ? `Edit ${edit.name}` : 'New stock item'} onClose={() => setEdit(null)} width={720}
        footer={<><button className="fin-btn fin-btn-outline" onClick={() => setEdit(null)}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={busy || !edit?.name} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></>}>
        {edit && (
          <div style={{ display: 'grid', gap: 14 }}>
            <Grid min={170}>
              <Field label="Name" required style={{ gridColumn: '1 / -1' }}><input className="fin-input" autoFocus value={edit.name} onChange={e => set('name', e.target.value)} /></Field>
              <Field label="Category"><input className="fin-input" value={edit.category} onChange={e => set('category', e.target.value)} placeholder="e.g. Pipes" /></Field>
              <Field label="Unit (GST UQC)"><select className="fin-input" value={edit.unit} onChange={e => set('unit', e.target.value)}>{UNITS.map(u => <option key={u}>{u}</option>)}</select></Field>
              <Field label="HSN / SAC"><input className="fin-input" value={edit.hsn} onChange={e => set('hsn', e.target.value.replace(/\D/g, ''))} maxLength={8} /></Field>
              <Field label="GST rate %"><select className="fin-input" value={String(Number(edit.gst_rate))} onChange={e => set('gst_rate', e.target.value)}>{['0', '0.25', '3', '5', '12', '18', '28', '40'].map(r => <option key={r}>{r}</option>)}</select></Field>
              <Field label="Sale rate (₹)"><input className="fin-input fin-num" inputMode="decimal" value={edit.sale_rate} onChange={e => set('sale_rate', e.target.value)} /></Field>
              <Field label="Purchase rate (₹)"><input className="fin-input fin-num" inputMode="decimal" value={edit.purchase_rate} onChange={e => set('purchase_rate', e.target.value)} /></Field>
              <Field label="Re-order level"><input className="fin-input fin-num" inputMode="decimal" value={edit.reorder_level} onChange={e => set('reorder_level', e.target.value)} /></Field>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={edit.is_service} onChange={e => set('is_service', e.target.checked)} /> Service (not counted)</label>
            </Grid>
            <Grid min={240}>
              <Field label="Sales ledger" hint="Filled in automatically on sales item rows"><LedgerPicker ledgers={ledgers} value={edit.sales_ledger} onChange={id => set('sales_ledger', id)} filter={l => l.nature === 'INCOME'} /></Field>
              <Field label="Purchase ledger"><LedgerPicker ledgers={ledgers} value={edit.purchase_ledger} onChange={id => set('purchase_ledger', id)} filter={l => ['EXPENSE', 'ASSET'].includes(l.nature) && !['BANK', 'CASH', 'CUSTOMER', 'VENDOR', 'TAX'].includes(l.kind)} /></Field>
            </Grid>
            {!edit.is_service && (
              <Grid min={170}>
                <Field label="Opening quantity" hint="On the date your books begin"><input className="fin-input fin-num" inputMode="decimal" value={edit.opening_qty} onChange={e => set('opening_qty', e.target.value)} /></Field>
                <Field label="Opening value (₹)"><input className="fin-input fin-num" inputMode="decimal" value={edit.opening_value} onChange={e => set('opening_value', e.target.value)} /></Field>
                <Field label="Opening godown"><select className="fin-input" value={edit.opening_godown} onChange={e => set('opening_godown', e.target.value)}><option value="">—</option>{godowns.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
              </Grid>
            )}
            {edit.id && <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={edit.is_active} onChange={e => set('is_active', e.target.checked)} /> Active</label>}
          </div>
        )}
      </Modal>
    </Card>
  )
}

/* ─────────────── Godowns ─────────────── */
function Godowns({ canEdit, godowns, reload, toast }) {
  const [name, setName] = useState('')
  const run = async (fn, msg) => { try { await fn(); toast(msg); reload() } catch (e) { toast(apiError(e).message, 'error') } }
  return (
    <Card title="Godowns" subtitle="Stores, warehouses or sites where stock is kept">
      <div style={{ display: 'grid', gap: 12 }}>
        {canEdit && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="fin-input" style={{ maxWidth: 280 }} placeholder="e.g. Main store" value={name} onChange={e => setName(e.target.value)} />
            <button className="fin-btn fin-btn-primary" disabled={!name.trim()} onClick={() => run(() => financeApi.saveGodown(null, { name: name.trim() }), 'Godown added').then(() => setName(''))}><Icon d={ic.plus} size={14} /> Add</button>
          </div>
        )}
        {godowns.length === 0 ? <p style={{ fontSize: 13, color: MUTED, margin: 0 }}>No godowns yet — stock is then kept as one pool.</p> : godowns.map(g => (
          <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: `1px solid ${BORDER}`, borderRadius: 10, padding: '10px 14px' }}>
            <span><b>{g.name}</b> {!g.is_active && <Pill>off</Pill>}</span>
            {canEdit && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => run(() => financeApi.deleteGodown(g.id).catch(err => {
              if (window.confirm(`${apiError(err).message}\n\nSwitch ${g.name} off instead?`)) return financeApi.saveGodown(g.id, { is_active: false })
              throw err
            }), 'Done')}><Icon d={ic.trash} size={14} /></button>}
          </div>
        ))}
      </div>
    </Card>
  )
}

/* ─────────────── Stock journals ─────────────── */
function Journals({ canEdit, godowns, toast }) {
  const [rows, setRows] = useState(null)
  const [items, setItems] = useState([])
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => financeApi.stockJournals().then(setRows).catch(() => setRows([])), [])
  useEffect(() => { load(); financeApi.stockItems().then(r => setItems(r.filter(i => !i.is_service && i.is_active))).catch(() => {}) }, [load])
  const line = () => ({ item: '', godown: '', to_godown: '', qty: '', value: '' })
  const setLine = (i, k, v) => setForm(f => ({ ...f, lines: f.lines.map((l, n) => (n === i ? { ...l, [k]: v } : l)) }))
  const save = async () => {
    setBusy(true)
    try {
      await financeApi.createStockJournal({ ...form, lines: form.lines.filter(l => l.item && l.qty) })
      toast('Stock journal saved')
      setForm(null)
      load()
    } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  const kinds = { TRANSFER: 'Move between godowns', ADJUST: 'Physical count difference (+ extra / − short)', CONSUME: 'Used up / written off' }
  return (
    <Card title="Stock journals" subtitle="Stock that moves without a sale or purchase" padded={false}
      actions={canEdit && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setForm({ kind: 'TRANSFER', date: todayISO(), narration: '', lines: [line()] })}><Icon d={ic.plus} size={14} /> New</button>}>
      {!rows ? <Spinner /> : rows.length === 0 ? <EmptyState title="No stock journals" /> : (
        <div style={{ overflowX: 'auto' }}>
          <table className="fin-table">
            <thead><tr><th>No.</th><th>Date</th><th>Kind</th><th>Items</th><th>Note</th><th /></tr></thead>
            <tbody>{rows.map(j => (
              <tr key={j.id} className="fin-row" style={{ opacity: j.is_cancelled ? 0.5 : 1 }}>
                <td>{j.number}</td><td>{fmtDate(j.date)}</td><td>{j.kind_label}{j.is_cancelled && ' (cancelled)'}</td>
                <td style={{ fontSize: 12.5 }}>{j.lines.map((l, i) => <div key={i}>{l.item} {Number(l.qty_in) ? `+${qty(l.qty_in)}` : `−${qty(l.qty_out)}`} {l.godown && `· ${l.godown}`}</div>)}</td>
                <td style={{ fontSize: 12.5 }}>{j.narration}</td>
                <td>{canEdit && !j.is_cancelled && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={async () => {
                  if (!window.confirm(`Cancel ${j.number}?`)) return
                  try { await financeApi.cancelStockJournal(j.id); toast('Cancelled'); load() } catch (e) { toast(apiError(e).message, 'error') }
                }}>Cancel</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <Modal open={!!form} title="New stock journal" onClose={() => setForm(null)} width={820}
        footer={<><button className="fin-btn fin-btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></>}>
        {form && (
          <div style={{ display: 'grid', gap: 12 }}>
            <Grid min={200}>
              <Field label="What happened"><select className="fin-input" value={form.kind} onChange={e => setForm(f => ({ ...f, kind: e.target.value }))}>{Object.entries(kinds).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
              <Field label="Date"><input type="date" className="fin-input" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} /></Field>
              <Field label="Note"><input className="fin-input" value={form.narration} onChange={e => setForm(f => ({ ...f, narration: e.target.value }))} /></Field>
            </Grid>
            {form.lines.map((l, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: `minmax(160px, 2fr) minmax(120px, 1fr) ${form.kind === 'TRANSFER' ? 'minmax(120px, 1fr) ' : ''}100px ${form.kind === 'ADJUST' ? '110px ' : ''}`, gap: 8, alignItems: 'end' }}>
                <Field label={i === 0 ? 'Item' : ''}><select className="fin-input" value={l.item} onChange={e => setLine(i, 'item', e.target.value)}><option value="">Choose…</option>{items.map(it => <option key={it.id} value={it.id}>{it.name} ({it.unit})</option>)}</select></Field>
                <Field label={i === 0 ? (form.kind === 'TRANSFER' ? 'From godown' : 'Godown') : ''}><select className="fin-input" value={l.godown} onChange={e => setLine(i, 'godown', e.target.value)}><option value="">—</option>{godowns.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
                {form.kind === 'TRANSFER' && <Field label={i === 0 ? 'To godown' : ''}><select className="fin-input" value={l.to_godown} onChange={e => setLine(i, 'to_godown', e.target.value)}><option value="">Choose…</option>{godowns.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>}
                <Field label={i === 0 ? (form.kind === 'ADJUST' ? 'Qty (+/−)' : 'Qty') : ''}><input className="fin-input fin-num" inputMode="decimal" value={l.qty} onChange={e => setLine(i, 'qty', e.target.value)} /></Field>
                {form.kind === 'ADJUST' && <Field label={i === 0 ? 'Value if extra' : ''}><input className="fin-input fin-num" inputMode="decimal" placeholder="avg cost" value={l.value} onChange={e => setLine(i, 'value', e.target.value)} /></Field>}
              </div>
            ))}
            <div><button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setForm(f => ({ ...f, lines: [...f.lines, line()] }))}><Icon d={ic.plus} size={14} /> Another item</button></div>
          </div>
        )}
      </Modal>
    </Card>
  )
}

/* ─────────────── Month-end valuation ─────────────── */
function Valuation({ canEdit, toast, onVoucher }) {
  const [asOf, setAsOf] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 0).toLocaleDateString('en-CA') })
  const [d, setD] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => financeApi.stockValuation(asOf).then(setD).catch(e => toast(apiError(e).message, 'error')), [asOf, toast])
  useEffect(() => { load() }, [load])
  const post = async () => {
    setBusy(true)
    try {
      const r = await financeApi.postStockValuation(asOf)
      toast(r.voucher_id ? (r.voucher_status === 'POSTED' ? `Posted ${r.voucher_number}` : 'Journal made — waiting for approval') : 'Books already match the stock value')
      load()
    } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Alert tone="info" title="Why this step">
        Purchases are booked as expenses. At each month-end the stock still on the shelf is put back into the Balance Sheet with one journal
        (Stock-in-Hand against Changes in Inventories), so the Profit &amp; Loss shows the true cost of what was sold. The month-end close checklist reminds you.
      </Alert>
      <Card>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="Value stock as on" style={{ width: 180 }}><input type="date" className="fin-input" value={asOf} onChange={e => setAsOf(e.target.value)} /></Field>
        </div>
      </Card>
      {!d ? <Spinner /> : <>
        <Grid min={200}>
          <Tile label={d.source === 'ERP' ? 'Stock value (ERP Inventory)' : 'Stock value (from movements)'} value={`₹${fmtAmt(d.stock_value)}`} />
          <Tile label={`${d.stock_ledger} in the books`} value={`₹${fmtAmt(d.book_value)}`} />
          <Tile label="Journal needed" value={`₹${fmtAmt(Math.abs(Number(d.difference)))}`} tone={Number(d.difference) ? 'warn' : 'good'}
            sub={Number(d.difference) ? (Number(d.difference) > 0 ? 'stock up — Dr Stock-in-Hand' : 'stock down — Cr Stock-in-Hand') : 'books match'} />
        </Grid>
        {d.source_note && <Alert tone="info">{d.source_note} Change the source in Finance → ERP postings → Settings.</Alert>}
        {d.pending && <Alert tone="warn">A stock journal is waiting for approval.</Alert>}
        {canEdit && <div><button className="fin-btn fin-btn-primary" disabled={busy || !Number(d.difference) || d.pending} onClick={post}><Icon d={ic.check} size={14} /> {busy ? 'Posting…' : 'Post the stock journal'}</button></div>}
        {d.last.length > 0 && (
          <Card title="Earlier valuations" padded={false}>
            <table className="fin-table">
              <thead><tr><th>As on</th><th style={{ textAlign: 'right' }}>Stock value</th><th style={{ textAlign: 'right' }}>Books before</th><th>Journal</th></tr></thead>
              <tbody>{d.last.map((v, i) => (
                <tr key={i} className="fin-row"><td>{fmtDate(v.as_of)}</td><td className="fin-num">{fmtAmt(v.stock_value)}</td><td className="fin-num">{fmtAmt(v.book_value)}</td>
                  <td>{v.voucher_id ? <button className="fin-link" onClick={() => onVoucher(v.voucher_id)}>{v.voucher_number || 'draft'}</button> : 'none needed'}</td></tr>
              ))}</tbody>
            </table>
          </Card>
        )}
      </>}
    </div>
  )
}

export default function Inventory({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const { can } = useAccess()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'summary'
  const [toastNode, toast] = useToast()
  const [godowns, setGodowns] = useState([])
  const [settings, setSettings] = useState(null)
  const [item, setItem] = useState(null)
  const loadGodowns = useCallback(() => financeApi.godowns().then(setGodowns).catch(() => {}), [])
  useEffect(() => { loadGodowns(); financeApi.getSettings().then(setSettings).catch(() => {}) }, [loadGodowns])
  const canEdit = can('inventory.manage')
  const onVoucher = id => navigate(`${base}/vouchers/${id}`)
  return (
    <Page>
      {toastNode}
      <PageBanner title="Inventory" compact subtitle="Stock counted from your purchase and sales vouchers, valued at weighted-average cost" />
      <Tabs value={tab} onChange={k => setParams({ tab: k })} tabs={[['summary', 'Stock summary'], ['items', 'Stock items'], ['godowns', 'Godowns', godowns.length], ['journals', 'Stock journals'], ['valuation', 'Month-end valuation']]} />
      {tab === 'summary' && <Summary godowns={godowns} onItem={setItem} enabled={settings?.inventory_enabled ?? true} />}
      {tab === 'items' && <Items canEdit={canEdit} godowns={godowns} toast={toast} />}
      {tab === 'godowns' && <Godowns canEdit={canEdit} godowns={godowns} reload={loadGodowns} toast={toast} />}
      {tab === 'journals' && <Journals canEdit={canEdit} godowns={godowns.filter(g => g.is_active)} toast={toast} />}
      {tab === 'valuation' && <Valuation canEdit={canEdit} toast={toast} onVoucher={onVoucher} />}
      <ItemLedger item={item} onClose={() => setItem(null)} onVoucher={onVoucher} />
      <p style={{ fontSize: 12, color: MUTED, marginTop: 16 }}>Tip: on a Purchase or Sales voucher, pick the stock item in an item row — the ledger, HSN, unit, rate and GST fill in by themselves.</p>
    </Page>
  )
}
