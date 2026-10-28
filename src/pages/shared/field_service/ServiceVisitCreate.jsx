// src/pages/shared/field_service/ServiceVisitCreate.jsx
import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import {
  PRIMARY,
  BORDER,
  FONT,
} from './fieldServiceConstants'

export default function ServiceVisitCreate({ role = 'manager' }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const basePath = `/${role}/field-service`
  const preselectedTicketId = searchParams.get('createForTicket') || ''

  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [successBanner, setSuccessBanner] = useState('')

  const getLocalDateStr = (d = new Date()) => {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const [form, setForm] = useState({
    ticket: preselectedTicketId,
    check_in_time: `${getLocalDateStr()}T09:30`,
    check_out_time: '',
    check_in_location: 'Plant Site',
    work_performed: '',
    technical_findings: '',
    man_days_consumed: 1.0,
    travel_hours: 0,
    travel_cost: 0,
    other_expenses: 0,
    customer_poc_name: '',
    customer_rating: 5,
    customer_feedback: '',
  })

  const [selectedTicketObj, setSelectedTicketObj] = useState(null)

  const autoCalculateManDays = (inTime, outTime) => {
    if (!inTime || !outTime) return
    const t1 = new Date(inTime)
    const t2 = new Date(outTime)
    const diffHours = (t2 - t1) / (1000 * 60 * 60)
    if (diffHours <= 0) return
    if (diffHours <= 5) {
      setForm(prev => ({ ...prev, man_days_consumed: 0.5 }))
    } else if (diffHours <= 9) {
      setForm(prev => ({ ...prev, man_days_consumed: 1.0 }))
    } else if (diffHours <= 11) {
      setForm(prev => ({ ...prev, man_days_consumed: 1.25 }))
    } else {
      setForm(prev => ({ ...prev, man_days_consumed: 1.5 }))
    }
  }

  const updateManDays = (val) => {
    const md = parseFloat(val)
    setForm(prev => {
      const next = { ...prev, man_days_consumed: val }
      // If check-out time is already filled, sync check-out time to match check-in + (man-days * 8 hours)
      if (prev.check_out_time && prev.check_in_time && !isNaN(md) && md > 0) {
        const inDate = new Date(prev.check_in_time)
        if (!isNaN(inDate.getTime())) {
          const outDate = new Date(inDate.getTime() + md * 8 * 60 * 60 * 1000)
          const outDateStr = getLocalDateStr(outDate)
          const outHours = String(outDate.getHours()).padStart(2, '0')
          const outMins = String(outDate.getMinutes()).padStart(2, '0')
          next.check_out_time = `${outDateStr}T${outHours}:${outMins}`
        }
      }
      return next
    })
  }

  const setCheckOutFromManDays = () => {
    if (!form.check_in_time) return
    const md = parseFloat(form.man_days_consumed) || 1.0
    const inDate = new Date(form.check_in_time)
    if (isNaN(inDate.getTime())) return
    const outDate = new Date(inDate.getTime() + md * 8 * 60 * 60 * 1000)
    const outDateStr = getLocalDateStr(outDate)
    const outHours = String(outDate.getHours()).padStart(2, '0')
    const outMins = String(outDate.getMinutes()).padStart(2, '0')
    setForm(prev => ({ ...prev, check_out_time: `${outDateStr}T${outHours}:${outMins}` }))
  }

  useEffect(() => {
    fetchTickets()
  }, [])

  useEffect(() => {
    if (preselectedTicketId) {
      setForm(prev => ({ ...prev, ticket: preselectedTicketId }))
      api.get(`/field-service/tickets/${preselectedTicketId}/`).then(res => {
        setSelectedTicketObj(res.data)
        if (res.data?.site_location) {
          setForm(prev => ({ ...prev, check_in_location: res.data.site_location }))
        }
      }).catch(() => {})
    }
  }, [preselectedTicketId])

  const fetchTickets = async () => {
    try {
      const res = await api.get('/field-service/tickets/')
      const list = res.data?.results || res.data || []
      setTickets(list)
      if (preselectedTicketId) {
        const found = list.find(t => t.id === preselectedTicketId)
        if (found) setSelectedTicketObj(found)
      }
    } catch (err) {
      console.error('Error fetching tickets:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e, stayAndLogNextDay = false) => {
    if (e && e.preventDefault) e.preventDefault()
    if (!form.ticket) return alert('Please select a service ticket')
    if (!form.work_performed.trim()) return alert('Please enter work performed')

    const manDaysNum = parseFloat(form.man_days_consumed)
    if (isNaN(manDaysNum) || manDaysNum <= 0) {
      return alert('Please enter valid man-days consumed (e.g. 1.0 for 8 hours standard shift).')
    }
    if (manDaysNum > 1.5) {
      return alert('A single visit log cannot exceed 1.5 man-days (max 12 hours). For multi-day site deployments, please log each day as a separate visit log.')
    }
    if (manDaysNum < 0.25) {
      return alert('Man-days must be at least 0.25 (2 hours).')
    }

    setSubmitting(true)
    setSuccessBanner('')
    try {
      const payload = {
        ...form,
        check_in_time: form.check_in_time ? new Date(form.check_in_time).toISOString() : null,
        check_out_time: form.check_out_time ? new Date(form.check_out_time).toISOString() : null,
        man_days_consumed: manDaysNum,
        travel_hours: parseFloat(form.travel_hours) || 0,
        travel_cost: parseFloat(form.travel_cost) || 0,
        other_expenses: parseFloat(form.other_expenses) || 0,
        status: 'COMPLETED',
      }
      const res = await api.post('/field-service/visits/', payload)

      if (stayAndLogNextDay) {
        // Advance date by 1 day for next visit log
        const curDate = form.check_in_time ? new Date(form.check_in_time) : new Date()
        curDate.setDate(curDate.getDate() + 1)
        const nextDateStr = getLocalDateStr(curDate)
        const inTime = form.check_in_time ? form.check_in_time.slice(11, 16) : '09:30'
        const outTime = form.check_out_time ? form.check_out_time.slice(11, 16) : ''

        setForm(prev => ({
          ...prev,
          check_in_time: `${nextDateStr}T${inTime}`,
          check_out_time: outTime ? `${nextDateStr}T${outTime}` : '',
          work_performed: '',
          technical_findings: '',
          man_days_consumed: 1.0,
          travel_hours: 0,
          travel_cost: 0,
          other_expenses: 0,
        }))
        setSuccessBanner(`Visit log ${res.data.visit_number} saved successfully! Form is now pre-filled for next day (${nextDateStr}).`)
        window.scrollTo({ top: 100, behavior: 'smooth' })
      } else {
        navigate(`${basePath}/visits/${res.data.id}`)
      }
    } catch (err) {
      const data = err.response?.data
      let errMsg = 'Failed to create visit log'
      if (typeof data === 'string') {
        errMsg = data
      } else if (data?.error) {
        errMsg = data.error
      } else if (data?.detail) {
        errMsg = data.detail
      } else if (data && typeof data === 'object') {
        errMsg = Object.entries(data)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('\n')
      }
      alert(errMsg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b' }}>
      {/* Top Banner */}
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
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#93c5fd', marginBottom: 4 }}>
          On-Site Field Verification
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
          Create Field Service Visit Log
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#cbd5e1' }}>
          Initialize on-site visit session, record check-in time, and document work performed for customer verification.
        </p>
      </div>

      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '24px 28px', maxWidth: 780, margin: '0 auto' }}>
        {/* Success Banner */}
        {successBanner && (
          <div style={{
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            padding: '12px 16px',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span style={{ fontSize: 16 }}>✅</span>
            <span>{successBanner}</span>
          </div>
        )}

        {/* Daily Visit Policy Banner */}
        <div style={{
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          padding: '12px 14px',
          borderRadius: 8,
          marginBottom: 18,
          fontSize: 12.5,
          color: '#166534',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
        }}>
          <span style={{ fontSize: 16, marginTop: -2 }}>ℹ️</span>
          <div style={{ lineHeight: 1.45 }}>
            <strong>Daily Shift Policy:</strong> Each visit log represents <strong>1 calendar day</strong> on-site (capped at <strong>1.5 man-days / 12 hours max</strong>). For multi-day site deployments (e.g. today's installation, tomorrow's calibration, next day sign-off), log each day as a separate visit entry using <em>"Save & Log Next Day"</em> below.
          </div>
        </div>

        <form onSubmit={e => handleSubmit(e, false)}>
          {/* Ticket Selection */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, display: 'block', marginBottom: 4 }}>
              Select Service Ticket *
            </label>
            {selectedTicketObj && (
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                padding: '12px 14px',
                borderRadius: 8,
                fontSize: 12.5,
                marginBottom: 10,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Linked Ticket</span>
                    <div style={{ fontWeight: 700, color: PRIMARY, fontSize: 13.5 }}>
                      {selectedTicketObj.ticket_number} — {selectedTicketObj.customer_name}
                    </div>
                  </div>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 99,
                    background: '#e0f2fe',
                    color: '#0369a1',
                  }}>
                    {selectedTicketObj.ticket_type_display || selectedTicketObj.ticket_type}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#475569', display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 4, paddingTop: 6, borderTop: '1px solid #f1f5f9' }}>
                  <span>
                    <span style={{ color: '#64748b' }}>Assigned Lead: </span>
                    <strong style={{ color: '#1e293b' }}>{selectedTicketObj.assigned_engineer_name || 'Unassigned'}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ color: '#64748b' }}>Supporting: </span>
                    {selectedTicketObj.secondary_engineers_detail && selectedTicketObj.secondary_engineers_detail.length > 0 ? (
                      selectedTicketObj.secondary_engineers_detail.map(sec => (
                        <span
                          key={sec.id}
                          style={{
                            background: '#e0f2fe',
                            color: '#0369a1',
                            border: '1px solid #bae6fd',
                            padding: '1px 6px',
                            borderRadius: 8,
                            fontSize: 11,
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                          }}
                        >
                          <span style={{ color: '#0284c7', fontSize: 9 }}>●</span>
                          {sec.full_name || sec.username}
                        </span>
                      ))
                    ) : (
                      <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>None</span>
                    )}
                  </span>
                  {selectedTicketObj.site_location && (
                    <span>
                      <span style={{ color: '#64748b' }}>Location: </span>
                      <strong style={{ color: '#1e293b' }}>{selectedTicketObj.site_location}</strong>
                    </span>
                  )}
                </div>
              </div>
            )}
            <select
              value={form.ticket}
              onChange={e => {
                const tid = e.target.value
                setForm(prev => ({ ...prev, ticket: tid }))
                const found = tickets.find(t => String(t.id) === String(tid))
                setSelectedTicketObj(found || null)
                if (found?.site_location) {
                  setForm(prev => ({ ...prev, ticket: tid, check_in_location: found.site_location }))
                }
              }}
              required
              style={{ width: '100%', padding: '10px', borderRadius: 8, border: `1px solid ${BORDER}`, fontSize: 13 }}
            >
              <option value="">Select ticket to link visit...</option>
              {tickets.map(t => (
                <option key={t.id} value={t.id}>
                  {t.ticket_number} — {t.customer_name} ({t.ticket_type}) [{t.region}]
                </option>
              ))}
            </select>
          </div>

          {/* Check-in / Out */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Check-In Date & Time *
                </label>
                <input
                  type="datetime-local"
                  value={form.check_in_time}
                  onChange={e => {
                    const newIn = e.target.value
                    setForm(prev => ({ ...prev, check_in_time: newIn }))
                    autoCalculateManDays(newIn, form.check_out_time)
                  }}
                  required
                  style={{ width: '100%', padding: '9px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                    Check-Out Date & Time (Optional)
                  </label>
                  {form.check_out_time ? (
                    <button
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, check_out_time: '' }))}
                      style={{ background: 'transparent', border: 'none', color: '#dc2626', fontSize: 11, cursor: 'pointer', padding: '0 4px', textDecoration: 'underline' }}
                    >
                      Clear (Check out later)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={setCheckOutFromManDays}
                      style={{ background: 'transparent', border: 'none', color: '#0284c7', fontSize: 11, cursor: 'pointer', padding: '0 4px', textDecoration: 'underline' }}
                    >
                      Auto-set (+{Math.round((parseFloat(form.man_days_consumed) || 1) * 8)}h)
                    </button>
                  )}
                </div>
                <input
                  type="datetime-local"
                  value={form.check_out_time}
                  onChange={e => {
                    const newOut = e.target.value
                    setForm(prev => ({ ...prev, check_out_time: newOut }))
                    autoCalculateManDays(form.check_in_time, newOut)
                  }}
                  style={{ width: '100%', padding: '9px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>
                  Leave empty if currently on-site. Can check out later from visit details.
                </div>
              </div>
            </div>
          </div>

          {/* Location */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
              Check-in Location / Site Address
            </label>
            <input
              type="text"
              value={form.check_in_location}
              onChange={e => setForm({ ...form, check_in_location: e.target.value })}
              style={{ width: '100%', padding: '9px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
            />
          </div>

          {/* Work Performed */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, display: 'block', marginBottom: 4 }}>
              Work Performed *
            </label>
            <textarea
              rows={4}
              required
              value={form.work_performed}
              onChange={e => setForm({ ...form, work_performed: e.target.value })}
              placeholder="Chronological tasks executed on-site (sensor cleaning, buffer calibration, wiring check, loop test)..."
              style={{ width: '100%', padding: 10, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
            />
          </div>

          {/* Effort & Expenses */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 20 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                  Man-Days * (Max 1.5)
                </label>
                <span style={{ fontSize: 11, color: '#64748b' }}>
                  ≈ {Math.round((parseFloat(form.man_days_consumed) || 0) * 8)} hrs
                </span>
              </div>
              <input
                type="number"
                step="0.25"
                min="0.25"
                max="1.5"
                required
                value={form.man_days_consumed}
                onChange={e => updateManDays(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: `1px solid ${parseFloat(form.man_days_consumed) > 1.5 ? '#ef4444' : BORDER}`,
                  fontSize: 13,
                  boxSizing: 'border-box',
                }}
              />

              {/* Quick effort pills */}
              <div style={{ display: 'flex', gap: 4, marginTop: 6, flexWrap: 'wrap' }}>
                {[
                  { value: 0.5, label: '0.5d (4h)' },
                  { value: 1.0, label: '1.0d (8h Standard)' },
                  { value: 1.25, label: '1.25d (10h OT)' },
                  { value: 1.5, label: '1.5d (12h Max)' },
                ].map(p => {
                  const isSelected = parseFloat(form.man_days_consumed) === p.value
                  return (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => updateManDays(p.value)}
                      style={{
                        padding: '2px 7px',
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

              {parseFloat(form.man_days_consumed) > 1.5 && (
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
                  ⚠️ Max 1.5 man-days (12 hours) allowed for a single day. For multi-day visits, log each day separately.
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
                min="0"
                value={form.travel_hours}
                onChange={e => setForm({ ...form, travel_hours: e.target.value })}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Travel Cost (₹)
              </label>
              <input
                type="number"
                min="0"
                value={form.travel_cost}
                onChange={e => setForm({ ...form, travel_cost: e.target.value })}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
            <button
              type="button"
              onClick={() => navigate(`${basePath}/visits`)}
              style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '10px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={submitting || parseFloat(form.man_days_consumed) > 1.5}
                onClick={(e) => handleSubmit(e, true)}
                style={{
                  background: '#f8fafc',
                  color: PRIMARY,
                  border: `1px solid ${BORDER}`,
                  borderRadius: 6,
                  padding: '10px 18px',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: (submitting || parseFloat(form.man_days_consumed) > 1.5) ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>➕ Save & Log Next Day</span>
              </button>
              <button
                type="submit"
                disabled={submitting || parseFloat(form.man_days_consumed) > 1.5}
                style={{
                  background: (submitting || parseFloat(form.man_days_consumed) > 1.5) ? '#94a3b8' : PRIMARY,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  padding: '10px 22px',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: (submitting || parseFloat(form.man_days_consumed) > 1.5) ? 'not-allowed' : 'pointer',
                }}
              >
                {submitting ? 'Creating…' : 'Create & Proceed to Verification Details →'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
