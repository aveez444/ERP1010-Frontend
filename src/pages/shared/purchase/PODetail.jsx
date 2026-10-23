// pages/shared/purchase/PODetail.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import { PayAdvanceButton } from '../finance/FinanceLink'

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
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  fileText: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8',
  building: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  calendar: 'M8 2v4M16 2v4M3 10h18M21 4h-3M3 4h3M5 4h2M17 4h2M19 4h2M3 8h18M3 20h18M8 14h8M8 18h4',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  printer: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
}

const STATUS_COLORS = {
  DRAFT: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  PENDING_APPROVAL: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  APPROVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  SENT: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
  PARTIALLY_RECEIVED: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  RECEIVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  CANCELLED: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
}

const STATUS_LABELS = {
  DRAFT: 'Draft',
  PENDING_APPROVAL: 'Pending Approval',
  APPROVED: 'Approved',
  SENT: 'Sent to Vendor',
  PARTIALLY_RECEIVED: 'Partially Received',
  RECEIVED: 'Fully Received',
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

export default function PODetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [po, setPo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [items, setItems] = useState([])

  const fetchPO = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`/purchase/purchase-orders/${id}/`)
      const data = res.data
      setPo(data)
      setItems(data.items || [])
    } catch (err) {
      console.error('Error fetching PO:', err)
      setError('Could not load purchase order.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchPO()
  }, [fetchPO])

  const handleAction = async (action, data = {}) => {
    setActionLoading(true)
    try {
      await api.post(`/purchase/purchase-orders/${id}/${action}/`, data)
      await fetchPO()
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

  const handlePDF = async () => {
    try {
      const res = await api.get(`/purchase/purchase-orders/${id}/pdf/`, {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `${po.po_number}.pdf`
      link.click()
    } catch (err) {
      console.error('Error generating PDF:', err)
      alert('Could not generate PDF.')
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

  if (error || !po) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
        {error || 'Purchase Order not found.'}
      </div>
    )
  }

  const canSubmit = po.status === 'DRAFT'
  const canApprove = isManager && po.status === 'PENDING_APPROVAL'
  const canSend = isManager && po.status === 'APPROVED'
  const canCancel = po.status !== 'RECEIVED' && po.status !== 'CANCELLED'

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
              onClick={() => navigate(`/${role}/purchase/purchase-orders`)}
              className="btn-outline"
              style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            >
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>
                  {po.po_number}
                </h1>
                <StatusBadge status={po.status} />
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                {po.vendor_name || po.vendor}
                {po.project && <> · Project: {po.project_name || po.project}</>}
              </p>
            </div>
          </div>

          {/* ── ACTIONS ── */}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-outline" style={btnOutline} onClick={handlePDF}>
              <Icon d={ic.printer} size={14} color="#374151" /> PDF
            </button>
            {canSubmit && (
              <button className="btn-primary" style={btnPrimary} disabled={actionLoading} onClick={() => handleAction('submit-for-approval')}>
                <Icon d={ic.send} size={14} color="#fff" /> Submit for Approval
              </button>
            )}
            {canApprove && (
              <button className="btn-success" style={btnSuccess} disabled={actionLoading} onClick={() => handleAction('approve')}>
                <Icon d={ic.check} size={14} color="#fff" /> Approve
              </button>
            )}
            {/* Finance: pay an advance to the vendor (books a Payment voucher) */}
            {['APPROVED', 'SENT', 'PARTIALLY_RECEIVED', 'RECEIVED'].includes(po.status) && (
              <PayAdvanceButton po={po} onDone={fetchPO} buttonStyle={btnOutline} />
            )}
            {canSend && (
              <button className="btn-primary" style={btnPrimary} disabled={actionLoading} onClick={() => handleAction('send-to-vendor')}>
                <Icon d={ic.send} size={14} color="#fff" /> Send to Vendor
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
            ['PO Date', fmtDate(po.po_date || po.created_at)],
            ['Delivery Date', po.delivery_date ? fmtDate(po.delivery_date) : '—'],
            ['Currency', po.currency || 'INR'],
            ['Total Value', `${po.currency || '₹'} ${fmt(po.total_value)}`],
          ].map(([label, value]) => (
            <div key={label} style={card}>
              <p style={{ margin: 0, fontSize: 11.5, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>
                {label}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 700, color: PRIMARY }}>{value}</p>
            </div>
          ))}
        </div>

        {/* ── DETAILS GRID ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div style={card}>
            <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>PO Details</h3>
            <InfoRow label="PO Number" value={po.po_number} />
            <InfoRow label="Status" value={STATUS_LABELS[po.status] || po.status} />
            <InfoRow label="Vendor" value={po.vendor_name || po.vendor} />
            <InfoRow label="Quotation" value={po.quotation || '—'} />
            <InfoRow label="RFQ" value={po.rfq || '—'} />
            <InfoRow label="Payment Terms" value={po.payment_terms || '—'} />
          </div>

          <div style={card}>
            <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Shipping & Approval</h3>
            <InfoRow label="Delivery Date" value={po.delivery_date ? fmtDate(po.delivery_date) : '—'} />
            <InfoRow label="Sub Total" value={`${po.currency || '₹'} ${fmt(po.sub_total)}`} />
            <InfoRow label="Tax Amount" value={`${po.currency || '₹'} ${fmt(po.tax_amount)}`} />
            <InfoRow label="Total Value" value={`${po.currency || '₹'} ${fmt(po.total_value)}`} />
            {po.approved_by && (
              <InfoRow label="Approved By" value={po.approved_by_name || po.approved_by} />
            )}
            {po.approved_at && (
              <InfoRow label="Approved At" value={fmtDate(po.approved_at)} />
            )}
          </div>
        </div>

        {/* ── ITEMS TABLE ── */}
        <div style={card}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Items</h3>

          {items.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>No items in this PO.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th>Item Code</th>
                    <th>Name</th>
                    <th style={{ textAlign: 'right' }}>Qty</th>
                    <th>UOM</th>
                    <th style={{ textAlign: 'right' }}>Unit Price</th>
                    <th style={{ textAlign: 'right' }}>Discount</th>
                    <th style={{ textAlign: 'right' }}>Tax</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                    <th style={{ textAlign: 'right' }}>Received</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                        {item.item_code || '—'}
                      </td>
                      <td>{item.item_name || item.item_description || '—'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(item.quantity)}</td>
                      <td>{item.uom}</td>
                      <td style={{ textAlign: 'right' }}>{fmt(item.unit_price)}</td>
                      <td style={{ textAlign: 'right' }}>{item.discount_pct || 0}%</td>
                      <td style={{ textAlign: 'right' }}>{fmt(item.tax_amount)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(item.total_price)}</td>
                      <td style={{ textAlign: 'right' }}>
                        {item.received_qty > 0 ? (
                          <span style={{ color: '#16a34a', fontWeight: 600 }}>
                            {fmt(item.received_qty)} / {fmt(item.quantity)}
                          </span>
                        ) : (
                          <span style={{ color: '#9ca3af' }}>0</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'right', fontWeight: 700, padding: '12px 14px' }}>
                      Totals:
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, padding: '12px 14px' }}>
                      {fmt(po.tax_amount)}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, padding: '12px 14px', color: PRIMARY }}>
                      {fmt(po.total_value)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* ── NOTES ── */}
        {po.notes && (
          <div style={{ ...card, marginTop: 16 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: PRIMARY }}>Notes</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: '#374151', lineHeight: 1.6 }}>{po.notes}</p>
          </div>
        )}

        {/* ── TERMS ── */}
        {po.terms_and_conditions && (
          <div style={{ ...card, marginTop: 16 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: PRIMARY }}>Terms & Conditions</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: '#374151', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {po.terms_and_conditions}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}