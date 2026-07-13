// pages/shared/engineering/EngineeringItemCreate.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const CLASS_OPTIONS = [
  { value: 'A', label: 'Class A - High Value' },
  { value: 'B', label: 'Class B - Medium Value' },
  { value: 'C', label: 'Class C - Low Value / Consumables' },
]

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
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

export default function EngineeringItemCreate({ role = 'manager' }) {
  const navigate = useNavigate()
  const isManager = role === 'manager'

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

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError('Name is required.')
      return
    }
    if (!form.uom.trim()) {
      setError('UOM is required.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const res = await api.post('/engineering/items/', form)
      navigate(`/${role}/engineering/items/${res.data.id}`)
    } catch (e) {
      console.error(e)
      const data = e.response?.data
      const msg = data?.detail || data?.name || data?.uom || 'Something went wrong.'
      setError(Array.isArray(msg) ? msg[0] : msg)
    } finally {
      setSaving(false)
    }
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
      `}</style>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* HEADER */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <button
            onClick={() => navigate(`/${role}/engineering/items`)}
            className="btn-outline"
            style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>New Engineering Item</h1>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              Create a new engineering item master
            </p>
          </div>
        </div>

        {/* FORM */}
        <div style={card}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* Left Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelBase}>Item Name *</label>
                <input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Analyzer X40"
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Item Class *</label>
                <select
                  value={form.item_class}
                  onChange={e => setForm({ ...form, item_class: e.target.value })}
                  style={inputBase}
                >
                  {CLASS_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelBase}>UOM *</label>
                <input
                  value={form.uom}
                  onChange={e => setForm({ ...form, uom: e.target.value })}
                  placeholder="e.g. NOS, KG, MTR"
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Category</label>
                <input
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g. Instrumentation, Electrical"
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Sub Category</label>
                <input
                  value={form.sub_category}
                  onChange={e => setForm({ ...form, sub_category: e.target.value })}
                  placeholder="e.g. Pressure, Temperature"
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Drawing Number</label>
                <input
                  value={form.drawing_number}
                  onChange={e => setForm({ ...form, drawing_number: e.target.value })}
                  placeholder="e.g. DRG-001"
                  style={inputBase}
                />
              </div>
            </div>

            {/* Right Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelBase}>Make / Brand</label>
                <input
                  value={form.make}
                  onChange={e => setForm({ ...form, make: e.target.value })}
                  placeholder="e.g. Yokogawa, Siemens"
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Model</label>
                <input
                  value={form.model}
                  onChange={e => setForm({ ...form, model: e.target.value })}
                  placeholder="e.g. X40-2000"
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Manufacturer Part No.</label>
                <input
                  value={form.manufacturer_part_number}
                  onChange={e => setForm({ ...form, manufacturer_part_number: e.target.value })}
                  placeholder="MPN from vendor"
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Customer Part No.</label>
                <input
                  value={form.customer_part_number}
                  onChange={e => setForm({ ...form, customer_part_number: e.target.value })}
                  placeholder="CPN from customer"
                  style={inputBase}
                />
              </div>

              <div style={{ marginTop: 'auto' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <span style={{ fontSize: 13.5, color: '#374151', fontWeight: 500 }}>Active</span>
                </label>
              </div>
            </div>
          </div>

          {/* Description - Full Width */}
          <div style={{ marginTop: 16 }}>
            <label style={labelBase}>Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              placeholder="Detailed description of the item"
              style={{ ...inputBase, height: 80, resize: 'vertical' }}
            />
          </div>

          {/* Specification - Full Width */}
          <div style={{ marginTop: 14 }}>
            <label style={labelBase}>Specification</label>
            <textarea
              value={form.specification}
              onChange={e => setForm({ ...form, specification: e.target.value })}
              placeholder="Technical specifications, tolerances, etc."
              style={{ ...inputBase, height: 100, resize: 'vertical' }}
            />
          </div>

          {/* Error */}
          {error && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '12px 16px', background: '#fef2f2',
              border: '1px solid #fecaca', borderRadius: 10,
              color: '#dc2626', fontSize: 13, marginTop: 16,
            }}>
              <Icon d={ic.alertCircle} size={16} color="#dc2626" />
              {error}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
            <button className="btn-outline" style={btnOutline} onClick={() => navigate(`/${role}/engineering/items`)}>
              Cancel
            </button>
            <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSubmit}>
              {saving ? 'Creating...' : (
                <>
                  <Icon d={ic.save} size={14} color="#fff" /> Create Item
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}