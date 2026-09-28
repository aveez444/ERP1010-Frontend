// src/pages/shared/field_service/ServiceVisitDetail.jsx
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
  fmtDateTime,
  VISIT_STATUS,
  SPARE_BILLING_MODES,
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
    setSaving(true)
    try {
      const res = await api.patch(`/field-service/visits/${id}/`, {
        work_performed: visit.work_performed,
        technical_findings: visit.technical_findings,
        man_days_consumed: visit.man_days_consumed,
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
      alert('Failed to save visit details')
    } finally {
      setSaving(false)
    }
  }

  const handleSubmitVisit = async () => {
    if (!visit.man_days_consumed || parseFloat(visit.man_days_consumed) <= 0) {
      return alert('Please enter actual man-days consumed before submitting.')
    }
    try {
      await api.post(`/field-service/visits/${id}/submit/`)
      alert('Visit log submitted for manager review!')
      fetchVisit()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to submit visit')
    }
  }

  const handleApprove = async () => {
    try {
      await api.post(`/field-service/visits/${id}/approve/`)
      alert('Visit approved! Contract man-days have been decremented.')
      fetchVisit()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to approve visit')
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
      alert('Failed to reject visit')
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

  if (loading) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#64748b' }}>Loading visit log...</div>
  }

  if (!visit) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#dc2626' }}>Visit not found.</div>
  }

  const st = VISIT_STATUS[visit.status] || VISIT_STATUS.DRAFT
  const isReadOnly = visit.status === 'APPROVED'

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <button
          onClick={() => navigate(`${basePath}/visits`)}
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
          ← Back to Visits List
        </button>

        <div style={{ display: 'flex', gap: 10 }}>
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

          {(visit.status === 'DRAFT' || visit.status === 'REJECTED') && (
            <button
              onClick={handleSubmitVisit}
              style={{
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Submit for Manager Approval
            </button>
          )}

          {role === 'manager' && visit.status === 'SUBMITTED' && (
            <>
              <button
                onClick={handleApprove}
                style={{
                  background: '#0a9e6e',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 16px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ✓ Approve Visit & Decrement Contract
              </button>
              <button
                onClick={() => setShowRejectModal(true)}
                style={{
                  background: '#fef2f2',
                  color: '#dc2626',
                  border: '1px solid #fecaca',
                  borderRadius: 8,
                  padding: '8px 14px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Reject…
              </button>
            </>
          )}
        </div>
      </div>

      {/* Rejection Banner if rejected */}
      {visit.status === 'REJECTED' && (
        <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 10, padding: '14px 20px', marginBottom: 20 }}>
          <div style={{ fontWeight: 700, color: '#dc2626', fontSize: 13 }}>⚠️ VISIT LOG WAS REJECTED BY MANAGER</div>
          <div style={{ fontSize: 13, color: '#991b1b', marginTop: 4 }}>Reason: {visit.rejection_reason || 'Please correct details.'}</div>
        </div>
      )}

      {/* Approval Banner if approved */}
      {visit.status === 'APPROVED' && (
        <div style={{ background: '#e6fff5', border: '1px solid #86efac', borderRadius: 10, padding: '14px 20px', marginBottom: 20 }}>
          <div style={{ fontWeight: 700, color: '#0a9e6e', fontSize: 13 }}>✓ VISIT LOG APPROVED & VERIFIED</div>
          <div style={{ fontSize: 13, color: '#166534', marginTop: 4 }}>
            Approved by {visit.approved_by_name || 'Manager'} on {fmtDateTime(visit.approved_at)}. Contract man-days decremented.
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
              Client: {visit.customer_name} | Ticket: <strong>{visit.ticket_number}</strong>
            </div>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
              Engineer: <strong>{visit.engineer_name}</strong> | Contract: {visit.contract_number || 'Ad-hoc'}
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
                  style={{ background: '#0284c7', color: '#fff', border: 'none', borderRadius: 4, padding: '3px 8px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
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
                  style={{ background: '#0284c7', color: '#fff', border: 'none', borderRadius: 4, padding: '3px 8px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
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
            <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
              Man-Days Consumed *
            </label>
            <input
              type="number"
              step="0.25"
              disabled={isReadOnly}
              value={visit.man_days_consumed || 0}
              onChange={e => setVisit({ ...visit, man_days_consumed: e.target.value })}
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
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}`, textAlign: 'left', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Tag #</th>
                  <th style={{ padding: '10px 14px' }}>Analyzer Type</th>
                  <th style={{ padding: '10px 14px' }}>Serial Number</th>
                  <th style={{ padding: '10px 14px' }}>Calibration Status</th>
                  <th style={{ padding: '10px 14px' }}>Remarks / Readings</th>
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
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}`, textAlign: 'left', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Part #</th>
                  <th style={{ padding: '10px 14px' }}>Description</th>
                  <th style={{ padding: '10px 14px' }}>Quantity</th>
                  <th style={{ padding: '10px 14px' }}>Unit Cost</th>
                  <th style={{ padding: '10px 14px' }}>Billing Classification</th>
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
              <option value="5">★★★★★ (5 Stars - Excellent)</option>
              <option value="4">★★★★☆ (4 Stars - Good)</option>
              <option value="3">★★★☆☆ (3 Stars - Satisfactory)</option>
              <option value="2">★★☆☆☆ (2 Stars - Needs Improvement)</option>
              <option value="1">★☆☆☆☆ (1 Star - Poor)</option>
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
    </div>
  )
}
