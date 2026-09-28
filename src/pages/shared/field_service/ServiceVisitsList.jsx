// src/pages/shared/field_service/ServiceVisitsList.jsx
import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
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

  const filtered = visits.filter(v => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (v.visit_number || '').toLowerCase().includes(q) ||
      (v.ticket_number || '').toLowerCase().includes(q) ||
      (v.customer_name || '').toLowerCase().includes(q) ||
      (v.engineer_name || '').toLowerCase().includes(q)
    )
  })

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
            Verify on-site work performed, analyzer calibration tags, consumed spares, travel costs, and customer sign-off.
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
          }}
        >
          + Log Field Visit
        </button>
      </div>

      {/* Main card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
        {/* Controls: Tabs + Search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { key: '', label: 'All Visits' },
              { key: 'SUBMITTED', label: 'Awaiting Approval ⏳' },
              { key: 'APPROVED', label: 'Approved ✓' },
              { key: 'DRAFT', label: 'Draft' },
              { key: 'REJECTED', label: 'Rejected ✗' },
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
                  }}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Search */}
          <input
            type="text"
            placeholder="Search visit / customer / engineer..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              border: `1px solid ${BORDER}`,
              fontSize: 12,
              width: 250,
              outline: 'none',
            }}
          />
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b' }}>
            Loading visits...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
            No visit logs found matching criteria.
          </div>
        ) : (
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
                          {fmtDate(v.created_at)}
                        </div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 600 }}>{v.customer_name || '—'}</div>
                        <div style={{ fontSize: 11, color: '#1a7fd4' }}>Ticket: {v.ticket_number}</div>
                      </td>
                      <td style={{ padding: '14px', fontWeight: 600 }}>
                        {v.engineer_name || 'Engineer'}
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
                          <span style={{ color: '#f59e0b', fontWeight: 700 }}>
                            {'★'.repeat(v.customer_rating)} ({v.customer_rating}/5)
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
                        {role === 'manager' && v.status === 'SUBMITTED' ? (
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
