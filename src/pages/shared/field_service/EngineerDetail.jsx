// src/pages/shared/field_service/EngineerDetail.jsx
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import EngineerEditModal from './EngineerEditModal'
import { Page } from '../../../components/erp/ErpUI'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
  fmtDateTime,
  REGIONS,
  REGION_COLORS,
  TICKET_STATUS,
  PRIORITY_CONFIG,
  VISIT_STATUS,
  SERVICE_TYPES,
  SKILL_LEVELS,
} from './fieldServiceConstants'

export default function EngineerDetail({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [engineer, setEngineer] = useState(null)
  const [tickets, setTickets] = useState([])
  const [visits, setVisits] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('tickets') // 'tickets' | 'visits'
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [successToast, setSuccessToast] = useState('')

  useEffect(() => {
    fetchEngineerDetail()
  }, [id])

  const fetchEngineerDetail = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/field-service/engineers/${id}/`)
      const engData = res.data
      setEngineer(engData)

      // Fetch tickets and visits for this engineer's underlying user
      if (engData?.user) {
        const [ticketsRes, visitsRes] = await Promise.allSettled([
          api.get('/field-service/tickets/', { params: { assigned_engineer: engData.user } }),
          api.get('/field-service/visits/', { params: { engineer: engData.user } }),
        ])

        if (ticketsRes.status === 'fulfilled') {
          setTickets(ticketsRes.value.data?.results || ticketsRes.value.data || [])
        }
        if (visitsRes.status === 'fulfilled') {
          setVisits(visitsRes.value.data?.results || visitsRes.value.data || [])
        }
      }
    } catch (err) {
      console.error('Error fetching engineer profile:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSuccess = (updatedEngineer) => {
    setEngineer(updatedEngineer)
    setSuccessToast('Engineer profile successfully updated!')
    setTimeout(() => setSuccessToast(''), 4000)
  }

  const handleRemoveEngineer = async () => {
    const name = engineer.user_detail?.full_name || engineer.username || 'this engineer'
    if (!window.confirm(`Are you sure you want to remove ${name} (${engineer.employee_code}) from Field Service?`)) {
      return
    }
    try {
      await api.delete(`/field-service/engineers/${id}/`)
      navigate(`${basePath}/engineers`)
    } catch (err) {
      console.error('Failed to remove engineer:', err)
      alert(err.response?.data?.detail || 'Failed to remove engineer from field service.')
    }
  }

  if (loading) {
    return (
      <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b', fontFamily: FONT }}>
        Loading engineer profile...
      </div>
    )
  }

  if (!engineer) {
    return (
      <div style={{ padding: '60px 0', textAlign: 'center', fontFamily: FONT }}>
        <h2 style={{ color: PRIMARY }}>Engineer profile not found</h2>
        <button
          onClick={() => navigate(`${basePath}/engineers`)}
          style={{
            marginTop: 12,
            background: PRIMARY,
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            padding: '8px 16px',
            cursor: 'pointer',
          }}
        >
          ← Back to Engineers
        </button>
      </div>
    )
  }

  const engName =
    engineer.user_detail?.full_name ||
    engineer.user_detail?.username ||
    engineer.username ||
    'Engineer'
  const rc = REGION_COLORS[engineer.primary_region] || { bg: '#f1f5f9', color: '#475569', label: engineer.primary_region }
  const skillCfg = SKILL_LEVELS[engineer.skill_level] || { label: engineer.skill_level, color: '#334155', bg: '#f1f5f9' }
  const rate =
    engineer.effective_daily_rate ||
    (Number(engineer.base_daily_rate || 0) + Number(engineer.region_allowance || 0))
  const activeTickets = tickets.filter(t => ['ASSIGNED', 'IN_PROGRESS'].includes(t.status))

  return (
    <Page>
      {/* Toast */}
      {successToast && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            right: 24,
            background: '#0a9e6e',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: 8,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1100,
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {successToast}
        </div>
      )}

      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#64748b', marginBottom: 14 }}>
        <Link to={`${basePath}/dashboard`} style={{ color: '#64748b', textDecoration: 'none' }}>
          Field Service
        </Link>
        <span>/</span>
        <Link to={`${basePath}/engineers`} style={{ color: '#64748b', textDecoration: 'none' }}>
          Engineers
        </Link>
        <span>/</span>
        <span style={{ color: PRIMARY, fontWeight: 700 }}>{engName}</span>
      </div>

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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span
              style={{
                background: 'rgba(255,255,255,0.2)',
                padding: '3px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 700,
                color: '#fff',
              }}
            >
              {engineer.employee_code || 'ENG-0000'}
            </span>
            <span
              style={{
                background: engineer.is_active_field_engineer ? '#dcfce7' : '#fee2e2',
                color: engineer.is_active_field_engineer ? '#15803d' : '#b91c1c',
                padding: '3px 8px',
                borderRadius: 14,
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {engineer.is_active_field_engineer ? '● Available in Field' : '○ Inactive / On Leave'}
            </span>
          </div>

          <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 6px' }}>{engName}</h1>

          <div style={{ fontSize: 13, color: '#cbd5e1', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            {engineer.user_detail?.email && <span>{engineer.user_detail.email}</span>}
            {engineer.phone && <span>{engineer.phone}</span>}
            <span>Username: @{engineer.user_detail?.username || engineer.username}</span>
          </div>
        </div>

        {role === 'manager' && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button
              onClick={() => setIsEditOpen(true)}
              style={{
                background: '#fff',
                color: PRIMARY,
                border: 'none',
                borderRadius: 8,
                padding: '10px 18px',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              Edit Profile & Rates
            </button>
            <button
              onClick={handleRemoveEngineer}
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#fca5a5',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                borderRadius: 8,
                padding: '10px 14px',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              title="Remove from Field Service"
            >
              Remove Engineer
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
        {/* Effective Rate */}
        <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '16px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
            Effective Daily Rate
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: PRIMARY }}>
            {fmtAmt(rate)} <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>/ man-day</span>
          </div>
          <div style={{ fontSize: 11, color: '#475569', marginTop: 4 }}>
            Base {fmtAmt(engineer.base_daily_rate)} + {fmtAmt(engineer.region_allowance)} allowance
          </div>
        </div>

        {/* Overtime Rate */}
        <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '16px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
            Hourly Overtime Rate
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0369a1' }}>
            {fmtAmt(engineer.hourly_overtime_rate || 0)} <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>/ hour</span>
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
            Billed beyond 8hr standard workday
          </div>
        </div>

        {/* Primary Region */}
        <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '16px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
            Primary Region
          </div>
          <div style={{ marginTop: 4 }}>
            <span style={{ background: rc.bg, color: rc.color, padding: '4px 10px', borderRadius: 14, fontSize: 13, fontWeight: 800 }}>
              {rc.label || engineer.primary_region} ({engineer.primary_region})
            </span>
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>
            Secondary: {(engineer.secondary_regions || []).join(', ') || 'None assigned'}
          </div>
        </div>

        {/* Skill Tier & Load */}
        <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '16px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
            Skill Tier & Workload
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <span style={{ background: skillCfg.bg, color: skillCfg.color, padding: '3px 8px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>
              {skillCfg.label}
            </span>
          </div>
          <div style={{ fontSize: 11, color: activeTickets.length > 3 ? '#dc2626' : '#15803d', fontWeight: 700, marginTop: 6 }}>
            {activeTickets.length} Active Tickets {activeTickets.length > 3 ? '(Heavy Dispatch)' : ''}
          </div>
        </div>
      </div>

      {/* Competencies & Badges Banner */}
      <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '16px 20px', marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>Technical Competencies & Instruments</span>
          {role === 'manager' && (
            <button
              onClick={() => setIsEditOpen(true)}
              style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: 0 }}
            >
              (Edit Tags)
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(!engineer.skills || engineer.skills.length === 0) ? (
            <span style={{ fontSize: 12, color: '#94a3b8' }}>No competency tags added yet. Click 'Edit Profile' to add technical skills.</span>
          ) : (
            engineer.skills.map((skill, idx) => (
              <span
                key={idx}
                style={{
                  background: '#f8fafc',
                  border: `1px solid ${BORDER}`,
                  color: PRIMARY,
                  padding: '4px 12px',
                  borderRadius: 16,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {skill}
              </span>
            ))
          )}
        </div>
      </div>

      {/* Tabs Card: Assigned Tickets & Visits */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
        {/* Tab Headers */}
        <div style={{ display: 'flex', gap: 10, borderBottom: `1px solid ${BORDER}`, paddingBottom: 14, marginBottom: 18 }}>
          <button
            onClick={() => setActiveTab('tickets')}
            style={{
              background: activeTab === 'tickets' ? PRIMARY : '#f1f5f9',
              color: activeTab === 'tickets' ? '#fff' : '#475569',
              border: 'none',
              borderRadius: 8,
              padding: '8px 16px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Assigned Tickets ({tickets.length})
          </button>
          <button
            onClick={() => setActiveTab('visits')}
            style={{
              background: activeTab === 'visits' ? PRIMARY : '#f1f5f9',
              color: activeTab === 'visits' ? '#fff' : '#475569',
              border: 'none',
              borderRadius: 8,
              padding: '8px 16px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Logged Visits & Timesheets ({visits.length})
          </button>
        </div>

        {/* Tab Content 1: Tickets */}
        {activeTab === 'tickets' && (
          <div>
            {tickets.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center', color: '#94a3b8' }}>
                No service tickets assigned to this engineer yet.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: PRIMARY, color: '#fff', textAlign: 'left', fontSize: 11, textTransform: 'uppercase' }}>
                      <th style={{ padding: '10px 12px', borderRadius: '6px 0 0 6px' }}>Ticket #</th>
                      <th style={{ padding: '10px 12px' }}>Customer</th>
                      <th style={{ padding: '10px 12px' }}>Type</th>
                      <th style={{ padding: '10px 12px' }}>Priority</th>
                      <th style={{ padding: '10px 12px' }}>Status</th>
                      <th style={{ padding: '10px 12px' }}>SLA Deadline</th>
                      <th style={{ padding: '10px 12px', borderRadius: '0 6px 6px 0', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tickets.map(t => {
                      const sc = TICKET_STATUS[t.status] || { bg: '#f1f5f9', color: '#475569', label: t.status }
                      const pc = PRIORITY_CONFIG[t.priority] || { bg: '#f1f5f9', color: '#475569', label: t.priority }
                      return (
                        <tr key={t.id} style={{ borderBottom: `1px solid ${BORDER}` }}>
                          <td style={{ padding: '12px' }}>
                            <div style={{ fontWeight: 700, color: PRIMARY }}>{t.ticket_number}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{fmtDate(t.created_at)}</div>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <div style={{ fontWeight: 600 }}>{t.customer_name || 'Customer'}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{t.site_location || t.region}</div>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <span style={{ fontSize: 12 }}>{SERVICE_TYPES[t.ticket_type] || t.ticket_type}</span>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <span style={{ background: pc.bg, color: pc.color, padding: '3px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>
                              {pc.label}
                            </span>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <span style={{ background: sc.bg, color: sc.color, padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700 }}>
                              {sc.label}
                            </span>
                          </td>
                          <td style={{ padding: '12px', fontSize: 12, color: '#64748b' }}>
                            {t.sla_deadline ? fmtDateTime(t.sla_deadline) : '—'}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'right' }}>
                            <Link
                              to={`${basePath}/tickets/${t.id}`}
                              style={{
                                background: '#f1f5f9',
                                color: PRIMARY,
                                border: `1px solid ${BORDER}`,
                                borderRadius: 6,
                                padding: '5px 10px',
                                fontSize: 12,
                                fontWeight: 700,
                                textDecoration: 'none',
                              }}
                            >
                              View Ticket →
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab Content 2: Visits */}
        {activeTab === 'visits' && (
          <div>
            {visits.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center', color: '#94a3b8' }}>
                No on-site visits logged by this engineer yet.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: PRIMARY, color: '#fff', textAlign: 'left', fontSize: 11, textTransform: 'uppercase' }}>
                      <th style={{ padding: '10px 12px', borderRadius: '6px 0 0 6px' }}>Visit #</th>
                      <th style={{ padding: '10px 12px' }}>Customer / Ticket</th>
                      <th style={{ padding: '10px 12px' }}>Check-In</th>
                      <th style={{ padding: '10px 12px' }}>Hours</th>
                      <th style={{ padding: '10px 12px' }}>Visit Cost</th>
                      <th style={{ padding: '10px 12px' }}>Status</th>
                      <th style={{ padding: '10px 12px', borderRadius: '0 6px 6px 0', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visits.map(v => {
                      const vc = VISIT_STATUS[v.status] || { bg: '#f1f5f9', color: '#475569', label: v.status }
                      return (
                        <tr key={v.id} style={{ borderBottom: `1px solid ${BORDER}` }}>
                          <td style={{ padding: '12px' }}>
                            <div style={{ fontWeight: 700, color: PRIMARY }}>{v.visit_number}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{fmtDate(v.check_in_time)}</div>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <div style={{ fontWeight: 600 }}>{v.customer_name || 'Customer'}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>Ticket: {v.ticket_number || '—'}</div>
                          </td>
                          <td style={{ padding: '12px', fontSize: 12, color: '#475569' }}>
                            {fmtDateTime(v.check_in_time)}
                          </td>
                          <td style={{ padding: '12px', fontSize: 12, fontWeight: 600 }}>
                            {v.duration_hours ? `${Number(v.duration_hours).toFixed(1)} hrs` : '—'}
                          </td>
                          <td style={{ padding: '12px', fontWeight: 700, color: PRIMARY }}>
                            {fmtAmt(v.visit_cost || 0)}
                          </td>
                          <td style={{ padding: '12px' }}>
                            <span style={{ background: vc.bg, color: vc.color, padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700 }}>
                              {vc.label}
                            </span>
                          </td>
                          <td style={{ padding: '12px', textAlign: 'right' }}>
                            <Link
                              to={`${basePath}/visits/${v.id}`}
                              style={{
                                background: '#f1f5f9',
                                color: PRIMARY,
                                border: `1px solid ${BORDER}`,
                                borderRadius: 6,
                                padding: '5px 10px',
                                fontSize: 12,
                                fontWeight: 700,
                                textDecoration: 'none',
                              }}
                            >
                              View Visit →
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      <EngineerEditModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        engineer={engineer}
        onSaveSuccess={handleSaveSuccess}
      />
    </Page>
  )
}
