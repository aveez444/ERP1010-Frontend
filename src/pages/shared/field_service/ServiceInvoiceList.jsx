// src/pages/shared/field_service/ServiceInvoiceList.jsx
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
  SERVICE_INVOICE_STATUS,
  SERVICE_INVOICE_TYPES,
} from './fieldServiceConstants'

export default function ServiceInvoiceList({ role = 'manager' }) {
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchInvoices()
  }, [statusFilter])

  const fetchInvoices = async () => {
    setLoading(true)
    try {
      const params = {}
      if (statusFilter !== 'ALL') params.status = statusFilter

      const res = await api.get('/field-service/invoices/', { params })
      const list = res.data?.results || res.data || []
      setInvoices(list)
    } catch (err) {
      console.error('Error fetching service invoices:', err)
    } finally {
      setLoading(false)
    }
  }

  const filtered = invoices.filter(item => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (item.invoice_number || '').toLowerCase().includes(q) ||
      (item.customer_name || '').toLowerCase().includes(q) ||
      (item.po_number || '').toLowerCase().includes(q) ||
      (item.soa_number || '').toLowerCase().includes(q) ||
      (item.contract_number || '').toLowerCase().includes(q) ||
      (item.visit_number || '').toLowerCase().includes(q)
    )
  })

  // KPIs
  const totalCount = invoices.length
  const draftCount = invoices.filter(i => i.status === 'DRAFT').length
  const confirmedCount = invoices.filter(i => i.status === 'CONFIRMED').length
  const totalBilledValue = invoices
    .filter(i => i.status === 'CONFIRMED')
    .reduce((acc, i) => acc + (parseFloat(i.grand_total) || 0), 0)
  const totalDraftValue = invoices
    .filter(i => i.status === 'DRAFT')
    .reduce((acc, i) => acc + (parseFloat(i.grand_total) || 0), 0)

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b' }}>
      <style>{`
        .filter-input {
          border: 1.5px solid ${BORDER};
          border-radius: 8px;
          padding: 8px 14px;
          font-size: 13px;
          font-family: ${FONT};
          width: 100%;
          background: #fff;
          color: #1e293b;
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s;
          box-sizing: border-box;
        }
        .filter-input:focus {
          border-color: ${PRIMARY};
          box-shadow: 0 0 0 3px rgba(18,44,65,0.08);
        }
        .filter-input::placeholder { color: #94a3b8; }
      `}</style>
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
            Customer Support & Field Service Billing
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
            Service Invoices & GST Billing
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 13, color: '#94a3b8' }}>
            Tax invoices generated for service contracts, commissioning milestones, and field engineering visits.
          </p>
        </div>

        <button
          onClick={() => navigate(`${basePath}/invoices/new`)}
          style={{
            background: '#fff',
            color: PRIMARY,
            border: 'none',
            padding: '11px 22px',
            borderRadius: 10,
            fontSize: 13.5,
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: FONT,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            transition: 'transform 0.15s ease',
          }}
          onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-1px)')}
          onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
        >
          <span style={{ fontSize: 16, fontWeight: 800 }}>+</span> Create Service Invoice
        </button>
      </div>

      {/* KPI Stats Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}`, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Confirmed Billed Value</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0a9e6e', marginTop: 6 }}>{fmtAmt(totalBilledValue)}</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>{confirmedCount} confirmed invoice{confirmedCount !== 1 ? 's' : ''}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}`, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Draft Pipeline</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#c8860a', marginTop: 6 }}>{fmtAmt(totalDraftValue)}</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>{draftCount} pending confirmation</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}`, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Invoices</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: PRIMARY, marginTop: 6 }}>{totalCount}</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>All records on file</div>
        </div>
      </div>

      {/* Main Table Card */}
      <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        {/* Controls: Tabs & Search */}
        <div style={{ padding: '16px 20px', borderBottom: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          {/* Status Tabs */}
          <div style={{ display: 'flex', gap: 6, background: '#f8fafc', padding: 4, borderRadius: 8, border: `1px solid ${BORDER}` }}>
            {['ALL', 'CONFIRMED', 'DRAFT', 'CANCELLED'].map(tab => {
              const active = statusFilter === tab
              return (
                <button
                  key={tab}
                  onClick={() => setStatusFilter(tab)}
                  style={{
                    background: active ? '#fff' : 'transparent',
                    color: active ? PRIMARY : '#64748b',
                    border: 'none',
                    borderRadius: 6,
                    padding: '6px 14px',
                    fontSize: 12.5,
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {tab === 'ALL' ? 'All Invoices' : (SERVICE_INVOICE_STATUS[tab]?.label || tab)}
                </button>
              )
            })}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', width: 290 }}>
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
              }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search invoice #, customer, PO, source..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="filter-input"
              style={{
                paddingLeft: 36,
                paddingRight: 32,
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: 16,
                  fontWeight: 700,
                  lineHeight: 1,
                  padding: 0,
                }}
                title="Clear search"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* Invoices Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}` }}>
                {['Invoice Number', 'Customer & Location', 'Billing Type', 'Source Ref', 'Taxable', 'GST', 'Grand Total', 'Status', 'Action'].map(h => (
                  <th
                    key={h}
                    style={{
                      padding: '12px 16px',
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#475569',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      textAlign: h === 'Taxable' || h === 'GST' || h === 'Grand Total' ? 'right' : 'left',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
                    Loading service invoices...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: 50, textAlign: 'center', color: '#64748b' }}>
                    <div style={{ fontWeight: 600, fontSize: 15, color: PRIMARY }}>No service invoices found</div>
                    <div style={{ fontSize: 13, marginTop: 4 }}>
                      {search ? 'Try clearing your search query.' : 'Generate your first service invoice from a Service OA, Contract, or Visit.'}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map(inv => {
                  const s = SERVICE_INVOICE_STATUS[inv.status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8', label: inv.status }
                  const t = SERVICE_INVOICE_TYPES[inv.invoice_type] || { label: inv.invoice_type, bg: '#f1f5f9', color: '#475569' }

                  // Source reference
                  let sourceRef = 'Direct'
                  if (inv.soa_number) sourceRef = `SOA: ${inv.soa_number}`
                  else if (inv.contract_number) sourceRef = `Contract: ${inv.contract_number}`
                  else if (inv.visit_number) sourceRef = `Visit: ${inv.visit_number}`

                  return (
                    <tr
                      key={inv.id}
                      onClick={() => navigate(`${basePath}/invoices/${inv.id}`)}
                      style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer', transition: 'background 0.15s ease' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                    >
                      <td style={{ padding: '13px 16px' }}>
                        <div style={{ fontWeight: 700, color: PRIMARY, fontSize: 13.5 }}>
                          {inv.invoice_number || 'SINV-(Draft)'}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                          {fmtDate(inv.invoice_date)}
                        </div>
                      </td>

                      <td style={{ padding: '13px 16px' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{inv.customer_name || '—'}</div>
                        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                          {inv.place_of_supply || inv.state_code || inv.bill_to?.city || '—'}
                        </div>
                      </td>

                      <td style={{ padding: '13px 16px' }}>
                        <span style={{ background: t.bg, color: t.color, padding: '3px 9px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
                          {t.label}
                        </span>
                      </td>

                      <td style={{ padding: '13px 16px' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#334155', background: '#f1f5f9', padding: '3px 8px', borderRadius: 4 }}>
                          {sourceRef}
                        </span>
                        {inv.po_number && (
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 3 }}>PO: {inv.po_number}</div>
                        )}
                      </td>

                      <td style={{ padding: '13px 16px', textAlign: 'right', fontWeight: 600, color: '#334155' }}>
                        {fmtAmt(inv.taxable_amount)}
                      </td>

                      <td style={{ padding: '13px 16px', textAlign: 'right', color: '#64748b' }}>
                        {fmtAmt(inv.tax_amount)}
                      </td>

                      <td style={{ padding: '13px 16px', textAlign: 'right', fontWeight: 800, color: PRIMARY, fontSize: 13.5 }}>
                        {fmtAmt(inv.grand_total)}
                      </td>

                      <td style={{ padding: '13px 16px' }}>
                        <span
                          style={{
                            background: s.bg,
                            color: s.color,
                            padding: '3px 10px',
                            borderRadius: 20,
                            fontSize: 11.5,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot }} />
                          {s.label}
                        </span>
                      </td>

                      <td style={{ padding: '13px 16px' }} onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => navigate(`${basePath}/invoices/${inv.id}`)}
                          style={{
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            borderRadius: 6,
                            padding: '5px 12px',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          View Details →
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
