// pages/shared/purchase/GRNCreate.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6L6 18M6 6l12 12',
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  building: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  calendar: 'M8 2v4M16 2v4M3 10h18M21 4h-3M3 4h3M5 4h2M17 4h2M19 4h2M3 8h18M3 20h18M8 14h8M8 18h4',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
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

export default function GRNCreate({ role = 'employee', onClose = null, onSuccess = null }) {
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [form, setForm] = useState({
    po: '',
    vendor: '',
    warehouse: '',
    received_date: new Date().toISOString().split('T')[0],
    vehicle_number: '',
    dc_number: '',
    dc_date: '',
    remarks: '',
  })

  const [poItems, setPoItems] = useState([])
  const [grnItems, setGrnItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  // Dropdown data
  const [pos, setPos] = useState([])
  const [vendors, setVendors] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [loadingData, setLoadingData] = useState(true)

  // Load PO, Vendor, Warehouse data
  useEffect(() => {
    const fetchData = async () => {
      setLoadingData(true)
      try {
        const [posRes, vendorsRes, warehousesRes] = await Promise.all([
          api.get('/purchase/purchase-orders/?status=APPROVED&status=SENT&status=PARTIALLY_RECEIVED'),
          api.get('/vendors/'),
          api.get('/inventory/warehouses/'),
        ])
        setPos(posRes.data?.results || posRes.data || [])
        setVendors(vendorsRes.data?.results || vendorsRes.data || [])
        setWarehouses(warehousesRes.data?.results || warehousesRes.data || [])
      } catch (err) {
        console.error('Error loading data:', err)
        setError('Could not load required data.')
      } finally {
        setLoadingData(false)
      }
    }
    fetchData()
  }, [])

  // Load PO items when PO is selected
  const handlePOChange = useCallback(async (poId) => {
    if (!poId) {
      setPoItems([])
      setGrnItems([])
      return
    }

    setLoading(true)
    try {
      const res = await api.get(`/purchase/purchase-orders/${poId}/`)
      const po = res.data
      const items = po.items || []

      // Pre-fill vendor from PO
      if (po.vendor) {
        setForm(prev => ({ ...prev, vendor: po.vendor }))
      }

      // Create GRN items from PO items
      const newGrnItems = items.map(item => ({
        po_item: item.id,
        item: item.item,
        item_code: item.item_code || '',
        item_name: item.item_name || '',
        uom: item.uom || 'NOS',
        received_qty: item.quantity - (item.received_qty || 0),
        accepted_qty: 0,
        rejected_qty: 0,
        unit_cost: item.unit_price || 0,
        batch_number: '',
        storage_location: '',
      }))

      setPoItems(items)
      setGrnItems(newGrnItems)
    } catch (err) {
      console.error('Error loading PO items:', err)
      setError('Could not load PO items.')
    } finally {
      setLoading(false)
    }
  }, [])

  const handleSubmit = async () => {
    if (!form.po) {
      setError('Please select a Purchase Order.')
      return
    }
    if (!form.vendor) {
      setError('Please select a Vendor.')
      return
    }
    if (!form.warehouse) {
      setError('Please select a Warehouse.')
      return
    }
    if (!form.received_date) {
      setError('Received date is required.')
      return
    }
    if (grnItems.length === 0) {
      setError('No items to receive.')
      return
    }

    // Check if any item has received_qty > 0
    const hasItems = grnItems.some(item => parseFloat(item.received_qty) > 0)
    if (!hasItems) {
      setError('At least one item must have received quantity > 0.')
      return
    }

    setSaving(true)
    setError(null)
    setSuccess(null)

    try {
      const payload = {
        ...form,
        items: grnItems.map(item => ({
          po_item: item.po_item,
          item: item.item,
          received_qty: parseFloat(item.received_qty) || 0,
          uom: item.uom,
          batch_number: item.batch_number || '',
          unit_cost: parseFloat(item.unit_cost) || 0,
          storage_location: item.storage_location || null,
        })),
      }

      const res = await api.post('/purchase/grns/', payload)
      setSuccess(`GRN ${res.data.grn_number} created successfully!`)
      
      if (onSuccess) {
        onSuccess(res.data)
      } else if (onClose) {
        onClose()
      } else {
        setTimeout(() => {
          navigate(`/${role}/purchase/grns/${res.data.id}`)
        }, 1500)
      }
    } catch (err) {
      console.error('Error creating GRN:', err)
      const data = err.response?.data
      const msg = data?.detail || data?.po || data?.vendor || data?.warehouse || 'Failed to create GRN.'
      setError(Array.isArray(msg) ? msg[0] : msg)
    } finally {
      setSaving(false)
    }
  }

  const updateGrnItem = (index, field, value) => {
    const updated = [...grnItems]
    updated[index] = { ...updated[index], [field]: value }
    setGrnItems(updated)
  }

  const removeItem = (index) => {
    setGrnItems(grnItems.filter((_, i) => i !== index))
  }

  const formContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>


            {/* ── FORM ── */}
            <div style={card}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                <div>
                  <label style={labelBase}>Purchase Order *</label>
                  <select
                    value={form.po}
                    onChange={e => {
                      setForm({ ...form, po: e.target.value })
                      handlePOChange(e.target.value)
                    }}
                    style={inputBase}
                  >
                    <option value="">Select PO...</option>
                    {pos.map(po => (
                      <option key={po.id} value={po.id}>
                        {po.po_number} - {po.vendor_name || po.vendor}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelBase}>Vendor *</label>
                  <select
                    value={form.vendor}
                    onChange={e => setForm({ ...form, vendor: e.target.value })}
                    style={inputBase}
                  >
                    <option value="">Select Vendor...</option>
                    {vendors.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.vendor_code || v.code} - {v.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelBase}>Warehouse *</label>
                  <select
                    value={form.warehouse}
                    onChange={e => setForm({ ...form, warehouse: e.target.value })}
                    style={inputBase}
                  >
                    <option value="">Select Warehouse...</option>
                    {warehouses.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.code} - {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelBase}>Received Date *</label>
                  <input
                    type="date"
                    value={form.received_date}
                    onChange={e => setForm({ ...form, received_date: e.target.value })}
                    style={inputBase}
                  />
                </div>

                <div>
                  <label style={labelBase}>Vehicle Number</label>
                  <input
                    value={form.vehicle_number}
                    onChange={e => setForm({ ...form, vehicle_number: e.target.value })}
                    placeholder="e.g. MH-01-AB-1234"
                    style={inputBase}
                  />
                </div>

                <div>
                  <label style={labelBase}>DC Number</label>
                  <input
                    value={form.dc_number}
                    onChange={e => setForm({ ...form, dc_number: e.target.value })}
                    placeholder="Delivery Challan Number"
                    style={inputBase}
                  />
                </div>

                <div>
                  <label style={labelBase}>DC Date</label>
                  <input
                    type="date"
                    value={form.dc_date}
                    onChange={e => setForm({ ...form, dc_date: e.target.value })}
                    style={inputBase}
                  />
                </div>
              </div>

              <div style={{ marginTop: 16 }}>
                <label style={labelBase}>Remarks</label>
                <textarea
                  value={form.remarks}
                  onChange={e => setForm({ ...form, remarks: e.target.value })}
                  placeholder="Any additional notes..."
                  style={{ ...inputBase, height: 70, resize: 'vertical' }}
                />
              </div>
            </div>

            {/* ── ITEMS TABLE ── */}
            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>Items to Receive</h3>
                  {form.po && (
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b7280' }}>
                      {poItems.length} items from PO
                    </p>
                  )}
                </div>
                {loading && (
                  <span style={{ fontSize: 13, color: '#94a3b8' }}>
                    <div style={{ width: 16, height: 16, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite', display: 'inline-block', marginRight: 8 }} />
                    Loading items...
                  </span>
                )}
              </div>

              {!form.po ? (
                <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
                  <Icon d={ic.package} size={36} color="#cbd5e1" />
                  <p style={{ marginTop: 12 }}>Select a Purchase Order to load items.</p>
                </div>
              ) : grnItems.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
                  No items to receive. All items from this PO have been fully received.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ minWidth: 120 }}>Item Code</th>
                        <th style={{ minWidth: 150 }}>Name</th>
                        <th style={{ textAlign: 'right', minWidth: 100 }}>Received Qty *</th>
                        <th style={{ minWidth: 80 }}>UOM</th>
                        <th style={{ minWidth: 120 }}>Batch Number</th>
                        <th style={{ minWidth: 80 }}>Storage Location</th>
                        <th style={{ textAlign: 'right', minWidth: 100 }}>Unit Cost</th>
                        <th style={{ width: 50 }} />
                      </tr>
                    </thead>
                    <tbody>
                      {grnItems.map((item, index) => (
                        <tr key={index}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                            {item.item_code || '—'}
                          </td>
                          <td>{item.item_name || '—'}</td>
                          <td>
                            <input
                              type="number"
                              step="0.001"
                              min="0"
                              value={item.received_qty}
                              onChange={e => updateGrnItem(index, 'received_qty', parseFloat(e.target.value) || 0)}
                              style={{
                                width: '100%', padding: '6px 8px',
                                border: `1.5px solid ${BORDER}`,
                                borderRadius: 6, fontSize: 13, textAlign: 'right',
                                fontFamily: FONT,
                              }}
                            />
                          </td>
                          <td>{item.uom}</td>
                          <td>
                            <input
                              type="text"
                              value={item.batch_number}
                              onChange={e => updateGrnItem(index, 'batch_number', e.target.value)}
                              placeholder="Auto-generated if blank"
                              style={{
                                width: '100%', padding: '6px 8px',
                                border: `1.5px solid ${BORDER}`,
                                borderRadius: 6, fontSize: 12.5,
                                fontFamily: FONT,
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              value={item.storage_location}
                              onChange={e => updateGrnItem(index, 'storage_location', e.target.value)}
                              placeholder="Bin location"
                              style={{
                                width: '100%', padding: '6px 8px',
                                border: `1.5px solid ${BORDER}`,
                                borderRadius: 6, fontSize: 12.5,
                                fontFamily: FONT,
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.unit_cost}
                              onChange={e => updateGrnItem(index, 'unit_cost', parseFloat(e.target.value) || 0)}
                              style={{
                                width: '100%', padding: '6px 8px',
                                border: `1.5px solid ${BORDER}`,
                                borderRadius: 6, fontSize: 13, textAlign: 'right',
                                fontFamily: FONT,
                              }}
                            />
                          </td>
                          <td>
                            <button
                              onClick={() => removeItem(index)}
                              style={{
                                background: 'none', border: 'none',
                                cursor: 'pointer', color: '#dc2626',
                              }}
                            >
                              <Icon d={ic.x} size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* ── SUCCESS / ERROR ── */}
            {success && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '12px 16px', background: '#f0fdf4',
                border: '1px solid #bbf7d0', borderRadius: 10,
                color: '#16a34a', fontSize: 13,
              }}>
                <Icon d={ic.save} size={16} color="#16a34a" />
                {success}
              </div>
            )}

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

            {/* ── ACTIONS ── */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn-outline"
                style={btnOutline}
                onClick={() => (onClose ? onClose() : navigate(`/${role}/purchase/grns`))}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                style={btnPrimary}
                disabled={saving || loading || !form.po}
                onClick={handleSubmit}
              >
                {saving ? 'Creating...' : (
                  <>
                    <Icon d={ic.save} size={14} color="#fff" /> Create GRN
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

      tbody td { padding: 10px 14px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; }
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
          maxWidth: 1080,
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
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>New Goods Receipt Note (GRN)</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Create a new GRN from a Purchase Order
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
            {loadingData ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, fontFamily: FONT }}>
                <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
                <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              </div>
            ) : formContent}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      {styles}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px 60px' }}>
        {/* HEADER */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <button
            onClick={() => navigate(`/${role}/purchase/grns`)}
            className="btn-outline"
            style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>New Goods Receipt Note</h1>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              Create a new GRN from a Purchase Order
            </p>
          </div>
        </div>

        {loadingData ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, fontFamily: FONT }}>
            <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </div>
        ) : formContent}
      </div>
    </div>
  )
}