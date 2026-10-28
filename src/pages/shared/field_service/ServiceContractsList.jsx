// src/pages/shared/field_service/ServiceContractsList.jsx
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
  REGIONS,
  CONTRACT_STATUS,
  SERVICE_TYPES,
} from './fieldServiceConstants'

export default function ServiceContractsList({ role = 'manager' }) {
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [contracts, setContracts] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('')
  const [selectedRegion, setSelectedRegion] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchContracts()
  }, [activeTab, selectedRegion])

  const fetchContracts = async () => {
    setLoading(true)
    try {
      const params = {}
      if (activeTab) params.status = activeTab
      if (selectedRegion) params.region = selectedRegion

      const res = await api.get('/field-service/contracts/', { params })
      const data = res.data?.results || res.data || []
      setContracts(data)
    } catch (err) {
      console.error('Error fetching service contracts:', err)
    } finally {
      setLoading(false)
    }
  }

  const filtered = contracts.filter(c => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (c.contract_number || '').toLowerCase().includes(q) ||
      (c.customer_name || '').toLowerCase().includes(q) ||
      (c.service_type || '').toLowerCase().includes(q)
    )
  })

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b' }}>
      {/* Banner */}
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
          Service Entitlements & Commitments
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
          Service Contracts
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#cbd5e1' }}>
          Auto-spawned claim tickets from sales orders tracking committed man-days, contract terms, covered analyzer tags, and consumption progress.
        </p>
      </div>

      {/* Main card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
        {/* Top Controls: Tabs + Search + Region */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { key: '', label: 'All Contracts' },
              { key: 'ACTIVE', label: 'Active' },
              { key: 'EXHAUSTED', label: 'Exhausted' },
              { key: 'EXPIRED', label: 'Expired' },
            ].map(tab => {
              const active = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    background: active ? PRIMARY : '#f1f5f9',
                    color: active ? '#fff' : '#475569',
                    border: 'none',
                    borderRadius: 20,
                    padding: '6px 14px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {/* Region select */}
            <select
              value={selectedRegion}
              onChange={e => setSelectedRegion(e.target.value)}
              style={{
                padding: '7px 12px',
                borderRadius: 8,
                border: `1px solid ${BORDER}`,
                fontSize: 12,
                color: '#334155',
                background: '#fff',
                outline: 'none',
              }}
            >
              <option value="">All Regions</option>
              {REGIONS.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            {/* Search */}
            <input
              type="text"
              placeholder="Search contract / customer..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                border: `1px solid ${BORDER}`,
                fontSize: 12,
                width: 220,
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b' }}>
            Loading service contracts...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
            No service contracts match the selected criteria.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#fff', textAlign: 'left', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 8px' }}>Contract #</th>
                  <th style={{ padding: '12px 14px' }}>Customer</th>
                  <th style={{ padding: '12px 14px' }}>Service Type</th>
                  <th style={{ padding: '12px 14px' }}>Value</th>
                  <th style={{ padding: '12px 14px', minWidth: 160 }}>Man-Days Burn</th>
                  <th style={{ padding: '12px 14px' }}>Remaining</th>
                  <th style={{ padding: '12px 14px' }}>Region</th>
                  <th style={{ padding: '12px 14px', borderRadius: '0 8px 8px 0' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => {
                  const st = CONTRACT_STATUS[c.status] || CONTRACT_STATUS.ACTIVE
                  const sold = parseFloat(c.total_man_days_sold || 0)
                  const used = parseFloat(c.man_days_consumed || 0)
                  const remaining = sold - used
                  const percent = sold > 0 ? Math.min(100, Math.round((used / sold) * 100)) : 0
                  const isOverrun = used > sold

                  return (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`${basePath}/contracts/${c.id}`)}
                      style={{
                        borderBottom: `1px solid ${BORDER}`,
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '14px', fontWeight: 700, color: PRIMARY }}>
                        {c.contract_number}
                        {c.order_number && (
                          <div style={{ fontSize: 11, color: '#64748b', fontWeight: 400 }}>
                            Order: {c.order_number}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 600 }}>{c.customer_name || '—'}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{c.customer_code}</div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ fontWeight: 600, color: '#1e293b' }}>
                          {SERVICE_TYPES[c.service_type] || c.service_type}
                        </span>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Unit: {c.billing_unit}</div>
                      </td>
                      <td style={{ padding: '14px', fontWeight: 700, color: '#0f172a' }}>
                        {fmtAmt(c.contract_value)}
                      </td>
                      <td style={{ padding: '14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 600, marginBottom: 4 }}>
                          <span>{used} / {sold} days</span>
                          <span style={{ color: isOverrun ? '#dc2626' : '#64748b' }}>{percent}%</span>
                        </div>
                        <div style={{ height: 6, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${percent}%`,
                              height: '100%',
                              background: isOverrun ? '#dc2626' : percent > 85 ? '#ea580c' : '#0a9e6e',
                              borderRadius: 4,
                            }}
                          />
                        </div>
                      </td>
                      <td style={{ padding: '14px', fontWeight: 700, color: remaining < 0 ? '#dc2626' : '#0a9e6e' }}>
                        {remaining} days
                        {isOverrun && (
                          <div style={{ color: '#dc2626', fontSize: 10, fontWeight: 700 }}>
                            OVERRUN
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                          {c.region || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span
                          style={{
                            background: st.bg,
                            color: st.color,
                            padding: '4px 10px',
                            borderRadius: 16,
                            fontSize: 11,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />
                          {st.label}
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
    </div>
  )
}
