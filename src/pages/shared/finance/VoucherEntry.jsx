// pages/shared/finance/VoucherEntry.jsx
// One keyboard-first entry screen for all nine voucher types.
//   account mode  → Payment, Receipt, Contra   (one cash/bank account + particulars, like Tally single entry)
//   invoice mode  → Purchase, Sales, Expense, Credit Note, Debit Note   (party + item lines, GST, TDS, round off)
//   journal mode  → Journal   (free Dr/Cr lines)
// Whatever the mode, the screen builds plain Dr/Cr lines, shows them live, and the server posts exactly those.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import LedgerForm from './LedgerForm'
import {
  ACCENT, BORDER, CR, DR, MUTED, PRIMARY, VOUCHER_ORDER, VOUCHER_TYPES, apiError, fmtAmt, fmtDate, fmtDrCr, financeBase, fromPaise, ic, toPaise, todayISO, useFinanceSetup, useHotkeys, useLedgers, useToast,
} from './financeCore'
import {
  Alert, AmountInput, Card, Field, Icon, LedgerPicker, Page, SetupRequired, Spinner, StatusBadge,
} from './financeUI'

let keySeq = 0
const newKey = () => `r${++keySeq}`
const CASH_BANK = ['BANK', 'CASH']
const PARTY = ['CUSTOMER', 'VENDOR']
const isCashBank = l => !!l && CASH_BANK.includes(l.kind)
const isParty = l => !!l && PARTY.includes(l.kind)

const emptyRow = (side = '') => ({ key: newKey(), ledger: '', side, amount: '', bill_type: '', bill_reference: '', bill_due_date: '', cost_centre: '', narration: '' })
const emptyItem = () => ({ key: newKey(), ledger: '', description: '', hsn: '', qty: '', unit: 'NOS', rate: '', amount: '', gst_rate: '18', cost_centre: '', stock_item: '', godown: '' })
const STOCK_TYPES = ['PURCHASE', 'SALES', 'CREDIT_NOTE', 'DEBIT_NOTE']
const OUTWARD = ['SALES', 'DEBIT_NOTE']

const ACCOUNT = {
  PAYMENT: { accountLabel: 'Paid from', accountHint: 'Cash or bank', accountSide: 'CR', rowSide: 'DR', rowsLabel: 'Paid to', rowFilter: l => !isCashBank(l) },
  RECEIPT: { accountLabel: 'Received into', accountHint: 'Cash or bank', accountSide: 'DR', rowSide: 'CR', rowsLabel: 'Received from', rowFilter: l => !isCashBank(l) },
  CONTRA:  { accountLabel: 'Transfer from', accountHint: 'Cash or bank giving the money', accountSide: 'CR', rowSide: 'DR', rowsLabel: 'Transfer to', rowFilter: isCashBank },
}

const INVOICE = {
  PURCHASE:    { partyLabel: 'Supplier', partySide: 'CR', itemSide: 'DR', tax: 'input', tds: true, billType: 'NEW_REF', refLabel: 'Supplier bill no.', itemLabel: 'Purchase / expense ledger',
                 partyFilter: isParty, itemFilter: l => !isCashBank(l) && !isParty(l) && l.kind !== 'TAX' && ['EXPENSE', 'ASSET'].includes(l.nature) },
  EXPENSE:     { partyLabel: 'Paid from', partySide: 'CR', itemSide: 'DR', tax: 'input', tds: true, billType: 'NEW_REF', refLabel: 'Bill no.', itemLabel: 'Expense ledger',
                 partyFilter: l => isCashBank(l) || isParty(l), itemFilter: l => l.nature === 'EXPENSE' },
  SALES:       { partyLabel: 'Customer', partySide: 'DR', itemSide: 'CR', tax: 'output', tds: false, tcs: true, billType: 'NEW_REF', refLabel: 'Invoice no.', itemLabel: 'Sales / income ledger',
                 partyFilter: isParty, itemFilter: l => !isCashBank(l) && !isParty(l) && l.kind !== 'TAX' && ['INCOME', 'ASSET'].includes(l.nature) },
  CREDIT_NOTE: { partyLabel: 'Customer', partySide: 'CR', itemSide: 'DR', tax: 'output', tds: false, billType: 'AGST_REF', refLabel: 'Credit note no.', itemLabel: 'Sales return / discount ledger',
                 partyFilter: isParty, itemFilter: l => l.nature === 'INCOME' },
  DEBIT_NOTE:  { partyLabel: 'Supplier', partySide: 'DR', itemSide: 'CR', tax: 'input', tds: false, billType: 'AGST_REF', refLabel: 'Debit note no.', itemLabel: 'Purchase return ledger',
                 partyFilter: isParty, itemFilter: l => ['EXPENSE', 'ASSET'].includes(l.nature) },
}

const TYPE_KEYS = { F4: 'CONTRA', F5: 'PAYMENT', F6: 'RECEIPT', F7: 'JOURNAL', F8: 'SALES', F9: 'PURCHASE', 'Alt+F5': 'EXPENSE', 'Ctrl+F8': 'CREDIT_NOTE', 'Ctrl+F9': 'DEBIT_NOTE' }
const LAST_DATE_KEY = 'fin_last_voucher_date'
const lastDate = () => { try { return sessionStorage.getItem(LAST_DATE_KEY) || todayISO() } catch { return todayISO() } }
const rememberDate = d => { try { sessionStorage.setItem(LAST_DATE_KEY, d) } catch { /* private mode */ } }
const addDays = (iso, days) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + Number(days || 0)); return d.toLocaleDateString('en-CA') }
const opposite = side => (side === 'DR' ? 'CR' : 'DR')

function freshState(type, date = lastDate()) {
  return {
    date, narration: '', reference_number: '', reference_date: '', payment_mode: '', instrument_number: '', instrument_date: '',
    account: '', rows: [emptyRow(ACCOUNT[type]?.rowSide || 'DR')],
    journal: [emptyRow('DR'), emptyRow('CR')],
    party: '', items: [emptyItem()], interState: false, interStateManual: false,
    tds: { enabled: false, ledger: '', rate: '', section: '', base: '', reason: '', auto: true }, roundOff: true, dueDate: '', againstBill: '',
    currency: '', exchangeRate: '', autoReverseDate: '', branch: '', tags: {},
  }
}

/** Rebuild screen state from a saved voucher: exact when entry_meta exists, otherwise from its Dr/Cr lines. */
function stateFromVoucher(v, byId, keepDate = true) {
  const base = freshState(v.voucher_type, keepDate ? v.voucher_date : lastDate())
  const header = {
    currency: v.currency || '', exchangeRate: v.exchange_rate ? String(Number(v.exchange_rate)) : '', autoReverseDate: keepDate ? (v.auto_reverse_date || '') : '',
    narration: v.narration || '', reference_number: v.reference_number || '', reference_date: v.reference_date || '',
    payment_mode: v.payment_mode || '', instrument_number: v.instrument_number || '', instrument_date: v.instrument_date || '',
    branch: v.branch || '', tags: v.tags || {},
  }
  const meta = v.entry_meta || {}
  const rekey = rows => (rows || []).map(r => ({ ...r, key: newKey() }))
  if (meta.mode && meta.mode === VOUCHER_TYPES[v.voucher_type]?.mode) {
    return { state: { ...base, ...header, ...meta, rows: rekey(meta.rows?.length ? meta.rows : base.rows), journal: rekey(meta.journal?.length ? meta.journal : base.journal), items: rekey(meta.items?.length ? meta.items : base.items), date: base.date }, forceJournal: false }
  }
  const lines = (v.lines || []).map(l => ({ ...emptyRow(l.side), ledger: l.ledger, side: l.side, amount: l.amount, bill_type: l.bill_type || '', bill_reference: l.bill_reference || '', bill_due_date: l.bill_due_date || '', cost_centre: l.cost_centre || '', narration: l.narration || '' }))
  const cfg = ACCOUNT[v.voucher_type]
  if (cfg) {
    const accountLine = lines.find(l => l.side === cfg.accountSide && isCashBank(byId[l.ledger]))
    const rows = lines.filter(l => l !== accountLine)
    if (accountLine && rows.every(r => r.side === cfg.rowSide)) {
      return { state: { ...base, ...header, account: accountLine.ledger, rows }, forceJournal: false }
    }
  }
  return { state: { ...base, ...header, journal: lines.length ? lines : base.journal }, forceJournal: true }
}

/* ─────────────────────────────────────────────
   LINE GENERATION — the whole screen reduces to this
───────────────────────────────────────────── */
function computeInvoice(type, s, settings) {
  const cfg = INVOICE[type]
  let taxable = 0, cgst = 0, sgst = 0, igst = 0
  const itemLines = {}
  s.items.forEach(it => {
    const amt = toPaise(it.amount)
    if (!it.ledger || amt <= 0) return
    taxable += amt
    const k = `${it.ledger}|${it.cost_centre || ''}`
    itemLines[k] = (itemLines[k] || 0) + amt
    const tax = Math.round(amt * Number(it.gst_rate || 0) / 100)
    if (s.interState) igst += tax
    else { const half = Math.round(tax / 2); cgst += half; sgst += tax - half }
  })
  const taxTotal = cgst + sgst + igst
  const tdsBase = s.tds.base !== '' && s.tds.base !== undefined && s.tds.section ? toPaise(s.tds.base) : taxable
  const tds = cfg.tds && s.tds.enabled ? Math.round(tdsBase * Number(s.tds.rate || 0) / 10000) * 100 : 0
  const gross = taxable + taxTotal
  const total = s.roundOff ? Math.round(gross / 100) * 100 : gross
  const roundOff = total - gross
  const tcsBase = s.tds.base !== '' && s.tds.base !== undefined && s.tds.section ? toPaise(s.tds.base) : total
  const tcs = cfg.tcs && s.tds.enabled ? Math.round(tcsBase * Number(s.tds.rate || 0) / 10000) * 100 : 0
  const partyAmount = total - tds + tcs

  const lines = []
  Object.entries(itemLines).forEach(([k, paise]) => {
    const [ledger, cost_centre] = k.split('|')
    lines.push({ ledger, side: cfg.itemSide, paise, cost_centre })
  })
  const taxLedger = kind => settings?.[`${cfg.tax}_${kind}_ledger`]
  if (cgst) lines.push({ ledger: taxLedger('cgst'), side: cfg.itemSide, paise: cgst, tax: 'CGST' })
  if (sgst) lines.push({ ledger: taxLedger('sgst'), side: cfg.itemSide, paise: sgst, tax: 'SGST' })
  if (igst) lines.push({ ledger: taxLedger('igst'), side: cfg.itemSide, paise: igst, tax: 'IGST' })
  if (roundOff) lines.push({ ledger: settings?.round_off_ledger, side: roundOff > 0 ? cfg.itemSide : opposite(cfg.itemSide), paise: Math.abs(roundOff) })
  if (tds) lines.push({ ledger: s.tds.ledger, side: cfg.partySide, paise: tds })
  if (tcs) lines.push({ ledger: s.tds.ledger, side: cfg.itemSide, paise: tcs })
  if (s.party && partyAmount > 0) {
    let bill = {}
    if (cfg.billType === 'NEW_REF' && s.reference_number) bill = { bill_type: 'NEW_REF', bill_reference: s.reference_number, bill_due_date: s.dueDate }
    else if (cfg.billType === 'AGST_REF' && s.againstBill) bill = { bill_type: 'AGST_REF', bill_reference: s.againstBill }
    lines.push({ ledger: s.party, side: cfg.partySide, paise: partyAmount, ...bill })
  }
  return { lines, taxable, cgst, sgst, igst, taxTotal, tds, tcs, roundOff, total, partyAmount }
}

function toRupees(lines, s) {
  const rate = Number(s.exchangeRate)
  if (!s.currency || !rate) return lines
  const out = lines.map(l => ({ ...l, fc: l.paise, paise: Math.round(l.paise * rate) }))
  const diff = out.filter(l => l.side === 'DR').reduce((a, l) => a + l.paise, 0) - out.filter(l => l.side === 'CR').reduce((a, l) => a + l.paise, 0)
  if (diff) {
    const fixSide = diff > 0 ? 'CR' : 'DR'
    const big = out.filter(l => l.side === fixSide).sort((a, b) => b.paise - a.paise)[0]
    if (big) big.paise += Math.abs(diff)
  }
  return out
}

function buildLines(type, mode, s, settings) {
  return toRupees(buildDocLines(type, mode, s, settings), s)
}

function buildDocLines(type, mode, s, settings) {
  if (mode === 'invoice') return computeInvoice(type, s, settings).lines
  if (mode === 'account') {
    const cfg = ACCOUNT[type]
    const rows = s.rows.filter(r => r.ledger && toPaise(r.amount) > 0)
    const total = rows.reduce((a, r) => a + toPaise(r.amount), 0)
    const lines = rows.map(r => ({ ...r, side: cfg.rowSide, paise: toPaise(r.amount) }))
    if (s.account && total > 0) lines.push({ ledger: s.account, side: cfg.accountSide, paise: total })
    return lines
  }
  return s.journal.filter(r => r.ledger && toPaise(r.amount) > 0).map(r => ({ ...r, paise: toPaise(r.amount) }))
}

/* ─────────────────────────────────────────────
   PIECES
───────────────────────────────────────────── */
const th = { padding: '8px 10px', fontSize: 11, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '.04em', textAlign: 'left', borderBottom: `1px solid ${BORDER}`, whiteSpace: 'nowrap', background: '#f8fafc' }
const td = { padding: '6px 8px', verticalAlign: 'top', borderBottom: '1px solid #f1f5f9' }

function BillControls({ row, ledger, bills, onChange }) {
  if (!ledger?.is_bill_wise) return <span style={{ fontSize: 12, color: '#cbd5e1' }}>—</span>
  const pending = (bills || []).filter(b => b.side === opposite(row.side))
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '112px minmax(120px, 1fr)', gap: 6 }}>
      <select className="fin-input" aria-label="Bill type" value={row.bill_type || 'ON_ACCOUNT'} style={{ padding: '7px 8px', fontSize: 12.5 }}
        onChange={e => onChange({ bill_type: e.target.value, bill_reference: '', bill_due_date: '' })}>
        <option value="AGST_REF">Agst Ref</option>
        <option value="NEW_REF">New Ref</option>
        <option value="ADVANCE">Advance</option>
        <option value="ON_ACCOUNT">On Account</option>
      </select>
      {row.bill_type === 'AGST_REF' ? (
        <select className="fin-input" aria-label="Pending bill" value={row.bill_reference} style={{ padding: '7px 8px', fontSize: 12.5 }}
          onChange={e => {
            const bill = pending.find(b => b.bill_reference === e.target.value)
            onChange({ bill_reference: e.target.value, ...(bill && !toPaise(row.amount) ? { amount: String(bill.pending_abs) } : {}) })
          }}>
          <option value="">{pending.length ? 'Select pending bill…' : 'No pending bills'}</option>
          {pending.map(b => <option key={b.bill_reference} value={b.bill_reference}>{b.bill_reference} · {fmtAmt(b.pending_abs)}{b.due_date ? ` · due ${fmtDate(b.due_date)}` : ''}</option>)}
        </select>
      ) : ['NEW_REF', 'ADVANCE'].includes(row.bill_type) ? (
        <input className="fin-input" aria-label="Bill reference" value={row.bill_reference} placeholder={row.bill_type === 'ADVANCE' ? 'PO / order ref.' : 'Bill ref.'}
          style={{ padding: '7px 8px', fontSize: 12.5 }} onChange={e => onChange({ bill_reference: e.target.value })} />
      ) : <span style={{ fontSize: 12, color: MUTED, alignSelf: 'center' }}>Not linked to a bill</span>}
    </div>
  )
}

function EntryPreview({ lines, byId }) {
  const dr = lines.filter(l => l.side === 'DR').reduce((a, l) => a + l.paise, 0)
  const cr = lines.filter(l => l.side === 'CR').reduce((a, l) => a + l.paise, 0)
  const diff = dr - cr
  const sorted = [...lines].sort((a, b) => (a.side === b.side ? 0 : a.side === 'DR' ? -1 : 1))
  return (
    <Card title="Accounting entry" subtitle="What will be posted to the ledgers" padded={false}>
      {sorted.length === 0 ? (
        <p style={{ margin: 0, padding: '18px 20px', fontSize: 13, color: MUTED }}>Lines appear here as you type.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
          <thead><tr><th style={th}>Particulars</th><th style={{ ...th, textAlign: 'right' }}>Dr</th><th style={{ ...th, textAlign: 'right' }}>Cr</th></tr></thead>
          <tbody>
            {sorted.map((l, i) => (
              <tr key={i}>
                <td style={{ ...td, padding: '7px 10px', paddingLeft: l.side === 'CR' ? 26 : 10, color: l.side === 'DR' ? DR : CR, fontWeight: 500 }}>
                  {l.side === 'CR' ? 'To ' : ''}{byId[l.ledger]?.name || <em style={{ color: '#dc2626' }}>ledger not set</em>}
                  {l.bill_reference && <div style={{ fontSize: 11, color: MUTED }}>{l.bill_type === 'AGST_REF' ? 'Agst' : l.bill_type === 'ADVANCE' ? 'Advance' : 'New'} ref {l.bill_reference}</div>}
                </td>
                <td className="fin-num" style={{ ...td, padding: '7px 10px' }}>{l.side === 'DR' ? fmtAmt(fromPaise(l.paise)) : ''}</td>
                <td className="fin-num" style={{ ...td, padding: '7px 10px' }}>{l.side === 'CR' ? fmtAmt(fromPaise(l.paise)) : ''}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ background: '#f1f5f9', fontWeight: 700 }}>
              <td style={{ padding: '8px 10px', color: PRIMARY }}>Total</td>
              <td className="fin-num" style={{ padding: '8px 10px' }}>{fmtAmt(fromPaise(dr))}</td>
              <td className="fin-num" style={{ padding: '8px 10px' }}>{fmtAmt(fromPaise(cr))}</td>
            </tr>
          </tfoot>
        </table>
      )}
      <div style={{ padding: '10px 16px', borderTop: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
        <span style={{ color: MUTED }}>Difference</span>
        <span className="fin-num" style={{ fontWeight: 700, color: diff === 0 && dr > 0 ? '#0a9e6e' : '#dc2626' }}>
          {diff === 0 ? (dr > 0 ? '0.00 — balanced' : '—') : `${fmtAmt(fromPaise(Math.abs(diff)))} ${diff > 0 ? 'Dr' : 'Cr'}`}
        </span>
      </div>
    </Card>
  )
}

/* ─────────────────────────────────────────────
   PAGE
───────────────────────────────────────────── */
export default function VoucherEntry({ role = 'employee' }) {
  const { type: typeParam, id: routeId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const base = financeBase(role)
  const { settings, loading: setupLoading } = useFinanceSetup()
  const { ledgers, byId, loading: ledgersLoading, reload: reloadLedgers } = useLedgers()
  const [toastNode, toast] = useToast()

  const [type, setType] = useState((typeParam || 'PAYMENT').toUpperCase())
  const [s, setS] = useState(() => freshState((typeParam || 'PAYMENT').toUpperCase()))
  const [voucherId, setVoucherId] = useState(routeId || null)
  const [loadedVoucher, setLoadedVoucher] = useState(null)
  const [forceJournal, setForceJournal] = useState(false)
  const [loading, setLoading] = useState(!!routeId)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [bills, setBills] = useState({})
  const [costCentres, setCostCentres] = useState([])
  const [rules, setRules] = useState([])
  const [file, setFile] = useState(null)
  const [ledgerModal, setLedgerModal] = useState(null)
  const [tdsSections, setTdsSections] = useState([])
  const [currencies, setCurrencies] = useState([])
  const [branches, setBranches] = useState([])
  const [dims, setDims] = useState([])
  const [stockItems, setStockItems] = useState([])
  const [godowns, setGodowns] = useState([])
  const [onHand, setOnHand] = useState({})
  const firstFieldRef = useRef(null)

  const vt = VOUCHER_TYPES[type] || VOUCHER_TYPES.PAYMENT
  const mode = forceJournal ? 'journal' : vt.mode

  useEffect(() => {
    financeApi.costCentres().then(cc => setCostCentres(cc.filter(c => c.is_active))).catch(() => {})
    financeApi.approvalRules().then(setRules).catch(() => {})
    financeApi.tdsSections().then(list => setTdsSections(list.filter(x => x.is_active))).catch(() => {})
    financeApi.currencies().then(setCurrencies).catch(() => {})
    financeApi.branches().then(b => setBranches(b.filter(x => x.is_active))).catch(() => {})
    financeApi.dimensions().then(d => setDims(d.filter(x => x.is_active))).catch(() => {})
    financeApi.stockItems().then(i => setStockItems(i.filter(x => x.is_active))).catch(() => {})
    financeApi.godowns().then(g => setGodowns(g.filter(x => x.is_active))).catch(() => {})
  }, [])

  // New voucher: follow the :type in the URL
  useEffect(() => {
    if (routeId || !typeParam) return
    const t = typeParam.toUpperCase()
    if (!VOUCHER_TYPES[t]) return
    setType(t)
    setForceJournal(false)
    setVoucherId(null)
    setErrors(null)
    setDirty(false)
    const dup = location.state?.duplicate
    const prefill = location.state?.prefill
    if (dup && dup.voucher_type === t) {
      // wait for ledgers to rebuild account-mode rows
    } else if (prefill) {
      const next = freshState(t)
      if (VOUCHER_TYPES[t].mode === 'account') {
        next.rows = [{ ...emptyRow(ACCOUNT[t].rowSide), ledger: prefill.ledger, amount: prefill.amount || '', bill_type: prefill.bill_reference ? 'AGST_REF' : '', bill_reference: prefill.bill_reference || '' }]
      }
      setS(next)
    } else {
      setS(freshState(t))
    }
  }, [typeParam, routeId, location.state])

  // Duplicate: needs ledgers loaded to classify lines
  useEffect(() => {
    const dup = location.state?.duplicate
    if (routeId || !dup || ledgersLoading) return
    const { state, forceJournal: fj } = stateFromVoucher(dup, byId, false)
    setS(state)
    setForceJournal(fj)
  }, [location.state, ledgersLoading, routeId, byId])

  // Edit: load existing voucher
  useEffect(() => {
    if (!routeId || ledgersLoading) return
    setLoading(true)
    financeApi.voucher(routeId).then(v => {
      setLoadedVoucher(v)
      setType(v.voucher_type)
      const { state, forceJournal: fj } = stateFromVoucher(v, byId, true)
      setS(state)
      setForceJournal(fj)
      setVoucherId(v.id)
    }).catch(e => setErrors({ message: apiError(e).message, errors: [] })).finally(() => setLoading(false))
  }, [routeId, ledgersLoading]) // eslint-disable-line react-hooks/exhaustive-deps

  const update = useCallback(patch => { setS(prev => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) })); setDirty(true) }, [])

  const loadBills = useCallback(ledgerId => {
    if (!ledgerId || !byId[ledgerId]?.is_bill_wise || bills[ledgerId]) return
    financeApi.ledgerBills(ledgerId).then(b => setBills(prev => ({ ...prev, [ledgerId]: b }))).catch(() => {})
  }, [byId, bills])

  useEffect(() => {
    const ids = new Set([...s.rows.map(r => r.ledger), ...s.journal.map(r => r.ledger), s.party].filter(Boolean))
    ids.forEach(loadBills)
  }, [s.rows, s.journal, s.party, loadBills])

  // Invoice: auto inter-state from party state vs company state; auto due date from credit days
  useEffect(() => {
    if (mode !== 'invoice' || !s.party) return
    const party = byId[s.party]
    const cfg = INVOICE[type]
    setS(prev => {
      const next = { ...prev }
      const homeState = branches.find(b => b.id === prev.branch)?.state || settings?.company_state
      if (!prev.interStateManual && party?.state && homeState) next.interState = party.state !== homeState
      if (cfg?.billType === 'NEW_REF' && party?.is_bill_wise && !prev.dueDate) next.dueDate = addDays(prev.date, party.credit_days)
      return next
    })
  }, [s.party, s.branch, mode, type, byId, settings, branches])

  // Supplier with a default TDS section → switch TDS on with that section; foreign-currency party → its currency.
  useEffect(() => {
    const party = byId[s.party] || byId[s.account]
    if (!party) return
    setS(prev => {
      const next = { ...prev }
      const wantNature = INVOICE[type]?.tds ? 'TDS' : INVOICE[type]?.tcs ? 'TCS' : null
      const sec = tdsSections.find(x => x.id === party.tds_section)
      if (mode === 'invoice' && wantNature && sec?.nature === wantNature && prev.tds.auto && !prev.tds.section) {
        next.tds = { ...prev.tds, enabled: true, section: party.tds_section,
          ledger: sec.payable_ledger || prev.tds.ledger || (wantNature === 'TCS' ? settings?.tcs_payable_ledger : settings?.tds_payable_ledger) || '' }
      }
      if (party.currency && party.currency_code !== 'INR' && !prev.currency) next.currency = party.currency
      return next
    })
  }, [s.party, s.account, byId, mode, type, tdsSections, settings])

  // Rate for the chosen currency on the voucher date
  useEffect(() => {
    if (!s.currency || s.exchangeRate) return
    financeApi.forex('rate', { currency: s.currency, date: s.date }).then(r => { if (r.rate) setS(prev => (prev.exchangeRate ? prev : { ...prev, exchangeRate: String(Number(r.rate)) })) }).catch(() => {})
  }, [s.currency, s.date, s.exchangeRate])

  // What TDS applies: threshold, rate (company / individual / no PAN / lower-deduction certificate)
  const taxablePaise = useMemo(() => s.items.reduce((a, i) => a + (i.ledger ? (INVOICE[type]?.tcs ? Math.round(toPaise(i.amount) * (1 + Number(i.gst_rate || 0) / 100)) : toPaise(i.amount)) : 0), 0), [s.items, type])
  useEffect(() => {
    if (mode !== 'invoice' || !(INVOICE[type]?.tds || INVOICE[type]?.tcs) || !s.tds.enabled || !s.tds.section || !s.party || !taxablePaise) return
    const t = setTimeout(() => {
      financeApi.tds('compute', { party: s.party, section: s.tds.section, amount: fromPaise(taxablePaise), date: s.date, voucher: voucherId || undefined })
        .then(r => setS(prev => ({ ...prev, tds: { ...prev.tds, rate: r.applicable ? String(Number(r.rate)) : '0', base: r.applicable ? r.base : '0', reason: `${r.reason}${r.applicable ? ` Rate ${Number(r.rate)}% — ${r.rate_basis}.` : ''}`, ledger: prev.tds.ledger || r.payable_ledger || '' } })))
        .catch(() => {})
    }, 400)
    return () => clearTimeout(t)
  }, [mode, type, s.tds.enabled, s.tds.section, s.party, taxablePaise, s.date, voucherId])

  // Stock in hand for the items on a sale / purchase return (shown under the item)
  const stockKey = useMemo(() => (mode === 'invoice' && OUTWARD.includes(type)
    ? [...new Set(s.items.filter(i => i.stock_item).map(i => `${i.stock_item}|${i.godown || ''}`))].sort().join(',') : ''), [mode, type, s.items])
  useEffect(() => {
    if (!stockKey) return
    const t = setTimeout(() => {
      Promise.all(stockKey.split(',').map(k => {
        const [item, godown] = k.split('|')
        return financeApi.stockOnHand({ items: item, godown: godown || undefined, date: s.date }).then(r => [k, r[item]]).catch(() => [k, null])
      })).then(rs => setOnHand(Object.fromEntries(rs)))
    }, 300)
    return () => clearTimeout(t)
  }, [stockKey, s.date])

  const lines = useMemo(() => buildLines(type, mode, s, settings), [type, mode, s, settings])
  const invoice = useMemo(() => (mode === 'invoice' ? computeInvoice(type, s, settings) : null), [mode, type, s, settings])

  // Phase 2 controls: GST credit at risk on supplier payments, credit limits on sales (checked as you type).
  const [controls, setControls] = useState([])
  const controlKey = useMemo(() => {
    if (!['PAYMENT', 'SALES'].includes(type)) return ''
    const want = type === 'PAYMENT' ? 'VENDOR' : 'CUSTOMER'
    const per = {}
    lines.forEach(l => { if (l.side === 'DR' && byId[l.ledger]?.kind === want) per[l.ledger] = (per[l.ledger] || 0) + l.paise })
    return Object.keys(per).length ? JSON.stringify(per) : ''
  }, [type, lines, byId])
  useEffect(() => {
    if (!controlKey) { setControls([]); return }
    const per = JSON.parse(controlKey)
    const t = setTimeout(() => {
      Promise.all(Object.entries(per).map(([id, p]) => (type === 'PAYMENT' ? financeApi.itcCheck(id, fromPaise(p), s.date) : financeApi.creditCheck(id, fromPaise(p)))
        .then(r => ({ id, r })).catch(() => null)))
        .then(rs => setControls(rs.filter(x => x && (x.r.warning || x.r.exceeded)).map(x => ({ ...x.r, id: x.id }))))
    }, 450)
    return () => clearTimeout(t)
  }, [controlKey, type, s.date])
  const totalDr = lines.filter(l => l.side === 'DR').reduce((a, l) => a + l.paise, 0)
  const totalCr = lines.filter(l => l.side === 'CR').reduce((a, l) => a + l.paise, 0)
  const rule = rules.find(r => r.voucher_type === type)
  const needsApproval = !!rule?.is_active && totalDr >= toPaise(rule.min_amount) && totalDr > 0

  /* ── row helpers ── */
  const setRow = (listKey, key, patch) => update(prev => ({ [listKey]: prev[listKey].map(r => (r.key === key ? { ...r, ...patch } : r)) }))
  const removeRow = (listKey, key) => update(prev => ({ [listKey]: prev[listKey].length > 1 ? prev[listKey].filter(r => r.key !== key) : prev[listKey] }))
  const addLine = useCallback(() => {
    if (mode === 'invoice') update(prev => ({ items: [...prev.items, emptyItem()] }))
    else if (mode === 'account') update(prev => ({ rows: [...prev.rows, emptyRow(ACCOUNT[type].rowSide)] }))
    else update(prev => {
      const dr = prev.journal.filter(r => r.side === 'DR').reduce((a, r) => a + toPaise(r.amount), 0)
      const cr = prev.journal.filter(r => r.side === 'CR').reduce((a, r) => a + toPaise(r.amount), 0)
      const diff = dr - cr
      return { journal: [...prev.journal, { ...emptyRow(diff > 0 ? 'CR' : 'DR'), amount: diff ? fromPaise(Math.abs(diff)) : '' }] }
    })
  }, [mode, type, update])

  const onLedgerChosen = (listKey, row, ledgerId, ledger) => {
    const patch = { ledger: ledgerId }
    if (ledger?.is_bill_wise) {
      const side = listKey === 'rows' ? ACCOUNT[type].rowSide : row.side
      const pending = (bills[ledgerId] || []).filter(b => b.side === opposite(side))
      patch.bill_type = row.bill_type || (pending.length || !bills[ledgerId] ? 'AGST_REF' : 'ON_ACCOUNT')
    } else {
      Object.assign(patch, { bill_type: '', bill_reference: '', bill_due_date: '' })
    }
    setRow(listKey, row.key, patch)
  }

  const switchType = t => {
    if (routeId || t === type) return
    if (dirty && !window.confirm('Discard this unsaved voucher and start a new one?')) return
    navigate(`${base}/vouchers/new/${t.toLowerCase()}`)
  }

  const resetForNext = () => {
    rememberDate(s.date)
    setS(freshState(type, s.date))
    setVoucherId(null)
    setFile(null)
    setDirty(false)
    setBills({})
    setTimeout(() => firstFieldRef.current?.querySelector('input')?.focus(), 50)
  }

  /* ── client checks before hitting the server ── */
  const clientErrors = () => {
    const list = []
    if (!s.date) list.push('Enter the voucher date.')
    if (s.currency && !Number(s.exchangeRate)) list.push('Enter the exchange rate for the foreign currency.')
    if (s.autoReverseDate && s.autoReverseDate <= s.date) list.push('The automatic reversal date must be after the voucher date.')
    if (mode === 'account' && !s.account) list.push(`Choose the "${ACCOUNT[type].accountLabel}" ledger.`)
    if (mode === 'invoice') {
      const cfg = INVOICE[type]
      if (!s.party) list.push(`Choose the ${cfg.partyLabel.toLowerCase()}.`)
      if (!s.items.some(i => i.ledger && toPaise(i.amount) > 0)) list.push('Add at least one line with a ledger and amount.')
      if (cfg.billType === 'NEW_REF' && byId[s.party]?.is_bill_wise && !s.reference_number) list.push(`Enter the ${cfg.refLabel.toLowerCase()} — it becomes the bill reference.`)
      if ((cfg.tds || cfg.tcs) && s.tds.enabled && (!s.tds.ledger || !Number(s.tds.rate))) list.push(`Choose the ${cfg.tcs ? 'TCS' : 'TDS'} ledger and rate, or switch it off.`)
      if (invoice?.roundOff && !settings?.round_off_ledger) list.push('Set a Round Off ledger in Finance settings.')
      if (invoice?.taxTotal && lines.some(l => l.tax && !l.ledger)) list.push('Set the GST ledgers in Finance settings.')
      if (type === 'EXPENSE' && !s.reference_number && !file && !loadedVoucher?.attachment) list.push('Enter the bill number or attach the bill.')
    }
    lines.forEach(l => { if (!l.ledger) list.push('Every line needs a ledger.') })
    if (lines.length < 2) list.push('A voucher needs at least one debit and one credit line.')
    if (totalDr !== totalCr) list.push(`Debit ${fmtAmt(fromPaise(totalDr))} and credit ${fmtAmt(fromPaise(totalCr))} must be equal.`)
    return [...new Set(list)]
  }

  const save = async post => {
    if (saving) return
    const problems = clientErrors()
    if (problems.length) { setErrors({ message: problems[0], errors: problems }); return }
    setSaving(true)
    setErrors(null)
    const meta = { mode, account: s.account, rows: s.rows, journal: s.journal, party: s.party, items: s.items, interState: s.interState, interStateManual: s.interStateManual, tds: s.tds, roundOff: s.roundOff, dueDate: s.dueDate, againstBill: s.againstBill, currency: s.currency, exchangeRate: s.exchangeRate }
    const tags = Object.fromEntries(Object.entries(s.tags || {}).filter(([, v]) => v))
    const payload = {
      voucher_type: type, voucher_date: s.date, narration: s.narration, reference_number: s.reference_number,
      reference_date: s.reference_date || null, payment_mode: s.payment_mode, instrument_number: s.instrument_number,
      instrument_date: s.instrument_date || null, entry_mode: mode, entry_meta: meta,
      currency: s.currency || null, exchange_rate: s.currency ? s.exchangeRate || null : null,
      auto_reverse_date: s.autoReverseDate || null, branch: s.branch || null, tags,
      lines: lines.map(l => ({
        ledger: l.ledger, side: l.side, amount: fromPaise(l.paise), cost_centre: l.cost_centre || null,
        narration: l.narration || '', bill_type: l.bill_type || '', bill_reference: l.bill_reference || '', bill_due_date: l.bill_due_date || null,
        fc_amount: l.fc !== undefined ? fromPaise(l.fc) : null,
      })),
    }
    let id = voucherId
    try {
      const saved = id ? await financeApi.updateVoucher(id, payload) : await financeApi.createVoucher(payload)
      id = saved.id
      setVoucherId(id)
      if (file) { await financeApi.uploadAttachment(id, file); setFile(null) }
      rememberDate(s.date)
      if (!post) {
        setDirty(false)
        toast('Draft saved')
        return
      }
      const result = await financeApi.submitVoucher(id)
      setDirty(false)
      if (routeId) {
        navigate(`${base}/vouchers/${id}`, { state: { flash: result.status === 'POSTED' ? `Posted ${result.voucher_number}` : 'Sent for manager approval' } })
        return
      }
      toast(result.status === 'POSTED' ? `Posted ${result.voucher_number} · ₹${fmtAmt(result.amount)}` : `Saved and sent for approval · ₹${fmtAmt(result.amount)}`)
      resetForNext()
      reloadLedgers()
    } catch (e) {
      const err = apiError(e)
      setErrors({ ...err, savedAsDraft: !!id })
    } finally {
      setSaving(false)
    }
  }

  const hotkeys = {
    'Ctrl+Enter': () => save(true),
    'Ctrl+S': () => save(false),
    'Alt+N': addLine,
    'Alt+C': () => setLedgerModal({ name: '' }),
    Escape: () => { if (!dirty || window.confirm('Leave without saving?')) navigate(`${base}/vouchers`) },
  }
  Object.entries(TYPE_KEYS).forEach(([k, t]) => { hotkeys[k] = () => switchType(t) })
  useHotkeys(hotkeys, !ledgerModal)

  if (setupLoading || ledgersLoading || loading) return <Page><Spinner label="Loading voucher…" /></Page>
  if (settings && !settings.is_initialized) return <Page><SetupRequired role={role} navigate={navigate} /></Page>
  if (loadedVoucher && !loadedVoucher.is_editable) {
    return (
      <Page>
        <Card><Alert tone="warn" title="This voucher can no longer be edited">
          It is {loadedVoucher.status_label?.toLowerCase()}. Posted vouchers are permanent — cancel it to reverse the entry.{' '}
          <button className="fin-link" onClick={() => navigate(`${base}/vouchers/${loadedVoucher.id}`)}>Open voucher</button>
        </Alert></Card>
      </Page>
    )
  }

  const bankAccount = isCashBank(byId[s.account]) && byId[s.account]?.kind === 'BANK'
  const showCostCentre = costCentres.length > 0
  const ccSelect = (value, onChange) => (
    <select className="fin-input" aria-label="Cost centre" value={value || ''} onChange={e => onChange(e.target.value)} style={{ padding: '7px 8px', fontSize: 12.5 }}>
      <option value="">—</option>
      {costCentres.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  )
  const createLedgerFor = setter => name => setLedgerModal({ name, onSaved: l => { reloadLedgers(); setter(l) } })
  const showStock = mode === 'invoice' && STOCK_TYPES.includes(type) && stockItems.length > 0 && !!settings?.inventory_enabled
  const pickItem = (id, row) => {
    const x = stockItems.find(i => i.id === id)
    if (!x) return { stock_item: '' }
    const selling = ['SALES', 'CREDIT_NOTE'].includes(type)
    const price = Number(selling ? x.sale_rate : x.purchase_rate)
    const rate = price ? String(price) : row.rate
    const ledger = row.ledger || (selling ? x.sales_ledger : x.purchase_ledger) || ''
    const qty = row.qty || '1'
    return { stock_item: id, description: row.description || x.name, hsn: x.hsn || row.hsn, unit: x.unit, gst_rate: String(Number(x.gst_rate)), rate, ledger, qty,
      ...(toPaise(rate) ? { amount: fromPaise(Math.round(Number(qty) * toPaise(rate))) } : {}) }
  }

  return (
    <Page>
      {toastNode}
      <style>{`
        .fin-entry-grid { display: grid; grid-template-columns: minmax(0, 1fr) 350px; gap: 18px; align-items: start; }
        .fin-entry-side { position: sticky; top: 8px; display: grid; gap: 14px; align-items: start; }
        .fin-entry-table { width: 100%; border-collapse: collapse; }
        .fin-entry-table.account { min-width: 700px; }
        .fin-entry-table.journal { min-width: 940px; }
        .fin-entry-table.invoice { min-width: 1020px; }
        @media (max-width: 1180px) {
          .fin-entry-grid { grid-template-columns: minmax(0, 1fr); }
          .fin-entry-side { position: static; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
        }
        @media (max-width: 1680px) {
          .fin-entry-grid.fin-entry-wide { grid-template-columns: minmax(0, 1fr); }
          .fin-entry-wide .fin-entry-side { position: static; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
        }
      `}</style>

      {/* ── header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => navigate(`${base}/vouchers`)} aria-label="Back to vouchers"><Icon d={ic.arrowLeft} size={14} /></button>
          <div>
            <p style={{ margin: 0, fontSize: 11.5, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '.05em' }}>
              {routeId ? 'Edit voucher' : 'New voucher'}{loadedVoucher && <> · <StatusBadge status={loadedVoucher.status} /></>}
            </p>
            <h1 style={{ margin: '2px 0 0', fontSize: 23, fontWeight: 700, color: vt.color }}>{vt.label} voucher</h1>
          </div>
        </div>
        {!routeId && (
          <div role="tablist" aria-label="Voucher type" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {VOUCHER_ORDER.map(t => (
              <button key={t} role="tab" aria-selected={t === type} onClick={() => switchType(t)} className={`fin-chip ${t === type ? 'fin-chip-on' : ''}`}
                style={t === type ? { background: VOUCHER_TYPES[t].color, borderColor: VOUCHER_TYPES[t].color } : undefined}>
                {VOUCHER_TYPES[t].label}
                <span style={{ fontSize: 10, opacity: 0.7, fontWeight: 500 }}>{VOUCHER_TYPES[t].key}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {loadedVoucher?.status === 'REJECTED' && loadedVoucher.reject_reason && (
        <div style={{ marginBottom: 14 }}><Alert tone="warn" title="Rejected by manager">{loadedVoucher.reject_reason}</Alert></div>
      )}
      {forceJournal && (
        <div style={{ marginBottom: 14 }}><Alert tone="info">This voucher is shown line by line (Dr/Cr) because it was not created on this screen.</Alert></div>
      )}

      {controls.map(c => (
        <div key={c.id} style={{ marginBottom: 14 }}>
          <Alert tone={c.blocked ? 'error' : 'warn'} title={type === 'PAYMENT' ? `GST credit at risk — ${byId[c.id]?.name || 'supplier'}` : `Over the credit limit — ${byId[c.id]?.name || 'customer'}`}>
            {c.message}{c.blocked ? ' This voucher will not post until that changes.' : ''}
          </Alert>
        </div>
      ))}
      <div className={`fin-entry-grid ${mode === 'account' ? '' : 'fin-entry-wide'}`}>
        <div style={{ display: 'grid', gap: 14, minWidth: 0, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          {errors && (
            <Alert title={errors.savedAsDraft ? 'Saved as draft, but not posted' : 'Please fix the following'} onClose={() => setErrors(null)}>
              <ul style={{ margin: '2px 0 0', paddingLeft: 18 }}>
                {(errors.errors?.length ? errors.errors : [errors.message]).map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </Alert>
          )}

          {/* ── voucher header fields ── */}
          <Card>
            <div ref={firstFieldRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
              <Field label="Date" required>
                <input id="v-date" type="date" className="fin-input" value={s.date} onChange={e => update({ date: e.target.value })} />
              </Field>

              {branches.length > 0 && (
                <Field label="Branch" hint={(() => { const b = branches.find(x => x.id === s.branch); return b ? (b.gstin ? `GSTIN ${b.gstin}` : 'Head-office GSTIN') : 'Head office' })()}>
                  <select id="v-branch" className="fin-input" value={s.branch} onChange={e => update({ branch: e.target.value, interStateManual: false })}>
                    <option value="">Head office</option>
                    {branches.map(b => <option key={b.id} value={b.id}>{b.name} ({b.code})</option>)}
                  </select>
                </Field>
              )}

              {dims.map(d => (
                <Field key={d.id} label={d.name} required={d.required_for.length > 0} hint={d.required_for.length ? `Needed on ${d.required_for.map(n => n.toLowerCase()).join(' / ')} lines` : 'Optional tag'}>
                  <select className="fin-input" aria-label={d.name} value={s.tags?.[d.id] || ''} onChange={e => update(prev => ({ tags: { ...prev.tags, [d.id]: e.target.value } }))}>
                    <option value="">—</option>
                    {d.values.filter(v => v.is_active || v.id === s.tags?.[d.id]).map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                </Field>
              ))}

              {mode === 'account' && (
                <Field label={ACCOUNT[type].accountLabel} required hint={byId[s.account] ? `Balance ${fmtDrCr(byId[s.account].balance)}` : ACCOUNT[type].accountHint}>
                  <LedgerPicker id="v-account" ledgers={ledgers} value={s.account} filter={isCashBank} autoFocus={!routeId}
                    onChange={id => update({ account: id })} placeholder="Cash or bank ledger" onCreate={createLedgerFor(l => update({ account: l.id }))} />
                </Field>
              )}

              {mode === 'invoice' && (
                <Field label={INVOICE[type].partyLabel} required hint={byId[s.party] ? `Balance ${fmtDrCr(byId[s.party].balance)}${byId[s.party].state ? ` · ${byId[s.party].state}` : ''}` : undefined}>
                  <LedgerPicker id="v-party" ledgers={ledgers} value={s.party} filter={INVOICE[type].partyFilter} autoFocus={!routeId}
                    onChange={id => update({ party: id, dueDate: '', againstBill: '', interStateManual: false })} onCreate={createLedgerFor(l => update({ party: l.id }))} />
                </Field>
              )}

              <Field label={mode === 'invoice' ? INVOICE[type].refLabel : 'Reference no.'} required={type === 'EXPENSE'}>
                <input id="v-ref" className="fin-input" value={s.reference_number} onChange={e => update({ reference_number: e.target.value })} />
              </Field>

              {mode === 'invoice' && (
                <Field label={type === 'SALES' ? 'Invoice date' : 'Bill date'}>
                  <input id="v-ref-date" type="date" className="fin-input" value={s.reference_date} onChange={e => update({ reference_date: e.target.value })} />
                </Field>
              )}

              {mode === 'invoice' && INVOICE[type].billType === 'NEW_REF' && byId[s.party]?.is_bill_wise && (
                <Field label="Due date" hint={byId[s.party]?.credit_days ? `${byId[s.party].credit_days} credit days` : undefined}>
                  <input id="v-due" type="date" className="fin-input" value={s.dueDate} onChange={e => update({ dueDate: e.target.value })} />
                </Field>
              )}

              {mode === 'invoice' && INVOICE[type].billType === 'AGST_REF' && byId[s.party]?.is_bill_wise && (
                <Field label="Against bill" hint="Leave blank to adjust on account">
                  <select id="v-against" className="fin-input" value={s.againstBill} onChange={e => update({ againstBill: e.target.value })}>
                    <option value="">On account</option>
                    {(bills[s.party] || []).filter(b => b.side === opposite(INVOICE[type].partySide)).map(b => (
                      <option key={b.bill_reference} value={b.bill_reference}>{b.bill_reference} · {fmtAmt(b.pending_abs)}</option>
                    ))}
                  </select>
                </Field>
              )}

              {type === 'JOURNAL' && (
                <Field label="Reverse automatically on" hint="For accruals / provisions — optional">
                  <input id="v-autorev" type="date" className="fin-input" value={s.autoReverseDate} onChange={e => update({ autoReverseDate: e.target.value })} />
                </Field>
              )}

              {mode !== 'journal' && currencies.length > 1 && (
                <Field label="Currency" hint={s.currency ? 'Type amounts in this currency — rupees are worked out' : 'Rupees'}>
                  <div style={{ display: 'grid', gridTemplateColumns: s.currency ? '90px 1fr' : '1fr', gap: 6 }}>
                    <select id="v-currency" className="fin-input" value={s.currency} onChange={e => update({ currency: e.target.value, exchangeRate: '' })}>
                      <option value="">INR</option>
                      {currencies.filter(c => !c.is_base && c.is_active).map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
                    </select>
                    {s.currency && <input id="v-rate" className="fin-input fin-num" inputMode="decimal" placeholder="₹ per unit" value={s.exchangeRate} onChange={e => update({ exchangeRate: e.target.value })} aria-label="Exchange rate" />}
                  </div>
                </Field>
              )}

              {mode === 'account' && (
                <Field label="Mode">
                  <select id="v-mode" className="fin-input" value={s.payment_mode} onChange={e => update({ payment_mode: e.target.value })}>
                    <option value="">—</option>
                    {['CASH', 'CHEQUE', 'NEFT', 'RTGS', 'IMPS', 'UPI', 'CARD', 'OTHER'].map(m => <option key={m} value={m}>{m === 'CHEQUE' ? 'Cheque' : m === 'CASH' ? 'Cash' : m === 'CARD' ? 'Card' : m === 'OTHER' ? 'Other' : m}</option>)}
                  </select>
                </Field>
              )}
              {mode === 'account' && (bankAccount || s.payment_mode) && s.payment_mode !== 'CASH' && (
                <>
                  <Field label={s.payment_mode === 'CHEQUE' ? 'Cheque no.' : 'UTR / txn no.'}>
                    <input id="v-inst-no" className="fin-input" value={s.instrument_number} onChange={e => update({ instrument_number: e.target.value })} />
                  </Field>
                  <Field label={s.payment_mode === 'CHEQUE' ? 'Cheque date' : 'Txn date'}>
                    <input id="v-inst-date" type="date" className="fin-input" value={s.instrument_date} onChange={e => update({ instrument_date: e.target.value })} />
                  </Field>
                </>
              )}
            </div>
          </Card>

          {/* ── lines ── */}
          <Card title={mode === 'account' ? ACCOUNT[type].rowsLabel : mode === 'invoice' ? 'Lines' : 'Debit & credit lines'}
            subtitle={vt.hint}
            actions={<button className="fin-btn fin-btn-outline fin-btn-sm" onClick={addLine}><Icon d={ic.plus} size={13} /> Add line <span className="fin-kbd">Alt+N</span></button>}
            padded={false}>
            <div style={{ overflowX: 'auto' }}>
              {mode === 'account' && (
                <table className="fin-entry-table account">
                  <thead><tr>
                    <th style={{ ...th, width: 34 }}>#</th>
                    <th style={{ ...th, minWidth: 230 }}>Ledger</th>
                    {type !== 'CONTRA' && <th style={{ ...th, minWidth: 260 }}>Bill</th>}
                    {showCostCentre && <th style={{ ...th, width: 140 }}>Cost centre</th>}
                    <th style={{ ...th, width: 170, textAlign: 'right' }}>Amount</th>
                    <th style={{ ...th, width: 40 }} />
                  </tr></thead>
                  <tbody>
                    {s.rows.map((row, i) => (
                      <tr key={row.key}>
                        <td style={{ ...td, color: MUTED, fontSize: 12, paddingTop: 14 }}>{i + 1}</td>
                        <td style={td}>
                          <LedgerPicker compact ledgers={ledgers} value={row.ledger} filter={l => ACCOUNT[type].rowFilter(l) && l.id !== s.account}
                            onChange={(id, l) => onLedgerChosen('rows', row, id, l)} onCreate={createLedgerFor(l => setRow('rows', row.key, { ledger: l.id }))} />
                          {byId[row.ledger] && <div style={{ fontSize: 11, color: MUTED, marginTop: 3 }}>{byId[row.ledger].group_name} · {fmtDrCr(byId[row.ledger].balance)}</div>}
                        </td>
                        {type !== 'CONTRA' && (
                          <td style={td}><BillControls row={{ ...row, side: ACCOUNT[type].rowSide }} ledger={byId[row.ledger]} bills={bills[row.ledger]} onChange={p => setRow('rows', row.key, p)} /></td>
                        )}
                        {showCostCentre && <td style={td}>{ccSelect(row.cost_centre, v => setRow('rows', row.key, { cost_centre: v }))}</td>}
                        <td style={td}><AmountInput compact value={row.amount} onChange={v => setRow('rows', row.key, { amount: v })} aria-label={`Amount line ${i + 1}`} /></td>
                        <td style={{ ...td, paddingTop: 9 }}>
                          <button className="fin-btn fin-btn-ghost" onClick={() => removeRow('rows', row.key)} aria-label={`Remove line ${i + 1}`} disabled={s.rows.length === 1}><Icon d={ic.trash} size={14} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr>
                    <td colSpan={2 + (type !== 'CONTRA' ? 1 : 0) + (showCostCentre ? 1 : 0)} style={{ padding: '10px 12px', fontWeight: 700, color: PRIMARY, fontSize: 13 }}>Total</td>
                    <td className="fin-num" style={{ padding: '10px 12px', fontWeight: 700, fontSize: 14 }}>{fmtAmt(fromPaise(s.rows.reduce((a, r) => a + toPaise(r.amount), 0)))}</td>
                    <td />
                  </tr></tfoot>
                </table>
              )}

              {mode === 'journal' && (
                <table className="fin-entry-table journal">
                  <thead><tr>
                    <th style={{ ...th, width: 34 }}>#</th>
                    <th style={{ ...th, width: 84 }}>Dr / Cr</th>
                    <th style={{ ...th, minWidth: 230 }}>Ledger</th>
                    <th style={{ ...th, minWidth: 250 }}>Bill</th>
                    {showCostCentre && <th style={{ ...th, width: 140 }}>Cost centre</th>}
                    <th style={{ ...th, width: 160, textAlign: 'right' }}>Debit</th>
                    <th style={{ ...th, width: 160, textAlign: 'right' }}>Credit</th>
                    <th style={{ ...th, width: 40 }} />
                  </tr></thead>
                  <tbody>
                    {s.journal.map((row, i) => (
                      <tr key={row.key}>
                        <td style={{ ...td, color: MUTED, fontSize: 12, paddingTop: 14 }}>{i + 1}</td>
                        <td style={td}>
                          <select className="fin-input" aria-label={`Side line ${i + 1}`} value={row.side} style={{ padding: '7px 8px', fontWeight: 700, color: row.side === 'DR' ? DR : CR }}
                            onChange={e => setRow('journal', row.key, { side: e.target.value, bill_type: row.bill_type === 'AGST_REF' ? 'AGST_REF' : row.bill_type, bill_reference: '' })}>
                            <option value="DR">Dr</option><option value="CR">Cr</option>
                          </select>
                        </td>
                        <td style={td}>
                          <LedgerPicker compact ledgers={ledgers} value={row.ledger} filter={type === 'JOURNAL' ? l => !isCashBank(l) : undefined}
                            onChange={(id, l) => onLedgerChosen('journal', row, id, l)} onCreate={createLedgerFor(l => setRow('journal', row.key, { ledger: l.id }))} />
                          {byId[row.ledger] && <div style={{ fontSize: 11, color: MUTED, marginTop: 3 }}>{byId[row.ledger].group_name} · {fmtDrCr(byId[row.ledger].balance)}</div>}
                        </td>
                        <td style={td}><BillControls row={row} ledger={byId[row.ledger]} bills={bills[row.ledger]} onChange={p => setRow('journal', row.key, p)} /></td>
                        {showCostCentre && <td style={td}>{ccSelect(row.cost_centre, v => setRow('journal', row.key, { cost_centre: v }))}</td>}
                        <td style={td}>{row.side === 'DR' ? <AmountInput compact value={row.amount} onChange={v => setRow('journal', row.key, { amount: v })} aria-label={`Debit line ${i + 1}`} /> : null}</td>
                        <td style={td}>{row.side === 'CR' ? <AmountInput compact value={row.amount} onChange={v => setRow('journal', row.key, { amount: v })} aria-label={`Credit line ${i + 1}`} /> : null}</td>
                        <td style={{ ...td, paddingTop: 9 }}>
                          <button className="fin-btn fin-btn-ghost" onClick={() => removeRow('journal', row.key)} aria-label={`Remove line ${i + 1}`} disabled={s.journal.length === 1}><Icon d={ic.trash} size={14} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr>
                    <td colSpan={4 + (showCostCentre ? 1 : 0)} style={{ padding: '10px 12px', fontWeight: 700, color: PRIMARY, fontSize: 13 }}>Total</td>
                    <td className="fin-num" style={{ padding: '10px 12px', fontWeight: 700, color: DR }}>{fmtAmt(fromPaise(totalDr))}</td>
                    <td className="fin-num" style={{ padding: '10px 12px', fontWeight: 700, color: CR }}>{fmtAmt(fromPaise(totalCr))}</td>
                    <td />
                  </tr></tfoot>
                </table>
              )}

              {mode === 'invoice' && (
                <>
                  <datalist id="fin-uqc">{['NOS', 'PCS', 'KGS', 'MTR', 'LTR', 'SET', 'BOX', 'TON', 'SQM', 'OTH'].map(u => <option key={u} value={u} />)}</datalist>
                <table className="fin-entry-table invoice">
                  <thead><tr>
                    <th style={{ ...th, width: 34 }}>#</th>
                    {showStock && <th style={{ ...th, minWidth: 180 }}>Stock item</th>}
                    {showStock && godowns.length > 0 && <th style={{ ...th, width: 130 }}>Godown</th>}
                    <th style={{ ...th, minWidth: 210 }}>{INVOICE[type].itemLabel}</th>
                    <th style={{ ...th, minWidth: 160 }}>Description</th>
                    <th style={{ ...th, width: 96 }}>HSN / SAC</th>
                    <th style={{ ...th, width: 84, textAlign: 'right' }}>Qty</th>
                    <th style={{ ...th, width: 70 }}>Unit</th>
                    <th style={{ ...th, width: 116, textAlign: 'right' }}>Rate</th>
                    <th style={{ ...th, width: 150, textAlign: 'right' }}>Amount</th>
                    <th style={{ ...th, width: 82 }}>GST %</th>
                    {showCostCentre && <th style={{ ...th, width: 130 }}>Cost centre</th>}
                    <th style={{ ...th, width: 40 }} />
                  </tr></thead>
                  <tbody>
                    {s.items.map((it, i) => {
                      const setItem = patch => setRow('items', it.key, patch)
                      const recompute = (qty, rate) => (toPaise(qty) && toPaise(rate) ? { amount: fromPaise(Math.round(Number(qty) * toPaise(rate))) } : {})
                      return (
                        <tr key={it.key}>
                          <td style={{ ...td, color: MUTED, fontSize: 12, paddingTop: 14 }}>{i + 1}</td>
                          {showStock && (
                            <td style={td}>
                              <select className="fin-input" aria-label={`Stock item line ${i + 1}`} value={it.stock_item || ''} style={{ padding: '7px 8px', fontSize: 12.5 }}
                                onChange={e => setItem(pickItem(e.target.value, it))}>
                                <option value="">— not stock —</option>
                                {stockItems.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
                              </select>
                              {it.stock_item && OUTWARD.includes(type) && onHand[`${it.stock_item}|${it.godown || ''}`] != null && (() => {
                                const have = Number(onHand[`${it.stock_item}|${it.godown || ''}`])
                                const short = Number(it.qty || 0) > have
                                return <div style={{ fontSize: 11, marginTop: 3, color: short ? '#b42318' : MUTED, fontWeight: short ? 700 : 400 }}>In stock: {have.toLocaleString('en-IN')}{short ? ' — not enough' : ''}</div>
                              })()}
                            </td>
                          )}
                          {showStock && godowns.length > 0 && (
                            <td style={td}>
                              <select className="fin-input" aria-label={`Godown line ${i + 1}`} value={it.godown || ''} style={{ padding: '7px 8px', fontSize: 12.5 }} onChange={e => setItem({ godown: e.target.value })}>
                                <option value="">—</option>
                                {godowns.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                              </select>
                            </td>
                          )}
                          <td style={td}>
                            <LedgerPicker compact ledgers={ledgers} value={it.ledger} filter={INVOICE[type].itemFilter}
                              onChange={id => setItem({ ledger: id })} onCreate={createLedgerFor(l => setItem({ ledger: l.id }))} />
                          </td>
                          <td style={td}><input className="fin-input" aria-label={`Description line ${i + 1}`} style={{ padding: '7px 10px' }} value={it.description} onChange={e => setItem({ description: e.target.value })} /></td>
                          <td style={td}><input className="fin-input" aria-label={`HSN line ${i + 1}`} style={{ padding: '7px 10px' }} value={it.hsn} onChange={e => setItem({ hsn: e.target.value })} /></td>
                          <td style={td}><input className="fin-input fin-num" aria-label={`Quantity line ${i + 1}`} inputMode="decimal" style={{ padding: '7px 10px', textAlign: 'right' }} value={it.qty}
                            onChange={e => setItem({ qty: e.target.value, ...recompute(e.target.value, it.rate) })} /></td>
                          <td style={td}><input className="fin-input" aria-label={`Unit line ${i + 1}`} list="fin-uqc" style={{ padding: '7px 6px', textTransform: 'uppercase' }} value={it.unit || ''} onChange={e => setItem({ unit: e.target.value.toUpperCase() })} /></td>
                          <td style={td}><AmountInput compact value={it.rate} aria-label={`Rate line ${i + 1}`} onChange={v => setItem({ rate: v, ...recompute(it.qty, v) })} /></td>
                          <td style={td}><AmountInput compact value={it.amount} aria-label={`Amount line ${i + 1}`} onChange={v => setItem({ amount: v })} /></td>
                          <td style={td}>
                            <select className="fin-input" aria-label={`GST rate line ${i + 1}`} value={it.gst_rate} onChange={e => setItem({ gst_rate: e.target.value })} style={{ padding: '7px 6px' }}>
                              {['0', '0.25', '3', '5', '12', '18', '28', '40'].map(r => <option key={r} value={r}>{r}%</option>)}
                            </select>
                          </td>
                          {showCostCentre && <td style={td}>{ccSelect(it.cost_centre, v => setItem({ cost_centre: v }))}</td>}
                          <td style={{ ...td, paddingTop: 9 }}>
                            <button className="fin-btn fin-btn-ghost" onClick={() => removeRow('items', it.key)} aria-label={`Remove line ${i + 1}`} disabled={s.items.length === 1}><Icon d={ic.trash} size={14} /></button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                </>
              )}
            </div>

            {mode === 'invoice' && invoice && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, padding: '14px 20px', borderTop: `1px solid ${BORDER}`, flexWrap: 'wrap' }}>
                <div style={{ display: 'grid', gap: 10, alignContent: 'start', minWidth: 240 }}>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                    <input id="v-interstate" type="checkbox" checked={s.interState} onChange={e => update({ interState: e.target.checked, interStateManual: true })} />
                    Inter-state supply (IGST)
                    {!s.interStateManual && s.party && <span style={{ fontSize: 11.5, color: MUTED }}>· set from {byId[s.party]?.state || 'party state'}</span>}
                  </label>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                    <input id="v-roundoff" type="checkbox" checked={s.roundOff} onChange={e => update({ roundOff: e.target.checked })} />
                    Round off to nearest rupee
                  </label>
                  {(INVOICE[type].tds || INVOICE[type].tcs) && (
                    <div style={{ display: 'grid', gap: 8 }}>
                      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                        <input id="v-tds" type="checkbox" checked={s.tds.enabled}
                          onChange={e => update(prev => ({ tds: { ...prev.tds, enabled: e.target.checked, auto: false, ledger: prev.tds.ledger || (INVOICE[type].tcs ? settings?.tcs_payable_ledger : settings?.tds_payable_ledger) || '' } }))} />
                        {INVOICE[type].tcs ? 'Collect TCS' : 'Deduct TDS'}
                      </label>
                      {s.tds.enabled && (
                        <select className="fin-input" aria-label="TDS section" value={s.tds.section} style={{ padding: '7px 8px' }}
                          onChange={e => { const sec = tdsSections.find(x => x.id === e.target.value); update(prev => ({ tds: { ...prev.tds, section: e.target.value, auto: false, base: '', reason: '', ledger: sec?.payable_ledger || prev.tds.ledger } })) }}>
                          <option value="">Section — type the rate yourself</option>
                          {tdsSections.filter(x => x.nature === (INVOICE[type].tcs ? 'TCS' : 'TDS')).map(x => <option key={x.id} value={x.id}>{x.code} · {x.description}</option>)}
                        </select>
                      )}
                      {s.tds.enabled && s.tds.reason && <span style={{ fontSize: 11.5, color: MUTED, maxWidth: 320, lineHeight: 1.4 }}>{s.tds.reason}</span>}
                      {s.tds.enabled && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(160px, 1fr) 90px', gap: 8 }}>
                          <LedgerPicker compact ledgers={ledgers} value={s.tds.ledger} filter={l => l.kind === 'TAX'} onChange={id => update(prev => ({ tds: { ...prev.tds, ledger: id } }))} />
                          <input className="fin-input fin-num" aria-label="TDS rate percent" inputMode="decimal" placeholder="Rate %" value={s.tds.rate}
                            style={{ padding: '7px 10px', textAlign: 'right' }} onChange={e => update(prev => ({ tds: { ...prev.tds, rate: e.target.value, base: prev.tds.section ? prev.tds.base : '' } }))} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 140px', gap: '6px 18px', fontSize: 13, alignContent: 'start' }}>
                  <dt style={{ color: MUTED }}>Taxable value</dt><dd className="fin-num" style={{ margin: 0 }}>{fmtAmt(fromPaise(invoice.taxable))}</dd>
                  {s.interState ? (<><dt style={{ color: MUTED }}>IGST</dt><dd className="fin-num" style={{ margin: 0 }}>{fmtAmt(fromPaise(invoice.igst))}</dd></>) : (<>
                    <dt style={{ color: MUTED }}>CGST</dt><dd className="fin-num" style={{ margin: 0 }}>{fmtAmt(fromPaise(invoice.cgst))}</dd>
                    <dt style={{ color: MUTED }}>SGST</dt><dd className="fin-num" style={{ margin: 0 }}>{fmtAmt(fromPaise(invoice.sgst))}</dd>
                  </>)}
                  {invoice.roundOff !== 0 && (<><dt style={{ color: MUTED }}>Round off</dt><dd className="fin-num" style={{ margin: 0 }}>{invoice.roundOff > 0 ? '+' : '−'}{fmtAmt(fromPaise(Math.abs(invoice.roundOff)))}</dd></>)}
                  <dt style={{ fontWeight: 700, color: PRIMARY, borderTop: `1px solid ${BORDER}`, paddingTop: 6 }}>Invoice total</dt>
                  <dd className="fin-num" style={{ margin: 0, fontWeight: 700, fontSize: 15, color: PRIMARY, borderTop: `1px solid ${BORDER}`, paddingTop: 6 }}>{s.currency ? `${currencies.find(c => c.id === s.currency)?.code || ''} ${fmtAmt(fromPaise(invoice.total))}` : `₹${fmtAmt(fromPaise(invoice.total))}`}</dd>
                  {s.currency && Number(s.exchangeRate) > 0 && (<><dt style={{ color: MUTED }}>In rupees @ {s.exchangeRate}</dt><dd className="fin-num" style={{ margin: 0 }}>₹{fmtAmt(fromPaise(Math.round(invoice.total * Number(s.exchangeRate))))}</dd></>)}
                  {invoice.tcs > 0 && (<>
                    <dt style={{ color: MUTED }}>Add TCS</dt><dd className="fin-num" style={{ margin: 0 }}>+{fmtAmt(fromPaise(invoice.tcs))}</dd>
                    <dt style={{ fontWeight: 600 }}>Receivable from customer</dt><dd className="fin-num" style={{ margin: 0, fontWeight: 600 }}>{fmtAmt(fromPaise(invoice.partyAmount))}</dd>
                  </>)}
                  {invoice.tds > 0 && (<>
                    <dt style={{ color: MUTED }}>Less TDS</dt><dd className="fin-num" style={{ margin: 0 }}>−{fmtAmt(fromPaise(invoice.tds))}</dd>
                    <dt style={{ fontWeight: 600 }}>{type === 'EXPENSE' ? 'Paid' : 'Payable to supplier'}</dt><dd className="fin-num" style={{ margin: 0, fontWeight: 600 }}>{fmtAmt(fromPaise(invoice.partyAmount))}</dd>
                  </>)}
                </dl>
              </div>
            )}
          </Card>

          {/* ── narration & attachment ── */}
          <Card>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
              <Field label="Narration" hint="Why this entry was made — appears on ledger statements">
                <textarea id="v-narration" className="fin-input" rows={3} value={s.narration} onChange={e => update({ narration: e.target.value })}
                  placeholder={type === 'PAYMENT' ? 'Being payment of bill …' : type === 'RECEIPT' ? 'Being amount received against invoice …' : 'Being …'} />
              </Field>
              <Field label="Attachment" hint={type === 'EXPENSE' ? 'Photo or PDF of the bill' : 'Bill, receipt or approval (optional)'}>
                <div style={{ border: `1.5px dashed ${BORDER}`, borderRadius: 8, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <Icon d={ic.paperclip} size={16} color={MUTED} />
                  <input id="v-attachment" type="file" accept="image/*,.pdf" capture="environment" onChange={e => { setFile(e.target.files?.[0] || null); setDirty(true) }} style={{ fontSize: 12.5, maxWidth: '100%' }} />
                  {!file && loadedVoucher?.attachment && <a href={loadedVoucher.attachment} target="_blank" rel="noreferrer" style={{ fontSize: 12.5, color: ACCENT }}>Current file</a>}
                </div>
              </Field>
            </div>
          </Card>
        </div>

        {/* ── side column ── */}
        <aside className="fin-entry-side">
          <EntryPreview lines={lines} byId={byId} />

          <Card>
            <div style={{ display: 'grid', gap: 10 }}>
              {needsApproval && (
                <Alert tone="info">Amount is at or above {fmtAmt(rule.min_amount)} — a manager will need to approve it before it posts.</Alert>
              )}
              <button className="fin-btn fin-btn-primary" style={{ justifyContent: 'center', padding: '11px 16px', fontSize: 14 }} disabled={saving} onClick={() => save(true)}>
                <Icon d={ic.check} size={15} /> {saving ? 'Saving…' : needsApproval ? 'Save & send for approval' : 'Save & post'} <span className="fin-kbd" style={{ background: 'rgba(255,255,255,.15)', color: '#fff', borderColor: 'rgba(255,255,255,.3)' }}>Ctrl+Enter</span>
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button className="fin-btn fin-btn-outline" style={{ justifyContent: 'center' }} disabled={saving} onClick={() => save(false)}>Save draft <span className="fin-kbd">Ctrl+S</span></button>
                <button className="fin-btn fin-btn-outline" style={{ justifyContent: 'center' }} onClick={() => hotkeys.Escape()}>Close <span className="fin-kbd">Esc</span></button>
              </div>
            </div>
          </Card>

          <Card title="Shortcuts" padded>
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 12px', fontSize: 12.5, color: '#475569', alignItems: 'center' }}>
              {Object.entries(TYPE_KEYS).map(([k, t]) => (
                <span key={k} style={{ display: 'contents' }}><span className="fin-kbd" style={{ justifySelf: 'start' }}>{k}</span><span>{VOUCHER_TYPES[t].label}</span></span>
              ))}
              <span className="fin-kbd" style={{ justifySelf: 'start' }}>Enter</span><span>Pick highlighted ledger</span>
              <span className="fin-kbd" style={{ justifySelf: 'start' }}>Alt+C</span><span>Create a ledger</span>
            </div>
          </Card>
        </aside>
      </div>

      <LedgerForm open={!!ledgerModal} onClose={() => setLedgerModal(null)} initialName={ledgerModal?.name || ''}
        onSaved={l => { reloadLedgers(); ledgerModal?.onSaved?.(l) }} />
    </Page>
  )
}
