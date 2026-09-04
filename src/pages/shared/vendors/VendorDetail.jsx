// pages/shared/vendors/VendorDetail.jsx
import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from "../../../components/Toast"

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"
const LABEL = '#6b7280'
const TEXT = '#1a1a2e'

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

const STATUS_LABELS = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  BLACKLISTED: 'Blacklisted',
}

const VENDOR_TYPE_LABELS = {
  SUPPLIER: 'Supplier',
  CONTRACTOR: 'Contractor',
  SUBCONTRACTOR: 'Sub-Contractor',
  SERVICE: 'Service Provider',
}

const CATEGORY_LABELS = {
  MECHANICAL: 'Mechanical',
  ELECTRICAL: 'Electrical',
  RAW_MATERIAL: 'Raw Material',
  CONSUMABLE: 'Consumable',
  CIVIL: 'Civil',
  IT: 'IT / Software',
  LOGISTICS: 'Logistics / Transport',
  OTHER: 'Other',
}

const ACCOUNT_TYPE_LABELS = {
  SAVINGS: 'Savings',
  CURRENT: 'Current',
  CC: 'Cash Credit',
}

const DOC_TYPE_LABELS = {
  GST_CERT: 'GST Certificate',
  PAN: 'PAN Card',
  MSME: 'MSME Certificate',
  CANCELLED_CHEQUE: 'Cancelled Cheque',
  OTHER: 'Other Document',
}

const STATUS_COLORS = {
  ACTIVE: { bg: '#f0fdf4', color: '#16a34a', dot: '#22c55e', label: 'Active' },
  INACTIVE: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500', label: 'Inactive' },
  BLACKLISTED: { bg: '#fef2f2', color: '#991b1b', dot: '#ef4444', label: 'Blacklisted' },
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#64748b', dot: '#94a3b8', label: status || '—' }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      background: s.bg, color: s.color,
      fontSize: 12, fontWeight: 700, fontFamily: FONT,
      padding: '5px 12px', borderRadius: 99,
    }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, display: 'inline-block', flexShrink: 0 }} />
      {s.label}
    </span>
  )
}

function ApprovalBadge({ isApproved, approverName, approvedAt }) {
  if (isApproved) {
    return (
      <span
        title={approverName ? `Approved by ${approverName} on ${fmtDate(approvedAt)}` : 'Approved'}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0',
          fontSize: 12, fontWeight: 600, fontFamily: FONT,
          padding: '4px 12px', borderRadius: 99,
        }}
      >
        ✓ Approved {approverName && <span style={{ fontSize: 11, color: '#047857' }}>({approverName})</span>}
      </span>
    )
  }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      background: '#fffbeb', color: '#d97706', border: '1px solid #fde68a',
      fontSize: 12, fontWeight: 600, fontFamily: FONT,
      padding: '4px 12px', borderRadius: 99,
    }}>
      ⏳ Pending Approval
    </span>
  )
}

function RatingStars({ rating }) {
  const numericRating = typeof rating === 'number' ? rating : parseFloat(rating) || 0
  const fullStars = Math.floor(numericRating)
  const hasHalfStar = numericRating % 1 >= 0.5
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0)
  
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      {[...Array(fullStars)].map((_, i) => (
        <svg key={`full-${i}`} width="14" height="14" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
      {hasHalfStar && (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1">
          <defs>
            <clipPath id="half">
              <rect x="0" y="0" width="12" height="24" />
            </clipPath>
          </defs>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" clipPath="url(#half)" />
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="none" stroke="#f59e0b" />
        </svg>
      )}
      {[...Array(emptyStars)].map((_, i) => (
        <svg key={`empty-${i}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
      <span style={{ fontSize: 11, color: '#64748b', marginLeft: 4 }}>({numericRating.toFixed(1)})</span>
    </span>
  )
}

const Icon = ({ d, size = 16, color = 'currentColor', fill = 'none' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  edit: 'M17 3l4 4L7 21H3v-4L17 3z',
  building: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  mail: 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6',
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.574 2.81.7A2 2 0 0 1 22 16.92z',
  document: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
  bank: 'M3 10h18M6 14h2m4 0h2m4 0h2M4 21h16a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2z',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
  xCircle: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM15 9l-6 6M9 9l6 6',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  slash: 'M4.93 4.93l14.14 14.14',
  plus: 'M12 5v14M5 12h14',
  award: 'M12 15l-2 5l-4-2l-4 2l2-5l-4-3l5-.5L12 2l2 6.5l5 .5l-4 3z',
}

function Section({ title, action, children }) {
  return (
    <div style={{
      background: '#fff',
      borderRadius: 12,
      marginBottom: 20,
      overflow: 'hidden',
      boxShadow: '0 1px 8px rgba(0,0,0,.06)',
      border: `1px solid ${BORDER}`,
    }}>
      <div style={{
        padding: '14px 20px',
        borderBottom: `1px solid #eef0f4`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>{title}</h3>
        {action}
      </div>
      <div style={{ padding: '20px' }}>
        {children}
      </div>
    </div>
  )
}

function InfoRow({ label, value, monospace }) {
  return (
    <div style={{ display: 'flex', borderBottom: `1px solid #f1f5f9`, padding: '10px 0' }}>
      <div style={{ width: '35%', fontSize: '13px', color: LABEL, fontWeight: 500 }}>{label}</div>
      <div style={{ width: '65%', fontSize: '13px', color: TEXT, fontWeight: 500, fontFamily: monospace ? 'monospace' : 'inherit' }}>
        {value || '—'}
      </div>
    </div>
  )
}

function PerformanceCard({ title, value, subtext, iconBg, iconColor, iconD }) {
  return (
    <div style={{
      background: '#fff',
      borderRadius: 12,
      padding: '18px 20px',
      border: `1px solid ${BORDER}`,
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
    }}>
      <div style={{
        width: 44,
        height: 44,
        borderRadius: 10,
        background: iconBg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon d={iconD} size={22} color={iconColor} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12, color: LABEL, fontWeight: 500 }}>{title}</div>
        <div style={{ fontSize: 20, fontWeight: 700, color: PRIMARY, marginTop: 2 }}>{value}</div>
        {subtext && <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 1 }}>{subtext}</div>}
      </div>
    </div>
  )
}

export default function VendorDetail({ role = 'shared' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [vendor, setVendor] = useState(null)
  const [purchaseHistory, setPurchaseHistory] = useState(null)
  const [avlEntries, setAvlEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  // Modals
  const [blacklistModalOpen, setBlacklistModalOpen] = useState(false)
  const [blacklistReason, setBlacklistReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [uploadFile, setUploadFile] = useState(null)
  const [uploadDocType, setUploadDocType] = useState('GST_CERT')
  const [uploadDesc, setUploadDesc] = useState('')
  const [uploading, setUploading] = useState(false)

  const [avlModalOpen, setAvlModalOpen] = useState(false)
  const [avlCategory, setAvlCategory] = useState('OTHER')
  const [avlItemCode, setAvlItemCode] = useState('')
  const [avlValidUntil, setAvlValidUntil] = useState('')
  const [avlRemarks, setAvlRemarks] = useState('')
  const [avlSaving, setAvlSaving] = useState(false)

  const fetchVendorData = useCallback(async () => {
    try {
      setLoading(true)
      const [vendorRes, historyRes, avlRes] = await Promise.allSettled([
        api.get(`/vendors/${id}/`),
        api.get(`/vendors/${id}/purchase_history/`),
        api.get(`/vendors/avl/?vendor=${id}`),
      ])

      if (vendorRes.status === 'fulfilled') {
        setVendor(vendorRes.value.data)
        setAvlCategory(vendorRes.value.data.category || 'OTHER')
      } else {
        throw new Error('Failed to load vendor profile')
      }

      if (historyRes.status === 'fulfilled') {
        setPurchaseHistory(historyRes.value.data)
      }

      if (avlRes.status === 'fulfilled') {
        const data = avlRes.value.data?.results || avlRes.value.data || []
        setAvlEntries(data)
      }
    } catch (err) {
      console.error('Error loading vendor data:', err)
      setToast('Failed to load vendor details')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchVendorData()
  }, [fetchVendorData])

  // Manager Approve Action
  const handleApprove = async () => {
    if (!window.confirm(`Are you sure you want to approve vendor "${vendor?.name}"?`)) return
    setActionLoading(true)
    try {
      await api.post(`/vendors/${id}/approve/`)
      setToast(`Vendor ${vendor?.vendor_code} approved successfully!`)
      fetchVendorData()
    } catch (err) {
      console.error('Approval failed:', err)
      alert(err.response?.data?.detail || err.response?.data?.message || 'Failed to approve vendor.')
    } finally {
      setActionLoading(false)
    }
  }

  // Manager Blacklist Action
  const handleBlacklistSubmit = async () => {
    if (!blacklistReason.trim()) {
      alert('Please enter a reason for blacklisting.')
      return
    }
    setActionLoading(true)
    try {
      await api.post(`/vendors/${id}/blacklist/`, { reason: blacklistReason.trim() })
      setToast(`Vendor ${vendor?.vendor_code} has been blacklisted.`)
      setBlacklistModalOpen(false)
      setBlacklistReason('')
      fetchVendorData()
    } catch (err) {
      console.error('Blacklisting failed:', err)
      alert(err.response?.data?.detail || 'Failed to blacklist vendor.')
    } finally {
      setActionLoading(false)
    }
  }

  // Document Upload Action
  const handleUploadDocument = async (e) => {
    e.preventDefault()
    if (!uploadFile) {
      alert('Please select a file to upload.')
      return
    }

    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', uploadFile)
      fd.append('doc_type', uploadDocType)
      if (uploadDesc.trim()) fd.append('description', uploadDesc.trim())

      await api.post(`/vendors/${id}/upload-document/`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      setToast('Document uploaded successfully!')
      setUploadModalOpen(false)
      setUploadFile(null)
      setUploadDesc('')
      fetchVendorData()
    } catch (err) {
      console.error('Upload failed:', err)
      alert(err.response?.data?.detail || 'Failed to upload document.')
    } finally {
      setUploading(false)
    }
  }

  // Add to AVL Action
  const handleAddToAVL = async (e) => {
    e.preventDefault()
    if (!avlCategory) {
      alert('Please select an item category.')
      return
    }

    setAvlSaving(true)
    try {
      await api.post('/vendors/avl/', {
        vendor: id,
        item_category: avlCategory,
        item_code: avlItemCode.trim(),
        valid_until: avlValidUntil || null,
        remarks: avlRemarks.trim(),
      })

      setToast('Vendor successfully added to Approved Vendor List!')
      setAvlModalOpen(false)
      setAvlItemCode('')
      setAvlValidUntil('')
      setAvlRemarks('')
      fetchVendorData()
    } catch (err) {
      console.error('AVL add failed:', err)
      alert(err.response?.data?.detail || err.response?.data?.vendor?.[0] || 'Failed to add vendor to AVL.')
    } finally {
      setAvlSaving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px', fontFamily: FONT }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#94a3b8' }}>
          <div style={{ width: 20, height: 20, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          Loading vendor details...
        </div>
      </div>
    )
  }

  if (!vendor) {
    return (
      <div style={{ textAlign: 'center', padding: 60, fontFamily: FONT }}>
        <p style={{ color: '#64748b' }}>Vendor not found</p>
        <button onClick={() => navigate(`/${role}/vendors`)} style={{ marginTop: 16, ...actionBtn }}>
          Back to Vendor Directory
        </button>
      </div>
    )
  }

  const primaryContact = vendor.contacts?.find(c => c.is_primary) || vendor.contacts?.[0]
  const primaryAddress = vendor.addresses?.find(a => a.address_type === 'BILLING') || vendor.addresses?.[0]
  const primaryBank = vendor.bank_details?.find(b => b.is_primary) || vendor.bank_details?.[0]
  const ratingValue = typeof vendor.rating === 'number' ? vendor.rating : parseFloat(vendor.rating) || 0

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh', paddingBottom: 60 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
      `}</style>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* ── TOP HEADER ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={() => navigate(`/${role}/vendors`)}
            style={{ width: 38, height: 38, borderRadius: 9, border: '1.5px solid #e5e7eb', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: PRIMARY }}>
                {vendor.name}
              </h1>
              <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 13, background: '#eff6ff', color: PRIMARY, padding: '3px 8px', borderRadius: 6 }}>
                {vendor.vendor_code}
              </span>
              <StatusBadge status={vendor.status} />
              <ApprovalBadge
                isApproved={vendor.is_approved}
                approverName={vendor.approved_by_name}
                approvedAt={vendor.approved_at}
              />
            </div>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
              {VENDOR_TYPE_LABELS[vendor.vendor_type]} • {CATEGORY_LABELS[vendor.category]} • Currency: {vendor.currency || 'INR'}
            </p>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => setUploadModalOpen(true)}
            style={{ ...outlineBtn, borderColor: BORDER, color: '#374151' }}
          >
            <Icon d={ic.upload} size={14} color="#374151" /> Upload Document
          </button>

          <button
            onClick={() => navigate(`/${role}/vendors/${id}/edit`)}
            style={outlineBtn}
          >
            <Icon d={ic.edit} size={14} color={PRIMARY} /> Edit Vendor
          </button>

          {/* Manager Actions */}
          {isManager && !vendor.is_approved && vendor.status !== 'BLACKLISTED' && (
            <button
              onClick={handleApprove}
              disabled={actionLoading}
              style={{ ...primaryBtn, background: '#059669' }}
            >
              <Icon d={ic.check} size={14} color="#fff" /> Approve Vendor
            </button>
          )}

          {isManager && vendor.status !== 'BLACKLISTED' && (
            <button
              onClick={() => setBlacklistModalOpen(true)}
              disabled={actionLoading}
              style={{ ...primaryBtn, background: '#dc2626' }}
            >
              <Icon d={ic.slash} size={14} color="#fff" /> Blacklist
            </button>
          )}
        </div>
      </div>

      {/* ── BLACKLIST REASON BANNER ── */}
      {vendor.status === 'BLACKLISTED' && (
        <div style={{
          background: '#fef2f2',
          border: '1.5px solid #fecaca',
          borderRadius: 12,
          padding: '16px 20px',
          marginBottom: 24,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12,
        }}>
          <div style={{ color: '#dc2626', marginTop: 2 }}>
            <Icon d={ic.xCircle} size={20} color="#dc2626" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#991b1b' }}>
              Vendor is Blacklisted
            </div>
            <div style={{ fontSize: 13, color: '#b91c1c', marginTop: 4 }}>
              <strong>Reason:</strong> {vendor.blacklist_reason || 'No specific reason provided.'}
            </div>
            <div style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>
              This vendor is currently excluded from all active RFQ pickers and Purchase Order workflows.
            </div>
          </div>
        </div>
      )}

      {/* ── PERFORMANCE & LIVE ANALYTICS WIDGET ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <PerformanceCard
          title="Total Orders"
          value={purchaseHistory?.total_orders ?? 0}
          subtext="Non-cancelled POs"
          iconBg="#eff6ff"
          iconColor="#2563eb"
          iconD={ic.document}
        />
        <PerformanceCard
          title="Total Spend"
          value={`₹ ${fmt(purchaseHistory?.total_value ?? 0)}`}
          subtext="Cumulative Purchase Value"
          iconBg="#f0fdf4"
          iconColor="#16a34a"
          iconD={ic.building}
        />
        <PerformanceCard
          title="On-Time Delivery Rate"
          value={`${purchaseHistory?.on_time_pct ?? 0}%`}
          subtext="GRN vs PO Delivery Date"
          iconBg="#fefce8"
          iconColor="#ca8a04"
          iconD={ic.check}
        />
        <PerformanceCard
          title="Performance Rating"
          value={<RatingStars rating={purchaseHistory?.rating ?? ratingValue} />}
          subtext="Scored out of 5.0"
          iconBg="#fdf4ff"
          iconColor="#c026d3"
          iconD={ic.award}
        />
      </div>

      {/* ── MAIN CONTENT GRID ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Left Column */}
        <div>
          {/* Basic Information */}
          <Section title="Basic Profile & Taxation">
            <InfoRow label="Vendor Name" value={vendor.name} />
            <InfoRow label="Vendor Code" value={vendor.vendor_code} monospace />
            {vendor.legacy_vendor_code && (
              <InfoRow label="Legacy Code" value={vendor.legacy_vendor_code} monospace />
            )}
            <InfoRow label="Vendor Type" value={VENDOR_TYPE_LABELS[vendor.vendor_type]} />
            <InfoRow label="Item Category" value={CATEGORY_LABELS[vendor.category]} />
            <InfoRow label="GSTIN" value={vendor.gstin || '—'} monospace />
            <InfoRow label="PAN Number" value={vendor.pan || '—'} monospace />
            <InfoRow label="MSME Registered" value={vendor.msme_registered ? 'Yes' : 'No'} />
            {vendor.msme_registered && (
              <InfoRow label="MSME Number" value={vendor.msme_number} monospace />
            )}
            <InfoRow label="Created By" value={vendor.created_by_name || 'System'} />
            <InfoRow label="Created On" value={fmtDate(vendor.created_at)} />
          </Section>

          {/* Contact Information */}
          <Section title="Points of Contact">
            {primaryContact ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontWeight: 600, fontSize: 14, color: TEXT }}>{primaryContact.name}</span>
                  <span style={{ background: '#eff6ff', color: '#2563eb', fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 12 }}>
                    Primary
                  </span>
                </div>
                <InfoRow label="Designation" value={primaryContact.designation || '—'} />
                <InfoRow label="Email Address" value={primaryContact.email || '—'} />
                <InfoRow label="Phone Number" value={primaryContact.phone || '—'} />
              </div>
            ) : (
              <p style={{ color: '#94a3b8', textAlign: 'center', padding: 10 }}>No primary contact registered</p>
            )}

            {vendor.contacts?.length > 1 && (
              <details style={{ marginTop: 14 }}>
                <summary style={{ fontSize: 12.5, color: PRIMARY, cursor: 'pointer', fontWeight: 600 }}>
                  Other Contacts ({vendor.contacts.length - 1})
                </summary>
                <div style={{ marginTop: 10 }}>
                  {vendor.contacts.filter(c => !c.is_primary).map((contact, idx) => (
                    <div key={idx} style={{ padding: '10px 0', borderTop: `1px solid #f1f5f9` }}>
                      <div style={{ fontWeight: 600, color: TEXT }}>{contact.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{contact.designation || 'No designation'}</div>
                      <div style={{ fontSize: 12, color: '#374151', marginTop: 2 }}>
                        {contact.email} {contact.phone && `• ${contact.phone}`}
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </Section>

          {/* Commercial Terms */}
          <Section title="Commercial Terms">
            <InfoRow label="Billing Currency" value={vendor.currency || 'INR'} />
            <InfoRow label="Credit Days" value={vendor.credit_days ? `${vendor.credit_days} days` : '0 days'} />
            <InfoRow label="Lead Time" value={vendor.lead_time_days ? `${vendor.lead_time_days} days` : '0 days'} />
            <InfoRow label="Payment Terms" value={vendor.payment_terms || '—'} />
          </Section>
        </div>

        {/* Right Column */}
        <div>
          {/* Addresses */}
          <Section title="Addresses & Branches">
            {primaryAddress ? (
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, textTransform: 'uppercase' }}>
                    Billing Address
                  </span>
                </div>
                <div style={{ fontSize: 13.5, color: TEXT, lineHeight: 1.6 }}>
                  {primaryAddress.line1}<br />
                  {primaryAddress.line2 && <>{primaryAddress.line2}<br /></>}
                  {primaryAddress.city}, {primaryAddress.state} - {primaryAddress.pincode}<br />
                  {primaryAddress.country}
                </div>
                {primaryAddress.gstin_for_address && (
                  <div style={{ marginTop: 6, fontSize: 12, color: '#64748b' }}>
                    Branch GSTIN: <span style={{ fontFamily: 'monospace' }}>{primaryAddress.gstin_for_address}</span>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ color: '#94a3b8', textAlign: 'center', padding: 10 }}>No addresses registered</p>
            )}

            {vendor.addresses?.filter(a => a.address_type !== 'BILLING').length > 0 && (
              <details style={{ marginTop: 14 }}>
                <summary style={{ fontSize: 12.5, color: PRIMARY, cursor: 'pointer', fontWeight: 600 }}>
                  Shipping & Branch Addresses ({vendor.addresses.filter(a => a.address_type !== 'BILLING').length})
                </summary>
                <div style={{ marginTop: 10 }}>
                  {vendor.addresses.filter(a => a.address_type === 'SHIPPING').map((address, idx) => (
                    <div key={idx} style={{ padding: '10px 0', borderTop: `1px solid #f1f5f9`, fontSize: 13 }}>
                      <div style={{ fontWeight: 600, color: '#475569', fontSize: 11, textTransform: 'uppercase' }}>
                        {address.address_type}
                      </div>
                      <div>{address.line1} {address.line2 && `, ${address.line2}`}</div>
                      <div>{address.city}, {address.state} - {address.pincode}, {address.country}</div>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </Section>

          {/* Bank Accounts */}
          <Section title="Banking Details">
            {primaryBank ? (
              <div>
                <InfoRow label="Bank Name" value={primaryBank.bank_name} />
                <InfoRow label="Account Number" value={`****${primaryBank.account_number?.slice(-4)}`} monospace />
                <InfoRow label="IFSC Code" value={primaryBank.ifsc} monospace />
                <InfoRow label="Branch" value={primaryBank.branch || '—'} />
                <InfoRow label="Account Type" value={ACCOUNT_TYPE_LABELS[primaryBank.account_type] || primaryBank.account_type} />
              </div>
            ) : (
              <p style={{ color: '#94a3b8', textAlign: 'center', padding: 10 }}>No bank account registered</p>
            )}

            {vendor.bank_details?.filter(b => !b.is_primary).length > 0 && (
              <details style={{ marginTop: 14 }}>
                <summary style={{ fontSize: 12.5, color: PRIMARY, cursor: 'pointer', fontWeight: 600 }}>
                  Other Bank Accounts ({vendor.bank_details.length - 1})
                </summary>
                <div style={{ marginTop: 10 }}>
                  {vendor.bank_details.filter(b => !b.is_primary).map((bank, idx) => (
                    <div key={idx} style={{ padding: '10px 0', borderTop: `1px solid #f1f5f9` }}>
                      <div style={{ fontWeight: 600, color: TEXT }}>{bank.bank_name}</div>
                      <div style={{ fontSize: 12.5 }}>Account: ****{bank.account_number?.slice(-4)} • IFSC: {bank.ifsc}</div>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </Section>

          {/* Compliance Documents */}
          <Section
            title={`Compliance Documents (${vendor.documents?.length || 0})`}
            action={
              <button
                onClick={() => setUploadModalOpen(true)}
                style={{ background: 'none', border: 'none', color: ACCENT, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <Icon d={ic.plus} size={14} color={ACCENT} /> Attach New
              </button>
            }
          >
            {vendor.documents?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {vendor.documents.map((doc, idx) => {
                  const fileUrl = doc.file_url || doc.file
                  return (
                    <div key={idx} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '10px 14px', background: '#fafafa', borderRadius: 8,
                      border: `1px solid ${BORDER}`,
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Icon d={ic.file} size={18} color={PRIMARY} />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: TEXT }}>
                            {DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type?.replace(/_/g, ' ') || 'Document'}
                          </div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>
                            Uploaded on {fmtDate(doc.uploaded_at)} {doc.description && `• ${doc.description}`}
                          </div>
                        </div>
                      </div>
                      {fileUrl && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <a
                            href={fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 6, border: `1px solid ${BORDER}`, background: '#fff' }}
                          >
                            <Icon d={ic.eye} size={13} color="#6b7280" />
                          </a>
                          <a
                            href={fileUrl}
                            download
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 6, border: `1px solid ${BORDER}`, background: '#fff' }}
                          >
                            <Icon d={ic.download} size={13} color="#6b7280" />
                          </a>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p style={{ color: '#94a3b8', textAlign: 'center', padding: 10 }}>
                No compliance documents uploaded. Click "Attach New" to upload.
              </p>
            )}
          </Section>
        </div>
      </div>

      {/* ── APPROVED VENDOR LIST (AVL) GOVERNANCE SECTION ── */}
      <div style={{ marginTop: 20 }}>
        <Section
          title="Approved Vendor List (AVL) Eligibility"
          action={
            isManager && (
              <button
                onClick={() => setAvlModalOpen(true)}
                style={{ background: 'none', border: 'none', color: PRIMARY, fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
              >
                <Icon d={ic.plus} size={14} color={PRIMARY} /> Add to AVL
              </button>
            )
          }
        >
          {avlEntries.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: `1.5px solid ${BORDER}` }}>
                    <th style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b' }}>Item Category</th>
                    <th style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b' }}>Item Scope</th>
                    <th style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b' }}>Approved By</th>
                    <th style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b' }}>Valid Until</th>
                    <th style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b' }}>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {avlEntries.map(entry => (
                    <tr key={entry.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                        {CATEGORY_LABELS[entry.item_category] || entry.item_category}
                      </td>
                      <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>
                        {entry.item_code ? entry.item_code : <span style={{ color: '#059669', fontWeight: 600 }}>All items in category</span>}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#475569' }}>
                        {entry.approved_by_name || 'System'}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#64748b' }}>
                        {fmtDate(entry.valid_until)}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#64748b' }}>
                        {entry.remarks || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '18px 12px', color: '#94a3b8' }}>
              <div>This vendor has not been added to the Approved Vendor List for any category yet.</div>
              {isManager && (
                <div style={{ marginTop: 6, fontSize: 12 }}>
                  Click <strong>"Add to AVL"</strong> to authorize this vendor for RFQ invitations.
                </div>
              )}
            </div>
          )}
        </Section>
      </div>

      {/* ── BLACKLIST REASON MODAL ── */}
      {blacklistModalOpen && (
        <ModalShell title="Blacklist Vendor" onClose={() => setBlacklistModalOpen(false)}>
          <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 14px' }}>
            Blacklisting <strong>{vendor.name} ({vendor.vendor_code})</strong> will revoke approval and prevent this supplier from receiving RFQs or Purchase Orders.
          </p>
          <div style={{ marginBottom: 16 }}>
            <label style={modalLabel}>Blacklist Reason *</label>
            <textarea
              value={blacklistReason}
              onChange={e => setBlacklistReason(e.target.value)}
              placeholder="Provide a detailed reason (e.g., recurring quality defects, delivery failures, commercial dispute)..."
              style={{ ...modalInput, height: 90, resize: 'vertical' }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button onClick={() => setBlacklistModalOpen(false)} style={actionBtn}>
              Cancel
            </button>
            <button
              onClick={handleBlacklistSubmit}
              disabled={actionLoading}
              style={{ ...primaryBtn, background: '#dc2626' }}
            >
              {actionLoading ? 'Blacklisting...' : 'Confirm Blacklist'}
            </button>
          </div>
        </ModalShell>
      )}

      {/* ── UPLOAD DOCUMENT MODAL ── */}
      {uploadModalOpen && (
        <ModalShell title="Upload Compliance Document" onClose={() => setUploadModalOpen(false)}>
          <form onSubmit={handleUploadDocument}>
            <div style={{ marginBottom: 14 }}>
              <label style={modalLabel}>Document Type *</label>
              <select
                value={uploadDocType}
                onChange={e => setUploadDocType(e.target.value)}
                style={modalInput}
              >
                {Object.entries(DOC_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={modalLabel}>Select File (PDF, PNG, JPG) *</label>
              <input
                type="file"
                required
                onChange={e => setUploadFile(e.target.files[0])}
                style={{ ...modalInput, padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: 18 }}>
              <label style={modalLabel}>Description / Notes (Optional)</label>
              <input
                type="text"
                value={uploadDesc}
                onChange={e => setUploadDesc(e.target.value)}
                placeholder="e.g., Valid up to 2028, GST 3B for Q2"
                style={modalInput}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setUploadModalOpen(false)} style={actionBtn}>
                Cancel
              </button>
              <button type="submit" disabled={uploading} style={primaryBtn}>
                {uploading ? 'Uploading...' : 'Upload Document'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* ── ADD TO AVL MODAL ── */}
      {avlModalOpen && (
        <ModalShell title="Authorize Vendor on AVL" onClose={() => setAvlModalOpen(false)}>
          <form onSubmit={handleAddToAVL}>
            <div style={{ marginBottom: 14 }}>
              <label style={modalLabel}>Item Category *</label>
              <select
                value={avlCategory}
                onChange={e => setAvlCategory(e.target.value)}
                style={modalInput}
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={modalLabel}>Specific Item Code (Optional)</label>
              <input
                type="text"
                value={avlItemCode}
                onChange={e => setAvlItemCode(e.target.value)}
                placeholder="Leave blank for category-wide approval"
                style={modalInput}
              />
              <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                If blank, the vendor can supply any item in this category.
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={modalLabel}>Approval Valid Until (Optional)</label>
              <input
                type="date"
                value={avlValidUntil}
                onChange={e => setAvlValidUntil(e.target.value)}
                style={modalInput}
              />
            </div>

            <div style={{ marginBottom: 18 }}>
              <label style={modalLabel}>Approval Remarks (Optional)</label>
              <textarea
                value={avlRemarks}
                onChange={e => setAvlRemarks(e.target.value)}
                placeholder="e.g., Audited by QA team on 10 Aug"
                style={{ ...modalInput, height: 60, resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setAvlModalOpen(false)} style={actionBtn}>
                Cancel
              </button>
              <button type="submit" disabled={avlSaving} style={primaryBtn}>
                {avlSaving ? 'Saving...' : 'Add to Approved List'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  )
}

function ModalShell({ title, onClose, children }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, backdropFilter: 'blur(3px)', padding: 16,
    }}>
      <div style={{
        background: '#fff', borderRadius: 14, width: '100%', maxWidth: 500,
        boxShadow: '0 20px 50px rgba(0,0,0,.2)', overflow: 'hidden',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 22px', borderBottom: `1px solid ${BORDER}`,
        }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: PRIMARY }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
            <Icon d={ic.x} size={16} color="#6b7280" />
          </button>
        </div>
        <div style={{ padding: '20px 22px' }}>{children}</div>
      </div>
    </div>
  )
}

const actionBtn = {
  display: 'inline-flex', alignItems: 'center', gap: 6,
  padding: '8px 16px', borderRadius: 8,
  fontSize: 13, fontWeight: 600, cursor: 'pointer',
  fontFamily: FONT, background: '#fff', border: `1.5px solid ${BORDER}`,
  color: '#374151',
}

const outlineBtn = {
  display: 'inline-flex', alignItems: 'center', gap: 6,
  padding: '8px 16px', border: `1.5px solid ${PRIMARY}`,
  borderRadius: 8, background: '#fff', color: PRIMARY,
  fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
}

const primaryBtn = {
  display: 'inline-flex', alignItems: 'center', gap: 6,
  padding: '8px 18px', border: 'none',
  borderRadius: 8, background: PRIMARY, color: '#fff',
  fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
}

const modalLabel = {
  fontSize: 11.5, fontWeight: 600, color: '#64748b',
  textTransform: 'uppercase', letterSpacing: '.04em',
  display: 'block', marginBottom: 6,
}

const modalInput = {
  width: '100%', padding: '10px 12px',
  border: `1.5px solid ${BORDER}`, borderRadius: 8,
  fontSize: 13.5, fontFamily: FONT, color: TEXT,
  background: '#fff', boxSizing: 'border-box',
}