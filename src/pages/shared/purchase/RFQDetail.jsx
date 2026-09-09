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

  // Record Quotation Modal State
  const [showQuoteModal, setShowQuoteModal] = useState(false)
  const [quoteVendor, setQuoteVendor] = useState('')
  const [quoteForm, setQuoteForm] = useState({
    quote_number: '',
    quote_date: new Date().toISOString().slice(0, 10),
    valid_until: '',
    delivery_days: 14,
    payment_terms: '30 Days Net',
    currency: 'INR',
  })
  const [quoteItems, setQuoteItems] = useState([])
  const [quoteSubmitting, setQuoteSubmitting] = useState(false)
  const [quoteError, setQuoteError] = useState(null)

  const openRecordQuotation = (vendorId = '') => {
    const defaultVendor = vendorId || (rfq.rfq_vendors?.[0]?.vendor || '')
    setQuoteVendor(defaultVendor)
    setQuoteForm({
      quote_number: `Q-${Date.now().toString().slice(-6)}`,
      quote_date: new Date().toISOString().slice(0, 10),
      valid_until: '',
      delivery_days: 14,
      payment_terms: '30 Days Net',
      currency: 'INR',
    })
    setQuoteItems((rfq.items || []).map(item => ({
      rfq_item_id: item.id,
      item_code: item.item_code || item.item,
      item_name: item.item_name || '',
      quantity: item.quantity || 1,
      uom: item.uom || 'Nos',
      unit_price: '',
      discount_pct: 0,
      tax_pct: 18,
      delivery_days: 14,
      brand: '',
      make: '',
    })))
    setQuoteError(null)
    setShowQuoteModal(true)
  }

  const handleSaveQuotation = async () => {
    if (!quoteVendor) {
      setQuoteError('Please select a vendor.')
      return
    }
    if (!quoteForm.quote_number || !quoteForm.quote_date) {
      setQuoteError('Quotation number and quote date are required.')
      return
    }
    const hasInvalidPrice = quoteItems.some(it => !it.unit_price || parseFloat(it.unit_price) <= 0)
    if (hasInvalidPrice) {
      setQuoteError('Please enter a valid unit price (> 0) for all items.')
      return
    }

    setQuoteSubmitting(true)
    setQuoteError(null)
    try {
      const payload = {
        rfq: rfq.id,
        vendor: quoteVendor,
        quote_number: quoteForm.quote_number,
        quote_date: quoteForm.quote_date,
        valid_until: quoteForm.valid_until || null,
        delivery_days: parseInt(quoteForm.delivery_days) || 0,
        payment_terms: quoteForm.payment_terms || '',
        currency: quoteForm.currency || 'INR',
        items: quoteItems.map(it => ({
          rfq_item: it.rfq_item_id,
          unit_price: parseFloat(it.unit_price) || 0,
          qty: parseFloat(it.quantity) || 0,
          discount_pct: parseFloat(it.discount_pct) || 0,
          tax_pct: parseFloat(it.tax_pct) || 18,
          delivery_days: parseInt(it.delivery_days) || 0,
          brand: it.brand || '',
          make: it.make || '',
        })),
      }

      await api.post('/purchase/quotations/', payload)
      setShowQuoteModal(false)
      await fetchRFQ()
      await fetchComparative()
      setActiveTab('comparative')
      alert('Quotation recorded successfully!')
    } catch (err) {
      console.error('Error saving quotation:', err)
      const data = err.response?.data
      let msg = 'Failed to record quotation.'
      if (typeof data === 'string') msg = data
      else if (data?.detail) msg = data.detail
      else if (data?.non_field_errors) msg = data.non_field_errors.join(', ')
      else if (typeof data === 'object') msg = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ')
      setQuoteError(msg)
    } finally {
      setQuoteSubmitting(false)
    }
  }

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
    const vendorQuote = comparativeData?.vendors?.find(v => v.quotation_id === quotationId)
    const recommended = comparativeData?.recommended_vendor
    const isL1 = recommended && vendorQuote && (recommended.quotation_id === quotationId || recommended.vendor_code === vendorQuote.vendor_code)

    let justification = ''
    if (!isL1) {
      justification = window.prompt('Notice: This vendor is not L1 (lowest price). Enter mandatory selection justification:')
      if (justification === null) return // cancelled
      if (!justification.trim()) {
        alert('Justification is required when selecting a non-L1 vendor.')
        return
      }
    }

    setActionLoading(true)
    try {
      await api.post(`/purchase/quotations/${quotationId}/select/`, {
        selection_justification: justification.trim(),
      })
      await fetchRFQ()
      await fetchComparative()
      alert('Vendor quotation selected successfully and RFQ closed.')
    } catch (err) {
      console.error('Error selecting vendor:', err)
      alert(err.response?.data?.detail || err.response?.data?.selection_justification || 'Failed to select vendor.')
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
            {(rfq.status === 'SENT' || rfq.status === 'QUOTED') && (
              <button className="btn-primary" style={btnPrimary} onClick={() => openRecordQuotation()}>
                <Icon d={ic.plus} size={14} color="#fff" /> Record Quotation
              </button>
            )}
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
          <DetailsTab rfq={rfq} onRecordQuotation={openRecordQuotation} />
        )}

        {activeTab === 'comparative' && (
          <ComparativeTab
            rfq={rfq}
            comparativeData={comparativeData}
            loading={comparativeLoading}
            isManager={isManager}
            onSelectVendor={handleSelectVendor}
            onRecordQuotation={openRecordQuotation}
            actionLoading={actionLoading}
          />
        )}
      </div>

      {/* ── RECORD QUOTATION MODAL ── */}
      {showQuoteModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
          backdropFilter: 'blur(2px)', fontFamily: FONT,
        }}>
          <div style={{
            background: '#fff', borderRadius: 14, maxWidth: 940, width: '100%',
            maxHeight: '92vh', overflowY: 'auto', padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.15)',
            display: 'flex', flexDirection: 'column', gap: 18,
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${BORDER}`, paddingBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>Record Vendor Quotation</h3>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                  RFQ: <span style={{ fontWeight: 600, color: PRIMARY }}>{rfq.rfq_number}</span>
                </p>
              </div>
              <button
                onClick={() => setShowQuoteModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#9ca3af' }}
              >
                <Icon d={ic.x} size={20} />
              </button>
            </div>

            {quoteError && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 14px', borderRadius: 8, fontSize: 13 }}>
                {quoteError}
              </div>
            )}

            {/* Form Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Vendor *</label>
                <select
                  value={quoteVendor}
                  onChange={e => setQuoteVendor(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT }}
                >
                  <option value="">Select Invited Vendor</option>
                  {(rfq.rfq_vendors || []).map(v => (
                    <option key={v.vendor || v.id} value={v.vendor}>
                      {v.vendor_name || v.vendor_code || v.vendor}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Quote Reference # *</label>
                <input
                  type="text"
                  value={quoteForm.quote_number}
                  onChange={e => setQuoteForm(f => ({ ...f, quote_number: e.target.value }))}
                  placeholder="e.g. VQ-2026-001"
                  style={{ width: '100%', padding: '9px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Quote Date *</label>
                <input
                  type="date"
                  value={quoteForm.quote_date}
                  onChange={e => setQuoteForm(f => ({ ...f, quote_date: e.target.value }))}
                  style={{ width: '100%', padding: '9px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Valid Until</label>
                <input
                  type="date"
                  value={quoteForm.valid_until}
                  onChange={e => setQuoteForm(f => ({ ...f, valid_until: e.target.value }))}
                  style={{ width: '100%', padding: '9px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Delivery Days</label>
                <input
                  type="number"
                  value={quoteForm.delivery_days}
                  onChange={e => setQuoteForm(f => ({ ...f, delivery_days: e.target.value }))}
                  placeholder="e.g. 14"
                  style={{ width: '100%', padding: '9px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Payment Terms</label>
                <input
                  type="text"
                  value={quoteForm.payment_terms}
                  onChange={e => setQuoteForm(f => ({ ...f, payment_terms: e.target.value }))}
                  placeholder="e.g. 30 Days Net"
                  style={{ width: '100%', padding: '9px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            {/* Line Items Table */}
            <div>
              <h4 style={{ margin: '8px 0 10px', fontSize: 14, fontWeight: 700, color: PRIMARY }}>Line Item Pricing</h4>
              <div style={{ overflowX: 'auto', border: `1px solid ${BORDER}`, borderRadius: 8 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}` }}>
                      <th style={{ padding: '8px 12px', textAlign: 'left' }}>Item</th>
                      <th style={{ padding: '8px 10px', textAlign: 'right', width: 80 }}>Qty</th>
                      <th style={{ padding: '8px 10px', textAlign: 'left', width: 110 }}>Unit Price (₹) *</th>
                      <th style={{ padding: '8px 10px', textAlign: 'left', width: 90 }}>Disc %</th>
                      <th style={{ padding: '8px 10px', textAlign: 'left', width: 90 }}>Tax %</th>
                      <th style={{ padding: '8px 10px', textAlign: 'left', width: 120 }}>Brand / Make</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right', width: 110 }}>Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quoteItems.map((item, idx) => {
                      const price = parseFloat(item.unit_price) || 0
                      const qty = parseFloat(item.quantity) || 1
                      const disc = parseFloat(item.discount_pct) || 0
                      const tax = parseFloat(item.tax_pct) || 18
                      const discounted = price * qty * (1 - disc / 100)
                      const lineTotal = discounted * (1 + tax / 100)

                      return (
                        <tr key={idx} style={{ borderBottom: idx < quoteItems.length - 1 ? `1px solid #f1f5f9` : 'none' }}>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ fontWeight: 600, color: PRIMARY }}>{item.item_code}</div>
                            {item.item_name && <div style={{ fontSize: 11, color: '#6b7280' }}>{item.item_name}</div>}
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                            {item.quantity} {item.uom}
                          </td>
                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              value={item.unit_price}
                              onChange={e => {
                                const val = e.target.value
                                setQuoteItems(its => its.map((it, i) => i === idx ? { ...it, unit_price: val } : it))
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: `1px solid ${BORDER}`, borderRadius: 6, fontSize: 12, fontFamily: FONT, boxSizing: 'border-box' }}
                            />
                          </td>
                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="number"
                              step="0.1"
                              value={item.discount_pct}
                              onChange={e => {
                                const val = e.target.value
                                setQuoteItems(its => its.map((it, i) => i === idx ? { ...it, discount_pct: val } : it))
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: `1px solid ${BORDER}`, borderRadius: 6, fontSize: 12, fontFamily: FONT, boxSizing: 'border-box' }}
                            />
                          </td>
                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="number"
                              step="1"
                              value={item.tax_pct}
                              onChange={e => {
                                const val = e.target.value
                                setQuoteItems(its => its.map((it, i) => i === idx ? { ...it, tax_pct: val } : it))
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: `1px solid ${BORDER}`, borderRadius: 6, fontSize: 12, fontFamily: FONT, boxSizing: 'border-box' }}
                            />
                          </td>
                          <td style={{ padding: '8px 10px' }}>
                            <input
                              type="text"
                              placeholder="Brand/Model"
                              value={item.brand}
                              onChange={e => {
                                const val = e.target.value
                                setQuoteItems(its => its.map((it, i) => i === idx ? { ...it, brand: val } : it))
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: `1px solid ${BORDER}`, borderRadius: 6, fontSize: 12, fontFamily: FONT, boxSizing: 'border-box' }}
                            />
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: PRIMARY }}>
                            ₹{lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Footer & Total */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 14, borderTop: `1px solid ${BORDER}` }}>
              <div>
                <span style={{ fontSize: 13, color: '#6b7280' }}>Estimated Total: </span>
                <span style={{ fontSize: 18, fontWeight: 700, color: PRIMARY, marginLeft: 6 }}>
                  ₹{quoteItems.reduce((acc, it) => {
                    const p = parseFloat(it.unit_price) || 0
                    const q = parseFloat(it.quantity) || 1
                    const d = parseFloat(it.discount_pct) || 0
                    const t = parseFloat(it.tax_pct) || 18
                    return acc + (p * q * (1 - d / 100) * (1 + t / 100))
                  }, 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  className="btn-outline"
                  style={btnOutline}
                  onClick={() => setShowQuoteModal(false)}
                  disabled={quoteSubmitting}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary"
                  style={btnPrimary}
                  onClick={handleSaveQuotation}
                  disabled={quoteSubmitting}
                >
                  <Icon d={ic.check} size={15} color="#fff" />
                  {quoteSubmitting ? 'Saving...' : 'Save Quotation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// DETAILS TAB
// ──────────────────────────────────────────────────────────────────────────────

function DetailsTab({ rfq, onRecordQuotation }) {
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
                {rfq.status !== 'DRAFT' && rfq.status !== 'CLOSED' && v.status !== 'RESPONDED' && (
                  <button
                    className="btn-outline"
                    style={{ ...btnOutline, padding: '4px 10px', fontSize: 11, marginLeft: 8 }}
                    onClick={() => onRecordQuotation(v.vendor)}
                  >
                    + Record Quote
                  </button>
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

function ComparativeTab({ rfq, comparativeData, loading, isManager, onSelectVendor, onRecordQuotation, actionLoading }) {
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
        <p style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 16 }}>
          Record quotations as vendors submit their bids.
        </p>
        {rfq.status !== 'DRAFT' && rfq.status !== 'CLOSED' && (
          <button
            className="btn-primary"
            style={btnPrimary}
            onClick={() => onRecordQuotation()}
          >
            <Icon d={ic.plus} size={14} color="#fff" /> Record Vendor Quotation
          </button>
        )}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>Vendor Quotations</h3>
            {recommended && (
              <span style={{ background: '#f0fdf4', color: '#16a34a', padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Icon d={ic.trophy} size={13} color="#16a34a" /> Recommended: {recommended.vendor_code}
              </span>
            )}
          </div>
          {rfq.status !== 'DRAFT' && rfq.status !== 'CLOSED' && (
            <button
              className="btn-primary"
              style={{ ...btnPrimary, padding: '7px 14px', fontSize: 12.5 }}
              onClick={() => onRecordQuotation()}
            >
              <Icon d={ic.plus} size={14} color="#fff" /> + Record Quotation
            </button>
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