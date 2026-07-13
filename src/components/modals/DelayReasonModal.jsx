// components/modals/DelayReasonModal.jsx
import { useState } from 'react'
import api from '../../api/axios'

const FONT = "'Inter', 'Segoe UI', sans-serif"
const PRIMARY = '#122C41'
const BORDER = '#d1d5db'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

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
      // If we have an API call for adding delay reason
      if (enquiry?.id) {
        await api.post(`/enquiries/${enquiry.id}/add_delay_reason/`, { reason })
      }
      onConfirm(reason)
      setReason('')
      onClose()
    } catch (error) {
      console.error('Error adding delay reason:', error)
      alert(error.response?.data?.reason?.[0] || 'Failed to record delay reason')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15,23,42,.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1100,
      backdropFilter: 'blur(4px)'
    }}>
      <div style={{
        background: '#fff',
        borderRadius: 16,
        width: '100%',
        maxWidth: 480,
        padding: '28px 32px',
        boxShadow: '0 25px 60px rgba(0,0,0,.2)'
      }}>
        <div style={{
          width: 52,
          height: 52,
          borderRadius: '50%',
          background: '#fef3c7',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px'
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="1.8">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>

        <h2 style={{
          textAlign: 'center',
          fontSize: 18,
          fontWeight: 700,
          color: '#111827',
          margin: '0 0 8px',
          fontFamily: FONT
        }}>
          Enquiry Overdue
        </h2>

        <p style={{
          textAlign: 'center',
          color: '#6b7280',
          fontSize: 13.5,
          margin: '0 0 20px',
          fontFamily: FONT,
          lineHeight: 1.5
        }}>
          {getMessage()}
          {enquiry?.due_date && (
            <span style={{ display: 'block', marginTop: 8, color: '#dc2626', fontSize: 12 }}>
              Due Date: {new Date(enquiry.due_date).toLocaleDateString('en-IN')}
            </span>
          )}
        </p>

        <div style={{ marginBottom: 24 }}>
          <label style={{
            display: 'block',
            fontSize: 12,
            fontWeight: 600,
            color: '#374151',
            marginBottom: 8,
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
              border: `1px solid ${BORDER}`,
              borderRadius: 10,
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
              borderRadius: 9,
              border: `1px solid ${BORDER}`,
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
              borderRadius: 9,
              border: 'none',
              background: '#d97706',
              color: '#fff',
              fontSize: 13.5,
              fontWeight: 700,
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting ? 0.7 : 1,
              fontFamily: FONT
            }}
          >
            {submitting ? 'Submitting...' : 'Confirm & Continue'}
          </button>
        </div>
      </div>
    </div>
  )
}