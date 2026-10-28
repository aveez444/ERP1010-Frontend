// pages/shared/inventory/IssueSlipCreate.jsx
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
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  building: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  calendar: 'M8 2v4M16 2v4M3 10h18M21 4h-3M3 4h3M5 4h2M17 4h2M19 4h2M3 8h18M3 20h18M8 14h8M8 18h4',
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

const btnSuccess = {
  background: '#16a34a', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

export default function IssueSlipCreate({ role = 'employee', onClose, onSuccess }) {
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [form, setForm] = useState({
    project: '',
    indent: '',
    job_order_ref: '',
    remarks: '',
  })

  const [slipItems, setSlipItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  // Dropdown data
  const [projects, setProjects] = useState([])
  const [indents, setIndents] = useState([])
  const [inventoryItems, setInventoryItems] = useState([])
  const [loadingData, setLoadingData] = useState(true)

  // Item selection
  const [showItemSelector, setShowItemSelector] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [itemQty, setItemQty] = useState(1)
  const [itemUom, setItemUom] = useState('NOS')
  const [itemSearch, setItemSearch] = useState('')
  const [filteredItems, setFilteredItems] = useState([])

  // Load projects, indents, inventory items
  useEffect(() => {
    const fetchData = async () => {
      setLoadingData(true)
      try {
        const [projectsRes, indentsRes, itemsRes] = await Promise.all([
          api.get('/projects/'),
          api.get('/purchase/indents/?status=APPROVED'),
          api.get('/inventory/items/?is_active=true'),
        ])
        setProjects(projectsRes.data?.results || projectsRes.data || [])
        setIndents(indentsRes.data?.results || indentsRes.data || [])
        setInventoryItems(itemsRes.data?.results || itemsRes.data || [])
        setFilteredItems(itemsRes.data?.results || itemsRes.data || [])
      } catch (err) {
        console.error('Error loading data:', err)
        setError('Could not load required data.')
      } finally {
        setLoadingData(false)
      }
    }
    fetchData()
  }, [])

  // Filter items when search changes
  useEffect(() => {
    if (itemSearch.trim()) {
      const searchLower = itemSearch.toLowerCase()
      setFilteredItems(
        inventoryItems.filter(item => 
          item.item_code?.toLowerCase().includes(searchLower) ||
          item.name?.toLowerCase().includes(searchLower)
        )
      )
    } else {
      setFilteredItems(inventoryItems)
    }
  }, [itemSearch, inventoryItems])

  const handleAddItem = () => {
    if (!selectedItem) {
      alert('Please select an item.')
      return
    }
    if (!itemQty || itemQty <= 0) {
      alert('Please enter a valid quantity.')
      return
    }

    // Check if item already added
    const existing = slipItems.find(i => i.item === selectedItem.id)
    if (existing) {
      alert('Item already added. Remove and re-add to change quantity.')
      return
    }

    setSlipItems([
      ...slipItems,
      {
        item: selectedItem.id,
        item_code: selectedItem.item_code,
        item_name: selectedItem.name,
        requested_qty: itemQty,
        uom: itemUom,
        storage_location: '',
      },
    ])

    // Reset selection
    setSelectedItem(null)
    setItemQty(1)
    setItemUom('NOS')
    setItemSearch('')
    setShowItemSelector(false)
  }

  const removeItem = (index) => {
    setSlipItems(slipItems.filter((_, i) => i !== index))
  }

  const updateItemField = (index, field, value) => {
    const updated = [...slipItems]
    updated[index] = { ...updated[index], [field]: value }
    setSlipItems(updated)
  }

  const handleSubmit = async () => {
    if (!form.project) {
      setError('Please select a Project.')
      return
    }
    if (slipItems.length === 0) {
      setError('Please add at least one item.')
      return
    }

    setSaving(true)
    setError(null)
    setSuccess(null)

    try {
      const payload = {
        ...form,
        items: slipItems.map(item => ({
          item: item.item,
          requested_qty: parseFloat(item.requested_qty),
          uom: item.uom,
          storage_location: item.storage_location || null,
        })),
      }

      const res = await api.post('/inventory/issue-slips/', payload)
      setSuccess(`Issue Slip ${res.data.slip_number} created successfully!`)
      
      if (onSuccess) {
        setTimeout(() => {
          onSuccess(res.data)
        }, 500)
      } else {
        setTimeout(() => {
          navigate(`/${role}/inventory/issue-slips/${res.data.id}`)
        }, 1200)
      }
    } catch (err) {
      console.error('Error creating issue slip:', err)
      const data = err.response?.data
      const msg = data?.detail || data?.project || 'Failed to create issue slip.'
      setError(Array.isArray(msg) ? msg[0] : msg)
    } finally {
      setSaving(false)
    }
  }

  const styles = (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
      * { box-sizing: border-box; }
      input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
      input, select, textarea { font-family:${FONT} !important; }
      .btn-primary:hover { background:#1a3f5c !important; }
      .btn-outline:hover { background:#f1f5f9 !important; }
      .btn-success:hover { background:#15803d !important; }

      thead th {
        background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600;
        text-transform: uppercase; letter-spacing: 0.04em; padding: 10px 14px;
        text-align: left; white-space: nowrap;
      }
      thead th:first-child { border-radius: 8px 0 0 0; }
      thead th:last-child { border-radius: 0 8px 0 0; }

      tbody td { padding: 10px 14px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; }
      tbody tr:last-child td { border-bottom: none; }

      .item-selector-item { transition: all .15s; cursor: pointer; }
      .item-selector-item:hover { background: #f1f5f9; }
    `}</style>
  );

  const formContent = loadingData ? (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, fontFamily: FONT }}>
      <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  ) : (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* ── FORM ── */}
            <div style={card}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                <div>
                  <label style={labelBase}>Project *</label>
                  <select
                    value={form.project}
                    onChange={e => setForm({ ...form, project: e.target.value })}
                    style={inputBase}
                  >
                    <option value="">Select Project...</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.project_number} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelBase}>Indent (Optional)</label>
                  <select
                    value={form.indent}
                    onChange={e => setForm({ ...form, indent: e.target.value })}
                    style={inputBase}
                  >
                    <option value="">Select Indent...</option>
                    {indents.map(i => (
                      <option key={i.id} value={i.id}>
                        {i.indent_number} - {i.project_name || 'No Project'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelBase}>Job Order Reference</label>
                  <input
                    value={form.job_order_ref}
                    onChange={e => setForm({ ...form, job_order_ref: e.target.value })}
                    placeholder="e.g. JO-2026-001"
                    style={inputBase}
                  />
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <label style={labelBase}>Remarks</label>
                <textarea
                  value={form.remarks}
                  onChange={e => setForm({ ...form, remarks: e.target.value })}
                  placeholder="Any additional notes..."
                  style={{ ...inputBase, height: 60, resize: 'vertical' }}
                />
              </div>
            </div>

            {/* ── ITEMS SECTION ── */}
            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>
                    Items ({slipItems.length})
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b7280' }}>
                    Add items to request for issue
                  </p>
                </div>
                <button
                  className="btn-primary"
                  style={{ ...btnPrimary, padding: '7px 16px', fontSize: 13 }}
                  onClick={() => setShowItemSelector(true)}
                >
                  <Icon d={ic.plus} size={14} color="#fff" /> Add Item
                </button>
              </div>

              {slipItems.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
                  <Icon d={ic.package} size={36} color="#cbd5e1" />
                  <p style={{ marginTop: 12 }}>No items added. Click "Add Item" to add materials.</p>
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th>Item Code</th>
                        <th>Name</th>
                        <th style={{ textAlign: 'right' }}>Requested Qty</th>
                        <th>UOM</th>
                        <th>Storage Location</th>
                        <th style={{ width: 50 }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slipItems.map((item, index) => (
                        <tr key={index}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                            {item.item_code}
                          </td>
                          <td>{item.item_name}</td>
                          <td>
                            <input
                              type="number"
                              step="0.001"
                              min="0.001"
                              value={item.requested_qty}
                              onChange={e => updateItemField(index, 'requested_qty', parseFloat(e.target.value) || 0)}
                              style={{
                                width: 100, padding: '6px 8px',
                                border: `1.5px solid ${BORDER}`,
                                borderRadius: 6, fontSize: 13, textAlign: 'right',
                                fontFamily: FONT,
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              value={item.uom}
                              onChange={e => updateItemField(index, 'uom', e.target.value)}
                              style={{
                                width: 80, padding: '6px 8px',
                                border: `1.5px solid ${BORDER}`,
                                borderRadius: 6, fontSize: 13,
                                fontFamily: FONT,
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              value={item.storage_location || ''}
                              onChange={e => updateItemField(index, 'storage_location', e.target.value)}
                              placeholder="Bin location"
                              style={{
                                width: 120, padding: '6px 8px',
                                border: `1.5px solid ${BORDER}`,
                                borderRadius: 6, fontSize: 12.5,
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
              <button className="btn-outline" style={btnOutline} onClick={() => (onClose ? onClose() : navigate(`/${role}/inventory/issue-slips`))}>
                Cancel
              </button>
              <button
                className="btn-success"
                style={btnSuccess}
                disabled={saving || slipItems.length === 0}
                onClick={handleSubmit}
              >
                {saving ? 'Creating...' : (
                  <>
                    <Icon d={ic.save} size={14} color="#fff" /> Create Issue Slip
                  </>
                )}
              </button>
            </div>
          </div>
  );

  const itemSelectorModal = showItemSelector && (
    <ModalShell title="Select Item" onClose={() => setShowItemSelector(false)}>
      <div style={{ marginBottom: 14 }}>
        <label style={labelBase}>Search Item</label>
        <input
          value={itemSearch}
          onChange={e => setItemSearch(e.target.value)}
          placeholder="Type item code or name..."
          style={inputBase}
          autoFocus
        />
      </div>

      <div style={{ maxHeight: 200, overflowY: 'auto', border: `1px solid ${BORDER}`, borderRadius: 8, marginBottom: 14 }}>
        {filteredItems.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', color: '#9ca3af' }}>No items found.</div>
        ) : (
          filteredItems.slice(0, 20).map(item => (
            <div
              key={item.id}
              className="item-selector-item"
              onClick={() => setSelectedItem(item)}
              style={{
                padding: '10px 14px',
                borderBottom: `1px solid ${BORDER}`,
                background: selectedItem?.id === item.id ? '#f0f7ff' : 'transparent',
                display: 'flex', justifyContent: 'space-between',
              }}
            >
              <div>
                <span style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY }}>{item.item_code}</span>
                <span style={{ marginLeft: 10, color: '#374151' }}>{item.name}</span>
              </div>
              <span style={{ fontSize: 12, color: '#6b7280' }}>{item.uom}</span>
            </div>
          ))
        )}
      </div>

      {selectedItem && (
        <div style={{ padding: '10px 14px', background: '#f0f7ff', borderRadius: 8, marginBottom: 14 }}>
          <span style={{ fontWeight: 600, color: PRIMARY }}>Selected: </span>
          <span>{selectedItem.item_code} — {selectedItem.name}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
        <div>
          <label style={labelBase}>Quantity *</label>
          <input
            type="number"
            step="0.001"
            min="0.001"
            value={itemQty}
            onChange={e => setItemQty(parseFloat(e.target.value) || 0)}
            style={inputBase}
          />
        </div>
        <div>
          <label style={labelBase}>UOM</label>
          <input
            value={itemUom}
            onChange={e => setItemUom(e.target.value)}
            placeholder="e.g. NOS"
            style={inputBase}
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button className="btn-outline" style={btnOutline} onClick={() => setShowItemSelector(false)}>
          Cancel
        </button>
        <button
          className="btn-primary"
          style={btnPrimary}
          disabled={!selectedItem}
          onClick={handleAddItem}
        >
          <Icon d={ic.plus} size={14} color="#fff" /> Add Item
        </button>
      </div>
    </ModalShell>
  );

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
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>New Material Issue Slip</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Request materials for a project or production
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

        {itemSelectorModal}
      </div>
    );
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      {styles}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px 60px' }}>
        {/* HEADER */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <button
            onClick={() => navigate(`/${role}/inventory/issue-slips`)}
            className="btn-outline"
            style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>New Material Issue Slip</h1>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              Request materials for a project or production
            </p>
          </div>
        </div>

        {formContent}
      </div>

      {itemSelectorModal}
    </div>
  );
}

function ModalShell({ title, onClose, children }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,.65)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1100, backdropFilter: 'blur(4px)', padding: 16,
    }}>
      <div style={{
        background: '#fff', borderRadius: 16, width: '100%', maxWidth: 520,
        boxShadow: '0 20px 56px rgba(0,0,0,.18)',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 22px', borderBottom: `1px solid #f3f4f6`,
        }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: PRIMARY }}>{title}</h2>
          <button
            onClick={onClose}
            style={{
              width: 30, height: 30, borderRadius: 8, border: `1.5px solid ${BORDER}`,
              background: '#fff', cursor: 'pointer', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Icon d={ic.x} size={14} color="#6b7280" />
          </button>
        </div>
        <div style={{ padding: '20px 22px' }}>{children}</div>
      </div>
    </div>
  );
}