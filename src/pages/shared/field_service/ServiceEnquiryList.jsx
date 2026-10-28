// src/pages/shared/field_service/ServiceEnquiryList.jsx
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import CustomerSearchSelect from './CustomerSearchSelect'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
  SERVICE_ENQUIRY_STATUS,
  SERVICE_ENQUIRY_ORIGIN,
  SERVICE_TYPES,
  REGIONS,
} from './fieldServiceConstants'
import CreateServiceQuoteModal from './CreateServiceQuoteModal'

export default function ServiceEnquiryList({ role = 'manager' }) {
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [enquiries, setEnquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [originFilter, setOriginFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  // New Enquiry Modal State
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedEnquiryForQuote, setSelectedEnquiryForQuote] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    customer: '',
    subject: '',
    service_type: 'AMC',
    origin: 'DIRECT',
    region: 'WEST',
    site_city: '',
    site_address: '',
    poc_name: '',
    poc_email: '',
    poc_phone: '',
    estimated_value: '',
    scope_of_work: '',
    notes: '',
  })

  useEffect(() => {
    fetchEnquiries()
  }, [statusFilter, originFilter])

  const fetchEnquiries = async () => {
    setLoading(true)
    try {
      const params = {}
      if (statusFilter !== 'ALL') params.status = statusFilter
      if (originFilter !== 'ALL') params.origin = originFilter

      const res = await api.get('/field-service/enquiries/', { params })
      const list = res.data?.results || res.data || []
      setEnquiries(list)
    } catch (err) {
      console.error('Error fetching service enquiries:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateEnquiry = async (e) => {
    e.preventDefault()
    if (!form.customer) {
      return alert('Please select a customer')
    }
    if (!form.subject.trim()) {
      return alert('Please enter enquiry subject / scope summary')
    }

    setSubmitting(true)
    try {
      const payload = {
        ...form,
        estimated_value: form.estimated_value ? parseFloat(form.estimated_value) : null,
      }
      const res = await api.post('/field-service/enquiries/', payload)
      setShowCreateModal(false)
      fetchEnquiries()
      alert('Service Enquiry created successfully!')
      if (res.data?.id) {
        navigate(`${basePath}/enquiries/${res.data.id}`)
      }
    } catch (err) {
      alert(err.response?.data?.error || err.response?.data?.detail || 'Failed to create enquiry')
    } finally {
      setSubmitting(false)
    }
  }

  // Filter local search
  const filtered = enquiries.filter(item => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (item.enquiry_number || '').toLowerCase().includes(q) ||
      (item.customer_name || '').toLowerCase().includes(q) ||
      (item.subject || '').toLowerCase().includes(q) ||
      (item.site_city || '').toLowerCase().includes(q)
    )
  })

  // KPI Calculations
  const totalCount = enquiries.length
  const newCount = enquiries.filter(e => e.status === 'NEW').length
  const quotedCount = enquiries.filter(e => e.status === 'QUOTED').length
  const poCount = enquiries.filter(e => e.status === 'PO_RECEIVED').length
  const visitReqCount = enquiries.filter(e => e.origin === 'VISIT_REQUIREMENT').length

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
            Commercial Pipeline & Service RFQs
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
            Dedicated Service Enquiries
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 13, color: '#94a3b8' }}>
            Manage direct inquiries, AMC renewal solicitations, and billable on-site spares flagged by engineers.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          style={{
            background: '#fff',
            color: PRIMARY,
            border: 'none',
            borderRadius: 8,
            padding: '10px 20px',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span style={{ fontSize: 16 }}>+</span> New Service Enquiry
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Enquiries</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{totalCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>New (Unquoted)</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{newCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Quoted / Review</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{quotedCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>PO Received / Won</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{poCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>From On-Site Visits</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{visitReqCount}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '14px 20px', marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginRight: 4 }}>Status:</span>
          {['ALL', 'NEW', 'QUOTED', 'UNDER_REVIEW', 'PO_RECEIVED', 'CLOSED'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                border: 'none',
                background: statusFilter === st ? PRIMARY : '#f1f5f9',
                color: statusFilter === st ? '#fff' : '#475569',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {st === 'ALL' ? 'All Statuses' : SERVICE_ENQUIRY_STATUS[st]?.label || st}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={originFilter}
            onChange={e => setOriginFilter(e.target.value)}
            style={{ padding: '7px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12, background: '#fff', color: PRIMARY, fontWeight: 600 }}
          >
            <option value="ALL">All Origins</option>
            <option value="DIRECT">Direct Request</option>
            <option value="VISIT_REQUIREMENT">From On-Site Visit</option>
            <option value="CONTRACT_RENEWAL">AMC Renewal</option>
          </select>

          <input
            type="text"
            placeholder="Search enquiries by #, customer, subject..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ padding: '7px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12, width: 260 }}
          />
        </div>
      </div>

      {/* Table Section */}
      <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#64748b', fontSize: 13 }}>Loading service enquiries...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            No service enquiries found matching your filter criteria.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '13px 16px', borderRadius: '8px 0 0 0', fontWeight: 600 }}>Enquiry #</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Date</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Customer</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Subject / Scope</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Origin</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Est. Value</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '13px 16px', textAlign: 'right', borderRadius: '0 8px 0 0', fontWeight: 600 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(enq => {
                  const st = SERVICE_ENQUIRY_STATUS[enq.status] || { bg: '#f1f5f9', color: '#475569', label: enq.status }
                  const originCfg = SERVICE_ENQUIRY_ORIGIN[enq.origin] || { label: enq.origin, bg: '#f1f5f9', color: '#475569' }

                  return (
                    <tr
                      key={enq.id}
                      onClick={() => navigate(`${basePath}/enquiries/${enq.id}`)}
                      style={{ borderBottom: `1px solid ${BORDER}`, cursor: 'pointer', transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                    >
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: PRIMARY }}>
                        {enq.enquiry_number}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {fmtDate(enq.enquiry_date)}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 600, color: PRIMARY }}>{enq.customer_name || '—'}</div>
                        {enq.site_city && <span style={{ fontSize: 11, color: '#64748b' }}>{enq.site_city}</span>}
                      </td>
                      <td style={{ padding: '12px 16px', maxWidth: 260 }}>
                        <div style={{ fontWeight: 500, color: '#334155' }}>{enq.subject}</div>
                        <span style={{ fontSize: 11, color: '#64748b' }}>{enq.service_type_display}</span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            background: originCfg.bg,
                            color: originCfg.color,
                            padding: '3px 8px',
                            borderRadius: 10,
                            fontWeight: 700,
                            fontSize: 10,
                            display: 'inline-block',
                          }}
                        >
                          {originCfg.label}
                        </span>
                        {enq.linked_visit_number && (
                          <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>
                            Visit: {enq.linked_visit_number}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                        {enq.estimated_value ? fmtAmt(enq.estimated_value) : '—'}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            background: st.bg,
                            color: st.color,
                            padding: '3px 10px',
                            borderRadius: 14,
                            fontWeight: 700,
                            fontSize: 11,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center' }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`${basePath}/enquiries/${enq.id}`)
                            }}
                            style={{
                              background: '#f1f5f9',
                              border: `1px solid ${BORDER}`,
                              borderRadius: 6,
                              padding: '5px 10px',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                              color: PRIMARY,
                            }}
                          >
                            View
                          </button>

                          {enq.status === 'QUOTED' || (enq.quotations_count && enq.quotations_count > 0) ? (
                            <button
                              disabled
                              style={{
                                background: '#e2e8f0',
                                border: '1px solid #cbd5e1',
                                borderRadius: 6,
                                padding: '5px 12px',
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: 'not-allowed',
                                color: '#64748b',
                                whiteSpace: 'nowrap',
                              }}
                              title="Quotation already generated for this enquiry"
                            >
                              ✓ Quoted
                            </button>
                          ) : ['NEW', 'UNDER_REVIEW'].includes(enq.status) ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedEnquiryForQuote(enq)
                              }}
                              style={{
                                background: PRIMARY,
                                border: 'none',
                                borderRadius: 6,
                                padding: '5px 12px',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                                color: '#fff',
                                whiteSpace: 'nowrap',
                                transition: 'background 0.15s',
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.background = '#1a3f5c')}
                              onMouseLeave={(e) => (e.currentTarget.style.background = PRIMARY)}
                            >
                              Generate Quote
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: New Service Enquiry */}
      {showCreateModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 26, width: 620, maxWidth: '94%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: PRIMARY }}>Create Service Enquiry</h3>
                <span style={{ fontSize: 12, color: '#64748b' }}>Commercial service quotation request</span>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#64748b' }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateEnquiry}>
              {/* Customer Selector */}
              <div style={{ marginBottom: 14 }}>
                <CustomerSearchSelect
                  value={form.customer}
                  onChange={(custId, customer) => {
                    setForm({
                      ...form,
                      customer: custId,
                      site_city: customer?.city || form.site_city,
                      site_address: customer?.address || form.site_address,
                      poc_name: customer?.contact_person || form.poc_name,
                      poc_email: customer?.email || form.poc_email,
                      poc_phone: customer?.phone || form.poc_phone,
                    })
                  }}
                  required
                />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Subject / Scope Summary *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Annual Calibration & Maintenance for CEMS Analyzers"
                  value={form.subject}
                  onChange={e => setForm({ ...form, subject: e.target.value })}
                  style={{ width: '100%', padding: 9, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Service Type</label>
                  <select
                    value={form.service_type}
                    onChange={e => setForm({ ...form, service_type: e.target.value })}
                    style={{ width: '100%', padding: 9, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                  >
                    {Object.entries(SERVICE_TYPES).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Origin</label>
                  <select
                    value={form.origin}
                    onChange={e => setForm({ ...form, origin: e.target.value })}
                    style={{ width: '100%', padding: 9, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                  >
                    <option value="DIRECT">Direct Request</option>
                    <option value="CONTRACT_RENEWAL">AMC Renewal</option>
                    <option value="VISIT_REQUIREMENT">From Field Visit</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Region</label>
                  <select
                    value={form.region}
                    onChange={e => setForm({ ...form, region: e.target.value })}
                    style={{ width: '100%', padding: 9, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                  >
                    {REGIONS.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Site City</label>
                  <input
                    type="text"
                    placeholder="e.g. Bharuch"
                    value={form.site_city}
                    onChange={e => setForm({ ...form, site_city: e.target.value })}
                    style={{ width: '100%', padding: 9, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {/* Contact Person Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Contact Person</label>
                  <input
                    type="text"
                    placeholder="Name"
                    value={form.poc_name}
                    onChange={e => setForm({ ...form, poc_name: e.target.value })}
                    style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12, boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Email</label>
                  <input
                    type="email"
                    placeholder="email@company.com"
                    value={form.poc_email}
                    onChange={e => setForm({ ...form, poc_email: e.target.value })}
                    style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12, boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Phone</label>
                  <input
                    type="text"
                    placeholder="+91 9876543210"
                    value={form.poc_phone}
                    onChange={e => setForm({ ...form, poc_phone: e.target.value })}
                    style={{ width: '100%', padding: 8, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12, boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Estimated Value (₹)</label>
                <input
                  type="number"
                  placeholder="e.g. 150000"
                  value={form.estimated_value}
                  onChange={e => setForm({ ...form, estimated_value: e.target.value })}
                  style={{ width: '100%', padding: 9, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Scope of Work / Technical Specifications</label>
                <textarea
                  rows={3}
                  placeholder="Describe calibration scopes, analyzer models, or spares needed..."
                  value={form.scope_of_work}
                  onChange={e => setForm({ ...form, scope_of_work: e.target.value })}
                  style={{ width: '100%', padding: 9, borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowCreateModal(false)}
                  style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 20px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  {submitting ? 'Creating...' : 'Create Enquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Quotation Modal */}
      {selectedEnquiryForQuote && (
        <CreateServiceQuoteModal
          open={!!selectedEnquiryForQuote}
          enquiry={selectedEnquiryForQuote}
          onClose={() => setSelectedEnquiryForQuote(null)}
          onSuccess={(newQuote) => {
            setSelectedEnquiryForQuote(null)
            fetchEnquiries()
            if (newQuote?.id) {
              navigate(`${basePath}/quotations/${newQuote.id}`)
            }
          }}
          role={role}
        />
      )}
    </div>
  )
}
