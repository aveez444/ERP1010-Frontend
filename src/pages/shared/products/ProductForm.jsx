// pages/shared/products/ProductForm.jsx
import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from "../../../components/Toast"
import { useAuth } from '../../../auth/AuthContext'

const PRIMARY = '#122C41'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"
const LABEL = '#6b7280'
const TEXT = '#1a1a2e'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  x: 'M18 6L6 18M6 6l12 12',
  check: 'M20 6L9 17l-5-5',
}

export default function ProductForm({ role = 'shared', basePath = '/shared/products' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isManager = user?.role === 'manager'
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  // Reference data
  const [categories, setCategories] = useState([])
  const [productTypes, setProductTypes] = useState([])
  const [units, setUnits] = useState([])

  // Form state
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: null,
    product_type: null,
    unit: null,
    hsn_code: '',
    brand: '',
    make: '',
    barcode: '',
    weight: '',
    default_purchase_price: '',
    default_sale_price: '',
    lead_time_days: '',
    is_mktg_part: true,
    is_eng_part: true,
    is_active: true,
    is_locked: false,
  })

  const [errors, setErrors] = useState({})

  const fetchReferenceData = useCallback(async () => {
    try {
      const [catRes, typeRes, unitRes] = await Promise.all([
        api.get('/products/categories/'),
        api.get('/products/product_types/'),
        api.get('/products/units/'),
      ])
      setCategories(catRes.data || [])
      setProductTypes(typeRes.data || [])
      setUnits(unitRes.data || [])
    } catch (err) {
      console.error('Error fetching reference data:', err)
    }
  }, [])

  const fetchProduct = useCallback(async () => {
    if (!isEdit) return
    try {
      setLoading(true)
      const res = await api.get(`/products/${id}/`)   // was /products/products/${id}/
      const data = res.data
      setForm({
        name: data.name || '',
        description: data.description || '',
        category: data.category || null,
        product_type: data.product_type || null,
        unit: data.unit || null,
        hsn_code: data.hsn_code || '',
        brand: data.brand || '',
        make: data.make || '',
        barcode: data.barcode || '',
        weight: data.weight || '',
        default_purchase_price: data.default_purchase_price || '',
        default_sale_price: data.default_sale_price || '',
        lead_time_days: data.lead_time_days || '',
        is_mktg_part: data.is_mktg_part !== undefined ? data.is_mktg_part : true,
        is_eng_part: data.is_eng_part !== undefined ? data.is_eng_part : true,
        is_active: data.is_active !== undefined ? data.is_active : true,
        is_locked: data.is_locked || false,
      })
    } catch (err) {
      console.error('Error fetching product:', err)
      setToast('Failed to load product details')
    } finally {
      setLoading(false)
    }
  }, [id, isEdit])

  useEffect(() => {
    fetchReferenceData()
    fetchProduct()
  }, [fetchReferenceData, fetchProduct])

  // Redirect if not manager
  useEffect(() => {
    if (!isManager) {
      navigate(basePath)
    }
  }, [isManager, navigate, basePath])

  const setField = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  const validate = () => {
    const newErrors = {}
    if (!form.name.trim()) newErrors.name = 'Product name is required'
    if (!form.is_mktg_part && !form.is_eng_part) {
      newErrors.is_mktg_part = 'Product must be Marketing or Engineering part'
    }
    if (form.default_purchase_price && form.default_sale_price && 
        parseFloat(form.default_sale_price) < parseFloat(form.default_purchase_price)) {
      newErrors.default_sale_price = 'Sale price cannot be less than purchase price'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSaving(true)
    try {
      const payload = {
        ...form,
        weight: form.weight ? parseFloat(form.weight) : null,
        default_purchase_price: form.default_purchase_price ? parseFloat(form.default_purchase_price) : null,
        default_sale_price: form.default_sale_price ? parseFloat(form.default_sale_price) : null,
        lead_time_days: form.lead_time_days ? parseInt(form.lead_time_days) : null,
        category: form.category || null,
        product_type: form.product_type || null,
        unit: form.unit || null,
      }

      let response
      if (isEdit) {
        response = await api.patch(`/products/${id}/`, payload)
        setToast('Product updated successfully!')
      } else {
        response = await api.post('/products/', payload)
        setToast(`Product "${response.data.name}" created successfully!`)
      }
      
      // Navigate to product detail
      navigate(`${basePath}/${response.data.id}`)
    } catch (err) {
      console.error('Save error:', err)
      if (err.response?.data) {
        // Handle field-specific errors
        const fieldErrors = err.response.data
        if (typeof fieldErrors === 'object') {
          setErrors(fieldErrors)
          const firstError = Object.values(fieldErrors)[0]
          setToast(Array.isArray(firstError) ? firstError[0] : 'Validation error')
        } else {
          setToast(fieldErrors.detail || 'Failed to save product')
        }
      } else {
        setToast('Failed to save product')
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px', fontFamily: FONT }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#94a3b8' }}>
          <div style={{ width: 20, height: 20, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          Loading...
        </div>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus, textarea:focus { outline: none; border-color: ${PRIMARY} !important; box-shadow: 0 0 0 3px rgba(18,44,65,0.08); }
      `}</style>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={() => navigate(isEdit ? `${basePath}/${id}` : basePath)}
            style={{ width: 36, height: 36, borderRadius: 9, border: '1.5px solid #e5e7eb', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>
              {isEdit ? `Edit ${form.name || 'Product'}` : 'Add New Product'}
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
              {isEdit ? 'Update product details' : 'Create a new product in the catalog'}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} style={{ background: '#fff', borderRadius: 14, padding: '28px 32px', boxShadow: '0 2px 12px rgba(0,0,0,.06)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          {/* Left Column */}
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: PRIMARY, marginBottom: 16, borderBottom: `1px solid #eef0f4`, paddingBottom: 10 }}>
              Basic Information
            </h3>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                Product Name <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={e => setField('name', e.target.value)}
                placeholder="Enter product name"
                style={inputStyle}
              />
              {errors.name && <p style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.name}</p>}
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={e => setField('description', e.target.value)}
                placeholder="Product description"
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                  Category
                </label>
                <select
                  value={form.category || ''}
                  onChange={e => setField('category', e.target.value || null)}
                  style={inputStyle}
                >
                  <option value="">— Select —</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                  Product Type
                </label>
                <select
                  value={form.product_type || ''}
                  onChange={e => setField('product_type', e.target.value || null)}
                  style={inputStyle}
                >
                  <option value="">— Select —</option>
                  {productTypes.map(pt => (
                    <option key={pt.id} value={pt.id}>{pt.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                Unit of Measure
              </label>
              <select
                value={form.unit || ''}
                onChange={e => setField('unit', e.target.value || null)}
                style={inputStyle}
              >
                <option value="">— Select —</option>
                {units.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                  HSN Code
                </label>
                <input
                  type="text"
                  value={form.hsn_code}
                  onChange={e => setField('hsn_code', e.target.value)}
                  placeholder="HSN code"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                  Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.001"
                  value={form.weight}
                  onChange={e => setField('weight', e.target.value)}
                  placeholder="Weight in kg"
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                  Brand
                </label>
                <input
                  type="text"
                  value={form.brand}
                  onChange={e => setField('brand', e.target.value)}
                  placeholder="Brand name"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                  Make
                </label>
                <input
                  type="text"
                  value={form.make}
                  onChange={e => setField('make', e.target.value)}
                  placeholder="Make/Model"
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                Barcode
              </label>
              <input
                type="text"
                value={form.barcode}
                onChange={e => setField('barcode', e.target.value)}
                placeholder="Barcode/UPC"
                style={inputStyle}
              />
            </div>
          </div>

          {/* Right Column */}
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: PRIMARY, marginBottom: 16, borderBottom: `1px solid #eef0f4`, paddingBottom: 10 }}>
              Pricing & Classification
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                  Purchase Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={form.default_purchase_price}
                  onChange={e => setField('default_purchase_price', e.target.value)}
                  placeholder="Purchase price"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                  Sale Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={form.default_sale_price}
                  onChange={e => setField('default_sale_price', e.target.value)}
                  placeholder="Sale price"
                  style={inputStyle}
                />
                {errors.default_sale_price && <p style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.default_sale_price}</p>}
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>
                Lead Time (days)
              </label>
              <input
                type="number"
                value={form.lead_time_days}
                onChange={e => setField('lead_time_days', e.target.value)}
                placeholder="Lead time in days"
                style={inputStyle}
              />
            </div>

            <h3 style={{ fontSize: 14, fontWeight: 700, color: PRIMARY, marginBottom: 16, borderBottom: `1px solid #eef0f4`, paddingBottom: 10, marginTop: 24 }}>
              Classification
            </h3>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.is_mktg_part}
                  onChange={e => setField('is_mktg_part', e.target.checked)}
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
                <span style={{ fontSize: 13, fontWeight: 500 }}>Marketing Part</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginTop: 8 }}>
                <input
                  type="checkbox"
                  checked={form.is_eng_part}
                  onChange={e => setField('is_eng_part', e.target.checked)}
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
                <span style={{ fontSize: 13, fontWeight: 500 }}>Engineering Part</span>
              </label>
              {errors.is_mktg_part && <p style={{ color: '#ef4444', fontSize: 12, marginTop: 4 }}>{errors.is_mktg_part}</p>}
            </div>

            <h3 style={{ fontSize: 14, fontWeight: 700, color: PRIMARY, marginBottom: 16, borderBottom: `1px solid #eef0f4`, paddingBottom: 10, marginTop: 24 }}>
              Status
            </h3>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={e => setField('is_active', e.target.checked)}
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
                <span style={{ fontSize: 13, fontWeight: 500 }}>Active</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginTop: 8 }}>
                <input
                  type="checkbox"
                  checked={form.is_locked}
                  onChange={e => setField('is_locked', e.target.checked)}
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
                <span style={{ fontSize: 13, fontWeight: 500 }}>Locked (prevents edits)</span>
              </label>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', borderTop: `1px solid #eef0f4`, paddingTop: 20, marginTop: 8 }}>
          <button
            type="button"
            onClick={() => navigate(isEdit ? `${basePath}/${id}` : basePath)}
            style={outlineBtn}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{ ...primaryBtn, opacity: saving ? 0.7 : 1, cursor: saving ? 'not-allowed' : 'pointer' }}
          >
            {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
          </button>
        </div>
      </form>
    </div>
  )
}

const inputStyle = {
  width: '100%',
  padding: '10px 13px',
  border: `1.5px solid ${BORDER}`,
  borderRadius: 8,
  fontSize: 13.5,
  fontFamily: FONT,
  color: TEXT,
  background: '#fff',
  transition: 'border-color 0.15s, box-shadow 0.15s',
}

const outlineBtn = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '10px 24px',
  border: `1.5px solid ${BORDER}`,
  borderRadius: 8,
  background: '#fff',
  color: '#374151',
  fontSize: 13.5,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: FONT,
}

const primaryBtn = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '10px 28px',
  border: 'none',
  borderRadius: 8,
  background: PRIMARY,
  color: '#fff',
  fontSize: 13.5,
  fontWeight: 700,
  cursor: 'pointer',
  fontFamily: FONT,
  transition: 'background 0.15s',
}