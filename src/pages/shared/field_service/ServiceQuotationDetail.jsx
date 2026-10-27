// src/pages/shared/field_service/ServiceQuotationDetail.jsx
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
  SERVICE_QUOTATION_REVIEW_STATUS,
  SERVICE_QUOTATION_CLIENT_STATUS,
  SERVICE_TYPES,
} from './fieldServiceConstants'

export default function ServiceQuotationDetail({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [quotation, setQuotation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [actionInProgress, setActionInProgress] = useState(false)

  // Line items state
  const [lineItems, setLineItems] = useState([])

  // Modal: Add Line Item
  const [showAddLineModal, setShowAddLineModal] = useState(false)
  const [editingLineIndex, setEditingLineIndex] = useState(null)
  const defaultLineForm = {
    line_type: 'SERVICE',
    service_type: 'AMC',
    sac_code: '998719',
    part_no: '',
    hsn_code: '9027',
    item_name: '',
    description: '',
    quantity: 1,
    unit: 'LOT',
    man_days: 0,
    unit_price: 0,
    tax_percent: 18,
  }
  const [lineForm, setLineForm] = useState(defaultLineForm)

  // Modal: Accept Quotation & Record PO
  const [showAcceptModal, setShowAcceptModal] = useState(false)
  const [poForm, setPoForm] = useState({
    po_number: '',
    po_date: new Date().toISOString().split('T')[0],
  })

  // Modal: Reject Quotation
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectRemark, setRejectRemark] = useState('')

  useEffect(() => {
    fetchQuotation()
  }, [id])

  const fetchQuotation = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/field-service/quotations/${id}/`)
      setQuotation(res.data)
      setLineItems(res.data.line_items || [])
    } catch (err) {
      console.error('Error fetching quotation:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenAddModal = () => {
    setEditingLineIndex(null)
    setLineForm(defaultLineForm)
    setShowAddLineModal(true)
  }

  const handleOpenEditModal = (idx) => {
    const item = lineItems[idx]
    if (!item) return
    setEditingLineIndex(idx)
    setLineForm({
      id: item.id,
      line_type: item.line_type || 'SERVICE',
      service_type: item.service_type || 'AMC',
      sac_code: item.sac_code || '998719',
      part_no: item.part_no || '',
      hsn_code: item.hsn_code || '9027',
      item_name: item.item_name || '',
      description: item.description || '',
      quantity: item.quantity != null ? parseFloat(item.quantity) : 1,
      unit: item.unit || 'LOT',
      man_days: item.man_days != null ? parseFloat(item.man_days) : 0,
      unit_price: item.unit_price != null ? parseFloat(item.unit_price) : 0,
      tax_percent: item.tax_percent != null ? parseFloat(item.tax_percent) : 18,
    })
    setShowAddLineModal(true)
  }

  // Save line item (either new or edited) and sync with backend
  const handleSaveLineItem = async () => {
    if (!lineForm.item_name || !lineForm.item_name.trim()) {
      return alert('Please enter line item name')
    }

    const qty = parseFloat(lineForm.quantity) || 1
    const price = parseFloat(lineForm.unit_price) || 0
    const taxPct = parseFloat(lineForm.tax_percent) || 0
    const baseTotal = qty * price
    const taxAmt = (baseTotal * taxPct) / 100

    const updatedLine = {
      ...lineForm,
      quantity: qty,
      unit_price: price,
      tax_percent: taxPct,
      tax_amount: taxAmt,
      line_total: baseTotal,
    }

    let updatedLines
    if (editingLineIndex !== null && editingLineIndex >= 0) {
      updatedLines = lineItems.map((l, i) => i === editingLineIndex ? updatedLine : l)
    } else {
      updatedLines = [...lineItems, updatedLine]
    }

    setLineItems(updatedLines)
    setShowAddLineModal(false)
    setEditingLineIndex(null)
    setLineForm(defaultLineForm)

    // Persist lines to backend
    await saveLineItems(updatedLines)
  }

  const handleRemoveLineItem = async (index) => {
    if (!window.confirm('Remove this line item?')) return
    const updated = lineItems.filter((_, i) => i !== index)
    setLineItems(updated)
    await saveLineItems(updated)
  }

  const saveLineItems = async (lines) => {
    setSaving(true)
    try {
      const res = await api.patch(`/field-service/quotations/${id}/`, {
        line_items: lines,
      })
      setQuotation(res.data)
      setLineItems(res.data.line_items || [])
    } catch (err) {
      alert(err.response?.data?.error || err.response?.data?.detail || 'Failed to update line items')
      fetchQuotation()
    } finally {
      setSaving(false)
    }
  }

  // Manager Approve
  const handleApprove = async () => {
    if (!window.confirm('Approve this Service Quotation for customer issuance?')) return
    setActionInProgress(true)
    try {
      await api.post(`/field-service/quotations/${id}/approve/`)
      alert('Quotation approved successfully!')
      fetchQuotation()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to approve quotation')
    } finally {
      setActionInProgress(false)
    }
  }

  // Manager Reject
  const handleReject = async () => {
    if (!rejectRemark.trim()) return alert('Please enter rejection remark')
    setActionInProgress(true)
    try {
      await api.post(`/field-service/quotations/${id}/reject/`, {
        manager_remark: rejectRemark,
      })
      setShowRejectModal(false)
      alert('Quotation rejected.')
      fetchQuotation()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reject quotation')
    } finally {
      setActionInProgress(false)
    }
  }

  // Mark Sent to Client
  const handleSendToClient = async () => {
    setActionInProgress(true)
    try {
      await api.post(`/field-service/quotations/${id}/send-to-client/`)
      alert('Quotation marked as Sent to Customer.')
      fetchQuotation()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update status')
    } finally {
      setActionInProgress(false)
    }
  }

  // Mark Under Negotiation
  const handleMarkNegotiating = async () => {
    setActionInProgress(true)
    try {
      await api.post(`/field-service/quotations/${id}/mark-negotiating/`)
      alert('Quotation marked as Under Negotiation.')
      fetchQuotation()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update status')
    } finally {
      setActionInProgress(false)
    }
  }

  // Accept & PO
  const handleAcceptPO = async (e) => {
    e.preventDefault()
    if (!poForm.po_number.trim()) return alert('Please enter customer PO number')
    setActionInProgress(true)
    try {
      await api.post(`/field-service/quotations/${id}/mark-accepted/`, poForm)
      setShowAcceptModal(false)
      alert('Quotation accepted and Customer PO recorded successfully!')
      fetchQuotation()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to record acceptance')
    } finally {
      setActionInProgress(false)
    }
  }

  // Generate Service Order Acknowledgement (SOA)
  const handleGenerateSOA = async () => {
    if (!window.confirm('Generate Service Order Acknowledgement (SOA) from this accepted quotation?')) return
    setActionInProgress(true)
    try {
      const res = await api.post(`/field-service/quotations/${id}/generate-soa/`)
      alert(`Service OA ${res.data.soa_number} generated successfully!`)
      navigate(`${basePath}/soa/${res.data.soa_id}`)
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to generate SOA')
    } finally {
      setActionInProgress(false)
    }
  }

  if (loading) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#64748b' }}>Loading quotation...</div>
  }

  if (!quotation) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#dc2626' }}>Quotation not found.</div>
  }

  const isManager = role === 'manager'
  const revSt = SERVICE_QUOTATION_REVIEW_STATUS[quotation.review_status] || { label: quotation.review_status, bg: '#f1f5f9', color: '#475569' }
  const clSt = SERVICE_QUOTATION_CLIENT_STATUS[quotation.client_status] || { label: quotation.client_status, bg: '#f1f5f9', color: '#475569' }

  const canEditLines = quotation.review_status !== 'APPROVED' && quotation.client_status !== 'ACCEPTED'

  const computedServiceTotal = lineItems
    .filter(l => l.line_type === 'SERVICE')
    .reduce((sum, l) => {
      const base = l.line_total != null ? parseFloat(l.line_total) : ((parseFloat(l.quantity) || 0) * (parseFloat(l.unit_price) || 0))
      return sum + (isNaN(base) ? 0 : base)
    }, 0)

  const computedSpareTotal = lineItems
    .filter(l => l.line_type !== 'SERVICE')
    .reduce((sum, l) => {
      const base = l.line_total != null ? parseFloat(l.line_total) : ((parseFloat(l.quantity) || 0) * (parseFloat(l.unit_price) || 0))
      return sum + (isNaN(base) ? 0 : base)
    }, 0)

  const computedTaxTotal = lineItems.reduce((sum, l) => {
    let taxVal = parseFloat(l.tax_amount)
    if (isNaN(taxVal) || taxVal === 0) {
      const base = (parseFloat(l.quantity) || 0) * (parseFloat(l.unit_price) || 0)
      taxVal = (base * (parseFloat(l.tax_percent) || 18)) / 100
    }
    return sum + (isNaN(taxVal) ? 0 : taxVal)
  }, 0)

  const computedGrandTotal = computedServiceTotal + computedSpareTotal + computedTaxTotal

  const modalSubtotal = (parseFloat(lineForm.quantity) || 0) * (parseFloat(lineForm.unit_price) || 0)
  const modalTax = (modalSubtotal * (parseFloat(lineForm.tax_percent) || 18)) / 100

  return (
    <Page>
      {/* Header Document Card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '24px 28px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748b' }}>
                Service Quotation
              </span>
              <span style={{ background: revSt.bg, color: revSt.color, padding: '3px 10px', borderRadius: 12, fontWeight: 700, fontSize: 11 }}>
                Manager: {revSt.label}
              </span>
              <span style={{ background: clSt.bg, color: clSt.color, padding: '3px 10px', borderRadius: 12, fontWeight: 700, fontSize: 11 }}>
                Client: {clSt.label}
              </span>
              {quotation.soa_id && (
                <span
                  onClick={() => navigate(`${basePath}/soa/${quotation.soa_id}`)}
                  style={{ background: '#e6fff5', color: '#0a9e6e', padding: '3px 10px', borderRadius: 12, fontWeight: 700, fontSize: 11, cursor: 'pointer', border: '1px solid #a7f3d0' }}
                >
                  Linked SOA: {quotation.soa_number}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '0 0 4px' }}>
              <button
                onClick={() => navigate(`${basePath}/quotations`)}
                title="Back to Service Quotations"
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
              <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ fontSize: 26, fontWeight: 800, margin: 0, color: PRIMARY }}>
                {quotation.quotation_number}
              </h1></div>
            </div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#334155' }}>
              Customer: <strong>{quotation.customer_name}</strong>
            </div>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
              Dated: {fmtDate(quotation.quotation_date)} | Linked Enquiry:{' '}
              <button
                onClick={() => navigate(`${basePath}/enquiries/${quotation.enquiry}`)}
                style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 600, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
              >
                {quotation.enquiry_number}
              </button>
            </div>
          </div>

          {/* Action Button Group */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              onClick={() => window.print()}
              style={{
                background: '#fff',
                border: `1.5px solid ${BORDER}`,
                color: '#334155',
                borderRadius: 8,
                padding: '8px 14px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              Print Quotation
            </button>
            {/* Manager Review Actions */}
            {isManager && quotation.review_status === 'UNDER_REVIEW' && (
              <>
                <button
                  disabled={actionInProgress}
                  onClick={handleApprove}
                  style={{ background: '#059669', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  Approve Quote
                </button>
                <button
                  disabled={actionInProgress}
                  onClick={() => {
                    setRejectRemark('')
                    setShowRejectModal(true)
                  }}
                  style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  Reject Quote
                </button>
              </>
            )}

            {/* Client Status Progression */}
            {quotation.review_status === 'APPROVED' && quotation.client_status === 'DRAFT' && (
              <button
                disabled={actionInProgress}
                onClick={handleSendToClient}
                style={{
                  background: PRIMARY,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 16px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: actionInProgress ? 'not-allowed' : 'pointer',
                  opacity: actionInProgress ? 0.7 : 1,
                  transition: 'background 0.15s, box-shadow 0.15s',
                  boxShadow: '0 2px 6px rgba(18,44,65,0.2)',
                }}
                onMouseEnter={e => {
                  if (!actionInProgress) e.currentTarget.style.background = '#1a3f5c'
                }}
                onMouseLeave={e => {
                  if (!actionInProgress) e.currentTarget.style.background = PRIMARY
                }}
              >
                Mark Sent to Customer
              </button>
            )}

            {['SENT', 'UNDER_NEGOTIATION'].includes(quotation.client_status) && (
              <>
                {quotation.client_status !== 'UNDER_NEGOTIATION' && (
                  <button
                    disabled={actionInProgress}
                    onClick={handleMarkNegotiating}
                    style={{ background: '#d97706', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Record Negotiation
                  </button>
                )}
                <button
                  disabled={actionInProgress}
                  onClick={() => setShowAcceptModal(true)}
                  style={{ background: '#059669', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  Record Acceptance & PO
                </button>
              </>
            )}

            {/* Generate SOA Trigger */}
            {quotation.client_status === 'ACCEPTED' && !quotation.soa_id && (
              <button
                disabled={actionInProgress}
                onClick={handleGenerateSOA}
                style={{
                  background: PRIMARY,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '10px 18px',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: actionInProgress ? 'not-allowed' : 'pointer',
                  opacity: actionInProgress ? 0.7 : 1,
                  transition: 'background 0.15s, box-shadow 0.15s',
                  boxShadow: '0 2px 6px rgba(18,44,65,0.25)',
                }}
                onMouseEnter={e => {
                  if (!actionInProgress) e.currentTarget.style.background = '#1a3f5c'
                }}
                onMouseLeave={e => {
                  if (!actionInProgress) e.currentTarget.style.background = PRIMARY
                }}
              >
                Generate Service OA (SOA)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* PO Banner if captured */}
      {quotation.po_number && (
        <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 12, padding: '14px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>Customer Purchase Order (PO) Captured</span>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#14532d', marginTop: 2 }}>
              PO #{quotation.po_number} | PO Date: {fmtDate(quotation.po_date)}
            </div>
          </div>
          {quotation.po_attachment_url && (
            <a
              href={quotation.po_attachment_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: 12, color: '#166534', fontWeight: 700, textDecoration: 'underline' }}
            >
              View PO Attachment ↗
            </a>
          )}
        </div>
      )}

      {/* Quotation Line Items Table (Dual Services + Spares) */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
                Quotation Line Items ({lineItems.length})
              </h2>
              <span style={{ fontSize: 11, background: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>
                Services & Spares Dual Lines
              </span>
            </div>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              SAC codes for services (998719) and HSN codes for parts & consumables
            </span>
          </div>

          {canEditLines && (
            <button
              onClick={handleOpenAddModal}
              style={{
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                padding: '7px 14px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              + Add Line Item
            </button>
          )}
        </div>

        {lineItems.length === 0 ? (
          <div style={{ padding: '30px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13, background: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1' }}>
            No line items added yet. Click "+ Add Line Item" to define services and spares.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 0', fontWeight: 600 }}>Type</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Item & Description</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>SAC / HSN</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Qty</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Unit</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Unit Price (₹)</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Tax %</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Tax (₹)</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Total (₹)</th>
                  {canEditLines && <th style={{ padding: '12px 14px', textAlign: 'right', borderRadius: '0 8px 0 0', fontWeight: 600 }}>Action</th>}
                </tr>
              </thead>
              <tbody>
                {lineItems.map((line, idx) => {
                  const isService = line.line_type === 'SERVICE'
                  return (
                    <tr key={idx} style={{ borderBottom: `1px solid ${BORDER}` }}>
                      <td style={{ padding: '10px 14px' }}>
                        <span
                          style={{
                            background: isService ? '#eff6ff' : '#fef3c7',
                            color: isService ? '#1d4ed8' : '#b45309',
                            padding: '3px 8px',
                            borderRadius: 10,
                            fontWeight: 700,
                            fontSize: 10,
                          }}
                        >
                          {isService ? 'SERVICE' : 'SPARE / PART'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 600, color: PRIMARY }}>{line.item_name}</div>
                        {line.description && (
                          <div style={{ fontSize: 11, color: '#64748b' }}>{line.description}</div>
                        )}
                        {line.man_days > 0 && (
                          <span style={{ fontSize: 11, color: '#0369a1', fontWeight: 600 }}>
                            {line.man_days} Man-Days Included
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '10px 14px', color: '#64748b', fontSize: 12 }}>
                        {isService ? line.sac_code || '998719' : line.hsn_code || '—'}
                      </td>
                      <td style={{ padding: '10px 14px', fontWeight: 600 }}>{line.quantity}</td>
                      <td style={{ padding: '10px 14px', color: '#64748b', fontSize: 12 }}>{line.unit}</td>
                      <td style={{ padding: '10px 14px' }}>{fmtAmt(line.unit_price)}</td>
                      <td style={{ padding: '10px 14px', color: '#64748b' }}>{line.tax_percent}%</td>
                      <td style={{ padding: '10px 14px', color: '#64748b' }}>{fmtAmt(line.tax_amount)}</td>
                      <td style={{ padding: '10px 14px', fontWeight: 700, color: PRIMARY }}>
                        {fmtAmt(line.line_total)}
                      </td>
                      {canEditLines && (
                        <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(idx)}
                              title="Edit line item"
                              style={{
                                background: '#f1f5f9',
                                border: `1px solid ${BORDER}`,
                                borderRadius: 6,
                                padding: '4px 8px',
                                fontSize: 11,
                                fontWeight: 600,
                                color: PRIMARY,
                                cursor: 'pointer',
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveLineItem(idx)}
                              title="Remove line item"
                              style={{
                                background: '#fef2f2',
                                border: '1px solid #fecaca',
                                borderRadius: 6,
                                color: '#dc2626',
                                fontSize: 14,
                                cursor: 'pointer',
                                padding: '2px 8px',
                                lineHeight: '14px',
                              }}
                            >
                              &times;
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Totals Summary Panel */}
        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: 340, background: '#f8fafc', padding: 16, borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
              <span style={{ color: '#64748b' }}>Total Services:</span>
              <strong style={{ color: PRIMARY }}>{fmtAmt(computedServiceTotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
              <span style={{ color: '#64748b' }}>Total Spares / Parts:</span>
              <strong style={{ color: PRIMARY }}>{fmtAmt(computedSpareTotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
              <span style={{ color: '#64748b' }}>GST / Taxes:</span>
              <strong style={{ color: '#0369a1' }}>{fmtAmt(computedTaxTotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${BORDER}`, paddingTop: 10, marginTop: 10, fontSize: 16 }}>
              <span style={{ fontWeight: 800, color: PRIMARY }}>Grand Total:</span>
              <span style={{ fontWeight: 800, color: PRIMARY }}>{fmtAmt(computedGrandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Commercial Terms & Notes */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px', color: PRIMARY }}>
          Commercial & Service Terms
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, fontSize: 13 }}>
          <div>
            <span style={{ color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>
              Payment Terms
            </span>
            <div style={{ background: '#f8fafc', padding: 10, borderRadius: 6, border: `1px solid ${BORDER}` }}>
              {quotation.payment_terms || '100% against invoice on completion of service / supply'}
            </div>
          </div>
          <div>
            <span style={{ color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>
              Scope & Exclusions
            </span>
            <div style={{ background: '#f8fafc', padding: 10, borderRadius: 6, border: `1px solid ${BORDER}` }}>
              {quotation.scope_of_work || 'Standard Steam Equipments Field Service Scope'}
            </div>
          </div>
          <div>
            <span style={{ color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>
              Validity
            </span>
            <div style={{ background: '#f8fafc', padding: 10, borderRadius: 6, border: `1px solid ${BORDER}` }}>
              Valid till: <strong>{fmtDate(quotation.valid_till_date)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Add Line Item */}
      {showAddLineModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, width: 520, maxWidth: '94%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
                {editingLineIndex !== null ? 'Edit Quotation Line Item' : 'Add Quotation Line Item'}
              </h3>
              <button onClick={() => setShowAddLineModal(false)} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: '#64748b' }}>&times;</button>
            </div>

            {/* Line Type Toggle */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, display: 'block', marginBottom: 6 }}>Line Item Type *</label>
              <div style={{ display: 'flex', gap: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="line_type"
                    value="SERVICE"
                    checked={lineForm.line_type === 'SERVICE'}
                    onChange={() => setLineForm({ ...lineForm, line_type: 'SERVICE', sac_code: '998719' })}
                  />
                  <span><strong>Service / Maintenance</strong> (SAC 998719)</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="line_type"
                    value="PRODUCT_SPARE"
                    checked={lineForm.line_type === 'PRODUCT_SPARE'}
                    onChange={() => setLineForm({ ...lineForm, line_type: 'PRODUCT_SPARE', hsn_code: '9027' })}
                  />
                  <span><strong>Spare Part / Product</strong> (HSN)</span>
                </label>
              </div>
            </div>

            {lineForm.line_type === 'SERVICE' ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Service Type</label>
                  <select
                    value={lineForm.service_type}
                    onChange={e => setLineForm({ ...lineForm, service_type: e.target.value })}
                    style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                  >
                    {Object.entries(SERVICE_TYPES).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Man-Days Included</label>
                  <input
                    type="number"
                    value={lineForm.man_days}
                    onChange={e => setLineForm({ ...lineForm, man_days: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                  />
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Part Number</label>
                  <input
                    type="text"
                    placeholder="e.g. SE-FL-001"
                    value={lineForm.part_no}
                    onChange={e => setLineForm({ ...lineForm, part_no: e.target.value })}
                    style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>HSN Code</label>
                  <input
                    type="text"
                    placeholder="9027"
                    value={lineForm.hsn_code}
                    onChange={e => setLineForm({ ...lineForm, hsn_code: e.target.value })}
                    style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                  />
                </div>
              </div>
            )}

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Item / Scope Title *</label>
              <input
                type="text"
                placeholder={lineForm.line_type === 'SERVICE' ? 'Annual Maintenance Routine visits' : 'pH Sensor Electrode Replacement'}
                value={lineForm.item_name}
                onChange={e => setLineForm({ ...lineForm, item_name: e.target.value })}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr 1fr', gap: 10, marginBottom: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Quantity</label>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={lineForm.quantity}
                  onChange={e => setLineForm({ ...lineForm, quantity: parseFloat(e.target.value) || 0 })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Unit</label>
                <input
                  type="text"
                  value={lineForm.unit}
                  onChange={e => setLineForm({ ...lineForm, unit: e.target.value })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Unit Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={lineForm.unit_price}
                  onChange={e => setLineForm({ ...lineForm, unit_price: parseFloat(e.target.value) || 0 })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Tax (%)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={lineForm.tax_percent}
                  onChange={e => setLineForm({ ...lineForm, tax_percent: parseFloat(e.target.value) || 0 })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            {/* Live Calculation Preview Box */}
            <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: 8, border: `1px solid ${BORDER}`, marginBottom: 16, fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', marginBottom: 4 }}>
                <span>Subtotal ({lineForm.quantity || 0} × {fmtAmt(lineForm.unit_price || 0)}):</span>
                <strong>{fmtAmt(modalSubtotal)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', marginBottom: 4 }}>
                <span>GST Tax ({lineForm.tax_percent || 0}%):</span>
                <strong>{fmtAmt(modalTax)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${BORDER}`, paddingTop: 6, marginTop: 4, fontWeight: 700, color: PRIMARY, fontSize: 13 }}>
                <span>Total Line Amount (with Tax):</span>
                <span>{fmtAmt(modalSubtotal + modalTax)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button
                type="button"
                onClick={() => setShowAddLineModal(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveLineItem}
                style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 18px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                {editingLineIndex !== null ? 'Update Line Item' : 'Save Line Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Record Acceptance & PO */}
      {showAcceptModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, width: 440, maxWidth: '94%' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px', color: PRIMARY }}>Record Customer PO & Acceptance</h3>
            <form onSubmit={handleAcceptPO}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Customer PO Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PO/SE/2026/9021"
                  value={poForm.po_number}
                  onChange={e => setPoForm({ ...poForm, po_number: e.target.value })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>PO Date</label>
                <input
                  type="date"
                  value={poForm.po_date}
                  onChange={e => setPoForm({ ...poForm, po_date: e.target.value })}
                  style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowAcceptModal(false)}
                  style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionInProgress}
                  style={{ background: '#059669', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  {actionInProgress ? 'Saving...' : 'Confirm Acceptance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reject Quotation */}
      {showRejectModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, width: 440, maxWidth: '94%' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 10px', color: '#dc2626' }}>Reject Quotation</h3>
            <textarea
              rows={3}
              value={rejectRemark}
              onChange={e => setRejectRemark(e.target.value)}
              placeholder="State reason for rejecting quote..."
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
                onClick={handleReject}
                disabled={actionInProgress}
                style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </Page>
  )
}
