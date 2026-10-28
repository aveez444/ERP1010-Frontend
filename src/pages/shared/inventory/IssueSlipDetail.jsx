// pages/shared/inventory/IssueSlipDetail.jsx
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
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  building: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  calendar: 'M8 2v4M16 2v4M3 10h18M21 4h-3M3 4h3M5 4h2M17 4h2M19 4h2M3 8h18M3 20h18M8 14h8M8 18h4',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  truck: 'M5 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM19 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM5 16v-4h12v4M14 12V6H5v6M19 12V9h-3M4 6h10',
}

const STATUS_COLORS = {
  DRAFT: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  ISSUED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  CANCELLED: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
}

const STATUS_LABELS = {
  DRAFT: 'Draft',
  ISSUED: 'Issued',
  CANCELLED: 'Cancelled',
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

const btnSuccess = {
  background: '#16a34a', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnDanger = {
  background: '#dc2626', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', padding: '4px 0' }}>
      <span style={{ minWidth: 140, color: '#6b7280', fontSize: 13, fontWeight: 500 }}>{label} :</span>
      <span style={{ color: '#111827', fontSize: 13.5, fontWeight: 500 }}>{value || '—'}</span>
    </div>
  )
}

export default function IssueSlipDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [slip, setSlip] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [items, setItems] = useState([])

  const fetchSlip = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`/inventory/issue-slips/${id}/`)
      const data = res.data
      setSlip(data)
      setItems(data.items || [])
    } catch (err) {
      console.error('Error fetching issue slip:', err)
      setError('Could not load issue slip.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchSlip()
  }, [fetchSlip])

  const handleIssue = async () => {
    setActionLoading(true)
    try {
      await api.post(`/inventory/issue-slips/${id}/issue/`)
      await fetchSlip()
    } catch (err) {
      console.error('Error issuing stock:', err)
      const data = err.response?.data
      const msg = data?.detail || data?.stock_errors || 'Failed to issue stock.'
      alert(Array.isArray(msg) ? msg.join('\n') : msg)
    } finally {
      setActionLoading(false)
    }
  }

  const handleCancel = async () => {
    if (!window.confirm('Cancel this issue slip?')) return
    setActionLoading(true)
    try {
      await api.post(`/inventory/issue-slips/${id}/cancel/`)
      await fetchSlip()
    } catch (err) {
      console.error('Error cancelling slip:', err)
      alert(err.response?.data?.detail || 'Failed to cancel slip.')
    } finally {
      setActionLoading(false)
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

  if (error || !slip) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
        {error || 'Issue slip not found.'}
      </div>
    )
  }

  const canIssue = slip.status === 'DRAFT' && isManager
  const canCancel = slip.status !== 'CANCELLED' && (isManager || role === 'employee')

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-outline:hover { background:#f1f5f9 !important; }
        .btn-success:hover { background:#15803d !important; }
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
              onClick={() => navigate(`/${role}/inventory/issue-slips`)}
              className="btn-outline"
              style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            >
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>
                  {slip.slip_number}
                </h1>
                <StatusBadge status={slip.status} />
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                {slip.project_name || slip.project || 'No project'}
                {slip.job_order_ref && <> · Job Order: {slip.job_order_ref}</>}
              </p>
            </div>
          </div>

          {/* ── ACTIONS ── */}
          <div style={{ display: 'flex', gap: 8 }}>
            {canIssue && (
              <button className="btn-success" style={btnSuccess} disabled={actionLoading} onClick={handleIssue}>
                <Icon d={ic.check} size={14} color="#fff" /> Issue Stock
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
            ['Created', fmtDate(slip.created_at || slip.issued_at)],
            ['Issued By', slip.issued_by_name || slip.issued_by || '—'],
            ['Items', items.length],
            ['Total Cost', `₹${fmt(slip.total_cost || 0)}`],
          ].map(([label, value]) => (
            <div key={label} style={card}>
              <p style={{ margin: 0, fontSize: 11.5, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>
                {label}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 700, color: PRIMARY }}>{value}</p>
            </div>
          ))}
        </div>

        {/* ── DETAILS ── */}
        <div style={card}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Slip Details</h3>
          <InfoRow label="Slip Number" value={slip.slip_number} />
          <InfoRow label="Status" value={STATUS_LABELS[slip.status] || slip.status} />
          <InfoRow label="Project" value={slip.project_name || slip.project || '—'} />
          <InfoRow label="Job Order Ref" value={slip.job_order_ref || '—'} />
          <InfoRow label="Indent" value={slip.indent || '—'} />
          <InfoRow label="Remarks" value={slip.remarks || '—'} />
        </div>

        {/* ── ITEMS TABLE ── */}
        <div style={card}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Items</h3>

          {items.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>No items in this slip.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th>Item Code</th>
                    <th>Name</th>
                    <th style={{ textAlign: 'right' }}>Requested</th>
                    <th style={{ textAlign: 'right' }}>Issued</th>
                    <th>UOM</th>
                    <th>Batch</th>
                    <th>Bin Location</th>
                    <th style={{ textAlign: 'right' }}>Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                        {item.item_code || '—'}
                      </td>
                      <td>{item.item_name || '—'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(item.requested_qty)}</td>
                      <td style={{ textAlign: 'right', color: item.issued_qty > 0 ? '#16a34a' : '#6b7280' }}>
                        {fmt(item.issued_qty || 0)}
                      </td>
                      <td>{item.uom}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#6b7280' }}>
                        {item.batch || '—'}
                      </td>
                      <td style={{ fontSize: 12.5 }}>{item.bin_code || item.storage_location || '—'}</td>
                      <td style={{ textAlign: 'right' }}>
                        {item.unit_cost ? `₹${fmt(item.unit_cost)}` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── ISSUED NOTE ── */}
        {slip.status === 'ISSUED' && (
          <div style={{
            ...card, marginTop: 16, background: '#e6fff5',
            borderColor: '#bbf7d0', textAlign: 'center',
          }}>
            <Icon d={ic.check} size={20} color="#0a9e6e" />
            <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#0a7e5e' }}>
              ✓ Stock has been issued. {items.length} item{items.length !== 1 ? 's' : ''} deducted from inventory.
            </p>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b7280' }}>
              Total cost: ₹{fmt(slip.total_cost || 0)}
            </p>
          </div>
        )}

        {slip.status === 'CANCELLED' && (
          <div style={{
            ...card, marginTop: 16, background: '#fef2f2',
            borderColor: '#fecaca', textAlign: 'center',
          }}>
            <Icon d={ic.x} size={20} color="#dc2626" />
            <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#dc2626' }}>
              This issue slip has been cancelled.
            </p>
          </div>
        )}

        {slip.status === 'DRAFT' && isManager && (
          <div style={{
            ...card, marginTop: 16, background: '#fffbe6',
            borderColor: '#fde68a', textAlign: 'center',
          }}>
            <Icon d={ic.alertCircle} size={20} color="#c8860a" />
            <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#92740a' }}>
              This slip is in DRAFT status. Review items and click "Issue Stock" to complete.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}