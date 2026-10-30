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

export default function MySupportTickets() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [sendingReply, setSendingReply] = useState(false)
  const [closingTicket, setClosingTicket] = useState(false)

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true)
      const params = {}
      if (statusFilter !== 'ALL') params.status = statusFilter
      if (search.trim()) params.search = search.trim()

      const res = await api.get('/support/tickets/', { params })
      const data = res.data?.results ? res.data.results : res.data
      setTickets(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Failed to load tickets:', err)
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

  useEffect(() => {
    fetchTickets()
  }, [fetchTickets])

  // Refresh single selected ticket
  const refreshSelectedTicket = async (ticketId) => {
    try {
      const res = await api.get(`/support/tickets/${ticketId}/`)
      setSelectedTicket(res.data)
      // also update in list
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.data : t)))
    } catch (err) {
      console.error('Failed to refresh ticket:', err)
    }
  }

  const handleSendReply = async (e) => {
    e.preventDefault()
    if (!replyText.trim() || !selectedTicket) return

    setSendingReply(true)
    try {
      await api.post(`/support/tickets/${selectedTicket.id}/add-message/`, {
        message: replyText.trim(),
      })
      setReplyText('')
      await refreshSelectedTicket(selectedTicket.id)
    } catch (err) {
      console.error('Failed to send reply:', err)
      alert('Failed to send reply. Please try again.')
    } finally {
      setSendingReply(false)
    }
  }

  const handleCloseTicket = async () => {
    if (!selectedTicket) return
    if (!window.confirm('Are you sure you want to close this ticket? You can reopen anytime by replying.')) return

    setClosingTicket(true)
    try {
      await api.post(`/support/tickets/${selectedTicket.id}/close/`)
      await refreshSelectedTicket(selectedTicket.id)
    } catch (err) {
      console.error('Failed to close ticket:', err)
      alert('Failed to close ticket.')
    } finally {
      setClosingTicket(false)
    }
  }

  const openReportModal = () => {
    window.dispatchEvent(new CustomEvent('open-support-modal'))
  }

  return (
    <div style={{ padding: '4px 0 40px', maxWidth: 1200, margin: '0 auto', fontFamily: "'Inter', sans-serif" }}>
      {/* ── Top Header Bar ── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
          borderRadius: 14,
          padding: '24px 28px',
          color: '#ffffff',
          marginBottom: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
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
              Support & Help Desk
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
            My Reported Issues & Tickets
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: '#94a3b8' }}>
            Track progress, view engineering resolutions, and communicate directly with the development team.
          </p>
        </div>

        <button
          onClick={openReportModal}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 20px',
            borderRadius: 8,
            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
            color: '#ffffff',
            border: 'none',
            fontSize: '0.86rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 10px rgba(2, 132, 199, 0.35)',
            transition: 'transform 0.15s ease',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)' }}
          onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)' }}
        >
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>Report New Issue</span>
        </button>
      </div>

      {/* ── Filter Bar ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 12,
          padding: '14px 20px',
          border: '1px solid #e2e8f0',
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        {/* Status Filter Tabs */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((st) => {
            const active = statusFilter === st
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: '6px 14px',
                  borderRadius: 20,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  border: active ? '1px solid #0284c7' : '1px solid #e2e8f0',
                  background: active ? '#0284c7' : '#f8fafc',
                  color: active ? '#ffffff' : '#64748b',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                {st === 'ALL' ? 'All Tickets' : STATUS_CONFIG[st]?.label || st}
              </button>
            )
          })}
        </div>

        {/* Search Input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 260 }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <input
              type="text"
              placeholder="Search ticket # or summary..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 12px 7px 32px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: '0.82rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            <svg
              width="15"
              height="15"
              fill="none"
              viewBox="0 0 24 24"
              stroke="#94a3b8"
              strokeWidth={2}
              style={{ position: 'absolute', left: 10, top: 9 }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>
      </div>

      {/* ── Tickets List / Table ── */}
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
            Loading your support tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center' }}>
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: '50%',
                background: '#f1f5f9',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 14px',
              }}
            >
              <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', fontWeight: 600, color: '#1e293b' }}>
              No support tickets found
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '0.84rem', color: '#64748b' }}>
              {statusFilter !== 'ALL' ? 'No tickets match the selected status filter.' : 'You have not reported any issues yet.'}
            </p>
            <button
              onClick={openReportModal}
              style={{
                padding: '8px 18px',
                borderRadius: 8,
                background: '#0284c7',
                color: '#ffffff',
                border: 'none',
                fontWeight: 600,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              + Report an Issue
            </button>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '12px 18px', fontWeight: 600 }}>Ticket #</th>
                <th style={{ padding: '12px 18px', fontWeight: 600 }}>Summary & Category</th>
                <th style={{ padding: '12px 18px', fontWeight: 600 }}>Severity</th>
                <th style={{ padding: '12px 18px', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '12px 18px', fontWeight: 600 }}>Reported Date</th>
                <th style={{ padding: '12px 18px', fontWeight: 600, textAlign: 'right' }}>Action</th>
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
                    onClick={() => setSelectedTicket(t)}
                    onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc' }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <td style={{ padding: '14px 18px', fontWeight: 700, color: '#0f172a' }}>
                      <span style={{ color: '#0284c7', background: '#e0f2fe', padding: '3px 8px', borderRadius: 6, fontSize: '0.8rem' }}>
                        {t.ticket_number}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontWeight: 600, color: '#1e293b', marginBottom: 3 }}>
                        {t.title}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                        {CATEGORY_LABELS[t.category] || t.category}
                        {t.page_url && (
                          <span style={{ marginLeft: 8, color: '#94a3b8' }}>
                            • Page: <code style={{ fontSize: '0.72rem' }}>{new URL(t.page_url, window.location.origin).pathname}</code>
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '3px 10px',
                          borderRadius: 14,
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          background: sev.bg,
                          color: sev.color,
                        }}
                      >
                        {sev.label}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '3px 10px',
                          borderRadius: 14,
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          background: st.bg,
                          color: st.color,
                          border: `1px solid ${st.border}`,
                        }}
                      >
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.color }} />
                        {st.label}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px', color: '#64748b', fontSize: '0.8rem' }}>
                      {new Date(t.created_at).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedTicket(t)
                        }}
                        style={{
                          padding: '5px 12px',
                          borderRadius: 6,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          color: '#0284c7',
                          fontWeight: 600,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Details & Chat →
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ── DETAIL & RESOLUTION MODAL / DRAWER ── */}
      {selectedTicket && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9998,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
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
              maxWidth: 720,
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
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
                background: '#f8fafc',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span
                  style={{
                    background: '#0284c7',
                    color: '#ffffff',
                    padding: '4px 10px',
                    borderRadius: 6,
                    fontSize: '0.82rem',
                    fontWeight: 700,
                  }}
                >
                  {selectedTicket.ticket_number}
                </span>
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: 14,
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    background: STATUS_CONFIG[selectedTicket.status]?.bg,
                    color: STATUS_CONFIG[selectedTicket.status]?.color,
                    border: `1px solid ${STATUS_CONFIG[selectedTicket.status]?.border}`,
                  }}
                >
                  {STATUS_CONFIG[selectedTicket.status]?.label || selectedTicket.status}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {selectedTicket.status !== 'CLOSED' && (
                  <button
                    onClick={handleCloseTicket}
                    disabled={closingTicket}
                    style={{
                      padding: '5px 12px',
                      borderRadius: 6,
                      background: '#f1f5f9',
                      border: '1px solid #cbd5e1',
                      color: '#475569',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    ✓ Mark as Closed
                  </button>
                )}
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
            </div>

            {/* Modal Body */}
            <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Issue Title & Meta */}
              <div>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>
                  {selectedTicket.title}
                </h3>
                <div style={{ display: 'flex', gap: 12, fontSize: '0.78rem', color: '#64748b', flexWrap: 'wrap' }}>
                  <span>Category: <strong>{CATEGORY_LABELS[selectedTicket.category] || selectedTicket.category}</strong></span>
                  <span>•</span>
                  <span>Severity: <strong>{selectedTicket.severity}</strong></span>
                  <span>•</span>
                  <span>Reported by: <strong>{selectedTicket.created_by_name}</strong></span>
                  <span>•</span>
                  <span>Date: {new Date(selectedTicket.created_at).toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Developer Resolution Banner (if provided) */}
              {selectedTicket.resolution_note && (
                <div
                  style={{
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: 10,
                    padding: '14px 16px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span style={{ color: '#16a34a', fontWeight: 700, fontSize: '0.85rem' }}>
                      ✓ Resolution Note from Engineering / Support:
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: '#166534', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                    {selectedTicket.resolution_note}
                  </p>
                  {selectedTicket.resolved_at && (
                    <div style={{ marginTop: 6, fontSize: '0.72rem', color: '#15803d' }}>
                      Resolved at: {new Date(selectedTicket.resolved_at).toLocaleString('en-IN')}
                    </div>
                  )}
                </div>
              )}

              {/* Description Card */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  padding: '14px 16px',
                }}
              >
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>
                  Problem Description
                </div>
                <p style={{ margin: 0, fontSize: '0.86rem', color: '#1e293b', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                  {selectedTicket.description}
                </p>

                {selectedTicket.page_url && (
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #e2e8f0', fontSize: '0.78rem', color: '#64748b' }}>
                    <span style={{ fontWeight: 600 }}>Detected URL: </span>
                    <a href={selectedTicket.page_url} target="_blank" rel="noreferrer" style={{ color: '#0284c7', textDecoration: 'none' }}>
                      {selectedTicket.page_url} ↗
                    </a>
                  </div>
                )}
              </div>

              {/* Attachment Preview (if any) */}
              {selectedTicket.attachment_url && (
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: '12px 16px',
                  }}
                >
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 8 }}>
                    Attachment
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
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
                        background: '#f1f5f9',
                        color: '#0284c7',
                        textDecoration: 'none',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                      }}
                    >
                      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      View / Download Uploaded File
                    </a>
                  </div>
                </div>
              )}

              {/* Messages / Conversation Timeline */}
              <div style={{ marginTop: 4 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: 10 }}>
                  Conversation & Support Updates
                </div>

                <div
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    maxHeight: 220,
                    overflowY: 'auto',
                  }}
                >
                  {(!selectedTicket.messages || selectedTicket.messages.length === 0) ? (
                    <div style={{ color: '#94a3b8', fontSize: '0.82rem', textAlign: 'center', padding: '10px 0' }}>
                      No messages yet. You can write below to communicate with the team.
                    </div>
                  ) : (
                    selectedTicket.messages.map((m) => {
                      const isSupport = m.sender_role?.toLowerCase().includes('support') || m.sender_role === 'manager'
                      return (
                        <div
                          key={m.id}
                          style={{
                            padding: '8px 12px',
                            borderRadius: 8,
                            background: isSupport ? '#eff6ff' : '#ffffff',
                            border: `1px solid ${isSupport ? '#bfdbfe' : '#e2e8f0'}`,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: isSupport ? '#1d4ed8' : '#0f172a' }}>
                              {m.sender_name} {isSupport ? '(Support Team)' : ''}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                              {new Date(m.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155', whiteSpace: 'pre-wrap' }}>
                            {m.message}
                          </p>
                        </div>
                      )
                    })
                  )}
                </div>

                {/* Reply Box */}
                {selectedTicket.status !== 'CLOSED' && (
                  <form onSubmit={handleSendReply} style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                    <input
                      type="text"
                      placeholder="Add a reply or follow-up comment..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      disabled={sendingReply}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem',
                        outline: 'none',
                      }}
                    />
                    <button
                      type="submit"
                      disabled={sendingReply || !replyText.trim()}
                      style={{
                        padding: '8px 16px',
                        borderRadius: 8,
                        background: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        fontWeight: 600,
                        fontSize: '0.82rem',
                        cursor: sendingReply || !replyText.trim() ? 'not-allowed' : 'pointer',
                        opacity: sendingReply || !replyText.trim() ? 0.6 : 1,
                      }}
                    >
                      {sendingReply ? 'Sending...' : 'Send'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
