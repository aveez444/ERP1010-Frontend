// pages/shared/vendors/VendorEdit.jsx
import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from "../../../components/Toast"

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"
const LABEL = '#6b7280'
const TEXT = '#1a1a2e'

const VENDOR_TYPES = [
  { value: 'SUPPLIER', label: 'Supplier' },
  { value: 'CONTRACTOR', label: 'Contractor' },
  { value: 'SUBCONTRACTOR', label: 'Sub-Contractor' },
  { value: 'SERVICE', label: 'Service Provider' },
]

const CATEGORIES = [
  { value: 'MECHANICAL', label: 'Mechanical' },
  { value: 'ELECTRICAL', label: 'Electrical' },
  { value: 'RAW_MATERIAL', label: 'Raw Material' },
  { value: 'CONSUMABLE', label: 'Consumable' },
  { value: 'CIVIL', label: 'Civil' },
  { value: 'IT', label: 'IT / Software' },
  { value: 'LOGISTICS', label: 'Logistics / Transport' },
  { value: 'OTHER', label: 'Other' },
]

const STATUSES = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
]

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'JPY']

const ADDRESS_TYPES = [
  { value: 'BILLING', label: 'Billing Address' },
  { value: 'SHIPPING', label: 'Shipping Address' },
  { value: 'REGISTERED', label: 'Registered Office' },
  { value: 'PLANT', label: 'Plant / Warehouse' },
]

const ACCOUNT_TYPES = [
  { value: 'CURRENT', label: 'Current Account' },
  { value: 'SAVINGS', label: 'Savings Account' },
  { value: 'CC', label: 'Cash Credit' },
]

const Icon = ({ d, size = 16, color = 'currentColor', fill = 'none' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  plus: 'M12 5v14M5 12h14',
  trash: 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  building: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  bank: 'M3 10h18M6 14h2m4 0h2m4 0h2M4 21h16a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2z',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
}

export default function VendorEdit({ role = 'shared' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('general')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    vendor_type: 'SUPPLIER',
    category: 'RAW_MATERIAL',
    status: 'ACTIVE',
    currency: 'INR',
    credit_days: 30,
    lead_time_days: 7,
    payment_terms: '',
    notes: '',
    rating: 0,
    legacy_vendor_code: '',
    vendor_code: '',

    // Tax
    gstin: '',
    pan: '',
    msme_registered: false,
    msme_number: '',

    // Nested Relations
    contacts: [],
    addresses: [],
    bank_details: [],
  })

  // Load Vendor Data
  const loadVendor = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(`/vendors/${id}/`)
      const v = res.data
      setFormData({
        name: v.name || '',
        vendor_type: v.vendor_type || 'SUPPLIER',
        category: v.category || 'RAW_MATERIAL',
        status: v.status || 'ACTIVE',
        currency: v.currency || 'INR',
        credit_days: v.credit_days ?? 30,
        lead_time_days: v.lead_time_days ?? 7,
        payment_terms: v.payment_terms || '',
        notes: v.notes || '',
        rating: v.rating ?? 0,
        legacy_vendor_code: v.legacy_vendor_code || '',
        vendor_code: v.vendor_code || '',

        gstin: v.gstin || '',
        pan: v.pan || '',
        msme_registered: !!v.msme_registered,
        msme_number: v.msme_number || '',

        contacts: (v.contacts || []).map(c => ({
          id: c.id,
          name: c.name || '',
          designation: c.designation || '',
          email: c.email || '',
          phone: c.phone || '',
          is_primary: !!c.is_primary,
        })),

        addresses: (v.addresses || []).map(a => ({
          id: a.id,
          address_type: a.address_type || 'BILLING',
          line1: a.line1 || '',
          line2: a.line2 || '',
          city: a.city || '',
          state: a.state || '',
          pincode: a.pincode || '',
          country: a.country || 'India',
          gstin_for_address: a.gstin_for_address || '',
          is_primary: !!a.is_primary,
        })),

        bank_details: (v.bank_details || []).map(b => ({
          id: b.id,
          bank_name: b.bank_name || '',
          account_number: b.account_number || '',
          ifsc: b.ifsc || '',
          branch: b.branch || '',
          account_type: b.account_type || 'CURRENT',
          is_primary: !!b.is_primary,
        })),
      })
    } catch (err) {
      console.error('Failed to load vendor:', err)
      setToast('Failed to load vendor profile')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadVendor()
  }, [loadVendor])

  // Field change helpers
  const handleFieldChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // Contacts handlers
  const handleAddContact = () => {
    setFormData(prev => ({
      ...prev,
      contacts: [
        ...prev.contacts,
        {
          name: '',
          designation: '',
          email: '',
          phone: '',
          is_primary: prev.contacts.length === 0,
        },
      ],
    }))
  }

  const handleContactChange = (idx, field, value) => {
    setFormData(prev => {
      const updated = [...prev.contacts]
      if (field === 'is_primary' && value) {
        updated.forEach((c, i) => { c.is_primary = i === idx })
      } else {
        updated[idx] = { ...updated[idx], [field]: value }
      }
      return { ...prev, contacts: updated }
    })
  }

  const handleRemoveContact = (idx) => {
    setFormData(prev => {
      const updated = prev.contacts.filter((_, i) => i !== idx)
      if (updated.length > 0 && !updated.some(c => c.is_primary)) {
        updated[0].is_primary = true
      }
      return { ...prev, contacts: updated }
    })
  }

  // Address handlers
  const handleAddAddress = () => {
    setFormData(prev => ({
      ...prev,
      addresses: [
        ...prev.addresses,
        {
          address_type: 'BILLING',
          line1: '',
          line2: '',
          city: '',
          state: '',
          pincode: '',
          country: 'India',
          gstin_for_address: '',
          is_primary: prev.addresses.length === 0,
        },
      ],
    }))
  }

  const handleAddressChange = (idx, field, value) => {
    setFormData(prev => {
      const updated = [...prev.addresses]
      if (field === 'is_primary' && value) {
        updated.forEach((a, i) => { a.is_primary = i === idx })
      } else {
        updated[idx] = { ...updated[idx], [field]: value }
      }
      return { ...prev, addresses: updated }
    })
  }

  const handleRemoveAddress = (idx) => {
    setFormData(prev => {
      const updated = prev.addresses.filter((_, i) => i !== idx)
      if (updated.length > 0 && !updated.some(a => a.is_primary)) {
        updated[0].is_primary = true
      }
      return { ...prev, addresses: updated }
    })
  }

  // Bank detail handlers
  const handleAddBank = () => {
    setFormData(prev => ({
      ...prev,
      bank_details: [
        ...prev.bank_details,
        {
          bank_name: '',
          account_number: '',
          ifsc: '',
          branch: '',
          account_type: 'CURRENT',
          is_primary: prev.bank_details.length === 0,
        },
      ],
    }))
  }

  const handleBankChange = (idx, field, value) => {
    setFormData(prev => {
      const updated = [...prev.bank_details]
      if (field === 'is_primary' && value) {
        updated.forEach((b, i) => { b.is_primary = i === idx })
      } else {
        updated[idx] = { ...updated[idx], [field]: value }
      }
      return { ...prev, bank_details: updated }
    })
  }

  const handleRemoveBank = (idx) => {
    setFormData(prev => {
      const updated = prev.bank_details.filter((_, i) => i !== idx)
      if (updated.length > 0 && !updated.some(b => b.is_primary)) {
        updated[0].is_primary = true
      }
      return { ...prev, bank_details: updated }
    })
  }

  // Submit Update
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      alert('Vendor name is required.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: formData.name.trim(),
        vendor_type: formData.vendor_type,
        category: formData.category,
        status: formData.status,
        currency: formData.currency,
        credit_days: parseInt(formData.credit_days) || 0,
        lead_time_days: parseInt(formData.lead_time_days) || 0,
        payment_terms: formData.payment_terms.trim(),
        notes: formData.notes.trim(),
        legacy_vendor_code: formData.legacy_vendor_code.trim(),

        gstin: formData.gstin.trim(),
        pan: formData.pan.trim(),
        msme_registered: formData.msme_registered,
        msme_number: formData.msme_registered ? formData.msme_number.trim() : '',

        contacts: formData.contacts.map(c => ({
          name: c.name.trim(),
          designation: c.designation.trim(),
          email: c.email.trim(),
          phone: c.phone.trim(),
          is_primary: c.is_primary,
        })),

        addresses: formData.addresses.map(a => ({
          address_type: a.address_type,
          line1: a.line1.trim(),
          line2: a.line2.trim(),
          city: a.city.trim(),
          state: a.state.trim(),
          pincode: a.pincode.trim(),
          country: a.country.trim() || 'India',
          gstin_for_address: a.gstin_for_address.trim(),
          is_primary: a.is_primary,
        })),

        bank_details: formData.bank_details.map(b => ({
          bank_name: b.bank_name.trim(),
          account_number: b.account_number.trim(),
          ifsc: b.ifsc.trim(),
          branch: b.branch.trim(),
          account_type: b.account_type,
          is_primary: b.is_primary,
        })),
      }

      await api.patch(`/vendors/${id}/`, payload)
      setToast('Vendor updated successfully!')
      setTimeout(() => {
        navigate(`/${role}/vendors/${id}`)
      }, 700)
    } catch (err) {
      console.error('Update failed:', err)
      alert(err.response?.data?.detail || JSON.stringify(err.response?.data) || 'Failed to update vendor.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px', fontFamily: FONT }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#94a3b8' }}>
          <div style={{ width: 20, height: 20, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          Loading vendor data...
        </div>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh', paddingBottom: 60 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* ── HEADER ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            onClick={() => navigate(`/${role}/vendors/${id}`)}
            style={{ width: 38, height: 38, borderRadius: 9, border: '1.5px solid #e5e7eb', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>
              Edit Vendor: {formData.name || formData.vendor_code}
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
              Vendor Code: <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{formData.vendor_code}</span>
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            onClick={() => navigate(`/${role}/vendors/${id}`)}
            style={actionBtn}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            style={primaryBtn}
          >
            <Icon d={ic.save} size={15} color="#fff" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* ── NAVIGATION TABS ── */}
      <div style={{ display: 'flex', gap: 6, borderBottom: `1.5px solid ${BORDER}`, marginBottom: 24, overflowX: 'auto' }}>
        {[
          { key: 'general', label: 'General & Commercial', icon: ic.building },
          { key: 'tax', label: 'Tax & Compliance', icon: ic.shield },
          { key: 'contacts', label: `Contacts (${formData.contacts.length})`, icon: ic.user },
          { key: 'addresses', label: `Addresses (${formData.addresses.length})`, icon: ic.building },
          { key: 'banking', label: `Bank Details (${formData.bank_details.length})`, icon: ic.bank },
        ].map(tab => {
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 18px',
                border: 'none',
                borderBottom: isActive ? `2.5px solid ${PRIMARY}` : '2.5px solid transparent',
                background: 'transparent',
                color: isActive ? PRIMARY : '#64748b',
                fontWeight: isActive ? 700 : 500,
                fontSize: 13.5,
                cursor: 'pointer',
                fontFamily: FONT,
                marginBottom: -2,
                whiteSpace: 'nowrap',
              }}
            >
              <Icon d={tab.icon} size={15} color={isActive ? PRIMARY : '#64748b'} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* ── TAB CONTENTS ── */}
      <form onSubmit={handleSubmit}>
        {/* 1. General & Commercial */}
        {activeTab === 'general' && (
          <div style={cardStyle}>
            <h3 style={cardHeading}>General & Commercial Terms</h3>
            <div style={formGrid2}>
              <div>
                <label style={fieldLabel}>Vendor Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => handleFieldChange('name', e.target.value)}
                  style={textInput}
                />
              </div>

              <div>
                <label style={fieldLabel}>Legacy Vendor Code</label>
                <input
                  type="text"
                  value={formData.legacy_vendor_code}
                  onChange={e => handleFieldChange('legacy_vendor_code', e.target.value)}
                  placeholder="e.g., SAP-V-102"
                  style={textInput}
                />
              </div>

              <div>
                <label style={fieldLabel}>Vendor Type *</label>
                <select
                  value={formData.vendor_type}
                  onChange={e => handleFieldChange('vendor_type', e.target.value)}
                  style={selectInput}
                >
                  {VENDOR_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={fieldLabel}>Primary Category *</label>
                <select
                  value={formData.category}
                  onChange={e => handleFieldChange('category', e.target.value)}
                  style={selectInput}
                >
                  {CATEGORIES.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={fieldLabel}>Status *</label>
                <select
                  value={formData.status}
                  onChange={e => handleFieldChange('status', e.target.value)}
                  style={selectInput}
                >
                  {STATUSES.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={fieldLabel}>Billing Currency</label>
                <select
                  value={formData.currency}
                  onChange={e => handleFieldChange('currency', e.target.value)}
                  style={selectInput}
                >
                  {CURRENCIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={fieldLabel}>Credit Days</label>
                <input
                  type="number"
                  min="0"
                  value={formData.credit_days}
                  onChange={e => handleFieldChange('credit_days', e.target.value)}
                  style={textInput}
                />
              </div>

              <div>
                <label style={fieldLabel}>Standard Lead Time (Days)</label>
                <input
                  type="number"
                  min="0"
                  value={formData.lead_time_days}
                  onChange={e => handleFieldChange('lead_time_days', e.target.value)}
                  style={textInput}
                />
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <label style={fieldLabel}>Payment Terms</label>
              <input
                type="text"
                value={formData.payment_terms}
                onChange={e => handleFieldChange('payment_terms', e.target.value)}
                placeholder="e.g., 30 days after GRN, 100% advance against PI"
                style={textInput}
              />
            </div>

            <div style={{ marginTop: 16 }}>
              <label style={fieldLabel}>Notes & Internal Remarks</label>
              <textarea
                value={formData.notes}
                onChange={e => handleFieldChange('notes', e.target.value)}
                placeholder="Internal notes for procurement and finance teams..."
                style={{ ...textInput, height: 80, resize: 'vertical' }}
              />
            </div>
          </div>
        )}

        {/* 2. Tax & Compliance */}
        {activeTab === 'tax' && (
          <div style={cardStyle}>
            <h3 style={cardHeading}>Tax Identification & Compliance</h3>
            <div style={formGrid2}>
              <div>
                <label style={fieldLabel}>GSTIN</label>
                <input
                  type="text"
                  maxLength={15}
                  value={formData.gstin}
                  onChange={e => handleFieldChange('gstin', e.target.value.toUpperCase())}
                  placeholder="15-digit GSTIN"
                  style={textInput}
                />
              </div>

              <div>
                <label style={fieldLabel}>PAN Number</label>
                <input
                  type="text"
                  maxLength={10}
                  value={formData.pan}
                  onChange={e => handleFieldChange('pan', e.target.value.toUpperCase())}
                  placeholder="10-character PAN"
                  style={textInput}
                />
              </div>
            </div>

            <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 600, fontSize: 14 }}>
                <input
                  type="checkbox"
                  checked={formData.msme_registered}
                  onChange={e => handleFieldChange('msme_registered', e.target.checked)}
                  style={{ width: 16, height: 16 }}
                />
                Vendor is MSME / Udyam Registered
              </label>

              {formData.msme_registered && (
                <div style={{ marginTop: 14, maxWidth: 400 }}>
                  <label style={fieldLabel}>MSME / Udyam Registration Number *</label>
                  <input
                    type="text"
                    value={formData.msme_number}
                    onChange={e => handleFieldChange('msme_number', e.target.value)}
                    placeholder="e.g., UDYAM-MH-01-0012345"
                    style={textInput}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. Contacts */}
        {activeTab === 'contacts' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ ...cardHeading, margin: 0 }}>Vendor Contacts</h3>
              <button
                type="button"
                onClick={handleAddContact}
                style={{ ...outlineBtn, padding: '6px 14px', fontSize: 12.5 }}
              >
                <Icon d={ic.plus} size={14} color={PRIMARY} /> Add Contact
              </button>
            </div>

            {formData.contacts.length === 0 ? (
              <p style={{ color: '#94a3b8', textAlign: 'center', padding: '30px 0' }}>
                No contacts registered. Click "Add Contact" to create one.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {formData.contacts.map((c, idx) => (
                  <div key={idx} style={nestedCard}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="primary_contact_picker"
                          checked={c.is_primary}
                          onChange={() => handleContactChange(idx, 'is_primary', true)}
                        />
                        Primary Contact
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveContact(idx)}
                        style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}
                      >
                        <Icon d={ic.trash} size={14} color="#dc2626" /> Remove
                      </button>
                    </div>

                    <div style={formGrid4}>
                      <div>
                        <label style={fieldLabel}>Contact Name *</label>
                        <input
                          type="text"
                          required
                          value={c.name}
                          onChange={e => handleContactChange(idx, 'name', e.target.value)}
                          placeholder="Full Name"
                          style={textInput}
                        />
                      </div>
                      <div>
                        <label style={fieldLabel}>Designation</label>
                        <input
                          type="text"
                          value={c.designation}
                          onChange={e => handleContactChange(idx, 'designation', e.target.value)}
                          placeholder="e.g., Sales Manager"
                          style={textInput}
                        />
                      </div>
                      <div>
                        <label style={fieldLabel}>Email Address</label>
                        <input
                          type="email"
                          value={c.email}
                          onChange={e => handleContactChange(idx, 'email', e.target.value)}
                          placeholder="email@vendor.com"
                          style={textInput}
                        />
                      </div>
                      <div>
                        <label style={fieldLabel}>Phone Number</label>
                        <input
                          type="text"
                          value={c.phone}
                          onChange={e => handleContactChange(idx, 'phone', e.target.value)}
                          placeholder="+91 9876543210"
                          style={textInput}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. Addresses */}
        {activeTab === 'addresses' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ ...cardHeading, margin: 0 }}>Vendor Addresses</h3>
              <button
                type="button"
                onClick={handleAddAddress}
                style={{ ...outlineBtn, padding: '6px 14px', fontSize: 12.5 }}
              >
                <Icon d={ic.plus} size={14} color={PRIMARY} /> Add Address
              </button>
            </div>

            {formData.addresses.length === 0 ? (
              <p style={{ color: '#94a3b8', textAlign: 'center', padding: '30px 0' }}>
                No addresses added. Click "Add Address" to create one.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {formData.addresses.map((a, idx) => (
                  <div key={idx} style={nestedCard}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="primary_address_picker"
                          checked={a.is_primary}
                          onChange={() => handleAddressChange(idx, 'is_primary', true)}
                        />
                        Primary Address
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveAddress(idx)}
                        style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}
                      >
                        <Icon d={ic.trash} size={14} color="#dc2626" /> Remove
                      </button>
                    </div>

                    <div style={formGrid3}>
                      <div>
                        <label style={fieldLabel}>Address Type</label>
                        <select
                          value={a.address_type}
                          onChange={e => handleAddressChange(idx, 'address_type', e.target.value)}
                          style={selectInput}
                        >
                          {ADDRESS_TYPES.map(t => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                          ))}
                        </select>
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={fieldLabel}>Address Line 1 *</label>
                        <input
                          type="text"
                          required
                          value={a.line1}
                          onChange={e => handleAddressChange(idx, 'line1', e.target.value)}
                          placeholder="Building, street, plot"
                          style={textInput}
                        />
                      </div>

                      <div style={{ gridColumn: 'span 3' }}>
                        <label style={fieldLabel}>Address Line 2</label>
                        <input
                          type="text"
                          value={a.line2}
                          onChange={e => handleAddressChange(idx, 'line2', e.target.value)}
                          placeholder="Landmark, area"
                          style={textInput}
                        />
                      </div>

                      <div>
                        <label style={fieldLabel}>City *</label>
                        <input
                          type="text"
                          required
                          value={a.city}
                          onChange={e => handleAddressChange(idx, 'city', e.target.value)}
                          style={textInput}
                        />
                      </div>

                      <div>
                        <label style={fieldLabel}>State *</label>
                        <input
                          type="text"
                          required
                          value={a.state}
                          onChange={e => handleAddressChange(idx, 'state', e.target.value)}
                          style={textInput}
                        />
                      </div>

                      <div>
                        <label style={fieldLabel}>PIN Code *</label>
                        <input
                          type="text"
                          required
                          value={a.pincode}
                          onChange={e => handleAddressChange(idx, 'pincode', e.target.value)}
                          style={textInput}
                        />
                      </div>

                      <div>
                        <label style={fieldLabel}>Country</label>
                        <input
                          type="text"
                          value={a.country}
                          onChange={e => handleAddressChange(idx, 'country', e.target.value)}
                          style={textInput}
                        />
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={fieldLabel}>Branch GSTIN (Optional)</label>
                        <input
                          type="text"
                          maxLength={15}
                          value={a.gstin_for_address}
                          onChange={e => handleAddressChange(idx, 'gstin_for_address', e.target.value.toUpperCase())}
                          placeholder="GSTIN for this state/branch"
                          style={textInput}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 5. Banking Details */}
        {activeTab === 'banking' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3 style={{ ...cardHeading, margin: 0 }}>Vendor Bank Details</h3>
              <button
                type="button"
                onClick={handleAddBank}
                style={{ ...outlineBtn, padding: '6px 14px', fontSize: 12.5 }}
              >
                <Icon d={ic.plus} size={14} color={PRIMARY} /> Add Bank Account
              </button>
            </div>

            {formData.bank_details.length === 0 ? (
              <p style={{ color: '#94a3b8', textAlign: 'center', padding: '30px 0' }}>
                No bank accounts added. Click "Add Bank Account" to create one.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {formData.bank_details.map((b, idx) => (
                  <div key={idx} style={nestedCard}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="primary_bank_picker"
                          checked={b.is_primary}
                          onChange={() => handleBankChange(idx, 'is_primary', true)}
                        />
                        Primary Settlement Account
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveBank(idx)}
                        style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}
                      >
                        <Icon d={ic.trash} size={14} color="#dc2626" /> Remove
                      </button>
                    </div>

                    <div style={formGrid3}>
                      <div>
                        <label style={fieldLabel}>Bank Name *</label>
                        <input
                          type="text"
                          required
                          value={b.bank_name}
                          onChange={e => handleBankChange(idx, 'bank_name', e.target.value)}
                          placeholder="e.g., HDFC Bank"
                          style={textInput}
                        />
                      </div>

                      <div>
                        <label style={fieldLabel}>Account Number *</label>
                        <input
                          type="text"
                          required
                          value={b.account_number}
                          onChange={e => handleBankChange(idx, 'account_number', e.target.value)}
                          placeholder="Account Number"
                          style={textInput}
                        />
                      </div>

                      <div>
                        <label style={fieldLabel}>IFSC Code *</label>
                        <input
                          type="text"
                          required
                          value={b.ifsc}
                          onChange={e => handleBankChange(idx, 'ifsc', e.target.value.toUpperCase())}
                          placeholder="e.g., HDFC0001234"
                          style={textInput}
                        />
                      </div>

                      <div>
                        <label style={fieldLabel}>Branch</label>
                        <input
                          type="text"
                          value={b.branch}
                          onChange={e => handleBankChange(idx, 'branch', e.target.value)}
                          placeholder="Branch location"
                          style={textInput}
                        />
                      </div>

                      <div>
                        <label style={fieldLabel}>Account Type</label>
                        <select
                          value={b.account_type}
                          onChange={e => handleBankChange(idx, 'account_type', e.target.value)}
                          style={selectInput}
                        >
                          {ACCOUNT_TYPES.map(t => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Save Footer Bar */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 24 }}>
          <button
            type="button"
            onClick={() => navigate(`/${role}/vendors/${id}`)}
            style={actionBtn}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            style={primaryBtn}
          >
            <Icon d={ic.save} size={15} color="#fff" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}

const cardStyle = {
  background: '#fff',
  borderRadius: 12,
  padding: '24px',
  border: `1px solid ${BORDER}`,
  boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
}

const cardHeading = {
  margin: '0 0 20px',
  fontSize: 16,
  fontWeight: 700,
  color: PRIMARY,
}

const nestedCard = {
  background: '#f8fafc',
  border: `1.5px solid ${BORDER}`,
  borderRadius: 10,
  padding: '16px',
}

const fieldLabel = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: LABEL,
  marginBottom: 6,
}

const textInput = {
  width: '100%',
  padding: '9px 12px',
  border: `1.5px solid ${BORDER}`,
  borderRadius: 7,
  fontSize: 13.5,
  fontFamily: FONT,
  color: TEXT,
  background: '#fff',
  boxSizing: 'border-box',
  outline: 'none',
}

const selectInput = {
  ...textInput,
  cursor: 'pointer',
}

const formGrid2 = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, 1fr)',
  gap: 16,
}

const formGrid3 = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: 14,
}

const formGrid4 = {
  display: 'grid',
  gridTemplateColumns: 'repeat(4, 1fr)',
  gap: 14,
}

const actionBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '9px 18px',
  borderRadius: 8,
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: FONT,
  background: '#fff',
  border: `1.5px solid ${BORDER}`,
  color: '#374151',
}

const outlineBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '9px 18px',
  border: `1.5px solid ${PRIMARY}`,
  borderRadius: 8,
  background: '#fff',
  color: PRIMARY,
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: FONT,
}

const primaryBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '9px 22px',
  border: 'none',
  borderRadius: 8,
  background: PRIMARY,
  color: '#fff',
  fontSize: 13.5,
  fontWeight: 700,
  cursor: 'pointer',
  fontFamily: FONT,
}