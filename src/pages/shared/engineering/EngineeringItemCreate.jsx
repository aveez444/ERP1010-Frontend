// pages/shared/engineering/EngineeringItemCreate.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', -apple-system, sans-serif"

const CLASS_OPTIONS = [
  {
    value: 'A',
    label: 'Class A',
    subtitle: 'High Value (70-80% spend)',
    desc: 'Critical assemblies, expensive instruments & long-lead items',
    color: '#dc2626',
    bg: '#fef2f2',
    border: '#fecaca',
  },
  {
    value: 'B',
    label: 'Class B',
    subtitle: 'Medium Value (15-20% spend)',
    desc: 'Standard mechanical & electrical components, sub-assemblies',
    color: '#d97706',
    bg: '#fffbe6',
    border: '#fef08a',
  },
  {
    value: 'C',
    label: 'Class C',
    subtitle: 'Low Value / Consumables (<5% spend)',
    desc: 'Fasteners, hardware, o-rings, wiring accessories, consumables',
    color: '#059669',
    bg: '#ecfdf5',
    border: '#a7f3d0',
  },
]

const COMMON_UOMS = ['NOS', 'SET', 'MTR', 'KG', 'PCS', 'LTR', 'PKT']

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  info: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  check: 'M20 6L9 17l-5-5',
  layers: 'M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
  tag: 'M7 7h.01M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z',
  tool: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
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
  padding: '10px 13px',
  border: `1.5px solid ${BORDER}`,
  borderRadius: 8,
  fontSize: 13.5,
  fontFamily: FONT,
  color: '#111827',
  background: '#fff',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s, box-shadow 0.15s',
}

const labelStyle = {
  fontSize: 11.5,
  fontWeight: 600,
  color: '#4b5563',
  letterSpacing: '.03em',
  textTransform: 'uppercase',
  display: 'block',
  marginBottom: 6,
}

export default function EngineeringItemCreate({ role = 'manager' }) {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    description: '',
    item_class: 'B',
    category: '',
    sub_category: '',
    uom: 'NOS',
    drawing_number: '',
    specification: '',
    make: '',
    model: '',
    manufacturer_part_number: '',
    customer_part_number: '',
    is_active: true,
  })

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [touched, setTouched] = useState({})

  const handleChange = (field, val) => {
    setForm(p => ({ ...p, [field]: val }))
    if (error) setError(null)
  }

  const handleBlur = (field) => {
    setTouched(p => ({ ...p, [field]: true }))
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    setTouched({ name: true, uom: true })

    if (!form.name.trim()) {
      setError('Item Name is required.')
      return
    }
    if (!form.uom.trim()) {
      setError('Unit of Measure (UOM) is required.')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const res = await api.post('/engineering/items/', form)
      navigate(`/${role}/engineering/items/${res.data.id}`)
    } catch (err) {
      console.error('Item creation failed:', err)
      const data = err.response?.data
      if (typeof data === 'string') {
        setError(data)
      } else if (data?.detail) {
        setError(data.detail)
      } else if (typeof data === 'object') {
        const firstKey = Object.keys(data)[0]
        const firstVal = data[firstKey]
        const msg = Array.isArray(firstVal) ? firstVal[0] : firstVal
        setError(`${firstKey}: ${msg}`)
      } else {
        setError('Failed to create item. Please check your inputs and try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        input:focus, select:focus, textarea:focus {
          outline: none;
          border-color: ${ACCENT} !important;
          box-shadow: 0 0 0 3px ${ACCENT}18 !important;
        }
        input, select, textarea { font-family: ${FONT} !important; }
        .btn-primary:hover { background: #1a3f5c !important; }
        .btn-outline:hover { background: #f1f5f9 !important; }
        .class-card { transition: all 0.15s ease; cursor: pointer; }
        .class-card:hover { transform: translateY(-1px); }
        .uom-chip:hover { border-color: ${ACCENT} !important; color: ${ACCENT} !important; }
      `}</style>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 20px 80px' }}>

        {/* BREADCRUMB & HEADER */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: '#64748b', marginBottom: 12 }}>
            <span style={{ cursor: 'pointer', color: '#1e293b', fontWeight: 500 }} onClick={() => navigate(`/${role}/engineering/items/list`)}>
              Engineering Items
            </span>
            <span>/</span>
            <span style={{ color: ACCENT, fontWeight: 600 }}>Create New Item</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button
                type="button"
                onClick={() => navigate(`/${role}/engineering/items/list`)}
                className="btn-outline"
                style={{
                  border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151',
                  width: 38, height: 38, borderRadius: 10, display: 'inline-flex',
                  alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                }}
                title="Back to Items List"
              >
                <Icon d={ic.arrowLeft} size={18} color="#475569" />
              </button>
              <div>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.02em' }}>
                  Create Engineering Item
                </h1>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: '#64748b' }}>
                  Register a new item master, drawing specifications, and classification
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn-outline"
                onClick={() => navigate(`/${role}/engineering/items/list`)}
                style={{
                  border: `1.5px solid ${BORDER}`, background: '#fff', color: '#475569',
                  padding: '9px 18px', borderRadius: 9, fontSize: 13, fontWeight: 600,
                  cursor: 'pointer', fontFamily: FONT,
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={saving}
                onClick={handleSubmit}
                style={{
                  background: PRIMARY, color: '#fff', border: 'none', padding: '9px 22px',
                  borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer',
                  fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 8,
                  opacity: saving ? 0.75 : 1, boxShadow: '0 2px 8px rgba(18,44,65,0.18)',
                }}
              >
                <Icon d={ic.save} size={15} color="#fff" />
                {saving ? 'Saving...' : 'Save Item'}
              </button>
            </div>
          </div>
        </div>

        {/* ERROR BANNER */}
        {error && (
          <div style={{
            display: 'flex', alignItems: 'flex-start', gap: 12, padding: '14px 18px',
            background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12,
            color: '#b91c1c', fontSize: 13.5, marginBottom: 22,
          }}>
            <Icon d={ic.alertCircle} size={18} color="#dc2626" />
            <div style={{ flex: 1 }}>
              <strong style={{ display: 'block', marginBottom: 2 }}>Item creation failed</strong>
              <span>{error}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>

          {/* 1. BASIC INFORMATION CARD */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18, borderBottom: `1px solid ${BORDER}`, paddingBottom: 12 }}>
              <Icon d={ic.tag} size={18} color={PRIMARY} />
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>
                Basic Item Information
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 18, marginBottom: 16 }}>
              {/* Item Name */}
              <div>
                <label style={labelStyle}>
                  Item Name <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  value={form.name}
                  onChange={e => handleChange('name', e.target.value)}
                  onBlur={() => handleBlur('name')}
                  placeholder="e.g. Ultrasonic Flow Meter 50mm"
                  style={{
                    ...inputStyle,
                    borderColor: touched.name && !form.name.trim() ? '#f87171' : BORDER,
                  }}
                  autoFocus
                />
                {touched.name && !form.name.trim() && (
                  <span style={{ fontSize: 11.5, color: '#dc2626', marginTop: 4, display: 'block' }}>
                    Item Name is required.
                  </span>
                )}
              </div>

              {/* UOM */}
              <div>
                <label style={labelStyle}>
                  Unit of Measure (UOM) <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  value={form.uom}
                  onChange={e => handleChange('uom', e.target.value.toUpperCase())}
                  onBlur={() => handleBlur('uom')}
                  placeholder="e.g. NOS"
                  style={{
                    ...inputStyle,
                    borderColor: touched.uom && !form.uom.trim() ? '#f87171' : BORDER,
                  }}
                />
                {/* Common UOM Chips */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                  {COMMON_UOMS.map(u => (
                    <button
                      key={u}
                      type="button"
                      className="uom-chip"
                      onClick={() => handleChange('uom', u)}
                      style={{
                        padding: '2px 8px', fontSize: 11, fontWeight: 600, borderRadius: 6,
                        border: `1px solid ${form.uom === u ? ACCENT : '#e2e8f0'}`,
                        background: form.uom === u ? `${ACCENT}12` : '#fff',
                        color: form.uom === u ? ACCENT : '#64748b', cursor: 'pointer',
                      }}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Category & Subcategory */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>Category</label>
                <input
                  value={form.category}
                  onChange={e => handleChange('category', e.target.value)}
                  placeholder="e.g. Instrumentation, Mechanical, Electrical"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Sub Category</label>
                <input
                  value={form.sub_category}
                  onChange={e => handleChange('sub_category', e.target.value)}
                  placeholder="e.g. Pressure, Temperature, Flow"
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label style={labelStyle}>Description / Functional Purpose</label>
              <textarea
                value={form.description}
                onChange={e => handleChange('description', e.target.value)}
                placeholder="Comprehensive description of the item, application, and operating requirements..."
                style={{ ...inputStyle, minHeight: 70, resize: 'vertical' }}
              />
            </div>
          </div>

          {/* 2. ABC CLASSIFICATION CARD */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, borderBottom: `1px solid ${BORDER}`, paddingBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon d={ic.layers} size={18} color={PRIMARY} />
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>
                  ABC Spend Classification
                </h2>
              </div>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Governs inventory control strictness & review cycles
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
              {CLASS_OPTIONS.map(opt => {
                const isSelected = form.item_class === opt.value
                return (
                  <div
                    key={opt.value}
                    className="class-card"
                    onClick={() => handleChange('item_class', opt.value)}
                    style={{
                      border: `1.5px solid ${isSelected ? opt.color : BORDER}`,
                      background: isSelected ? opt.bg : '#fff',
                      borderRadius: 12,
                      padding: '14px 16px',
                      cursor: 'pointer',
                      position: 'relative',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{
                        fontSize: 13.5, fontWeight: 700, color: isSelected ? opt.color : '#1e293b',
                      }}>
                        {opt.label}
                      </span>
                      {isSelected && (
                        <span style={{
                          width: 18, height: 18, borderRadius: '50%', background: opt.color,
                          color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <Icon d={ic.check} size={12} color="#fff" />
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: opt.color, marginBottom: 4 }}>
                      {opt.subtitle}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4 }}>
                      {opt.desc}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 3. DRAWING & TECHNICAL SPECIFICATIONS */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, borderBottom: `1px solid ${BORDER}`, paddingBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon d={ic.tool} size={18} color={PRIMARY} />
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>
                  Engineering Drawing & Technical Specs
                </h2>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Engineering Drawing Number</label>
              <input
                value={form.drawing_number}
                onChange={e => handleChange('drawing_number', e.target.value)}
                placeholder="e.g. DWG-INST-2026-0042"
                style={inputStyle}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 12, color: '#64748b' }}>
                <Icon d={ic.info} size={14} color="#3b82f6" />
                <span>
                  Specifying a drawing number will automatically initialize <strong>Rev A</strong> for this item.
                </span>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Technical Specifications & Standards</label>
              <textarea
                value={form.specification}
                onChange={e => handleChange('specification', e.target.value)}
                placeholder="List technical parameters, material grades (e.g. SS316L), pressure ratings, tolerances, and compliance standards (e.g. ISO 9001, CE)..."
                style={{ ...inputStyle, minHeight: 90, resize: 'vertical' }}
              />
            </div>
          </div>

          {/* 4. MAKE, MODEL & PART NUMBERS */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, borderBottom: `1px solid ${BORDER}`, paddingBottom: 12 }}>
              <Icon d={ic.tag} size={18} color={PRIMARY} />
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>
                Make, Model & Part Identifiers
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>Make / Manufacturer</label>
                <input
                  value={form.make}
                  onChange={e => handleChange('make', e.target.value)}
                  placeholder="e.g. Yokogawa, Endress+Hauser"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Model / Series</label>
                <input
                  value={form.model}
                  onChange={e => handleChange('model', e.target.value)}
                  placeholder="e.g. Promass 83F"
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>Manufacturer Part Number (MPN)</label>
                <input
                  value={form.manufacturer_part_number}
                  onChange={e => handleChange('manufacturer_part_number', e.target.value)}
                  placeholder="Exact part number from vendor datasheet"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Customer Part Number (CPN)</label>
                <input
                  value={form.customer_part_number}
                  onChange={e => handleChange('customer_part_number', e.target.value)}
                  placeholder="Client reference code if customer-furnished"
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${BORDER}` }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={e => handleChange('is_active', e.target.checked)}
                  style={{ width: 17, height: 17, accentColor: PRIMARY, cursor: 'pointer' }}
                />
                <span style={{ fontSize: 13.5, color: '#1f2937', fontWeight: 600 }}>
                  Active in Item Directory
                </span>
              </label>
              <span style={{ display: 'block', fontSize: 12, color: '#6b7280', marginLeft: 27, marginTop: 2 }}>
                Active items are selectable in Bills of Materials and can be linked to Inventory items.
              </span>
            </div>
          </div>

          {/* BOTTOM ACTIONS */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button
              type="button"
              className="btn-outline"
              onClick={() => navigate(`/${role}/engineering/items/list`)}
              style={{
                border: `1.5px solid ${BORDER}`, background: '#fff', color: '#475569',
                padding: '10px 22px', borderRadius: 9, fontSize: 13.5, fontWeight: 600,
                cursor: 'pointer', fontFamily: FONT,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={saving}
              style={{
                background: PRIMARY, color: '#fff', border: 'none', padding: '10px 28px',
                borderRadius: 9, fontSize: 13.5, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer',
                fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 8,
                opacity: saving ? 0.75 : 1, boxShadow: '0 2px 8px rgba(18,44,65,0.2)',
              }}
            >
              <Icon d={ic.save} size={16} color="#fff" />
              {saving ? 'Creating Item...' : 'Create Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}