// pages/shared/inventory/ItemMasterDetail.jsx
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
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  box: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  tag: 'M7 7h.01M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z',
  link: 'M17 17h-3v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2h3V9',
  layers: 'M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
}

const ITEM_TYPE_LABELS = {
  RAW_MATERIAL: 'Raw Material',
  SEMI_FINISHED: 'Semi-Finished',
  FINISHED: 'Finished Good',
  CONSUMABLE: 'Consumable',
  SPARE: 'Spare Part',
  ASSEMBLY: 'Assembly / Sub-Assembly',
}

const VALUATION_METHODS = {
  FIFO: 'First In First Out',
  WEIGHTED_AVG: 'Weighted Average',
}

function StatusBadge({ active }) {
  return (
    <span style={{
      padding: '4px 12px', borderRadius: 20,
      fontSize: 12, fontWeight: 600,
      background: active ? '#e6fff5' : '#f1f5f9',
      color: active ? '#0a9e6e' : '#475569',
      display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{
        width: 7, height: 7, borderRadius: '50%',
        background: active ? '#0fc878' : '#94a3b8',
        flexShrink: 0,
      }} />
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

function TypeBadge({ type }) {
  const colors = {
    RAW_MATERIAL: { bg: '#eff6ff', color: '#2563eb' },
    SEMI_FINISHED: { bg: '#fffbe6', color: '#c8860a' },
    FINISHED: { bg: '#e6fff5', color: '#0a9e6e' },
    CONSUMABLE: { bg: '#f1f5f9', color: '#475569' },
    SPARE: { bg: '#fef2f2', color: '#dc2626' },
    ASSEMBLY: { bg: '#f3e8ff', color: '#7c3aed' },
  }
  const s = colors[type] || { bg: '#f1f5f9', color: '#475569' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '4px 12px', borderRadius: 12,
      fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5,
    }}>
      {ITEM_TYPE_LABELS[type] || type}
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

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', padding: '4px 0' }}>
      <span style={{ minWidth: 140, color: '#6b7280', fontSize: 13, fontWeight: 500 }}>{label} :</span>
      <span style={{ color: '#111827', fontSize: 13.5, fontWeight: 500 }}>{value || '—'}</span>
    </div>
  )
}

export default function ItemMasterDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({})
  const [stockSummary, setStockSummary] = useState(null)

  const fetchItem = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`/inventory/items/${id}/`)
      setItem(res.data)
      setForm(res.data)
      setStockSummary(res.data.stock_summary || null)
    } catch (err) {
      console.error('Error fetching item:', err)
      setError('Could not load inventory item.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchItem()
  }, [fetchItem])

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.patch(`/inventory/items/${id}/`, form)
      await fetchItem()
      setIsEditing(false)
    } catch (err) {
      console.error('Error saving item:', err)
      alert(err.response?.data?.detail || 'Failed to save.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async () => {
    setSaving(true)
    try {
      await api.patch(`/inventory/items/${id}/`, { is_active: !form.is_active })
      await fetchItem()
    } catch (err) {
      console.error('Error toggling status:', err)
      alert('Failed to update status.')
    } finally {
      setSaving(false)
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

  if (error || !item) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
        {error || 'Item not found.'}
      </div>
    )
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        input, select, textarea { font-family:${FONT} !important; }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-outline:hover { background:#f1f5f9 !important; }
        .btn-success:hover { background:#15803d !important; }
      `}</style>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => navigate(`/${role}/inventory/items`)}
              className="btn-outline"
              style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            >
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>
                  {item.item_code}
                </h1>
                <StatusBadge active={item.is_active} />
                <TypeBadge type={item.item_type} />
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 14, color: '#6b7280' }}>
                {item.name}
                {item.category && <> · {item.category}</>}
                {item.sub_category && <> / {item.sub_category}</>}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {isManager && (
              <>
                <button className="btn-outline" style={btnOutline} onClick={handleToggleActive} disabled={saving}>
                  {item.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <button className="btn-primary" style={btnPrimary} onClick={() => setIsEditing(true)}>
                  <Icon d={ic.edit} size={14} color="#fff" /> Edit
                </button>
              </>
            )}
          </div>
        </div>

        {/* ── STOCK SUMMARY CARDS ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 18 }}>
          {[
            ['On Hand', stockSummary?.on_hand || 0, '#16a34a'],
            ['Reserved', stockSummary?.reserved || 0, '#f59e0b'],
            ['Available', stockSummary?.available || 0, stockSummary?.available > 0 ? '#16a34a' : '#dc2626'],
          ].map(([label, value, color]) => (
            <div key={label} style={card}>
              <p style={{ margin: 0, fontSize: 12, color: '#64748b', fontWeight: 500 }}>{label}</p>
              <h2 style={{ margin: '4px 0 0', fontSize: 28, fontWeight: 700, color }}>{fmt(value)} {item.uom}</h2>
            </div>
          ))}
        </div>

        {/* ── DETAILS ── */}
        <div style={card}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>
            Item Details
          </h3>

          {isEditing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label style={labelBase}>Name *</label>
                  <input
                    value={form.name || ''}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    style={inputBase}
                  />
                </div>
                <div>
                  <label style={labelBase}>Item Type *</label>
                  <select
                    value={form.item_type || ''}
                    onChange={e => setForm({ ...form, item_type: e.target.value })}
                    style={inputBase}
                  >
                    {Object.entries(ITEM_TYPE_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelBase}>UOM *</label>
                  <input
                    value={form.uom || ''}
                    onChange={e => setForm({ ...form, uom: e.target.value })}
                    style={inputBase}
                    placeholder="e.g. NOS, KG, MTR"
                  />
                </div>
                <div>
                  <label style={labelBase}>Category</label>
                  <input
                    value={form.category || ''}
                    onChange={e => setForm({ ...form, category: e.target.value })}
                    style={inputBase}
                  />
                </div>
                <div>
                  <label style={labelBase}>Sub Category</label>
                  <input
                    value={form.sub_category || ''}
                    onChange={e => setForm({ ...form, sub_category: e.target.value })}
                    style={inputBase}
                  />
                </div>
                <div>
                  <label style={labelBase}>HSN Code</label>
                  <input
                    value={form.hsn_code || ''}
                    onChange={e => setForm({ ...form, hsn_code: e.target.value })}
                    style={inputBase}
                  />
                </div>
                <div>
                  <label style={labelBase}>Valuation Method</label>
                  <select
                    value={form.valuation_method || 'FIFO'}
                    onChange={e => setForm({ ...form, valuation_method: e.target.value })}
                    style={inputBase}
                  >
                    {Object.entries(VALUATION_METHODS).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelBase}>Tax %</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.tax_percent || 18}
                    onChange={e => setForm({ ...form, tax_percent: parseFloat(e.target.value) || 0 })}
                    style={inputBase}
                  />
                </div>
                <div>
                  <label style={labelBase}>Standard Cost</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.standard_cost || 0}
                    onChange={e => setForm({ ...form, standard_cost: parseFloat(e.target.value) || 0 })}
                    style={inputBase}
                  />
                </div>
                <div>
                  <label style={labelBase}>Reorder Level</label>
                  <input
                    type="number"
                    step="0.001"
                    value={form.reorder_level || 0}
                    onChange={e => setForm({ ...form, reorder_level: parseFloat(e.target.value) || 0 })}
                    style={inputBase}
                  />
                </div>
              </div>

              <div>
                <label style={labelBase}>Description</label>
                <textarea
                  value={form.description || ''}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  style={{ ...inputBase, height: 80, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                <button className="btn-success" style={btnSuccess} disabled={saving} onClick={handleSave}>
                  <Icon d={ic.save} size={14} color="#fff" /> Save Changes
                </button>
                <button className="btn-outline" style={btnOutline} onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <InfoRow label="Item Code" value={item.item_code} />
                <InfoRow label="Name" value={item.name} />
                <InfoRow label="Description" value={item.description || '—'} />
                <InfoRow label="Type" value={ITEM_TYPE_LABELS[item.item_type] || item.item_type} />
                <InfoRow label="Category" value={item.category || '—'} />
                <InfoRow label="Sub Category" value={item.sub_category || '—'} />
              </div>
              <div>
                <InfoRow label="UOM" value={item.uom} />
                <InfoRow label="Valuation Method" value={VALUATION_METHODS[item.valuation_method] || item.valuation_method} />
                <InfoRow label="Standard Cost" value={`₹${fmt(item.standard_cost)}`} />
                <InfoRow label="Tax %" value={`${item.tax_percent}%`} />
                <InfoRow label="HSN Code" value={item.hsn_code || '—'} />
                <InfoRow label="Reorder Level" value={`${fmt(item.reorder_level)} ${item.uom}`} />
                <InfoRow label="Status" value={item.is_active ? 'Active' : 'Inactive'} />
              </div>
            </div>
          )}
        </div>

        {/* ── ENGINEERING LINK ── */}
        {item.engineering_item && (
          <div style={{ ...card, marginTop: 16, background: '#f0f7ff', borderColor: ACCENT }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Icon d={ic.link} size={18} color={ACCENT} />
              <span style={{ fontSize: 13.5, color: '#374151' }}>
                Linked to Engineering Item:
                <button
                  onClick={() => navigate(`/${role}/engineering/items/${item.engineering_item.id}`)}
                  style={{ background: 'none', border: 'none', color: ACCENT, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline', marginLeft: 4 }}
                >
                  {item.engineering_item.item_code} — {item.engineering_item.name}
                </button>
              </span>
            </div>
          </div>
        )}

        {/* ── PRODUCT LINK ── */}
        {item.product && (
          <div style={{ ...card, marginTop: 16, background: '#f0f7ff', borderColor: ACCENT }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Icon d={ic.layers} size={18} color={ACCENT} />
              <span style={{ fontSize: 13.5, color: '#374151' }}>
                Linked to Product: <strong>{item.product.name}</strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}