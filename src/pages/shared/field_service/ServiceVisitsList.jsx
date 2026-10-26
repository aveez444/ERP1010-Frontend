import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
  fmtDateTime,
  VISIT_STATUS,
} from './fieldServiceConstants'

export default function ServiceVisitsList({ role = 'manager' }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const basePath = `/${role}/field-service`

  const [visits, setVisits] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('')
  const [search, setSearch] = useState('')

  // View mode: 'accordion' (default) or 'flat'
  const [viewMode, setViewMode] = useState('accordion')
  // Set of expanded ticket numbers
  const [expandedTickets, setExpandedTickets] = useState(new Set())

  // Reject modal
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [selectedVisitForReject, setSelectedVisitForReject] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')

  useEffect(() => {
    fetchVisits()
  }, [activeTab])

  const fetchVisits = async () => {
    setLoading(true)
    try {
      const params = {}
      if (activeTab) params.status = activeTab

      const res = await api.get('/field-service/visits/', { params })
      const data = res.data?.results || res.data || []
      setVisits(data)
    } catch (err) {
      console.error('Error fetching service visits:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (visitId, e) => {
    e.stopPropagation()
    try {
      await api.post(`/field-service/visits/${visitId}/approve/`)
      alert('Visit approved! Contract man-days have been decremented.')
      fetchVisits()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to approve visit')
    }
  }

  const openRejectModal = (visit, e) => {
    e.stopPropagation()
    setSelectedVisitForReject(visit)
    setRejectionReason('')
    setShowRejectModal(true)
  }

  const handleConfirmReject = async () => {
    if (!rejectionReason.trim()) return alert('Please enter a rejection reason')
    try {
      await api.post(`/field-service/visits/${selectedVisitForReject.id}/reject/`, {
        rejection_reason: rejectionReason,
      })
      setShowRejectModal(false)
      setSelectedVisitForReject(null)
      fetchVisits()
      alert('Visit rejected.')
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reject visit')
    }
  }

  // Filter visits by search query
  const filtered = useMemo(() => {
    if (!search) return visits
    const q = search.toLowerCase()
    return visits.filter(v => (
      (v.visit_number || '').toLowerCase().includes(q) ||
      (v.ticket_number || '').toLowerCase().includes(q) ||
      (v.customer_name || '').toLowerCase().includes(q) ||
      (v.engineer_name || '').toLowerCase().includes(q) ||
      (v.work_performed || '').toLowerCase().includes(q)
    ))
  }, [visits, search])

  // Group filtered visits by ticket for Accordion view
  const ticketGroups = useMemo(() => {
    const map = new Map()

    filtered.forEach(visit => {
      const ticketKey = visit.ticket_number || (visit.ticket ? `TKT-${visit.ticket}` : 'UNLINKED')
      if (!map.has(ticketKey)) {
        map.set(ticketKey, {
          ticketId: visit.ticket,
          ticketNumber: visit.ticket_number || (visit.ticket ? `TKT-${visit.ticket}` : 'Unlinked / Ad-hoc Visits'),
          isUnlinked: !visit.ticket && !visit.ticket_number,
          customerName: visit.customer_name || '—',
          contractNumber: visit.contract_number,
          engineerName: visit.engineer_name,
          secondaryEngineers: [],
          visits: [],
          totalEffort: 0,
          totalTravelCost: 0,
          totalVisitCost: 0,
          latestDate: null,
          earliestDate: null,
          statuses: {
            COMPLETED: 0,
            SUBMITTED: 0,
            APPROVED: 0,
            DRAFT: 0,
            REJECTED: 0,
          },
        })
      }

      const group = map.get(ticketKey)
      group.visits.push(visit)
      const effort = parseFloat(visit.man_days_consumed) || 0
      group.totalEffort += effort
      group.totalTravelCost += parseFloat(visit.travel_cost) || 0
      group.totalVisitCost += parseFloat(visit.visit_cost) || 0

      if (group.statuses[visit.status] !== undefined) {
        group.statuses[visit.status]++
      }

      // Collect supporting engineers
      if (Array.isArray(visit.secondary_engineers_detail)) {
        visit.secondary_engineers_detail.forEach(sec => {
          if (!group.secondaryEngineers.some(s => s.id === sec.id)) {
            group.secondaryEngineers.push(sec)
          }
        })
      }

      const d = new Date(visit.check_in_time || visit.created_at)
      if (!isNaN(d.getTime())) {
        if (!group.latestDate || d > group.latestDate) group.latestDate = d
        if (!group.earliestDate || d < group.earliestDate) group.earliestDate = d
      }
    })

    // Sort logs inside each ticket group descending (latest shift first)
    for (const group of map.values()) {
      group.visits.sort((a, b) => {
        const da = new Date(a.check_in_time || a.created_at)
        const db = new Date(b.check_in_time || b.created_at)
        return db - da
      })
    }

    // Sort ticket groups by most recent activity descending
    return Array.from(map.values()).sort((a, b) => {
      if (!a.latestDate) return 1
      if (!b.latestDate) return -1
      return b.latestDate - a.latestDate
    })
  }, [filtered])

  // Auto-expand the first ticket on initial load so user sees logs right away
  useEffect(() => {
    if (ticketGroups.length > 0) {
      setExpandedTickets(prev => {
        if (prev.size > 0) return prev
        return new Set([ticketGroups[0].ticketNumber])
      })
    }
  }, [ticketGroups])

  // When searching, auto-expand all matching ticket accordions
  useEffect(() => {
    if (search.trim() && ticketGroups.length > 0) {
      setExpandedTickets(new Set(ticketGroups.map(g => g.ticketNumber)))
    }
  }, [search, ticketGroups])

  const toggleTicket = (ticketNumber) => {
    setExpandedTickets(prev => {
      const next = new Set(prev)
      if (next.has(ticketNumber)) {
        next.delete(ticketNumber)
      } else {
        next.add(ticketNumber)
      }
      return next
    })
  }

  const expandAll = () => {
    setExpandedTickets(new Set(ticketGroups.map(g => g.ticketNumber)))
  }

  const collapseAll = () => {
    setExpandedTickets(new Set())
  }

  const formatShiftTime = (inTime, outTime) => {
    if (!inTime) return null
    const dIn = new Date(inTime)
    if (isNaN(dIn.getTime())) return null
    const timeInStr = dIn.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    if (!outTime) return `${timeInStr} (On-Site)`
    const dOut = new Date(outTime)
    if (isNaN(dOut.getTime())) return `${timeInStr} (On-Site)`
    const timeOutStr = dOut.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    return `${timeInStr} → ${timeOutStr}`
  }

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b' }}>
      {/* Banner */}
      <div
        style={{
          borderRadius: 14,
          padding: '24px 30px',
          color: '#fff',
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.92), rgba(18,44,65,0.78)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          boxShadow: '0 4px 20px rgba(18,44,65,0.15)',
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#93c5fd', marginBottom: 4 }}>
            Field Execution & Timesheets
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
            Service Visit Logs & Verification
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#cbd5e1' }}>
            Verify on-site daily shifts, calibration logs, spares consumed, travel expenses, and customer sign-offs.
          </p>
        </div>

        <button
          onClick={() => navigate(`${basePath}/visits/new`)}
          style={{
            background: '#fff',
            color: PRIMARY,
            border: 'none',
            borderRadius: 8,
            padding: '10px 18px',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span>➕ Log Field Visit</span>
        </button>
      </div>

      {/* Main card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
        {/* Controls: Tabs + View Switcher + Search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { key: '', label: 'All Logged Visits' },
            ].map(tab => {
              const active = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    background: active ? PRIMARY : '#f1f5f9',
                    color: active ? '#fff' : '#475569',
                    border: 'none',
                    borderRadius: 20,
                    padding: '6px 14px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Right Controls: View Switcher, Expand/Collapse, Search */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {/* View Mode Toggle */}
            <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: 8, padding: 2, border: `1px solid ${BORDER}` }}>
              <button
                type="button"
                onClick={() => setViewMode('accordion')}
                style={{
                  background: viewMode === 'accordion' ? '#fff' : 'transparent',
                  color: viewMode === 'accordion' ? PRIMARY : '#64748b',
                  border: 'none',
                  borderRadius: 6,
                  padding: '5px 11px',
                  fontSize: 11.5,
                  fontWeight: viewMode === 'accordion' ? 700 : 500,
                  cursor: 'pointer',
                  boxShadow: viewMode === 'accordion' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span>🗂️ Grouped by Ticket</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('flat')}
                style={{
                  background: viewMode === 'flat' ? '#fff' : 'transparent',
                  color: viewMode === 'flat' ? PRIMARY : '#64748b',
                  border: 'none',
                  borderRadius: 6,
                  padding: '5px 11px',
                  fontSize: 11.5,
                  fontWeight: viewMode === 'flat' ? 700 : 500,
                  cursor: 'pointer',
                  boxShadow: viewMode === 'flat' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span>📄 Flat Table</span>
              </button>
            </div>

            {/* Expand / Collapse All (accordion mode) */}
            {viewMode === 'accordion' && ticketGroups.length > 0 && (
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  onClick={expandAll}
                  style={{
                    background: '#f8fafc',
                    color: '#475569',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 6,
                    padding: '5px 9px',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                  title="Expand all ticket accordions"
                >
                  Expand All
                </button>
                <button
                  type="button"
                  onClick={collapseAll}
                  style={{
                    background: '#f8fafc',
                    color: '#475569',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 6,
                    padding: '5px 9px',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                  title="Collapse all ticket accordions"
                >
                  Collapse All
                </button>
              </div>
            )}

            {/* Search */}
            <input
              type="text"
              placeholder="Search ticket / visit / engineer..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                border: `1px solid ${BORDER}`,
                fontSize: 12,
                width: 230,
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Content Area */}
        {loading ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b' }}>
            Loading visits...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
            No visit logs found matching criteria.
          </div>
        ) : viewMode === 'accordion' ? (
          /* ───────────── ACCORDION VIEW GROUPED BY TICKET ───────────── */
          <div>
            {/* Meta summary text */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, fontSize: 12, color: '#64748b' }}>
              <div>
                Showing <strong style={{ color: PRIMARY }}>{ticketGroups.length}</strong> {ticketGroups.length === 1 ? 'ticket' : 'tickets'} with <strong style={{ color: PRIMARY }}>{filtered.length}</strong> total visit logs
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                Click any ticket header to expand or collapse its daily on-site logs
              </div>
            </div>

            {/* Accordion list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {ticketGroups.map(group => {
                const isExpanded = expandedTickets.has(group.ticketNumber)

                return (
                  <div
                    key={group.ticketNumber}
                    style={{
                      borderRadius: 10,
                      border: `1px solid ${isExpanded ? '#93c5fd' : BORDER}`,
                      boxShadow: isExpanded ? '0 4px 16px rgba(18, 44, 65, 0.07)' : '0 1px 3px rgba(0,0,0,0.02)',
                      background: '#fff',
                      overflow: 'hidden',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {/* Accordion Header */}
                    <div
                      onClick={() => toggleTicket(group.ticketNumber)}
                      style={{
                        padding: '14px 18px',
                        background: isExpanded
                          ? 'linear-gradient(90deg, #f0f7ff 0%, #ffffff 100%)'
                          : '#ffffff',
                        borderLeft: '5px solid #0284c7',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 12,
                        userSelect: 'none',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      {/* Left: Chevron + Ticket & Client */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 260 }}>
                        <div
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 6,
                            border: `1px solid ${isExpanded ? '#bae6fd' : '#e2e8f0'}`,
                            background: isExpanded ? '#e0f2fe' : '#f8fafc',
                            color: isExpanded ? '#0284c7' : '#64748b',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 10,
                            fontWeight: 700,
                            transition: 'transform 0.2s ease',
                            transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                            flexShrink: 0,
                          }}
                        >
                          ▶
                        </div>

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span
                              style={{
                                background: '#0f2e4a',
                                color: '#fff',
                                padding: '2px 8px',
                                borderRadius: 5,
                                fontSize: 11.5,
                                fontWeight: 700,
                                letterSpacing: '0.02em',
                              }}
                            >
                              {group.ticketNumber}
                            </span>
                            <span style={{ fontSize: 14, fontWeight: 700, color: '#1e293b' }}>
                              {group.customerName}
                            </span>
                            {group.contractNumber && (
                              <span style={{ fontSize: 11, color: '#64748b', background: '#f1f5f9', padding: '1px 6px', borderRadius: 4 }}>
                                Contract: {group.contractNumber}
                              </span>
                            )}
                          </div>

                          {/* Secondary details */}
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 3, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            {group.engineerName && (
                              <span>
                                Lead Engineer: <strong style={{ color: '#334155' }}>{group.engineerName}</strong>
                              </span>
                            )}
                            {group.secondaryEngineers.length > 0 && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                Supporting: {group.secondaryEngineers.map(s => s.full_name || s.username).join(', ')}
                              </span>
                            )}
                            {group.earliestDate && (
                              <span style={{ color: '#94a3b8' }}>•</span>
                            )}
                            {group.earliestDate && (
                              <span>
                                📅 {fmtDate(group.earliestDate)}
                                {group.latestDate && group.earliestDate.toDateString() !== group.latestDate.toDateString()
                                  ? ` → ${fmtDate(group.latestDate)}`
                                  : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Middle: Summary Metrics */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span
                          style={{
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#334155',
                            padding: '3px 9px',
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          📋 {group.visits.length} {group.visits.length === 1 ? 'Daily Log' : 'Daily Logs'}
                        </span>
                        <span
                          style={{
                            background: '#e0f2fe',
                            border: '1px solid #bae6fd',
                            color: '#0369a1',
                            padding: '3px 9px',
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          ⏱️ {group.totalEffort.toFixed(2)} Man-Days (≈ {Math.round(group.totalEffort * 8)}h)
                        </span>
                        <span
                          style={{
                            background: '#ecfdf5',
                            border: '1px solid #a7f3d0',
                            color: '#065f46',
                            padding: '3px 9px',
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          💰 {fmtAmt(group.totalVisitCost)}
                        </span>
                      </div>

                      {/* Right: Actions */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {group.ticketId && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`${basePath}/visits/new?createForTicket=${group.ticketId}`)
                            }}
                            style={{
                              background: '#fff',
                              color: '#0284c7',
                              border: '1px solid #0284c7',
                              borderRadius: 6,
                              padding: '5px 10px',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                            title="Log another day visit for this ticket"
                          >
                            <span>➕ Log Next Day</span>
                          </button>
                        )}
                        {group.ticketId && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`${basePath}/tickets/${group.ticketId}`)
                            }}
                            style={{
                              background: '#f8fafc',
                              color: '#475569',
                              border: `1px solid ${BORDER}`,
                              borderRadius: 6,
                              padding: '5px 9px',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                            title="View ticket details"
                          >
                            Ticket ↗
                          </button>
                        )}
                        <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600, paddingLeft: 4 }}>
                          {isExpanded ? 'Hide ▲' : 'Show ▼'}
                        </span>
                      </div>
                    </div>

                    {/* Accordion Body: Detailed Child Visit Logs */}
                    {isExpanded && (
                      <div style={{ background: '#f8fafc', padding: '12px 16px', borderTop: `1px solid ${BORDER}` }}>
                        <div style={{ background: '#fff', borderRadius: 8, border: `1px solid ${BORDER}`, overflowX: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                            <thead>
                              <tr style={{ background: '#f1f5f9', color: '#475569', textAlign: 'left', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                <th style={{ padding: '10px 14px' }}>Visit # & Shift</th>
                                <th style={{ padding: '10px 14px' }}>Work Performed</th>
                                <th style={{ padding: '10px 14px' }}>Engineer</th>
                                <th style={{ padding: '10px 14px' }}>Effort</th>
                                <th style={{ padding: '10px 14px' }}>Travel Cost</th>
                                <th style={{ padding: '10px 14px' }}>Incurred Cost</th>
                                <th style={{ padding: '10px 14px' }}>Rating</th>
                                <th style={{ padding: '10px 14px' }}>Status</th>
                                <th style={{ padding: '10px 14px', textAlign: 'right' }}>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {group.visits.map((v, idx) => {
                                const st = VISIT_STATUS[v.status] || VISIT_STATUS.DRAFT
                                const shiftTimeStr = formatShiftTime(v.check_in_time, v.check_out_time)
                                const supportingEngs = (v.secondary_engineers_detail || []).filter(
                                  sec => (sec.full_name || sec.username) !== v.engineer_name
                                )

                                return (
                                  <tr
                                    key={v.id}
                                    onClick={() => navigate(`${basePath}/visits/${v.id}`)}
                                    style={{
                                      borderBottom: idx === group.visits.length - 1 ? 'none' : `1px solid #f1f5f9`,
                                      cursor: 'pointer',
                                      transition: 'background 0.15s ease',
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                    onMouseLeave={e => e.currentTarget.style.background = '#ffffff'}
                                  >
                                    {/* Visit # & Shift */}
                                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                                      <div style={{ fontWeight: 700, color: PRIMARY, fontSize: 13 }}>
                                        {v.visit_number}
                                      </div>
                                      <div style={{ fontSize: 11, color: '#475569', fontWeight: 500, marginTop: 2 }}>
                                        📅 {fmtDate(v.check_in_time || v.created_at)}
                                      </div>
                                      {shiftTimeStr && (
                                        <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 1 }}>
                                          {shiftTimeStr}
                                        </div>
                                      )}
                                    </td>

                                    {/* Work Performed Preview */}
                                    <td style={{ padding: '12px 14px', maxWidth: 260, verticalAlign: 'top' }}>
                                      <div
                                        style={{
                                          fontSize: 12,
                                          color: '#334155',
                                          lineHeight: 1.4,
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                          display: '-webkit-box',
                                          WebkitLineClamp: 2,
                                          WebkitBoxOrient: 'vertical',
                                        }}
                                        title={v.work_performed || 'No work description logged'}
                                      >
                                        {v.work_performed || (
                                          <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>
                                            No work description logged
                                          </span>
                                        )}
                                      </div>
                                      {v.check_in_location && (
                                        <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 3 }}>
                                          📍 {v.check_in_location}
                                        </div>
                                      )}
                                    </td>

                                    {/* Engineer & Supporting */}
                                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                                      <div style={{ fontWeight: 600, color: '#1e293b' }}>
                                        {v.engineer_name || 'Engineer'}
                                      </div>
                                      {supportingEngs.length > 0 && (
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginTop: 4 }}>
                                          {supportingEngs.map(sec => (
                                            <span
                                              key={sec.id}
                                              style={{
                                                fontSize: 10,
                                                fontWeight: 600,
                                                background: '#e0f2fe',
                                                color: '#0369a1',
                                                border: '1px solid #bae6fd',
                                                borderRadius: 8,
                                                padding: '1px 5px',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: 3,
                                              }}
                                              title={`Supporting Engineer: ${sec.full_name || sec.username}`}
                                            >
                                              <span style={{ color: '#0284c7', fontSize: 8 }}>●</span>
                                              {sec.full_name || sec.username}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </td>

                                    {/* Effort */}
                                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                                      <span style={{ fontWeight: 700, color: PRIMARY, fontSize: 13 }}>
                                        {v.man_days_consumed} days
                                      </span>
                                      <div style={{ fontSize: 11, color: '#64748b' }}>
                                        ≈ {Math.round(parseFloat(v.man_days_consumed || 1) * 8)} hrs
                                      </div>
                                      {parseFloat(v.travel_hours) > 0 && (
                                        <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                                          +{v.travel_hours}h travel
                                        </div>
                                      )}
                                    </td>

                                    {/* Travel Cost */}
                                    <td style={{ padding: '12px 14px', color: '#64748b', verticalAlign: 'top' }}>
                                      {fmtAmt(v.travel_cost)}
                                    </td>

                                    {/* Total Incurred Cost */}
                                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#0f172a', verticalAlign: 'top' }}>
                                      {fmtAmt(v.visit_cost || 0)}
                                    </td>

                                    {/* Customer Rating */}
                                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                                      {v.customer_rating ? (
                                        <span style={{ color: '#0f172a', fontWeight: 600 }}>
                                          {v.customer_rating} / 5 ★
                                        </span>
                                      ) : (
                                        <span style={{ color: '#94a3b8' }}>—</span>
                                      )}
                                    </td>

                                    {/* Status */}
                                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                                      <span
                                        style={{
                                          background: st.bg,
                                          color: st.color,
                                          padding: '3px 8px',
                                          borderRadius: 14,
                                          fontSize: 10.5,
                                          fontWeight: 700,
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 5,
                                        }}
                                      >
                                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />
                                        {st.label}
                                      </span>
                                    </td>

                                    {/* Actions */}
                                    <td style={{ padding: '12px 14px', textAlign: 'right', verticalAlign: 'top' }}>
                                      {role === 'manager' && (v.status === 'SUBMITTED' || v.status === 'COMPLETED') ? (
                                        <div style={{ display: 'flex', gap: 5, justifyContent: 'flex-end' }}>
                                          <button
                                            onClick={(e) => handleApprove(v.id, e)}
                                            style={{
                                              background: '#e6fff5',
                                              color: '#0a9e6e',
                                              border: '1px solid #bbf7d0',
                                              borderRadius: 4,
                                              padding: '4px 8px',
                                              fontSize: 11,
                                              fontWeight: 700,
                                              cursor: 'pointer',
                                            }}
                                          >
                                            Approve
                                          </button>
                                          <button
                                            onClick={(e) => openRejectModal(v, e)}
                                            style={{
                                              background: '#fef2f2',
                                              color: '#dc2626',
                                              border: '1px solid #fecaca',
                                              borderRadius: 4,
                                              padding: '4px 8px',
                                              fontSize: 11,
                                              fontWeight: 700,
                                              cursor: 'pointer',
                                            }}
                                          >
                                            Reject
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation()
                                            navigate(`${basePath}/visits/${v.id}`)
                                          }}
                                          style={{
                                            background: '#f1f5f9',
                                            border: 'none',
                                            borderRadius: 4,
                                            padding: '4px 10px',
                                            fontSize: 11,
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                            color: PRIMARY,
                                          }}
                                        >
                                          View Details →
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>

                          {/* Ticket Summary Strip */}
                          <div
                            style={{
                              background: '#f8fafc',
                              borderTop: `1px solid ${BORDER}`,
                              padding: '10px 16px',
                              fontSize: 12,
                              color: '#475569',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 10,
                            }}
                          >
                            <div>
                              Summary for <strong style={{ color: PRIMARY }}>{group.ticketNumber}</strong>: {group.visits.length} logged daily {group.visits.length === 1 ? 'shift' : 'shifts'}
                            </div>
                            <div style={{ display: 'flex', gap: 14, fontWeight: 600 }}>
                              <span>Total Effort: <strong style={{ color: '#0369a1' }}>{group.totalEffort.toFixed(2)} Man-Days</strong></span>
                              <span>Total Cost: <strong style={{ color: '#047857' }}>{fmtAmt(group.totalVisitCost)}</strong></span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          /* ───────────── FLAT TABLE VIEW (FALLBACK) ───────────── */
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#fff', textAlign: 'left', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 8px' }}>Visit #</th>
                  <th style={{ padding: '12px 14px' }}>Ticket & Client</th>
                  <th style={{ padding: '12px 14px' }}>Engineer</th>
                  <th style={{ padding: '12px 14px' }}>Effort</th>
                  <th style={{ padding: '12px 14px' }}>Travel Cost</th>
                  <th style={{ padding: '12px 14px' }}>Total Incurred Cost</th>
                  <th style={{ padding: '12px 14px' }}>Customer Rating</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px', borderRadius: '0 8px 8px 0' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(v => {
                  const st = VISIT_STATUS[v.status] || VISIT_STATUS.DRAFT
                  const supportingEngs = (v.secondary_engineers_detail || []).filter(
                    sec => (sec.full_name || sec.username) !== v.engineer_name
                  )

                  return (
                    <tr
                      key={v.id}
                      onClick={() => navigate(`${basePath}/visits/${v.id}`)}
                      style={{
                        borderBottom: `1px solid ${BORDER}`,
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '14px', fontWeight: 700, color: PRIMARY }}>
                        {v.visit_number}
                        <div style={{ fontSize: 11, color: '#64748b', fontWeight: 400 }}>
                          {fmtDate(v.check_in_time || v.created_at)}
                        </div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 600 }}>{v.customer_name || '—'}</div>
                        <div style={{ fontSize: 11, color: '#1a7fd4' }}>Ticket: {v.ticket_number}</div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>
                          {v.engineer_name || 'Engineer'}
                        </div>
                        {supportingEngs.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginTop: 4 }}>
                            {supportingEngs.map(sec => (
                              <span
                                key={sec.id}
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 600,
                                  background: '#e0f2fe',
                                  color: '#0369a1',
                                  border: '1px solid #bae6fd',
                                  borderRadius: 10,
                                  padding: '1px 6px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                }}
                                title={`Supporting Engineer: ${sec.full_name || sec.username}`}
                              >
                                <span style={{ color: '#0284c7', fontSize: 9 }}>●</span>
                                {sec.full_name || sec.username}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ fontWeight: 700, color: PRIMARY }}>{v.man_days_consumed} days</span>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{v.travel_hours || 0}h travel</div>
                      </td>
                      <td style={{ padding: '14px', color: '#64748b' }}>
                        {fmtAmt(v.travel_cost)}
                      </td>
                      <td style={{ padding: '14px', fontWeight: 700, color: '#0f172a' }}>
                        {fmtAmt(v.visit_cost || 0)}
                      </td>
                      <td style={{ padding: '14px' }}>
                        {v.customer_rating ? (
                          <span style={{ color: '#0f172a', fontWeight: 600 }}>
                            {v.customer_rating} / 5
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span
                          style={{
                            background: st.bg,
                            color: st.color,
                            padding: '4px 10px',
                            borderRadius: 16,
                            fontSize: 11,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />
                          {st.label}
                        </span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        {role === 'manager' && (v.status === 'SUBMITTED' || v.status === 'COMPLETED') ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              onClick={(e) => handleApprove(v.id, e)}
                              style={{
                                background: '#e6fff5',
                                color: '#0a9e6e',
                                border: '1px solid #bbf7d0',
                                borderRadius: 4,
                                padding: '4px 8px',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              Approve
                            </button>
                            <button
                              onClick={(e) => openRejectModal(v, e)}
                              style={{
                                background: '#fef2f2',
                                color: '#dc2626',
                                border: '1px solid #fecaca',
                                borderRadius: 4,
                                padding: '4px 8px',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`${basePath}/visits/${v.id}`)
                            }}
                            style={{
                              background: '#f1f5f9',
                              border: 'none',
                              borderRadius: 4,
                              padding: '4px 8px',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            View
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

      {/* Rejection Modal */}
      {showRejectModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: 440, maxWidth: '92%' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 10px', color: '#dc2626' }}>
              Reject Visit Log {selectedVisitForReject?.visit_number}
            </h3>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 14px' }}>
              Please provide feedback explaining why this visit log is rejected so the engineer can make corrections.
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              placeholder="e.g. Incomplete customer signature, travel cost vouchers missing..."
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
    </div>
  )
}
