// src/pages/shared/field_service/ServiceDashboard.jsx
import React, { useState, useEffect } from 'react'
import { ChartCard, ChartEmpty, DonutRing, GradientBars, Legend, SERIES, inrShort } from '../../../components/charts'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmt,
  fmtDate,
  REGIONS,
  REGION_COLORS,
  TICKET_STATUS,
  PRIORITY_CONFIG,
  VISIT_STATUS,
} from './fieldServiceConstants'

export default function ServiceDashboard({ role = 'manager' }) {
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    activeContracts: 0,
    totalContractValue: 0,
    openTickets: 0,
    unassignedTickets: 0,
    slaBreachedTickets: 0,
    pendingVisits: 0,
    approvedVisitsCount: 0,
    unprofitableContracts: 0,
    regionLoads: {},
  })

  const [urgentTickets, setUrgentTickets] = useState([])
  const [pendingVisits, setPendingVisits] = useState([])
  const [profitabilityData, setProfitabilityData] = useState([])
  const [selectedRegion, setSelectedRegion] = useState('ALL')
  const [allTickets, setAllTickets] = useState([])
  const [allProfit, setAllProfit] = useState([])

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      const [contractsRes, ticketsRes, visitsRes, profitRes, engRes] = await Promise.all([
        api.get('/field-service/contracts/'),
        api.get('/field-service/tickets/'),
        api.get('/field-service/visits/'),
        api.get('/field-service/contracts/profitability-report/').catch(() => ({ data: [] })),
        api.get('/field-service/engineers/').catch(() => ({ data: [] })),
      ])

      const contracts = contractsRes.data?.results || contractsRes.data || []
      const tickets = ticketsRes.data?.results || ticketsRes.data || []
      const visits = visitsRes.data?.results || visitsRes.data || []
      const profitList = profitRes.data || []

      // Calculate stats
      const activeContracts = contracts.filter(c => c.status === 'ACTIVE')
      const totalContractValue = activeContracts.reduce((sum, c) => sum + parseFloat(c.contract_value || 0), 0)

      const openTicketsList = tickets.filter(t => !['RESOLVED', 'CLOSED', 'CANCELLED'].includes(t.status))
      const unassigned = openTicketsList.filter(t => !t.assigned_engineer)
      const slaBreached = openTicketsList.filter(t => t.is_sla_breached)

      const pendingVisitsList = visits.filter(v => v.status === 'SUBMITTED')
      const approvedVisitsList = visits.filter(v => v.status === 'APPROVED')

      const unprofitable = profitList.filter(p => p.margin_percent < 0)

      // Region distribution
      const rLoads = {}
      REGIONS.forEach(r => {
        rLoads[r] = openTicketsList.filter(t => (t.region || '').toUpperCase() === r).length
      })

      setStats({
        activeContracts: activeContracts.length,
        totalContractValue,
        openTickets: openTicketsList.length,
        unassignedTickets: unassigned.length,
        slaBreachedTickets: slaBreached.length,
        pendingVisits: pendingVisitsList.length,
        approvedVisitsCount: approvedVisitsList.length,
        unprofitableContracts: unprofitable.length,
        regionLoads: rLoads,
      })

      setUrgentTickets(openTicketsList.slice(0, 6))
      setPendingVisits(pendingVisitsList.slice(0, 6))
      setProfitabilityData(profitList.slice(0, 5))
      setAllTickets(tickets)
      setAllProfit(profitList)
    } catch (err) {
      console.error('Error fetching field service dashboard data:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleQuickApproveVisit = async (visitId) => {
    try {
      await api.post(`/field-service/visits/${visitId}/approve/`)
      fetchDashboardData()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to approve visit')
    }
  }

  const filteredTickets = selectedRegion === 'ALL'
    ? urgentTickets
    : urgentTickets.filter(t => (t.region || '').toUpperCase() === selectedRegion)

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b', minHeight: '100%' }}>
      {/* ── HERO BANNER ─────────────────────────────────────────────── */}
      <div
        style={{
          borderRadius: 14,
          padding: '28px 32px',
          color: '#fff',
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.92), rgba(18,44,65,0.78)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          boxShadow: '0 4px 20px rgba(18,44,65,0.15)',
          marginBottom: 24,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#93c5fd', marginBottom: 6 }}>
            Customer Support & Field Engineering
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
            Field Service Control Center
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: '#cbd5e1', maxWidth: 650 }}>
            Track client service commitments, assign engineers by region, review on-site visit logs, and audit real-time visit profitability.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button
            onClick={() => navigate(`${basePath}/tickets`)}
            style={{
              background: '#fff',
              color: PRIMARY,
              border: 'none',
              borderRadius: 8,
              padding: '10px 18px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            }}
          >
            + Dispatch Ticket
          </button>
          <button
            onClick={() => navigate(`${basePath}/visits`)}
            style={{
              background: 'rgba(255,255,255,0.12)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: 8,
              padding: '10px 18px',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Review Visits ({stats.pendingVisits})
          </button>
        </div>
      </div>

      {/* ── KPI STRIP ──────────────────────────────────────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ background: '#fff', padding: '18px 20px', borderRadius: 12, border: `1px solid ${BORDER}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Active Service Contracts</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>
            {loading ? '…' : stats.activeContracts}
          </div>
          <div style={{ fontSize: 12, color: '#0a9e6e', fontWeight: 600, marginTop: 4 }}>
            {fmtAmt(stats.totalContractValue)} committed
          </div>
        </div>

        <div style={{ background: '#fff', padding: '18px 20px', borderRadius: 12, border: `1px solid ${BORDER}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Open Service Tickets</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>
            {loading ? '…' : stats.openTickets}
          </div>
          <div style={{ fontSize: 12, color: stats.unassignedTickets > 0 ? '#dc2626' : '#64748b', fontWeight: 600, marginTop: 4 }}>
            {stats.unassignedTickets} unassigned to engineers
          </div>
        </div>

        <div style={{ background: '#fff', padding: '18px 20px', borderRadius: 12, border: `1px solid ${BORDER}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Pending Visit Approvals</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: stats.pendingVisits > 0 ? '#ea580c' : PRIMARY, marginTop: 4 }}>
            {loading ? '…' : stats.pendingVisits}
          </div>
          <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginTop: 4 }}>
            Awaiting manager sign-off
          </div>
        </div>

        <div style={{ background: '#fff', padding: '18px 20px', borderRadius: 12, border: `1px solid ${BORDER}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>SLA Alerts / Breaches</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: stats.slaBreachedTickets > 0 ? '#dc2626' : '#0a9e6e', marginTop: 4 }}>
            {loading ? '…' : stats.slaBreachedTickets}
          </div>
          <div style={{ fontSize: 12, color: stats.slaBreachedTickets > 0 ? '#dc2626' : '#0a9e6e', fontWeight: 600, marginTop: 4 }}>
            {stats.slaBreachedTickets > 0 ? 'Urgent attention required' : 'All SLAs within target'}
          </div>
        </div>

        <div style={{ background: '#fff', padding: '18px 20px', borderRadius: 12, border: `1px solid ${BORDER}`, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Profit Margin Red-Flags</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: stats.unprofitableContracts > 0 ? '#dc2626' : '#0a9e6e', marginTop: 4 }}>
            {loading ? '…' : stats.unprofitableContracts}
          </div>
          <div style={{ fontSize: 12, color: stats.unprofitableContracts > 0 ? '#dc2626' : '#0a9e6e', fontWeight: 600, marginTop: 4 }}>
            {stats.unprofitableContracts > 0 ? 'Contracts with negative margin' : 'Contracts profitable'}
          </div>
        </div>
      </div>

      {/* ── REGION ROUTING STRIP ────────────────────────────────────── */}
      <div
        style={{
          background: '#fff',
          borderRadius: 12,
          padding: '14px 20px',
          border: `1px solid ${BORDER}`,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 24,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700, color: PRIMARY, marginRight: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>🌐 Region Workload:</span>
        </div>

        <button
          onClick={() => setSelectedRegion('ALL')}
          style={{
            background: selectedRegion === 'ALL' ? PRIMARY : '#f1f5f9',
            color: selectedRegion === 'ALL' ? '#fff' : '#475569',
            border: 'none',
            borderRadius: 20,
            padding: '5px 14px',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          All Regions ({stats.openTickets})
        </button>

        {REGIONS.map(reg => {
          const count = stats.regionLoads[reg] || 0
          const rc = REGION_COLORS[reg]
          const isSelected = selectedRegion === reg
          return (
            <button
              key={reg}
              onClick={() => setSelectedRegion(reg)}
              style={{
                background: isSelected ? PRIMARY : rc.bg,
                color: isSelected ? '#fff' : rc.color,
                border: 'none',
                borderRadius: 20,
                padding: '5px 14px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>{rc.label}</span>
              <span
                style={{
                  background: isSelected ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.08)',
                  padding: '1px 6px',
                  borderRadius: 10,
                  fontSize: 11,
                }}
              >
                {count}
              </span>
            </button>
          )
        })}

        <div style={{ marginLeft: 'auto' }}>
          <button
            onClick={() => navigate(`${basePath}/engineers`)}
            style={{
              background: 'none',
              border: `1px solid ${BORDER}`,
              borderRadius: 6,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
              color: PRIMARY,
              cursor: 'pointer',
            }}
          >
            View Engineers Load Matrix →
          </button>
        </div>
      </div>


      {/* ── CHARTS: ticket status, open tickets by region, contract profitability ── */}
      {!loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18, marginBottom: 24 }}>
          <ChartCard title="Tickets by status" subtitle="All service tickets" onOpen={() => navigate(`${basePath}/tickets`)} openLabel="Open tickets">
            {allTickets.length === 0 ? <ChartEmpty height={190} text="No service tickets yet" /> : (() => {
              const by = {}
              allTickets.forEach(t => { const k = (t.status || 'OTHER').replaceAll('_', ' '); by[k] = (by[k] || 0) + 1 })
              return <DonutRing size={190} thickness={30} centerSub="tickets"
                items={Object.entries(by).sort((a, b) => b[1] - a[1]).map(([label, value], i) => ({ label, value, color: SERIES[i] || '#9CA3AF' }))} />
            })()}
          </ChartCard>
          <ChartCard title="Open tickets by region" subtitle="Where engineers are needed">
            {stats.openTickets === 0 ? <ChartEmpty height={190} text="No open tickets — all clear" /> : (
              <GradientBars height={210} data={REGIONS.map(r => ({ region: r, n: stats.regionLoads[r] || 0 }))} xKey="region"
                series={[{ key: 'n', label: 'Open tickets', color: SERIES[3] }]} />
            )}
          </ChartCard>
          <ChartCard title="Contract profitability" subtitle="Contract value vs cost so far"
            legend={allProfit.length ? <Legend items={[{ label: 'Value', color: SERIES[0] }, { label: 'Cost', color: SERIES[1] }]} /> : null}>
            {allProfit.length === 0 ? <ChartEmpty height={190} text="No contract costs recorded yet" /> : (
              <GradientBars horizontal height={Math.max(180, Math.min(allProfit.length, 6) * 52)} categoryWidth={120}
                data={allProfit.slice(0, 6).map(c => ({ name: c.contract_number || c.customer_name, value: Number(c.contract_value || 0), cost: Number(c.total_cost || 0) }))}
                xKey="name" valueFormat={v => `₹${inrShort(v)}`}
                series={[{ key: 'value', label: 'Value', color: SERIES[0] }, { key: 'cost', label: 'Cost', color: SERIES[1] }]} />
            )}
          </ChartCard>
        </div>
      )}

      {/* ── TWO-COLUMN GRID: TICKETS & PENDING VISITS ────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: 24, marginBottom: 24 }}>
        {/* Urgent Tickets Card */}
        <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
                Service Ticket Queue ({filteredTickets.length})
              </h2>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                {selectedRegion === 'ALL' ? 'Showing top urgent active tickets' : `Filtered by ${selectedRegion} region`}
              </span>
            </div>
            <button
              onClick={() => navigate(`${basePath}/tickets`)}
              style={{
                background: 'none',
                border: 'none',
                color: '#1a7fd4',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              View All Tickets →
            </button>
          </div>

          {filteredTickets.length === 0 ? (
            <div style={{ padding: '36px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
              No active tickets found for this selection.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${BORDER}`, textAlign: 'left', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                    <th style={{ padding: '8px 10px' }}>Ticket</th>
                    <th style={{ padding: '8px 10px' }}>Customer / Site</th>
                    <th style={{ padding: '8px 10px' }}>Priority</th>
                    <th style={{ padding: '8px 10px' }}>Engineer</th>
                    <th style={{ padding: '8px 10px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map(t => {
                    const prio = PRIORITY_CONFIG[t.priority] || PRIORITY_CONFIG.MEDIUM
                    return (
                      <tr
                        key={t.id}
                        style={{ borderBottom: `1px solid ${BORDER}`, cursor: 'pointer' }}
                        onClick={() => navigate(`${basePath}/tickets/${t.id}`)}
                      >
                        <td style={{ padding: '10px 10px', fontWeight: 600, color: PRIMARY }}>
                          {t.ticket_number}
                          {t.is_sla_breached && (
                            <span style={{ marginLeft: 6, color: '#dc2626', fontSize: 10, fontWeight: 700 }}>
                              OVERDUE
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '10px 10px' }}>
                          <div style={{ fontWeight: 600 }}>{t.customer_name || t.customer?.company_name || '—'}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{t.site_location || t.region || '—'}</div>
                        </td>
                        <td style={{ padding: '10px 10px' }}>
                          <span style={{ background: prio.bg, color: prio.color, padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
                            {prio.label}
                          </span>
                        </td>
                        <td style={{ padding: '10px 10px', color: t.assigned_engineer_name ? '#1e293b' : '#dc2626' }}>
                          {t.assigned_engineer_name || '⚠️ Unassigned'}
                        </td>
                        <td style={{ padding: '10px 10px' }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`${basePath}/tickets/${t.id}`)
                            }}
                            style={{
                              background: '#f1f5f9',
                              border: 'none',
                              borderRadius: 4,
                              padding: '4px 8px',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Details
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

        {/* Pending Visit Approvals Card */}
        <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
                Visits Awaiting Approval ({pendingVisits.length})
              </h2>
              <span style={{ fontSize: 12, color: '#64748b' }}>Field logs submitted by engineers requiring verification</span>
            </div>
            <button
              onClick={() => navigate(`${basePath}/visits`)}
              style={{
                background: 'none',
                border: 'none',
                color: '#1a7fd4',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              View All Visits →
            </button>
          </div>

          {pendingVisits.length === 0 ? (
            <div style={{ padding: '36px 0', textAlign: 'center', color: '#0a9e6e', fontSize: 13 }}>
              ✅ All submitted visit logs are reviewed and approved!
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${BORDER}`, textAlign: 'left', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                    <th style={{ padding: '8px 10px' }}>Visit #</th>
                    <th style={{ padding: '8px 10px' }}>Engineer</th>
                    <th style={{ padding: '8px 10px' }}>Effort</th>
                    <th style={{ padding: '8px 10px' }}>Actual Cost</th>
                    <th style={{ padding: '8px 10px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingVisits.map(v => (
                    <tr
                      key={v.id}
                      style={{ borderBottom: `1px solid ${BORDER}`, cursor: 'pointer' }}
                      onClick={() => navigate(`${basePath}/visits/${v.id}`)}
                    >
                      <td style={{ padding: '10px 10px', fontWeight: 600, color: PRIMARY }}>
                        {v.visit_number}
                        <div style={{ fontSize: 11, color: '#64748b' }}>{fmtDate(v.created_at)}</div>
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ fontWeight: 600 }}>{v.engineer_name || 'Engineer'}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Rating: {v.customer_rating ? `${v.customer_rating}★` : '—'}</div>
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <span style={{ fontWeight: 600 }}>{v.man_days_consumed} days</span>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{v.travel_hours || 0}h travel</div>
                      </td>
                      <td style={{ padding: '10px 10px', fontWeight: 600, color: '#1e293b' }}>
                        {fmtAmt(v.visit_cost || 0)}
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleQuickApproveVisit(v.id)
                            }}
                            style={{
                              background: '#e6fff5',
                              color: '#0a9e6e',
                              border: '1px solid #bbf7d0',
                              borderRadius: 4,
                              padding: '4px 8px',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Approve
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`${basePath}/visits/${v.id}`)
                            }}
                            style={{
                              background: '#f1f5f9',
                              border: 'none',
                              borderRadius: 4,
                              padding: '4px 8px',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Review
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── PROFITABILITY PREVIEW STRIP ────────────────────────────── */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
              Contract Profitability & Margin Watch
            </h2>
            <span style={{ fontSize: 12, color: '#64748b' }}>Comparison of sold service value against actual engineer & spares burn</span>
          </div>
          <button
            onClick={() => navigate(`${basePath}/profitability`)}
            style={{
              background: 'none',
              border: 'none',
              color: '#1a7fd4',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Full Profitability Analysis →
          </button>
        </div>

        {profitabilityData.length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            No profitability logs yet. They calculate automatically once service visits are approved.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: `2px solid ${BORDER}`, textAlign: 'left', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '8px 10px' }}>Contract</th>
                  <th style={{ padding: '8px 10px' }}>Customer</th>
                  <th style={{ padding: '8px 10px' }}>Sold Value</th>
                  <th style={{ padding: '8px 10px' }}>Actual Incurred Cost</th>
                  <th style={{ padding: '8px 10px' }}>Gross Margin %</th>
                  <th style={{ padding: '8px 10px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {profitabilityData.map((p, idx) => {
                  const isNegative = (p.margin_percent || 0) < 0
                  return (
                    <tr key={idx} style={{ borderBottom: `1px solid ${BORDER}` }}>
                      <td style={{ padding: '10px 10px', fontWeight: 600, color: PRIMARY }}>
                        {p.contract_number}
                      </td>
                      <td style={{ padding: '10px 10px' }}>{p.customer_name}</td>
                      <td style={{ padding: '10px 10px', fontWeight: 600 }}>{fmtAmt(p.contract_value)}</td>
                      <td style={{ padding: '10px 10px' }}>{fmtAmt(p.total_cost)}</td>
                      <td style={{ padding: '10px 10px' }}>
                        <span
                          style={{
                            background: isNegative ? '#fef2f2' : '#e6fff5',
                            color: isNegative ? '#dc2626' : '#0a9e6e',
                            padding: '3px 8px',
                            borderRadius: 12,
                            fontWeight: 700,
                            fontSize: 11,
                          }}
                        >
                          {p.margin_percent}% {isNegative ? '⚠️ RED-FLAG' : ''}
                        </span>
                      </td>
                      <td style={{ padding: '10px 10px' }}>
                        {p.is_overrun ? (
                          <span style={{ color: '#dc2626', fontWeight: 600, fontSize: 11 }}>
                            Man-Day Overrun
                          </span>
                        ) : (
                          <span style={{ color: '#0a9e6e', fontSize: 11 }}>Within Budget</span>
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
