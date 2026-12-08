// pages/shared/production/YieldReport.jsx — material use against the BOM, by item and by heat / batch.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { errorText, input, money, qty, ItemPicker, Page, PageBanner, Card, Toolbar, Btn, ic, Table, Row, EmptyRow, LoadingRow, Tabs } from '../erpUI'
import { n, pct } from './prodUI'

export default function YieldReport() {
  const [f, setF] = useState({ from: '', to: '', item: null })
  const [d, setD] = useState(null)
  const [tab, setTab] = useState('item')
  const [toast, setToast] = useState(null)
  useEffect(() => {
    api.get('/production/reports/yield/', { params: { from: f.from || undefined, to: f.to || undefined, item: f.item?.id } })
      .then(r => setD(r.data)).catch(e => setToast(errorText(e)))
  }, [f])
  const yc = v => (v === null ? undefined : n(v) < 95 ? '#dc2626' : n(v) < 98 ? '#c2410c' : '#0a9e6e')
  const mono = { fontFamily: 'monospace', fontSize: 12 }
  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner eyebrow="Production · Reports" title="Material yield" subtitle="What the BOM says you needed for the good pieces made, against what was actually used (consumed + written off). Lowest yield first." />
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[['item', 'By item & material'], ['heat', 'By heat / batch']]} />
        <Toolbar>
          <span style={{ fontSize: 12.5, color: '#64748b', fontWeight: 600 }}>Work orders created</span>
          <input type="date" style={{ ...input, width: 160 }} value={f.from} onChange={e => setF({ ...f, from: e.target.value })} />
          <span style={{ color: '#94a3b8', fontSize: 13 }}>to</span>
          <input type="date" style={{ ...input, width: 160 }} value={f.to} onChange={e => setF({ ...f, to: e.target.value })} />
          <div style={{ width: 320 }}><ItemPicker value={f.item} onChange={v => setF({ ...f, item: v })} params={{ is_manufactured: true, sellable: 'all' }} placeholder="All items made…" /></div>
          {f.item && <Btn small icon={ic.x} onClick={() => setF({ ...f, item: null })}>Clear</Btn>}
        </Toolbar>
        {tab === 'item' ? (
          <Table head={<><th>Item made</th><th>Material</th><th style={{ textAlign: 'right' }}>Orders</th><th style={{ textAlign: 'right' }}>Good pieces</th>
            <th style={{ textAlign: 'right' }}>Net need</th><th style={{ textAlign: 'right' }}>Allowed</th><th style={{ textAlign: 'right' }}>Used</th>
            <th style={{ textAlign: 'right' }}>Yield</th><th style={{ textAlign: 'right' }}>Over allowance</th><th style={{ textAlign: 'right' }}>Excess value</th></>}>
            {!d ? <LoadingRow cols={10} /> : d.by_item.length === 0 ? <EmptyRow cols={10} text="No production yet." />
              : d.by_item.map((r, i) => (
                <Row key={i}>
                  <td style={mono}>{r.item}</td><td style={mono}>{r.material}</td>
                  <td className="erp-num" style={{ textAlign: 'right' }}>{r.orders}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.good)}</td>
                  <td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.net_need)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.allowed)}</td>
                  <td className="erp-num" style={{ textAlign: 'right', fontWeight: 600 }}>{qty(r.used)}</td>
                  <td className="erp-num" style={{ textAlign: 'right', fontWeight: 700, color: yc(r.yield_pct) }}>{pct(r.yield_pct)}</td>
                  <td className="erp-num" style={{ textAlign: 'right', color: n(r.excess_pct) > 0 ? '#dc2626' : undefined }}>{r.excess_pct === null ? '—' : `${n(r.excess_pct) > 0 ? '+' : ''}${pct(r.excess_pct)}`}</td>
                  <td className="erp-num" style={{ textAlign: 'right' }}>{n(r.excess_value) ? money(r.excess_value) : '—'}</td>
                </Row>
              ))}
          </Table>
        ) : (
          <>
            <Table head={<><th>Material</th><th>Batch</th><th>Heat no.</th><th>Work orders</th><th style={{ textAlign: 'right' }}>Issued</th>
              <th style={{ textAlign: 'right' }}>Returned</th><th style={{ textAlign: 'right' }}>Used in good + rejected pieces</th><th style={{ textAlign: 'right' }}>Written off / rejected</th>
              <th style={{ textAlign: 'right' }}>Pieces made</th><th style={{ textAlign: 'right' }}>Yield</th></>}>
              {!d ? <LoadingRow cols={10} /> : d.by_batch.length === 0 ? <EmptyRow cols={10} text="No batch-tracked material issued yet." />
                : d.by_batch.map((r, i) => (
                  <Row key={i}>
                    <td style={mono}>{r.material}</td><td>{r.batch_no}</td><td>{r.heat_no || '—'}</td>
                    <td style={{ fontSize: 12 }}>{r.orders.join(', ')}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.issued)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.returned)}</td>
                    <td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.consumed)}</td><td className="erp-num" style={{ textAlign: 'right', color: n(r.written_off) ? '#dc2626' : undefined }}>{qty(r.written_off)}</td>
                    <td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.pieces_made)}</td><td className="erp-num" style={{ textAlign: 'right', fontWeight: 700, color: yc(r.yield_pct) }}>{pct(r.yield_pct)}</td>
                  </Row>
                ))}
            </Table>
            <div style={{ paddingTop: 12, fontSize: 12, color: '#94a3b8' }}>A low yield on one heat across several orders points to the material (foundry); low yield on one order points to the process.</div>
          </>
        )}
      </Card>
    </Page>
  )
}
