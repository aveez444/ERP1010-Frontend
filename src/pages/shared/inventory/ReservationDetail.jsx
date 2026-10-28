// pages/shared/inventory/ReservationDetail.jsx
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
  lock: 'M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 10 0v4',
  unlock: 'M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 9.9-1',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  calendar: 'M8 2v4M16 2v4M3 10h18M21 4h-3M3 4h3M5 4h2M17 4h2M19 4h2M3 8h18M3 20h18M8 14h8M8 18h4',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  building: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
}

const STATUS_COLORS = {
  PENDING: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  APPROVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  REJECTED: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
  PARTIALLY_ISSUED: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  FULLY_ISSUED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  CANCELLED: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
}

const STATUS_LABELS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  PARTIALLY_ISSUED: 'Partially Issued',
  FULLY_ISSUED: 'Fully Issued',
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

const btnWarning = {
  background: '#f59e0b', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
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

export default function ReservationDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [reservation, setReservation] = useState(null)
  const [conflictInfo, setConflictInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [conflictLoading, setConflictLoading] = useState(false)
  const [error, setError] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [approvedQty, setApprovedQty] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [showRejectInput, setShowRejectInput] = useState(false)

  const fetchReservation = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`/inventory/reservations/${id}/`)
      setReservation(res.data)
      setApprovedQty(res.data.requested_qty?.toString() || '')
    } catch (err) {
      console.error('Error fetching reservation:', err)
      setError('Could not load reservation.')
    } finally {
      setLoading(false)
    }
  }, [id])

  const fetchConflictInfo = useCallback(async () => {
    if (!isManager) return
    setConflictLoading(true)
    try {
      const res = await api.get(`/inventory/reservations/${id}/conflict-info/`)
      setConflictInfo(res.data)
    } catch (err) {
      console.error('Error fetching conflict info:', err)
    } finally {
      setConflictLoading(false)
    }
  }, [id, isManager])

  useEffect(() => {
    fetchReservation()
  }, [fetchReservation])

  useEffect(() => {
    if (reservation && isManager) {
      fetchConflictInfo()
    }
  }, [reservation, isManager, fetchConflictInfo])

  const handleApprove = async () => {
    const qty = parseFloat(approvedQty)
    if (isNaN(qty) || qty <= 0) {
      alert('Please enter a valid approved quantity.')
      return
    }
    if (qty > parseFloat(reservation.requested_qty)) {
      alert('Approved quantity cannot exceed requested quantity.')
      return
    }

    setActionLoading(true)
    try {
      await api.post(`/inventory/reservations/${id}/approve/`, { approved_qty: qty })
      await fetchReservation()
      if (isManager) await fetchConflictInfo()
    } catch (err) {
      console.error('Error approving reservation:', err)
      alert(err.response?.data?.detail || 'Failed to approve reservation.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason for rejection.')
      return
    }

    setActionLoading(true)
    try {
      await api.post(`/inventory/reservations/${id}/reject/`, { reason: rejectReason })
      await fetchReservation()
      if (isManager) await fetchConflictInfo()
      setShowRejectInput(false)
      setRejectReason('')
    } catch (err) {
      console.error('Error rejecting reservation:', err)
      alert(err.response?.data?.detail || 'Failed to reject reservation.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCancel = async () => {
    if (!window.confirm('Cancel this reservation?')) return
    setActionLoading(true)
    try {
      await api.post(`/inventory/reservations/${id}/cancel/`)
      await fetchReservation()
      if (isManager) await fetchConflictInfo()
    } catch (err) {
      console.error('Error cancelling reservation:', err)
      alert(err.response?.data?.detail || 'Failed to cancel reservation.')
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

  if (error || !reservation) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
        {error || 'Reservation not found.'}
      </div>
    )
  }

  const canApprove = isManager && reservation.status === 'PENDING'
  const canReject = isManager && reservation.status === 'PENDING'
  const canCancel = reservation.status !== 'CANCELLED' && (isManager || role === 'employee')

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-outline:hover { background:#f1f5f9 !important; }
        .btn-success:hover { background:#15803d !important; }
        .btn-danger:hover { background:#b91c1c !important; }
        .btn-warning:hover { background:#d97706 !important; }

        thead th {
          background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.04em; padding: 10px 14px;
          text-align: left; white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }

        tbody td { padding: 10px 14px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom: none; }
        .conflict-warning { background: #fef2f2; }
        .conflict-ok { background: #f0fdf4; }
        .stock-value { font-weight: 700; }
      `}</style>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => navigate(`/${role}/inventory/reservations`)}
              className="btn-outline"
              style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            >
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>
                  Reservation {reservation.project_number}
                </h1>
                <StatusBadge status={reservation.status} />
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                {reservation.item_code} — {reservation.item_name}
                {reservation.mrp_run_number && <> · MRP: {reservation.mrp_run_number}</>}
              </p>
            </div>
          </div>

          {/* ── ACTIONS ── */}
          <div style={{ display: 'flex', gap: 8 }}>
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
            ['Item', `${reservation.item_code} — ${reservation.item_name}`],
            ['Requested Qty', `${fmt(reservation.requested_qty)} ${reservation.uom}`],
            ['Status', STATUS_LABELS[reservation.status] || reservation.status],
            ['Required By', reservation.required_by_date ? fmtDate(reservation.required_by_date) : '—'],
          ].map(([label, value]) => (
            <div key={label} style={card}>
              <p style={{ margin: 0, fontSize: 11.5, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>
                {label}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 700, color: PRIMARY }}>{value}</p>
            </div>
          ))}
        </div>

        {/* ── DETAILS ── */}
        <div style={card}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Reservation Details</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <InfoRow label="Project" value={`${reservation.project_number} — ${reservation.project_name}`} />
              <InfoRow label="Item" value={`${reservation.item_code} — ${reservation.item_name}`} />
              <InfoRow label="Warehouse" value={reservation.warehouse_code} />
              <InfoRow label="UOM" value={reservation.uom} />
            </div>
            <div>
              <InfoRow label="Requested Qty" value={`${fmt(reservation.requested_qty)} ${reservation.uom}`} />
              <InfoRow label="Approved Qty" value={reservation.approved_qty ? `${fmt(reservation.approved_qty)} ${reservation.uom}` : '—'} />
              <InfoRow label="Issued Qty" value={`${fmt(reservation.issued_qty || 0)} ${reservation.uom}`} />
              <InfoRow label="Remaining Qty" value={`${fmt(reservation.remaining_qty || 0)} ${reservation.uom}`} />
            </div>
          </div>
          {reservation.notes && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${BORDER}` }}>
              <InfoRow label="Notes" value={reservation.notes} />
            </div>
          )}
          {reservation.rejection_reason && (
            <div style={{ marginTop: 12, padding: '10px 14px', background: '#fef2f2', borderRadius: 8 }}>
              <InfoRow label="Rejection Reason" value={reservation.rejection_reason} />
            </div>
          )}
        </div>

        {/* ── CONFLICT INFO (Manager Only) ── */}
        {isManager && conflictInfo && (
          <div style={card}>
            <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>
              Stock Conflict Info
            </h3>

            {conflictLoading ? (
              <div style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Loading stock info...</div>
            ) : (
              <>
                {/* Stock Summary */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
                  {[
                    ['On Hand', conflictInfo.on_hand, '#16a34a'],
                    ['Physically Issued', conflictInfo.physically_issued || 0, '#f59e0b'],
                    ['Approved Locked (Others)', conflictInfo.approved_locked_by_others || 0, '#3b82f6'],
                    ['Truly Available', conflictInfo.truly_available || 0, conflictInfo.truly_available > 0 ? '#16a34a' : '#dc2626'],
                  ].map(([label, value, color]) => (
                    <div key={label} style={{ padding: '10px 14px', background: '#f9fafb', borderRadius: 8 }}>
                      <p style={{ margin: 0, fontSize: 11, color: '#6b7280', fontWeight: 500 }}>{label}</p>
                      <p style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 700, color }}>{fmt(value)}</p>
                    </div>
                  ))}
                </div>

                {/* This Request */}
                <div style={{
                  padding: '10px 14px',
                  background: conflictInfo.truly_available >= parseFloat(reservation.requested_qty) ? '#f0fdf4' : '#fef2f2',
                  borderRadius: 8,
                  marginBottom: 16,
                  border: `1px solid ${conflictInfo.truly_available >= parseFloat(reservation.requested_qty) ? '#bbf7d0' : '#fecaca'}`,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, color: '#374151' }}>This Request:</span>
                    <span style={{ fontWeight: 700, color: conflictInfo.truly_available >= parseFloat(reservation.requested_qty) ? '#16a34a' : '#dc2626' }}>
                      {fmt(reservation.requested_qty)} {reservation.uom}
                      {conflictInfo.truly_available >= parseFloat(reservation.requested_qty) ? ' ✓ Available' : ' ⚠ Insufficient Stock'}
                    </span>
                  </div>
                </div>

                {/* Competing Reservations */}
                {conflictInfo.competing_reservations && conflictInfo.competing_reservations.length > 0 && (
                  <div>
                    <h4 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: PRIMARY }}>
                      Competing Reservations ({conflictInfo.competing_reservations.length})
                    </h4>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead>
                          <tr>
                            <th>Project</th>
                            <th style={{ textAlign: 'right' }}>Requested</th>
                            <th style={{ textAlign: 'right' }}>Approved</th>
                            <th style={{ textAlign: 'right' }}>Issued</th>
                            <th>Status</th>
                            <th>Required By</th>
                          </tr>
                        </thead>
                        <tbody>
                          {conflictInfo.competing_reservations.map((comp, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ fontWeight: 600, color: PRIMARY, padding: '6px 10px' }}>
                                {comp.project_number}
                              </td>
                              <td style={{ textAlign: 'right', padding: '6px 10px' }}>{fmt(comp.requested_qty)}</td>
                              <td style={{ textAlign: 'right', padding: '6px 10px' }}>{comp.approved_qty ? fmt(comp.approved_qty) : '—'}</td>
                              <td style={{ textAlign: 'right', padding: '6px 10px' }}>{fmt(comp.issued_qty || 0)}</td>
                              <td style={{ padding: '6px 10px' }}><StatusBadge status={comp.status} /></td>
                              <td style={{ padding: '6px 10px', fontSize: 12, color: '#6b7280' }}>
                                {comp.required_by_date ? fmtDate(comp.required_by_date) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── APPROVE/REJECT ACTIONS (Manager Only) ── */}
        {isManager && reservation.status === 'PENDING' && (
          <div style={card}>
            <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>
              Review & Action
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {/* Approve Section */}
              <div style={{ padding: '14px 16px', background: '#f9fafb', borderRadius: 10 }}>
                <p style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: '#16a34a' }}>Approve</p>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    max={parseFloat(reservation.requested_qty)}
                    value={approvedQty}
                    onChange={e => setApprovedQty(e.target.value)}
                    style={{
                      width: 120, padding: '8px 10px',
                      border: `1.5px solid ${BORDER}`,
                      borderRadius: 6, fontSize: 13,
                      fontFamily: FONT,
                    }}
                  />
                  <span style={{ fontSize: 13, color: '#6b7280' }}>of {fmt(reservation.requested_qty)} {reservation.uom}</span>
                </div>
                <button
                  className="btn-success"
                  style={{ ...btnSuccess, marginTop: 10, padding: '8px 16px', fontSize: 13 }}
                  disabled={actionLoading}
                  onClick={handleApprove}
                >
                  <Icon d={ic.check} size={14} color="#fff" /> Approve
                </button>
              </div>

              {/* Reject Section */}
              <div style={{ padding: '14px 16px', background: '#f9fafb', borderRadius: 10 }}>
                <p style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: '#dc2626' }}>Reject</p>
                {!showRejectInput ? (
                  <button
                    className="btn-danger"
                    style={{ ...btnDanger, padding: '8px 16px', fontSize: 13 }}
                    onClick={() => setShowRejectInput(true)}
                  >
                    <Icon d={ic.x} size={14} color="#fff" /> Reject
                  </button>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <textarea
                      value={rejectReason}
                      onChange={e => setRejectReason(e.target.value)}
                      placeholder="Reason for rejection..."
                      style={{
                        width: '100%', padding: '8px 10px',
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6, fontSize: 13,
                        fontFamily: FONT, resize: 'vertical',
                        height: 60,
                      }}
                    />
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn-danger"
                        style={{ ...btnDanger, padding: '6px 14px', fontSize: 12 }}
                        disabled={actionLoading}
                        onClick={handleReject}
                      >
                        Confirm Reject
                      </button>
                      <button
                        className="btn-outline"
                        style={{ ...btnOutline, padding: '6px 14px', fontSize: 12 }}
                        onClick={() => { setShowRejectInput(false); setRejectReason('') }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── STATUS NOTES ── */}
        {reservation.status === 'APPROVED' && (
          <div style={{
            ...card, marginTop: 16, background: '#e6fff5',
            borderColor: '#bbf7d0', textAlign: 'center',
          }}>
            <Icon d={ic.check} size={20} color="#0a9e6e" />
            <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#0a7e5e' }}>
              ✓ Stock reserved for this project. Issue slips can now consume this reservation.
            </p>
          </div>
        )}

        {reservation.status === 'FULLY_ISSUED' && (
          <div style={{
            ...card, marginTop: 16, background: '#eff6ff',
            borderColor: '#bfdbfe', textAlign: 'center',
          }}>
            <Icon d={ic.package} size={20} color="#2563eb" />
            <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#1d4ed8' }}>
              All reserved stock has been issued. Reservation is complete.
            </p>
          </div>
        )}

        {reservation.status === 'REJECTED' && (
          <div style={{
            ...card, marginTop: 16, background: '#fef2f2',
            borderColor: '#fecaca', textAlign: 'center',
          }}>
            <Icon d={ic.x} size={20} color="#dc2626" />
            <p style={{ margin: '8px 0 0', fontSize: 13.5, color: '#dc2626' }}>
              This reservation has been rejected.
              {reservation.rejection_reason && <span> Reason: {reservation.rejection_reason}</span>}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}