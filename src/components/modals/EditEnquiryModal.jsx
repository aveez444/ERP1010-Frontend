import { useEffect, useRef, useState } from 'react'
import api from '../../api/axios'
import { getTodayStr, isEnquiryOverdue } from './DelayReasonModal'

const PRIMARY = '#122C41'
const ACCENT  = '#1e88e5'
const FONT    = "'Inter', 'Segoe UI', sans-serif"
const BORDER  = '#d1d5db'
const LABEL   = '#6b7280'
const TEXT    = '#1a1a2e'

const Icon = ({ d, size = 16, color = 'currentColor', fill = 'none' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke={color}
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
)

const ic = {
  xCircle: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM15 9l-6 6M9 9l6 6',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
  attach: 'M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66L9.41 17.41a2 2 0 0 1-2.83-2.83l8.49-8.49',
  remove: 'M18 6L6 18M6 6l12 12',
}

function Field({ label, children, style }) {
  return (
    <div style={{ position: 'relative', ...style }}>
      <span
        style={{
          position: 'absolute',
          top: -9,
          left: 10,
          background: '#fff',
          padding: '0 4px',
          fontSize: '11px',
          fontWeight: 600,
          color: LABEL,
          fontFamily: FONT,
          zIndex: 1,
          pointerEvents: 'none',
        }}
      >
        {label}
      </span>
      {children}
    </div>
  )
}

export default function EditEnquiryModal({ enquiry, onClose, onSaved }) {
  const [saving, setSaving] = useState(false)
  const [users, setUsers] = useState([])
  const [customerPocs, setCustomerPocs] = useState([])
  const isOverdue = isEnquiryOverdue(enquiry?.due_date)
  const [form, setForm] = useState({
    subject: enquiry.subject || '',
    product_name: enquiry.product_name || '',
    currency: enquiry.currency || 'INR',
    prospective_value: enquiry.prospective_value || '',
    enquiry_type: enquiry.enquiry_type || '',
    source_of_enquiry: enquiry.source_of_enquiry || '',
    priority: enquiry.priority || 'MEDIUM',
    due_date: enquiry.due_date || '',
    target_submission_date: enquiry.target_submission_date || '',
    status: enquiry.status || 'NEW',
    region: enquiry.region || '',
    regional_manager: enquiry.regional_manager || '',
    sales_rep: enquiry.sales_rep?.id || enquiry.sales_rep || '',
    proposal_engineer: enquiry.proposal_engineer?.id || enquiry.proposal_engineer || '',
    order_type: enquiry.order_type || '',
    division: enquiry.division || '',
    delay_reason: '',
    emd_amount: enquiry.emd_amount || '',
    dd_pbg: enquiry.dd_pbg || '',
    emd_due_date: enquiry.emd_due_date || '',
    tender_number: enquiry.tender_number || '',
    transaction_id: enquiry.transaction_id || '',
    emd_return_amount: enquiry.emd_return_amount || '',
    emd_return_date: enquiry.emd_return_date || '',
    poc: enquiry.poc?.id || enquiry.poc || '',
    poc_name: enquiry.poc_name || enquiry.poc_detail?.name || '',
    poc_email: enquiry.poc_email || enquiry.poc_detail?.email || '',
    poc_phone: enquiry.poc_phone || enquiry.poc_detail?.phone || '',
    poc_designation: enquiry.poc_designation || enquiry.poc_detail?.designation || '',
  })
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef()

  const customerId = enquiry.customer?.id || enquiry.customer || enquiry.customer_detail?.id

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await api.get('/accounts/users/?role=all')
        setUsers(response.data || [])
      } catch (error) {
        console.error('Error fetching users:', error)
      }
    }
    fetchUsers()

    if (customerId) {
      api.get(`/customers/${customerId}/`).then(res => {
        setCustomerPocs(res.data?.pocs || [])
      }).catch(() => {})
    }
  }, [customerId])

  const sf = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handlePocChange = (pocId) => {
    const selectedPoc = customerPocs.find(p => String(p.id) === String(pocId))
    setForm(prev => ({
      ...prev,
      poc: pocId || null,
      poc_name: selectedPoc?.name || prev.poc_name,
      poc_email: selectedPoc?.email || prev.poc_email,
      poc_phone: selectedPoc?.phone || prev.poc_phone,
      poc_designation: selectedPoc?.designation || prev.poc_designation,
    }))
  }

  const handleSave = async () => {
    if (form.prospective_value && parseFloat(form.prospective_value) < 0) {
      alert("Quotation Amount can't be negative")
      return
    }
    if (isOverdue && !form.delay_reason.trim()) {
      alert('Please provide a delay reason since this enquiry is overdue.')
      return
    }
    if (form.enquiry_type === 'TENDER') {
      if (!form.emd_amount) { alert('EMD Amount is required for Tender enquiries'); return }
      if (parseFloat(form.emd_amount) < 0) { alert("EMD Amount can't be negative"); return }
      if (!form.emd_due_date) { alert('EMD Due Date is required for Tender enquiries'); return }
      if (form.tender_number && String(form.tender_number).trim().startsWith('-')) { alert("Tender Number can't be negative"); return }
      if (form.transaction_id && String(form.transaction_id).trim().startsWith('-')) { alert("Transaction ID can't be negative"); return }
      if (form.emd_return_amount && parseFloat(form.emd_return_amount) < 0) { alert("EMD Return Amount can't be negative"); return }
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        prospective_value: form.prospective_value
          ? parseFloat(form.prospective_value)
          : null,
        regional_manager: form.regional_manager || null,
        sales_rep: form.sales_rep || null,
        proposal_engineer: form.proposal_engineer || null,
        order_type: form.order_type || '',
        division: form.division || '',
        emd_amount: form.enquiry_type === 'TENDER' && form.emd_amount ? parseFloat(form.emd_amount) : null,
        dd_pbg: form.enquiry_type === 'TENDER' ? form.dd_pbg : '',
        emd_due_date: form.enquiry_type === 'TENDER' ? form.emd_due_date || null : null,
        tender_number: form.enquiry_type === 'TENDER' ? form.tender_number : '',
        transaction_id: form.enquiry_type === 'TENDER' ? form.transaction_id : '',
        emd_return_amount: form.enquiry_type === 'TENDER' && form.emd_return_amount ? parseFloat(form.emd_return_amount) : null,
        emd_return_date: form.enquiry_type === 'TENDER' ? form.emd_return_date || null : null,
      }

      if (isOverdue && form.delay_reason.trim()) {
        payload.delay_reason = form.delay_reason.trim()
      } else {
        delete payload.delay_reason
      }

      await api.patch(`/enquiries/${enquiry.id}/`, payload)

      if (files.length > 0) {
        setUploading(true)
        for (const f of files) {
          const fd = new FormData()
          fd.append('file', f)
          await api.post(`/enquiries/${enquiry.id}/upload_file/`, fd)
        }
        setUploading(false)
      }

      onSaved()
    } catch (e) {
      console.error(e)
      alert(
        e.response?.data
          ? JSON.stringify(e.response.data, null, 2)
          : 'Something went wrong'
      )
    } finally {
      setSaving(false)
    }
  }

  const baseInput = {
    border: `1px solid ${BORDER}`,
    borderRadius: 7,
    padding: '10px 13px',
    fontSize: '13.5px',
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

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15,23,42,.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        backdropFilter: 'blur(4px)',
        padding: 20,
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          width: '100%',
          maxWidth: 720,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 60px rgba(0,0,0,.2)',
        }}
      >
        <div
          style={{
            padding: '22px 28px',
            borderBottom: '1px solid #eef0f4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 700,
              color: PRIMARY,
              fontFamily: FONT,
            }}
          >
            Edit Enquiry
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#9ca3af',
              display: 'flex',
              padding: 4,
              borderRadius: 6,
            }}
          >
            <Icon d={ic.xCircle} size={20} color="#9ca3af" />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            
            {/* Contact Person (POC) Section */}
            <div style={{ background: '#f8fafc', borderRadius: 8, padding: '16px 18px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: PRIMARY, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>
                Point of Contact (POC) Details
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                <Field label="Select POC">
                  <select
                    style={selectBase}
                    value={form.poc || ''}
                    onChange={e => handlePocChange(e.target.value)}
                  >
                    <option value="">-- Custom / Select POC --</option>
                    {customerPocs.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.designation ? `(${p.designation})` : ''} {p.is_primary ? '★ Primary' : ''}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="POC Name">
                  <input
                    style={baseInput}
                    value={form.poc_name}
                    onChange={e => sf('poc_name', e.target.value)}
                    placeholder="Contact Name"
                  />
                </Field>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                <Field label="Designation">
                  <input
                    style={baseInput}
                    value={form.poc_designation}
                    onChange={e => sf('poc_designation', e.target.value)}
                    placeholder="Designation"
                  />
                </Field>
                <Field label="Email ID">
                  <input
                    style={baseInput}
                    value={form.poc_email}
                    onChange={e => sf('poc_email', e.target.value)}
                    placeholder="Email Address"
                  />
                </Field>
                <Field label="Mobile Phone">
                  <input
                    style={baseInput}
                    value={form.poc_phone}
                    onChange={e => sf('poc_phone', e.target.value)}
                    placeholder="Mobile Number"
                  />
                </Field>
              </div>
            </div>

            <Field label="Email Subject">
              <input
                style={baseInput}
                placeholder="Email subject / description"
                value={form.subject}
                onChange={e => sf('subject', e.target.value)}
              />
            </Field>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px 1fr', gap: 16 }}>
              <Field label="Product / Item">
                <input
                  style={baseInput}
                  placeholder="Product or item"
                  value={form.product_name}
                  onChange={e => sf('product_name', e.target.value)}
                />
              </Field>

              <Field label="Currency">
                <select
                  style={selectBase}
                  value={form.currency}
                  onChange={e => sf('currency', e.target.value)}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </Field>

              <Field label="Prospective Value">
                <input
                  style={baseInput}
                  type="number"
                  placeholder="Value"
                  value={form.prospective_value}
                  onChange={e => sf('prospective_value', e.target.value)}
                />
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <Field label="Enquiry Type">
                <select
                  style={selectBase}
                  value={form.enquiry_type}
                  onChange={e => sf('enquiry_type', e.target.value)}
                >
                  <option value="">— Select —</option>
                  <option value="BUDGETARY">Budgetary</option>
                  <option value="FIRM">Firm</option>
                  <option value="REPEAT ORDER">Repeat Order</option>
                  <option value="BID">Bid</option>
                  <option value="PURCHASE">Purchase</option>
                  <option value="NEGOTIATION">Negotiation</option>
                  <option value="TENDER">Tender</option>
                  <option value="DIRECT">Direct</option>
                </select>
              </Field>

              <Field label="Source of Enquiry">
                <input
                  style={baseInput}
                  placeholder="e.g. Sales Engineer"
                  value={form.source_of_enquiry}
                  onChange={e => sf('source_of_enquiry', e.target.value)}
                />
              </Field>

              <Field label="Priority">
                <select
                  style={selectBase}
                  value={form.priority}
                  onChange={e => sf('priority', e.target.value)}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <Field label="Due Date">
                <input
                  type="date"
                  disabled={isOverdue}
                  min={!isOverdue ? getTodayStr() : undefined}
                  style={{
                    ...baseInput,
                    background: isOverdue ? '#f3f4f6' : '#fff',
                    cursor: isOverdue ? 'not-allowed' : 'text',
                    color: isOverdue ? '#6b7280' : TEXT,
                  }}
                  value={form.due_date}
                  onChange={e => sf('due_date', e.target.value)}
                />
                {isOverdue && (
                  <span style={{ fontSize: '11.5px', color: '#dc2626', fontWeight: 600, display: 'block', marginTop: 3 }}>
                    ⚠️ Due date has passed (Locked)
                  </span>
                )}
              </Field>

              <Field label="Target Date Submission">
                <input
                  type="date"
                  style={baseInput}
                  value={form.target_submission_date}
                  onChange={e => sf('target_submission_date', e.target.value)}
                />
              </Field>

              <Field label="Status">
                <select
                  style={selectBase}
                  value={form.status}
                  onChange={e => sf('status', e.target.value)}
                >
                  <option value="NEW">New Enquiry</option>
                  <option value="NEGOTIATION">Under Negotiation</option>
                  <option value="PO_RECEIVED">PO Received</option>
                  <option value="LOST">Enquiry Lost</option>
                  <option value="REGRET">Regret</option>
                </select>
              </Field>
            </div>

            {/* Overdue Delay Reason section */}
            {isOverdue && (
              <div style={{
                background: '#fffbeb',
                border: '1.5px solid #fde68a',
                borderRadius: 8,
                padding: '14px 16px',
                marginTop: 6
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#b45309', fontWeight: 600, fontSize: 13, marginBottom: 8 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  This enquiry is overdue (due date was {new Date(enquiry.due_date).toLocaleDateString('en-IN')}). Please provide a delay reason to save your updates.
                </div>
                <Field label={<>Delay Reason <span style={{ color: '#ef4444' }}>*</span></>}>
                  <textarea
                    rows={3}
                    style={{ ...baseInput, resize: 'vertical', background: '#fff' }}
                    placeholder="Please explain why this enquiry is delayed / status update..."
                    value={form.delay_reason}
                    onChange={e => sf('delay_reason', e.target.value)}
                  />
                </Field>
                {enquiry?.delay_reasons && enquiry.delay_reasons.length > 0 && (
                  <div style={{ marginTop: 10, fontSize: 12, color: '#78350f' }}>
                    <strong>Previous Delay Reasons ({enquiry.delay_reasons.length}):</strong>
                    <div style={{ maxHeight: 90, overflowY: 'auto', marginTop: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {enquiry.delay_reasons.map((dr, idx) => (
                        <div key={dr.id || idx} style={{ background: '#fef3c7', padding: '4px 8px', borderRadius: 4 }}>
                          <span style={{ fontWeight: 600 }}>{dr.created_at ? new Date(dr.created_at).toLocaleDateString('en-IN') : ''}: </span>
                          {dr.reason}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <Field label="Order Type">
                <select
                  style={selectBase}
                  value={form.order_type}
                  onChange={e => sf('order_type', e.target.value)}
                >
                  <option value="">— Select Order Type —</option>
                  <option value="SWAS Sampling Systems">SWAS Sampling Systems</option>
                  <option value="Environmental">Environmental</option>
                  <option value="Analytics">Analytics</option>
                  <option value="Steam Engineering">Steam Engineering</option>
                </select>
              </Field>

              <Field label="Division">
                <select
                  style={selectBase}
                  value={form.division}
                  onChange={e => sf('division', e.target.value)}
                >
                  <option value="">— Select Division —</option>
                  <option value="LQP">LQP</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Manufacturing">Manufacturing</option>
                  <option value="Services">Services</option>
                  <option value="Trading">Trading</option>
                </select>
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <Field label="Region">
                <select
                  style={selectBase}
                  value={form.region}
                  onChange={e => sf('region', e.target.value)}
                >
                  <option value="">— Select Region —</option>
                  <option value="NORTH">North</option>
                  <option value="SOUTH">South</option>
                  <option value="EAST">East</option>
                  <option value="WEST">West</option>
                  <option value="CENTRAL">Central</option>
                </select>
              </Field>

              <Field label="Regional Manager">
                <select
                  style={selectBase}
                  value={form.regional_manager}
                  onChange={e => sf('regional_manager', e.target.value)}
                >
                  <option value="">— Select Manager —</option>
                  {users
                    .filter(u => u.role === 'manager')
                    .map(u => (
                      <option key={u.id} value={u.id}>
                        {u.first_name || u.last_name
                          ? `${u.first_name} ${u.last_name}`.trim()
                          : u.username}{' '}
                        (Manager)
                      </option>
                    ))}
                </select>
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <Field label="Sales Representative (Field / Site)">
                <select
                  style={selectBase}
                  value={form.sales_rep}
                  onChange={e => sf('sales_rep', e.target.value)}
                >
                  <option value="">— Direct Enquiry (None) —</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.first_name || u.last_name
                        ? `${u.first_name} ${u.last_name}`.trim()
                        : u.username} {u.role ? `(${u.role})` : ''}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Proposal Engineer">
                <select
                  style={selectBase}
                  value={form.proposal_engineer}
                  onChange={e => sf('proposal_engineer', e.target.value)}
                >
                  <option value="">— Select Proposal Engineer (Optional) —</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.first_name || u.last_name
                        ? `${u.first_name} ${u.last_name}`.trim()
                        : u.username} {u.role ? `(${u.role})` : ''}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            {/* Tender Section - Only show when enquiry_type is TENDER */}
            {form.enquiry_type === 'TENDER' && (
              <div style={{ 
                marginTop: 20, 
                padding: '20px', 
                border: `1px solid ${BORDER}`, 
                borderRadius: 10,
                background: '#fef9e3',
                borderColor: '#fbbf24',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}>
                <div style={{ 
                  fontSize: '14px', 
                  fontWeight: 700, 
                  color: '#b45309', 
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}>
                  Tender Details
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                  <Field label="EMD Amount *">
                    <input
                      type="number"
                      style={baseInput}
                      placeholder="Enter EMD amount"
                      value={form.emd_amount}
                      onChange={e => sf('emd_amount', e.target.value)}
                    />
                  </Field>
                  <Field label="DD/PBG *">
                    <select 
                      style={selectBase} 
                      value={form.dd_pbg} 
                      onChange={e => sf('dd_pbg', e.target.value)}
                    >
                      <option value="">— Select —</option>
                      <option value="DD">Demand Draft (DD)</option>
                      <option value="PBG">Performance Bank Guarantee (PBG)</option>
                    </select>
                  </Field>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                  <Field label="EMD Due Date *">
                    <input
                      type="date"
                      style={baseInput}
                      value={form.emd_due_date}
                      onChange={e => sf('emd_due_date', e.target.value)}
                    />
                  </Field>
                  <Field label="Tender Number *">
                    <input
                      style={baseInput}
                      placeholder="Enter tender number"
                      value={form.tender_number}
                      onChange={e => sf('tender_number', e.target.value)}
                    />
                  </Field>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                  <Field label="Transaction ID">
                    <input
                      style={baseInput}
                      placeholder="Enter transaction ID"
                      value={form.transaction_id}
                      onChange={e => sf('transaction_id', e.target.value)}
                    />
                  </Field>
                  <Field label="EMD Return Amount">
                    <input
                      type="number"
                      style={baseInput}
                      placeholder="Enter EMD return amount"
                      value={form.emd_return_amount}
                      onChange={e => sf('emd_return_amount', e.target.value)}
                    />
                  </Field>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 18 }}>
                  <Field label="EMD Return Date">
                    <input
                      type="date"
                      style={baseInput}
                      value={form.emd_return_date}
                      onChange={e => sf('emd_return_date', e.target.value)}
                    />
                  </Field>
                </div>
              </div>
            )}

            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: PRIMARY,
                    fontFamily: FONT,
                  }}
                >
                  Attach Files ({files.length})
                </span>

                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: '#fff',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 7,
                    padding: '7px 14px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    color: '#374151',
                    fontFamily: FONT,
                  }}
                >
                  <Icon d={ic.attach} size={13} color="#374151" />
                  Attach
                </button>

                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  style={{ display: 'none' }}
                  onChange={e =>
                    setFiles(prev => [...prev, ...Array.from(e.target.files || [])])
                  }
                />
              </div>

              {files.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {files.map((f, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        border: `1px solid ${BORDER}`,
                        borderRadius: 8,
                        padding: '8px 12px',
                        background: '#fafafa',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Icon d={ic.file} size={14} color={ACCENT} />
                        <span style={{ fontSize: 13, fontFamily: FONT, color: TEXT }}>
                          {f.name}
                        </span>
                      </div>

                      <button
                        onClick={() =>
                          setFiles(prev => prev.filter((_, j) => j !== i))
                        }
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#9ca3af',
                          display: 'flex',
                          padding: 2,
                        }}
                      >
                        <Icon d={ic.remove} size={13} color="#9ca3af" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '16px 28px',
            borderTop: '1px solid #eef0f4',
            display: 'flex',
            gap: 12,
            justifyContent: 'flex-end',
            flexShrink: 0,
          }}
        >
          <button
            onClick={onClose}
            style={{
              padding: '10px 28px',
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              background: '#fff',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: 'pointer',
              color: '#374151',
              fontFamily: FONT,
            }}
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={saving || uploading}
            style={{
              padding: '10px 28px',
              border: 'none',
              borderRadius: 8,
              background: saving ? '#94a3b8' : PRIMARY,
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: saving ? 'not-allowed' : 'pointer',
              color: '#fff',
              fontFamily: FONT,
            }}
          >
            {saving ? 'Saving…' : uploading ? 'Uploading…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}