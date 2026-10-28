// src/pages/shared/field_service/ServiceEnquiryDetail.jsx
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
  SERVICE_ENQUIRY_STATUS,
  SERVICE_ENQUIRY_ORIGIN,
  SERVICE_QUOTATION_REVIEW_STATUS,
  SERVICE_QUOTATION_CLIENT_STATUS,
} from './fieldServiceConstants'
import CreateServiceQuoteModal from './CreateServiceQuoteModal'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'

export default function ServiceEnquiryDetail({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [enquiry, setEnquiry] = useState(null)
  const [quotations, setQuotations] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateQuoteModal, setShowCreateQuoteModal] = useState(false)

  useEffect(() => {
    fetchEnquiryDetail()
  }, [id])

  const fetchEnquiryDetail = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/field-service/enquiries/${id}/`)
      setEnquiry(res.data)

      // Fetch linked quotations
      const qRes = await api.get('/field-service/quotations/', { params: { enquiry: id } })
      setQuotations(qRes.data?.results || qRes.data || [])
    } catch (err) {
      console.error('Error fetching service enquiry detail:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#64748b' }}>Loading enquiry details...</div>
  }

  if (!enquiry) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#dc2626' }}>Enquiry not found.</div>
  }

  const hasQuotation = quotations.length > 0 || (enquiry.quotations_count && enquiry.quotations_count > 0) || ['QUOTED', 'PO_RECEIVED', 'CLOSED'].includes(enquiry.status)
  const st = SERVICE_ENQUIRY_STATUS[enquiry.status] || { bg: '#f1f5f9', color: '#475569', label: enquiry.status }
  const originCfg = SERVICE_ENQUIRY_ORIGIN[enquiry.origin] || { label: enquiry.origin, bg: '#f1f5f9', color: '#475569' }

  return (
    <Page>
      <style>{`
        .btn-outline {
          border: 1.5px solid ${BORDER};
          background: #fff;
          color: #374151;
          padding: 9px 16px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: ${FONT};
          display: inline-flex;
          align-items: center;
          gap: 7px;
          transition: all 0.15s;
          white-space: nowrap;
          box-shadow: 0 1px 2px rgba(0,0,0,0.04);
        }
        .btn-outline:hover {
          background: #f8fafc;
          border-color: #cbd5e1;
          color: ${PRIMARY};
        }

        .btn-primary {
          background: ${PRIMARY};
          color: #fff;
          border: none;
          padding: 9px 18px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: ${FONT};
          display: inline-flex;
          align-items: center;
          gap: 7px;
          transition: background 0.15s, box-shadow 0.15s;
          white-space: nowrap;
          box-shadow: 0 2px 6px rgba(18,44,65,0.2);
        }
        .btn-primary:hover:not(:disabled) {
          background: #1a3f5c;
          box-shadow: 0 4px 10px rgba(18,44,65,0.25);
        }
        .btn-primary:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .btn-secondary {
          background: #fff;
          color: ${PRIMARY};
          border: 1px solid ${BORDER};
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          font-family: ${FONT};
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: all 0.15s;
        }
        .btn-secondary:hover:not(:disabled) {
          background: #f8fafc;
          border-color: #cbd5e1;
        }
        .btn-secondary:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
      `}</style>

      {/* Header Card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '24px 28px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748b' }}>
                Service Enquiry
              </span>
              <span
                style={{
                  background: originCfg.bg,
                  color: originCfg.color,
                  padding: '3px 10px',
                  borderRadius: 12,
                  fontWeight: 700,
                  fontSize: 11,
                }}
              >
                {originCfg.label}
              </span>
              <span
                style={{
                  background: st.bg,
                  color: st.color,
                  padding: '3px 10px',
                  borderRadius: 12,
                  fontWeight: 700,
                  fontSize: 11,
                }}
              >
                {st.label}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
              <button
                onClick={() => navigate(`${basePath}/enquiries`)}
                title="Back to Service Enquiries"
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
              <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: PRIMARY }}>
                {enquiry.enquiry_number}
              </h1></div>
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#334155' }}>
              {enquiry.subject}
            </div>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
              Created on {fmtDate(enquiry.enquiry_date)} by <strong>{enquiry.created_by_name || 'System'}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button
              onClick={() => window.print()}
              className="btn-outline"
            >
              Print RFQ
            </button>

            {hasQuotation ? (
              <button
                disabled
                style={{
                  background: '#e2e8f0',
                  color: '#64748b',
                  border: '1px solid #cbd5e1',
                  borderRadius: 8,
                  padding: '9px 18px',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'not-allowed',
                  fontFamily: FONT,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  whiteSpace: 'nowrap',
                  boxShadow: 'none',
                }}
                title="A service quotation has already been generated for this enquiry"
              >
                ✓ Quoted
              </button>
            ) : ['NEW', 'UNDER_REVIEW'].includes(enquiry.status) ? (
              <button
                onClick={() => setShowCreateQuoteModal(true)}
                className="btn-primary"
              >
                + Generate Service Quotation
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Two Column Layout: Customer Info & Commercial Scope */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20, marginBottom: 20 }}>
        {/* Customer Information Card */}
        <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px', color: PRIMARY }}>
            Customer & Site Details
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
            <div>
              <span style={{ color: '#64748b', display: 'block', fontSize: 11, fontWeight: 600 }}>Customer Name</span>
              <strong style={{ fontSize: 15, color: PRIMARY }}>{enquiry.customer_name || '—'}</strong>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <span style={{ color: '#64748b', display: 'block', fontSize: 11, fontWeight: 600 }}>Region</span>
                <span style={{ fontWeight: 600 }}>{enquiry.region || '—'}</span>
              </div>
              <div>
                <span style={{ color: '#64748b', display: 'block', fontSize: 11, fontWeight: 600 }}>Site City</span>
                <span style={{ fontWeight: 600 }}>{enquiry.site_city || '—'}</span>
              </div>
            </div>

            <div>
              <span style={{ color: '#64748b', display: 'block', fontSize: 11, fontWeight: 600 }}>Site Address</span>
              <span style={{ color: '#334155' }}>{enquiry.site_address || '—'}</span>
            </div>

            <div style={{ borderTop: `1px solid ${BORDER}`, paddingTop: 12, marginTop: 4 }}>
              <span style={{ color: '#64748b', display: 'block', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>
                Contact Person (POC)
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <span style={{ color: '#64748b', fontSize: 11 }}>Name:</span>{' '}
                  <strong>{enquiry.poc_name || '—'}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', fontSize: 11 }}>Designation:</span>{' '}
                  <span>{enquiry.poc_designation || '—'}</span>
                </div>
                <div>
                  <span style={{ color: '#64748b', fontSize: 11 }}>Email:</span>{' '}
                  <span>{enquiry.poc_email || '—'}</span>
                </div>
                <div>
                  <span style={{ color: '#64748b', fontSize: 11 }}>Phone:</span>{' '}
                  <span>{enquiry.poc_phone || '—'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Commercial & Technical Scope */}
        <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px', color: PRIMARY }}>
            Scope & Commercial Metadata
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <span style={{ color: '#64748b', display: 'block', fontSize: 11, fontWeight: 600 }}>Service Type</span>
                <span style={{ fontWeight: 600, color: PRIMARY }}>{enquiry.service_type_display}</span>
              </div>
              <div>
                <span style={{ color: '#64748b', display: 'block', fontSize: 11, fontWeight: 600 }}>Estimated Value</span>
                <strong style={{ color: '#059669', fontSize: 15 }}>
                  {enquiry.estimated_value ? fmtAmt(enquiry.estimated_value) : '—'}
                </strong>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <span style={{ color: '#64748b', display: 'block', fontSize: 11, fontWeight: 600 }}>Priority</span>
                <span style={{ fontWeight: 600 }}>{enquiry.priority_display || enquiry.priority}</span>
              </div>
              <div>
                <span style={{ color: '#64748b', display: 'block', fontSize: 11, fontWeight: 600 }}>Assigned Sales Rep</span>
                <span>{enquiry.assigned_to_name || 'Unassigned'}</span>
              </div>
            </div>

            {/* Origin Linkages */}
            {enquiry.linked_visit_number && (
              <div style={{ background: '#fff7ed', border: '1px solid #fdba74', padding: '10px 14px', borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#c2410c', display: 'block', marginBottom: 2 }}>
                  Originated from Field Visit
                </span>
                <div style={{ fontSize: 13 }}>
                  Visit Log:{' '}
                  <button
                    onClick={() => navigate(`${basePath}/visits/${enquiry.linked_visit}`)}
                    style={{ background: 'none', border: 'none', color: '#ea580c', fontWeight: 700, textDecoration: 'underline', cursor: 'pointer', padding: 0 }}
                  >
                    {enquiry.linked_visit_number}
                  </button>
                  {enquiry.linked_requirement_number && (
                    <span style={{ marginLeft: 8, color: '#7c2d12' }}>
                      (Flagged Req: <strong>{enquiry.linked_requirement_number}</strong>)
                    </span>
                  )}
                </div>
              </div>
            )}

            <div>
              <span style={{ color: '#64748b', display: 'block', fontSize: 11, fontWeight: 600, marginBottom: 4 }}>
                Scope of Work / Technical Specifications
              </span>
              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: `1px solid ${BORDER}`, color: '#334155', minHeight: 60, whiteSpace: 'pre-wrap' }}>
                {enquiry.scope_of_work || 'No specific detailed scope recorded.'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Generated Service Quotation Section */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
              Linked Service Quotation {quotations.length > 0 ? `(${quotations[0].quotation_number})` : '(0)'}
            </h2>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Commercial offer generated for this service enquiry
            </span>
          </div>
        </div>

        {quotations.length === 0 ? (
          <div style={{ padding: '30px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13, background: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1' }}>
            No quotation generated for this enquiry yet. Click "Generate Service Quotation" above to build an offer.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 0', fontWeight: 600 }}>Quotation #</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Date</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Services</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Spares</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Grand Total</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Review Status</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Client Status</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right', borderRadius: '0 8px 0 0', fontWeight: 600 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {quotations.map(q => {
                  const revSt = SERVICE_QUOTATION_REVIEW_STATUS[q.review_status] || { label: q.review_status, bg: '#f1f5f9', color: '#475569' }
                  const clSt = SERVICE_QUOTATION_CLIENT_STATUS[q.client_status] || { label: q.client_status, bg: '#f1f5f9', color: '#475569' }

                  return (
                    <tr
                      key={q.id}
                      onClick={() => navigate(`${basePath}/quotations/${q.id}`)}
                      style={{ borderBottom: `1px solid ${BORDER}`, cursor: 'pointer' }}
                    >
                      <td style={{ padding: '10px 14px', fontWeight: 700, color: PRIMARY }}>
                        {q.quotation_number}
                      </td>
                      <td style={{ padding: '10px 14px', color: '#64748b' }}>
                        {fmtDate(q.quotation_date)}
                      </td>
                      <td style={{ padding: '10px 14px' }}>{fmtAmt(q.service_total)}</td>
                      <td style={{ padding: '10px 14px' }}>{fmtAmt(q.spare_total)}</td>
                      <td style={{ padding: '10px 14px', fontWeight: 700, color: PRIMARY }}>
                        {fmtAmt(q.grand_total)}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ background: revSt.bg, color: revSt.color, padding: '3px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>
                          {revSt.label}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ background: clSt.bg, color: clSt.color, padding: '3px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>
                          {clSt.label}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`${basePath}/quotations/${q.id}`)
                          }}
                          className="btn-secondary"
                          style={{ padding: '4px 10px', fontSize: 11 }}
                        >
                          View Offer →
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

      {/* Create Quotation Modal */}
      {showCreateQuoteModal && (
        <CreateServiceQuoteModal
          open={showCreateQuoteModal}
          enquiry={enquiry}
          onClose={() => setShowCreateQuoteModal(false)}
          onSuccess={(newQuote) => {
            setShowCreateQuoteModal(false)
            fetchEnquiryDetail()
            if (newQuote?.id) {
              navigate(`${basePath}/quotations/${newQuote.id}`)
            }
          }}
          role={role}
        />
      )}
    </Page>
  )
}
