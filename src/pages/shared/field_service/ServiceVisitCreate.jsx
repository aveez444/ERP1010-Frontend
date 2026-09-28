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

  const [form, setForm] = useState({
    ticket: preselectedTicketId,
    check_in_time: new Date().toISOString().slice(0, 16),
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

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.ticket) return alert('Please select a service ticket')
    if (!form.work_performed.trim()) return alert('Please enter work performed')

    setSubmitting(true)
    try {
      const payload = {
        ...form,
        check_in_time: form.check_in_time ? new Date(form.check_in_time).toISOString() : null,
        check_out_time: form.check_out_time ? new Date(form.check_out_time).toISOString() : null,
        man_days_consumed: parseFloat(form.man_days_consumed) || 0,
        travel_hours: parseFloat(form.travel_hours) || 0,
        travel_cost: parseFloat(form.travel_cost) || 0,
        other_expenses: parseFloat(form.other_expenses) || 0,
        status: 'DRAFT',
      }
      const res = await api.post('/field-service/visits/', payload)
      navigate(`${basePath}/visits/${res.data.id}`)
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
        <form onSubmit={handleSubmit}>
          {/* Ticket Selection */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, display: 'block', marginBottom: 4 }}>
              Select Service Ticket *
            </label>
            {selectedTicketObj && (
              <div style={{ background: '#e0f2fe', color: '#0369a1', padding: '8px 12px', borderRadius: 6, fontSize: 12, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>🎯</span>
                <span>Linked to Ticket: <strong>{selectedTicketObj.ticket_number}</strong> — {selectedTicketObj.customer_name} ({selectedTicketObj.site_location || selectedTicketObj.region})</span>
              </div>
            )}
            <select
              value={form.ticket}
              onChange={e => setForm({ ...form, ticket: e.target.value })}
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

          {/* Grid Check-in / Out */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Check-In Date & Time *
              </label>
              <input
                type="datetime-local"
                value={form.check_in_time}
                onChange={e => setForm({ ...form, check_in_time: e.target.value })}
                required
                style={{ width: '100%', padding: '9px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Check-Out Date & Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={form.check_out_time}
                onChange={e => setForm({ ...form, check_out_time: e.target.value })}
                style={{ width: '100%', padding: '9px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 20 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Man-Days *
              </label>
              <input
                type="number"
                step="0.25"
                required
                value={form.man_days_consumed}
                onChange={e => setForm({ ...form, man_days_consumed: e.target.value })}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Travel Hours
              </label>
              <input
                type="number"
                step="0.5"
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
                value={form.travel_cost}
                onChange={e => setForm({ ...form, travel_cost: e.target.value })}
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
            <button
              type="button"
              onClick={() => navigate(`${basePath}/visits`)}
              style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '10px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '10px 22px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
            >
              {submitting ? 'Creating…' : 'Create & Proceed to Verification Details →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
