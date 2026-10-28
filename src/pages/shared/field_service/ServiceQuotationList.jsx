// src/pages/shared/field_service/ServiceQuotationList.jsx
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
  SERVICE_QUOTATION_REVIEW_STATUS,
  SERVICE_QUOTATION_CLIENT_STATUS,
} from './fieldServiceConstants'

export default function ServiceQuotationList({ role = 'manager' }) {
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [quotations, setQuotations] = useState([])
  const [loading, setLoading] = useState(true)
  const [reviewFilter, setReviewFilter] = useState('ALL')
  const [clientFilter, setClientFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchQuotations()
  }, [reviewFilter, clientFilter])

  const fetchQuotations = async () => {
    setLoading(true)
    try {
      const params = {}
      if (reviewFilter !== 'ALL') params.review_status = reviewFilter
      if (clientFilter !== 'ALL') params.client_status = clientFilter

      const res = await api.get('/field-service/quotations/', { params })
      const list = res.data?.results || res.data || []
      setQuotations(list)
    } catch (err) {
      console.error('Error fetching service quotations:', err)
    } finally {
      setLoading(false)
    }
  }

  const filtered = quotations.filter(q => {
    if (!search) return true
    const s = search.toLowerCase()
    return (
      (q.quotation_number || '').toLowerCase().includes(s) ||
      (q.customer_name || '').toLowerCase().includes(s) ||
      (q.enquiry_number || '').toLowerCase().includes(s) ||
      (q.po_number || '').toLowerCase().includes(s)
    )
  })

  // KPIs
  const totalCount = quotations.length
  const underReviewCount = quotations.filter(q => q.review_status === 'UNDER_REVIEW').length
  const approvedCount = quotations.filter(q => q.review_status === 'APPROVED').length
  const acceptedCount = quotations.filter(q => q.client_status === 'ACCEPTED').length
  const pipelineValue = quotations.reduce((acc, q) => acc + (parseFloat(q.grand_total) || 0), 0)

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b' }}>
      {/* Header Banner */}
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
            Commercial Proposals & Tenders
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
            Dedicated Service Quotations
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 13, color: '#94a3b8' }}>
            Multi-line quotes supporting both service man-days and spare parts in a unified commercial offer.
          </p>
        </div>

        <button
          onClick={() => navigate(`${basePath}/enquiries`)}
          style={{
            background: '#fff',
            color: PRIMARY,
            border: 'none',
            borderRadius: 10,
            padding: '11px 22px',
            fontSize: 13.5,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            fontFamily: FONT,
          }}
        >
          Select Enquiry to Quote →
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Quotations</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{totalCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Under Review</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{underReviewCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Approved by Mgr</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{approvedCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Accepted by Client</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{acceptedCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Pipeline Value</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: PRIMARY, marginTop: 6 }}>{fmtAmt(pipelineValue)}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '14px 20px', marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginRight: 4 }}>Internal Review:</span>
          {['ALL', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'].map(st => (
            <button
              key={st}
              onClick={() => setReviewFilter(st)}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                border: 'none',
                background: reviewFilter === st ? PRIMARY : '#f1f5f9',
                color: reviewFilter === st ? '#fff' : '#475569',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {st === 'ALL' ? 'All' : SERVICE_QUOTATION_REVIEW_STATUS[st]?.label || st}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={clientFilter}
            onChange={e => setClientFilter(e.target.value)}
            style={{ padding: '7px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12, background: '#fff', color: PRIMARY, fontWeight: 600 }}
          >
            <option value="ALL">All Client Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="SENT">Sent to Customer</option>
            <option value="UNDER_NEGOTIATION">Under Negotiation</option>
            <option value="ACCEPTED">Accepted by Client</option>
            <option value="REJECTED_BY_CLIENT">Rejected by Client</option>
          </select>

          <input
            type="text"
            placeholder="Search quotations by #, customer, enquiry..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ padding: '7px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12, width: 260 }}
          />
        </div>
      </div>

      {/* Table Section */}
      <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#64748b', fontSize: 13 }}>Loading quotations...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            No service quotations found matching criteria.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '13px 16px', borderRadius: '8px 0 0 0', fontWeight: 600 }}>Quotation #</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Date</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Customer</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Enquiry #</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Services</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Spares</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Grand Total</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Review Status</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Client Status</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Order Ack (SOA)</th>
                  <th style={{ padding: '13px 16px', textAlign: 'right', borderRadius: '0 8px 0 0', fontWeight: 600 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(q => {
                  const revSt = SERVICE_QUOTATION_REVIEW_STATUS[q.review_status] || { label: q.review_status, bg: '#f1f5f9', color: '#475569' }
                  const clSt = SERVICE_QUOTATION_CLIENT_STATUS[q.client_status] || { label: q.client_status, bg: '#f1f5f9', color: '#475569' }

                  return (
                    <tr
                      key={q.id}
                      onClick={() => navigate(`${basePath}/quotations/${q.id}`)}
                      style={{ borderBottom: `1px solid ${BORDER}`, cursor: 'pointer', transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                    >
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: PRIMARY }}>
                        {q.quotation_number}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {fmtDate(q.quotation_date)}
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: 600, color: PRIMARY }}>
                        {q.customer_name || '—'}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`${basePath}/enquiries/${q.enquiry}`)
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#2563eb',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                            padding: 0,
                            textDecoration: 'underline',
                          }}
                        >
                          {q.enquiry_number}
                        </button>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#334155' }}>
                        {fmtAmt(q.service_total)}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#334155' }}>
                        {fmtAmt(q.spare_total)}
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: 800, color: PRIMARY }}>
                        {fmtAmt(q.grand_total)}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ background: revSt.bg, color: revSt.color, padding: '3px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>
                          {revSt.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ background: clSt.bg, color: clSt.color, padding: '3px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>
                          {clSt.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {q.soa_id ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`${basePath}/soa/${q.soa_id}`)
                            }}
                            style={{
                              background: '#e6fff5',
                              border: '1px solid #a7f3d0',
                              color: '#0a9e6e',
                              borderRadius: 6,
                              padding: '3px 8px',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {q.soa_number || 'SOA'}
                          </button>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: 12 }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`${basePath}/quotations/${q.id}`)
                          }}
                          style={{
                            background: '#f1f5f9',
                            border: `1px solid ${BORDER}`,
                            borderRadius: 6,
                            padding: '5px 12px',
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: 'pointer',
                            color: PRIMARY,
                          }}
                        >
                          View Quote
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
    </div>
  )
}
