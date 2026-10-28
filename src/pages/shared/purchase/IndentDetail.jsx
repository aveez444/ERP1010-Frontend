// pages/shared/purchase/IndentDetail.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  plus: 'M12 5v14M5 12h14',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  fileText: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8',
  building: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  calendar: 'M8 2v4M16 2v4M3 10h18M21 4h-3M3 4h3M5 4h2M17 4h2M19 4h2M3 8h18M3 20h18M8 14h8M8 18h4',
  link: 'M17 17h-3v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2h3V9',
}

const STATUS_COLORS = {
  DRAFT: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  SUBMITTED: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  APPROVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  FULFILLED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  CANCELLED: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
}

const STATUS_LABELS = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  FULFILLED: 'Fulfilled',
  CANCELLED: 'Cancelled',
}

const INDENT_TYPE_LABELS = {
  PRODUCTION: 'Production',
  MAINTENANCE: 'Maintenance',
  GENERAL: 'General',
  PROJECT: 'Project',
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '4px 12px', borderRadius: 20,
      fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {STATUS_LABELS[status] || status}
    </span>
  )
}

const card = {
  background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14,
  padding: '20px 22px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
}

const btnPrimary = {
  background: PRIMARY, color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnOutline = {
  border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '9px 18px',
  borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnDanger = {
  background: '#dc2626', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', padding: '6px 0' }}>
      <span style={{ minWidth: 140, color: '#6b7280', fontSize: 13, fontWeight: 500 }}>{label} :</span>
      <span style={{ color: '#111827', fontSize: 13.5, fontWeight: 500 }}>{value || '—'}</span>
    </div>
  )
}

export default function IndentDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [indent, setIndent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [items, setItems] = useState([])

  const fetchIndent = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`/purchase/indents/${id}/`)
      const data = res.data
      setIndent(data)
      setItems(data.items || [])
    } catch (err) {
      console.error('Error fetching indent:', err)
      setError('Could not load indent.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchIndent()
  }, [fetchIndent])

  const handleAction = async (action, extra = {}) => {
    setActionLoading(true)
    try {
      await api.post(`/purchase/indents/${id}/${action}/`, extra)
      await fetchIndent()
    } catch (err) {
      console.error(`Error ${action}:`, err)
      alert(err.response?.data?.detail || `Failed to ${action}.`)
    } finally {
      setActionLoading(false)
    }
  }

  const handleCancel = () => {
    const reason = window.prompt('Reason for cancellation:')
    if (reason && reason.trim()) {
      handleAction('cancel', { reason: reason.trim() })
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, fontFamily: FONT }}>
        <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  if (error || !indent) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
        {error || 'Indent not found.'}
      </div>
    )
  }

  const canEdit = indent.status === 'DRAFT'
  const canSubmit = indent.status === 'DRAFT'
  const canApprove = isManager && indent.status === 'SUBMITTED'
  const canCancel = indent.status !== 'FULFILLED' && indent.status !== 'CANCELLED'

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-outline:hover { background:#f1f5f9 !important; }
        .btn-danger:hover { background:#b91c1c !important; }

        thead th {
          background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.04em; padding: 10px 14px;
          text-align: left; white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }

        tbody td { padding: 10px 14px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom: none; }
      `}</style>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => navigate(`/${role}/purchase/indents`)}
              className="btn-outline"
              style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            >
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>
                  {indent.indent_number}
                </h1>
                <StatusBadge status={indent.status} />
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                {INDENT_TYPE_LABELS[indent.indent_type] || indent.indent_type}
                {indent.project && <> · Project: {indent.project_name || indent.project}</>}
                {indent.department && <> · {indent.department}</>}
              </p>
            </div>
          </div>

          {/* ── ACTIONS ── */}
          <div style={{ display: 'flex', gap: 8 }}>
            {canSubmit && (
              <button className="btn-primary" style={btnPrimary} disabled={actionLoading} onClick={() => handleAction('submit')}>
                <Icon d={ic.check} size={14} color="#fff" /> Submit for Approval
              </button>
            )}
            {canApprove && (
              <button className="btn-primary" style={btnPrimary} disabled={actionLoading} onClick={() => handleAction('approve')}>
                <Icon d={ic.check} size={14} color="#fff" /> Approve
              </button>
            )}
            {canCancel && (
              <button className="btn-danger" style={btnDanger} disabled={actionLoading} onClick={handleCancel}>
                <Icon d={ic.x} size={14} color="#fff" /> Cancel
              </button>
            )}
          </div>
        </div>

        {/* ── INFO CARDS ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 18 }}>
          {[
            ['Created', fmtDate(indent.created_at)],
            ['Raised By', indent.raised_by_name || '—'],
            ['Required By', indent.required_by_date ? fmtDate(indent.required_by_date) : '—'],
            ['Items', items.length],
          ].map(([label, value]) => (
            <div key={label} style={card}>
              <p style={{ margin: 0, fontSize: 11.5, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>
                {label}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 700, color: PRIMARY }}>{value}</p>
            </div>
          ))}
        </div>

        {/* ── ITEMS TABLE ── */}
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>Items</h3>
            {canEdit && (
              <button className="btn-outline" style={btnOutline}>
                <Icon d={ic.plus} size={14} color="#374151" /> Add Item
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>No items in this indent.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th>Item Code</th>
                    <th>Name</th>
                    <th style={{ textAlign: 'right' }}>Required Qty</th>
                    <th>UOM</th>
                    <th style={{ textAlign: 'right' }}>Fulfilled</th>
                    <th>Status</th>
                    <th>Specifications</th>
                    {canEdit && <th style={{ width: 80 }}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                        {item.item_code || '—'}
                      </td>
                      <td>{item.item_name || '—'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(item.required_qty)}</td>
                      <td>{item.uom}</td>
                      <td style={{ textAlign: 'right' }}>{fmt(item.fulfilled_qty || 0)}</td>
                      <td>
                        <span style={{
                          fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 12,
                          background: item.status === 'FULFILLED' ? '#e6fff5' : '#fffbe6',
                          color: item.status === 'FULFILLED' ? '#0a9e6e' : '#c8860a',
                        }}>
                          {item.status || 'PENDING'}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: '#6b7280', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.specifications || '—'}
                      </td>
                      {canEdit && (
                        <td>
                          <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                            <Icon d={ic.refresh} size={14} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── REMARKS ── */}
        {indent.remarks && (
          <div style={{ ...card, marginTop: 16 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: PRIMARY }}>Remarks</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: '#374151', lineHeight: 1.6 }}>{indent.remarks}</p>
          </div>
        )}

        {/* ── MRP LINK ── */}
        {indent.mrp_run && (
          <div style={{ ...card, marginTop: 16, background: '#f0f7ff', borderColor: ACCENT }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Icon d={ic.link} size={18} color={ACCENT} />
              <span style={{ fontSize: 13.5, color: '#374151' }}>
                Generated from MRP Run:
                <button
                  onClick={() => navigate(`/manager/mrp/runs/${indent.mrp_run}`)}
                  style={{ background: 'none', border: 'none', color: ACCENT, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                >
                  {indent.mrp_run_number || indent.mrp_run}
                </button>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}