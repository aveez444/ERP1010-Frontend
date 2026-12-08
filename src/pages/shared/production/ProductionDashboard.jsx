// pages/shared/production/ProductionDashboard.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import {
  PRIMARY, dateIN, errorText, money, qty,
  Page, PageBanner, Card, Btn, ic, Icon, Table, Row, EmptyRow, Stat, StatGrid, Loading,
} from '../erpUI'
import { n } from './prodUI'

export default function ProductionDashboard({ role = 'employee' }) {
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [toast, setToast] = useState(null)
  useEffect(() => { api.get('/production/dashboard/').then(r => setD(r.data)).catch(e => setToast(errorText(e))) }, [])
  if (!d) return toast ? <Page><Card><div style={{ color: '#dc2626', fontSize: 13 }}>{toast}</div></Card></Page> : <Loading />
  const c = d.counts
  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Production · Overview"
        title="Production"
        subtitle="Work orders, today's output and how closed orders did against standard."
        actions={<>
          <Btn variant="glass" icon={ic.box} onClick={() => navigate(`/${role}/production/planning`)}>Planning (MRP)</Btn>
          <Btn variant="glass" icon={ic.truck} onClick={() => navigate(`/${role}/production/capacity`)}>Machine load</Btn>
          <Btn variant="glass" icon={ic.file} onClick={() => navigate(`/${role}/production/shift-log`)}>Shift log</Btn>
          <Btn variant="glass" icon={ic.scale} onClick={() => navigate(`/${role}/production/yield`)}>Material yield</Btn>
          {role === 'manager' && <Btn variant="white" icon={ic.plus} onClick={() => navigate(`/${role}/production/work-orders/new`)}>New work order</Btn>}
        </>}
      />
      <StatGrid>
        <Stat label="Drafts to release" value={c.DRAFT} />
        <Stat label="On the shop floor" value={n(c.RELEASED) + n(c.IN_PROGRESS)} sub={`${c.IN_PROGRESS} started`} />
        <Stat label="Completed, to close" value={c.COMPLETED} tone={c.COMPLETED ? 'amber' : undefined} />
        <Stat label="Late" value={d.late_count} tone={d.late_count ? 'red' : 'green'} />
        <Stat label="Today's output" value={qty(d.today.good)} sub={`${qty(d.today.rejected)} rejected · ${qty(d.today.minutes)} min logged`} />
        <Stat label="Value in WIP" value={money(d.wip_value)} highlight />
      </StatGrid>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: 20 }}>
        <Card title="Late work orders" subtitle="Past their due date and not finished">
          <Table head={<><th>WO</th><th>Item</th><th style={{ textAlign: 'right' }}>Done</th><th>Due</th><th>Step</th></>}>
            {d.late.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: '#0a9e6e', padding: '36px 16px', fontWeight: 600, borderBottom: 'none' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: '50%', background: '#e6fff5', marginBottom: 8 }}><Icon d={ic.check} size={20} /></span>
                <div>Nothing late.</div>
              </td></tr>
            ) : d.late.map(w => (
              <Row key={w.id} onClick={() => navigate(`/${role}/production/work-orders/${w.id}`)}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{w.wo_number}</td><td style={{ fontFamily: 'monospace', fontSize: 12 }}>{w.part_no}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{qty(w.completed_qty)}/{qty(w.quantity)}</td><td style={{ color: '#dc2626', fontWeight: 600 }}>{dateIN(w.planned_end)}</td>
                <td style={{ fontSize: 12 }}>{w.current_step || '—'}</td>
              </Row>
            ))}
          </Table>
        </Card>
        <Card title="Today by machine" subtitle="From today's shift logs">
          <Table head={<><th>Work centre</th><th style={{ textAlign: 'right' }}>Good</th><th style={{ textAlign: 'right' }}>Rejected</th><th style={{ textAlign: 'right' }}>Hours</th></>}>
            {d.today.by_work_centre.length === 0 ? <EmptyRow cols={4} text="No shift logs today." />
              : d.today.by_work_centre.map(r => (
                <Row key={r.work_centre}><td style={{ fontWeight: 600 }}>{r.work_centre}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.good)}</td>
                  <td className="erp-num" style={{ textAlign: 'right', color: n(r.rejected) ? '#dc2626' : undefined }}>{qty(r.rejected)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{(n(r.minutes) / 60).toFixed(1)}</td></Row>
              ))}
          </Table>
        </Card>
      </div>
      <Card title="Recently closed — actual against standard">
        <Table head={<><th>WO</th><th>Item</th><th style={{ textAlign: 'right' }}>Good / planned</th><th style={{ textAlign: 'right' }}>Standard</th>
          <th style={{ textAlign: 'right' }}>Actual</th><th style={{ textAlign: 'right' }}>Variance</th><th style={{ textAlign: 'right' }}>Per piece std → actual</th></>}>
          {d.recently_closed.length === 0 ? <EmptyRow cols={7} text="No closed work orders yet." />
            : d.recently_closed.map(w => (
              <Row key={w.id} onClick={() => navigate(`/${role}/production/work-orders/${w.id}`)}>
                <td style={{ fontWeight: 700, color: PRIMARY }}>{w.wo_number}</td><td style={{ fontFamily: 'monospace', fontSize: 12 }}>{w.part_no}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{qty(w.good)} / {qty(w.quantity)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{money(w.standard)}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{money(w.actual)}</td>
                <td className="erp-num" style={{ textAlign: 'right', fontWeight: 700, color: n(w.variance) > 0 ? '#dc2626' : '#0a9e6e' }}>{n(w.variance) > 0 ? '+' : ''}{money(w.variance)}</td>
                <td className="erp-num" style={{ textAlign: 'right' }}>{money(w.per_piece?.standard)} → {money(w.per_piece?.actual)}</td>
              </Row>
            ))}
        </Table>
      </Card>
    </Page>
  )
}
