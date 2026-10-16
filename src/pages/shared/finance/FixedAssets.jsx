// pages/shared/finance/FixedAssets.jsx
// Asset register, monthly depreciation, disposal, Companies Act schedule and Income-tax block depreciation.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import { BORDER, MUTED, apiError, exportExcel, fmtAmt, fmtDate, financeBase, ic, todayISO, useAccess, useLedgers, useToast } from './financeCore'
import { Alert, AmountInput, Card, EmptyState, Field, Grid, Icon, LedgerPicker, Modal, Page, PageBanner, Spinner } from './financeUI'

const TABS = [['register', 'Asset register'], ['depreciation', 'Run depreciation'], ['schedule', 'Companies Act schedule'], ['it', 'Income-tax depreciation'], ['categories', 'Categories']]
const lastMonthEnd = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 0).toLocaleDateString('en-CA') }

export default function FixedAssets({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'register'
  const { can } = useAccess()
  const [toastNode, toast] = useToast()
  const [cats, setCats] = useState(null)
  const loadCats = useCallback(() => financeApi.assetCategories().then(setCats).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { loadCats() }, [loadCats])
  const allowed = can('assets.manage')

  if (!cats) return <Page><Spinner /></Page>
  return (
    <Page>
      {toastNode}
      <PageBanner title="Fixed assets" subtitle="Everything the company owns, what it is worth today, and depreciation posted every month" compact />
      {cats.length === 0 ? (
        <Card><EmptyState title="Set up asset categories first" message="Categories decide the ledgers and depreciation rates. Start with the standard six (buildings, plant & machinery, furniture, vehicles, computers, office equipment) — you can change them."
          action={allowed && <button className="fin-btn fin-btn-primary" onClick={() => financeApi.defaultAssetCategories().then(() => { toast('Standard categories created'); loadCats() }).catch(e => toast(apiError(e).message, 'error'))}>Create standard categories</button>} /></Card>
      ) : (
        <>
          <div role="tablist" style={{ display: 'flex', gap: 2, borderBottom: `1px solid ${BORDER}`, marginBottom: 14, overflowX: 'auto', background: '#fff', borderRadius: '10px 10px 0 0', padding: '0 8px' }}>
            {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`fin-tab ${tab === k ? 'fin-tab-active' : ''}`} onClick={() => setParams({ tab: k })}>{l}</button>)}
          </div>
          {tab === 'register' && <Register cats={cats} allowed={allowed} toast={toast} navigate={navigate} base={base} />}
          {tab === 'depreciation' && <Depreciation allowed={allowed} toast={toast} navigate={navigate} base={base} />}
          {tab === 'schedule' && <YearReport kind="schedule" toast={toast} />}
          {tab === 'it' && <YearReport kind="it" toast={toast} />}
          {tab === 'categories' && <Categories cats={cats} allowed={allowed} toast={toast} onChanged={loadCats} />}
        </>
      )}
    </Page>
  )
}

/* ─────────────── Register ─────────────── */
function Register({ cats, allowed, toast, navigate, base }) {
  const [r, setR] = useState(null)
  const [edit, setEdit] = useState(null)
  const [disposing, setDisposing] = useState(null)
  const [showDisposed, setShowDisposed] = useState(false)
  const load = useCallback(() => financeApi.assetRegister().then(setR).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  if (!r) return <Spinner />
  const rows = r.rows.filter(x => showDisposed || x.status === 'ACTIVE')
  return (
    <>
      <Grid min={200} style={{ marginBottom: 14 }}>
        {[['Cost (gross block)', r.totals.cost], ['Depreciation to date', r.totals.accumulated], ['Book value today', r.totals.wdv], ['Assets in use', r.rows.filter(x => x.status === 'ACTIVE').length]].map(([l, v]) => (
          <div key={l} style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: MUTED, textTransform: 'uppercase' }}>{l}</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{l === 'Assets in use' ? v : `₹${fmtAmt(v)}`}</div>
          </div>))}
      </Grid>
      <Card title="Asset register" subtitle={`As on ${fmtDate(r.as_of)}`} padded={false}
        actions={<>
          <label style={{ fontSize: 12.5, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={showDisposed} onChange={e => setShowDisposed(e.target.checked)} /> Show sold / scrapped</label>
          <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => exportExcel('Fixed asset register', `As on ${r.as_of}`, [
            { key: 'code', label: 'Code' }, { key: 'name', label: 'Asset' }, { key: 'category', label: 'Category' }, { key: 'put_to_use_date', label: 'In use from' },
            { key: 'cost', label: 'Cost', type: 'amount' }, { key: 'accumulated', label: 'Depreciation', type: 'amount' }, { key: 'wdv', label: 'Book value', type: 'amount' }], r.rows)}><Icon d={ic.download} size={13} /> Excel</button>
          {allowed && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setEdit({ name: '', category: cats[0].id, purchase_date: todayISO(), put_to_use_date: todayISO(), cost: '', location: '', supplier: '', invoice_number: '', opening_accum_dep: '0' })}><Icon d={ic.plus} size={13} /> Add asset</button>}
        </>}>
        {rows.length === 0 ? <EmptyState title="No assets yet" message="Add each machine, vehicle, computer or building the company owns." /> : (
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr><th>Code</th><th>Asset</th><th>Category</th><th>In use from</th><th style={{ textAlign: 'right' }}>Cost</th><th style={{ textAlign: 'right' }}>Depreciation</th><th style={{ textAlign: 'right' }}>Book value</th><th style={{ textAlign: 'right' }}>Per month</th><th /></tr></thead>
              <tbody>{rows.map(a => (
                <tr key={a.id} className="fin-row" style={{ opacity: a.status === 'ACTIVE' ? 1 : 0.55 }}>
                  <td style={{ color: MUTED }}>{a.code}</td>
                  <td><div style={{ fontWeight: 600 }}>{a.name}</div><div style={{ fontSize: 11, color: MUTED }}>{[a.location, a.cost_centre, a.status === 'DISPOSED' && `disposed ${fmtDate(a.disposal_date)}`].filter(Boolean).join(' · ')}</div></td>
                  <td style={{ fontSize: 12.5 }}>{a.category} <span style={{ color: MUTED }}>({a.method})</span></td>
                  <td>{fmtDate(a.put_to_use_date)}</td>
                  <td className="fin-num">{fmtAmt(a.cost)}</td><td className="fin-num">{fmtAmt(a.accumulated)}</td>
                  <td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(a.wdv)}</td><td className="fin-num" style={{ color: MUTED }}>{fmtAmt(a.monthly)}</td>
                  <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>{allowed && a.status === 'ACTIVE' && <button className="fin-link" style={{ fontSize: 12.5 }} onClick={() => setDisposing(a)}>Sell / scrap</button>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
      <AssetModal value={edit} cats={cats} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); toast('Asset added'); load() }} />
      <DisposeModal asset={disposing} onClose={() => setDisposing(null)} onDone={res => { setDisposing(null); toast(`${res.voucher_number || 'Disposal voucher'} — ${Number(res.profit_or_loss) >= 0 ? 'profit' : 'loss'} ₹${fmtAmt(Math.abs(res.profit_or_loss))}`); load() }} navigate={navigate} base={base} />
    </>
  )
}

function AssetModal({ value, cats, onClose, onSaved }) {
  const [f, setF] = useState(value)
  const [ccs, setCcs] = useState([])
  const [err, setErr] = useState(null)
  useEffect(() => { setF(value); setErr(null); if (value) financeApi.costCentres().then(setCcs).catch(() => {}) }, [value])
  if (!f) return null
  const set = p => setF(x => ({ ...x, ...p }))
  const cat = cats.find(c => c.id === f.category)
  const save = () => financeApi.saveAsset(null, { ...f, cost_centre: f.cost_centre || null }).then(onSaved).catch(e => setErr(apiError(e).message))
  return (
    <Modal open title="Add a fixed asset" width={680} onClose={onClose}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!f.name || !Number(f.cost)} onClick={save}>Add asset</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        {err && <Alert>{err}</Alert>}
        <Grid min={200}>
          <Field label="Asset name" required><input className="fin-input" autoFocus value={f.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. CNC lathe, Innova car" /></Field>
          <Field label="Category" required hint={cat ? `${cat.method} · ${cat.method === 'SLM' ? `${cat.useful_life_years} yrs life` : `${cat.wdv_rate}% a year`} · residual ${cat.residual_pct}%` : ''}>
            <select className="fin-input" value={f.category} onChange={e => set({ category: e.target.value })}>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </Field>
          <Field label="Cost (₹)" required hint="Price + freight + installation, excluding GST you can claim back"><AmountInput value={f.cost} onChange={v => set({ cost: v })} /></Field>
          <Field label="Bought on"><input type="date" className="fin-input" value={f.purchase_date} onChange={e => set({ purchase_date: e.target.value })} /></Field>
          <Field label="Put to use on" hint="Depreciation starts from this date"><input type="date" className="fin-input" value={f.put_to_use_date} onChange={e => set({ put_to_use_date: e.target.value })} /></Field>
          <Field label="Location"><input className="fin-input" value={f.location} onChange={e => set({ location: e.target.value })} /></Field>
          <Field label="Cost centre"><select className="fin-input" value={f.cost_centre || ''} onChange={e => set({ cost_centre: e.target.value })}><option value="">—</option>{ccs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Supplier"><input className="fin-input" value={f.supplier} onChange={e => set({ supplier: e.target.value })} /></Field>
          <Field label="Invoice no."><input className="fin-input" value={f.invoice_number} onChange={e => set({ invoice_number: e.target.value })} /></Field>
          <Field label="Depreciation already charged (₹)" hint="Only for assets bought before these books began"><AmountInput value={f.opening_accum_dep} onChange={v => set({ opening_accum_dep: v })} /></Field>
        </Grid>
        <p style={{ margin: 0, fontSize: 12, color: MUTED }}>This adds the asset to the register. The purchase itself is recorded with a Purchase or Payment voucher debiting “{cat?.asset_ledger_name}”.</p>
      </div>
    </Modal>
  )
}

function DisposeModal({ asset, onClose, onDone }) {
  const { ledgers } = useLedgers()
  const [f, setF] = useState({ date: todayISO(), sale_amount: '', proceeds_ledger: '' })
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { setErr(null); setF({ date: todayISO(), sale_amount: '', proceeds_ledger: '' }) }, [asset])
  if (!asset) return null
  const result = Number(f.sale_amount || 0) - Number(asset.wdv)
  const go = () => { setBusy(true); financeApi.disposeAsset(asset.id, f).then(onDone).catch(e => setErr(apiError(e).message)).finally(() => setBusy(false)) }
  return (
    <Modal open title={`Sell or scrap ${asset.name}`} subtitle={`Book value today ₹${fmtAmt(asset.wdv)}`} onClose={onClose}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-danger" disabled={busy || (Number(f.sale_amount) > 0 && !f.proceeds_ledger)} onClick={go}>{busy ? 'Posting…' : 'Dispose asset'}</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        {err && <Alert>{err}</Alert>}
        <Grid min={180}>
          <Field label="Date"><input type="date" className="fin-input" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Sold for (₹)" hint="0 if scrapped"><AmountInput value={f.sale_amount} onChange={v => setF({ ...f, sale_amount: v })} /></Field>
        </Grid>
        {Number(f.sale_amount) > 0 && <Field label="Money received in / buyer" required><LedgerPicker ledgers={ledgers} value={f.proceeds_ledger} onChange={id => setF({ ...f, proceeds_ledger: id })} filter={l => ['BANK', 'CASH', 'CUSTOMER'].includes(l.kind)} /></Field>}
        <Alert tone={result >= 0 ? 'success' : 'warn'}>{result >= 0 ? 'Profit' : 'Loss'} on disposal: ₹{fmtAmt(Math.abs(result))}. Cost and depreciation are removed and the {result >= 0 ? 'profit' : 'loss'} is booked automatically.</Alert>
      </div>
    </Modal>
  )
}

/* ─────────────── Depreciation ─────────────── */
function Depreciation({ allowed, toast, navigate, base }) {
  const [period, setPeriod] = useState(lastMonthEnd())
  const [pv, setPv] = useState(null)
  const [runs, setRuns] = useState([])
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    setPv(null)
    Promise.all([financeApi.depreciationPreview(period), financeApi.depreciationRuns()]).then(([p, r]) => { setPv(p); setRuns(r) }).catch(e => toast(apiError(e).message, 'error'))
  }, [period, toast])
  useEffect(() => { load() }, [load])
  const run = async () => {
    setBusy(true)
    try { const r = await financeApi.runDepreciation(period); toast(r.voucher_status === 'POSTED' ? `Posted ${r.voucher_number} · ₹${fmtAmt(r.total)}` : 'Depreciation journal created — waiting for approval'); load() }
    catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title="Charge depreciation" subtitle="Charges every month not yet charged, up to the date you pick, in one journal voucher"
        actions={<><input type="date" className="fin-input" aria-label="Up to" value={period} onChange={e => setPeriod(e.target.value)} style={{ width: 160 }} />
          {allowed && <button className="fin-btn fin-btn-primary" disabled={busy || !pv?.rows.length} onClick={run}><Icon d={ic.check} size={14} /> Post ₹{fmtAmt(pv?.total || 0)}</button>}</>} padded={false}>
        {!pv ? <Spinner /> : pv.rows.length === 0 ? <EmptyState title="Nothing to charge" message="Every asset is depreciated up to this date." /> : (
          <table className="fin-table">
            <thead><tr><th>Asset</th><th>Category</th><th>From</th><th>Months</th><th style={{ textAlign: 'right' }}>Book value before</th><th style={{ textAlign: 'right' }}>Depreciation</th><th style={{ textAlign: 'right' }}>Book value after</th></tr></thead>
            <tbody>{pv.rows.map(x => (
              <tr key={x.asset_id} className="fin-row"><td style={{ fontWeight: 600 }}>{x.code} {x.name}</td><td>{x.category}</td><td>{fmtDate(x.from)}</td><td>{x.months}</td>
                <td className="fin-num">{fmtAmt(x.opening_wdv)}</td><td className="fin-num" style={{ fontWeight: 700 }}>{fmtAmt(x.amount)}</td><td className="fin-num">{fmtAmt(x.closing_wdv)}</td></tr>
            ))}</tbody>
            <tfoot><tr><td colSpan={5}>Total</td><td className="fin-num">{fmtAmt(pv.total)}</td><td /></tr></tfoot>
          </table>
        )}
      </Card>
      <Card title="Past runs" padded={false}>
        {runs.length === 0 ? <EmptyState title="No depreciation charged yet" /> : (
          <table className="fin-table">
            <thead><tr><th>Up to</th><th>Assets</th><th style={{ textAlign: 'right' }}>Amount</th><th>Voucher</th><th /></tr></thead>
            <tbody>{runs.map((r, i) => (
              <tr key={r.id} className="fin-row"><td>{fmtDate(r.period_end)}</td><td>{r.assets}</td><td className="fin-num">{fmtAmt(r.total)}</td>
                <td>{r.voucher_id ? <button className="fin-link" onClick={() => navigate(`${base}/vouchers/${r.voucher_id}`)}>{r.voucher_number || 'Draft / awaiting approval'}</button> : '—'}</td>
                <td style={{ textAlign: 'right' }}>{allowed && i === 0 && <button className="fin-link" style={{ color: '#dc2626', fontSize: 12.5 }} onClick={() => {
                  if (!window.confirm('Undo this run? A posted journal is reversed; a draft is deleted.')) return
                  financeApi.undoDepreciation(r.id).then(() => { toast('Run undone'); load() }).catch(e => toast(apiError(e).message, 'error'))
                }}>Undo</button>}</td></tr>
            ))}</tbody>
          </table>
        )}
      </Card>
    </div>
  )
}

/* ─────────────── Year reports ─────────────── */
function YearReport({ kind, toast }) {
  const [years, setYears] = useState([])
  const [fy, setFy] = useState('')
  const [r, setR] = useState(null)
  useEffect(() => { financeApi.financialYears().then(y => { setYears(y); setFy(y.find(x => !x.is_closed)?.id || y[0]?.id || '') }).catch(() => {}) }, [])
  useEffect(() => {
    if (!fy) return
    setR(null)
    ;(kind === 'schedule' ? financeApi.assetSchedule({ fy }) : financeApi.assetIncomeTax({ fy })).then(setR).catch(e => toast(apiError(e).message, 'error'))
  }, [fy, kind, toast])
  const cols = kind === 'schedule'
    ? [['category', 'Category'], ['gross_opening', 'Gross — opening'], ['additions', 'Additions'], ['disposals', 'Disposals'], ['gross_closing', 'Gross — closing'],
       ['dep_opening', 'Dep. — opening'], ['dep_for_year', 'For the year'], ['dep_on_disposals', 'On disposals'], ['dep_closing', 'Dep. — closing'], ['net_closing', 'Net block']]
    : [['block', 'Block'], ['rate', 'Rate %'], ['opening_wdv', 'Opening WDV'], ['additions_180_plus', 'Added (180+ days)'], ['additions_under_180', 'Added (<180 days, half rate)'],
       ['sales', 'Sold'], ['depreciation', 'Depreciation'], ['closing_wdv', 'Closing WDV']]
  return (
    <Card title={kind === 'schedule' ? 'Fixed asset schedule (Companies Act)' : 'Depreciation as per Income-tax Act (block of assets)'}
      subtitle={kind === 'schedule' ? 'Note to accounts: gross block, depreciation and net block by category' : 'For the tax computation. Assets used less than 180 days get half the rate in the year they are bought.'}
      actions={<select className="fin-input" aria-label="Financial year" style={{ width: 130 }} value={fy} onChange={e => setFy(e.target.value)}>{years.map(y => <option key={y.id} value={y.id}>FY {y.name}</option>)}</select>} padded={false}>
      {!r ? <Spinner /> : r.rows.length === 0 ? <EmptyState title="No assets in this year" /> : (
        <div style={{ overflowX: 'auto' }}>
          <table className="fin-table">
            <thead><tr>{cols.map(([k, l], i) => <th key={k} style={{ textAlign: i ? 'right' : 'left' }}>{l}</th>)}</tr></thead>
            <tbody>{r.rows.map((x, i) => <tr key={i} className="fin-row">{cols.map(([k], j) => <td key={k} className={j ? 'fin-num' : ''} style={{ fontWeight: j ? 400 : 600 }}>{j && k !== 'rate' ? fmtAmt(x[k]) : x[k]}</td>)}</tr>)}</tbody>
            <tfoot><tr>{cols.map(([k], j) => <td key={k} className={j ? 'fin-num' : ''}>{j === 0 ? 'Total' : k === 'rate' ? '' : fmtAmt(r.totals[k] || 0)}</td>)}</tr></tfoot>
          </table>
        </div>
      )}
    </Card>
  )
}

/* ─────────────── Categories ─────────────── */
function Categories({ cats, allowed, toast, onChanged }) {
  const { ledgers } = useLedgers()
  const [edit, setEdit] = useState(null)
  const save = () => financeApi.saveAssetCategory(edit.id, edit).then(() => { setEdit(null); toast('Category saved'); onChanged() }).catch(e => toast(apiError(e).message, 'error'))
  return (
    <Card title="Asset categories" subtitle="Rates are the Companies Act Schedule II lives and income-tax block rates — confirm with your CA" padded={false}
      actions={allowed && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setEdit({ name: '', method: 'SLM', useful_life_years: '10', wdv_rate: '0', residual_pct: '5', it_block_rate: '15', asset_ledger: '', accum_dep_ledger: '', dep_expense_ledger: '' })}><Icon d={ic.plus} size={13} /> Add category</button>}>
      <table className="fin-table">
        <thead><tr><th>Category</th><th>Method</th><th>Life / rate</th><th>Residual</th><th>IT rate</th><th>Ledgers</th><th>Assets</th><th /></tr></thead>
        <tbody>{cats.map(c => (
          <tr key={c.id} className="fin-row">
            <td style={{ fontWeight: 600 }}>{c.name}</td><td>{c.method}</td><td>{c.method === 'SLM' ? `${Number(c.useful_life_years)} years` : `${Number(c.wdv_rate)}% a year`}</td>
            <td>{Number(c.residual_pct)}%</td><td>{Number(c.it_block_rate)}%</td>
            <td style={{ fontSize: 11.5, color: MUTED }}>{c.asset_ledger_name} · {c.accum_dep_ledger_name} · {c.dep_expense_ledger_name}</td>
            <td>{c.asset_count}</td>
            <td>{allowed && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setEdit(c)}><Icon d={ic.edit} size={13} /></button>}</td>
          </tr>
        ))}</tbody>
      </table>
      {edit && (
        <Modal open title={edit.id ? `Edit ${edit.name}` : 'New category'} width={680} onClose={() => setEdit(null)}
          footer={<><button className="fin-btn fin-btn-outline" onClick={() => setEdit(null)}>Cancel</button><button className="fin-btn fin-btn-primary" onClick={save}>Save</button></>}>
          <Grid min={190}>
            <Field label="Name" required><input className="fin-input" value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Method"><select className="fin-input" value={edit.method} onChange={e => setEdit({ ...edit, method: e.target.value })}><option value="SLM">Straight line (SLM)</option><option value="WDV">Written-down value (WDV)</option></select></Field>
            {edit.method === 'SLM'
              ? <Field label="Useful life (years)"><input className="fin-input" value={edit.useful_life_years} onChange={e => setEdit({ ...edit, useful_life_years: e.target.value })} /></Field>
              : <Field label="WDV rate % a year"><input className="fin-input" value={edit.wdv_rate} onChange={e => setEdit({ ...edit, wdv_rate: e.target.value })} /></Field>}
            <Field label="Residual value %"><input className="fin-input" value={edit.residual_pct} onChange={e => setEdit({ ...edit, residual_pct: e.target.value })} /></Field>
            <Field label="Income-tax block rate %"><input className="fin-input" value={edit.it_block_rate} onChange={e => setEdit({ ...edit, it_block_rate: e.target.value })} /></Field>
            <Field label="Asset ledger" required><LedgerPicker ledgers={ledgers} value={edit.asset_ledger} onChange={id => setEdit({ ...edit, asset_ledger: id })} filter={l => l.nature === 'ASSET'} /></Field>
            <Field label="Accumulated depreciation ledger" required><LedgerPicker ledgers={ledgers} value={edit.accum_dep_ledger} onChange={id => setEdit({ ...edit, accum_dep_ledger: id })} filter={l => l.nature === 'ASSET'} /></Field>
            <Field label="Depreciation expense ledger" required><LedgerPicker ledgers={ledgers} value={edit.dep_expense_ledger} onChange={id => setEdit({ ...edit, dep_expense_ledger: id })} filter={l => l.nature === 'EXPENSE'} /></Field>
          </Grid>
        </Modal>
      )}
    </Card>
  )
}
