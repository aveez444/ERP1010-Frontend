// pages/shared/production/YieldReport.jsx — material use against the BOM, by item and by heat / batch.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, card, errorText, input, money, qty, td, th, ItemPicker, PageHeader, Tabs } from '../engineering/engUI'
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
  const yc = v => (v === null ? undefined : n(v) < 95 ? '#b91c1c' : n(v) < 98 ? '#c2410c' : '#15803d')
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Material yield" subtitle="What the BOM says you needed for the good pieces made, against what was actually used (consumed + written off). Lowest yield first." />
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12.5, color: '#64748b' }}>Work orders created</span>
        <input type="date" style={{ ...input, width: 160 }} value={f.from} onChange={e => setF({ ...f, from: e.target.value })} />
        <span>to</span>
        <input type="date" style={{ ...input, width: 160 }} value={f.to} onChange={e => setF({ ...f, to: e.target.value })} />
        <div style={{ width: 340 }}><ItemPicker value={f.item} onChange={v => setF({ ...f, item: v })} params={{ is_manufactured: true, sellable: 'all' }} placeholder="All items made…" /></div>
        {f.item && <button style={{ border: 'none', background: 'none', color: '#2563eb', cursor: 'pointer' }} onClick={() => setF({ ...f, item: null })}>clear</button>}
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[['item', 'By item & material'], ['heat', 'By heat / batch']]} />
      {!d ? <div style={{ color: '#94a3b8' }}>Loading…</div> : tab === 'item' ? (
        <div style={{ ...card, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Item made</th><th style={th}>Material</th><th style={{ ...th, textAlign: 'right' }}>Orders</th><th style={{ ...th, textAlign: 'right' }}>Good pieces</th>
              <th style={{ ...th, textAlign: 'right' }}>Net need</th><th style={{ ...th, textAlign: 'right' }}>Allowed</th><th style={{ ...th, textAlign: 'right' }}>Used</th>
              <th style={{ ...th, textAlign: 'right' }}>Yield</th><th style={{ ...th, textAlign: 'right' }}>Over allowance</th><th style={{ ...th, textAlign: 'right' }}>Excess value</th></tr></thead>
            <tbody>
              {d.by_item.length === 0 ? <tr><td colSpan={10} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No production yet.</td></tr>
                : d.by_item.map((r, i) => (
                  <tr key={i}>
                    <td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{r.item}</td><td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{r.material}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{r.orders}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.good)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(r.net_need)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.allowed)}</td>
                    <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{qty(r.used)}</td>
                    <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: yc(r.yield_pct) }}>{pct(r.yield_pct)}</td>
                    <td style={{ ...td, textAlign: 'right', color: n(r.excess_pct) > 0 ? '#b91c1c' : undefined }}>{r.excess_pct === null ? '—' : `${n(r.excess_pct) > 0 ? '+' : ''}${pct(r.excess_pct)}`}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{n(r.excess_value) ? money(r.excess_value) : '—'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ ...card, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Material</th><th style={th}>Batch</th><th style={th}>Heat no.</th><th style={th}>Work orders</th><th style={{ ...th, textAlign: 'right' }}>Issued</th>
              <th style={{ ...th, textAlign: 'right' }}>Returned</th><th style={{ ...th, textAlign: 'right' }}>Used in good + rejected pieces</th><th style={{ ...th, textAlign: 'right' }}>Written off / rejected</th>
              <th style={{ ...th, textAlign: 'right' }}>Pieces made</th><th style={{ ...th, textAlign: 'right' }}>Yield</th></tr></thead>
            <tbody>
              {d.by_batch.length === 0 ? <tr><td colSpan={10} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No batch-tracked material issued yet.</td></tr>
                : d.by_batch.map((r, i) => (
                  <tr key={i}>
                    <td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{r.material}</td><td style={td}>{r.batch_no}</td><td style={td}>{r.heat_no || '—'}</td>
                    <td style={{ ...td, fontSize: 12 }}>{r.orders.join(', ')}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.issued)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.returned)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(r.consumed)}</td><td style={{ ...td, textAlign: 'right', color: n(r.written_off) ? '#b91c1c' : undefined }}>{qty(r.written_off)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(r.pieces_made)}</td><td style={{ ...td, textAlign: 'right', fontWeight: 700, color: yc(r.yield_pct) }}>{pct(r.yield_pct)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <div style={{ padding: '8px 14px 14px', fontSize: 12, color: '#94a3b8' }}>A low yield on one heat across several orders points to the material (foundry); low yield on one order points to the process.</div>
        </div>
      )}
    </div>
  )
}
