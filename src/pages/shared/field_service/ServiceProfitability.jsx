// src/pages/shared/field_service/ServiceProfitability.jsx
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  REGIONS,
} from './fieldServiceConstants'

export default function ServiceProfitability({ role = 'manager' }) {
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedRegion, setSelectedRegion] = useState('')
  const [onlyNegative, setOnlyNegative] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchProfitability()
  }, [selectedRegion, onlyNegative])

  const fetchProfitability = async () => {
    setLoading(true)
    try {
      const params = {}
      if (selectedRegion) params.region = selectedRegion
      if (onlyNegative) params.margin_below = 0

      const res = await api.get('/field-service/contracts/profitability-report/', { params })
      const data = res.data || []
      setReports(data)
    } catch (err) {
      console.error('Error fetching profitability:', err)
    } finally {
      setLoading(false)
    }
  }

  // Aggregate totals
  const totalSold = reports.reduce((sum, r) => sum + parseFloat(r.contract_value || 0), 0)
  const totalCost = reports.reduce((sum, r) => sum + parseFloat(r.total_cost || 0), 0)
  const totalGrossProfit = totalSold - totalCost
  const avgMargin = totalSold > 0 ? Math.round((totalGrossProfit / totalSold) * 100) : 0
  const negativeCount = reports.filter(r => (r.margin_percent || 0) < 0).length

  const filtered = reports.filter(r => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (r.contract_number || '').toLowerCase().includes(q) ||
      (r.customer_name || '').toLowerCase().includes(q) ||
      (r.service_type || '').toLowerCase().includes(q)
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
          Financial Intelligence & Margin Audit
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
          Service Profitability & Costing Engine
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#cbd5e1' }}>
          Evaluate committed contract revenue against actual engineer man-day cost, site travel expenses, and consumed spares. Red-flags negative margins.
        </p>
      </div>

      {/* Aggregate KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div style={{ background: '#fff', padding: '18px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Total Committed Service Value</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>
            {fmtAmt(totalSold)}
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>From {reports.length} contracts</div>
        </div>

        <div style={{ background: '#fff', padding: '18px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Total Actual Incurred Cost</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#ea580c', marginTop: 4 }}>
            {fmtAmt(totalCost)}
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>Labor + Travel + Spares</div>
        </div>

        <div style={{ background: '#fff', padding: '18px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Net Gross Profit</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: totalGrossProfit < 0 ? '#dc2626' : '#0a9e6e', marginTop: 4 }}>
            {fmtAmt(totalGrossProfit)}
          </div>
          <div style={{ fontSize: 11, color: totalGrossProfit < 0 ? '#dc2626' : '#0a9e6e', fontWeight: 600, marginTop: 2 }}>
            Overall Margin: {avgMargin}%
          </div>
        </div>

        <div style={{ background: '#fff', padding: '18px 20px', borderRadius: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Unprofitable Contracts</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: negativeCount > 0 ? '#dc2626' : '#0a9e6e', marginTop: 4 }}>
            {negativeCount}
          </div>
          <div style={{ fontSize: 11, color: negativeCount > 0 ? '#dc2626' : '#0a9e6e', fontWeight: 600, marginTop: 2 }}>
            {negativeCount > 0 ? '⚠️ Action needed on negative margin' : 'All contracts profitable'}
          </div>
        </div>
      </div>

      {/* Main Card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
        {/* Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: '#dc2626', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={onlyNegative}
                onChange={e => setOnlyNegative(e.target.checked)}
              />
              <span>⚠️ Show Only Negative Margins (Red-Flags)</span>
            </label>

            <select
              value={selectedRegion}
              onChange={e => setSelectedRegion(e.target.value)}
              style={{
                padding: '6px 12px',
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
          </div>

          <input
            type="text"
            placeholder="Search contract / client..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              border: `1px solid ${BORDER}`,
              fontSize: 12,
              width: 250,
              outline: 'none',
            }}
          />
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b' }}>
            Calculating profitability...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
            No contract profitability records match selected filters.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#fff', textAlign: 'left', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 8px' }}>Contract #</th>
                  <th style={{ padding: '12px 14px' }}>Customer</th>
                  <th style={{ padding: '12px 14px' }}>Service Type</th>
                  <th style={{ padding: '12px 14px' }}>Sold Value</th>
                  <th style={{ padding: '12px 14px' }}>Man-Days Burn</th>
                  <th style={{ padding: '12px 14px' }}>Actual Incurred Cost</th>
                  <th style={{ padding: '12px 14px' }}>Gross Profit</th>
                  <th style={{ padding: '12px 14px' }}>Margin %</th>
                  <th style={{ padding: '12px 14px', borderRadius: '0 8px 8px 0' }}>Audit Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => {
                  const isNegative = (item.margin_percent || 0) < 0
                  return (
                    <tr
                      key={idx}
                      onClick={() => navigate(`${basePath}/contracts/${item.contract_id || item.id}`)}
                      style={{
                        borderBottom: `1px solid ${BORDER}`,
                        cursor: 'pointer',
                        background: isNegative ? 'rgba(254, 242, 242, 0.4)' : 'transparent',
                      }}
                    >
                      <td style={{ padding: '14px', fontWeight: 700, color: PRIMARY }}>
                        {item.contract_number}
                        <div style={{ fontSize: 11, color: '#64748b' }}>{item.total_visits || 0} visits completed</div>
                      </td>
                      <td style={{ padding: '14px', fontWeight: 600 }}>
                        {item.customer_name}
                      </td>
                      <td style={{ padding: '14px' }}>{item.service_type}</td>
                      <td style={{ padding: '14px', fontWeight: 700, color: PRIMARY }}>
                        {fmtAmt(item.contract_value)}
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ fontWeight: 600 }}>{item.man_days_consumed} / {item.man_days_sold} days</span>
                        {item.is_overrun && (
                          <div style={{ color: '#dc2626', fontSize: 10, fontWeight: 700 }}>
                            ⚠️ OVERRUN
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '14px', color: '#334155' }}>
                        {fmtAmt(item.total_cost)}
                      </td>
                      <td style={{ padding: '14px', fontWeight: 700, color: item.gross_profit < 0 ? '#dc2626' : '#0a9e6e' }}>
                        {fmtAmt(item.gross_profit)}
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span
                          style={{
                            background: isNegative ? '#fef2f2' : '#e6fff5',
                            color: isNegative ? '#dc2626' : '#0a9e6e',
                            padding: '4px 10px',
                            borderRadius: 16,
                            fontSize: 11,
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          {item.margin_percent}% {isNegative ? '⚠️ RED-FLAG' : ''}
                        </span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        {isNegative ? (
                          <span style={{ color: '#dc2626', fontWeight: 700, fontSize: 11 }}>
                            Negative Margin Alert
                          </span>
                        ) : item.is_overrun ? (
                          <span style={{ color: '#ea580c', fontWeight: 600, fontSize: 11 }}>
                            Effort Overrun
                          </span>
                        ) : (
                          <span style={{ color: '#0a9e6e', fontSize: 11 }}>
                            Profitable
                          </span>
                        )}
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
