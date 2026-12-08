// pages/shared/stock/Batches.jsx — batches / heat numbers with traceability.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import {
  PRIMARY, BORDER, qty, dateIN, errorText, input,
  Page, PageBanner, Card, Toolbar, Check, SubHeading, Table, Row, EmptyRow, Pager, Modal,
} from '../erpUI'
import { MovementTable } from './StockOverview'

export default function Batches() {
  const [search, setSearch] = useState('')
  const [inStock, setInStock] = useState(false)
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [open, setOpen] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      api.get('/stock/batches/', { params: { search, in_stock: inStock ? 'true' : undefined, page } })
        .then(r => setData(r.data)).catch(e => setToast(errorText(e)))
    }, 250)
    return () => clearTimeout(timer)
  }, [search, inStock, page])

  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner eyebrow="Stock · Traceability" title="Batches & Heat Numbers" subtitle="Search a heat number to see where that material is and what it went into." />
      <Card>
        <Toolbar>
          <input style={{ ...input, width: 360 }} placeholder="Batch no., heat no. or part no…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
          <Check checked={inStock} onChange={e => { setInStock(e.target.checked); setPage(1) }}>In stock only</Check>
        </Toolbar>
        <Table head={<><th>Batch</th><th>Heat no.</th><th>Part No</th><th>Item</th>
          <th>Supplier</th><th>Source</th><th>Received</th><th style={{ textAlign: 'right' }}>In stock</th></>}>
          {data.results.length === 0 ? <EmptyRow cols={8} text="No batches found." />
            : data.results.map(b => (
              <Row key={b.id} onClick={() => setOpen(b)}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{b.batch_no}</td>
                <td>{b.heat_no || '—'}</td>
                <td style={{ fontFamily: 'monospace' }}>{b.part_no}</td>
                <td>{b.item_name}</td>
                <td>{b.supplier_name || '—'}</td>
                <td>{b.source}</td>
                <td>{dateIN(b.received_on)}</td>
                <td className="erp-num" style={{ textAlign: 'right', fontWeight: 700 }}>{qty(b.on_hand || 0)}</td>
              </Row>
            ))}
        </Table>
        <Pager page={page} count={data.count} onChange={setPage} />
      </Card>
      {open && <Trace batch={open} onClose={() => setOpen(null)} />}
    </Page>
  )
}

function Tree({ node, depth = 0 }) {
  if (!node) return null
  return (
    <div style={{ marginLeft: depth ? 18 : 0, borderLeft: depth ? `2px solid ${BORDER}` : 'none', paddingLeft: depth ? 10 : 0, marginTop: 6 }}>
      <div style={{ fontSize: 13, padding: '6px 10px', background: '#f8fafc', borderRadius: 8, display: 'inline-block' }}>
        <b style={{ color: PRIMARY }}>{node.batch_no}</b>
        {node.heat_no && <span> · heat {node.heat_no}</span>}
        <span style={{ color: '#64748b' }}> · {node.part_no}</span>
      </div>
      {node.links.map(l => <Tree key={l.id} node={l} depth={depth + 1} />)}
    </div>
  )
}

function Trace({ batch, onClose }) {
  const [data, setData] = useState(null)
  useEffect(() => { api.get(`/stock/batches/${batch.id}/trace/`).then(r => setData(r.data)).catch(() => {}) }, [batch.id])
  const box = { border: `1px solid ${BORDER}`, borderRadius: 12, padding: 16, minWidth: 0 }
  return (
    <Modal title={`Batch ${batch.batch_no}${batch.heat_no ? ` · heat ${batch.heat_no}` : ''}`} onClose={onClose} width={900}>
      {!data ? <div style={{ color: '#94a3b8', fontSize: 13 }}>Loading…</div> : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            <div style={box}>
              <SubHeading>Made from</SubHeading>
              {data.made_from.links.length ? data.made_from.links.map(l => <Tree key={l.id} node={l} />) : <div style={{ fontSize: 13, color: '#94a3b8' }}>Bought in (no parent batches)</div>}
            </div>
            <div style={box}>
              <SubHeading>Used in</SubHeading>
              {data.used_in.links.length ? data.used_in.links.map(l => <Tree key={l.id} node={l} />) : <div style={{ fontSize: 13, color: '#94a3b8' }}>Not used in any other batch yet</div>}
            </div>
          </div>
          <SubHeading>Movements</SubHeading>
          <MovementTable rows={data.movements} compact />
        </>
      )}
    </Modal>
  )
}
