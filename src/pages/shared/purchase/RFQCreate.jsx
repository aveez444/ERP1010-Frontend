// pages/shared/purchase/RFQCreate.jsx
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
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  check: 'M20 6L9 17l-5-5',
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

export default function RFQCreate({ role = 'employee', onClose = null, onSuccess = null }) {

  const navigate = useNavigate()

  const [form, setForm] = useState({
    indent: '',
    required_delivery_date: '',
    notes: '',
  })

  const [indents, setIndents] = useState([])
  const [indentItems, setIndentItems] = useState([])
  const [loadingIndent, setLoadingIndent] = useState(false)

  const [vendors, setVendors] = useState([])
  const [vendorSearch, setVendorSearch] = useState('')
  const [selectedVendors, setSelectedVendors] = useState([])

  const [loadingRefs, setLoadingRefs] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoadingRefs(true)
    Promise.all([
      api.get('/purchase/indents/?status=APPROVED').catch(() => ({ data: [] })),
      api.get('/vendors/?status=ACTIVE&is_approved=true').catch(() => ({ data: [] })),
    ])
      .then(([indentsRes, vendorsRes]) => {
        setIndents(indentsRes.data?.results || indentsRes.data || [])
        setVendors(vendorsRes.data?.results || vendorsRes.data || [])
      })
      .finally(() => setLoadingRefs(false))
  }, [])

  const handleIndentChange = useCallback(async (indentId) => {
    setForm(f => ({ ...f, indent: indentId }))
    if (!indentId) {
      setIndentItems([])
      return
    }
    setLoadingIndent(true)
    try {
      const res = await api.get(`/purchase/indents/${indentId}/`)
      setIndentItems(res.data?.items || [])
    } catch (err) {
      console.error('Error loading indent items:', err)
      setIndentItems([])
    } finally {
      setLoadingIndent(false)
    }
  }, [])

  const toggleVendor = (vendorId) => {
    setSelectedVendors(sv =>
      sv.includes(vendorId) ? sv.filter(v => v !== vendorId) : [...sv, vendorId]
    )
  }

  const filteredVendors = vendors.filter(v => {
    if (!vendorSearch) return true
    const q = vendorSearch.toLowerCase()
    return (v.name || '').toLowerCase().includes(q) || (v.vendor_code || '').toLowerCase().includes(q)
  })

  const handleSubmit = async () => {
    if (!form.indent) {
      setError('Please select an indent.')
      return
    }
    if (selectedVendors.length === 0) {
      setError('Select at least one vendor.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const payload = {
        indent: form.indent,
        vendors: selectedVendors,
        required_delivery_date: form.required_delivery_date || null,
        notes: form.notes || '',
      }
      const res = await api.post('/purchase/rfqs/', payload)
      if (onSuccess) {
        onSuccess(res.data)
      } else if (onClose) {
        onClose()
      } else {
        navigate(`/${role}/purchase/rfqs/${res.data.id}`)
      }
    } catch (e) {
      console.error(e)
      const data = e.response?.data
      let msg = 'Something went wrong.'
      if (typeof data === 'string') {
        msg = data
      } else if (data?.detail) {
        msg = data.detail
      } else if (typeof data === 'object') {
        const errs = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
        if (errs.length > 0) msg = errs.join(' | ')
      }
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  const formContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>


          {/* BASIC DETAILS */}
          <div style={card}>
            <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
              <div>
                <label style={labelBase}>Indent *</label>
                <select
                  value={form.indent}
                  onChange={e => handleIndentChange(e.target.value)}
                  style={inputBase}
                  disabled={loadingRefs}
                >
                  <option value="">{loadingRefs ? 'Loading...' : 'Select an approved indent...'}</option>
                  {indents.map(ind => (
                    <option key={ind.id} value={ind.id}>
                      {ind.indent_number} — {ind.project_name || 'General'} ({ind.items_count || 0} items)
                    </option>
                  ))}
                </select>
                {indents.length === 0 && !loadingRefs && (
                  <p style={{ fontSize: 12, color: '#9ca3af', margin: '6px 0 0' }}>
                    No approved indents available yet.
                  </p>
                )}
              </div>

              <div>
                <label style={labelBase}>Required Delivery Date</label>
                <input
                  type="date"
                  value={form.required_delivery_date}
                  onChange={e => setForm(f => ({ ...f, required_delivery_date: e.target.value }))}
                  style={inputBase}
                />
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <label style={labelBase}>Notes</label>
              <textarea
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Any instructions or context for vendors"
                style={{ ...inputBase, height: 70, resize: 'vertical' }}
              />
            </div>
          </div>

          {/* ITEMS PREVIEW */}
          <div style={card}>
            <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>
              Items {indentItems.length > 0 && `(${indentItems.length})`}
            </h3>

            {!form.indent ? (
              <div style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>
                <Icon d={ic.package} size={30} color="#cbd5e1" />
                <p style={{ marginTop: 10, fontSize: 13 }}>Select an indent to preview its items.</p>
              </div>
            ) : loadingIndent ? (
              <div style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>
                <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite', display: 'inline-block' }} />
              </div>
            ) : (
              <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th>Item Code</th>
                      <th>Name</th>
                      <th style={{ textAlign: 'right' }}>Required Qty</th>
                      <th>UOM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {indentItems.map(item => (
                      <tr key={item.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                          {item.item_code || '—'}
                        </td>
                        <td>{item.item_name || '—'}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(item.required_qty)}</td>
                        <td>{item.uom}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p style={{ fontSize: 12, color: '#9ca3af', margin: '10px 0 0' }}>
              These items will be carried over from the indent automatically.
            </p>
          </div>

          {/* VENDOR SELECTION */}
          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>
                Vendors <span style={{ color: '#6b7280', fontWeight: 500 }}>({selectedVendors.length} selected)</span>
              </h3>
              <div style={{ position: 'relative', width: 240 }}>
                <span style={{ position: 'absolute', left: 10, top: 9 }}>
                  <Icon d={ic.search} size={14} color="#9ca3af" />
                </span>
                <input
                  value={vendorSearch}
                  onChange={e => setVendorSearch(e.target.value)}
                  placeholder="Search vendors..."
                  style={{ ...inputBase, padding: '8px 12px 8px 32px' }}
                />
              </div>
            </div>

            {selectedVendors.length > 0 && selectedVendors.length < 3 && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 14px', background: '#fffbe6',
                border: '1px solid #fde68a', borderRadius: 8,
                color: '#92740a', fontSize: 12.5, marginBottom: 12,
              }}>
                <Icon d={ic.alertCircle} size={14} color="#c8860a" />
                Minimum 3 vendors are required before the RFQ can be sent — you can add more later.
              </div>
            )}

            <div style={{ maxHeight: 320, overflowY: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                  <tr>
                    <th style={{ width: 40 }}></th>
                    <th>Vendor Code</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingRefs ? (
                    <tr><td colSpan={5} style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>Loading vendors...</td></tr>
                  ) : filteredVendors.length === 0 ? (
                    <tr><td colSpan={5} style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>No vendors found.</td></tr>
                  ) : filteredVendors.map(v => {
                    const checked = selectedVendors.includes(v.id)
                    return (
                      <tr key={v.id} className="vendor-row" style={{ cursor: 'pointer', background: checked ? '#f0f7ff' : 'transparent' }} onClick={() => toggleVendor(v.id)}>
                        <td>
                          <input type="checkbox" checked={checked} onChange={() => toggleVendor(v.id)} onClick={e => e.stopPropagation()} />
                        </td>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>{v.vendor_code}</td>
                        <td style={{ fontWeight: 500 }}>{v.name}</td>
                        <td style={{ fontSize: 12.5, color: '#6b7280' }}>{v.category || '—'}</td>
                        <td style={{ fontSize: 12.5 }}>{v.rating ? `★ ${v.rating}` : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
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
              onClick={() => (onClose ? onClose() : navigate(`/${role}/purchase/rfqs`))}
            >
              Cancel
            </button>
            <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSubmit}>
              {saving ? 'Creating...' : (
                <>
                  <Icon d={ic.save} size={14} color="#fff" /> Create RFQ
                </>
              )}
            </button>
          </div>
        </div>
  )

  const styles = (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
      * { box-sizing: border-box; }
      @keyframes spin { to { transform: rotate(360deg); } }
      input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
      input, select, textarea { font-family:${FONT} !important; }
      .btn-primary:hover { background:#1a3f5c !important; }
      .btn-outline:hover { background:#f1f5f9 !important; }
      .vendor-row:hover { background:#f8fafc; }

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
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>New Request for Quotation (RFQ)</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Request quotations from vendors against an approved indent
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
            onClick={() => navigate(`/${role}/purchase/rfqs`)}
            className="btn-outline"
            style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>New RFQ</h1>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              Request quotations from vendors against an approved indent
            </p>
          </div>
        </div>

        {formContent}
      </div>
    </div>
  )
}

