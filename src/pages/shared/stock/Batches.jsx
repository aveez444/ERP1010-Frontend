// pages/shared/stock/Batches.jsx — batches / heat numbers with traceability.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, qty, dateIN, errorText, input, th, td, card, PageHeader, Pager, Row, Modal } from '../engineering/engUI'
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
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Batches & Heat Numbers" subtitle="Search a heat number to see where that material is and what it went into." />
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'center' }}>
        <input style={{ ...input, maxWidth: 360 }} placeholder="Batch no., heat no. or part no…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}>
          <input type="checkbox" checked={inStock} onChange={e => { setInStock(e.target.checked); setPage(1) }} /> In stock only
        </label>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Batch</th><th style={th}>Heat no.</th><th style={th}>Part No</th><th style={th}>Item</th>
            <th style={th}>Supplier</th><th style={th}>Source</th><th style={th}>Received</th><th style={{ ...th, textAlign: 'right' }}>In stock</th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No batches found.</td></tr>
              : data.results.map(b => (
                <Row key={b.id} onClick={() => setOpen(b)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{b.batch_no}</td>
                  <td style={td}>{b.heat_no || '—'}</td>
                  <td style={{ ...td, fontFamily: 'monospace' }}>{b.part_no}</td>
                  <td style={td}>{b.item_name}</td>
                  <td style={td}>{b.supplier_name || '—'}</td>
                  <td style={td}>{b.source}</td>
                  <td style={td}>{dateIN(b.received_on)}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{qty(b.on_hand || 0)}</td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
      {open && <Trace batch={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Tree({ node, depth = 0 }) {
  if (!node) return null
  return (
    <div style={{ marginLeft: depth ? 18 : 0, borderLeft: depth ? '2px solid #e2e8f0' : 'none', paddingLeft: depth ? 10 : 0, marginTop: 4 }}>
      <div style={{ fontSize: 13 }}>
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
  return (
    <Modal title={`Batch ${batch.batch_no}${batch.heat_no ? ` · heat ${batch.heat_no}` : ''}`} onClose={onClose} width={900}>
      {!data ? 'Loading…' : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 18 }}>
            <div>
              <h4 style={{ margin: '0 0 6px', color: PRIMARY }}>Made from</h4>
              {data.made_from.links.length ? data.made_from.links.map(l => <Tree key={l.id} node={l} />) : <div style={{ fontSize: 13, color: '#94a3b8' }}>Bought in (no parent batches)</div>}
            </div>
            <div>
              <h4 style={{ margin: '0 0 6px', color: PRIMARY }}>Used in</h4>
              {data.used_in.links.length ? data.used_in.links.map(l => <Tree key={l.id} node={l} />) : <div style={{ fontSize: 13, color: '#94a3b8' }}>Not used in any other batch yet</div>}
            </div>
          </div>
          <h4 style={{ margin: '0 0 6px', color: PRIMARY }}>Movements</h4>
          <MovementTable rows={data.movements} compact />
        </>
      )}
    </Modal>
  )
}
