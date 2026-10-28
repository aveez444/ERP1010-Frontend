// src/pages/shared/field_service/ServiceTicketDetail.jsx
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtDate,
  fmtDateTime,
  TICKET_STATUS,
  PRIORITY_CONFIG,
  REGION_COLORS,
} from './fieldServiceConstants'

export default function ServiceTicketDetail({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [visits, setVisits] = useState([])
  const [engineers, setEngineers] = useState([])

  // Remote support triage editing
  const [editingNotes, setEditingNotes] = useState(false)
  const [notesForm, setNotesForm] = useState({
    remote_support_notes: '',
    resolution_summary: '',
    status: '',
  })

  // Assign modal state
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [selectedEngId, setSelectedEngId] = useState('')
  const [selectedSecondaryEngIds, setSelectedSecondaryEngIds] = useState([])

  // Resolution & Manager Approval modals state
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [submitSummary, setSubmitSummary] = useState('')
  const [submittingResolution, setSubmittingResolution] = useState(false)

  const [showApproveModal, setShowApproveModal] = useState(false)
  const [approvingClosure, setApprovingClosure] = useState(false)

  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectingResolution, setRejectingResolution] = useState(false)

  useEffect(() => {
    fetchTicketDetail()
  }, [id])

  const fetchTicketDetail = async () => {
    setLoading(true)
    try {
      const [res, vRes, eRes] = await Promise.all([
        api.get(`/field-service/tickets/${id}/`),
        api.get(`/field-service/visits/?ticket=${id}`).catch(() => ({ data: [] })),
        api.get('/field-service/engineers/').catch(() => ({ data: [] })),
      ])
      setTicket(res.data)
      setVisits(vRes.data?.results || vRes.data || [])

      let engList = eRes.data?.results || eRes.data || []
      if (!engList || engList.length === 0) {
        const uRes = await api.get('/accounts/users/?role=all').catch(() => ({ data: [] }))
        const users = uRes.data?.results || uRes.data || []
        engList = users.map(u => ({
          id: u.id,
          user: u.id,
          username: u.username,
          user_detail: {
            id: u.id,
            username: u.username,
            full_name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username,
          },
          primary_region: 'WEST',
          skill_level: 'MID',
          active_ticket_count: 0,
        }))
      }
      setEngineers(engList)
      setSelectedEngId(res.data.assigned_engineer || '')
      setSelectedSecondaryEngIds(
        (res.data.secondary_engineers || []).map(x => (typeof x === 'object' ? x.id : x))
      )
      setNotesForm({
        remote_support_notes: res.data.remote_support_notes || '',
        resolution_summary: res.data.resolution_summary || '',
        status: res.data.status,
      })
    } catch (err) {
      console.error('Error fetching ticket detail:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenAssignModal = () => {
    if (ticket) {
      setSelectedEngId(ticket.assigned_engineer || '')
      setSelectedSecondaryEngIds(
        (ticket.secondary_engineers || []).map(x => (typeof x === 'object' ? x.id : x))
      )
    }
    setShowAssignModal(true)
  }

  const handleAssignEngineer = async (e) => {
    e.preventDefault()
    if (!selectedEngId) return alert('Please select a primary engineer')
    try {
      await api.post(`/field-service/tickets/${id}/assign/`, {
        assigned_engineer: selectedEngId,
        secondary_engineers: selectedSecondaryEngIds,
      })
      setShowAssignModal(false)
      fetchTicketDetail()
      alert('Field engineers assigned successfully!')
    } catch (err) {
      const msg =
        err.response?.data?.assigned_engineer?.[0] ||
        err.response?.data?.assigned_engineer ||
        err.response?.data?.detail ||
        err.response?.data?.error ||
        'Failed to assign engineers'
      alert(typeof msg === 'string' ? msg : JSON.stringify(msg))
    }
  }

  const handleSaveNotes = async () => {
    try {
      const res = await api.patch(`/field-service/tickets/${id}/`, notesForm)
      setTicket(res.data)
      setEditingNotes(false)
      alert('Support notes updated successfully!')
    } catch (err) {
      alert('Failed to update notes')
    }
  }

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await api.patch(`/field-service/tickets/${id}/`, { status: newStatus })
      setTicket(res.data)
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update ticket status')
    }
  }

  const handleOpenSubmitModal = () => {
    setSubmitSummary(ticket?.resolution_summary || '')
    setShowSubmitModal(true)
  }

  const handleSubmitResolution = async (e) => {
    if (e) e.preventDefault()
    setSubmittingResolution(true)
    try {
      const res = await api.post(`/field-service/tickets/${id}/submit_resolution/`, {
        resolution_summary: submitSummary.trim(),
      })
      const updatedTicket = res.data?.ticket || res.data
      setTicket(updatedTicket)
      setShowSubmitModal(false)
      fetchTicketDetail()
      alert(`Ticket ${updatedTicket.ticket_number || ticket?.ticket_number || ''} successfully submitted for manager approval!`)
    } catch (err) {
      alert(err.response?.data?.detail || err.response?.data?.message || 'Failed to submit ticket for approval')
    } finally {
      setSubmittingResolution(false)
    }
  }

  const handleApproveClosure = async () => {
    setApprovingClosure(true)
    try {
      const res = await api.post(`/field-service/tickets/${id}/approve_closure/`)
      const updatedTicket = res.data?.ticket || res.data
      setTicket(updatedTicket)
      setShowApproveModal(false)
      fetchTicketDetail()
      alert(`Ticket ${updatedTicket.ticket_number || ticket?.ticket_number || ''} approved and marked CLOSED!`)
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to approve ticket closure')
    } finally {
      setApprovingClosure(false)
    }
  }

  const handleRejectResolution = async (e) => {
    if (e) e.preventDefault()
    if (!rejectionReason.trim()) {
      return alert('Please enter a reason for rejecting the ticket resolution.')
    }
    setRejectingResolution(true)
    try {
      const res = await api.post(`/field-service/tickets/${id}/reject_resolution/`, {
        rejection_reason: rejectionReason.trim(),
      })
      const updatedTicket = res.data?.ticket || res.data
      setTicket(updatedTicket)
      setShowRejectModal(false)
      setRejectionReason('')
      fetchTicketDetail()
      alert(`Ticket ${updatedTicket.ticket_number || ticket?.ticket_number || ''} resolution rejected. Reverted back to In Progress.`)
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to reject resolution')
    } finally {
      setRejectingResolution(false)
    }
  }

  if (loading) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#64748b' }}>Loading ticket...</div>
  }

  if (!ticket) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#dc2626' }}>Ticket not found.</div>
  }

  const st = TICKET_STATUS[ticket.status] || TICKET_STATUS.UNASSIGNED
  const prio = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.MEDIUM
  const rc = REGION_COLORS[ticket.region] || { bg: '#f1f5f9', color: '#475569' }

  return (
    <Page>
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={() => navigate(`${basePath}/tickets`)}
            title="Back to Ticket Queue"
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
            <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>{ticket.ticket_number}</h1></div>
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
            <span
              style={{
                background: prio.bg,
                color: prio.color,
                padding: '4px 10px',
                borderRadius: 20,
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {prio.label}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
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
            Print Ticket
          </button>

          {/* Status lifecycle actions */}
          {ticket.status === 'UNASSIGNED' && (
            <button
              onClick={handleOpenAssignModal}
              style={{
                background: '#fffbe6',
                color: '#c8860a',
                border: '1px solid #f0a500',
                borderRadius: 8,
                padding: '8px 14px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Assign Engineer
            </button>
          )}

          {ticket.status === 'ASSIGNED' && (
            <button
              onClick={() => handleStatusChange('IN_PROGRESS')}
              style={{
                background: '#e6f0ff',
                color: '#1a7fd4',
                border: '1px solid #bfdbfe',
                borderRadius: 8,
                padding: '8px 14px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
              title="Advance status to In Progress (also happens automatically upon logging a visit)"
            >
              ▶ Start Work (In Progress)
            </button>
          )}

          {ticket.status === 'IN_PROGRESS' && (
            <>
              {role === 'employee' ? (
                <button
                  onClick={handleOpenSubmitModal}
                  style={{
                    background: '#e6fff5',
                    color: '#0a9e6e',
                    border: '1px solid #bbf7d0',
                    borderRadius: 8,
                    padding: '8px 14px',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                  title="Mark ticket as resolved and submit for manager approval"
                >
                  ✔ Mark as Resolved
                </button>
              ) : (
                <>
                  <button
                    onClick={() => handleStatusChange('RESOLVED')}
                    style={{
                      background: '#e6fff5',
                      color: '#0a9e6e',
                      border: '1px solid #bbf7d0',
                      borderRadius: 8,
                      padding: '8px 14px',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                    title="Mark ticket as resolved (sets status to Resolved for review)"
                  >
                    ✔ Mark as Resolved
                  </button>
                  <button
                    onClick={() => handleStatusChange('CLOSED')}
                    style={{
                      background: PRIMARY,
                      color: '#fff',
                      border: 'none',
                      borderRadius: 8,
                      padding: '8px 14px',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                    title="Directly close ticket"
                  >
                    🔒 Close Ticket
                  </button>
                </>
              )}
            </>
          )}

          {ticket.status === 'RESOLVED' && (
            <>
              {role === 'manager' ? (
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
                    title="Reject resolution and revert ticket back to In Progress for additional work"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    Reject & Revert
                  </button>
                  <button
                    onClick={() => setShowApproveModal(true)}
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
                    title="Review logs, approve resolution, and mark ticket as CLOSED"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Approve & Close Ticket
                  </button>
                </>
              ) : (
                <div
                  style={{
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    border: '1px solid #bfdbfe',
                    borderRadius: 8,
                    padding: '8px 14px',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span>⏳ Awaiting Manager Approval</span>
                </div>
              )}
            </>
          )}

          {ticket.status === 'CLOSED' && role === 'manager' && (
            <>
              <button
                onClick={() => handleStatusChange('RESOLVED')}
                style={{
                  background: '#f8fafc',
                  color: '#475569',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  padding: '8px 14px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
                title="Manager override: Reopen closed ticket back to Resolved"
              >
                ↺ Reopen to Resolved
              </button>
              <button
                onClick={() => handleStatusChange('IN_PROGRESS')}
                style={{
                  background: '#f8fafc',
                  color: '#475569',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  padding: '8px 14px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
                title="Manager override: Reopen closed ticket back to In Progress"
              >
                ↺ Reopen to In Progress
              </button>
            </>
          )}

          {role === 'manager' && ticket.status !== 'CLOSED' && ticket.status !== 'CANCELLED' && (
            <button
              onClick={() => {
                if (window.confirm(`Are you sure you want to cancel ticket ${ticket.ticket_number}?`)) {
                  handleStatusChange('CANCELLED')
                }
              }}
              style={{
                background: '#fef2f2',
                color: '#dc2626',
                border: '1px solid #fecaca',
                borderRadius: 8,
                padding: '8px 12px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel Ticket
            </button>
          )}

          {role === 'manager' && ticket.status === 'CANCELLED' && (
            <button
              onClick={() => handleStatusChange(ticket.assigned_engineer ? 'ASSIGNED' : 'UNASSIGNED')}
              style={{
                background: '#f8fafc',
                color: '#475569',
                border: `1px solid ${BORDER}`,
                borderRadius: 8,
                padding: '8px 12px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ↺ Restore Ticket
            </button>
          )}
          <button
            onClick={() => navigate(`${basePath}/visits/new?createForTicket=${ticket.id}`)}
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
            Log On-Site Visit
          </button>
        </div>
      </div>

      {/* Rejection Alert Banner if manager previously rejected resolution */}
      {ticket.status === 'IN_PROGRESS' && ticket.rejection_reason && (
        <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 12, padding: '16px 20px', marginBottom: 20, boxShadow: '0 1px 3px rgba(220,38,38,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#dc2626', fontSize: 13 }}>
            <span style={{ fontSize: 16 }}>⚠️</span> RESOLUTION REJECTED BY MANAGER — REVERTED TO IN PROGRESS
          </div>
          <div style={{ fontSize: 13, color: '#991b1b', marginTop: 6 }}>
            <strong>Manager Feedback / Reason:</strong> {ticket.rejection_reason}
          </div>
          <div style={{ fontSize: 12, color: '#b91c1c', marginTop: 4 }}>
            Please address the manager's remarks, verify or add necessary visit logs, and click <strong>Submit Ticket for Approval</strong> once the issue is ready for re-review.
          </div>
        </div>
      )}

      {/* Review Required Banner when ticket is in RESOLVED status */}
      {ticket.status === 'RESOLVED' && (
        <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderLeft: '4px solid #f59e0b', borderRadius: 12, padding: '16px 22px', marginBottom: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.03)', display: 'flex', alignItems: 'center', gap: 14 }}>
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
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: PRIMARY }}>
              {role === 'manager' ? 'MANAGER REVIEW & SIGN-OFF REQUIRED' : 'TICKET SUBMITTED FOR MANAGER APPROVAL'}
            </div>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 3 }}>
              {role === 'manager'
                ? 'The field engineer has submitted this ticket for resolution sign-off. Please review all daily visit logs, calibration reports, and deliverables below before approving closure or rejecting back to In Progress.'
                : 'This ticket has been submitted for manager approval. Your manager will review all daily visit logs and deliverables before formally approving and closing the ticket.'}
            </div>
          </div>
        </div>
      )}

      {/* Ticket Details Card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '24px 28px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: PRIMARY }}>
                {ticket.ticket_number}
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
              <span
                style={{
                  background: prio.bg,
                  color: prio.color,
                  padding: '4px 10px',
                  borderRadius: 20,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {prio.label}
              </span>
              <span
                style={{
                  background: rc.bg,
                  color: rc.color,
                  padding: '4px 10px',
                  borderRadius: 20,
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                {ticket.region || '—'}
              </span>
            </div>

            <div style={{ fontSize: 16, fontWeight: 600, color: '#334155', marginTop: 8 }}>
              {ticket.customer_name} ({ticket.customer_code})
            </div>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
              Site: <strong>{ticket.site_location || 'Not specified'}</strong> | Channel: {ticket.intake_channel}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>SLA Resolution Target</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: ticket.is_sla_breached ? '#dc2626' : PRIMARY, marginTop: 2 }}>
              {fmtDateTime(ticket.sla_deadline)}
            </div>
            {ticket.is_sla_breached && (
              <div style={{ color: '#dc2626', fontSize: 11, fontWeight: 700, marginTop: 2 }}>
                TARGET BREACHED
              </div>
            )}
          </div>
        </div>

        {/* Assigned Engineers Banner */}
        <div style={{ background: '#f8fafc', borderRadius: 10, padding: '16px 20px', marginTop: 20, border: `1px solid ${BORDER}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  FIELD SERVICE TEAM
                </span>
                {role === 'manager' && (
                  <button
                    onClick={handleOpenAssignModal}
                    style={{
                      background: '#e0f2fe',
                      color: '#0369a1',
                      border: 'none',
                      borderRadius: 4,
                      padding: '3px 8px',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {ticket.assigned_engineer ? 'Change / Manage Team' : '+ Assign Engineers'}
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
                <span style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>Lead:</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: PRIMARY, background: '#fff', padding: '3px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}>
                  {ticket.assigned_engineer_name || 'No lead engineer assigned'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                <span style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>Supporting:</span>
                {ticket.secondary_engineers_detail && ticket.secondary_engineers_detail.length > 0 ? (
                  ticket.secondary_engineers_detail.map(sec => (
                    <span
                      key={sec.id}
                      style={{
                        background: '#f1f5f9',
                        color: '#334155',
                        border: '1px solid #e2e8f0',
                        padding: '2px 8px',
                        borderRadius: 12,
                        fontSize: 12,
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <span style={{ color: '#0284c7', fontSize: 11 }}>●</span>
                      {sec.full_name || sec.username}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>
                    None assigned
                  </span>
                )}
              </div>
            </div>

            {ticket.contract_number && (
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>
                  LINKED SERVICE CONTRACT
                </div>
                <div
                  onClick={() => navigate(`${basePath}/contracts/${ticket.service_contract}`)}
                  style={{ fontSize: 13, fontWeight: 700, color: '#1a7fd4', cursor: 'pointer', marginTop: 2 }}
                >
                  {ticket.contract_number} →
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Problem Description */}
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: 6 }}>
            Problem Description / Scope
          </div>
          <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, fontSize: 13, color: '#334155', lineHeight: 1.5, border: `1px solid ${BORDER}` }}>
            {ticket.problem_description || 'No description entered.'}
          </div>
        </div>
      </div>

      {/* Technical Support & Remote Resolution Triage (from Colleague Flow) */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
              Technical Support & Triage Log
            </h2>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Remote support attempts, technical clarification notes, and final resolution summary
            </span>
          </div>
          {!editingNotes ? (
            <button
              onClick={() => setEditingNotes(true)}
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
              Edit Triage Notes
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => setEditingNotes(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNotes}
                style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Save
              </button>
            </div>
          )}
        </div>

        {editingNotes ? (
          <div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Remote Support / Telephonic Clarifications
              </label>
              <textarea
                rows={3}
                value={notesForm.remote_support_notes}
                onChange={e => setNotesForm({ ...notesForm, remote_support_notes: e.target.value })}
                style={{ width: '100%', padding: 10, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Resolution Summary (Updated for Knowledge Base on closure)
              </label>
              <textarea
                rows={3}
                value={notesForm.resolution_summary}
                onChange={e => setNotesForm({ ...notesForm, resolution_summary: e.target.value })}
                style={{ width: '100%', padding: 10, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: `1px solid ${BORDER}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>REMOTE SUPPORT LOG</div>
              <div style={{ fontSize: 13, color: '#334155' }}>
                {ticket.remote_support_notes || 'No remote troubleshooting logged yet.'}
              </div>
            </div>
            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: `1px solid ${BORDER}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>RESOLUTION SUMMARY</div>
              <div style={{ fontSize: 13, color: '#334155' }}>
                {ticket.resolution_summary || 'Pending completion.'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Field Visits Logged for this Ticket */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
              On-Site Visits History ({visits.length})
            </h2>
            <span style={{ fontSize: 12, color: '#64748b' }}>Field visits executed against this ticket</span>
          </div>
          <button
            onClick={() => navigate(`${basePath}/visits/new?createForTicket=${ticket.id}`)}
            style={{
              background: PRIMARY,
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            + Log New Visit
          </button>
        </div>

        {visits.length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            No on-site visits logged yet for this ticket.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 0', fontWeight: 600 }}>Visit #</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Engineer</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Check In / Out</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Effort</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right', borderRadius: '0 8px 0 0', fontWeight: 600 }}>Customer Rating</th>
                </tr>
              </thead>
              <tbody>
                {visits.map(v => (
                  <tr
                    key={v.id}
                    onClick={() => navigate(`${basePath}/visits/${v.id}`)}
                    style={{ borderBottom: `1px solid ${BORDER}`, cursor: 'pointer' }}
                  >
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: PRIMARY }}>{v.visit_number}</td>
                    <td style={{ padding: '10px 14px' }}>{v.engineer_name || 'Engineer'}</td>
                    <td style={{ padding: '10px 14px', fontSize: 12 }}>
                      {fmtDateTime(v.check_in_time)} → {fmtDateTime(v.check_out_time)}
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 600 }}>{v.man_days_consumed} man-days</td>
                    <td style={{ padding: '10px 14px' }}>{v.status}</td>
                    <td style={{ padding: '10px 14px' }}>{v.customer_rating ? `${v.customer_rating} / 5` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: ASSIGN ENGINEER */}
      {role === 'manager' && showAssignModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, width: 500, maxWidth: '94%' }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 8px', color: PRIMARY }}>
              Assign Field Service Team to {ticket.ticket_number}
            </h3>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 16 }}>
              Client: <strong>{ticket.customer_name}</strong> | Region: <strong>{ticket.region}</strong>
            </div>

            <form onSubmit={handleAssignEngineer}>
              {/* Primary Lead Engineer */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                  Lead Field Engineer *
                </label>
                <select
                  value={selectedEngId}
                  onChange={e => {
                    const newId = e.target.value
                    setSelectedEngId(newId)
                    setSelectedSecondaryEngIds(prev => prev.filter(x => String(x) !== String(newId)))
                  }}
                  required
                  style={{ width: '100%', padding: '10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                >
                  <option value="">Select lead engineer...</option>
                  {engineers.map(eng => {
                    const userId = eng.user || eng.id
                    const displayName = eng.user_detail?.full_name || eng.user_detail?.username || eng.username || `Employee #${userId}`
                    const region = eng.primary_region || 'WEST'
                    const isSameRegion = region.toUpperCase() === (ticket.region || '').toUpperCase()
                    return (
                      <option key={userId} value={userId}>
                        {isSameRegion ? '[Primary Region] ' : ''}{displayName} — {region} ({eng.active_ticket_count || 0} active tickets, Tier: {eng.skill_level || 'MID'})
                      </option>
                    )
                  })}
                </select>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  The lead engineer owns site visits, customer sign-off, and primary reports.
                </div>
              </div>

              {/* Supporting Engineers (Secondary) */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                    Supporting Team Members (Secondary)
                  </label>
                  <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                    {selectedSecondaryEngIds.length} selected
                  </span>
                </div>
                <div style={{ maxHeight: 150, overflowY: 'auto', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '8px 10px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {engineers
                    .filter(eng => String(eng.user || eng.id) !== String(selectedEngId))
                    .map(eng => {
                      const uid = eng.user || eng.id
                      const isChecked = selectedSecondaryEngIds.some(x => String(x) === String(uid))
                      const displayName = eng.user_detail?.full_name || eng.user_detail?.username || eng.username || `Employee #${uid}`
                      const region = eng.primary_region || 'WEST'
                      return (
                        <label
                          key={uid}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 12.5,
                            cursor: 'pointer',
                            padding: '4px 6px',
                            borderRadius: 6,
                            background: isChecked ? '#eff6ff' : '#fff',
                            border: `1px solid ${isChecked ? '#bfdbfe' : '#e2e8f0'}`,
                            color: isChecked ? '#1d4ed8' : '#334155',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={e => {
                              if (e.target.checked) {
                                setSelectedSecondaryEngIds(prev => [...prev, uid])
                              } else {
                                setSelectedSecondaryEngIds(prev => prev.filter(x => String(x) !== String(uid)))
                              }
                            }}
                          />
                          <span style={{ fontWeight: isChecked ? 600 : 400 }}>{displayName}</span>
                          <span style={{ fontSize: 11, color: '#64748b', marginLeft: 'auto' }}>
                            {region} · Tier {eng.skill_level || 'MID'}
                          </span>
                        </label>
                      )
                    })}
                  {engineers.filter(eng => String(eng.user || eng.id) !== String(selectedEngId)).length === 0 && (
                    <div style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', padding: '12px 0' }}>
                      No additional engineers available to assign.
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  Supporting engineers gain visibility on their mobile/web portal to assist during on-site activities.
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  Confirm Team Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit Resolution Confirmation Modal */}
      {showSubmitModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 520, padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: PRIMARY, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>✔</span> Submit Ticket for Approval?
              </h3>
              <button
                onClick={() => setShowSubmitModal(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#94a3b8' }}
              >
                ×
              </button>
            </div>

            <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.5, margin: '0 0 16px 0' }}>
              Are you sure the issue for ticket <strong>{ticket.ticket_number}</strong> is resolved? Submitting will advance the ticket status to <strong>Resolved (Under Review)</strong> for your manager to review all daily visit logs and formally approve closure.
            </p>

            <form onSubmit={handleSubmitResolution}>
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                  Resolution Summary / Work Completion Notes
                </label>
                <textarea
                  rows={4}
                  value={submitSummary}
                  onChange={e => setSubmitSummary(e.target.value)}
                  placeholder="Summarize root cause identified, actions taken, parts replaced, and site readiness status..."
                  style={{ width: '100%', padding: 10, borderRadius: 8, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  This will be attached to the ticket resolution summary and reviewed by your manager.
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  style={{ background: '#f1f5f9', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingResolution}
                  style={{ background: '#0a9e6e', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  {submittingResolution ? 'Submitting…' : 'Confirm & Submit for Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manager Approve & Close Ticket Modal */}
      {showApproveModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 500, padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: '#0a9e6e', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>🔒</span> Approve Resolution & Close Ticket
              </h3>
              <button
                onClick={() => setShowApproveModal(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#94a3b8' }}
              >
                ×
              </button>
            </div>

            <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.5, margin: '0 0 16px 0' }}>
              Are you satisfied that the issue for <strong>{ticket.ticket_number}</strong> is fully resolved?
              <br /><br />
              All <strong>{visits.length} logged visit(s)</strong> and deliverables will be locked and marked as verified. Approving will transition the ticket status to <strong>CLOSED</strong>.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setShowApproveModal(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApproveClosure}
                disabled={approvingClosure}
                style={{ background: '#0a9e6e', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                {approvingClosure ? 'Closing…' : '✔ Approve & Close Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manager Reject Resolution Modal */}
      {showRejectModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 520, padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>❌</span> Reject Resolution & Revert Ticket
              </h3>
              <button
                onClick={() => setShowRejectModal(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#94a3b8' }}
              >
                ×
              </button>
            </div>

            <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.5, margin: '0 0 16px 0' }}>
              The ticket status will <strong>revert back to In Progress</strong>. The field engineer will see your feedback so they can perform required actions before resubmitting.
            </p>

            <form onSubmit={handleRejectResolution}>
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                  Reason for Rejection / Additional Work Required *
                </label>
                <textarea
                  rows={4}
                  required
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="Specify why resolution was rejected (e.g., calibration certificate missing, tag readings incomplete, client signature pending)..."
                  style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #fca5a5', fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  style={{ background: '#f1f5f9', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rejectingResolution}
                  style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  {rejectingResolution ? 'Reverting…' : '❌ Confirm Rejection & Revert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Page>
  )
}
