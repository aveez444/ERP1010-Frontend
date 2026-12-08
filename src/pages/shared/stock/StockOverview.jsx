// pages/shared/stock/StockOverview.jsx — stock summary by item, balances by location, and the stock ledger.
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import {
  PRIMARY, money, qty, errorText, input, ItemPicker, useWarehouses,
  Page, PageBanner, Card, FilterBar, Toolbar, Check, Chip, SubHeading, Btn, ic, Table, Row, EmptyRow, LoadingRow, Pager, Modal,
} from '../erpUI'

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
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner eyebrow="Stock · Inventory" title="Stock" subtitle="What is in stock, where it is, and every movement in and out." />
      <Card>
        <FilterBar tabs={[['summary', 'Summary by item'], ['locations', 'By location & batch'], ['ledger', 'Stock ledger']]} value={tab} onChange={setTab} />
        {tab === 'summary' && <Summary onError={setToast} onOpen={setItemPanel} />}
        {tab === 'locations' && <Balances onError={setToast} />}
        {tab === 'ledger' && <Ledger onError={setToast} />}
      </Card>
      {itemPanel && <ItemStock row={itemPanel} onClose={() => setItemPanel(null)} />}
    </Page>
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
      <Toolbar right={<><Chip label="Items" value={data.count} /><Chip label="Stock value" value={money(data.total_value)} /></>}>
        <input style={{ ...input, width: 280 }} placeholder="Search part no. or name…" value={search} onChange={e => setSearch(e.target.value)} />
        <select style={{ ...input, width: 190 }} value={itemType} onChange={e => setItemType(e.target.value)}>
          {ITEM_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <Check checked={onlyStock} onChange={e => setOnlyStock(e.target.checked)}>In stock only</Check>
        <Check checked={low} onChange={e => setLow(e.target.checked)}>Below reorder level</Check>
      </Toolbar>
      <Table head={<>
        <th>Part No</th><th>Item</th><th>Unit</th>
        <th style={{ textAlign: 'right' }}>On hand</th><th style={{ textAlign: 'right' }}>At job workers</th>
        <th style={{ textAlign: 'right' }}>In QC</th><th style={{ textAlign: 'right' }}>Avg cost</th>
        <th style={{ textAlign: 'right' }}>Value</th><th style={{ textAlign: 'right' }}>Reorder level</th>
      </>}>
        {loading ? <LoadingRow cols={9} />
          : data.results.length === 0 ? <EmptyRow cols={9} text="No stock found." hint="Try clearing the filters, or post opening stock from Stock Entries." />
          : data.results.map(r => (
            <Row key={r.item_id} onClick={() => onOpen(r)}>
              <td style={{ fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{r.part_no}</td>
              <td>{r.name}</td>
              <td>{r.unit}</td>
              <td className="erp-num" style={{ textAlign: 'right', fontWeight: 700 }}>{qty(r.on_hand)}</td>
              <td className="erp-num" style={{ textAlign: 'right', color: Number(r.at_job_workers) ? '#c2410c' : '#cbd5e1' }}>{qty(r.at_job_workers)}</td>
              <td className="erp-num" style={{ textAlign: 'right', color: Number(r.in_quarantine) ? '#c8860a' : '#cbd5e1' }}>{qty(r.in_quarantine)}</td>
              <td className="erp-num" style={{ textAlign: 'right' }}>{money(r.average_cost)}</td>
              <td className="erp-num" style={{ textAlign: 'right', fontWeight: 600 }}>{money(r.value)}</td>
              <td className="erp-num" style={{ textAlign: 'right', color: r.below_reorder ? '#dc2626' : undefined, fontWeight: r.below_reorder ? 700 : 400 }}>
                {r.reorder_level !== null ? qty(r.reorder_level) : '—'}
                {r.below_reorder && <span style={{ marginLeft: 8, background: '#fef2f2', color: '#dc2626', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>Low</span>}
              </td>
            </Row>
          ))}
      </Table>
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
      <SubHeading>Where it is</SubHeading>
      <div style={{ marginBottom: 20 }}>
        <Table head={<><th>Location</th><th>Batch</th><th>Heat no.</th><th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Value</th></>}>
          {lines.length === 0 ? <EmptyRow cols={5} text="Not held anywhere." />
            : lines.map(l => (
              <Row key={l.id}><td style={{ fontWeight: 600 }}>{l.warehouse_code}</td><td>{l.batch_no || '—'}</td><td>{l.heat_no || '—'}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{qty(l.quantity)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{money(l.value)}</td></Row>
            ))}
        </Table>
      </div>
      <SubHeading>Last movements</SubHeading>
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
      <Toolbar>
        <select style={{ ...input, width: 260 }} value={wh} onChange={e => { setWh(e.target.value); setPage(1) }}>
          <option value="">All locations</option>
          {warehouses.map(w => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
        </select>
        <input style={{ ...input, width: 320 }} placeholder="Search item, batch or heat no…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
      </Toolbar>
      <Table head={<><th>Location</th><th>Part No</th><th>Item</th><th>Batch</th><th>Heat no.</th>
        <th style={{ textAlign: 'right' }}>Qty</th><th>Unit</th><th style={{ textAlign: 'right' }}>Value</th></>}>
        {data.results.length === 0 ? <EmptyRow cols={8} text="Nothing here." />
          : data.results.map(b => (
            <Row key={b.id}>
              <td style={{ fontWeight: 600 }}>{b.warehouse_code}</td>
              <td style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{b.part_no}</td>
              <td>{b.item_name}</td><td>{b.batch_no || '—'}</td><td>{b.heat_no || '—'}</td>
              <td className="erp-num" style={{ textAlign: 'right', fontWeight: 700 }}>{qty(b.quantity)}</td><td>{b.unit_symbol}</td>
              <td className="erp-num" style={{ textAlign: 'right' }}>{money(b.value)}</td>
            </Row>
          ))}
      </Table>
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
      <Toolbar>
        <div style={{ width: 300 }}><ItemPicker value={item} onChange={v => { setItem(v); setPage(1) }} placeholder="Filter by item…" /></div>
        <select style={{ ...input, width: 170 }} value={wh} onChange={e => { setWh(e.target.value); setPage(1) }}>
          <option value="">All locations</option>
          {warehouses.map(w => <option key={w.id} value={w.id}>{w.code}</option>)}
        </select>
        <select style={{ ...input, width: 170 }} value={type} onChange={e => { setType(e.target.value); setPage(1) }}>
          {MOVE_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <input style={{ ...input, width: 150 }} type="date" title="From date" value={from} onChange={e => { setFrom(e.target.value); setPage(1) }} />
        <input style={{ ...input, width: 150 }} type="date" title="To date" value={to} onChange={e => { setTo(e.target.value); setPage(1) }} />
        {item && <Btn small icon={ic.x} onClick={() => setItem(null)}>Clear item</Btn>}
      </Toolbar>
      <MovementTable rows={data.results} />
      <Pager page={page} count={data.count} onChange={setPage} />
    </>
  )
}

export function MovementTable({ rows, compact }) {
  return (
    <Table head={<>
      <th>Date</th><th>Type</th>{!compact && <th>Part No</th>}<th>Location</th>
      <th>Batch / heat</th><th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Rate</th>
      <th style={{ textAlign: 'right' }}>Value</th><th style={{ textAlign: 'right' }}>Balance</th><th>Reference</th>
    </>}>
      {rows.length === 0 ? <EmptyRow cols={10} text="No movements." />
        : rows.map(m => (
          <Row key={m.id}>
            <td style={{ whiteSpace: 'nowrap' }}>{new Date(m.posted_at).toLocaleDateString('en-IN')}</td>
            <td>{m.movement_type_display}</td>
            {!compact && <td style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{m.part_no}</td>}
            <td>{m.warehouse_code}</td>
            <td>{m.batch_no || '—'}{m.heat_no && <span style={{ color: '#94a3b8' }}> · {m.heat_no}</span>}</td>
            <td className="erp-num" style={{ textAlign: 'right', fontWeight: 700, color: Number(m.quantity) < 0 ? '#dc2626' : '#0a9e6e' }}>{Number(m.quantity) > 0 ? '+' : ''}{qty(m.quantity)}</td>
            <td className="erp-num" style={{ textAlign: 'right' }}>{money(m.rate)}</td>
            <td className="erp-num" style={{ textAlign: 'right' }}>{money(m.value)}</td>
            <td className="erp-num" style={{ textAlign: 'right' }}>{qty(m.balance_after)}</td>
            <td style={{ color: '#475569' }}>{m.reference_no || '—'}{m.remarks && <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{m.remarks}</div>}</td>
          </Row>
        ))}
    </Table>
  )
}
