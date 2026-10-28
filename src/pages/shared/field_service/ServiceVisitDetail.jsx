// src/pages/shared/field_service/ServiceVisitDetail.jsx
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
  fmtDateTime,
  VISIT_STATUS,
  SPARE_BILLING_MODES,
  REQUIREMENT_STATUS,
  REQUIREMENT_TYPES,
} from './fieldServiceConstants'

export default function ServiceVisitDetail({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [visit, setVisit] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Sub-items states
  const [instruments, setInstruments] = useState([])
  const [spares, setSpares] = useState([])
  const [photos, setPhotos] = useState([])
  const [requirements, setRequirements] = useState([])

  // Modal for adding requirement (flagging spare/instrument)
  const [showAddReqModal, setShowAddReqModal] = useState(false)
  const [reqForm, setReqForm] = useState({
    req_type: 'SPARE',
    part_or_item_name: '',
    part_number: '',
    quantity: 1,
    urgency: 'NORMAL',
    reason_needed: '',
    estimated_unit_cost: 0,
  })

  // Modal for manager review & decide requirement
  const [showReviewReqModal, setShowReviewReqModal] = useState(false)
  const [selectedReqForReview, setSelectedReqForReview] = useState(null)
  const [decideAction, setDecideAction] = useState('APPROVE_BILLABLE')
  const [managerNotes, setManagerNotes] = useState('')
  const [submittingReq, setSubmittingReq] = useState(false)

  // Modal for adding instrument
  const [showAddInstModal, setShowAddInstModal] = useState(false)
  const [instForm, setInstForm] = useState({
    instrument_tag: '',
    analyzer_type: '',
    serial_number: '',
    calibration_status: 'PASSED',
    remarks: '',
  })

  // Modal for adding spare
  const [showAddSpareModal, setShowAddSpareModal] = useState(false)
  const [spareForm, setSpareForm] = useState({
    part_no: '',
    description: '',
    quantity: 1,
    unit_cost_price: 0,
    unit_sell_price: 0,
    billing_mode: 'INCLUDED_IN_CONTRACT', // Mandatory explicit choice
  })

  // Reject modal
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')

  useEffect(() => {
    fetchVisit()
  }, [id])

  const fetchVisit = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/field-service/visits/${id}/`)
      setVisit(res.data)
      setInstruments(res.data.instruments || [])
      setSpares(res.data.spares_consumed || [])
      setPhotos(res.data.photos || [])

      try {
        const reqRes = await api.get('/field-service/requirements/', { params: { visit: id } })
        setRequirements(reqRes.data?.results || reqRes.data || [])
      } catch (e) {
        console.error('Error fetching requirements:', e)
      }
    } catch (err) {
      console.error('Error fetching visit detail:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCheckInNow = async () => {
    try {
      const now = new Date().toISOString()
      const loc = 'Plant Site Check-in (Mobile)'
      const res = await api.patch(`/field-service/visits/${id}/`, {
        check_in_time: now,
        check_in_location: loc,
      })
      setVisit(res.data)
      alert('Site Check-in recorded at ' + new Date().toLocaleTimeString())
    } catch (err) {
      alert('Failed to check in')
    }
  }

  const handleCheckOutNow = async () => {
    try {
      const now = new Date().toISOString()
      const res = await api.patch(`/field-service/visits/${id}/`, {
        check_out_time: now,
      })
      setVisit(res.data)
      alert('Site Check-out recorded at ' + new Date().toLocaleTimeString())
    } catch (err) {
      alert('Failed to check out')
    }
  }

  const handleSaveVisitDetails = async () => {
    const manDaysNum = parseFloat(visit.man_days_consumed)
    if (!isNaN(manDaysNum)) {
      if (manDaysNum > 1.5) {
        return alert('A single visit log cannot exceed 1.5 man-days (max 12 hours). For multi-day site deployments, please log each day as a separate visit log.')
      }
      if (manDaysNum < 0.25) {
        return alert('Man-days must be at least 0.25 (2 hours).')
      }
    }
    setSaving(true)
    try {
      const res = await api.patch(`/field-service/visits/${id}/`, {
        work_performed: visit.work_performed,
        technical_findings: visit.technical_findings,
        man_days_consumed: manDaysNum,
        travel_hours: visit.travel_hours,
        travel_cost: visit.travel_cost,
        other_expenses: visit.other_expenses,
        customer_poc_name: visit.customer_poc_name,
        customer_rating: visit.customer_rating,
        customer_feedback: visit.customer_feedback,
      })
      setVisit(res.data)
      alert('Visit details saved successfully!')
    } catch (err) {
      alert(err.response?.data?.man_days_consumed?.[0] || 'Failed to save visit details')
    } finally {
      setSaving(false)
    }
  }

  const handleSubmitVisit = async () => {
    const manDaysNum = parseFloat(visit.man_days_consumed)
    if (!visit.man_days_consumed || isNaN(manDaysNum) || manDaysNum <= 0) {
      return alert('Please enter actual man-days consumed before submitting.')
    }
    if (manDaysNum > 1.5) {
      return alert('A single visit log cannot exceed 1.5 man-days (max 12 hours). For multi-day site deployments, please log each day as a separate visit log.')
    }
    if (manDaysNum < 0.25) {
      return alert('Man-days must be at least 0.25 (2 hours).')
    }
    try {
      await api.post(`/field-service/visits/${id}/submit/`)
      alert('Visit log submitted for manager review!')
      fetchVisit()
    } catch (err) {
      alert(err.response?.data?.error || err.response?.data?.detail || 'Failed to submit visit')
    }
  }

  const handleApprove = async () => {
    try {
      await api.post(`/field-service/visits/${id}/approve/`)
      alert('Visit approved! Contract man-days have been decremented.')
      fetchVisit()
    } catch (err) {
      const msg = err.response?.data?.detail || err.response?.data?.error || err.response?.data?.message || 'Failed to approve visit'
      alert(typeof msg === 'string' ? msg : JSON.stringify(msg))
    }
  }

  const handleConfirmReject = async () => {
    if (!rejectionReason.trim()) return alert('Please enter a rejection reason')
    try {
      await api.post(`/field-service/visits/${id}/reject/`, {
        rejection_reason: rejectionReason,
      })
      setShowRejectModal(false)
      fetchVisit()
      alert('Visit rejected.')
    } catch (err) {
      const msg = err.response?.data?.detail || err.response?.data?.error || err.response?.data?.message || 'Failed to reject visit'
      alert(typeof msg === 'string' ? msg : JSON.stringify(msg))
    }
  }

  // Adding instrument
  const handleAddInstrument = async () => {
    if (!instForm.instrument_tag.trim()) return alert('Please enter instrument tag')
    try {
      const updatedList = [...instruments, instForm]
      const res = await api.patch(`/field-service/visits/${id}/`, {
        instruments: updatedList,
      })
      setVisit(res.data)
      setInstruments(res.data.instruments || [])
      setShowAddInstModal(false)
      setInstForm({ instrument_tag: '', analyzer_type: '', serial_number: '', calibration_status: 'PASSED', remarks: '' })
    } catch (err) {
      alert('Failed to add instrument record')
    }
  }

  // Adding spare
  const handleAddSpare = async () => {
    if (!spareForm.description.trim() && !spareForm.part_no.trim()) {
      return alert('Please enter spare part number or description')
    }
    if (!spareForm.billing_mode) {
      return alert('Please explicitly choose billing mode: Included in Contract or Billable Extra')
    }
    try {
      const updatedList = [...spares, spareForm]
      const res = await api.patch(`/field-service/visits/${id}/`, {
        spares_consumed: updatedList,
      })
      setVisit(res.data)
      setSpares(res.data.spares_consumed || [])
      setShowAddSpareModal(false)
      setSpareForm({ part_no: '', description: '', quantity: 1, unit_cost_price: 0, unit_sell_price: 0, billing_mode: 'INCLUDED_IN_CONTRACT' })
    } catch (err) {
      alert('Failed to add spare part')
    }
  }

  // Adding flagged requirement (on-site need)
  const handleAddRequirement = async () => {
    const itemName = (reqForm.part_or_item_name || '').trim()
    if (!itemName) {
      return alert('Please enter part or item name')
    }
    setSubmittingReq(true)
    try {
      const urgencyMap = {
        NORMAL: 'NORMAL',
        URGENT: 'HIGH',
        CRITICAL_STOPPAGE: 'CRITICAL',
        LOW: 'LOW',
        HIGH: 'HIGH',
        CRITICAL: 'CRITICAL',
      }
      const mappedUrgency = urgencyMap[reqForm.urgency] || 'NORMAL'

      await api.post('/field-service/requirements/', {
        visit: id,
        description: itemName,
        part_or_item_name: itemName,
        part_no: reqForm.part_number || '',
        part_number: reqForm.part_number || '',
        requirement_type: reqForm.req_type || 'SPARE',
        req_type: reqForm.req_type || 'SPARE',
        quantity: parseFloat(reqForm.quantity) || 1,
        unit: 'NOS',
        urgency: mappedUrgency,
        reason: reqForm.reason_needed || '',
        reason_needed: reqForm.reason_needed || '',
        estimated_unit_cost: parseFloat(reqForm.estimated_unit_cost) || 0,
      })
      setShowAddReqModal(false)
      setReqForm({
        req_type: 'SPARE',
        part_or_item_name: '',
        part_number: '',
        quantity: 1,
        urgency: 'NORMAL',
        reason_needed: '',
        estimated_unit_cost: 0,
      })
      const reqRes = await api.get('/field-service/requirements/', { params: { visit: id } })
      setRequirements(reqRes.data?.results || reqRes.data || [])
      alert('Requirement successfully flagged for manager review!')
    } catch (err) {
      console.error('Failed to submit requirement:', err)
      const errData = err.response?.data
      let errMsg = 'Failed to submit requirement'
      if (typeof errData === 'string') {
        errMsg = errData
      } else if (errData && typeof errData === 'object') {
        errMsg = Object.entries(errData)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('\n')
      }
      alert(errMsg)
    } finally {
      setSubmittingReq(false)
    }
  }

  const handleOpenReviewReq = (req) => {
    setSelectedReqForReview(req)
    setDecideAction('APPROVE_BILLABLE')
    setManagerNotes('')
    setShowReviewReqModal(true)
  }

  const handleDecideRequirement = async () => {
    if (!selectedReqForReview) return
    setSubmittingReq(true)
    try {
      const res = await api.post(`/field-service/requirements/${selectedReqForReview.id}/decide/`, {
        decision: decideAction,
        action: decideAction,
        manager_notes: managerNotes,
      })
      setShowReviewReqModal(false)
      const reqRes = await api.get('/field-service/requirements/', { params: { visit: id } })
      setRequirements(reqRes.data?.results || reqRes.data || [])

      const spawnedEnquiry = res.data?.enquiry || res.data?.service_enquiry
      if (decideAction === 'APPROVE_BILLABLE' && spawnedEnquiry?.id) {
        if (window.confirm(`Approved as Billable! Service Enquiry ${spawnedEnquiry.enquiry_number} has been auto-created.\n\nDo you want to navigate to the new Service Enquiry now?`)) {
          navigate(`/${role}/field-service/enquiries/${spawnedEnquiry.id}`)
        }
      } else {
        alert(res.data?.message || res.data?.detail || 'Requirement decision recorded.')
      }
    } catch (err) {
      console.error('Failed to record decision:', err)
      const errData = err.response?.data
      let errMsg = 'Failed to record decision'
      if (typeof errData === 'string') {
        errMsg = errData
      } else if (errData && typeof errData === 'object') {
        errMsg = Object.entries(errData)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('\n')
      }
      alert(errMsg)
    } finally {
      setSubmittingReq(false)
    }
  }

  if (loading) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#64748b' }}>Loading visit log...</div>
  }

  if (!visit) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#dc2626' }}>Visit not found.</div>
  }

  const st = VISIT_STATUS[visit.status] || VISIT_STATUS.DRAFT
  const isReadOnly = visit.status === 'APPROVED'

  return (
    <Page>
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={() => navigate(`${basePath}/visits`)}
            title="Back to Visits List"
            style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              border: '1.5px solid #e5e7eb',
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
              transition: 'all 0.15s',
              flexShrink: 0,
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = '#cbd5e1'
              e.currentTarget.style.background = '#f8fafc'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = '#e5e7eb'
              e.currentTarget.style.background = '#fff'
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>{visit.visit_number}</h1></div>
            <span
              style={{
                background: st.bg,
                color: st.color,
                padding: '4px 12px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot || st.color }} />
              {st.label}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {role === 'manager' && (visit.status === 'COMPLETED' || visit.status === 'SUBMITTED') && (
            <>
              <button
                onClick={() => setShowRejectModal(true)}
                style={{
                  background: '#fff',
                  color: '#dc2626',
                  border: '1.5px solid #fca5a5',
                  borderRadius: 8,
                  padding: '8px 14px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = '#fef2f2')}
                onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                title="Reject visit log and send back for revision"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                Reject Visit
              </button>
              <button
                onClick={handleApprove}
                style={{
                  background: '#059669',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 16px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  boxShadow: '0 1px 3px rgba(5,150,105,0.2)',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = '#047857')}
                onMouseLeave={e => (e.currentTarget.style.background = '#059669')}
                title="Approve visit log and deduct contract man-days"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Approve Visit
              </button>
            </>
          )}

          {(visit.status === 'COMPLETED' || visit.status === 'APPROVED') && (
            <button
              onClick={() => navigate(`${basePath}/invoices/new?visit_id=${visit.id}`)}
              style={{
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 2px 6px rgba(18,44,65,0.2)',
              }}
            >
              + Create Invoice from Visit
            </button>
          )}
          <button
            onClick={() => window.print()}
            style={{
              background: '#fff',
              border: `1.5px solid ${BORDER}`,
              borderRadius: 8,
              padding: '8px 16px',
              fontSize: 12,
              fontWeight: 600,
              color: PRIMARY,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            }}
          >
            Print Visit Report
          </button>

          {!isReadOnly && (
            <button
              onClick={handleSaveVisitDetails}
              disabled={saving}
              style={{
                background: '#f1f5f9',
                border: `1px solid ${BORDER}`,
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          )}

          {visit.ticket && (
            <button
              onClick={() => navigate(`${basePath}/visits/new?createForTicket=${visit.ticket}`)}
              style={{
                background: '#fff',
                color: PRIMARY,
                border: `1px solid ${BORDER}`,
                borderRadius: 8,
                padding: '8px 14px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <span>➕ Log Another Day Visit</span>
            </button>
          )}
        </div>
      </div>

      {/* Manager Approval Banner */}
      {role === 'manager' && (visit.status === 'COMPLETED' || visit.status === 'SUBMITTED') && (
        <div
          style={{
            background: '#fff',
            border: `1px solid ${BORDER}`,
            borderLeft: '4px solid #f59e0b',
            borderRadius: 12,
            padding: '16px 22px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                background: '#fef3c7',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: PRIMARY }}>
                Awaiting Manager Approval
              </div>
              <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                Engineer <strong>{visit.engineer_name || 'Field Engineer'}</strong> has logged this visit ({visit.man_days_consumed} man-days). Review the work log below and approve to deduct contract entitlements and advance the ticket workflow.
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button
              onClick={() => setShowRejectModal(true)}
              style={{
                background: '#fff',
                color: '#dc2626',
                border: '1px solid #fca5a5',
                borderRadius: 8,
                padding: '8px 14px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = '#fef2f2')}
              onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              Reject Visit
            </button>
            <button
              onClick={handleApprove}
              style={{
                background: '#059669',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '8px 18px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 1px 3px rgba(5,150,105,0.2)',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = '#047857')}
              onMouseLeave={e => (e.currentTarget.style.background = '#059669')}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Approve Visit
            </button>
          </div>
        </div>
      )}

      {/* Approved Banner */}
      {visit.status === 'APPROVED' && (
        <div
          style={{
            background: '#fff',
            border: `1px solid ${BORDER}`,
            borderLeft: '4px solid #059669',
            borderRadius: 12,
            padding: '14px 20px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: '#dcfce7',
                color: '#15803d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: PRIMARY }}>
                Visit Approved
              </div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 1 }}>
                Approved by <strong>{visit.approved_by_name || 'Manager'}</strong>
                {visit.approved_at ? ` on ${fmtDateTime(visit.approved_at)}` : ''}. Contract man-days have been decremented.
              </div>
            </div>
          </div>
          {visit.ticket && (
            <button
              onClick={() => navigate(`${basePath}/tickets/${visit.ticket}`)}
              style={{
                background: '#fff',
                color: PRIMARY,
                border: `1.5px solid ${BORDER}`,
                borderRadius: 8,
                padding: '7px 14px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = '#cbd5e1'
                e.currentTarget.style.background = '#f8fafc'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = BORDER
                e.currentTarget.style.background = '#fff'
              }}
            >
              View Ticket {visit.ticket_number} (Approve Closure) →
            </button>
          )}
        </div>
      )}

      {/* Rejected Banner */}
      {visit.status === 'REJECTED' && (
        <div
          style={{
            background: '#fff',
            border: `1px solid ${BORDER}`,
            borderLeft: '4px solid #dc2626',
            borderRadius: 12,
            padding: '14px 20px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: '#fee2e2',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#dc2626' }}>
              Visit Log Rejected
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 1 }}>
              Reason: <strong>{visit.rejection_reason || 'No reason provided'}</strong>. The engineer should update the work log or effort and re-save.
            </div>
          </div>
        </div>
      )}

      {/* Visit Header Card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '24px 28px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: PRIMARY }}>
                {visit.visit_number}
              </h1>
              <span
                style={{
                  background: st.bg,
                  color: st.color,
                  padding: '4px 12px',
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />
                {st.label}
              </span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#334155', marginTop: 6 }}>
              Client: {visit.customer_name} | Ticket:{' '}
            {visit.ticket ? (
              <span
                onClick={() => navigate(`${basePath}/tickets/${visit.ticket}`)}
                style={{
                  color: '#1d4ed8',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
                title="Click to view ticket"
              >
                {visit.ticket_number}
              </span>
            ) : (
              <strong>{visit.ticket_number || '—'}</strong>
            )}
            </div>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 4, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span>Engineer: <strong style={{ color: '#1e293b' }}>{visit.engineer_name || 'Unassigned'}</strong></span>
              {visit.secondary_engineers_detail && visit.secondary_engineers_detail.length > 0 && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ color: '#cbd5e1' }}>•</span>
                  <span style={{ color: '#64748b' }}>Supporting:</span>
                  {visit.secondary_engineers_detail.map(sec => (
                    <span
                      key={sec.id}
                      style={{
                        background: '#e0f2fe',
                        color: '#0369a1',
                        border: '1px solid #bae6fd',
                        borderRadius: 12,
                        padding: '1px 8px',
                        fontSize: 11,
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      <span style={{ color: '#1d4ed8', fontSize: 10 }}>●</span>
                      {sec.full_name || sec.username}
                    </span>
                  ))}
                </span>
              )}
              <span style={{ color: '#cbd5e1' }}>|</span>
              <span>Contract: {visit.contract_number || 'Ad-hoc'}</span>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Actual Incurred Visit Cost</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: PRIMARY, marginTop: 2 }}>
              {fmtAmt(visit.visit_cost || 0)}
            </div>
            <div style={{ fontSize: 11, color: '#64748b' }}>
              Effort: {visit.man_days_consumed} days × Daily Rate + Travel
            </div>
          </div>
        </div>

        {/* Check-In / Check-Out Controls */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginTop: 20, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
          <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: `1px solid ${BORDER}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>SITE CHECK-IN</span>
              {!isReadOnly && !visit.check_in_time && (
                <button
                  onClick={handleCheckInNow}
                  style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '4px 10px', fontSize: 11, fontWeight: 600, cursor: 'pointer', transition: 'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = '#1a3f5c'} onMouseLeave={e => e.currentTarget.style.background = PRIMARY}
                >
                  Check In Now
                </button>
              )}
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: PRIMARY }}>
              {fmtDateTime(visit.check_in_time)}
            </div>
            <div style={{ fontSize: 11, color: '#64748b' }}>{visit.check_in_location || 'Location not recorded'}</div>
          </div>

          <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: `1px solid ${BORDER}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>SITE CHECK-OUT</span>
              {!isReadOnly && !visit.check_out_time && (
                <button
                  onClick={handleCheckOutNow}
                  style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '4px 10px', fontSize: 11, fontWeight: 600, cursor: 'pointer', transition: 'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = '#1a3f5c'} onMouseLeave={e => e.currentTarget.style.background = PRIMARY}
                >
                  Check Out Now
                </button>
              )}
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: PRIMARY }}>
              {fmtDateTime(visit.check_out_time)}
            </div>
            <div style={{ fontSize: 11, color: '#64748b' }}>
              {visit.check_in_time && visit.check_out_time ? 'Visit completed' : 'Check out when leaving site'}
            </div>
          </div>
        </div>
      </div>

      {/* Work Done & Findings */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px', color: PRIMARY }}>
          Activity Log & Technical Findings
        </h2>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
            Work Performed On-Site *
          </label>
          <textarea
            rows={4}
            disabled={isReadOnly}
            value={visit.work_performed || ''}
            onChange={e => setVisit({ ...visit, work_performed: e.target.value })}
            placeholder="Detailed chronological log of maintenance, cleaning, adjustments, and calibration tasks done..."
            style={{ width: '100%', padding: 10, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
            Technical Findings, Root Cause & Recommendations
          </label>
          <textarea
            rows={3}
            disabled={isReadOnly}
            value={visit.technical_findings || ''}
            onChange={e => setVisit({ ...visit, technical_findings: e.target.value })}
            placeholder="e.g. Conductivity probe electrode fouled by boiler scale; cleaned with acid solution; advised client to check softener cycle..."
            style={{ width: '100%', padding: 10, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
          />
        </div>

        {/* Effort & Expenses Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginTop: 20, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                Man-Days Consumed * (Max 1.5)
              </label>
              <span style={{ fontSize: 11, color: '#64748b' }}>
                ≈ {Math.round((parseFloat(visit.man_days_consumed) || 0) * 8)} hrs
              </span>
            </div>
            <input
              type="number"
              step="0.25"
              min="0.25"
              max="1.5"
              disabled={isReadOnly}
              value={visit.man_days_consumed || 0}
              onChange={e => setVisit({ ...visit, man_days_consumed: e.target.value })}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: 6,
                border: `1px solid ${parseFloat(visit.man_days_consumed) > 1.5 ? '#ef4444' : BORDER}`,
                fontSize: 13,
                boxSizing: 'border-box',
              }}
            />
            {!isReadOnly && (
              <div style={{ display: 'flex', gap: 4, marginTop: 6, flexWrap: 'wrap' }}>
                {[
                  { value: 0.5, label: '0.5d (4h)' },
                  { value: 1.0, label: '1.0d (8h)' },
                  { value: 1.25, label: '1.25d (10h)' },
                  { value: 1.5, label: '1.5d (12h)' },
                ].map(p => {
                  const isSelected = parseFloat(visit.man_days_consumed) === p.value
                  return (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setVisit({ ...visit, man_days_consumed: p.value })}
                      style={{
                        padding: '2px 6px',
                        borderRadius: 4,
                        fontSize: 10.5,
                        fontWeight: isSelected ? 700 : 500,
                        border: isSelected ? '1px solid #0284c7' : '1px solid #cbd5e1',
                        background: isSelected ? '#e0f2fe' : '#f8fafc',
                        color: isSelected ? '#0369a1' : '#475569',
                        cursor: 'pointer',
                      }}
                    >
                      {p.label}
                    </button>
                  )
                })}
              </div>
            )}
            {parseFloat(visit.man_days_consumed) > 1.5 && (
              <div style={{
                marginTop: 6,
                padding: '6px 10px',
                borderRadius: 6,
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                fontSize: 11,
                fontWeight: 600,
                lineHeight: 1.3,
              }}>
                ⚠️ Max 1.5 man-days (12 hours) allowed per visit log. For multi-day site deployments, create a separate visit log for each day.
              </div>
            )}
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
              Travel Hours
            </label>
            <input
              type="number"
              step="0.5"
              disabled={isReadOnly}
              value={visit.travel_hours || 0}
              onChange={e => setVisit({ ...visit, travel_hours: e.target.value })}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
              Travel Expenses (₹)
            </label>
            <input
              type="number"
              disabled={isReadOnly}
              value={visit.travel_cost || 0}
              onChange={e => setVisit({ ...visit, travel_cost: e.target.value })}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
              Other Site Expenses (₹)
            </label>
            <input
              type="number"
              disabled={isReadOnly}
              value={visit.other_expenses || 0}
              onChange={e => setVisit({ ...visit, other_expenses: e.target.value })}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
            />
          </div>
        </div>
      </div>

      {/* Instruments Serviced & Calibrated Section */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
              Instruments Serviced & Calibrated ({instruments.length})
            </h2>
            <span style={{ fontSize: 12, color: '#64748b' }}>Individual analyzer tags tested, adjusted, and calibrated</span>
          </div>
          {!isReadOnly && (
            <button
              onClick={() => setShowAddInstModal(true)}
              style={{
                background: '#f1f5f9',
                border: `1px solid ${BORDER}`,
                borderRadius: 6,
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 600,
                color: PRIMARY,
                cursor: 'pointer',
              }}
            >
              + Add Serviced Instrument
            </button>
          )}
        </div>

        {instruments.length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            No instruments recorded for this visit yet. Click "+ Add Serviced Instrument".
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 0', fontWeight: 600 }}>Tag #</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Analyzer Type</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Serial Number</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Calibration Status</th>
                  <th style={{ padding: '12px 14px', borderRadius: '0 8px 0 0', fontWeight: 600 }}>Remarks / Readings</th>
                </tr>
              </thead>
              <tbody>
                {instruments.map((inst, i) => (
                  <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: PRIMARY }}>{inst.instrument_tag}</td>
                    <td style={{ padding: '10px 14px' }}>{inst.analyzer_type || '—'}</td>
                    <td style={{ padding: '10px 14px', color: '#64748b' }}>{inst.serial_number || '—'}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span
                        style={{
                          background: inst.calibration_status === 'PASSED' ? '#e6fff5' : inst.calibration_status === 'FAILED' ? '#fef2f2' : '#eff6ff',
                          color: inst.calibration_status === 'PASSED' ? '#0a9e6e' : inst.calibration_status === 'FAILED' ? '#dc2626' : '#2563eb',
                          padding: '3px 8px',
                          borderRadius: 12,
                          fontWeight: 700,
                          fontSize: 11,
                        }}
                      >
                        {inst.calibration_status}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{inst.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MRO Spares Consumed Section (Crucial Requirement: Explicit Billing Mode Selection) */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
              MRO Spares & Consumables Consumed ({spares.length})
            </h2>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Tracks whether parts are drawn from contract pool vs billed separately
            </span>
          </div>
          {!isReadOnly && (
            <button
              onClick={() => setShowAddSpareModal(true)}
              style={{
                background: '#f1f5f9',
                border: `1px solid ${BORDER}`,
                borderRadius: 6,
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 600,
                color: PRIMARY,
                cursor: 'pointer',
              }}
            >
              + Record Spare Consumed
            </button>
          )}
        </div>

        {spares.length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            No spares consumed during this visit.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 0', fontWeight: 600 }}>Part #</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Description</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Quantity</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Unit Cost</th>
                  <th style={{ padding: '12px 14px', borderRadius: '0 8px 0 0', fontWeight: 600 }}>Billing Classification</th>
                </tr>
              </thead>
              <tbody>
                {spares.map((sp, i) => {
                  const bmode = SPARE_BILLING_MODES[sp.billing_mode] || SPARE_BILLING_MODES.INCLUDED_IN_CONTRACT
                  return (
                    <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                      <td style={{ padding: '10px 14px', fontWeight: 700, color: PRIMARY }}>{sp.part_no || '—'}</td>
                      <td style={{ padding: '10px 14px' }}>{sp.description}</td>
                      <td style={{ padding: '10px 14px', fontWeight: 600 }}>{sp.quantity}</td>
                      <td style={{ padding: '10px 14px', color: '#64748b' }}>{fmtAmt(sp.unit_cost_price)}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <span
                          style={{
                            background: bmode.badgeBg,
                            color: bmode.badgeColor,
                            padding: '3px 10px',
                            borderRadius: 14,
                            fontWeight: 700,
                            fontSize: 11,
                          }}
                        >
                          {bmode.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* On-Site Spares & Equipment Requirements (Flagged for Manager Commercial Review) */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
                On-Site Requirements Flagged for Review ({requirements.length})
              </h2>
              <span style={{ fontSize: 10.5, background: '#f1f5f9', color: '#475569', border: `1px solid ${BORDER}`, padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>
                Commercial Pipeline Feed
              </span>
            </div>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Field engineers identify needed parts, damaged components, or extra equipment. Managers review to supply free or spawn billable enquiries.
            </span>
          </div>
          {!isReadOnly && (
            <button
              onClick={() => setShowAddReqModal(true)}
              style={{
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 2px 5px rgba(18,44,65,0.18)',
                transition: 'background 0.15s ease, box-shadow 0.15s ease',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = '#1a3f5c')}
              onMouseLeave={e => (e.currentTarget.style.background = PRIMARY)}
            >
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Flag Required Spare / Instrument
            </button>
          )}
        </div>

        {requirements.length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13, background: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1' }}>
            No additional requirements or spares flagged during this visit.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 0', fontWeight: 600 }}>Req #</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Item & Type</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Part #</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Qty</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Urgency</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Reason / Notes</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Review Status</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Follow-Up Enquiry</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right', borderRadius: '0 8px 0 0', fontWeight: 600 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {requirements.map((req) => {
                  const stConfig = REQUIREMENT_STATUS[req.status] || { bg: '#f1f5f9', color: '#475569', label: req.status_display || req.status }
                  const typeKey = req.requirement_type || req.req_type
                  const typeLabel = req.requirement_type_display || req.req_type_display || REQUIREMENT_TYPES[typeKey] || typeKey
                  const isManager = role === 'manager'
                  const canReview = isManager && ['RAISED', 'UNDER_REVIEW', 'INFO_REQUESTED'].includes(req.status)
                  const enquiryId = req.created_service_enquiry || req.service_enquiry_id
                  const enquiryNumber = req.service_enquiry_number || req.spawned_enquiry_number
                  const isCritical = ['CRITICAL', 'CRITICAL_STOPPAGE'].includes(req.urgency)
                  const isUrgent = ['HIGH', 'URGENT'].includes(req.urgency)

                  return (
                    <tr key={req.id} style={{ borderBottom: `1px solid ${BORDER}` }}>
                      <td style={{ padding: '10px 14px', fontWeight: 700, color: PRIMARY, fontSize: 12 }}>
                        {req.req_number || req.requirement_number}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 600, color: PRIMARY }}>{req.part_or_item_name || req.description}</div>
                        <span style={{ fontSize: 11, color: '#64748b' }}>{typeLabel}</span>
                      </td>
                      <td style={{ padding: '10px 14px', color: '#64748b', fontSize: 12 }}>
                        {req.part_number || req.part_no || '—'}
                      </td>
                      <td style={{ padding: '10px 14px', fontWeight: 600 }}>
                        {req.quantity}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 10,
                            background: isCritical
                              ? '#fef2f2'
                              : isUrgent
                              ? '#fff7ed'
                              : '#f1f5f9',
                            color: isCritical
                              ? '#dc2626'
                              : isUrgent
                              ? '#ea580c'
                              : '#475569',
                          }}
                        >
                          {req.urgency_display || req.urgency}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', color: '#475569', maxWidth: 220, fontSize: 12 }}>
                        <div>{req.reason_needed || req.reason}</div>
                        {req.manager_notes && (
                          <div style={{ fontSize: 11, color: '#0369a1', marginTop: 4, background: '#f0f9ff', padding: '2px 6px', borderRadius: 4 }}>
                            <strong>Manager Note:</strong> {req.manager_notes}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span
                          style={{
                            background: stConfig.bg,
                            color: stConfig.color,
                            padding: '3px 10px',
                            borderRadius: 14,
                            fontWeight: 700,
                            fontSize: 11,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {stConfig.label}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        {enquiryId ? (
                          <button
                            onClick={() => navigate(`/${role}/field-service/enquiries/${enquiryId}`)}
                            style={{
                              background: '#f3e8ff',
                              color: '#7e22ce',
                              border: '1px solid #d8b4fe',
                              padding: '3px 8px',
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            {enquiryNumber || 'View Enquiry'}
                          </button>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: 12 }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        {canReview && (
                          <button
                            onClick={() => handleOpenReviewReq(req)}
                            style={{
                              background: '#122C41',
                              color: '#fff',
                              border: 'none',
                              padding: '5px 12px',
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Review & Decide
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Sign-off & Feedback Section */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px', color: PRIMARY }}>
          Customer Sign-Off & Review
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
              Customer Representative Name (Signatory)
            </label>
            <input
              type="text"
              disabled={isReadOnly}
              value={visit.customer_poc_name || ''}
              onChange={e => setVisit({ ...visit, customer_poc_name: e.target.value })}
              placeholder="e.g. Mr. S. K. Gupta (Plant Head)"
              style={{ width: '100%', padding: 9, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
              Customer Satisfaction Rating (1 to 5 Stars)
            </label>
            <select
              disabled={isReadOnly}
              value={visit.customer_rating || ''}
              onChange={e => setVisit({ ...visit, customer_rating: parseInt(e.target.value) || null })}
              style={{ width: '100%', padding: 9, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
            >
              <option value="">Select rating...</option>
              <option value="5">5 Stars (Excellent)</option>
              <option value="4">4 Stars (Good)</option>
              <option value="3">3 Stars (Satisfactory)</option>
              <option value="2">2 Stars (Needs Improvement)</option>
              <option value="1">1 Star (Poor)</option>
            </select>
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
            Customer Feedback & Remarks
          </label>
          <textarea
            rows={2}
            disabled={isReadOnly}
            value={visit.customer_feedback || ''}
            onChange={e => setVisit({ ...visit, customer_feedback: e.target.value })}
            placeholder="Feedback provided by customer on quality of service..."
            style={{ width: '100%', padding: 10, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
          />
        </div>
      </div>

      {/* Modal: Add Instrument */}
      {showAddInstModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: 440, maxWidth: '92%' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px', color: PRIMARY }}>Record Serviced Instrument</h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Instrument Tag *</label>
              <input
                type="text"
                placeholder="pH-101"
                value={instForm.instrument_tag}
                onChange={e => setInstForm({ ...instForm, instrument_tag: e.target.value })}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Analyzer Type</label>
              <input
                type="text"
                placeholder="pH Analyzer with Flow Chamber"
                value={instForm.analyzer_type}
                onChange={e => setInstForm({ ...instForm, analyzer_type: e.target.value })}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Calibration Status</label>
              <select
                value={instForm.calibration_status}
                onChange={e => setInstForm({ ...instForm, calibration_status: e.target.value })}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
              >
                <option value="PASSED">Passed</option>
                <option value="ADJUSTED">Adjusted & Passed</option>
                <option value="FAILED">Failed</option>
                <option value="NOT_APPLICABLE">Not Applicable</option>
              </select>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Remarks / Calibration Readings</label>
              <input
                type="text"
                placeholder="Buffer 7.00: 7.02 pH, Slope: 98.4%"
                value={instForm.remarks}
                onChange={e => setInstForm({ ...instForm, remarks: e.target.value })}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setShowAddInstModal(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleAddInstrument}
                style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Add Instrument
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Spare (Enforces Mandatory Billing Mode Selection) */}
      {showAddSpareModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: 460, maxWidth: '92%' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px', color: PRIMARY }}>Record Consumed Spare / Consumable</h3>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Part Number</label>
              <input
                type="text"
                placeholder="e.g. ELEC-PH-001"
                value={spareForm.part_no}
                onChange={e => setSpareForm({ ...spareForm, part_no: e.target.value })}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Description *</label>
              <input
                type="text"
                placeholder="e.g. Combination pH Electrode with Cable"
                value={spareForm.description}
                onChange={e => setSpareForm({ ...spareForm, description: e.target.value })}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Quantity</label>
                <input
                  type="number"
                  step="1"
                  value={spareForm.quantity}
                  onChange={e => setSpareForm({ ...spareForm, quantity: parseFloat(e.target.value) || 1 })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Internal Unit Cost (₹)</label>
                <input
                  type="number"
                  value={spareForm.unit_cost_price}
                  onChange={e => setSpareForm({ ...spareForm, unit_cost_price: parseFloat(e.target.value) || 0 })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            {/* MANDATORY EXPLICIT BILLING MODE SELECTION */}
            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: `1px solid ${BORDER}`, marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, display: 'block', marginBottom: 8 }}>
                Billing Classification (Required Decision) *
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="billing_mode"
                    value="INCLUDED_IN_CONTRACT"
                    checked={spareForm.billing_mode === 'INCLUDED_IN_CONTRACT'}
                    onChange={() => setSpareForm({ ...spareForm, billing_mode: 'INCLUDED_IN_CONTRACT' })}
                  />
                  <span>
                    <strong>Included in Contract Pool</strong> — No extra charge to customer
                  </span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="billing_mode"
                    value="BILLABLE_EXTRA"
                    checked={spareForm.billing_mode === 'BILLABLE_EXTRA'}
                    onChange={() => setSpareForm({ ...spareForm, billing_mode: 'BILLABLE_EXTRA' })}
                  />
                  <span>
                    <strong>Billable Extra</strong> — Invoiced separately to customer
                  </span>
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setShowAddSpareModal(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleAddSpare}
                style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Save Spare Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Flag Required Spare / Instrument (For Engineers on Site) */}
      {showAddReqModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: 480, maxWidth: '94%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>Flag On-Site Requirement</h3>
                <span style={{ fontSize: 12, color: '#64748b' }}>Submit parts or equipment needed for manager commercial review</span>
              </div>
              <button
                onClick={() => setShowAddReqModal(false)}
                style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: '#64748b' }}
              >
                &times;
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Type *</label>
                <select
                  value={reqForm.req_type}
                  onChange={e => setReqForm({ ...reqForm, req_type: e.target.value })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                >
                  {Object.entries(REQUIREMENT_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Urgency</label>
                <select
                  value={reqForm.urgency}
                  onChange={e => setReqForm({ ...reqForm, urgency: e.target.value })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                >
                  <option value="NORMAL">Normal Requirement</option>
                  <option value="URGENT">Urgent (Planned Visit Delay)</option>
                  <option value="CRITICAL_STOPPAGE">Critical (Plant/Line Stoppage)</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Part / Item Name *</label>
              <input
                type="text"
                placeholder="e.g. Optical Oxygen Sensor Cap / Flow Transducer"
                value={reqForm.part_or_item_name}
                onChange={e => setReqForm({ ...reqForm, part_or_item_name: e.target.value })}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Part Number / Model</label>
                <input
                  type="text"
                  placeholder="e.g. SE-OPT-CAP-02"
                  value={reqForm.part_number}
                  onChange={e => setReqForm({ ...reqForm, part_number: e.target.value })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={reqForm.quantity}
                  onChange={e => setReqForm({ ...reqForm, quantity: parseFloat(e.target.value) || 1 })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Estimated Unit Cost (₹ - Optional reference)</label>
              <input
                type="number"
                value={reqForm.estimated_unit_cost}
                onChange={e => setReqForm({ ...reqForm, estimated_unit_cost: parseFloat(e.target.value) || 0 })}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Reason Needed / On-Site Findings</label>
              <textarea
                rows={3}
                placeholder="Explain why this spare/instrument is needed on site (e.g. damaged diaphragm found during calibration, life exhausted)..."
                value={reqForm.reason_needed}
                onChange={e => setReqForm({ ...reqForm, reason_needed: e.target.value })}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                disabled={submittingReq}
                onClick={() => setShowAddReqModal(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                disabled={submittingReq}
                onClick={handleAddRequirement}
                style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                {submittingReq ? 'Submitting...' : 'Flag Requirement'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Manager Review & Decide Requirement */}
      {showReviewReqModal && selectedReqForReview && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: 500, maxWidth: '94%' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>Commercial Review & Decision</h3>
                <span style={{ fontSize: 12, color: '#64748b' }}>Requirement: {selectedReqForReview.req_number || selectedReqForReview.requirement_number}</span>
              </div>
              <button
                onClick={() => setShowReviewReqModal(false)}
                style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: '#64748b' }}
              >
                &times;
              </button>
            </div>

            {/* Requirement Summary Box */}
            <div style={{ background: '#f8fafc', border: `1px solid ${BORDER}`, borderRadius: 8, padding: 12, marginBottom: 16, fontSize: 13 }}>
              <div style={{ fontWeight: 700, color: PRIMARY }}>{selectedReqForReview.part_or_item_name || selectedReqForReview.description}</div>
              <div style={{ display: 'flex', gap: 14, color: '#64748b', fontSize: 12, marginTop: 4 }}>
                <span>Part #: <strong>{selectedReqForReview.part_number || selectedReqForReview.part_no || 'N/A'}</strong></span>
                <span>Qty: <strong>{selectedReqForReview.quantity}</strong></span>
                <span>Type: <strong>{selectedReqForReview.req_type_display || selectedReqForReview.requirement_type_display || REQUIREMENT_TYPES[selectedReqForReview.requirement_type || selectedReqForReview.req_type] || selectedReqForReview.req_type}</strong></span>
              </div>
              {(selectedReqForReview.reason_needed || selectedReqForReview.reason) && (
                <div style={{ marginTop: 8, color: '#334155', fontStyle: 'italic', fontSize: 12, background: '#fff', padding: '6px 8px', borderRadius: 4, border: '1px solid #e2e8f0' }}>
                  "{selectedReqForReview.reason_needed || selectedReqForReview.reason}"
                </div>
              )}
            </div>

            {/* Action Radio Options */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, display: 'block', marginBottom: 8 }}>
                Commercial Determination *
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, cursor: 'pointer', padding: 8, borderRadius: 6, border: decideAction === 'APPROVE_BILLABLE' ? '1px solid #a855f7' : `1px solid ${BORDER}`, background: decideAction === 'APPROVE_BILLABLE' ? '#faf5ff' : '#fff' }}>
                  <input
                    type="radio"
                    name="decideAction"
                    value="APPROVE_BILLABLE"
                    checked={decideAction === 'APPROVE_BILLABLE'}
                    onChange={() => setDecideAction('APPROVE_BILLABLE')}
                    style={{ marginTop: 3 }}
                  />
                  <div>
                    <strong style={{ color: '#7e22ce' }}>Approve as Billable Extra (Spawn Service Enquiry)</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Automatically creates a dedicated Service Enquiry linked to this customer and flagged requirement for quotation.
                    </div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, cursor: 'pointer', padding: 8, borderRadius: 6, border: decideAction === 'APPROVE_FREE' ? '1px solid #10b981' : `1px solid ${BORDER}`, background: decideAction === 'APPROVE_FREE' ? '#f0fdf4' : '#fff' }}>
                  <input
                    type="radio"
                    name="decideAction"
                    value="APPROVE_FREE"
                    checked={decideAction === 'APPROVE_FREE'}
                    onChange={() => setDecideAction('APPROVE_FREE')}
                    style={{ marginTop: 3 }}
                  />
                  <div>
                    <strong style={{ color: '#059669' }}>Approve Free of Cost (FOC / Warranty Entitlement)</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Provided to customer under warranty or covered maintenance contract scope without billing.
                    </div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, cursor: 'pointer', padding: 8, borderRadius: 6, border: decideAction === 'INFO_REQUESTED' ? '1px solid #f59e0b' : `1px solid ${BORDER}`, background: decideAction === 'INFO_REQUESTED' ? '#fffbeb' : '#fff' }}>
                  <input
                    type="radio"
                    name="decideAction"
                    value="INFO_REQUESTED"
                    checked={decideAction === 'INFO_REQUESTED'}
                    onChange={() => setDecideAction('INFO_REQUESTED')}
                    style={{ marginTop: 3 }}
                  />
                  <div>
                    <strong style={{ color: '#d97706' }}>Request More Information</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Ask field engineer for additional serial numbers, failure photos, or specifications.
                    </div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, cursor: 'pointer', padding: 8, borderRadius: 6, border: decideAction === 'REJECT' ? '1px solid #ef4444' : `1px solid ${BORDER}`, background: decideAction === 'REJECT' ? '#fef2f2' : '#fff' }}>
                  <input
                    type="radio"
                    name="decideAction"
                    value="REJECT"
                    checked={decideAction === 'REJECT'}
                    onChange={() => setDecideAction('REJECT')}
                    style={{ marginTop: 3 }}
                  />
                  <div>
                    <strong style={{ color: '#dc2626' }}>Reject Requirement</strong>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Mark as not required, out of scope, or declined.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Manager Notes / Instructions</label>
              <textarea
                rows={2}
                placeholder="Optional notes or instructions for sales / engineer..."
                value={managerNotes}
                onChange={e => setManagerNotes(e.target.value)}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                disabled={submittingReq}
                onClick={() => setShowReviewReqModal(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                disabled={submittingReq}
                onClick={handleDecideRequirement}
                style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                {submittingReq ? 'Processing...' : 'Confirm Decision'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: 440, maxWidth: '92%' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 10px', color: '#dc2626' }}>
              Reject Visit Log
            </h3>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              placeholder="State reason for rejection..."
              style={{ width: '100%', padding: 10, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box', marginBottom: 16 }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setShowRejectModal(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </Page>
  )
}
