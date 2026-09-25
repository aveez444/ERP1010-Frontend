// pages/shared/purchase/POCreate.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  building: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
  x: 'M18 6L6 18M6 6l12 12',
}

const inputBase = {
  width: '100%', padding: '10px 13px',
  border: `1.5px solid ${BORDER}`, borderRadius: 8,
  fontSize: 13.5, fontFamily: FONT, color: '#111827',
  background: '#fff', boxSizing: 'border-box',
}

const labelBase = {
  fontSize: 11, fontWeight: 600, color: '#9ca3af',
  letterSpacing: '.05em', textTransform: 'uppercase',
  display: 'block', marginBottom: 6,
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

export default function POCreate({ role = 'employee', onClose = null, onSuccess = null }) {

  const navigate = useNavigate()

  const [form, setForm] = useState({
    quotation: '',
    project: '',
    delivery_date: '',
    payment_terms: '',
    terms_and_conditions: '',
    notes: '',
  })

  const [quotations, setQuotations] = useState([])
  const [projects, setProjects] = useState([])
  const [loadingRefs, setLoadingRefs] = useState(true)

  const [quotationDetail, setQuotationDetail] = useState(null)
  const [loadingQuotation, setLoadingQuotation] = useState(false)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoadingRefs(true)
    Promise.all([
      api.get('/purchase/quotations/?status=SELECTED').catch(() => ({ data: [] })),
      api.get('/projects/').catch(() => ({ data: [] })),
    ])
      .then(([qRes, pRes]) => {
        setQuotations(qRes.data?.results || qRes.data || [])
        setProjects(pRes.data?.results || pRes.data || [])
      })
      .finally(() => setLoadingRefs(false))
  }, [])

  const handleQuotationChange = useCallback(async (quotationId) => {
    setForm(f => ({ ...f, quotation: quotationId }))
    if (!quotationId) {
      setQuotationDetail(null)
      return
    }
    setLoadingQuotation(true)
    try {
      const res = await api.get(`/purchase/quotations/${quotationId}/`)
      setQuotationDetail(res.data)
      if (res.data?.payment_terms) {
        setForm(f => ({ ...f, payment_terms: res.data.payment_terms }))
      }
    } catch (err) {
      console.error('Error loading quotation:', err)
      setQuotationDetail(null)
    } finally {
      setLoadingQuotation(false)
    }
  }, [])

  const handleSubmit = async () => {
    if (!form.quotation) {
      setError('Please select an approved vendor quotation.')
      return
    }
    if (!form.delivery_date) {
      setError('Delivery date is required.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const payload = {
        quotation: form.quotation,
        project: form.project || null,
        delivery_date: form.delivery_date,
        payment_terms: form.payment_terms || '',
        terms_and_conditions: form.terms_and_conditions || '',
        notes: form.notes || '',
      }
      const res = await api.post('/purchase/purchase-orders/', payload)
      if (onSuccess) {
        onSuccess(res.data)
      } else if (onClose) {
        onClose()
      } else {
        navigate(`/${role}/purchase/purchase-orders/${res.data.id}`)
      }
    } catch (e) {
      console.error(e)
      const data = e.response?.data
      if (typeof data === 'object' && data !== null) {
        const messages = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : (typeof v === 'object' ? JSON.stringify(v) : v)}`)
        setError(messages.join(' | ') || 'Something went wrong.')
      } else {
        setError(data?.detail || 'Something went wrong.')
      }
    } finally {
      setSaving(false)
    }
  }

  const items = quotationDetail?.items || []

  const formContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>


          {/* QUOTATION + DETAILS */}
          <div style={card}>
            <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={labelBase}>Vendor Quotation *</label>
                <select
                  value={form.quotation}
                  onChange={e => handleQuotationChange(e.target.value)}
                  style={inputBase}
                  disabled={loadingRefs}
                >
                  <option value="">{loadingRefs ? 'Loading...' : 'Select a selected quotation...'}</option>
                  {quotations.map(q => (
                    <option key={q.id} value={q.id}>
                      {q.vendor_name || q.vendor_code || q.vendor} — {q.rfq_number || q.rfq} (₹{fmt(q.total_value)})
                    </option>
                  ))}
                </select>
                {quotations.length === 0 && !loadingRefs && (
                  <p style={{ fontSize: 12, color: '#9ca3af', margin: '6px 0 0' }}>
                    No quotations have been selected yet. Select a vendor on an RFQ's comparative statement first.
                  </p>
                )}
              </div>

              <div>
                <label style={labelBase}>Project</label>
                <select
                  value={form.project}
                  onChange={e => setForm(f => ({ ...f, project: e.target.value }))}
                  style={inputBase}
                  disabled={loadingRefs}
                >
                  <option value="">No project (general)</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.project_number} — {p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelBase}>Delivery Date *</label>
                <input
                  type="date"
                  value={form.delivery_date}
                  onChange={e => setForm(f => ({ ...f, delivery_date: e.target.value }))}
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Payment Terms</label>
                <input
                  value={form.payment_terms}
                  onChange={e => setForm(f => ({ ...f, payment_terms: e.target.value }))}
                  placeholder="e.g. 30 days net"
                  style={inputBase}
                />
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <label style={labelBase}>Terms & Conditions</label>
              <textarea
                value={form.terms_and_conditions}
                onChange={e => setForm(f => ({ ...f, terms_and_conditions: e.target.value }))}
                placeholder="Standard PO terms and conditions"
                style={{ ...inputBase, height: 70, resize: 'vertical' }}
              />
            </div>

            <div style={{ marginTop: 14 }}>
              <label style={labelBase}>Notes</label>
              <textarea
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Any additional notes"
                style={{ ...inputBase, height: 60, resize: 'vertical' }}
              />
            </div>
          </div>

          {/* VENDOR SUMMARY */}
          {quotationDetail && (
            <div style={{ ...card, background: '#f0f7ff', borderColor: ACCENT }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Icon d={ic.building} size={18} color={ACCENT} />
                <div>
                  <div style={{ fontWeight: 700, color: PRIMARY, fontSize: 14 }}>
                    {quotationDetail.vendor_name || quotationDetail.vendor}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#6b7280' }}>
                    RFQ: {quotationDetail.rfq_number || quotationDetail.rfq} · Total: ₹{fmt(quotationDetail.total_value)}
                    {quotationDetail.delivery_days && <> · Delivery: {quotationDetail.delivery_days} days</>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ITEMS PREVIEW */}
          <div style={card}>
            <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>
              Items {items.length > 0 && `(${items.length})`}
            </h3>

            {!form.quotation ? (
              <div style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>
                <Icon d={ic.package} size={30} color="#cbd5e1" />
                <p style={{ marginTop: 10, fontSize: 13 }}>Select a vendor quotation to preview items and pricing.</p>
              </div>
            ) : loadingQuotation ? (
              <div style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>
                <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite', display: 'inline-block' }} />
              </div>
            ) : items.length === 0 ? (
              <div style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>No items on this quotation.</div>
            ) : (
              <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th>Item Code</th>
                      <th>Name</th>
                      <th style={{ textAlign: 'right' }}>Qty</th>
                      <th>UOM</th>
                      <th style={{ textAlign: 'right' }}>Unit Price</th>
                      <th style={{ textAlign: 'right' }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, i) => (
                      <tr key={item.id || i}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                          {item.item_code || '—'}
                        </td>
                        <td>{item.item_name || item.item_description || '—'}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(item.quantity ?? item.qty)}</td>
                        <td>{item.uom || item.rfq_item_uom || '—'}</td>
                        <td style={{ textAlign: 'right' }}>{fmt(item.unit_price)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(item.total_price ?? (item.quantity ?? item.qty) * item.unit_price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p style={{ fontSize: 12, color: '#9ca3af', margin: '10px 0 0' }}>
              Items and pricing are carried over from the selected vendor quotation automatically.
            </p>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '12px 16px', background: '#fef2f2',
              border: '1px solid #fecaca', borderRadius: 10,
              color: '#dc2626', fontSize: 13,
            }}>
              <Icon d={ic.alertCircle} size={16} color="#dc2626" />
              {error}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn-outline"
              style={btnOutline}
              onClick={() => (onClose ? onClose() : navigate(`/${role}/purchase/purchase-orders`))}
            >
              Cancel
            </button>
            <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSubmit}>
              {saving ? 'Creating...' : (
                <>
                  <Icon d={ic.save} size={14} color="#fff" /> Create PO
                </>
              )}
            </button>
          </div>
        </div>
  );

  const styles = (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
      * { box-sizing: border-box; }
      @keyframes spin { to { transform: rotate(360deg); } }
      input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
      input, select, textarea { font-family:${FONT} !important; }
      .btn-primary:hover { background:#1a3f5c !important; }
      .btn-outline:hover { background:#f1f5f9 !important; }

      thead th {
        background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600;
        text-transform: uppercase; letter-spacing: 0.04em; padding: 10px 14px;
        text-align: left; white-space: nowrap;
      }
      thead th:first-child { border-radius: 8px 0 0 0; }
      thead th:last-child { border-radius: 0 8px 0 0; }
      tbody td { padding: 9px 14px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; }
      tbody tr:last-child td { border-bottom: none; }
    `}</style>
  )

  if (onClose) {
    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}>
        {styles}
        <div style={{
          background: '#fff',
          borderRadius: 16,
          width: '100%',
          maxWidth: 960,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          fontFamily: FONT,
        }}>
          {/* Header */}
          <div style={{
            padding: '18px 24px',
            borderBottom: `1px solid ${BORDER}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc',
            flexShrink: 0,
          }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>New Purchase Order</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Create a PO from a selected vendor quotation
              </p>
            </div>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#64748b',
                padding: 6,
                display: 'flex',
                borderRadius: 6,
              }}
            >
              <Icon d={ic.x} size={20} />
            </button>
          </div>

          {/* Body */}
          <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
            {formContent}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      {styles}
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '24px 20px 60px' }}>
        {/* HEADER */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <button
            onClick={() => navigate(`/${role}/purchase/purchase-orders`)}
            className="btn-outline"
            style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>New Purchase Order</h1>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              Create a PO from a selected vendor quotation
            </p>
          </div>
        </div>

        {formContent}
      </div>
    </div>
  )
}