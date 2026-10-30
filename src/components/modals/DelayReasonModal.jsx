// components/modals/DelayReasonModal.jsx
import { useState } from 'react'
import api from '../../api/axios'

const FONT = "'Inter', 'Segoe UI', sans-serif"
const PRIMARY = '#122C41'
const BORDER = '#d1d5db'

export const getTodayStr = () => {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const isEnquiryOverdue = (dueDate) => {
  if (!dueDate) return false
  const dateStr = String(dueDate).slice(0, 10)
  return dateStr < getTodayStr()
}

export default function DelayReasonModal({ 
  open, 
  onClose, 
  onConfirm, 
  enquiry, 
  actionType = 'update', // 'update', 'quote', 'revision'
  customMessage = null 
}) {
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!open) return null

  const getMessage = () => {
    if (customMessage) return customMessage
    
    const actionMessages = {
      update: 'This enquiry is overdue. Please provide a reason for the delay before updating.',
      quote: 'This enquiry is overdue. Please provide a reason for the delay before creating a quote.',
      revision: 'This enquiry is overdue. Please provide a reason for the delay before creating a revision.',
    }
    return actionMessages[actionType] || 'This enquiry is overdue. Please provide a reason for the delay.'
  }

  const handleSubmit = async () => {
    if (!reason.trim()) {
      alert('Please provide a reason for the delay')
      return
    }

    setSubmitting(true)
    try {
      if (enquiry?.id) {
        await api.post(`/enquiries/${enquiry.id}/add_delay_reason/`, { reason: reason.trim() })
      }
      onConfirm(reason.trim())
      setReason('')
      onClose()
    } catch (error) {
      console.error('Error adding delay reason:', error)
      const errData = error.response?.data
      const errDetail = errData?.detail || errData?.reason?.[0] || (typeof errData === 'string' ? errData : '')
      if (typeof errDetail === 'string' && errDetail.toLowerCase().includes('not overdue')) {
        // If backend says not overdue, allow proceeding
        onConfirm(reason.trim())
        setReason('')
        onClose()
      } else {
        alert(errDetail || 'Failed to record delay reason')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const customerName = enquiry?.customer_detail?.company_name || enquiry?.customer?.company_name || enquiry?.customer_name

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15,23,42,.55)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1100,
      backdropFilter: 'blur(4px)',
      padding: '16px'
    }}>
      <div style={{
        background: '#fff',
        borderRadius: 16,
        width: '100%',
        maxWidth: 500,
        padding: '28px 30px',
        boxShadow: '0 25px 60px rgba(0,0,0,.25)',
        maxHeight: '90vh',
        overflowY: 'auto'
      }}>
        <div style={{
          width: 52,
          height: 52,
          borderRadius: '50%',
          background: '#fef3c7',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 14px'
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>

        <h2 style={{
          textAlign: 'center',
          fontSize: 19,
          fontWeight: 700,
          color: '#111827',
          margin: '0 0 6px',
          fontFamily: FONT
        }}>
          Enquiry Overdue
        </h2>

        {enquiry?.enquiry_number && (
          <div style={{ textAlign: 'center', fontSize: 13, fontWeight: 600, color: PRIMARY, marginBottom: 8 }}>
            {enquiry.enquiry_number} {customerName ? `• ${customerName}` : ''}
          </div>
        )}

        <p style={{
          textAlign: 'center',
          color: '#6b7280',
          fontSize: 13.5,
          margin: '0 0 16px',
          fontFamily: FONT,
          lineHeight: 1.5
        }}>
          {getMessage()}
          {enquiry?.due_date && (
            <span style={{ display: 'block', marginTop: 6, color: '#dc2626', fontWeight: 600, fontSize: 12.5 }}>
              Due Date: {new Date(enquiry.due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          )}
        </p>

        {/* Previous delay reasons if any */}
        {enquiry?.delay_reasons && enquiry.delay_reasons.length > 0 && (
          <div style={{
            marginBottom: 18,
            padding: '10px 14px',
            background: '#fffbeb',
            borderRadius: 8,
            border: '1px solid #fde68a',
            fontSize: 12,
            color: '#78350f',
            maxHeight: 120,
            overflowY: 'auto'
          }}>
            <div style={{ fontWeight: 700, marginBottom: 6, color: '#92400e' }}>
              Previous Delay Reasons ({enquiry.delay_reasons.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {enquiry.delay_reasons.map((dr, idx) => (
                <div key={dr.id || idx} style={{ borderTop: idx > 0 ? '1px dashed #fcd34d' : 'none', paddingTop: idx > 0 ? 5 : 0 }}>
                  <div style={{ fontSize: 11, color: '#b45309', fontWeight: 600 }}>
                    {dr.created_at ? new Date(dr.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}
                    {dr.created_by_name ? ` • by ${dr.created_by_name}` : ''}
                  </div>
                  <div style={{ color: '#451a03', marginTop: 2 }}>{dr.reason}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginBottom: 22 }}>
          <label style={{
            display: 'block',
            fontSize: 12.5,
            fontWeight: 600,
            color: '#374151',
            marginBottom: 7,
            fontFamily: FONT
          }}>
            Delay Reason <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <textarea
            rows={4}
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Please explain why this enquiry is delayed..."
            style={{
              width: '100%',
              padding: '12px 14px',
              border: `1.5px solid ${BORDER}`,
              borderRadius: 9,
              fontSize: 13.5,
              fontFamily: FONT,
              color: '#111827',
              resize: 'vertical',
              outline: 'none',
              boxSizing: 'border-box',
              background: '#fafafa'
            }}
            autoFocus
          />
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button
            onClick={onClose}
            style={{
              flex: 1,
              padding: '11px 0',
              borderRadius: 8,
              border: `1.5px solid ${BORDER}`,
              background: '#fff',
              color: '#4b5563',
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: FONT
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            style={{
              flex: 1,
              padding: '11px 0',
              borderRadius: 8,
              border: 'none',
              background: '#d97706',
              color: '#fff',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting ? 0.7 : 1,
              fontFamily: FONT,
              boxShadow: '0 2px 8px rgba(217,119,6,.3)'
            }}
          >
            {submitting ? 'Submitting...' : 'Confirm & Continue'}
          </button>
        </div>
      </div>
    </div>
  )
}