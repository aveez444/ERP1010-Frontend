// components/modals/NewVendorModal.jsx
import { useState, useRef } from 'react'
import api from '../../api/axios'

const FONT = "'Inter', 'Segoe UI', sans-serif"
const PRIMARY = '#122C41'
const BORDER = '#d1d5db'
const LABEL_COLOR = '#6b7280'
const TEXT = '#1a1a2e'

const baseInput = {
  border: `1px solid ${BORDER}`,
  borderRadius: 7,
  padding: '12px 14px',
  fontSize: '14px',
  fontFamily: FONT,
  color: TEXT,
  outline: 'none',
  background: '#fff',
  width: '100%',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s',
}

const selectBase = {
  ...baseInput,
  appearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 13px center',
  paddingRight: 38,
  cursor: 'pointer',
}

function Field({ label, children, required, style }) {
  return (
    <div style={{ position: 'relative', ...style }}>
      <span style={{
        position: 'absolute', top: -9, left: 10,
        background: '#fff', padding: '0 4px',
        fontSize: '11px', fontWeight: 600,
        color: LABEL_COLOR, fontFamily: FONT,
        zIndex: 1, pointerEvents: 'none',
      }}>
        {label}{required && ' *'}
      </span>
      {children}
    </div>
  )
}

function StepIndicator({ step, onStepChange }) {
  const steps = [
    { n: 1, label: 'Basic Details' },
    { n: 2, label: 'Contacts' },
    { n: 3, label: 'Address' },
    { n: 4, label: 'Bank Accounts' },
  ]

  const handleStepClick = (stepNumber) => {
    // Only allow going back to previous steps
    if (stepNumber < step) {
      onStepChange(stepNumber)
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 32 }}>
      {steps.map((s, idx) => {
        const done = step > s.n
        const active = step === s.n

        return (
          <div key={s.n} style={{ display: 'flex', alignItems: 'center' }}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                cursor: s.n < step ? 'pointer' : 'default',
                opacity: 1,
              }}
              onClick={() => s.n < step && handleStepClick(s.n)}
            >
              <div style={{
                width: 38, height: 38, borderRadius: '50%',
                background: active || done ? PRIMARY : '#fff',
                border: `2px solid ${active || done ? PRIMARY : '#d1d5db'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: active || done ? '#fff' : '#9ca3af',
                fontWeight: 700, fontSize: '15px', fontFamily: FONT,
                transition: 'all 0.2s ease',
              }}>
                {done ? (
                  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : s.n}
              </div>
              <div style={{
                fontSize: '11px',
                fontWeight: active ? 700 : 500,
                color: active ? PRIMARY : '#9ca3af',
                textAlign: 'center',
              }}>
                {s.label}
              </div>
            </div>
            {idx < steps.length - 1 && (
              <div style={{
                width: 80, height: 2,
                background: step > s.n ? PRIMARY : '#d1d5db',
                margin: '0 8px 20px',
                transition: 'background 0.3s ease',
              }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

function ContactCard({ contact, index, onUpdate, onRemove }) {
  return (
    <div style={{
      border: `1px solid ${BORDER}`,
      borderRadius: 10,
      padding: '16px',
      marginBottom: 12,
      background: '#fafafa',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY }}>Contact {index + 1}</span>
        {onRemove && (
          <button onClick={onRemove} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Name">
          <input
            style={baseInput}
            value={contact.name}
            onChange={e => onUpdate({ ...contact, name: e.target.value })}
            placeholder="Full name"
          />
        </Field>
        <Field label="Designation">
          <input
            style={baseInput}
            value={contact.designation}
            onChange={e => onUpdate({ ...contact, designation: e.target.value })}
            placeholder="e.g. Procurement Manager"
          />
        </Field>
        <Field label="Email">
          <input
            style={baseInput}
            type="email"
            value={contact.email}
            onChange={e => onUpdate({ ...contact, email: e.target.value })}
            placeholder="contact@company.com"
          />
        </Field>
        <Field label="Phone">
          <input
            style={baseInput}
            value={contact.phone}
            onChange={e => onUpdate({ ...contact, phone: e.target.value })}
            placeholder="+91 XXXXX XXXXX"
          />
        </Field>
      </div>
      <div style={{ marginTop: 12 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={contact.is_primary}
            onChange={e => onUpdate({ ...contact, is_primary: e.target.checked })}
            style={{ width: 16, height: 16, cursor: 'pointer' }}
          />
          <span style={{ fontSize: '12px', color: '#64748b' }}>Primary Contact</span>
        </label>
      </div>
    </div>
  )
}

function AddressCard({ address, index, onUpdate, onRemove }) {
  return (
    <div style={{
      border: `1px solid ${BORDER}`,
      borderRadius: 10,
      padding: '16px',
      marginBottom: 12,
      background: '#fafafa',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY }}>Address {index + 1}</span>
        {onRemove && (
          <button onClick={onRemove} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Address Type">
          <select
            style={selectBase}
            value={address.address_type}
            onChange={e => onUpdate({ ...address, address_type: e.target.value })}
          >
            <option value="BILLING">Billing</option>
            <option value="SHIPPING">Shipping</option>
          </select>
        </Field>
        <div />
        <Field label="Address Line 1">
          <input
            style={baseInput}
            value={address.line1}
            onChange={e => onUpdate({ ...address, line1: e.target.value })}
            placeholder="Street address"
          />
        </Field>
        <Field label="Address Line 2">
          <input
            style={baseInput}
            value={address.line2}
            onChange={e => onUpdate({ ...address, line2: e.target.value })}
            placeholder="Apartment, suite, etc."
          />
        </Field>
        <Field label="City">
          <input
            style={baseInput}
            value={address.city}
            onChange={e => onUpdate({ ...address, city: e.target.value })}
            placeholder="City"
          />
        </Field>
        <Field label="State">
          <input
            style={baseInput}
            value={address.state}
            onChange={e => onUpdate({ ...address, state: e.target.value })}
            placeholder="State"
          />
        </Field>
        <Field label="Pincode">
          <input
            style={baseInput}
            value={address.pincode}
            onChange={e => onUpdate({ ...address, pincode: e.target.value })}
            placeholder="Postal code"
          />
        </Field>
        <Field label="Country">
          <input
            style={baseInput}
            value={address.country}
            onChange={e => onUpdate({ ...address, country: e.target.value })}
            placeholder="Country"
          />
        </Field>
        <Field label="GSTIN (for this address)">
          <input
            style={baseInput}
            value={address.gstin_for_address || ''}
            onChange={e => onUpdate({ ...address, gstin_for_address: e.target.value })}
            placeholder="Branch GSTIN if different"
          />
        </Field>
      </div>
    </div>
  )
}

function BankCard({ bank, index, onUpdate, onRemove }) {
  return (
    <div style={{
      border: `1px solid ${BORDER}`,
      borderRadius: 10,
      padding: '16px',
      marginBottom: 12,
      background: '#fafafa',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY }}>Bank Account {index + 1}</span>
        {onRemove && (
          <button onClick={onRemove} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Bank Name">
          <input
            style={baseInput}
            value={bank.bank_name}
            onChange={e => onUpdate({ ...bank, bank_name: e.target.value })}
            placeholder="Bank name"
          />
        </Field>
        <Field label="Account Number">
          <input
            style={baseInput}
            value={bank.account_number}
            onChange={e => onUpdate({ ...bank, account_number: e.target.value })}
            placeholder="Account number"
          />
        </Field>
        <Field label="IFSC Code">
          <input
            style={baseInput}
            value={bank.ifsc}
            onChange={e => onUpdate({ ...bank, ifsc: e.target.value })}
            placeholder="IFSC code"
          />
        </Field>
        <Field label="Branch">
          <input
            style={baseInput}
            value={bank.branch}
            onChange={e => onUpdate({ ...bank, branch: e.target.value })}
            placeholder="Branch name"
          />
        </Field>
        <Field label="Account Type">
          <select
            style={selectBase}
            value={bank.account_type}
            onChange={e => onUpdate({ ...bank, account_type: e.target.value })}
          >
            <option value="SAVINGS">Savings</option>
            <option value="CURRENT">Current</option>
            <option value="CC">Cash Credit</option>
          </select>
        </Field>
      </div>
      <div style={{ marginTop: 12 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={bank.is_primary}
            onChange={e => onUpdate({ ...bank, is_primary: e.target.checked })}
            style={{ width: 16, height: 16, cursor: 'pointer' }}
          />
          <span style={{ fontSize: '12px', color: '#64748b' }}>Primary Bank Account</span>
        </label>
      </div>
    </div>
  )
}

export default function NewVendorModal({ open, onClose, onSuccess }) {
  const [step, setStep] = useState(1)
  const [submitting, setSubmitting] = useState(false)

  // Step 1: Basic Details
  const [basicDetails, setBasicDetails] = useState({
    name: '',
    vendor_type: 'SUPPLIER',
    category: 'OTHER',
    gstin: '',
    pan: '',
    msme_registered: false,
    msme_number: '',
    payment_terms: '',
    credit_days: 0,
    currency: 'INR',
    lead_time_days: 0,
  })

  // Step 2: Contacts
  const [contacts, setContacts] = useState([
    { name: '', designation: '', email: '', phone: '', is_primary: true }
  ])

  // Step 3: Addresses
  const [addresses, setAddresses] = useState([
    { address_type: 'BILLING', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India', gstin_for_address: '' }
  ])

  // Step 4: Bank Accounts
  const [bankDetails, setBankDetails] = useState([
    { bank_name: '', account_number: '', ifsc: '', branch: '', account_type: 'CURRENT', is_primary: true }
  ])

  // Documents
  const [documents, setDocuments] = useState([])
  const fileRef = useRef()

  const validateStep1 = () => {
    if (!basicDetails.name.trim()) {
      alert('Vendor Name is required')
      return false
    }
    if (basicDetails.msme_registered && !basicDetails.msme_number.trim()) {
      alert('MSME Number is required when MSME Registration is checked')
      return false
    }
    return true
  }

  const validateStep2 = () => {
    for (let i = 0; i < contacts.length; i++) {
      if (!contacts[i].name.trim()) {
        alert(`Contact ${i + 1}: Name is required`)
        return false
      }
    }
    // Ensure at least one primary contact
    const hasPrimary = contacts.some(c => c.is_primary)
    if (!hasPrimary && contacts.length > 0) {
      alert('Please set at least one contact as Primary')
      return false
    }
    return true
  }

  const validateStep3 = () => {
    for (let i = 0; i < addresses.length; i++) {
      const addr = addresses[i]
      if (!addr.line1.trim()) {
        alert(`Address ${i + 1}: Line 1 is required`)
        return false
      }
      if (!addr.city.trim()) {
        alert(`Address ${i + 1}: City is required`)
        return false
      }
      if (!addr.state.trim()) {
        alert(`Address ${i + 1}: State is required`)
        return false
      }
      if (!addr.pincode.trim()) {
        alert(`Address ${i + 1}: Pincode is required`)
        return false
      }
    }
    return true
  }

  const validateStep4 = () => {
    for (let i = 0; i < bankDetails.length; i++) {
      const bank = bankDetails[i]
      if (!bank.bank_name.trim()) {
        alert(`Bank Account ${i + 1}: Bank Name is required`)
        return false
      }
      if (!bank.account_number.trim()) {
        alert(`Bank Account ${i + 1}: Account Number is required`)
        return false
      }
      if (!bank.ifsc.trim()) {
        alert(`Bank Account ${i + 1}: IFSC Code is required`)
        return false
      }
    }
    const hasPrimary = bankDetails.some(b => b.is_primary)
    if (!hasPrimary && bankDetails.length > 0) {
      alert('Please set at least one bank account as Primary')
      return false
    }
    return true
  }

  const validateStep = (stepNum) => {
    switch (stepNum) {
      case 1: return validateStep1()
      case 2: return validateStep2()
      case 3: return validateStep3()
      case 4: return validateStep4()
      default: return true
    }
  }

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(step + 1)
    }
  }

  const handleBack = () => {
    setStep(step - 1)
  }

  const handleFileAdd = (e) => {
    const newFiles = Array.from(e.target.files)
    setDocuments(prev => [...prev, ...newFiles])
    e.target.value = ''
  }

  const handleRemoveDocument = (index) => {
    setDocuments(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    // Validate all steps before submit
    if (!validateStep1() || !validateStep2() || !validateStep3() || !validateStep4()) {
      return
    }

    setSubmitting(true)
    try {
      // Create payload
      const cleanStr = (v) => {
        if (!v) return '';
        return String(v).trim().replace(/^\-+/, '');
      };

      const payload = {
        ...basicDetails,
        pan: cleanStr(basicDetails.pan),
        gstin: cleanStr(basicDetails.gstin),
        credit_days: basicDetails.credit_days ? Math.abs(parseInt(basicDetails.credit_days)) : 0,
        lead_time_days: basicDetails.lead_time_days ? Math.abs(parseInt(basicDetails.lead_time_days)) : 0,
        contacts: contacts.filter(c => c.name.trim()).map(c => ({
          ...c,
          phone: cleanStr(c.phone),
        })),
        addresses: addresses.filter(a => a.line1.trim() && a.city.trim()).map(a => ({
          ...a,
          gstin_for_address: cleanStr(a.gstin_for_address),
        })),
        bank_details: bankDetails.filter(b => b.bank_name.trim() && b.account_number.trim()),
      }

      console.log('Creating vendor with payload:', payload)

      const res = await api.post('/vendors/', payload)
      const vendorId = res.data.id

      // Upload documents
      if (documents.length > 0) {
        for (const file of documents) {
          const fd = new FormData()
          fd.append('file', file)
          fd.append('doc_type', 'OTHER')
          
          try {
            await api.post(`/vendors/${vendorId}/upload-document/`, fd, {
              headers: { 'Content-Type': 'multipart/form-data' },
            })
          } catch (uploadError) {
            console.error('Failed to upload document:', uploadError)
          }
        }
      }

      onSuccess?.(`${res.data.vendor_code} — ${res.data.name} created successfully!`)
      onClose()
    } catch (err) {
      console.error('Submission error:', err)
      const errorMsg = err.response?.data
        ? typeof err.response.data === 'object'
          ? Object.values(err.response.data).flat().join(', ')
          : err.response.data
        : 'Something went wrong. Please try again.'
      alert(errorMsg)
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) return null

  return (
    <>
      <div
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, background: 'rgba(10,20,35,0.45)', zIndex: 1000 }}
      />

      <div style={{
        position: 'fixed', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        background: '#fff', borderRadius: 14,
        width: '92%', maxWidth: 900,
        maxHeight: '92vh',
        display: 'flex', flexDirection: 'column',
        zIndex: 1001,
        boxShadow: '0 24px 80px rgba(0,0,0,0.22)',
        fontFamily: FONT,
      }}>

        {/* Header */}
        <div style={{
          padding: '22px 30px 18px',
          borderBottom: '1px solid #eef0f4',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <span style={{ fontWeight: 700, fontSize: '20px', color: PRIMARY, fontFamily: FONT }}>
            New Vendor
          </span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}>
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '28px 30px' }}>
          <StepIndicator step={step} onStepChange={setStep} validateStep={validateStep} />

          {/* Step 1: Basic Details */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                <Field label="Vendor Name" required>
                  <input
                    style={baseInput}
                    value={basicDetails.name}
                    onChange={e => setBasicDetails(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter vendor name"
                  />
                </Field>
                <Field label="Vendor Type">
                  <select
                    style={selectBase}
                    value={basicDetails.vendor_type}
                    onChange={e => setBasicDetails(prev => ({ ...prev, vendor_type: e.target.value }))}
                  >
                    <option value="SUPPLIER">Supplier</option>
                    <option value="CONTRACTOR">Contractor</option>
                    <option value="SUBCONTRACTOR">Sub-Contractor</option>
                    <option value="SERVICE">Service Provider</option>
                  </select>
                </Field>
                <Field label="Category">
                  <select
                    style={selectBase}
                    value={basicDetails.category}
                    onChange={e => setBasicDetails(prev => ({ ...prev, category: e.target.value }))}
                  >
                    <option value="MECHANICAL">Mechanical</option>
                    <option value="ELECTRICAL">Electrical</option>
                    <option value="RAW_MATERIAL">Raw Material</option>
                    <option value="CONSUMABLE">Consumable</option>
                    <option value="CIVIL">Civil</option>
                    <option value="IT">IT / Software</option>
                    <option value="LOGISTICS">Logistics / Transport</option>
                    <option value="OTHER">Other</option>
                  </select>
                </Field>
                <Field label="GST Number">
                  <input
                    style={baseInput}
                    value={basicDetails.gstin}
                    onChange={e => setBasicDetails(prev => ({ ...prev, gstin: e.target.value.toUpperCase() }))}
                    placeholder="22AAAAA0000A1Z"
                  />
                </Field>
                <Field label="PAN Number">
                  <input
                    style={baseInput}
                    value={basicDetails.pan}
                    onChange={e => setBasicDetails(prev => ({ ...prev, pan: e.target.value.toUpperCase() }))}
                    placeholder="AAAAA1234A"
                  />
                </Field>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={basicDetails.msme_registered}
                      onChange={e => setBasicDetails(prev => ({ ...prev, msme_registered: e.target.checked }))}
                      style={{ width: 16, height: 16 }}
                    />
                    <span style={{ fontSize: '13px', color: '#64748b' }}>MSME Registered</span>
                  </label>
                </div>
                <Field label="MSME Number">
                  <input
                    style={baseInput}
                    value={basicDetails.msme_number}
                    onChange={e => setBasicDetails(prev => ({ ...prev, msme_number: e.target.value }))}
                    placeholder="MSME registration number"
                    disabled={!basicDetails.msme_registered}
                  />
                </Field>
              </div>

              <div style={{ borderTop: `1px solid ${BORDER}`, marginTop: 8, paddingTop: 20 }}>
                <h4 style={{ fontSize: '14px', fontWeight: 600, color: PRIMARY, marginBottom: 16 }}>Commercial Terms</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 18 }}>
                  <Field label="Credit Days">
                    <input
                      type="number"
                      style={baseInput}
                      value={basicDetails.credit_days}
                      onChange={e => setBasicDetails(prev => ({ ...prev, credit_days: parseInt(e.target.value) || 0 }))}
                      placeholder="30"
                    />
                  </Field>
                  <Field label="Lead Time (Days)">
                    <input
                      type="number"
                      style={baseInput}
                      value={basicDetails.lead_time_days}
                      onChange={e => setBasicDetails(prev => ({ ...prev, lead_time_days: parseInt(e.target.value) || 0 }))}
                      placeholder="7"
                    />
                  </Field>
                  <Field label="Currency">
                    <select
                      style={selectBase}
                      value={basicDetails.currency}
                      onChange={e => setBasicDetails(prev => ({ ...prev, currency: e.target.value }))}
                    >
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                    </select>
                  </Field>
                  <div />
                </div>
                <Field label="Payment Terms">
                  <textarea
                    style={{ ...baseInput, resize: 'vertical', minHeight: 70 }}
                    value={basicDetails.payment_terms}
                    onChange={e => setBasicDetails(prev => ({ ...prev, payment_terms: e.target.value }))}
                    placeholder="e.g. 30 days net, 50% advance + 50% against documents"
                  />
                </Field>
              </div>
            </div>
          )}

          {/* Step 2: Contacts */}
          {step === 2 && (
            <div>
              {contacts.map((contact, idx) => (
                <ContactCard
                  key={idx}
                  contact={contact}
                  index={idx}
                  onUpdate={(updated) => {
                    // If setting this contact as primary, unset others
                    if (updated.is_primary && !contact.is_primary) {
                      setContacts(prev => prev.map(c => ({ ...c, is_primary: false })))
                    }
                    setContacts(prev => prev.map((c, i) => i === idx ? updated : c))
                  }}
                  onRemove={contacts.length > 1 ? () => setContacts(prev => prev.filter((_, i) => i !== idx)) : undefined}
                />
              ))}
              <button
                type="button"
                onClick={() => setContacts(prev => [...prev, { name: '', designation: '', email: '', phone: '', is_primary: false }])}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'transparent', border: `1px dashed ${BORDER}`,
                  borderRadius: 8, padding: '12px', width: '100%',
                  justifyContent: 'center', cursor: 'pointer', color: PRIMARY,
                  fontSize: '13px', fontWeight: 500, marginTop: 8,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add Another Contact
              </button>
            </div>
          )}

          {/* Step 3: Addresses */}
          {step === 3 && (
            <div>
              {addresses.map((address, idx) => (
                <AddressCard
                  key={idx}
                  address={address}
                  index={idx}
                  onUpdate={(updated) => setAddresses(prev => prev.map((a, i) => i === idx ? updated : a))}
                  onRemove={addresses.length > 1 ? () => setAddresses(prev => prev.filter((_, i) => i !== idx)) : undefined}
                />
              ))}
              <button
                type="button"
                onClick={() => setAddresses(prev => [...prev, { address_type: 'BILLING', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India', gstin_for_address: '' }])}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'transparent', border: `1px dashed ${BORDER}`,
                  borderRadius: 8, padding: '12px', width: '100%',
                  justifyContent: 'center', cursor: 'pointer', color: PRIMARY,
                  fontSize: '13px', fontWeight: 500, marginTop: 8,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add Another Address
              </button>
            </div>
          )}

          {/* Step 4: Bank Accounts */}
          {step === 4 && (
            <div>
              <div style={{ marginBottom: 16 }}>
                <h4 style={{ fontSize: '14px', fontWeight: 600, color: PRIMARY, marginBottom: 12 }}>Bank Details</h4>
                {bankDetails.map((bank, idx) => (
                  <BankCard
                    key={idx}
                    bank={bank}
                    index={idx}
                    onUpdate={(updated) => {
                      if (updated.is_primary && !bank.is_primary) {
                        setBankDetails(prev => prev.map(b => ({ ...b, is_primary: false })))
                      }
                      setBankDetails(prev => prev.map((b, i) => i === idx ? updated : b))
                    }}
                    onRemove={bankDetails.length > 1 ? () => setBankDetails(prev => prev.filter((_, i) => i !== idx)) : undefined}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setBankDetails(prev => [...prev, { bank_name: '', account_number: '', ifsc: '', branch: '', account_type: 'CURRENT', is_primary: false }])}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    background: 'transparent', border: `1px dashed ${BORDER}`,
                    borderRadius: 8, padding: '12px', width: '100%',
                    justifyContent: 'center', cursor: 'pointer', color: PRIMARY,
                    fontSize: '13px', fontWeight: 500, marginTop: 8,
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Add Another Bank Account
                </button>
              </div>

              {/* Documents Section */}
              <div style={{ borderTop: `1px solid ${BORDER}`, marginTop: 20, paddingTop: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: PRIMARY }}>
                    Documents ({documents.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      background: '#fff', border: `1px solid ${BORDER}`,
                      borderRadius: 7, padding: '8px 16px',
                      fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                      color: '#374151', fontFamily: FONT,
                    }}
                  >
                    <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66L9.41 17.41a2 2 0 0 1-2.83-2.83l8.49-8.49" strokeLinecap="round" />
                    </svg>
                    Attach Files
                  </button>
                  <input ref={fileRef} type="file" multiple style={{ display: 'none' }} onChange={handleFileAdd} />
                </div>

                {documents.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                    {documents.map((file, i) => (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        border: `1px solid ${BORDER}`, borderRadius: 8, padding: '10px 14px',
                        background: '#fafafa',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke={PRIMARY} strokeWidth={2}>
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                          </svg>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 500, color: TEXT }}>{file.name}</div>
                            <div style={{ fontSize: '11px', color: '#9ca3af' }}>{(file.size / 1024).toFixed(0)} KB</div>
                          </div>
                        </div>
                        <button onClick={() => handleRemoveDocument(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
                          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path d="M18 6L6 18M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {documents.length === 0 && (
                  <div
                    onClick={() => fileRef.current?.click()}
                    style={{
                      border: `1.5px dashed ${BORDER}`, borderRadius: 8,
                      padding: '28px 20px', textAlign: 'center',
                      cursor: 'pointer', color: '#9ca3af', fontSize: '13px',
                      background: '#fafafa',
                    }}
                  >
                    <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#d1d5db" strokeWidth={1.5} style={{ display: 'block', margin: '0 auto 8px' }}>
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66L9.41 17.41a2 2 0 0 1-2.83-2.83l8.49-8.49" strokeLinecap="round" />
                    </svg>
                    Click to attach documents (GST, PAN, MSME certificates, etc.)
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 30px',
          borderTop: '1px solid #eef0f4',
          display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
          gap: 12, flexShrink: 0,
        }}>
          {step > 1 && (
            <button
              onClick={handleBack}
              style={{
                padding: '11px 30px', border: `1px solid ${BORDER}`,
                borderRadius: 8, background: '#fff',
                fontSize: '14px', fontWeight: 600, cursor: 'pointer',
                color: '#374151', fontFamily: FONT,
              }}
            >
              Back
            </button>
          )}
          {step < 4 ? (
            <button
              onClick={handleNext}
              style={{
                padding: '11px 30px', border: 'none',
                borderRadius: 8, background: PRIMARY,
                fontSize: '14px', fontWeight: 600, cursor: 'pointer',
                color: '#fff', fontFamily: FONT,
              }}
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              style={{
                padding: '11px 30px', border: 'none',
                borderRadius: 8, background: submitting ? '#94a3b8' : PRIMARY,
                fontSize: '14px', fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer',
                color: '#fff', fontFamily: FONT,
              }}
            >
              {submitting ? 'Creating...' : 'Create Vendor'}
            </button>
          )}
          {step === 1 && (
            <button
              onClick={onClose}
              style={{
                padding: '11px 30px', border: `1px solid ${BORDER}`,
                borderRadius: 8, background: '#fff',
                fontSize: '14px', fontWeight: 600, cursor: 'pointer',
                color: '#374151', fontFamily: FONT,
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </>
  )
}