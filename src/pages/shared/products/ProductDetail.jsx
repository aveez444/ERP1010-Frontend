// pages/shared/products/ProductDetail.jsx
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

const Icon = ({ d, size = 16, color = 'currentColor', fill = 'none' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  xCircle: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM15 9l-6 6M9 9l6 6',
  check: 'M20 6L9 17l-5-5',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  calendar: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2z',
  tag: 'M7 7h.01M7 3h5a2 2 0 0 1 1.414.586l7 7a2 2 0 0 1 0 2.828l-7 7a2 2 0 0 1-2.828 0l-7-7A2 2 0 0 1 3 12V5a2 2 0 0 1 2-2z',
  lock: 'M12 15v2m-6 4h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2zm10-10V7a4 4 0 0 0-8 0v4h8z',
  unlock: 'M8 9V7a4 4 0 0 1 8 0m-2 9h.01M6 9h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z',
  copy: 'M8 4v12a2 2 0 0 0 2 2h8M8 4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2M8 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h2',
  trash: 'M19 7l-.867 12.142A2 2 0 0 1 16.138 21H7.862a2 2 0 0 1-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v3M4 7h16',
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', borderBottom: `1px solid #f1f5f9`, padding: '10px 0' }}>
      <div style={{ width: '40%', fontSize: '13px', color: LABEL, fontWeight: 500 }}>{label}</div>
      <div style={{ width: '60%', fontSize: '13px', color: TEXT, fontWeight: 500 }}>{value || '—'}</div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div style={{
      background: '#fff',
      borderRadius: 12,
      marginBottom: 20,
      overflow: 'hidden',
      boxShadow: '0 1px 8px rgba(0,0,0,.06)',
    }}>
      <div style={{
        padding: '14px 20px',
        borderBottom: `1px solid #eef0f4`,
      }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>{title}</h3>
      </div>
      <div style={{ padding: '20px' }}>
        {children}
      </div>
    </div>
  )
}

export default function ProductDetail({ role = 'shared', basePath = '/shared/products' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isManager = user?.role === 'manager'
  
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  // Engineering: this item's BOM revisions and the BOMs that use it
  const [boms, setBoms] = useState([])
  const [usedIn, setUsedIn] = useState([])
  const rolePrefix = user?.role === 'manager' ? '/manager' : '/employee'

  // Helper function to format currency values safely
  const formatCurrency = (value) => {
    if (value === null || value === undefined || value === '') return '—'
    const num = Number(value)
    if (isNaN(num)) return '—'
    return `₹${num.toFixed(2)}`
  }

  // Helper function to format dates safely
  const formatDate = (dateString) => {
    if (!dateString) return '—'
    try {
      return new Date(dateString).toLocaleString()
    } catch {
      return '—'
    }
  }

  const fetchProduct = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(`/products/${id}/`)
      setProduct(res.data)
    } catch (err) {
      console.error('Error fetching product:', err)
      setToast('Failed to load product details')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchProduct()
  }, [fetchProduct])

  useEffect(() => {
    if (!id) return
    api.get('/engineering/boms/', { params: { item: id } })
      .then(res => setBoms(res.data?.results || res.data || []))
      .catch(() => setBoms([]))
    api.get(`/engineering/where-used/${id}/`)
      .then(res => setUsedIn(res.data?.used_in || []))
      .catch(() => setUsedIn([]))
  }, [id])

  const handleToggleActive = async () => {
    try {
      await api.post(`/products/${id}/toggle_active/`)
      setToast(`Product ${product?.is_active ? 'deactivated' : 'activated'} successfully`)
      fetchProduct()
    } catch (err) {
      setToast('Failed to toggle product status')
    }
  }

  const handleToggleLock = async () => {
    try {
      await api.post(`/products/${id}/toggle_lock/`)
      setToast(`Product ${product?.is_locked ? 'unlocked' : 'locked'} successfully`)
      fetchProduct()
    } catch (err) {
      setToast('Failed to toggle lock status')
    }
  }

  const handleDuplicate = async () => {
    try {
      const res = await api.post(`/products/${id}/duplicate/`)
      setToast(res.data.message || 'Product duplicated successfully')
      fetchProduct()
    } catch (err) {
      setToast('Failed to duplicate product')
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await api.delete(`/products/${id}/`)
      setToast('Product deleted successfully')
      navigate(basePath)
    } catch (err) {
      console.error('Delete error:', err)
      if (err.response?.data?.detail) {
        setToast(err.response.data.detail)
      } else {
        setToast('Failed to delete product')
      }
    } finally {
      setDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px', fontFamily: FONT }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#94a3b8' }}>
          <div style={{ width: 20, height: 20, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          Loading product details...
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div style={{ textAlign: 'center', padding: 60, fontFamily: FONT }}>
        <p style={{ color: '#64748b' }}>Product not found</p>
        <button onClick={() => navigate(basePath)} style={{ marginTop: 16, ...outlineBtn }}>Go Back</button>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
      `}</style>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={() => navigate(basePath)}
            style={{ width: 36, height: 36, borderRadius: 9, border: '1.5px solid #e5e7eb', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>
                {product.name}
              </h1>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                padding: '2px 12px', borderRadius: 99,
                fontSize: 12, fontWeight: 600,
                background: product.is_active ? '#f0fdf4' : '#fef2f2',
                color: product.is_active ? '#16a34a' : '#dc2626',
              }}>
                {product.is_active ? 'Active' : 'Inactive'}
              </span>
              {product.is_locked && (
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  padding: '2px 12px', borderRadius: 99,
                  fontSize: 12, fontWeight: 600,
                  background: '#fefce8', color: '#f59e0b',
                }}>
                  🔒 Locked
                </span>
              )}
            </div>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b', fontFamily: 'monospace' }}>
              Part #: {product.part_no}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {isManager && (
            <>
              <button onClick={() => navigate(`${basePath}/${id}/edit`)} style={outlineBtn}>
                <Icon d={ic.edit} size={14} color={PRIMARY} /> Edit
              </button>
              <button onClick={handleDuplicate} style={outlineBtn}>
                <Icon d={ic.copy} size={14} color="#6b7280" /> Duplicate
              </button>
              <button onClick={handleToggleActive} style={{ ...outlineBtn, borderColor: product.is_active ? '#fca5a5' : '#86efac', color: product.is_active ? '#dc2626' : '#16a34a' }}>
                {product.is_active ? 'Deactivate' : 'Activate'}
              </button>
              <button onClick={handleToggleLock} style={{ ...outlineBtn, borderColor: product.is_locked ? '#fcd34d' : '#d1d5db', color: product.is_locked ? '#f59e0b' : '#6b7280' }}>
                {product.is_locked ? 'Unlock' : 'Lock'}
              </button>
              <button onClick={() => setShowDeleteConfirm(true)} style={{ ...outlineBtn, borderColor: '#fca5a5', color: '#dc2626' }}>
                <Icon d={ic.trash} size={14} color="#dc2626" /> Delete
              </button>
            </>
          )}
        </div>
      </div>

      <div style={{ animation: 'fadeUp .3s ease' }}>
        {/* Main Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Left Column */}
          <div>
            <Section title="Basic Information">
              <InfoRow label="Part Number" value={product.part_no} />
              <InfoRow label="Product Name" value={product.name} />
              <InfoRow label="Description" value={product.description || '—'} />
              <InfoRow label="Category" value={product.category_name || '—'} />
              <InfoRow label="Product Type" value={product.product_type_name || '—'} />
              <InfoRow label="Unit of Measure" value={product.unit_name ? `${product.unit_name} (${product.unit_symbol})` : '—'} />
              <InfoRow label="HSN Code" value={product.hsn_code || '—'} />
              <InfoRow label="Brand" value={product.brand || '—'} />
              <InfoRow label="Make" value={product.make || '—'} />
              <InfoRow label="Barcode" value={product.barcode || '—'} />
              <InfoRow label="Weight" value={product.weight ? `${product.weight} kg` : '—'} />
            </Section>
          </div>

          {/* Right Column */}
          <div>
            <Section title="Pricing & Procurement">
              <InfoRow label="Default Purchase Price" value={formatCurrency(product.default_purchase_price)} />
              <InfoRow label="Default Sale Price" value={formatCurrency(product.default_sale_price)} />
              <InfoRow label="Lead Time" value={product.lead_time_days ? `${product.lead_time_days} days` : '—'} />
              <InfoRow label="Reorder Level" value={product.min_stock_level ?? '—'} />
              <InfoRow label="Reorder Qty" value={product.reorder_qty ?? '—'} />
            </Section>

            <Section title="Manufacturing & Costing">
              <InfoRow label="Item Type" value={product.item_type_display} />
              <InfoRow
                label="Used For"
                value={[
                  product.is_sellable && 'Sold',
                  product.is_purchasable && 'Purchased',
                  product.is_manufactured && 'Manufactured',
                  product.is_stockable && 'Stocked',
                ].filter(Boolean).join(' · ') || '—'}
              />
              <InfoRow label="Tracking" value={product.tracking_display} />
              {product.purchase_unit_symbol && (
                <InfoRow label="Purchase Unit" value={`1 ${product.purchase_unit_symbol} = ${Number(product.purchase_conversion)} ${product.unit_symbol || ''}`} />
              )}
              <InfoRow label="Drawing" value={product.drawing_no ? `${product.drawing_no}${product.drawing_rev ? ` rev ${product.drawing_rev}` : ''}` : '—'} />
              <InfoRow label="Standard Cost" value={Number(product.standard_cost) > 0 ? formatCurrency(product.standard_cost) : '—'} />
              <InfoRow label="Average Cost" value={Number(product.average_cost) > 0 ? formatCurrency(product.average_cost) : '—'} />
              {Object.entries(product.attributes || {}).map(([k, v]) => (
                <InfoRow key={k} label={k} value={String(v)} />
              ))}
            </Section>

            {(product.is_manufactured || usedIn.length > 0) && (
              <Section title="BOM">
                {product.is_manufactured && (
                  boms.length ? boms.map(b => (
                    <div
                      key={b.id}
                      onClick={() => navigate(`${rolePrefix}/engineering/boms/${b.id}`)}
                      style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', fontSize: 13 }}
                    >
                      <span style={{ color: PRIMARY, fontWeight: 600 }}>Rev {b.revision}</span>
                      <span style={{ color: b.status === 'ACTIVE' ? '#16a34a' : '#64748b', fontWeight: 600 }}>{b.status}</span>
                      <span style={{ color: '#64748b' }}>{b.line_count} lines · {b.operation_count} steps</span>
                    </div>
                  )) : (
                    <div style={{ fontSize: 13, color: '#94a3b8' }}>
                      No BOM yet.{' '}
                      {isManager && (
                        <span
                          onClick={() => navigate(`${rolePrefix}/engineering/boms/new?item=${product.id}`)}
                          style={{ color: PRIMARY, fontWeight: 600, cursor: 'pointer' }}
                        >
                          Create one
                        </span>
                      )}
                    </div>
                  )
                )}
                {usedIn.length > 0 && (
                  <div style={{ marginTop: product.is_manufactured ? 14 : 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: LABEL, marginBottom: 4 }}>Used in</div>
                    {usedIn.map(u => (
                      <div
                        key={`${u.bom_id}`}
                        onClick={() => navigate(`${rolePrefix}/engineering/boms/${u.bom_id}`)}
                        style={{ fontSize: 13, padding: '5px 0', cursor: 'pointer', color: TEXT }}
                      >
                        <span style={{ fontFamily: 'monospace', color: PRIMARY }}>{u.part_no}</span> rev {u.revision} ({u.status.toLowerCase()}) × {Number(u.quantity)}
                      </div>
                    ))}
                  </div>
                )}
              </Section>
            )}

            <Section title="System Information">
              <InfoRow label="Created By" value={product.created_by_name || '—'} />
              <InfoRow label="Created At" value={formatDate(product.created_at)} />
              <InfoRow label="Last Updated" value={formatDate(product.updated_at)} />
              <InfoRow label="Status" value={product.is_active ? 'Active' : 'Inactive'} />
              <InfoRow label="Locked" value={product.is_locked ? 'Yes' : 'No'} />
            </Section>

            {/* Quick Actions */}
            <Section title="Quick Actions">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button 
                  onClick={() => navigate('/employee/quotations/new', { state: { productId: product.id } })}
                  style={quickActionBtn}
                >
                  📄 Create Quotation
                </button>
                <button 
                  onClick={() => navigate('/employee/enquiries/new', { state: { productId: product.id } })}
                  style={quickActionBtn}
                >
                  📋 Create Enquiry
                </button>
              </div>
            </Section>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <>
          <div onClick={() => setShowDeleteConfirm(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)', zIndex: 1000 }} />
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: '#fff', borderRadius: 16, width: '90%', maxWidth: 440, padding: '32px', zIndex: 1001, boxShadow: '0 25px 60px rgba(0,0,0,.2)' }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 style={{ textAlign: 'center', fontSize: 18, fontWeight: 700, color: '#111827', margin: '0 0 6px', fontFamily: FONT }}>Delete Product?</h2>
            <p style={{ textAlign: 'center', color: '#6b7280', fontSize: 13.5, margin: '0 0 22px', fontFamily: FONT }}>
              Are you sure you want to delete <strong>{product.name}</strong>?<br />
              This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setShowDeleteConfirm(false)} style={{ flex: 1, padding: '11px 0', borderRadius: 9, border: `1px solid ${BORDER}`, background: '#fff', color: '#4b5563', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', fontFamily: FONT }}>Cancel</button>
              <button onClick={handleDelete} disabled={deleting} style={{ flex: 1, padding: '11px 0', borderRadius: 9, border: 'none', background: '#dc2626', color: '#fff', fontSize: 13.5, fontWeight: 700, cursor: deleting ? 'not-allowed' : 'pointer', opacity: deleting ? .7 : 1, fontFamily: FONT }}>
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

const outlineBtn = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '8px 18px', border: `1.5px solid ${PRIMARY}`,
  borderRadius: 8, background: '#fff', color: PRIMARY,
  fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
}

const quickActionBtn = {
  padding: '10px 12px',
  border: `1px solid ${BORDER}`,
  borderRadius: 8,
  background: '#fafafa',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  fontFamily: FONT,
  color: '#374151',
  transition: 'all 0.15s',
  textAlign: 'center',
}