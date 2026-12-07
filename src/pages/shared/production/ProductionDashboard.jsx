// pages/shared/production/ProductionDashboard.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, money, outlineBtn, primaryBtn, qty, td, th, PageHeader, Row } from '../engineering/engUI'
import { Stat } from '../jobwork/jwUI'
import { WOStatus, n } from './prodUI'

export default function ProductionDashboard({ role = 'employee' }) {
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [toast, setToast] = useState(null)
  useEffect(() => { api.get('/production/dashboard/').then(r => setD(r.data)).catch(e => setToast(errorText(e))) }, [])
  if (!d) return <div style={{ fontFamily: FONT, padding: 20, color: '#94a3b8' }}>{toast || 'Loading…'}</div>
  const c = d.counts
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Production" subtitle="Work orders, today's output and how closed orders did against standard.">
        <button style={outlineBtn} onClick={() => navigate(`/${role}/production/planning`)}>Planning (MRP)</button>
        <button style={outlineBtn} onClick={() => navigate(`/${role}/production/capacity`)}>Machine load</button>
        <button style={outlineBtn} onClick={() => navigate(`/${role}/production/shift-log`)}>Shift log</button>
        <button style={outlineBtn} onClick={() => navigate(`/${role}/production/yield`)}>Material yield</button>
        {role === 'manager' && <button style={primaryBtn} onClick={() => navigate(`/${role}/production/work-orders/new`)}>+ New work order</button>}
      </PageHeader>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 20 }}>
        <Stat label="Drafts to release" value={c.DRAFT} />
        <Stat label="On the shop floor" value={n(c.RELEASED) + n(c.IN_PROGRESS)} sub={`${c.IN_PROGRESS} started`} />
        <Stat label="Completed, to close" value={c.COMPLETED} tone={c.COMPLETED ? 'amber' : undefined} />
        <Stat label="Late" value={d.late_count} tone={d.late_count ? 'red' : 'green'} />
        <Stat label="Today's output" value={qty(d.today.good)} sub={`${qty(d.today.rejected)} rejected · ${qty(d.today.minutes)} min logged`} />
        <Stat label="Value in WIP" value={money(d.wip_value)} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 16 }}>
        <div style={{ ...card, overflow: 'auto' }}>
          <div style={{ padding: '12px 16px 0', fontWeight: 700, color: PRIMARY }}>Late work orders</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>WO</th><th style={th}>Item</th><th style={{ ...th, textAlign: 'right' }}>Done</th><th style={th}>Due</th><th style={th}>Step</th></tr></thead>
            <tbody>
              {d.late.length === 0 ? <tr><td colSpan={5} style={{ ...td, textAlign: 'center', color: '#15803d', padding: 24 }}>Nothing late.</td></tr>
                : d.late.map(w => (
                  <Row key={w.id} onClick={() => navigate(`/${role}/production/work-orders/${w.id}`)}>
                    <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{w.wo_number}</td><td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{w.part_no}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{qty(w.completed_qty)}/{qty(w.quantity)}</td><td style={{ ...td, color: '#b91c1c' }}>{dateIN(w.planned_end)}</td>
                    <td style={{ ...td, fontSize: 12 }}>{w.current_step || '—'}</td>
                  </Row>
                ))}
            </tbody>
          </table>
        </div>
        <div style={{ ...card, overflow: 'auto' }}>
          <div style={{ padding: '12px 16px 0', fontWeight: 700, color: PRIMARY }}>Today by machine</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Work centre</th><th style={{ ...th, textAlign: 'right' }}>Good</th><th style={{ ...th, textAlign: 'right' }}>Rejected</th><th style={{ ...th, textAlign: 'right' }}>Hours</th></tr></thead>
            <tbody>
              {d.today.by_work_centre.length === 0 ? <tr><td colSpan={4} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>No shift logs today.</td></tr>
                : d.today.by_work_centre.map(r => (
                  <tr key={r.work_centre}><td style={td}>{r.work_centre}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.good)}</td>
                    <td style={{ ...td, textAlign: 'right', color: n(r.rejected) ? '#b91c1c' : undefined }}>{qty(r.rejected)}</td><td style={{ ...td, textAlign: 'right' }}>{(n(r.minutes) / 60).toFixed(1)}</td></tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <div style={{ padding: '12px 16px 0', fontWeight: 700, color: PRIMARY }}>Recently closed — actual against standard</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>WO</th><th style={th}>Item</th><th style={{ ...th, textAlign: 'right' }}>Good / planned</th><th style={{ ...th, textAlign: 'right' }}>Standard</th>
            <th style={{ ...th, textAlign: 'right' }}>Actual</th><th style={{ ...th, textAlign: 'right' }}>Variance</th><th style={{ ...th, textAlign: 'right' }}>Per piece std → actual</th></tr></thead>
          <tbody>
            {d.recently_closed.length === 0 ? <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>No closed work orders yet.</td></tr>
              : d.recently_closed.map(w => (
                <Row key={w.id} onClick={() => navigate(`/${role}/production/work-orders/${w.id}`)}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{w.wo_number}</td><td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{w.part_no}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{qty(w.good)} / {qty(w.quantity)}</td><td style={{ ...td, textAlign: 'right' }}>{money(w.standard)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{money(w.actual)}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: n(w.variance) > 0 ? '#b91c1c' : '#15803d' }}>{n(w.variance) > 0 ? '+' : ''}{money(w.variance)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{money(w.per_piece?.standard)} → {money(w.per_piece?.actual)}</td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
