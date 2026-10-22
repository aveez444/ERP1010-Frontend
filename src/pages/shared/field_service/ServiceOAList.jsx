// src/pages/shared/field_service/ServiceOAList.jsx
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
  SERVICE_OA_STATUS,
} from './fieldServiceConstants'

export default function ServiceOAList({ role = 'manager' }) {
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchOrders()
  }, [statusFilter])

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const params = {}
      if (statusFilter !== 'ALL') params.status = statusFilter

      const res = await api.get('/field-service/oa/', { params })
      const list = res.data?.results || res.data || []
      setOrders(list)
    } catch (err) {
      console.error('Error fetching service order acknowledgements:', err)
    } finally {
      setLoading(false)
    }
  }

  const filtered = orders.filter(item => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (item.soa_number || '').toLowerCase().includes(q) ||
      (item.customer_name || '').toLowerCase().includes(q) ||
      (item.quotation_number || '').toLowerCase().includes(q) ||
      (item.po_number || '').toLowerCase().includes(q)
    )
  })

  // KPIs
  const totalCount = orders.length
  const pendingCount = orders.filter(o => o.status === 'PENDING').length
  const confirmedCount = orders.filter(o => o.status === 'CONFIRMED').length
  const totalConfirmedValue = orders
    .filter(o => o.status === 'CONFIRMED')
    .reduce((acc, o) => acc + (parseFloat(o.grand_total) || 0), 0)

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
            Order Acknowledgement & Commercial Contracting
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
            Dedicated Service Order Acknowledgements (SOA)
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 13, color: '#94a3b8' }}>
            Confirmed commercial bookings with dual execution: Spawns active Service Contracts while routing spares to logistics.
          </p>
        </div>

        <button
          onClick={() => navigate(`${basePath}/quotations`)}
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
          View Accepted Quotations →
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total Service SOAs</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{totalCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Pending Review</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{pendingCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Confirmed (Live Contracts)</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>{confirmedCount}</div>
        </div>

        <div style={{ background: '#fff', padding: '16px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Active Booked Value</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: PRIMARY, marginTop: 6 }}>{fmtAmt(totalConfirmedValue)}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '14px 20px', marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginRight: 4 }}>Status:</span>
          {['ALL', 'PENDING', 'CONFIRMED', 'CANCELLED'].map(st => (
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
              {st === 'ALL' ? 'All' : SERVICE_OA_STATUS[st]?.label || st}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Search by SOA #, customer, PO #..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ padding: '7px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12, width: 260 }}
        />
      </div>

      {/* Table Section */}
      <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#64748b', fontSize: 13 }}>Loading Service Order Acknowledgements...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            No Service Order Acknowledgements found.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '13px 16px', borderRadius: '8px 0 0 0', fontWeight: 600 }}>SOA #</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Date</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Customer</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>PO Number</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Quotation #</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Value (₹)</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '13px 16px', fontWeight: 600 }}>Contracts Spawned</th>
                  <th style={{ padding: '13px 16px', textAlign: 'right', borderRadius: '0 8px 0 0', fontWeight: 600 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(soa => {
                  const st = SERVICE_OA_STATUS[soa.status] || { label: soa.status, bg: '#f1f5f9', color: '#475569' }

                  return (
                    <tr
                      key={soa.id}
                      onClick={() => navigate(`${basePath}/soa/${soa.id}`)}
                      style={{ borderBottom: `1px solid ${BORDER}`, cursor: 'pointer', transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                    >
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: PRIMARY }}>
                        {soa.soa_number}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {fmtDate(soa.created_at)}
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: 600, color: PRIMARY }}>
                        {soa.customer_name || '—'}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#334155' }}>
                        {soa.po_number || '—'}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`${basePath}/quotations/${soa.quotation_id || soa.quotation}`)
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
                          {soa.quotation_number}
                        </button>
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: PRIMARY }}>
                        {fmtAmt(soa.grand_total)}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ background: st.bg, color: st.color, padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 700 }}>
                          {st.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {soa.contracts_count > 0 ? (
                          <span style={{ background: '#e6fff5', color: '#0a9e6e', padding: '3px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>
                            {soa.contracts_count} Active Contracts
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: 12 }}>Pending Confirmation</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`${basePath}/soa/${soa.id}`)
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
                          View SOA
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
