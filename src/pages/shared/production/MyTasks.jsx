// pages/employee/production/MyTasks.jsx
//
// Operator queue — every open operation at the logged-in user's assigned
// work center (Option A: scoped by station, not by named assignment).
// Route: { path: 'production/my-tasks', element: <MyTasks /> }  // under /employee or /manager
//
// Talks to apps/production:
//   GET  /production/operations/my-tasks/
//   POST /production/operations/{id}/log-progress/
//
// If the operator has no work_center_assignment yet, my-tasks/ returns []
// and this shows a "not assigned to a work center" hint rather than an
// empty task list, since those are different situations for the operator.

import { useEffect, useState, useCallback } from 'react'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT  = '#1e88e5'
const BORDER  = '#e2e8f0'
const FONT    = "'Inter', 'Segoe UI', sans-serif"
const PRODUCTION_BASE = '/production'

const todayStr = () => new Date().toISOString().slice(0, 10)

const STATUS_COLORS = {
  NOT_STARTED: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  IN_PROGRESS: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  ON_HOLD:     { bg: '#fee2e2', color: '#dc2626', dot: '#ef4444' },
  COMPLETED:   { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
}
const STATUS_LABELS = { NOT_STARTED: 'Not Started', IN_PROGRESS: 'In Progress', ON_HOLD: 'On Hold', COMPLETED: 'Completed' }

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
    <span style={{ background: s.bg, color: s.color, padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {STATUS_LABELS[status] || status}
    </span>
  )
}

const card = { background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, padding: '18px 20px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)' }
const btnPrimary = { border: 'none', background: ACCENT, color: '#fff', padding: '9px 16px', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT }
const inputStyle = { padding: '9px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, color: '#111827', background: '#fff', width: '100%' }
const label = { fontSize: 11.5, fontWeight: 600, color: '#6b7280', marginBottom: 4, display: 'block' }

function TabLoading() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 60, color: '#94a3b8' }}>
      <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
      Loading your tasks...
    </div>
  )
}

export default function MyTasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`${PRODUCTION_BASE}/operations/my-tasks/`)
      setTasks(res.data)
    } catch (e) {
      console.error(e)
      setError('Could not load your tasks.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const openLogForm = (task) => {
    setExpandedId(task.id)
    setForm({
      date: todayStr(),
      hours_logged: '',
      qty_completed_today: '0',
      qty_rejected_today: '0',
      notes: '',
    })
  }

  const submitLog = async (task) => {
    setSubmitting(true)
    try {
      await api.post(`${PRODUCTION_BASE}/operations/${task.id}/log-progress/`, form)
      setExpandedId(null)
      load()
    } catch (e) {
      alert(e.response?.data?.detail || 'Could not log progress.')
    } finally {
      setSubmitting(false)
    }
  }

  const remainingQty = (t) => Math.max(0, Number(t.planned_qty) - Number(t.completed_qty))

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      <div style={{ maxWidth: 720, margin: '0 auto', padding: '24px 20px 60px' }}>
        <div style={{ marginBottom: 18 }}>
          <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>My Tasks</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>Open work at your assigned work center, in order.</p>
        </div>

        {loading ? <TabLoading /> : error ? (
          <div style={{ ...card, color: '#dc2626' }}>{error}</div>
        ) : tasks.length === 0 ? (
          <div style={{ ...card, textAlign: 'center', color: '#6b7280', padding: 40 }}>
            No open tasks at your work center right now — or you haven't been assigned to a
            work center yet. Ask your supervisor if this looks wrong.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {tasks.map(t => {
              const isOpen = t.open_hold != null
              const isExpanded = expandedId === t.id
              return (
                <div key={t.id} style={card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 12, color: '#6b7280', fontFamily: 'monospace' }}>
                        {t.production_order_number}{t.unit_serial ? ` — ${t.unit_serial}` : ''}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: PRIMARY, marginTop: 2 }}>{t.name}</div>
                      <div style={{ fontSize: 12.5, color: '#6b7280', marginTop: 2 }}>{t.item_name}</div>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>

                  <div style={{ display: 'flex', gap: 18, marginTop: 12, fontSize: 12.5, color: '#374151' }}>
                    <span><strong>{remainingQty(t)}</strong> of {t.planned_qty} remaining</span>
                    <span><strong>{t.actual_hours}h</strong> logged of {t.planned_hours}h planned</span>
                  </div>

                  {isOpen ? (
                    <div style={{ marginTop: 12, background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: 9, fontSize: 12.5 }}>
                      On hold — {t.open_hold.reason?.replaceAll('_', ' ')}
                      {t.open_hold.notes ? `: ${t.open_hold.notes}` : ''}. Logging is blocked until this clears.
                    </div>
                  ) : isExpanded ? (
                    <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${BORDER}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div>
                          <label style={label}>Date</label>
                          <input type="date" style={inputStyle} value={form.date} max={todayStr()}
                                 onChange={e => setForm({ ...form, date: e.target.value })} />
                        </div>
                        <div>
                          <label style={label}>Hours logged</label>
                          <input type="number" min="0" step="0.25" style={inputStyle} value={form.hours_logged}
                                 onChange={e => setForm({ ...form, hours_logged: e.target.value })} />
                        </div>
                        <div>
                          <label style={label}>Qty completed today</label>
                          <input type="number" min="0" step="1" style={inputStyle} value={form.qty_completed_today}
                                 onChange={e => setForm({ ...form, qty_completed_today: e.target.value })} />
                        </div>
                        <div>
                          <label style={label}>Qty rejected today</label>
                          <input type="number" min="0" step="1" style={inputStyle} value={form.qty_rejected_today}
                                 onChange={e => setForm({ ...form, qty_rejected_today: e.target.value })} />
                        </div>
                      </div>
                      <div>
                        <label style={label}>Notes</label>
                        <input type="text" style={inputStyle} value={form.notes}
                               onChange={e => setForm({ ...form, notes: e.target.value })} />
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <button style={btnPrimary} disabled={submitting || !form.hours_logged}
                                onClick={() => submitLog(t)}>
                          {submitting ? 'Saving...' : 'Save'}
                        </button>
                        <button style={{ ...btnPrimary, background: '#fff', color: '#374151', border: `1.5px solid ${BORDER}` }}
                                onClick={() => setExpandedId(null)}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button style={{ ...btnPrimary, marginTop: 12 }} onClick={() => openLogForm(t)}>
                      Log Progress
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
