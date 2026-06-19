import { useState, useRef } from 'react'
import api from '../../api/axios'

const FONT    = 'Lato, sans-serif'
const PRIMARY = '#122C41'
const BORDER  = '#d1d5db'
const LABEL   = '#6b7280'
const TEXT    = '#1a1a2e'
const ACCENT  = '#1e88e5'

// Get today's date in YYYY-MM-DD format
const getToday = () => {
  const today = new Date()
  return today.toISOString().split('T')[0]
}

const baseInput = {
  border: `1px solid ${BORDER}`, borderRadius: 7,
  padding: '12px 14px', fontSize: '14px',
  fontFamily: FONT, color: TEXT, outline: 'none',
  background: '#fff', width: '100%', boxSizing: 'border-box',
  transition: 'border-color 0.15s',
}

function Field({ label, children, style, required }) {
  return (
    <div style={{ position: 'relative', ...style }}>
      <span style={{
        position: 'absolute', top: -9, left: 10,
        background: '#fff', padding: '0 4px',
        fontSize: '11px', fontWeight: 600,
        color: LABEL, fontFamily: FONT,
        zIndex: 1, pointerEvents: 'none',
      }}>
        {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
      </span>
      {children}
    </div>
  )
}

function FileCard({ file, onRemove }) {
  const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE'
  const size = file.size < 1024 * 1024
    ? `${Math.round(file.size / 1024)} KB`
    : `${(file.size / (1024 * 1024)).toFixed(1)} MB`
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      border: `1.5px solid #e5e7eb`, borderRadius: 10,
      padding: '10px 14px', background: '#fafafa',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8,
          background: '#EEF3FF', display: 'flex',
          alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={PRIMARY} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: TEXT, fontFamily: FONT, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {file.name}
          </div>
          <div style={{ fontSize: 11.5, color: '#9ca3af', fontFamily: FONT }}>{ext} · {size}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={onRemove}
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}

const EMPTY = {
  date: getToday(),
  type_of_report: '',
  company_name: '',
  department: '',
  author: '',
  attendants: '',
  subject: '',
  agenda: '',
  details_of_meeting: '',
  remarks: '',
  poc_email: '',
  poc_contact_no: '',
  prospective_value: '',
}

export default function NewVisitReportModal({ open, onClose, onSuccess }) {
  const [form, setForm]         = useState(EMPTY)
  const [files, setFiles]       = useState([])
  const [submitting, setSubmitting] = useState(false)
  const fileRef = useRef()

  if (!open) return null

  const sf = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleFileAdd = (e) => {
    const added = Array.from(e.target.files || [])
    setFiles(prev => [...prev, ...added])
    e.target.value = ''
  }

  const handleSubmit = async () => {
    if (!form.date) { alert('Please enter a date.'); return }
    
    // Validate date is not in the past
    const selectedDate = new Date(form.date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (selectedDate < today) {
      alert('Date cannot be in the past. Please select today or a future date.')
      return
    }
    
    setSubmitting(true)
    try {
      const res = await api.post('/reports/visit-reports/', form)
      const reportId = res.data.id

      if (files.length > 0) {
        const fd = new FormData()
        files.forEach(f => fd.append('files', f))
        await api.post(`/reports/visit-reports/${reportId}/upload_attachment/`, fd)
      }

      setForm(EMPTY)
      setFiles([])
      onSuccess?.('Visit report created successfully!')
    } catch (e) {
      console.error(e)
      alert(e.response?.data ? JSON.stringify(e.response.data, null, 2) : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lato:wght@400;600;700&display=swap');
        * { box-sizing: border-box; }
        .vr-modal-input:focus { border-color: ${ACCENT} !important; }
        .vr-modal-input:focus + .vr-field-label { color: ${ACCENT} !important; }
        .vr-modal-overlay { animation: vrFadeIn .15s ease; }
        @keyframes vrFadeIn { from { opacity: 0; } to { opacity: 1; } }
        .vr-modal-box { animation: vrSlideUp .2s ease; }
        @keyframes vrSlideUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 99px; }
        .section-divider { display: flex; align-items: center; gap: 12px; }
        .section-divider::after { content: ''; flex: 1; height: 1px; background: #e2e8f0; }
      `}</style>

      <div
        className="vr-modal-overlay"
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(15,23,42,.55)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, backdropFilter: 'blur(4px)', padding: 20,
        }}
        onClick={e => e.target === e.currentTarget && onClose()}
      >
        <div
          className="vr-modal-box"
          style={{
            background: '#fff', borderRadius: 16,
            width: '100%', maxWidth: 780,
            maxHeight: '90vh', display: 'flex', flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0,0,0,.2)',
          }}
        >
          {/* Header */}
          <div style={{
            padding: '24px 32px', borderBottom: '1px solid #eef0f4',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexShrink: 0,
          }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: PRIMARY, fontFamily: FONT }}>
                New Visit Report
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#9ca3af', fontFamily: FONT }}>
                Log a new customer or site visit
              </p>
            </div>
            <button
              onClick={onClose}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4, borderRadius: 6 }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

              {/* Row 1: Date + Type of Report */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                <Field label="Date" required>
                  <input
                    className="vr-modal-input"
                    type="date"
                    style={baseInput}
                    value={form.date}
                    min={getToday()}
                    onChange={e => sf('date', e.target.value)}
                  />
                </Field>
                <Field label="Type of Report">
                  <input
                    className="vr-modal-input"
                    style={baseInput}
                    placeholder="e.g. Site Visit, Customer Meeting"
                    value={form.type_of_report}
                    onChange={e => sf('type_of_report', e.target.value)}
                  />
                </Field>
              </div>

              {/* Row 2: Company Name */}
              <Field label="Company Name">
                <input
                  className="vr-modal-input"
                  style={baseInput}
                  placeholder="Enter company name"
                  value={form.company_name}
                  onChange={e => sf('company_name', e.target.value)}
                />
              </Field>

              {/* Row 3: Department + Author */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                <Field label="Department">
                  <input
                    className="vr-modal-input"
                    style={baseInput}
                    placeholder="e.g. Procurement"
                    value={form.department}
                    onChange={e => sf('department', e.target.value)}
                  />
                </Field>
                <Field label="Author">
                  <input
                    className="vr-modal-input"
                    style={baseInput}
                    placeholder="Author name"
                    value={form.author}
                    onChange={e => sf('author', e.target.value)}
                  />
                </Field>
              </div>

              {/* Row 4: Attendants + Subject */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                <Field label="Attendants">
                  <input
                    className="vr-modal-input"
                    style={baseInput}
                    placeholder="Names, comma-separated"
                    value={form.attendants}
                    onChange={e => sf('attendants', e.target.value)}
                  />
                </Field>
                <Field label="Subject">
                  <input
                    className="vr-modal-input"
                    style={baseInput}
                    placeholder="Meeting subject"
                    value={form.subject}
                    onChange={e => sf('subject', e.target.value)}
                  />
                </Field>
              </div>

              {/* Row 5: Agenda */}
              <Field label="Agenda">
                <textarea
                  className="vr-modal-input"
                  style={{ ...baseInput, resize: 'vertical', minHeight: 72 }}
                  placeholder="Meeting agenda..."
                  value={form.agenda}
                  onChange={e => sf('agenda', e.target.value)}
                />
              </Field>

              {/* Row 6: Details of Meeting */}
              <Field label="Details of Meeting">
                <textarea
                  className="vr-modal-input"
                  style={{ ...baseInput, resize: 'vertical', minHeight: 100 }}
                  placeholder="Detailed notes from the meeting..."
                  value={form.details_of_meeting}
                  onChange={e => sf('details_of_meeting', e.target.value)}
                />
              </Field>

              {/* Row 7: Remarks */}
              <Field label="Remarks">
                <textarea
                  className="vr-modal-input"
                  style={{ ...baseInput, resize: 'vertical', minHeight: 72 }}
                  placeholder="Any additional remarks..."
                  value={form.remarks}
                  onChange={e => sf('remarks', e.target.value)}
                />
              </Field>

              {/* SECTION DIVIDER: POC Details */}
              <div className="section-divider" style={{ marginTop: 4 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={PRIMARY} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <span style={{ fontSize: 13, fontWeight: 700, color: PRIMARY, fontFamily: FONT, whiteSpace: 'nowrap' }}>
                  Point of Contact Details
                </span>
              </div>

              {/* POC Details Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                <Field label="POC Email">
                  <input
                    className="vr-modal-input"
                    type="email"
                    style={baseInput}
                    placeholder="poc@company.com"
                    value={form.poc_email}
                    onChange={e => sf('poc_email', e.target.value)}
                  />
                </Field>
                <Field label="POC Contact No">
                  <input
                    className="vr-modal-input"
                    style={baseInput}
                    placeholder="+91 98765 43210"
                    value={form.poc_contact_no}
                    onChange={e => sf('poc_contact_no', e.target.value)}
                  />
                </Field>
              </div>

              {/* SECTION DIVIDER: Business Value */}
              <div className="section-divider" style={{ marginTop: 4 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={PRIMARY} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M17 7H9.5a2.5 2.5 0 0 0 0 5h5a2.5 2.5 0 0 1 0 5H7" />
                </svg>
                <span style={{ fontSize: 13, fontWeight: 700, color: PRIMARY, fontFamily: FONT, whiteSpace: 'nowrap' }}>
                  Business Value
                </span>
              </div>

              {/* Prospective Value */}
              <Field label="Prospective Value (₹)">
                <input
                  className="vr-modal-input"
                  type="number"
                  step="0.01"
                  min="0"
                  style={{
                    ...baseInput,
                    background: '#fafffe',
                    borderColor: '#10b981',
                  }}
                  placeholder="Enter estimated business value"
                  value={form.prospective_value}
                  onChange={e => sf('prospective_value', e.target.value)}
                />
                <div style={{
                  fontSize: 11,
                  color: '#6b7280',
                  fontFamily: FONT,
                  marginTop: 4,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 16v-4M12 8h.01" />
                  </svg>
                  Enter the estimated potential revenue from this opportunity
                </div>
              </Field>

              {/* File Upload */}
              <div style={{ marginTop: 4 }}>
                <div style={{
                  display: 'flex', alignItems: 'center',
                  justifyContent: 'space-between', marginBottom: 12,
                }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: PRIMARY, fontFamily: FONT }}>
                    Attachments ({files.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      background: '#fff', border: `1px solid ${BORDER}`,
                      borderRadius: 7, padding: '8px 16px',
                      fontSize: 13, fontWeight: 600, cursor: 'pointer',
                      color: '#374151', fontFamily: FONT,
                      transition: 'all .15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = ACCENT }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66L9.41 17.41a2 2 0 0 1-2.83-2.83l8.49-8.49" />
                    </svg>
                    Attach Files
                  </button>
                  <input ref={fileRef} type="file" multiple style={{ display: 'none' }} onChange={handleFileAdd} />
                </div>

                {files.length > 0 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px,1fr))', gap: 10 }}>
                    {files.map((f, i) => (
                      <FileCard key={i} file={f} onRemove={() => setFiles(prev => prev.filter((_, idx) => idx !== i))} />
                    ))}
                  </div>
                ) : (
                  <div
                    onClick={() => fileRef.current?.click()}
                    style={{
                      border: `1.5px dashed ${BORDER}`, borderRadius: 8,
                      padding: '28px 20px', textAlign: 'center',
                      cursor: 'pointer', color: '#9ca3af', fontSize: 13,
                      fontFamily: FONT, background: '#fafafa',
                      transition: 'all .15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = ACCENT; e.currentTarget.style.background = '#f5f9ff' }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.background = '#fafafa' }}
                  >
                    <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="#d1d5db" strokeWidth="1.5" style={{ display: 'block', margin: '0 auto 10px' }}>
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66L9.41 17.41a2 2 0 0 1-2.83-2.83l8.49-8.49" strokeLinecap="round" />
                    </svg>
                    <div style={{ fontWeight: 600, color: '#374151' }}>Drop files here or click to browse</div>
                    <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 4 }}>Supports any file type</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{
            padding: '18px 32px', borderTop: '1px solid #eef0f4',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: 12, flexShrink: 0,
          }}>
            <div style={{ fontSize: 12, color: '#9ca3af', fontFamily: FONT }}>
              <span style={{ color: '#ef4444' }}>*</span> Required fields
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button
                onClick={onClose}
                style={{
                  padding: '11px 28px', border: `1px solid ${BORDER}`,
                  borderRadius: 8, background: '#fff',
                  fontSize: 14, fontWeight: 600, cursor: 'pointer',
                  color: '#374151', fontFamily: FONT,
                  transition: 'all .15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc' }}
                onMouseLeave={e => { e.currentTarget.style.background = '#fff' }}
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                style={{
                  padding: '11px 32px', border: 'none',
                  borderRadius: 8, background: submitting ? '#94a3b8' : PRIMARY,
                  fontSize: 14, fontWeight: 700,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  color: '#fff', fontFamily: FONT,
                  display: 'flex', alignItems: 'center', gap: 8,
                  transition: 'all .15s',
                }}
                onMouseEnter={e => {
                  if (!submitting) e.currentTarget.style.background = '#1a3d5c'
                }}
                onMouseLeave={e => {
                  if (!submitting) e.currentTarget.style.background = PRIMARY
                }}
              >
                {submitting ? (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                      <polyline points="17 21 17 13 7 13 7 21" />
                      <polyline points="7 3 7 8 15 8" />
                    </svg>
                    Save Visit Report
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}