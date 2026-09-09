// src/pages/shared/qc/QCAnalytics.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'

function StatCard({ label, value, subtext, highlight = false }) {
  return (
    <div style={{
      background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12,
      padding: '20px 22px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    }}>
      <p style={{ margin: 0, fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</p>
      <h2 style={{ margin: '6px 0 0', fontSize: 30, fontWeight: 700, color: highlight ? '#dc2626' : PRIMARY, letterSpacing: '-0.5px' }}>{value}</h2>
      {subtext && <p style={{ margin: '4px 0 0', fontSize: 11.5, color: highlight ? '#dc2626' : '#64748b', fontWeight: 500 }}>{subtext}</p>}
    </div>
  )
}
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  trendingUp: 'M23 6l-9.5 9.5-5-5L1 18M17 6h6v6',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  shieldCheck: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
}

const AGE_COLORS = ['#22c55e', '#eab308', '#f97316', '#ef4444']

export default function QCAnalytics({ role = 'manager' }) {
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filters
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [qcType, setQcType] = useState('')

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = {}
      if (dateFrom) params.date_from = dateFrom
      if (dateTo) params.date_to = dateTo
      if (qcType) params.qc_type = qcType

      const res = await api.get('/qc/analytics/', { params })
      setData(res.data)
    } catch (err) {
      console.error('Failed to load QC analytics:', err)
      setError(err.response?.data?.detail || 'Failed to load analytics data.')
    } finally {
      setLoading(false)
    }
  }, [dateFrom, dateTo, qcType])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  const vendorList = data?.rejection_rate_by_vendor || []
  const itemList = data?.failure_rate_by_item || []
  const ncrAgeing = data?.ncr_ageing || { buckets: {}, details: [] }
  const throughput = data?.qc_throughput || []

  // Compute summary stats
  const totalThroughput = throughput.reduce((acc, w) => acc + (w.total || 0), 0)
  const totalPassed = throughput.reduce((acc, w) => acc + (w.passed || 0), 0)
  const totalFailed = throughput.reduce((acc, w) => acc + (w.failed || 0), 0)
  const passRate = totalThroughput > 0 ? ((totalPassed / totalThroughput) * 100).toFixed(1) : '100'

  const totalOpenNCRs = (ncrAgeing.buckets['0_7_days'] || 0) +
    (ncrAgeing.buckets['8_30_days'] || 0) +
    (ncrAgeing.buckets['31_60_days'] || 0) +
    (ncrAgeing.buckets['over_60_days'] || 0)

  // Pie chart data for NCR ageing
  const pieData = [
    { name: '0 - 7 Days', value: ncrAgeing.buckets['0_7_days'] || 0 },
    { name: '8 - 30 Days', value: ncrAgeing.buckets['8_30_days'] || 0 },
    { name: '31 - 60 Days', value: ncrAgeing.buckets['31_60_days'] || 0 },
    { name: '> 60 Days', value: ncrAgeing.buckets['over_60_days'] || 0 },
  ].filter((d) => d.value > 0)

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── BANNER ── */}
        <div style={{
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.86), rgba(11,30,45,0.55)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: 16,
          padding: '28px 32px 105px',
          position: 'relative',
          marginBottom: 72,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.65)', margin: '0 0 6px', textTransform: 'uppercase' }}>
                Quality Intelligence
              </p>
              <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                Quality Control Analytics
              </h1>
              <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, margin: '6px 0 0' }}>
                Executive metrics on vendor rejection rates, defect frequencies, NCR resolution aging, and weekly throughput
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={fetchAnalytics}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  padding: '10px 18px',
                  borderRadius: 9,
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                  color: '#fff',
                  fontFamily: FONT,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  backdropFilter: 'blur(4px)',
                }}
              >
                <Icon d={ic.refresh} size={14} color="#fff" /> Refresh Data
              </button>
              <button
                onClick={() => navigate(`/${role}/qc/inspections`)}
                style={{
                  background: '#fff',
                  border: 'none',
                  padding: '10px 22px',
                  borderRadius: 9,
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  color: PRIMARY,
                  fontFamily: FONT,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Icon d={ic.shieldCheck} size={15} color={PRIMARY} /> QC Inspections
              </button>
            </div>
          </div>

          {/* ── STAT CARDS ── */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 16,
            position: 'absolute',
            bottom: -50,
            left: 32,
            right: 32,
          }}>
            <StatCard
              label="8-Week Total Inspected"
              value={totalThroughput}
              subtext={`${totalPassed} Passed / ${totalFailed} Failed`}
            />
            <StatCard
              label="Overall Quality Pass Rate"
              value={`${passRate}%`}
              subtext="Across all completed lots"
            />
            <StatCard
              label="Open NCR Backlog"
              value={totalOpenNCRs}
              subtext={`${ncrAgeing.buckets['over_60_days'] || 0} aging >60 days`}
              highlight={totalOpenNCRs > 0}
            />
            <StatCard
              label="Tracked Suppliers"
              value={vendorList.length}
              subtext="With inward QC history"
            />
          </div>
        </div>

      {/* ── FILTER BAR ── */}
      <div
        style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          padding: '14px 18px',
          marginBottom: 20,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>Filter By:</span>

        <select
          value={qcType}
          onChange={(e) => setQcType(e.target.value)}
          style={{
            padding: '8px 12px',
            border: `1px solid ${BORDER}`,
            borderRadius: 8,
            fontSize: 13,
            fontFamily: FONT,
            background: '#fff',
            outline: 'none',
          }}
        >
          <option value="">All QC Stages</option>
          <option value="INWARD">Inward (GRN)</option>
          <option value="IN_PROCESS">In-Process</option>
          <option value="FINAL">Final</option>
          <option value="RETURN">Customer Return</option>
        </select>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12, color: '#64748b' }}>From:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            style={{ padding: '7px 10px', border: `1px solid ${BORDER}`, borderRadius: 8, fontSize: 12.5 }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12, color: '#64748b' }}>To:</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            style={{ padding: '7px 10px', border: `1px solid ${BORDER}`, borderRadius: 8, fontSize: 12.5 }}
          />
        </div>

        {(dateFrom || dateTo || qcType) && (
          <button
            onClick={() => {
              setDateFrom('')
              setDateTo('')
              setQcType('')
            }}
            style={{
              background: '#f1f5f9',
              border: 'none',
              padding: '7px 12px',
              borderRadius: 7,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              color: '#475569',
            }}
          >
            Reset
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: '#64748b' }}>
          <Icon d={ic.refresh} size={30} color="#94a3b8" />
          <p style={{ marginTop: 12, fontSize: 14 }}>Calculating QC metrics...</p>
        </div>
      ) : error ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#dc2626' }}>
          <p style={{ fontWeight: 600 }}>{error}</p>
        </div>
      ) : (
        <>


          {/* ── ROW 1: THROUGHPUT CHART + NCR AGEING ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(440px, 1fr))', gap: 20, marginBottom: 22 }}>
            {/* Weekly Throughput */}
            <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '20px 22px' }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
                Weekly QC Throughput (Last 8 Weeks)
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: 12.5, color: '#64748b' }}>
                Completed inspections breakdown (Passed vs Failed)
              </p>

              {throughput.length === 0 ? (
                <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  No throughput data recorded for this timeframe.
                </div>
              ) : (
                <div style={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={throughput} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis
                        dataKey="week_start"
                        tickFormatter={(d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '')}
                        fontSize={11}
                      />
                      <YAxis fontSize={11} allowDecimals={false} />
                      <Tooltip />
                      <Legend verticalAlign="top" height={36} />
                      <Bar dataKey="passed" name="Passed" fill="#16a34a" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="failed" name="Failed" fill="#dc2626" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* NCR Ageing */}
            <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '20px 22px' }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
                Open NCR Ageing Breakdown
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: 12.5, color: '#64748b' }}>
                Distribution of unresolved defects by days open
              </p>

              {pieData.length === 0 ? (
                <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  Zero active NCR backlog! All defect reports closed.
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', height: 260 }}>
                  <div style={{ width: '55%', height: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          innerRadius={45}
                          paddingAngle={3}
                        >
                          {pieData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={AGE_COLORS[index % AGE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div style={{ width: '45%', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, background: AGE_COLORS[0] }} /> 0 - 7 Days
                      </span>
                      <strong>{ncrAgeing.buckets['0_7_days'] || 0}</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, background: AGE_COLORS[1] }} /> 8 - 30 Days
                      </span>
                      <strong>{ncrAgeing.buckets['8_30_days'] || 0}</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, background: AGE_COLORS[2] }} /> 31 - 60 Days
                      </span>
                      <strong>{ncrAgeing.buckets['31_60_days'] || 0}</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, background: AGE_COLORS[3] }} /> Over 60 Days
                      </span>
                      <strong style={{ color: '#dc2626' }}>{ncrAgeing.buckets['over_60_days'] || 0}</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── ROW 2: VENDOR REJECTION TABLE + ITEM FAILURE TABLE ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(440px, 1fr))', gap: 20 }}>
            {/* Vendor Performance */}
            <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '20px 22px' }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
                Vendor Rejection Rates (Inward QC)
              </h3>
              <p style={{ margin: '0 0 14px', fontSize: 12.5, color: '#64748b' }}>
                Suppliers ranked by defect rejection percentage
              </p>

              {vendorList.length === 0 ? (
                <p style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center', padding: '30px 0' }}>
                  No inward inspection history available.
                </p>
              ) : (
                <div style={{ overflowX: 'auto', maxHeight: 280, overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}` }}>
                        <th style={{ padding: '8px 10px', fontWeight: 600, color: '#475569' }}>Vendor Name</th>
                        <th style={{ padding: '8px 10px', fontWeight: 600, color: '#475569', textAlign: 'center' }}>Total</th>
                        <th style={{ padding: '8px 10px', fontWeight: 600, color: '#475569', textAlign: 'center' }}>Failed</th>
                        <th style={{ padding: '8px 10px', fontWeight: 600, color: '#475569', textAlign: 'right' }}>Rejection Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vendorList.map((v, i) => (
                        <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                          <td style={{ padding: '10px 10px' }}>
                            <strong style={{ color: PRIMARY }}>{v.vendor_name}</strong>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{v.vendor_code}</div>
                          </td>
                          <td style={{ padding: '10px 10px', textAlign: 'center' }}>{v.total}</td>
                          <td style={{ padding: '10px 10px', textAlign: 'center', color: v.failed > 0 ? '#dc2626' : '#0a9e6e', fontWeight: 600 }}>
                            {v.failed}
                          </td>
                          <td style={{ padding: '10px 10px', textAlign: 'right' }}>
                            <span
                              style={{
                                color: v.rejection_rate_pct > 15 ? '#dc2626' : v.rejection_rate_pct > 5 ? '#ea580c' : '#0a9e6e',
                                fontWeight: 700,
                              }}
                            >
                              {v.rejection_rate_pct}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Item Failure Rate */}
            <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: '20px 22px' }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
                High-Defect Items
              </h3>
              <p style={{ margin: '0 0 14px', fontSize: 12.5, color: '#64748b' }}>
                Items with the highest failure rates across all inspections
              </p>

              {itemList.length === 0 ? (
                <p style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center', padding: '30px 0' }}>
                  No item failure records found.
                </p>
              ) : (
                <div style={{ overflowX: 'auto', maxHeight: 280, overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}` }}>
                        <th style={{ padding: '8px 10px', fontWeight: 600, color: '#475569' }}>Item Code / Name</th>
                        <th style={{ padding: '8px 10px', fontWeight: 600, color: '#475569', textAlign: 'center' }}>Total</th>
                        <th style={{ padding: '8px 10px', fontWeight: 600, color: '#475569', textAlign: 'center' }}>Failed</th>
                        <th style={{ padding: '8px 10px', fontWeight: 600, color: '#475569', textAlign: 'right' }}>Failure Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itemList.map((it, i) => (
                        <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                          <td style={{ padding: '10px 10px' }}>
                            <strong style={{ color: PRIMARY }}>{it.item_code}</strong>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{it.item_name}</div>
                          </td>
                          <td style={{ padding: '10px 10px', textAlign: 'center' }}>{it.total}</td>
                          <td style={{ padding: '10px 10px', textAlign: 'center', color: it.failed > 0 ? '#dc2626' : '#0a9e6e', fontWeight: 600 }}>
                            {it.failed}
                          </td>
                          <td style={{ padding: '10px 10px', textAlign: 'right' }}>
                            <span
                              style={{
                                color: it.failure_rate_pct > 15 ? '#dc2626' : it.failure_rate_pct > 5 ? '#ea580c' : '#0a9e6e',
                                fontWeight: 700,
                              }}
                            >
                              {it.failure_rate_pct}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
      </div>
    </div>
  )
}

