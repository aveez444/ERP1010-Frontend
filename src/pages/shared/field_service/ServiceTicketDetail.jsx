// src/pages/shared/field_service/ServiceTicketDetail.jsx
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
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

  const handleAssignEngineer = async (e) => {
    e.preventDefault()
    if (!selectedEngId) return alert('Please select an engineer')
    try {
      await api.post(`/field-service/tickets/${id}/assign/`, {
        assigned_engineer: selectedEngId,
      })
      setShowAssignModal(false)
      fetchTicketDetail()
      alert('Engineer assigned successfully!')
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to assign engineer')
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
      alert('Failed to update ticket status')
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
    <div style={{ fontFamily: FONT, color: '#1e293b' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <button
          onClick={() => navigate(`${basePath}/tickets`)}
          style={{
            background: 'none',
            border: 'none',
            color: '#1a7fd4',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          ← Back to Ticket Queue
        </button>

        <div style={{ display: 'flex', gap: 10 }}>
          {ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' && (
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
              }}
            >
              ✓ Mark Resolved
            </button>
          )}
          {ticket.status === 'RESOLVED' && (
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
              }}
            >
              Close Ticket
            </button>
          )}
          <button
            onClick={() => navigate(`${basePath}/visits/new?createForTicket=${ticket.id}`)}
            style={{
              background: '#0284c7',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '8px 16px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            + Log On-Site Visit
          </button>
        </div>
      </div>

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
                ⚠️ TARGET BREACHED
              </div>
            )}
          </div>
        </div>

        {/* Assigned Engineer Banner */}
        <div style={{ background: '#f8fafc', borderRadius: 10, padding: '14px 18px', marginTop: 20, border: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' }}>
              PRIMARY ASSIGNED ENGINEER
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: PRIMARY }}>
                {ticket.assigned_engineer_name ? `👷 ${ticket.assigned_engineer_name}` : '⚠️ No engineer assigned yet'}
              </span>
              {role === 'manager' && (
                <button
                  onClick={() => setShowAssignModal(true)}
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
                  {ticket.assigned_engineer ? 'Change Engineer' : '+ Assign Engineer'}
                </button>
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
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}`, textAlign: 'left', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Visit #</th>
                  <th style={{ padding: '10px 14px' }}>Engineer</th>
                  <th style={{ padding: '10px 14px' }}>Check In / Out</th>
                  <th style={{ padding: '10px 14px' }}>Effort</th>
                  <th style={{ padding: '10px 14px' }}>Status</th>
                  <th style={{ padding: '10px 14px' }}>Customer Rating</th>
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
                    <td style={{ padding: '10px 14px' }}>{v.customer_rating ? `${v.customer_rating}★` : '—'}</td>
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
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, width: 480, maxWidth: '92%' }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 8px', color: PRIMARY }}>
              Assign Engineer to {ticket.ticket_number}
            </h3>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 16 }}>
              Client: <strong>{ticket.customer_name}</strong> | Region: <strong>{ticket.region}</strong>
            </div>

            <form onSubmit={handleAssignEngineer}>
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                  Select Field Engineer
                </label>
                <select
                  value={selectedEngId}
                  onChange={e => setSelectedEngId(e.target.value)}
                  required
                  style={{ width: '100%', padding: '10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                >
                  <option value="">Select engineer...</option>
                  {engineers.map(eng => {
                    const userId = eng.user || eng.id
                    const displayName = eng.user_detail?.full_name || eng.user_detail?.username || eng.username || `Employee #${userId}`
                    const region = eng.primary_region || 'WEST'
                    const isSameRegion = region.toUpperCase() === (ticket.region || '').toUpperCase()
                    return (
                      <option key={userId} value={userId}>
                        {isSameRegion ? '⭐ ' : ''}{displayName} — {region} ({eng.active_ticket_count || 0} active tickets, Tier: {eng.skill_level || 'MID'})
                      </option>
                    )
                  })}
                </select>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  ⭐ Indicates engineer assigned to primary region of this ticket ({ticket.region}).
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
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
