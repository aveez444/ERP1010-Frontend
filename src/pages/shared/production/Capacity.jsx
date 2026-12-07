// pages/shared/production/Capacity.jsx — machine load: remaining standard hours on open work orders against capacity.
import { Fragment, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, card, dateIN, errorText, input, qty, td, th, PageHeader } from '../engineering/engUI'
import { WOStatus, n } from './prodUI'

const loadColor = p => (p === null || p === undefined ? '#94a3b8' : n(p) > 100 ? '#b91c1c' : n(p) > 85 ? '#c2410c' : '#15803d')

function LoadCell({ w }) {
  const firm = n(w.firm_hours), draft = n(w.draft_hours), avail = n(w.available_hours)
  const scale = Math.max(avail, firm + draft, 1)
  return (
    <td style={{ ...td, minWidth: 110 }}>
      <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', background: '#f1f5f9', position: 'relative' }}>
        <div style={{ width: `${(firm / scale) * 100}%`, background: '#2563eb' }} />
        <div style={{ width: `${(draft / scale) * 100}%`, background: '#93c5fd' }} />
      </div>
      <div style={{ fontSize: 11.5, marginTop: 3, color: loadColor(w.load_pct), fontWeight: 600 }}>
        {firm + draft ? `${(firm + draft).toFixed(1)} h` : '—'}{w.load_pct !== null && firm + draft ? ` · ${n(w.load_pct).toFixed(0)}%` : ''}
      </div>
    </td>
  )
}

export default function Capacity({ role = 'employee' }) {
  const navigate = useNavigate()
  const [weeks, setWeeks] = useState(6)
  const [d, setD] = useState(null)
  const [open, setOpen] = useState({})
  const [toast, setToast] = useState(null)
  useEffect(() => {
    api.get('/production/planning/capacity/', { params: { weeks } }).then(r => setD(r.data)).catch(e => setToast(errorText(e)))
  }, [weeks])
  if (!d) return <div style={{ fontFamily: FONT, padding: 20, color: '#94a3b8' }}>{toast || 'Loading…'}</div>
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Machine load"
        subtitle={`Standard hours still to run on open work orders (pieces left × std minutes, plus setup if not started), in the week each order is planned to start, against capacity (machines × shifts × hours × ${d.working_days_per_week} days). Overdue work counts in this week.`}>
        <select style={{ ...input, width: 140 }} value={weeks} onChange={e => setWeeks(Number(e.target.value))}>
          {[4, 6, 8, 12].map(w => <option key={w} value={w}>{w} weeks</option>)}
        </select>
      </PageHeader>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>
            <th style={th}>Work centre</th><th style={{ ...th, textAlign: 'right' }}>Open hours</th><th style={{ ...th, textAlign: 'right' }}>Days of work</th>
            {d.weeks.map((w, i) => <th key={w} style={th}>{i === 0 ? 'This week' : `w/c ${dateIN(w).slice(0, 6)}`}</th>)}
            <th style={{ ...th, textAlign: 'right' }}>Later</th><th style={th}></th>
          </tr></thead>
          <tbody>
            {d.work_centres.map(r => (
              <Fragment key={r.work_centre || 'none'}>
                <tr>
                  <td style={td}><b>{r.code}</b><div style={{ fontSize: 11.5, color: '#64748b' }}>{r.name}</div>
                    {n(r.overdue_hours) > 0 && <div style={{ fontSize: 11, color: '#b91c1c', fontWeight: 600 }}>{n(r.overdue_hours).toFixed(1)} h overdue</div>}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{n(r.total_hours).toFixed(1)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{r.days_of_work === null ? '—' : n(r.days_of_work).toFixed(1)}</td>
                  {r.weeks.map(w => <LoadCell key={w.week_start} w={w} />)}
                  <td style={{ ...td, textAlign: 'right' }}>{n(r.later_hours) ? n(r.later_hours).toFixed(1) : '—'}</td>
                  <td style={td}>{r.operations.length > 0 && <button style={{ border: 'none', background: 'none', color: '#2563eb', cursor: 'pointer', fontSize: 12 }}
                    onClick={() => setOpen(o => ({ ...o, [r.code]: !o[r.code] }))}>{open[r.code] ? 'hide' : `${r.operations.length} steps`}</button>}</td>
                </tr>
                {open[r.code] && (
                  <tr><td colSpan={d.weeks.length + 5} style={{ ...td, background: '#f8fafc', padding: '8px 16px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <tbody>
                        {r.operations.map((o, i) => (
                          <tr key={i} style={{ cursor: 'pointer' }} onClick={() => navigate(`/${role}/production/work-orders/${o.work_order}`)}>
                            <td style={{ fontSize: 12, padding: '3px 6px', fontWeight: 700 }}>{o.wo_number}</td>
                            <td style={{ fontSize: 12, padding: '3px 6px', fontFamily: 'monospace' }}>{o.part_no}</td>
                            <td style={{ fontSize: 12, padding: '3px 6px' }}>Op {o.sequence} {o.name}</td>
                            <td style={{ fontSize: 12, padding: '3px 6px', textAlign: 'right' }}>{qty(o.pieces_left)} pcs</td>
                            <td style={{ fontSize: 12, padding: '3px 6px', textAlign: 'right' }}>{n(o.hours).toFixed(1)} h</td>
                            <td style={{ fontSize: 12, padding: '3px 6px', color: o.overdue ? '#b91c1c' : undefined }}>
                              {dateIN(o.planned_start || o.planned_end)}{o.overdue ? ' (overdue)' : ''}</td>
                            <td style={{ padding: '3px 6px' }}><WOStatus status={o.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 12, color: '#94a3b8', display: 'flex', gap: 16 }}>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#2563eb', borderRadius: 2 }} /> released / in progress</span>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#93c5fd', borderRadius: 2 }} /> draft</span>
        <span>Over 100% means the week's work does not fit: move dates, add a shift or send the step out for job work.</span>
      </div>
    </div>
  )
}
