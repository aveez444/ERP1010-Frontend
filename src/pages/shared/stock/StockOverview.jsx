// pages/shared/stock/StockOverview.jsx — stock summary by item, balances by location, and the stock ledger.
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import {
  FONT, PRIMARY, money, qty, errorText, input, th, td, card, PageHeader, Tabs, Pager, Row, ItemPicker, Modal,
  useWarehouses,
} from '../engineering/engUI'

const ITEM_TYPES = [['', 'All item types'], ['RAW', 'Raw material'], ['SEMI', 'Semi-finished'], ['FINISHED', 'Finished good'],
  ['BOUGHT_OUT', 'Bought-out part'], ['TRADED', 'Traded good'], ['CONSUMABLE', 'Consumable']]
const MOVE_TYPES = [['', 'All movements'], ['OPENING', 'Opening'], ['RECEIPT', 'Receipt'], ['ISSUE', 'Issue'], ['TRANSFER', 'Transfer'],
  ['PRODUCTION', 'Production'], ['JOB_WORK', 'Job work'], ['DISPATCH', 'Dispatch'], ['RETURN', 'Return'], ['ADJUSTMENT', 'Adjustment'], ['SCRAP', 'Scrap']]

export default function StockOverview() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'summary'
  const setTab = t => setParams({ tab: t })
  const [toast, setToast] = useState(null)
  const [itemPanel, setItemPanel] = useState(null)

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Stock" subtitle="What is in stock, where it is, and every movement in and out." />
      <Tabs tabs={[['summary', 'Summary by item'], ['locations', 'By location & batch'], ['ledger', 'Stock ledger']]} value={tab} onChange={setTab} />
      {tab === 'summary' && <Summary onError={setToast} onOpen={setItemPanel} />}
      {tab === 'locations' && <Balances onError={setToast} />}
      {tab === 'ledger' && <Ledger onError={setToast} />}
      {itemPanel && <ItemStock row={itemPanel} onClose={() => setItemPanel(null)} />}
    </div>
  )
}

function Summary({ onError, onOpen }) {
  const [search, setSearch] = useState('')
  const [itemType, setItemType] = useState('')
  const [onlyStock, setOnlyStock] = useState(true)
  const [low, setLow] = useState(false)
  const [data, setData] = useState({ results: [], total_value: 0, count: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      api.get('/stock/summary/', { params: { search, item_type: itemType || undefined, in_stock: onlyStock ? 'true' : undefined, below_reorder: low ? 'true' : undefined } })
        .then(r => setData(r.data)).catch(e => onError(errorText(e))).finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(timer)
  }, [search, itemType, onlyStock, low, onError])

  return (
    <>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <input style={{ ...input, maxWidth: 300 }} placeholder="Search part no. or name…" value={search} onChange={e => setSearch(e.target.value)} />
        <select style={{ ...input, maxWidth: 200 }} value={itemType} onChange={e => setItemType(e.target.value)}>
          {ITEM_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={onlyStock} onChange={e => setOnlyStock(e.target.checked)} /> In stock only</label>
        <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={low} onChange={e => setLow(e.target.checked)} /> Below reorder level</label>
        <div style={{ marginLeft: 'auto', fontSize: 13, color: '#475569' }}>
          {data.count} items · stock value <b style={{ color: PRIMARY }}>{money(data.total_value)}</b>
        </div>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>
            <th style={th}>Part No</th><th style={th}>Item</th><th style={th}>Unit</th>
            <th style={{ ...th, textAlign: 'right' }}>On hand</th><th style={{ ...th, textAlign: 'right' }}>At job workers</th>
            <th style={{ ...th, textAlign: 'right' }}>In QC</th><th style={{ ...th, textAlign: 'right' }}>Avg cost</th>
            <th style={{ ...th, textAlign: 'right' }}>Value</th><th style={{ ...th, textAlign: 'right' }}>Reorder level</th>
          </tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={9} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>Loading…</td></tr>
              : data.results.length === 0 ? <tr><td colSpan={9} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No stock found.</td></tr>
              : data.results.map(r => (
                <Row key={r.item_id} onClick={() => onOpen(r)}>
                  <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{r.part_no}</td>
                  <td style={td}>{r.name}</td>
                  <td style={td}>{r.unit}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{qty(r.on_hand)}</td>
                  <td style={{ ...td, textAlign: 'right', color: Number(r.at_job_workers) ? '#c2410c' : '#cbd5e1' }}>{qty(r.at_job_workers)}</td>
                  <td style={{ ...td, textAlign: 'right', color: Number(r.in_quarantine) ? '#a16207' : '#cbd5e1' }}>{qty(r.in_quarantine)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{money(r.average_cost)}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{money(r.value)}</td>
                  <td style={{ ...td, textAlign: 'right', color: r.below_reorder ? '#b91c1c' : undefined, fontWeight: r.below_reorder ? 700 : 400 }}>
                    {r.reorder_level !== null ? qty(r.reorder_level) : '—'}{r.below_reorder && ' ⚠'}
                  </td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function ItemStock({ row, onClose }) {
  const [lines, setLines] = useState([])
  const [moves, setMoves] = useState([])
  useEffect(() => {
    api.get('/stock/balances/', { params: { item: row.item_id, page_size: 200 } }).then(r => setLines(r.data?.results || [])).catch(() => {})
    api.get('/stock/ledger/', { params: { item: row.item_id, page_size: 15 } }).then(r => setMoves(r.data?.results || [])).catch(() => {})
  }, [row.item_id])
  return (
    <Modal title={`${row.part_no} — ${row.name}`} onClose={onClose} width={860}>
      <h4 style={{ margin: '0 0 8px', color: PRIMARY }}>Where it is</h4>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 18 }}>
        <thead><tr><th style={th}>Location</th><th style={th}>Batch</th><th style={th}>Heat no.</th><th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={{ ...th, textAlign: 'right' }}>Value</th></tr></thead>
        <tbody>{lines.map(l => (
          <tr key={l.id}><td style={td}>{l.warehouse_code}</td><td style={td}>{l.batch_no || '—'}</td><td style={td}>{l.heat_no || '—'}</td>
            <td style={{ ...td, textAlign: 'right' }}>{qty(l.quantity)}</td><td style={{ ...td, textAlign: 'right' }}>{money(l.value)}</td></tr>
        ))}</tbody>
      </table>
      <h4 style={{ margin: '0 0 8px', color: PRIMARY }}>Last movements</h4>
      <MovementTable rows={moves} compact />
    </Modal>
  )
}

function Balances({ onError }) {
  const warehouses = useWarehouses()
  const [wh, setWh] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  useEffect(() => {
    const timer = setTimeout(() => {
      api.get('/stock/balances/', { params: { warehouse: wh || undefined, search, page } })
        .then(r => setData(r.data)).catch(e => onError(errorText(e)))
    }, 250)
    return () => clearTimeout(timer)
  }, [wh, search, page, onError])
  return (
    <>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <select style={{ ...input, maxWidth: 260 }} value={wh} onChange={e => { setWh(e.target.value); setPage(1) }}>
          <option value="">All locations</option>
          {warehouses.map(w => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
        </select>
        <input style={{ ...input, maxWidth: 320 }} placeholder="Search item, batch or heat no…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Location</th><th style={th}>Part No</th><th style={th}>Item</th><th style={th}>Batch</th><th style={th}>Heat no.</th>
            <th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={th}>Unit</th><th style={{ ...th, textAlign: 'right' }}>Value</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>Nothing here.</td></tr>
              : data.results.map(b => (
                <tr key={b.id}>
                  <td style={{ ...td, fontWeight: 600 }}>{b.warehouse_code}</td>
                  <td style={{ ...td, fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{b.part_no}</td>
                  <td style={td}>{b.item_name}</td><td style={td}>{b.batch_no || '—'}</td><td style={td}>{b.heat_no || '—'}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{qty(b.quantity)}</td><td style={td}>{b.unit_symbol}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{money(b.value)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
    </>
  )
}

function Ledger({ onError }) {
  const warehouses = useWarehouses()
  const [item, setItem] = useState(null)
  const [wh, setWh] = useState('')
  const [type, setType] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  useEffect(() => {
    api.get('/stock/ledger/', { params: { item: item?.id, warehouse: wh || undefined, type: type || undefined, from: from || undefined, to: to || undefined, page } })
      .then(r => setData(r.data)).catch(e => onError(errorText(e)))
  }, [item, wh, type, from, to, page, onError])
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 150px 150px auto', gap: 10, marginBottom: 14, alignItems: 'center' }}>
        <ItemPicker value={item} onChange={v => { setItem(v); setPage(1) }} placeholder="Filter by item…" />
        <select style={input} value={wh} onChange={e => { setWh(e.target.value); setPage(1) }}>
          <option value="">All locations</option>
          {warehouses.map(w => <option key={w.id} value={w.id}>{w.code}</option>)}
        </select>
        <select style={input} value={type} onChange={e => { setType(e.target.value); setPage(1) }}>
          {MOVE_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <input style={input} type="date" value={from} onChange={e => { setFrom(e.target.value); setPage(1) }} />
        <input style={input} type="date" value={to} onChange={e => { setTo(e.target.value); setPage(1) }} />
        {item && <button style={{ background: 'none', border: 'none', color: PRIMARY, cursor: 'pointer', fontWeight: 600 }} onClick={() => setItem(null)}>Clear item</button>}
      </div>
      <div style={{ ...card, overflow: 'auto' }}><MovementTable rows={data.results} /></div>
      <Pager page={page} count={data.count} onChange={setPage} />
    </>
  )
}

export function MovementTable({ rows, compact }) {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead><tr>
        <th style={th}>Date</th><th style={th}>Type</th>{!compact && <th style={th}>Part No</th>}<th style={th}>Location</th>
        <th style={th}>Batch / heat</th><th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={{ ...th, textAlign: 'right' }}>Rate</th>
        <th style={{ ...th, textAlign: 'right' }}>Value</th><th style={{ ...th, textAlign: 'right' }}>Balance</th><th style={th}>Reference</th>
      </tr></thead>
      <tbody>
        {rows.length === 0 ? <tr><td colSpan={10} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>No movements.</td></tr>
          : rows.map(m => (
            <tr key={m.id}>
              <td style={{ ...td, whiteSpace: 'nowrap' }}>{new Date(m.posted_at).toLocaleDateString('en-IN')}</td>
              <td style={td}>{m.movement_type_display}</td>
              {!compact && <td style={{ ...td, fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{m.part_no}</td>}
              <td style={td}>{m.warehouse_code}</td>
              <td style={td}>{m.batch_no || '—'}{m.heat_no && <span style={{ color: '#94a3b8' }}> · {m.heat_no}</span>}</td>
              <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: Number(m.quantity) < 0 ? '#b91c1c' : '#15803d' }}>{Number(m.quantity) > 0 ? '+' : ''}{qty(m.quantity)}</td>
              <td style={{ ...td, textAlign: 'right' }}>{money(m.rate)}</td>
              <td style={{ ...td, textAlign: 'right' }}>{money(m.value)}</td>
              <td style={{ ...td, textAlign: 'right' }}>{qty(m.balance_after)}</td>
              <td style={{ ...td, color: '#475569' }}>{m.reference_no || '—'}{m.remarks && <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{m.remarks}</div>}</td>
            </tr>
          ))}
      </tbody>
    </table>
  )
}
