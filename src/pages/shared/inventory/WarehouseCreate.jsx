// pages/shared/inventory/WarehouseCreate.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', -apple-system, sans-serif"

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  warehouse: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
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

export default function WarehouseCreate({ role = 'employee', onClose, onSuccess }) {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    code: '',
    name: '',
    address: '',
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
    if (!form.code.trim()) errs.code = 'Warehouse code is required (e.g. WH-01)'
    if (!form.name.trim()) errs.name = 'Warehouse name is required'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSaving(true)
    setServerError(null)

    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      address: form.address.trim(),
      is_active: !!form.is_active,
    }

    try {
      const res = await api.post('/inventory/warehouses/', payload)
      if (onSuccess) {
        onSuccess(res.data)
      } else {
        navigate(`/${role}/inventory/warehouses/${res.data.id}`)
      }
    } catch (err) {
      console.error('Failed to create warehouse:', err)
      const data = err.response?.data
      if (typeof data === 'object' && data !== null) {
        setServerError(Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | '))
      } else {
        setServerError(data?.detail || 'Failed to create warehouse.')
      }
    } finally {
      setSaving(false)
    }
  }

  const styles = (
    <style>{`
      input:focus, textarea:focus {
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
        <div style={cardStyle}>
          <h2 style={{ margin: '0 0 18px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
            Warehouse Details
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={labelStyle}>Warehouse Code *</label>
              <input
                style={{ ...inputStyle, borderColor: errors.code ? '#dc2626' : BORDER }}
                placeholder="e.g. WH-01, RM-STORE"
                value={form.code}
                onChange={e => handleChange('code', e.target.value)}
              />
              {errors.code && <span style={{ color: '#dc2626', fontSize: 11, marginTop: 4, display: 'block' }}>{errors.code}</span>}
            </div>

            <div>
              <label style={labelStyle}>Warehouse Name *</label>
              <input
                style={{ ...inputStyle, borderColor: errors.name ? '#dc2626' : BORDER }}
                placeholder="e.g. Central Raw Materials & Consumables Store"
                value={form.name}
                onChange={e => handleChange('name', e.target.value)}
              />
              {errors.name && <span style={{ color: '#dc2626', fontSize: 11, marginTop: 4, display: 'block' }}>{errors.name}</span>}
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Physical Address / Location</label>
            <textarea
              style={{ ...inputStyle, height: 85, resize: 'vertical' }}
              placeholder="Building number, floor, gate, or industrial estate address..."
              value={form.address}
              onChange={e => handleChange('address', e.target.value)}
            />
          </div>

          <div style={{ paddingTop: 6 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13.5, color: '#1e293b' }}>
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={e => handleChange('is_active', e.target.checked)}
                style={{ width: 17, height: 17, accentColor: PRIMARY, cursor: 'pointer' }}
              />
              Active Warehouse (Open for stock receipts, issues, and storage locations)
            </label>
          </div>
        </div>

        {/* Bottom Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button
            type="button"
            onClick={() => (onClose ? onClose() : navigate(`/${role}/inventory/warehouses`))}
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
            {saving ? 'Creating Warehouse...' : 'Create Warehouse'}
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
          maxWidth: 780,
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
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>New Warehouse</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Add a physical warehouse, storage yard, or factory store location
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
    <Page>
      {styles}
      <div style={{ maxWidth: 780, margin: '0 auto', padding: '28px 24px 80px' }}>
        {/* Back Link */}
        <button
          onClick={() => navigate(`/${role}/inventory/warehouses`)}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', gap: 6,
            color: '#64748b', fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 18,
          }}
        >
          <Icon d={ic.arrowLeft} size={15} color="#64748b" /> Back to Warehouses
        </button>

        {/* Title Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: PRIMARY }}>New Warehouse</h1></div>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: '#64748b' }}>
              Add a physical warehouse, storage yard, or factory store location
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={() => navigate(`/${role}/inventory/warehouses`)}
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
              {saving ? 'Creating...' : 'Save Warehouse'}
            </button>
          </div>
        </div>

        {formContent}
      </div>
    </Page>
  )
}
