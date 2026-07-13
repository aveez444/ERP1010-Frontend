// pages/shared/vendors/VendorDetail.jsx
import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from "../../../components/Toast"

const PRIMARY = '#122C41'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"
const LABEL = '#6b7280'
const TEXT = '#1a1a2e'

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

const STATUS_COLORS = {
  ACTIVE: { bg: '#f0fdf4', color: '#16a34a', dot: '#22c55e', label: 'Active' },
  INACTIVE: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500', label: 'Inactive' },
  BLACKLISTED: { bg: '#fef2f2', color: '#991b1b', dot: '#ef4444', label: 'Blacklisted' },
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#64748b', dot: '#94a3b8', label: status || '—' }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      background: s.bg, color: s.color,
      fontSize: 12, fontWeight: 700, fontFamily: FONT,
      padding: '5px 12px', borderRadius: 99,
    }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, display: 'inline-block', flexShrink: 0 }} />
      {s.label}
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

function StatCard({ label, value, color }) {
  return (
    <div style={{
      background: '#fff',
      borderRadius: 10,
      padding: '16px 20px',
      border: `1px solid ${BORDER}`,
    }}>
      <div style={{ fontSize: 12, color: LABEL, marginBottom: 4 }}>{label}</div>
      <div style={{ fontWeight: 600, color: color || TEXT }}>{value}</div>
    </div>
  )
}

export default function VendorDetail({ role = 'shared' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [vendor, setVendor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const fetchVendor = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(`/vendors/${id}/`)
      setVendor(res.data)
    } catch (err) {
      console.error('Error fetching vendor:', err)
      setToast('Failed to load vendor details')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchVendor()
  }, [fetchVendor])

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
        <button onClick={() => navigate(-1)} style={{ marginTop: 16, ...actionBtn }}>Go Back</button>
      </div>
    )
  }

  const primaryContact = vendor.contacts?.find(c => c.is_primary) || vendor.contacts?.[0]
  const primaryAddress = vendor.addresses?.find(a => a.address_type === 'BILLING') || vendor.addresses?.[0]
  const primaryBank = vendor.bank_details?.find(b => b.is_primary) || vendor.bank_details?.[0]
  
  // Safe rating value
  const ratingValue = typeof vendor.rating === 'number' ? vendor.rating : parseFloat(vendor.rating) || 0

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
            onClick={() => navigate(-1)}
            style={{ width: 36, height: 36, borderRadius: 9, border: '1.5px solid #e5e7eb', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>
                {vendor.name}
              </h1>
              <StatusBadge status={vendor.status} />
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#64748b' }}>
              {VENDOR_TYPE_LABELS[vendor.vendor_type]} • {CATEGORY_LABELS[vendor.category]}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => navigate(`/${role}/vendors/${id}/edit`)}
            style={outlineBtn}
          >
            <Icon d={ic.edit} size={14} color={PRIMARY} /> Edit Vendor
          </button>
        </div>
      </div>

      {/* Sub-header info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, fontSize: 13.5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#374151', fontWeight: 600 }}>
          <Icon d={ic.building} size={14} color="#6b7280" />
          {VENDOR_TYPE_LABELS[vendor.vendor_type]} • {CATEGORY_LABELS[vendor.category]}
        </div>
        <span style={{ color: '#d1d5db' }}>|</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#374151' }}>
          <Icon d={ic.user} size={14} color="#6b7280" />
          Created by {vendor.created_by_name || 'System'} on {new Date(vendor.created_at).toLocaleDateString()}
        </div>
        <span style={{ color: '#d1d5db' }}>|</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#374151' }}>
          <Icon d={ic.document} size={14} color="#6b7280" />
          Code: <span style={{ fontFamily: 'monospace' }}>{vendor.vendor_code}</span>
        </div>
      </div>

      <div style={{ animation: 'fadeUp .3s ease' }}>
        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          <StatCard label="Status" value={STATUS_LABELS[vendor.status]} color={vendor.status === 'ACTIVE' ? '#16a34a' : vendor.status === 'BLACKLISTED' ? '#dc2626' : '#f59e0b'} />
          <StatCard label="Approval Status" value={vendor.is_approved ? 'Approved' : 'Pending Approval'} color={vendor.is_approved ? '#16a34a' : '#f59e0b'} />
          <StatCard label="Rating" value={<RatingStars rating={ratingValue} />} />
          <StatCard label="Vendor Code" value={vendor.vendor_code} />
        </div>

        {/* Main Content Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Left Column */}
          <div>
            {/* Basic Information */}
            <Section title="Basic Information">
              <InfoRow label="Vendor Name" value={vendor.name} />
              <InfoRow label="Vendor Code" value={vendor.vendor_code} monospace />
              <InfoRow label="Vendor Type" value={VENDOR_TYPE_LABELS[vendor.vendor_type]} />
              <InfoRow label="Category" value={CATEGORY_LABELS[vendor.category]} />
              <InfoRow label="GSTIN" value={vendor.gstin || '—'} monospace />
              <InfoRow label="PAN" value={vendor.pan || '—'} monospace />
              <InfoRow label="MSME Registered" value={vendor.msme_registered ? 'Yes' : 'No'} />
              {vendor.msme_registered && <InfoRow label="MSME Number" value={vendor.msme_number} />}
            </Section>

            {/* Contact Information */}
            <Section title="Contact Information">
              {primaryContact ? (
                <>
                  <InfoRow label="Primary Contact" value={primaryContact.name} />
                  <InfoRow label="Designation" value={primaryContact.designation || '—'} />
                  <div style={{ display: 'flex', borderBottom: `1px solid #f1f5f9`, padding: '10px 0' }}>
                    <div style={{ width: '35%', fontSize: '13px', color: LABEL, fontWeight: 500 }}>Email & Phone</div>
                    <div style={{ width: '65%', fontSize: '13px', color: TEXT }}>
                      <div>{primaryContact.email || '—'}</div>
                      <div>{primaryContact.phone || '—'}</div>
                    </div>
                  </div>
                </>
              ) : (
                <p style={{ color: '#94a3b8', textAlign: 'center', padding: 20 }}>No contacts added</p>
              )}
              {vendor.contacts?.length > 1 && (
                <details style={{ marginTop: 12 }}>
                  <summary style={{ fontSize: 12, color: PRIMARY, cursor: 'pointer', fontWeight: 500 }}>Other Contacts ({vendor.contacts.length - 1})</summary>
                  <div style={{ marginTop: 12 }}>
                    {vendor.contacts.filter(c => !c.is_primary).map((contact, idx) => (
                      <div key={idx} style={{ padding: '10px 0', borderTop: `1px solid #f1f5f9` }}>
                        <div style={{ fontWeight: 600 }}>{contact.name}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{contact.designation}</div>
                        <div style={{ fontSize: 12 }}>{contact.email} • {contact.phone}</div>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </Section>

            {/* Commercial Terms */}
            <Section title="Commercial Terms">
              <InfoRow label="Currency" value={vendor.currency || 'INR'} />
              <InfoRow label="Credit Days" value={vendor.credit_days ? `${vendor.credit_days} days` : '—'} />
              <InfoRow label="Lead Time" value={vendor.lead_time_days ? `${vendor.lead_time_days} days` : '—'} />
              <InfoRow label="Payment Terms" value={vendor.payment_terms || '—'} />
            </Section>
          </div>

          {/* Right Column */}
          <div>
            {/* Addresses */}
            <Section title="Addresses">
              {primaryAddress ? (
                <>
                  <div style={{ marginBottom: 16 }}>
                    <span style={{ fontSize: 12, color: '#64748b' }}>Billing Address</span>
                    <div style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5 }}>
                      {primaryAddress.line1}<br />
                      {primaryAddress.line2 && <>{primaryAddress.line2}<br /></>}
                      {primaryAddress.city}, {primaryAddress.state} - {primaryAddress.pincode}<br />
                      {primaryAddress.country}
                    </div>
                    {primaryAddress.gstin_for_address && (
                      <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>
                        GSTIN: {primaryAddress.gstin_for_address}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <p style={{ color: '#94a3b8', textAlign: 'center', padding: 20 }}>No addresses added</p>
              )}
              {vendor.addresses?.filter(a => a.address_type !== 'BILLING').length > 0 && (
                <details style={{ marginTop: 12 }}>
                  <summary style={{ fontSize: 12, color: PRIMARY, cursor: 'pointer', fontWeight: 500 }}>Shipping Addresses</summary>
                  <div style={{ marginTop: 12 }}>
                    {vendor.addresses.filter(a => a.address_type === 'SHIPPING').map((address, idx) => (
                      <div key={idx} style={{ padding: '12px 0', borderTop: `1px solid #f1f5f9` }}>
                        <div>{address.line1}</div>
                        {address.line2 && <div>{address.line2}</div>}
                        <div>{address.city}, {address.state} - {address.pincode}</div>
                        <div>{address.country}</div>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </Section>

            {/* Bank Accounts */}
            <Section title="Bank Accounts">
              {primaryBank ? (
                <>
                  <InfoRow label="Bank Name" value={primaryBank.bank_name} />
                  <InfoRow label="Account Number" value={`****${primaryBank.account_number?.slice(-4)}`} monospace />
                  <InfoRow label="IFSC Code" value={primaryBank.ifsc} monospace />
                  <InfoRow label="Branch" value={primaryBank.branch || '—'} />
                  <InfoRow label="Account Type" value={ACCOUNT_TYPE_LABELS[primaryBank.account_type] || primaryBank.account_type} />
                </>
              ) : (
                <p style={{ color: '#94a3b8', textAlign: 'center', padding: 20 }}>No bank accounts added</p>
              )}
              {vendor.bank_details?.filter(b => !b.is_primary).length > 0 && (
                <details style={{ marginTop: 12 }}>
                  <summary style={{ fontSize: 12, color: PRIMARY, cursor: 'pointer', fontWeight: 500 }}>Other Accounts ({vendor.bank_details.length - 1})</summary>
                  <div style={{ marginTop: 12 }}>
                    {vendor.bank_details.filter(b => !b.is_primary).map((bank, idx) => (
                      <div key={idx} style={{ padding: '12px 0', borderTop: `1px solid #f1f5f9` }}>
                        <div style={{ fontWeight: 600 }}>{bank.bank_name}</div>
                        <div>Account: ****{bank.account_number?.slice(-4)}</div>
                        <div>IFSC: {bank.ifsc}</div>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </Section>

            {/* Documents */}
            {vendor.documents?.length > 0 && (
              <Section title="Documents">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {vendor.documents.map((doc, idx) => {
                    const fileUrl = doc.file_url || doc.file
                    const fileName = fileUrl?.split('/').pop() || 'Document'
                    return (
                      <div key={idx} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '12px 14px', background: '#fafafa', borderRadius: 10,
                        border: `1px solid ${BORDER}`, transition: 'all .15s',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 38, height: 38, borderRadius: 8,
                            background: '#EEF3FF', display: 'flex', alignItems: 'center',
                            justifyContent: 'center', flexShrink: 0,
                          }}>
                            <Icon d={ic.file} size={18} color={PRIMARY} />
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: TEXT }}>
                              {doc.doc_type?.replace(/_/g, ' ') || 'Document'}
                            </div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>
                              {new Date(doc.uploaded_at).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        {fileUrl && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <a href={fileUrl} target="_blank" rel="noopener noreferrer" style={{
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              width: 30, height: 30, borderRadius: 6,
                              border: `1px solid ${BORDER}`, background: '#fff',
                            }}>
                              <Icon d={ic.eye} size={13} color="#6b7280" />
                            </a>
                            <a href={fileUrl} download style={{
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              width: 30, height: 30, borderRadius: 6,
                              border: `1px solid ${BORDER}`, background: '#fff',
                            }}>
                              <Icon d={ic.download} size={13} color="#6b7280" />
                            </a>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </Section>
            )}
          </div>
        </div>

        {/* Blacklist Reason */}
        {vendor.blacklist_reason && (
          <div style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 10,
            padding: '16px 20px',
            marginTop: 20,
          }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#dc2626', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon d={ic.xCircle} size={16} color="#dc2626" /> Blacklist Reason
            </div>
            <div style={{ fontSize: 13, color: '#991b1b' }}>{vendor.blacklist_reason}</div>
          </div>
        )}
      </div>
    </div>
  )
}

const actionBtn = {
  display: 'flex', alignItems: 'center', gap: 8,
  padding: '10px 20px', borderRadius: 8,
  fontSize: 13, fontWeight: 600, cursor: 'pointer',
  fontFamily: FONT, background: '#fff', border: `1.5px solid #e5e7eb`,
  color: '#374151',
}

const outlineBtn = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '8px 18px', border: `1.5px solid ${PRIMARY}`,
  borderRadius: 8, background: '#fff', color: PRIMARY,
  fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
}