import React, { useState, useEffect, useCallback } from 'react'
import api from '../../../api/axios'

const STATUS_CONFIG = {
  OPEN: { label: 'Open', color: '#0284c7', bg: '#e0f2fe', border: '#bae6fd' },
  IN_PROGRESS: { label: 'In Progress', color: '#b45309', bg: '#fef3c7', border: '#fde68a' },
  RESOLVED: { label: 'Resolved', color: '#15803d', bg: '#dcfce7', border: '#bbf7d0' },
  CLOSED: { label: 'Closed', color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' },
}

const SEVERITY_CONFIG = {
  LOW: { label: 'Low', color: '#64748b', bg: '#f1f5f9' },
  MEDIUM: { label: 'Medium', color: '#0369a1', bg: '#e0f2fe' },
  HIGH: { label: 'High', color: '#c2410c', bg: '#ffedd5' },
  CRITICAL: { label: 'Critical', color: '#b91c1c', bg: '#fee2e2' },
}

const CATEGORY_LABELS = {
  BUG: 'Bug / Malfunction',
  UI_UX: 'Display / Layout Glitch',
  CALCULATION: 'GST / Pricing Calculation',
  PERFORMANCE: 'Slow Loading / Freeze',
  FEATURE: 'Feature Suggestion',
  OTHER: 'General Support',
}

export default function SupportOpsHub() {
  const [tickets, setTickets] = useState([])
  const [tenants, setTenants] = useState([])
  const [assignees, setAssignees] = useState([])
  const [stats, setStats] = useState({ total: 0, open: 0, in_progress: 0, resolved: 0, closed: 0, critical: 0 })
  const [loading, setLoading] = useState(true)

  // Filters
  const [tenantFilter, setTenantFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [severityFilter, setSeverityFilter] = useState('all')
  const [search, setSearch] = useState('')

  // Detail / Resolution Drawer
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [savingResolution, setSavingResolution] = useState(false)
  const [editStatus, setEditStatus] = useState('OPEN')
  const [editAssignee, setEditAssignee] = useState('')
  const [editSeverity, setEditSeverity] = useState('MEDIUM')
  const [resolutionNote, setResolutionNote] = useState('')
  const [msgText, setMsgText] = useState('')
  const [isInternalMsg, setIsInternalMsg] = useState(false)
  const [sendingMsg, setSendingMsg] = useState(false)

  // Load tenant list and potential assignees
  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const [tenantsRes, assigneesRes] = await Promise.all([
          api.get('/support/admin/tickets/tenants/'),
          api.get('/support/admin/tickets/assignees/'),
        ])
        setTenants(tenantsRes.data || [])
        setAssignees(assigneesRes.data || [])
      } catch (err) {
        console.error('Failed to load tenants or assignees:', err)
      }
    }
    fetchMeta()
  }, [])

  // Load stats and tickets
  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true)
      const params = {}
      if (tenantFilter !== 'all') params.tenant = tenantFilter
      if (statusFilter !== 'all') params.status = statusFilter
      if (severityFilter !== 'all') params.severity = severityFilter
      if (search.trim()) params.search = search.trim()

      const [ticketsRes, statsRes] = await Promise.all([
        api.get('/support/admin/tickets/', { params }),
        api.get('/support/admin/tickets/stats/', { params: tenantFilter !== 'all' ? { tenant: tenantFilter } : {} }),
      ])

      const data = ticketsRes.data?.results ? ticketsRes.data.results : ticketsRes.data
      setTickets(Array.isArray(data) ? data : [])
      setStats(statsRes.data || {})
    } catch (err) {
      console.error('Failed to load tickets in Ops Hub:', err)
    } finally {
      setLoading(false)
    }
  }, [tenantFilter, statusFilter, severityFilter, search])

  useEffect(() => {
    fetchTickets()
  }, [fetchTickets])

  const openTicketDrawer = (t) => {
    setSelectedTicket(t)
    setEditStatus(t.status)
    setEditAssignee(t.assigned_to ? String(t.assigned_to) : '')
    setEditSeverity(t.severity)
    setResolutionNote(t.resolution_note || '')
    setMsgText('')
    setIsInternalMsg(false)
  }

  const refreshDrawerTicket = async (ticketId) => {
    try {
      const res = await api.get(`/support/admin/tickets/${ticketId}/`)
      setSelectedTicket(res.data)
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.data : t)))
      // refresh stats in background
      api.get('/support/admin/tickets/stats/').then((s) => setStats(s.data))
    } catch (err) {
      console.error('Failed to refresh ticket drawer:', err)
    }
  }

  const handleSaveResolution = async (e) => {
    e.preventDefault()
    if (!selectedTicket) return

    setSavingResolution(true)
    try {
      const payload = {
        status: editStatus,
        severity: editSeverity,
        resolution_note: resolutionNote.trim(),
      }
      if (editAssignee) {
        payload.assigned_to = Number(editAssignee)
        const assigneeObj = assignees.find((a) => String(a.id) === String(editAssignee))
        if (assigneeObj) payload.assigned_to_name = assigneeObj.name
      } else {
        payload.assigned_to = null
        payload.assigned_to_name = ''
      }

      await api.patch(`/support/admin/tickets/${selectedTicket.id}/`, payload)
      await refreshDrawerTicket(selectedTicket.id)
      alert('Ticket updated successfully!')
    } catch (err) {
      console.error('Failed to update ticket:', err)
      alert('Failed to update ticket.')
    } finally {
      setSavingResolution(false)
    }
  }

  const handleSendDrawerMessage = async (e) => {
    e.preventDefault()
    if (!msgText.trim() || !selectedTicket) return

    setSendingMsg(true)
    try {
      await api.post(`/support/admin/tickets/${selectedTicket.id}/add-message/`, {
        message: msgText.trim(),
        is_internal: isInternalMsg,
      })
      setMsgText('')
      await refreshDrawerTicket(selectedTicket.id)
    } catch (err) {
      console.error('Failed to post message:', err)
      alert('Failed to send message.')
    } finally {
      setSendingMsg(false)
    }
  }

  return (
    <div style={{ padding: '4px 0 40px', maxWidth: 1350, margin: '0 auto', fontFamily: "'Inter', sans-serif" }}>
      {/* ── Top Header Bar ── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          borderRadius: 14,
          padding: '24px 28px',
          color: '#ffffff',
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.1)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <span
              style={{
                background: 'rgba(56, 189, 248, 0.2)',
                color: '#38bdf8',
                padding: '3px 10px',
                borderRadius: 20,
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
              }}
            >
              Developer & Ops Console
            </span>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              • Multi-Tenant Central Hub
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Support & Issue Ops Hub
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
            Triage reported client issues, assign engineers, debug routes, and push resolutions across all tenants.
          </p>
        </div>

        <button
          onClick={fetchTickets}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 16px',
            borderRadius: 8,
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#ffffff',
            fontSize: '0.82rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>Refresh</span>
        </button>
      </div>

      {/* ── KPI Stat Cards ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 14,
          marginBottom: 20,
        }}
      >
        {[
          { label: 'Total Tickets', val: stats.total || 0, color: '#334155', bg: '#f8fafc', border: '#e2e8f0' },
          { label: 'Open / Triage', val: stats.open || 0, color: '#0369a1', bg: '#e0f2fe', border: '#bae6fd' },
          { label: 'In Progress', val: stats.in_progress || 0, color: '#b45309', bg: '#fef3c7', border: '#fde68a' },
          { label: 'Critical Blockers', val: stats.critical || 0, color: '#b91c1c', bg: '#fee2e2', border: '#fca5a5' },
          { label: 'Resolved', val: stats.resolved || 0, color: '#15803d', bg: '#dcfce7', border: '#bbf7d0' },
        ].map((card, idx) => (
          <div
            key={idx}
            style={{
              background: card.bg,
              border: `1px solid ${card.border}`,
              borderRadius: 10,
              padding: '14px 18px',
            }}
          >
            <div style={{ fontSize: '0.74rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
              {card.label}
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: card.color, marginTop: 4 }}>
              {card.val}
            </div>
          </div>
        ))}
      </div>

      {/* ── Multi-Tenant Filter Row ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 12,
          padding: '14px 18px',
          border: '1px solid #e2e8f0',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        {/* Tenant Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>Tenant:</span>
          <select
            value={tenantFilter}
            onChange={(e) => setTenantFilter(e.target.value)}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              background: '#ffffff',
              outline: 'none',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            <option value="all">🏢 All Tenants ({tenants.length})</option>
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.subdomain})
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              background: '#ffffff',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="all">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        {/* Severity Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>Severity:</span>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              background: '#ffffff',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="all">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        {/* Search Input */}
        <div style={{ flex: 1, minWidth: 220, position: 'relative' }}>
          <input
            type="text"
            placeholder="Search ticket #, title, tenant, submitter..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 12px 6px 30px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: '0.82rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          <svg
            width="14"
            height="14"
            fill="none"
            viewBox="0 0 24 24"
            stroke="#94a3b8"
            strokeWidth={2}
            style={{ position: 'absolute', left: 9, top: 8 }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* ── Tickets Table ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
        }}
      >
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
            Loading tickets across tenants...
          </div>
        ) : tickets.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748b' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 600, color: '#1e293b' }}>
              No tickets found
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem' }}>
              No support tickets match the selected filters.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Ticket #</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Tenant</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Submitter</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Issue Title & Category</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Severity</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Assigned To</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Created</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => {
                  const st = STATUS_CONFIG[t.status] || STATUS_CONFIG.OPEN
                  const sev = SEVERITY_CONFIG[t.severity] || SEVERITY_CONFIG.MEDIUM

                  return (
                    <tr
                      key={t.id}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background 0.15s',
                        cursor: 'pointer',
                      }}
                      onClick={() => openTicketDrawer(t)}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc' }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                    >
                      <td style={{ padding: '12px 16px', fontWeight: 700 }}>
                        <span style={{ color: '#0284c7', background: '#e0f2fe', padding: '2px 8px', borderRadius: 4, fontSize: '0.78rem' }}>
                          {t.ticket_number}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            background: '#f1f5f9',
                            color: '#334155',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontWeight: 600,
                            fontSize: '0.76rem',
                            border: '1px solid #e2e8f0',
                            display: 'inline-block',
                          }}
                        >
                          🏢 {t.tenant_name || 'Tenant'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{t.created_by_name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          {t.created_by_email || t.created_by_role}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', maxWidth: 260 }}>
                        <div style={{ fontWeight: 600, color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {t.title}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          {CATEGORY_LABELS[t.category] || t.category}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: 12,
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            background: sev.bg,
                            color: sev.color,
                          }}
                        >
                          {sev.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '2px 8px',
                            borderRadius: 12,
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            background: st.bg,
                            color: st.color,
                            border: `1px solid ${st.border}`,
                          }}
                        >
                          <span style={{ width: 5, height: 5, borderRadius: '50%', background: st.color }} />
                          {st.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', color: t.assigned_to_name ? '#1e293b' : '#94a3b8', fontSize: '0.78rem' }}>
                        {t.assigned_to_name || 'Unassigned'}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.76rem', whiteSpace: 'nowrap' }}>
                        {new Date(t.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            openTicketDrawer(t)
                          }}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 6,
                            background: '#0284c7',
                            border: 'none',
                            color: '#ffffff',
                            fontWeight: 600,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                          }}
                        >
                          Triage & Resolve →
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── TRIAGE & RESOLUTION DRAWER / MODAL ── */}
      {selectedTicket && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9998,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTicket(null)
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              width: '100%',
              maxWidth: 820,
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                padding: '16px 24px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#f8fafc',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ background: '#0284c7', color: '#ffffff', padding: '3px 8px', borderRadius: 4, fontWeight: 700, fontSize: '0.82rem' }}>
                  {selectedTicket.ticket_number}
                </span>
                <span style={{ background: '#e2e8f0', color: '#1e293b', padding: '3px 8px', borderRadius: 4, fontWeight: 600, fontSize: '0.78rem' }}>
                  🏢 {selectedTicket.tenant_name}
                </span>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Submitted by <strong>{selectedTicket.created_by_name}</strong> ({selectedTicket.created_by_email})
                </span>
              </div>

              <button
                onClick={() => setSelectedTicket(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: 4,
                }}
              >
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Drawer Body (Scrollable) */}
            <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Title & Description */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px' }}>
                <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                  {selectedTicket.title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#334155', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                  {selectedTicket.description}
                </p>

                {/* Auto-detected technical info */}
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.76rem', color: '#64748b' }}>
                  {selectedTicket.page_url && (
                    <div>
                      <strong style={{ color: '#334155' }}>Error Route URL: </strong>
                      <a href={selectedTicket.page_url} target="_blank" rel="noreferrer" style={{ color: '#0284c7', textDecoration: 'none' }}>
                        {selectedTicket.page_url} ↗
                      </a>
                    </div>
                  )}
                  {selectedTicket.browser_info && (
                    <div>
                      <strong style={{ color: '#334155' }}>Client User Agent: </strong>
                      <span style={{ wordBreak: 'break-all' }}>{selectedTicket.browser_info}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Attachment Preview (if any) */}
              {selectedTicket.attachment_url && (
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 16px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>
                    User Attachment / Screenshot
                  </div>
                  <a
                    href={selectedTicket.attachment_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 12px',
                      borderRadius: 6,
                      background: '#f0f9ff',
                      color: '#0284c7',
                      textDecoration: 'none',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                    }}
                  >
                    🔍 View / Download Attachment ↗
                  </a>
                </div>
              )}

              {/* Status & Assignment & Resolution Controls */}
              <form onSubmit={handleSaveResolution} style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: 10, padding: '16px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>⚙️ Triage, Assignment & Resolution</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      Ticket Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      Assign Engineer / Tech
                    </label>
                    <select
                      value={editAssignee}
                      onChange={(e) => setEditAssignee(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                    >
                      <option value="">-- Unassigned --</option>
                      {assignees.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.email || 'user'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                      Severity
                    </label>
                    <select
                      value={editSeverity}
                      onChange={(e) => setEditSeverity(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="CRITICAL">Critical</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                    Resolution Note (Shown to client upon fix)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Describe how the issue was resolved or deployed fix (e.g. Fixed calculation rounding in backend v1.0.4)..."
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: '0.82rem', fontFamily: 'inherit', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                  <button
                    type="submit"
                    disabled={savingResolution}
                    style={{
                      padding: '7px 16px',
                      borderRadius: 6,
                      background: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 600,
                      fontSize: '0.8rem',
                      cursor: savingResolution ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {savingResolution ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>

              {/* Messages & Notes Thread */}
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: 8 }}>
                  Messages & Technician Notes
                </div>

                <div
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    maxHeight: 200,
                    overflowY: 'auto',
                  }}
                >
                  {(!selectedTicket.messages || selectedTicket.messages.length === 0) ? (
                    <div style={{ color: '#94a3b8', fontSize: '0.8rem', textAlign: 'center', padding: '10px 0' }}>
                      No messages or internal notes yet.
                    </div>
                  ) : (
                    selectedTicket.messages.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          background: m.is_internal ? '#fffbeb' : '#ffffff',
                          border: `1px solid ${m.is_internal ? '#fef3c7' : '#e2e8f0'}`,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: m.is_internal ? '#b45309' : '#0f172a' }}>
                            {m.sender_name} {m.is_internal ? '🔒 (Internal Dev Note)' : '💬 (Client Visible)'}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                            {new Date(m.created_at).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.82rem', color: '#334155', whiteSpace: 'pre-wrap' }}>
                          {m.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {/* Add Message / Internal Note */}
                <form onSubmit={handleSendDrawerMessage} style={{ marginTop: 10 }}>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                    <input
                      type="text"
                      placeholder={isInternalMsg ? 'Write private internal note (client will NOT see this)...' : 'Write response to client...'}
                      value={msgText}
                      onChange={(e) => setMsgText(e.target.value)}
                      disabled={sendingMsg}
                      style={{
                        flex: 1,
                        padding: '7px 12px',
                        borderRadius: 6,
                        border: '1px solid #cbd5e1',
                        fontSize: '0.82rem',
                        outline: 'none',
                      }}
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !msgText.trim()}
                      style={{
                        padding: '7px 16px',
                        borderRadius: 6,
                        background: isInternalMsg ? '#d97706' : '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        cursor: sendingMsg || !msgText.trim() ? 'not-allowed' : 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {sendingMsg ? 'Posting...' : isInternalMsg ? 'Add Private Note' : 'Send to Client'}
                    </button>
                  </div>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', color: '#475569', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={isInternalMsg}
                      onChange={(e) => setIsInternalMsg(e.target.checked)}
                    />
                    <span>🔒 Internal Note (Only visible to developers/staff)</span>
                  </label>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
