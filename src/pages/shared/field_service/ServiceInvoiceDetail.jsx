// src/pages/shared/field_service/ServiceInvoiceDetail.jsx
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import apoCorpLogo from '../../../assets/apoCorp-logo.png'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
  SERVICE_INVOICE_STATUS,
  SERVICE_INVOICE_TYPES,
} from './fieldServiceConstants'

export default function ServiceInvoiceDetail({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [viewMode, setViewMode] = useState('DETAIL') // 'DETAIL' or 'PRINT'

  useEffect(() => {
    fetchInvoice()
  }, [id])

  const fetchInvoice = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/field-service/invoices/${id}/`)
      setInvoice(res.data)
    } catch (err) {
      console.error('Error fetching service invoice:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async () => {
    if (!window.confirm('Are you sure you want to confirm this Service Invoice?')) return
    setActionLoading(true)
    try {
      await api.post(`/field-service/invoices/${id}/confirm/`)
      fetchInvoice()
    } catch (err) {
      console.error('Error confirming invoice:', err)
      alert(err.response?.data?.message || 'Failed to confirm invoice')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCancel = async () => {
    const reason = window.prompt('Please enter the reason for cancellation:')
    if (!reason) return
    setActionLoading(true)
    try {
      await api.post(`/field-service/invoices/${id}/cancel/`, { reason })
      fetchInvoice()
    } catch (err) {
      console.error('Error cancelling invoice:', err)
      alert(err.response?.data?.message || 'Failed to cancel invoice')
    } finally {
      setActionLoading(false)
    }
  }

  const handleOpenPrintPreview = () => {
    const currentPath = window.location.pathname
    const prefix = currentPath.includes('/manager') ? '/manager' : (currentPath.includes('/employee') ? '/employee' : `/${role}`)
    window.open(`${prefix}/print-preview/invoice/${id}`, '_blank')
  }

  const handlePrint = () => {
    handleOpenPrintPreview()
  }

  if (loading) {
    return <div style={{ padding: 60, textAlign: 'center', color: '#64748b', fontFamily: FONT }}>Loading service invoice...</div>
  }

  if (!invoice) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#64748b', fontFamily: FONT }}>
        <h3>Invoice Not Found</h3>
        <button onClick={() => navigate(`${basePath}/invoices`)} style={{ background: PRIMARY, color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', marginTop: 12 }}>
          Back to Service Invoices
        </button>
      </div>
    )
  }

  const statusCfg = SERVICE_INVOICE_STATUS[invoice.status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8', label: invoice.status }
  const typeCfg = SERVICE_INVOICE_TYPES[invoice.invoice_type] || { label: invoice.invoice_type, bg: '#f1f5f9', color: '#475569' }

  const isInterstate = parseFloat(invoice.igst_amount || 0) > 0

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b', maxWidth: 1000, margin: '0 auto', paddingBottom: 60 }}>
      {/* Non-print action header */}
      <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            onClick={() => navigate(`${basePath}/invoices`)}
            title="Back to Service Invoices"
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, margin: 0 }}>
              {invoice.invoice_number || 'Draft Service Invoice'}
            </h1>
            <span
              style={{
                background: statusCfg.bg,
                color: statusCfg.color,
                padding: '4px 12px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: statusCfg.dot }} />
              {statusCfg.label}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={handleOpenPrintPreview}
            style={{
              background: '#fff',
              border: `1.5px solid ${BORDER}`,
              color: PRIMARY,
              padding: '9px 18px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
            title="Preview and print Tax Invoice with company letterhead"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}>
              <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z" />
            </svg>
            Print / Download PDF
          </button>

          {invoice.status === 'DRAFT' && (
            <button
              onClick={handleConfirm}
              disabled={actionLoading}
              style={{
                background: PRIMARY,
                border: 'none',
                color: '#fff',
                padding: '9px 20px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(18,44,65,0.2)',
              }}
            >
              {actionLoading ? 'Confirming...' : '✓ Confirm Invoice'}
            </button>
          )}

          {invoice.status !== 'CANCELLED' && (
            <button
              onClick={handleCancel}
              disabled={actionLoading}
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#dc2626',
                padding: '9px 14px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel Invoice
            </button>
          )}
        </div>
      </div>

      {/* Tax Invoice Document Preview Container */}
      <div
        id="service-invoice-printable"
        style={{
          background: '#fff',
          borderRadius: 12,
          border: `1px solid ${BORDER}`,
          padding: '36px 40px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
        }}
      >
        {/* Document Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: `2px solid ${PRIMARY}`, paddingBottom: 20, marginBottom: 20 }}>
          <div>
            <img src={apoCorpLogo} alt="ApoCorp" style={{ height: 42, marginBottom: 8 }} />
            <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>
              <strong>ApoCorp Engineering Technologies Pvt. Ltd.</strong><br />
              Industrial Automation & Environmental Monitoring Systems<br />
              GSTIN: 27AABCA1234F1Z5 | PAN: AABCA1234F
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: PRIMARY, letterSpacing: '0.04em' }}>
              TAX INVOICE
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
              (Original for Recipient — Services)
            </div>
            <div style={{ marginTop: 10, fontSize: 13 }}>
              <strong>Invoice No:</strong> {invoice.invoice_number || 'SINV-(Draft)'}<br />
              <strong>Date:</strong> {fmtDate(invoice.invoice_date)}<br />
              {invoice.payment_due_date && <><strong>Due Date:</strong> {fmtDate(invoice.payment_due_date)}<br /></>}
            </div>
          </div>
        </div>

        {/* References Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, background: '#f8fafc', padding: '12px 16px', borderRadius: 8, border: `1px solid ${BORDER}`, marginBottom: 20, fontSize: 12.5 }}>
          <div>
            <span style={{ color: '#64748b', display: 'block', fontSize: 11, textTransform: 'uppercase' }}>Billing Category</span>
            <strong>{typeCfg.label}</strong>
          </div>
          <div>
            <span style={{ color: '#64748b', display: 'block', fontSize: 11, textTransform: 'uppercase' }}>Customer PO #</span>
            <strong>{invoice.po_number || '—'}</strong>
          </div>
          <div>
            <span style={{ color: '#64748b', display: 'block', fontSize: 11, textTransform: 'uppercase' }}>PO Date</span>
            <strong>{fmtDate(invoice.po_date)}</strong>
          </div>
          <div>
            <span style={{ color: '#64748b', display: 'block', fontSize: 11, textTransform: 'uppercase' }}>Source Link</span>
            <strong>
              {invoice.soa_number ? (
                <span style={{ color: '#1d4ed8' }}>SOA: {invoice.soa_number}</span>
              ) : invoice.contract_number ? (
                <span style={{ color: '#1d4ed8' }}>Contract: {invoice.contract_number}</span>
              ) : invoice.visit_number ? (
                <span style={{ color: '#1d4ed8' }}>Visit: {invoice.visit_number}</span>
              ) : 'Direct'}
            </strong>
          </div>
        </div>

        {/* Addresses: Bill To & Ship To */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24, fontSize: 12.5 }}>
          <div style={{ border: `1px solid ${BORDER}`, borderRadius: 8, padding: 14 }}>
            <div style={{ fontWeight: 700, color: PRIMARY, fontSize: 13, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Bill To (Recipient)
            </div>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>
              {invoice.bill_to?.company_name || invoice.customer_name}
            </div>
            <div style={{ color: '#475569', marginTop: 4, lineHeight: 1.4 }}>
              {invoice.bill_to?.address || '—'}<br />
              {invoice.bill_to?.city ? `${invoice.bill_to.city}, ` : ''}{invoice.bill_to?.state || ''}
            </div>
            {invoice.bill_to?.gstin && (
              <div style={{ marginTop: 6, fontWeight: 600, color: '#1e293b' }}>
                GSTIN: <span style={{ fontFamily: 'monospace' }}>{invoice.bill_to.gstin}</span>
              </div>
            )}
          </div>

          <div style={{ border: `1px solid ${BORDER}`, borderRadius: 8, padding: 14 }}>
            <div style={{ fontWeight: 700, color: PRIMARY, fontSize: 13, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Ship To / Site Location
            </div>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>
              {invoice.ship_to?.company_name || invoice.customer_name}
            </div>
            <div style={{ color: '#475569', marginTop: 4, lineHeight: 1.4 }}>
              {invoice.ship_to?.address || '—'}<br />
              {invoice.ship_to?.city ? `${invoice.ship_to.city}, ` : ''}{invoice.ship_to?.state || ''}
            </div>
            <div style={{ marginTop: 6, color: '#475569' }}>
              <strong>Place of Supply:</strong> {invoice.place_of_supply || invoice.state_code || 'Maharashtra'}
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div style={{ overflowX: 'auto', marginBottom: 20 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderTop: `1px solid ${BORDER}`, borderBottom: `2px solid ${BORDER}`, textAlign: 'left' }}>
                <th style={{ padding: '10px 12px', width: '5%' }}>#</th>
                <th style={{ padding: '10px 12px', width: '38%' }}>Description of Service / Goods</th>
                <th style={{ padding: '10px 12px', width: '12%' }}>SAC / HSN</th>
                <th style={{ padding: '10px 12px', width: '9%', textAlign: 'right' }}>Qty</th>
                <th style={{ padding: '10px 12px', width: '8%' }}>Unit</th>
                <th style={{ padding: '10px 12px', width: '14%', textAlign: 'right' }}>Rate (₹)</th>
                <th style={{ padding: '10px 12px', width: '14%', textAlign: 'right' }}>Taxable Amt (₹)</th>
              </tr>
            </thead>
            <tbody>
              {invoice.line_items?.map((li, idx) => {
                const base = (parseFloat(li.quantity) || 0) * (parseFloat(li.unit_price) || 0)
                return (
                  <tr key={li.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 12px', color: '#64748b' }}>{idx + 1}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{li.item_name}</div>
                      {li.description && (
                        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>{li.description}</div>
                      )}
                    </td>
                    <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: '#334155' }}>
                      {li.sac_code || li.hsn_code || '9987'}
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 600 }}>{li.quantity}</td>
                    <td style={{ padding: '10px 12px', color: '#64748b' }}>{li.unit}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right' }}>{fmtAmt(li.unit_price)}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: PRIMARY }}>
                      {fmtAmt(base)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Calculations & GST Breakup */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 24, borderTop: `1px solid ${BORDER}`, paddingTop: 16 }}>
          {/* Terms & Bank details */}
          <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>
            <div style={{ fontWeight: 700, color: PRIMARY, marginBottom: 4 }}>Terms & Payment Instructions:</div>
            <div>{invoice.payment_terms || 'Payment due within 30 days.'}</div>
            {invoice.notes && <div style={{ marginTop: 6 }}><em>Note: {invoice.notes}</em></div>}

            <div style={{ marginTop: 14, background: '#f8fafc', padding: '10px 12px', borderRadius: 6, border: `1px solid ${BORDER}` }}>
              <strong>Bank Details for NEFT / RTGS:</strong><br />
              Bank: HDFC Bank Ltd | A/C No: 50200012345678<br />
              IFSC: HDFC0000123 | Branch: Pune Industrial Area
            </div>
          </div>

          {/* Totals Box */}
          <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8, border: `1px solid ${BORDER}`, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ color: '#64748b' }}>Total Taxable Value:</span>
              <span style={{ fontWeight: 600 }}>{fmtAmt(invoice.taxable_amount)}</span>
            </div>

            {isInterstate ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#64748b' }}>IGST (18%):</span>
                <span style={{ fontWeight: 600 }}>{fmtAmt(invoice.igst_amount)}</span>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#64748b' }}>CGST (9%):</span>
                  <span style={{ fontWeight: 600 }}>{fmtAmt(invoice.cgst_amount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#64748b' }}>SGST (9%):</span>
                  <span style={{ fontWeight: 600 }}>{fmtAmt(invoice.sgst_amount)}</span>
                </div>
              </>
            )}

            {parseFloat(invoice.round_off || 0) !== 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12, color: '#64748b' }}>
                <span>Round Off:</span>
                <span>{parseFloat(invoice.round_off) > 0 ? `+${invoice.round_off}` : invoice.round_off}</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${PRIMARY}`, paddingTop: 10, marginTop: 8, fontSize: 16, fontWeight: 800, color: PRIMARY }}>
              <span>Grand Total:</span>
              <span>{fmtAmt(invoice.grand_total)}</span>
            </div>
          </div>
        </div>

        {/* Signature Strip */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 40, paddingTop: 20, borderTop: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>
            This is a computer-generated tax invoice and requires no physical seal if verified digitally.
          </div>
          <div style={{ textAlign: 'center', width: 220 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, marginBottom: 40 }}>
              For ApoCorp Engineering Technologies Pvt. Ltd.
            </div>
            <div style={{ borderTop: '1px dashed #94a3b8', paddingTop: 4, fontSize: 11, color: '#64748b' }}>
              Authorized Signatory
            </div>
          </div>
        </div>
      </div>

      {/* Print CSS styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; }
          #service-invoice-printable {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            width: 100% !important;
          }
        }
      `}</style>
    </div>
  )
}
