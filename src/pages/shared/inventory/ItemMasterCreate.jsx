// pages/shared/inventory/ItemMasterCreate.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', -apple-system, sans-serif"

const ITEM_TYPES = [
  { value: 'RAW_MATERIAL', label: 'Raw Material' },
  { value: 'SEMI_FINISHED', label: 'Semi-Finished' },
  { value: 'FINISHED', label: 'Finished Good' },
  { value: 'CONSUMABLE', label: 'Consumable' },
  { value: 'SPARE', label: 'Spare Part' },
  { value: 'ASSEMBLY', label: 'Assembly / Sub-Assembly' },
]

const VALUATION_METHODS = [
  { value: 'FIFO', label: 'First In First Out (FIFO)' },
  { value: 'WEIGHTED_AVG', label: 'Weighted Average' },
]

const COMMON_UOMS = ['NOS', 'KG', 'MTR', 'PCS', 'SET', 'LTR', 'PKT', 'BOX', 'ROLL']

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  box: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  x: 'M18 6L6 18M6 6l12 12',
}

const cardStyle = {
  background: '#fff',
  border: `1px solid ${BORDER}`,
  borderRadius: 14,
  padding: '24px',
  boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
  marginBottom: 20,
}

const inputStyle = {
  width: '100%',
  padding: '10px 14px',
  border: `1.5px solid ${BORDER}`,
  borderRadius: 8,
  fontSize: 13.5,
  fontFamily: FONT,
  color: '#111827',
  background: '#fff',
  boxSizing: 'border-box',
  outline: 'none',
  transition: 'border-color 0.15s, box-shadow 0.15s',
}

const labelStyle = {
  fontSize: 11,
  fontWeight: 600,
  color: '#64748b',
  letterSpacing: '.05em',
  textTransform: 'uppercase',
  display: 'block',
  marginBottom: 6,
}

export default function ItemMasterCreate({ role = 'employee', onClose, onSuccess }) {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    description: '',
    item_type: 'RAW_MATERIAL',
    category: '',
    sub_category: '',
    uom: 'NOS',
    secondary_uom: '',
    conversion_factor: '',
    hsn_code: '',
    tax_percent: 18,
    standard_cost: 0,
    valuation_method: 'FIFO',
    min_stock_level: 0,
    max_stock_level: 0,
    reorder_level: 0,
    reorder_qty: 0,
    is_batch_tracked: true,
    is_serial_tracked: false,
    drawing_number: '',
    revision_number: '',
    is_active: true,
  })

  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState(null)

  const handleChange = (field, val) => {
    setForm(prev => ({ ...prev, [field]: val }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }))
    }
  }

  const validate = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Item name is required'
    if (!form.uom.trim()) errs.uom = 'Unit of measure is required'
    if (form.tax_percent < 0 || form.tax_percent > 100) errs.tax_percent = 'Tax % must be between 0 and 100'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSaving(true)
    setServerError(null)

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      item_type: form.item_type,
      category: form.category.trim(),
      sub_category: form.sub_category.trim(),
      uom: form.uom.trim().toUpperCase(),
      secondary_uom: form.secondary_uom ? form.secondary_uom.trim().toUpperCase() : '',
      conversion_factor: form.conversion_factor ? parseFloat(form.conversion_factor) : null,
      hsn_code: form.hsn_code.trim(),
      tax_percent: parseFloat(form.tax_percent) || 0,
      standard_cost: parseFloat(form.standard_cost) || 0,
      valuation_method: form.valuation_method,
      min_stock_level: parseFloat(form.min_stock_level) || 0,
      max_stock_level: parseFloat(form.max_stock_level) || 0,
      reorder_level: parseFloat(form.reorder_level) || 0,
      reorder_qty: parseFloat(form.reorder_qty) || 0,
      is_batch_tracked: !!form.is_batch_tracked,
      is_serial_tracked: !!form.is_serial_tracked,
      drawing_number: form.drawing_number.trim(),
      revision_number: form.revision_number.trim(),
      is_active: !!form.is_active,
    }

    try {
      const res = await api.post('/inventory/items/', payload)
      if (onSuccess) {
        onSuccess(res.data)
      } else {
        navigate(`/${role}/inventory/items/${res.data.id}`)
      }
    } catch (err) {
      console.error('Failed to create item:', err)
      const data = err.response?.data
      if (typeof data === 'object' && data !== null) {
        setServerError(Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | '))
      } else {
        setServerError(data?.detail || 'Failed to create item master record.')
      }
    } finally {
      setSaving(false)
    }
  }

  const styles = (
    <style>{`
      input:focus, select:focus, textarea:focus {
        border-color: ${PRIMARY} !important;
        box-shadow: 0 0 0 3px rgba(18,44,65,0.08) !important;
      }
    `}</style>
  );

  const formContent = (
    <div>
      {serverError && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10,
          padding: '12px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10,
          color: '#991b1b', fontSize: 13, fontWeight: 500,
        }}>
          <Icon d={ic.alertCircle} size={18} color="#dc2626" />
          <div>{serverError}</div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
          {/* Section 1: General Info */}
          <div style={cardStyle}>
            <h2 style={{ margin: '0 0 18px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
              General Information
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>Item Name *</label>
                <input
                  style={{ ...inputStyle, borderColor: errors.name ? '#dc2626' : BORDER }}
                  placeholder="e.g. Stainless Steel Seamless Pipe 25mm"
                  value={form.name}
                  onChange={e => handleChange('name', e.target.value)}
                />
                {errors.name && <span style={{ color: '#dc2626', fontSize: 11, marginTop: 4, display: 'block' }}>{errors.name}</span>}
              </div>

              <div>
                <label style={labelStyle}>Item Type *</label>
                <select
                  style={inputStyle}
                  value={form.item_type}
                  onChange={e => handleChange('item_type', e.target.value)}
                >
                  {ITEM_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>Category (AVL Mapping)</label>
                <input
                  style={inputStyle}
                  placeholder="e.g. Piping, Electrical, Valves"
                  value={form.category}
                  onChange={e => handleChange('category', e.target.value)}
                />
              </div>

              <div>
                <label style={labelStyle}>Sub-Category</label>
                <input
                  style={inputStyle}
                  placeholder="e.g. SS316, Instrumentation"
                  value={form.sub_category}
                  onChange={e => handleChange('sub_category', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Description & Specifications</label>
              <textarea
                style={{ ...inputStyle, height: 75, resize: 'vertical' }}
                placeholder="Detailed specifications, manufacturer grade, or usage notes..."
                value={form.description}
                onChange={e => handleChange('description', e.target.value)}
              />
            </div>
          </div>

          {/* Section 2: Units of Measure & Costing */}
          <div style={cardStyle}>
            <h2 style={{ margin: '0 0 18px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
              Units of Measure & Valuation
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>Primary UOM *</label>
                <input
                  list="common-uoms"
                  style={{ ...inputStyle, borderColor: errors.uom ? '#dc2626' : BORDER }}
                  placeholder="e.g. NOS, KG, MTR"
                  value={form.uom}
                  onChange={e => handleChange('uom', e.target.value)}
                />
                <datalist id="common-uoms">
                  {COMMON_UOMS.map(u => <option key={u} value={u} />)}
                </datalist>
                {errors.uom && <span style={{ color: '#dc2626', fontSize: 11, marginTop: 4, display: 'block' }}>{errors.uom}</span>}
              </div>

              <div>
                <label style={labelStyle}>Secondary UOM (Optional)</label>
                <input
                  style={inputStyle}
                  placeholder="e.g. BOX, ROLL"
                  value={form.secondary_uom}
                  onChange={e => handleChange('secondary_uom', e.target.value)}
                />
              </div>

              <div>
                <label style={labelStyle}>Conversion Factor</label>
                <input
                  type="number"
                  step="0.0001"
                  style={inputStyle}
                  placeholder="e.g. 50 (1 BOX = 50 NOS)"
                  value={form.conversion_factor}
                  onChange={e => handleChange('conversion_factor', e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={labelStyle}>Valuation Method</label>
                <select
                  style={inputStyle}
                  value={form.valuation_method}
                  onChange={e => handleChange('valuation_method', e.target.value)}
                >
                  {VALUATION_METHODS.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Standard Cost (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  style={inputStyle}
                  placeholder="0.00"
                  value={form.standard_cost}
                  onChange={e => handleChange('standard_cost', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Tax & Reorder Stock Controls */}
          <div style={cardStyle}>
            <h2 style={{ margin: '0 0 18px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
              Tax & Stock Reorder Controls
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>HSN Code</label>
                <input
                  style={inputStyle}
                  placeholder="e.g. 730411"
                  value={form.hsn_code}
                  onChange={e => handleChange('hsn_code', e.target.value)}
                />
              </div>

              <div>
                <label style={labelStyle}>Tax Percent (%)</label>
                <input
                  type="number"
                  step="0.01"
                  style={inputStyle}
                  placeholder="18"
                  value={form.tax_percent}
                  onChange={e => handleChange('tax_percent', e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
              <div>
                <label style={labelStyle}>Min Stock Level</label>
                <input
                  type="number"
                  step="0.001"
                  style={inputStyle}
                  placeholder="0"
                  value={form.min_stock_level}
                  onChange={e => handleChange('min_stock_level', e.target.value)}
                />
              </div>

              <div>
                <label style={labelStyle}>Max Stock Level</label>
                <input
                  type="number"
                  step="0.001"
                  style={inputStyle}
                  placeholder="0"
                  value={form.max_stock_level}
                  onChange={e => handleChange('max_stock_level', e.target.value)}
                />
              </div>

              <div>
                <label style={labelStyle}>Reorder Level</label>
                <input
                  type="number"
                  step="0.001"
                  style={inputStyle}
                  placeholder="0"
                  value={form.reorder_level}
                  onChange={e => handleChange('reorder_level', e.target.value)}
                />
              </div>

              <div>
                <label style={labelStyle}>Reorder Quantity</label>
                <input
                  type="number"
                  step="0.001"
                  style={inputStyle}
                  placeholder="0"
                  value={form.reorder_qty}
                  onChange={e => handleChange('reorder_qty', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Section 4: Engineering & Tracking */}
          <div style={cardStyle}>
            <h2 style={{ margin: '0 0 18px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
              Tracking & Engineering Specifications
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>Drawing Number (Optional)</label>
                <input
                  style={inputStyle}
                  placeholder="e.g. DRG-SWAS-001"
                  value={form.drawing_number}
                  onChange={e => handleChange('drawing_number', e.target.value)}
                />
              </div>

              <div>
                <label style={labelStyle}>Revision Number (Optional)</label>
                <input
                  style={inputStyle}
                  placeholder="e.g. Rev A"
                  value={form.revision_number}
                  onChange={e => handleChange('revision_number', e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 32, paddingTop: 6 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5, color: '#1e293b' }}>
                <input
                  type="checkbox"
                  checked={form.is_batch_tracked}
                  onChange={e => handleChange('is_batch_tracked', e.target.checked)}
                  style={{ width: 17, height: 17, accentColor: PRIMARY, cursor: 'pointer' }}
                />
                Batch / Lot Number Tracked
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5, color: '#1e293b' }}>
                <input
                  type="checkbox"
                  checked={form.is_serial_tracked}
                  onChange={e => handleChange('is_serial_tracked', e.target.checked)}
                  style={{ width: 17, height: 17, accentColor: PRIMARY, cursor: 'pointer' }}
                />
                Serial Number Tracked
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5, color: '#1e293b' }}>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={e => handleChange('is_active', e.target.checked)}
                  style={{ width: 17, height: 17, accentColor: PRIMARY, cursor: 'pointer' }}
                />
                Active in Catalog
              </label>
            </div>
          </div>

          {/* Bottom Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button
              type="button"
              onClick={() => (onClose ? onClose() : navigate(`/${role}/inventory/items`))}
              style={{
                border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151',
                padding: '10px 22px', borderRadius: 8, fontSize: 13.5, fontWeight: 600, cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                background: PRIMARY, color: '#fff', border: 'none', padding: '10px 28px',
                borderRadius: 8, fontSize: 13.5, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer',
                display: 'inline-flex', alignItems: 'center', gap: 7, opacity: saving ? 0.7 : 1,
              }}
            >
              <Icon d={ic.save} size={15} color="#fff" />
              {saving ? 'Creating Item...' : 'Create Item'}
            </button>
          </div>
        </form>
      </div>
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
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>New Item Master</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Define a new catalog item for procurement, warehousing, and inventory tracking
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
    );
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      {styles}
      <div style={{ maxWidth: 1040, margin: '0 auto', padding: '28px 24px 80px' }}>
        {/* Back Link */}
        <button
          onClick={() => navigate(`/${role}/inventory/items`)}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', gap: 6,
            color: '#64748b', fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 18,
          }}
        >
          <Icon d={ic.arrowLeft} size={15} color="#64748b" /> Back to Item Master
        </button>

        {/* Title Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: PRIMARY }}>New Item Master</h1>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: '#64748b' }}>
              Define a new catalog item for procurement, warehousing, and inventory tracking
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={() => navigate(`/${role}/inventory/items`)}
              style={{
                border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151',
                padding: '9px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              style={{
                background: PRIMARY, color: '#fff', border: 'none', padding: '9px 22px',
                borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer',
                display: 'inline-flex', alignItems: 'center', gap: 7, opacity: saving ? 0.7 : 1,
              }}
            >
              <Icon d={ic.save} size={15} color="#fff" />
              {saving ? 'Creating...' : 'Save Item'}
            </button>
          </div>
        </div>

        {formContent}
      </div>
    </div>
  );
}
