// pages/shared/purchase/RFQDetail.jsx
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
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  fileText: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  trophy: 'M6 9H3.5a2.5 2.5 0 0 1 0-5H6M6 9v5M6 9h12M18 9h2.5a2.5 2.5 0 0 0 0-5H18M18 9v5M6 14h12v4a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-4z',
  chevDown: 'M6 9l6 6 6-6',
}

const STATUS_COLORS = {
  DRAFT: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  SENT: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  QUOTED: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  CLOSED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6' },
}

const STATUS_LABELS = {
  DRAFT: 'Draft',
  SENT: 'Sent',
  QUOTED: 'Quotations Received',
  CLOSED: 'Closed',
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

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', padding: '4px 0' }}>
      <span style={{ minWidth: 140, color: '#6b7280', fontSize: 13, fontWeight: 500 }}>{label} :</span>
      <span style={{ color: '#111827', fontSize: 13.5, fontWeight: 500 }}>{value || '—'}</span>
    </div>
  )
}

export default function RFQDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [rfq, setRfq] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('details') // details | comparative

  const [comparativeData, setComparativeData] = useState(null)
  const [comparativeLoading, setComparativeLoading] = useState(false)

  const fetchRFQ = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`/purchase/rfqs/${id}/`)
      setRfq(res.data)
    } catch (err) {
      console.error('Error fetching RFQ:', err)
      setError('Could not load RFQ.')
    } finally {
      setLoading(false)
    }
  }, [id])

  const fetchComparative = useCallback(async () => {
    if (!rfq || rfq.status === 'DRAFT') return
    setComparativeLoading(true)
    try {
      const res = await api.get(`/purchase/rfqs/${id}/comparative-statement/`)
      setComparativeData(res.data)
    } catch (err) {
      console.error('Error fetching comparative statement:', err)
    } finally {
      setComparativeLoading(false)
    }
  }, [id, rfq])

  useEffect(() => {
    fetchRFQ()
  }, [fetchRFQ])

  useEffect(() => {
    if (rfq && rfq.status !== 'DRAFT') {
      fetchComparative()
    }
  }, [rfq, fetchComparative])

  const handleSend = async () => {
    setActionLoading(true)
    try {
      await api.post(`/purchase/rfqs/${id}/send/`)
      await fetchRFQ()
    } catch (err) {
      console.error('Error sending RFQ:', err)
      alert(err.response?.data?.detail || 'Failed to send RFQ. Minimum 3 vendors required.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleSelectVendor = async (quotationId) => {
    const justification = window.prompt('Enter justification for selecting this vendor (required if not L1):')
    if (justification === null) return // cancelled

    setActionLoading(true)
    try {
      await api.post(`/purchase/vendor-quotations/${quotationId}/select/`, {
        selection_justification: justification || '',
      })
      await fetchRFQ()
      await fetchComparative()
    } catch (err) {
      console.error('Error selecting vendor:', err)
      alert(err.response?.data?.detail || 'Failed to select vendor.')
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

  if (error || !rfq) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
        {error || 'RFQ not found.'}
      </div>
    )
  }

  const canSend = rfq.status === 'DRAFT' && rfq.rfq_vendors && rfq.rfq_vendors.length >= 3
  const canClose = rfq.status === 'QUOTED' && isManager
  const hasQuotes = rfq.quotation_count && rfq.quotation_count > 0

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-outline:hover { background:#f1f5f9 !important; }
        .btn-success:hover { background:#15803d !important; }

        .tab-btn { transition: all .15s; }
        .tab-btn:hover:not(.active) { background:#f1f5f9 !important; color:#374151 !important; }

        thead th {
          background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.04em; padding: 10px 14px;
          text-align: left; white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }

        tbody td { padding: 10px 14px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom: none; }

        .l1-row { background: #f0fdf4; }
        .l1-row td { font-weight: 600; }
        .l1-badge { background: #16a34a; color: #fff; padding: 2px 8px; border-radius: 12px; font-size: 10px; font-weight: 700; }
      `}</style>

      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => navigate(`/${role}/purchase/rfqs`)}
              className="btn-outline"
              style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            >
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>
                  {rfq.rfq_number}
                </h1>
                <StatusBadge status={rfq.status} />
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                {rfq.indent ? `Indent: ${rfq.indent_number || rfq.indent}` : 'No indent linked'}
                {rfq.required_delivery_date && <> · Required by: {fmtDate(rfq.required_delivery_date)}</>}
              </p>
            </div>
          </div>

          {/* ── ACTIONS ── */}
          <div style={{ display: 'flex', gap: 8 }}>
            {canSend && (
              <button className="btn-success" style={btnSuccess} disabled={actionLoading} onClick={handleSend}>
                <Icon d={ic.send} size={14} color="#fff" /> Send RFQ
              </button>
            )}
            {canClose && (
              <button className="btn-primary" style={btnPrimary} disabled={actionLoading} onClick={() => {}}>
                <Icon d={ic.check} size={14} color="#fff" /> Close RFQ
              </button>
            )}
          </div>
        </div>

        {/* ── INFO CARDS ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 18 }}>
          {[
            ['Created', fmtDate(rfq.created_at)],
            ['Vendors', rfq.vendor_count || 0],
            ['Quotations', rfq.quotation_count || 0],
            ['Items', rfq.items_count || 0],
          ].map(([label, value]) => (
            <div key={label} style={card}>
              <p style={{ margin: 0, fontSize: 11.5, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>
                {label}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 700, color: PRIMARY }}>{value}</p>
            </div>
          ))}
        </div>

        {/* ── TABS ── */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 18, background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: 6 }}>
          {[
            { key: 'details', label: 'Details', icon: ic.fileText },
            { key: 'comparative', label: 'Comparative Statement', icon: ic.trophy, disabled: rfq.status === 'DRAFT' },
          ].map(t => (
            <button
              key={t.key}
              className={`tab-btn${activeTab === t.key ? ' active' : ''}`}
              onClick={() => setActiveTab(t.key)}
              disabled={t.disabled}
              style={{
                display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', borderRadius: 8,
                border: 'none', background: activeTab === t.key ? PRIMARY : 'transparent',
                color: activeTab === t.key ? '#fff' : t.disabled ? '#9ca3af' : '#6b7280',
                fontSize: 13, fontWeight: 600, cursor: t.disabled ? 'not-allowed' : 'pointer',
                fontFamily: FONT, opacity: t.disabled ? 0.5 : 1,
              }}
            >
              <Icon d={t.icon} size={14} color={activeTab === t.key ? '#fff' : t.disabled ? '#9ca3af' : '#9ca3af'} />
              {t.label}
            </button>
          ))}
        </div>

        {/* ── TAB CONTENT ── */}
        {activeTab === 'details' && (
          <DetailsTab rfq={rfq} />
        )}

        {activeTab === 'comparative' && (
          <ComparativeTab
            rfq={rfq}
            comparativeData={comparativeData}
            loading={comparativeLoading}
            isManager={isManager}
            onSelectVendor={handleSelectVendor}
            actionLoading={actionLoading}
          />
        )}
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// DETAILS TAB
// ──────────────────────────────────────────────────────────────────────────────

function DetailsTab({ rfq }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      {/* Left Column - Basic Info */}
      <div style={card}>
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: PRIMARY }}>Basic Information</h3>
        <InfoRow label="RFQ Number" value={rfq.rfq_number} />
        <InfoRow label="Status" value={STATUS_LABELS[rfq.status] || rfq.status} />
        <InfoRow label="Indent" value={rfq.indent_number || rfq.indent || '—'} />
        <InfoRow label="Required Delivery" value={rfq.required_delivery_date ? fmtDate(rfq.required_delivery_date) : '—'} />
        <InfoRow label="Created By" value={rfq.created_by_name || '—'} />
        <InfoRow label="Created At" value={fmtDate(rfq.created_at)} />
        {rfq.notes && <InfoRow label="Notes" value={rfq.notes} />}
      </div>

      {/* Right Column - Vendors & Items Summary */}
      <div style={card}>
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: PRIMARY }}>Vendors</h3>
        {rfq.rfq_vendors && rfq.rfq_vendors.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {rfq.rfq_vendors.map((v, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: '#f9fafb', borderRadius: 8 }}>
                <span style={{ fontWeight: 600, color: PRIMARY }}>{v.vendor_name || v.vendor}</span>
                <span style={{
                  fontSize: 11, padding: '2px 8px', borderRadius: 12,
                  background: v.status === 'RESPONDED' ? '#e6fff5' : '#f1f5f9',
                  color: v.status === 'RESPONDED' ? '#0a9e6e' : '#475569',
                }}>
                  {v.status || 'Sent'}
                </span>
                {v.sent_at && (
                  <span style={{ fontSize: 11, color: '#6b7280', marginLeft: 'auto' }}>
                    Sent {fmtDate(v.sent_at)}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: '#9ca3af', fontSize: 13 }}>No vendors added.</p>
        )}

        <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
          <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 700, color: PRIMARY }}>Items ({rfq.items_count || 0})</h4>
          {rfq.items && rfq.items.length > 0 ? (
            rfq.items.slice(0, 5).map((item, i) => (
              <div key={i} style={{ fontSize: 13, color: '#374151', padding: '4px 0', borderBottom: i < rfq.items.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                {item.item_code || item.item} × {fmt(item.quantity)} {item.uom}
              </div>
            ))
          ) : (
            <p style={{ color: '#9ca3af', fontSize: 13 }}>No items.</p>
          )}
        </div>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// COMPARATIVE STATEMENT TAB
// ──────────────────────────────────────────────────────────────────────────────

function ComparativeTab({ rfq, comparativeData, loading, isManager, onSelectVendor, actionLoading }) {
  if (loading) {
    return (
      <div style={{ ...card, textAlign: 'center', padding: 60 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
          Loading comparative statement...
        </div>
      </div>
    )
  }

  if (!comparativeData || !comparativeData.vendors || comparativeData.vendors.length === 0) {
    return (
      <div style={{ ...card, textAlign: 'center', padding: 60 }}>
        <Icon d={ic.trophy} size={36} color="#cbd5e1" />
        <p style={{ marginTop: 12, color: '#9ca3af', fontSize: 14 }}>
          No quotations received yet.
        </p>
        <p style={{ fontSize: 12, color: '#cbd5e1' }}>
          Vendors will appear here once they respond to the RFQ.
        </p>
      </div>
    )
  }

  const vendors = comparativeData.vendors || []
  const items = comparativeData.items || []
  const recommended = comparativeData.recommended_vendor

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* ── Vendor Summary ── */}
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>Vendor Quotations</h3>
          {recommended && (
            <span style={{ background: '#f0fdf4', color: '#16a34a', padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
              <Icon d={ic.trophy} size={14} color="#16a34a" /> Recommended: {recommended.vendor_code}
            </span>
          )}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>Vendor</th>
                <th style={{ textAlign: 'right' }}>Total Value</th>
                <th style={{ textAlign: 'right' }}>Delivery (days)</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {vendors.map((v, idx) => {
                const isSelected = v.is_selected
                const isRecommended = recommended && recommended.vendor_code === v.vendor_code
                return (
                  <tr key={idx} className={isSelected ? 'l1-row' : ''}>
                    <td style={{ fontWeight: 600, color: PRIMARY }}>
                      {v.vendor_code}
                      {isRecommended && <span className="l1-badge" style={{ marginLeft: 8 }}>L1</span>}
                      {isSelected && <span style={{ marginLeft: 8, color: '#16a34a', fontWeight: 700 }}>✓ SELECTED</span>}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>₹{fmt(v.total_value)}</td>
                    <td style={{ textAlign: 'right' }}>{v.delivery_days || '—'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        padding: '2px 10px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                        background: v.is_selected ? '#e6fff5' : '#f1f5f9',
                        color: v.is_selected ? '#0a9e6e' : '#475569',
                      }}>
                        {v.is_selected ? 'Selected' : 'Received'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {isManager && !v.is_selected && rfq.status !== 'CLOSED' && (
                        <button
                          className="btn-success"
                          style={{ ...btnSuccess, padding: '5px 14px', fontSize: 12 }}
                          disabled={actionLoading}
                          onClick={() => onSelectVendor(v.quotation_id)}
                        >
                          Select
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Item-wise Comparison ── */}
      <div style={card}>
        <h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700, color: PRIMARY }}>Item-wise Comparison</h3>
        {items.length === 0 ? (
          <p style={{ color: '#9ca3af', fontSize: 13 }}>No item data available.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>Item</th>
                  {vendors.map(v => (
                    <th key={v.vendor_code} style={{ textAlign: 'center' }}>
                      {v.vendor_code}
                      {v.is_selected && <span style={{ display: 'block', fontSize: 9, color: '#16a34a' }}>✓ SELECTED</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600, color: PRIMARY }}>{item.item_code}</td>
                    {item.quotes.map((quote, qi) => (
                      <td key={qi} style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: quote.is_l1 ? 700 : 400 }}>
                          ₹{fmt(quote.unit_price)}
                        </div>
                        {quote.is_l1 && <span className="l1-badge">L1</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Recommendation Reason ── */}
      {recommended && recommended.reason && (
        <div style={{ ...card, background: '#f0fdf4', borderColor: '#bbf7d0' }}>
          <p style={{ margin: 0, fontSize: 13, color: '#374151' }}>
            <span style={{ fontWeight: 700, color: '#16a34a' }}>Recommendation: </span>
            {recommended.reason}
          </p>
        </div>
      )}
    </div>
  )
}