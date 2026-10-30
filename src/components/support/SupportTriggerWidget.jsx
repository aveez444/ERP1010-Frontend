import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import api from '../../api/axios'

const CATEGORIES = [
  { value: 'BUG', label: 'Bug / Malfunction' },
  { value: 'UI_UX', label: 'Display / Layout Glitch' },
  { value: 'CALCULATION', label: 'GST / Pricing Calculation' },
  { value: 'PERFORMANCE', label: 'Slow Loading / Freeze' },
  { value: 'FEATURE', label: 'Feature Suggestion' },
  { value: 'OTHER', label: 'General Support / Inquiry' },
]

const SEVERITIES = [
  { value: 'LOW', label: 'Low', desc: 'Cosmetic / Non-blocking', color: '#64748b', bg: '#f1f5f9' },
  { value: 'MEDIUM', label: 'Medium', desc: 'Affects standard task', color: '#0284c7', bg: '#e0f2fe' },
  { value: 'HIGH', label: 'High', desc: 'Severely hinders work', color: '#ea580c', bg: '#ffedd5' },
  { value: 'CRITICAL', label: 'Critical', desc: 'System blocker / Crash', color: '#dc2626', bg: '#fee2e2' },
]

export default function SupportTriggerWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [successData, setSuccessData] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  const location = useLocation()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  // Form state
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('BUG')
  const [severity, setSeverity] = useState('MEDIUM')
  const [description, setDescription] = useState('')
  const [attachment, setAttachment] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')

  // Listen for custom event so any link in the app can open the modal
  useEffect(() => {
    const handleOpen = () => {
      setIsOpen(true)
      setSuccessData(null)
      setErrorMsg('')
    }
    window.addEventListener('open-support-modal', handleOpen)
    return () => window.removeEventListener('open-support-modal', handleOpen)
  }, [])

  // Manage preview URL
  useEffect(() => {
    if (!attachment) {
      setPreviewUrl('')
      return
    }
    if (attachment.type.startsWith('image/')) {
      const url = URL.createObjectURL(attachment)
      setPreviewUrl(url)
      return () => URL.revokeObjectURL(url)
    } else {
      setPreviewUrl('')
    }
  }, [attachment])

  const resetForm = () => {
    setTitle('')
    setCategory('BUG')
    setSeverity('MEDIUM')
    setDescription('')
    setAttachment(null)
    setPreviewUrl('')
    setErrorMsg('')
    setSuccessData(null)
  }

  const handleClose = () => {
    setIsOpen(false)
    resetForm()
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setErrorMsg('Attachment must be under 15MB')
        return
      }
      setAttachment(file)
      setErrorMsg('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim()) {
      setErrorMsg('Please provide a brief summary of the issue.')
      return
    }
    if (!description.trim()) {
      setErrorMsg('Please describe what happened or steps to reproduce.')
      return
    }

    setSubmitting(true)
    setErrorMsg('')

    try {
      const formData = new FormData()
      formData.append('title', title.trim())
      formData.append('category', category)
      formData.append('severity', severity)
      formData.append('description', description.trim())
      formData.append('page_url', window.location.href)
      formData.append('browser_info', navigator.userAgent)
      if (attachment) {
        formData.append('attachment', attachment)
      }

      const res = await api.post('/support/tickets/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      setSuccessData(res.data)
    } catch (err) {
      console.error('Failed to submit ticket:', err)
      const detail = err.response?.data?.detail || err.response?.data?.error || 'Failed to submit ticket. Please check connection and try again.'
      setErrorMsg(detail)
    } finally {
      setSubmitting(false)
    }
  }

  const rolePrefix = location.pathname.startsWith('/manager') ? 'manager' : 'employee'

  return (
    <>
      {/* ── FLOATING TRIGGER BUTTON (Bottom-Right) ── */}
      {!isOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 9990,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <button
            onClick={() => {
              setIsOpen(true)
              setSuccessData(null)
              setErrorMsg('')
            }}
            title="Report an issue or get help from support"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              padding: '10px 18px',
              borderRadius: 30,
              background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.4), 0 8px 10px -6px rgba(15, 23, 42, 0.2)',
              fontSize: '0.84rem',
              fontWeight: 600,
              letterSpacing: '0.01em',
              cursor: 'pointer',
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)'
              e.currentTarget.style.boxShadow = '0 14px 28px -4px rgba(15, 23, 42, 0.5)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = '0 10px 25px -5px rgba(15, 23, 42, 0.4)'
            }}
          >
            {/* Pulsing indicator dot */}
            <span style={{ position: 'relative', display: 'flex', width: 8, height: 8 }}>
              <span
                style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  backgroundColor: '#38bdf8',
                  opacity: 0.75,
                  animation: 'ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite',
                }}
              />
              <span
                style={{
                  position: 'relative',
                  display: 'inline-flex',
                  borderRadius: '50%',
                  width: 8,
                  height: 8,
                  backgroundColor: '#0284c7',
                }}
              />
            </span>

            {/* Support Headset / Lifebuoy Icon */}
            <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
            <span>Need Help / Report Issue</span>
          </button>
        </div>
      )}

      {/* ── MODAL OVERLAY ── */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) handleClose()
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              width: '100%',
              maxWidth: 580,
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
              animation: 'fadeInScale 0.2s ease-out',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '18px 24px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'linear-gradient(to right, #f8fafc, #ffffff)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: '#e0f2fe',
                    color: '#0369a1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                    {successData ? 'Ticket Submitted' : 'Report an Issue / Support Request'}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                    {successData ? 'Our support and engineering team has received your ticket.' : 'Directly notified to the development and operations team'}
                  </p>
                </div>
              </div>

              <button
                onClick={handleClose}
                disabled={submitting}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: 6,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = '#0f172a'; e.currentTarget.style.background = '#f1f5f9' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'transparent' }}
              >
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
              {successData ? (
                /* Success View */
                <div style={{ textAlign: 'center', padding: '16px 8px 10px' }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      background: '#dcfce7',
                      color: '#16a34a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 16px',
                    }}
                  >
                    <svg width="30" height="30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>

                  <span
                    style={{
                      display: 'inline-block',
                      padding: '4px 12px',
                      borderRadius: 20,
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      letterSpacing: '0.05em',
                      marginBottom: 10,
                    }}
                  >
                    {successData.ticket_number}
                  </span>

                  <h4 style={{ margin: '0 0 8px', fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                    Thank you! Your issue is logged.
                  </h4>
                  <p style={{ margin: '0 0 20px', fontSize: '0.86rem', color: '#64748b', lineHeight: 1.5 }}>
                    Your ticket <strong>{successData.ticket_number}</strong> is now queued for our engineering team. We've logged your current page path and diagnostic details.
                  </p>

                  <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                    <button
                      onClick={() => {
                        handleClose()
                        navigate(`/${rolePrefix}/support`)
                      }}
                      style={{
                        padding: '9px 18px',
                        borderRadius: 8,
                        background: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                      }}
                    >
                      View My Support Tickets →
                    </button>
                    <button
                      onClick={handleClose}
                      style={{
                        padding: '9px 18px',
                        borderRadius: 8,
                        background: '#f1f5f9',
                        color: '#475569',
                        border: '1px solid #cbd5e1',
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                      }}
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                /* Form View */
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Context Auto-Detection Banner */}
                  <div
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: 10,
                      padding: '10px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.78rem',
                      color: '#64748b',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: '#0284c7', fontWeight: 600 }}>📍 Auto-Captured Route:</span>
                      <code style={{ background: '#e2e8f0', padding: '2px 6px', borderRadius: 4, color: '#0f172a', fontWeight: 600 }}>
                        {location.pathname}
                      </code>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>✓ Attached</span>
                  </div>

                  {errorMsg && (
                    <div
                      style={{
                        padding: '10px 14px',
                        background: '#fee2e2',
                        border: '1px solid #fca5a5',
                        borderRadius: 8,
                        color: '#b91c1c',
                        fontSize: '0.82rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* Title */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                      Issue Summary / Title <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. GST line item showing 0 on invoice creation"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      disabled={submitting}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: '0.86rem',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'border-color 0.15s',
                      }}
                      onFocus={(e) => { e.target.style.borderColor = '#0284c7' }}
                      onBlur={(e) => { e.target.style.borderColor = '#cbd5e1' }}
                    />
                  </div>

                  {/* Category & Severity Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    {/* Category */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                        Issue Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        disabled={submitting}
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          borderRadius: 8,
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          background: '#ffffff',
                          outline: 'none',
                          cursor: 'pointer',
                          boxSizing: 'border-box',
                        }}
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Severity */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                        Severity
                      </label>
                      <select
                        value={severity}
                        onChange={(e) => setSeverity(e.target.value)}
                        disabled={submitting}
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          borderRadius: 8,
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          background: '#ffffff',
                          outline: 'none',
                          cursor: 'pointer',
                          boxSizing: 'border-box',
                        }}
                      >
                        {SEVERITIES.map((sev) => (
                          <option key={sev.value} value={sev.value}>
                            {sev.label} - {sev.desc}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                      Description & Steps to Reproduce <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Please explain what you clicked, what you expected to happen, and what actually occurred..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      disabled={submitting}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: '0.85rem',
                        outline: 'none',
                        resize: 'vertical',
                        fontFamily: 'inherit',
                        boxSizing: 'border-box',
                        lineHeight: 1.5,
                      }}
                      onFocus={(e) => { e.target.style.borderColor = '#0284c7' }}
                      onBlur={(e) => { e.target.style.borderColor = '#cbd5e1' }}
                    />
                  </div>

                  {/* Attachment / Screenshot */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                      Attach Screenshot or File (Optional)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,.pdf,.log,.txt"
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />

                    {!attachment ? (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          border: '2px dashed #cbd5e1',
                          borderRadius: 8,
                          padding: '14px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          background: '#f8fafc',
                          transition: 'all 0.15s',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#0284c7'; e.currentTarget.style.background = '#f0f9ff' }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#f8fafc' }}
                      >
                        <div style={{ color: '#0284c7', display: 'flex', justifyContent: 'center', marginBottom: 4 }}>
                          <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                        </div>
                        <span style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 500 }}>
                          Click to attach screenshot or log file (Max 15MB)
                        </span>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          borderRadius: 8,
                          background: '#f1f5f9',
                          border: '1px solid #cbd5e1',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
                          {previewUrl ? (
                            <img
                              src={previewUrl}
                              alt="Screenshot preview"
                              style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6, border: '1px solid #cbd5e1' }}
                            />
                          ) : (
                            <span style={{ color: '#0284c7' }}>📄</span>
                          )}
                          <span style={{ fontSize: '0.82rem', color: '#1e293b', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {attachment.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAttachment(null)
                            if (fileInputRef.current) fileInputRef.current.value = ''
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Submit Button Bar */}
                  <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8, paddingTop: 14, borderTop: '1px solid #f1f5f9' }}>
                    <button
                      type="button"
                      onClick={handleClose}
                      disabled={submitting}
                      style={{
                        padding: '9px 18px',
                        borderRadius: 8,
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        color: '#475569',
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        padding: '9px 22px',
                        borderRadius: 8,
                        background: submitting ? '#94a3b8' : 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                        border: 'none',
                        color: '#ffffff',
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        cursor: submitting ? 'not-allowed' : 'pointer',
                        boxShadow: '0 4px 6px -1px rgba(2, 132, 199, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      {submitting ? (
                        <>
                          <span
                            style={{
                              display: 'inline-block',
                              width: 14,
                              height: 14,
                              border: '2px solid #ffffff',
                              borderTopColor: 'transparent',
                              borderRadius: '50%',
                              animation: 'spin 0.8s linear infinite',
                            }}
                          />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <span>Submit Issue Ticket</span>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
