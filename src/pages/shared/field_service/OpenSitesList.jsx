// src/pages/shared/field_service/OpenSitesList.jsx
import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtDate,
  REGIONS,
  REGION_COLORS,
  SKILL_LEVELS,
} from './fieldServiceConstants'
import CustomerSearchSelect from './CustomerSearchSelect'

const STATUS_CONFIG = {
  OPEN: { label: 'Open (Awaiting Visit)', bg: '#fef3c7', color: '#92400e', dot: '#d97706', border: '#fde68a' },
  TICKET_RAISED: { label: 'Ticket Raised', bg: '#e0f2fe', color: '#0369a1', dot: '#0284c7', border: '#bae6fd' },
  CLOSED: { label: 'Closed', bg: '#f1f5f9', color: '#475569', dot: '#94a3b8', border: '#e2e8f0' },
}

const INITIAL_CREATE_FORM = {
  customer: '',
  site_name: '',
  site_address: '',
  site_city: '',
  region: 'WEST',
  contact_person: '',
  contact_phone: '',
  contact_email: '',
  target_visit_date: '',
  equipment_lines: '',
  notes: '',
}

export default function OpenSitesList({ role = 'manager' }) {
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [sites, setSites] = useState([])
  const [activeTab, setActiveTab] = useState('ALL')
  const [regionFilter, setRegionFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  // Create site modal state
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [creatingSite, setCreatingSite] = useState(false)
  const [createForm, setCreateForm] = useState(INITIAL_CREATE_FORM)

  const handleOpenCreateModal = () => {
    setCreateForm({ ...INITIAL_CREATE_FORM })
    setShowCreateModal(true)
  }

  const handleCloseCreateModal = () => {
    setShowCreateModal(false)
    setCreateForm({ ...INITIAL_CREATE_FORM })
  }

  // Raise ticket modal state
  const [raiseTicketModalSite, setRaiseTicketModalSite] = useState(null)
  const [ticketType, setTicketType] = useState('INSTALLATION')
  const [ticketPriority, setTicketPriority] = useState('MEDIUM')
  const [assignedEngineer, setAssignedEngineer] = useState('')
  const [secondaryEngineers, setSecondaryEngineers] = useState([])
  const [ticketDescription, setTicketDescription] = useState('')
  const [slaDeadline, setSlaDeadline] = useState('')
  const [engineersList, setEngineersList] = useState([])
  const [submittingTicket, setSubmittingTicket] = useState(false)

  const handleCreateSite = async (e) => {
    e.preventDefault()
    if (!createForm.customer) {
      alert('Please select a customer')
      return
    }
    setCreatingSite(true)
    try {
      let prods = []
      if (createForm.equipment_lines.trim()) {
        const lines = createForm.equipment_lines.split('\n').filter(Boolean)
        prods = lines.map(line => ({
          description: line.trim(),
          quantity: 1,
          unit: 'SET',
          dispatch_date: new Date().toISOString().split('T')[0],
        }))
      }

      await api.post('/field-service/open-sites/', {
        customer: createForm.customer,
        site_name: createForm.site_name || undefined,
        site_address: createForm.site_address || 'Client Site Location',
        site_city: createForm.site_city,
        region: createForm.region,
        contact_person: createForm.contact_person,
        contact_phone: createForm.contact_phone,
        contact_email: createForm.contact_email,
        target_visit_date: createForm.target_visit_date || undefined,
        products_summary: prods,
        notes: createForm.notes,
      })

      handleCloseCreateModal()
      fetchOpenSites()
    } catch (err) {
      console.error(err)
      alert(err.response?.data?.message || err.response?.data?.detail || 'Failed to register site')
    } finally {
      setCreatingSite(false)
    }
  }

  // Fetch Open Sites
  const fetchOpenSites = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get('/field-service/open-sites/')
      const data = Array.isArray(res.data) ? res.data : (res.data?.results || [])
      setSites(data)
    } catch (err) {
      console.error('Failed to load open sites:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch available engineers for ticket assignment
  const fetchEngineers = useCallback(async () => {
    try {
      const res = await api.get('/field-service/engineers/')
      const data = Array.isArray(res.data) ? res.data : (res.data?.results || [])
      setEngineersList(data)
    } catch (err) {
      console.error('Failed to load engineers:', err)
    }
  }, [])

  useEffect(() => {
    fetchOpenSites()
    fetchEngineers()
  }, [fetchOpenSites, fetchEngineers])

  const counts = useMemo(() => {
    return {
      ALL: sites.length,
      OPEN: sites.filter(s => s.status === 'OPEN').length,
      TICKET_RAISED: sites.filter(s => s.status === 'TICKET_RAISED').length,
      CLOSED: sites.filter(s => s.status === 'CLOSED').length,
    }
  }, [sites])

  const filteredSites = useMemo(() => {
    return sites.filter(s => {
      if (activeTab !== 'ALL' && s.status !== activeTab) return false
      if (regionFilter !== 'ALL' && s.region !== regionFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchNum = s.site_number?.toLowerCase().includes(q)
        const matchName = s.site_name?.toLowerCase().includes(q)
        const matchCust = s.customer_name?.toLowerCase().includes(q)
        const matchCity = s.site_city?.toLowerCase().includes(q)
        const matchAddr = s.site_address?.toLowerCase().includes(q)
        return matchNum || matchName || matchCust || matchCity || matchAddr
      }
      return true
    })
  }, [sites, activeTab, regionFilter, search])

  // Open Raise Ticket Modal
  const handleOpenRaiseTicket = (site) => {
    setRaiseTicketModalSite(site)
    setTicketType('INSTALLATION')
    setTicketPriority('MEDIUM')
    setAssignedEngineer('')
    setSecondaryEngineers([])
    setSlaDeadline(site.target_visit_date || '')
    setTicketDescription(
      `On-site Installation & Commissioning for site ${site.site_number} (${site.customer_name}). ` +
      `Delivered items: ${(site.products_summary || []).length} equipment package(s).`
    )
  }

  const handleConfirmRaiseTicket = async (e) => {
    e.preventDefault()
    if (!raiseTicketModalSite) return
    setSubmittingTicket(true)
    try {
      const res = await api.post(`/field-service/open-sites/${raiseTicketModalSite.id}/raise-ticket/`, {
        ticket_type: ticketType,
        priority: ticketPriority,
        assigned_engineer: assignedEngineer || undefined,
        secondary_engineers: secondaryEngineers,
        problem_description: ticketDescription,
        sla_deadline: slaDeadline || undefined,
      })

      const tktNumber = res.data?.ticket?.ticket_number || 'New Ticket'
      alert(`Service Ticket ${tktNumber} raised successfully! Site status updated to Ticket Raised.`)
      setRaiseTicketModalSite(null)
      fetchOpenSites()
    } catch (err) {
      console.error(err)
      alert(err.response?.data?.message || err.response?.data?.detail || 'Failed to raise service ticket')
    } finally {
      setSubmittingTicket(false)
    }
  }

  // Check if date is overdue
  const checkOverdue = (targetDate, status) => {
    if (!targetDate || status === 'CLOSED') return false
    const target = new Date(targetDate)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return target < today
  }

  const statCards = [
    {
      label: 'Total Open Sites',
      value: counts.ALL,
      tabKey: 'ALL',
      iconBg: '#1e88e515',
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1e88e5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      ),
    },
    {
      label: 'Awaiting Visit',
      value: counts.OPEN,
      tabKey: 'OPEN',
      iconBg: '#d9770615',
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
    {
      label: 'Ticket Raised',
      value: counts.TICKET_RAISED,
      tabKey: 'TICKET_RAISED',
      iconBg: '#0284c715',
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      ),
    },
    {
      label: 'Closed / Handed Over',
      value: counts.CLOSED,
      tabKey: 'CLOSED',
      iconBg: '#16a34a15',
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      ),
    },
  ]

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh', padding: '0 0 40px' }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }

        .site-row {
          transition: background 0.15s ease;
          cursor: pointer;
        }
        .site-row:hover td {
          background: #f4f7fb !important;
        }

        .filter-input {
          border: 1.5px solid ${BORDER};
          border-radius: 8px;
          padding: 9px 14px;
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

        .btn-outline {
          border: 1.5px solid ${BORDER};
          background: #fff;
          color: #374151;
          padding: 8px 16px;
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
        }
        .btn-outline:hover {
          background: #f1f5f9;
          border-color: #cbd5e1;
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
          transition: background 0.15s;
          white-space: nowrap;
        }
        .btn-primary:hover {
          background: #1a3f5c;
        }

        .stat-card {
          transition: transform .2s, box-shadow .2s;
        }
        .stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 28px rgba(0,0,0,.12) !important;
        }

        thead.sales-thead th {
          background: ${PRIMARY};
          color: #e2e8f0;
          font-size: 11.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 13px 16px;
          text-align: left;
          white-space: nowrap;
          border-right: 1px solid rgba(255,255,255,0.07);
        }
        thead.sales-thead th:first-child { border-radius: 8px 0 0 0; }
        thead.sales-thead th:last-child { border-radius: 0 8px 0 0; border-right: none; }

        tbody.sales-tbody td {
          padding: 13px 16px;
          font-size: 13px;
          color: #374151;
          border-bottom: 1px solid #f1f5f9;
          white-space: nowrap;
        }
        tbody.sales-tbody tr:last-child td {
          border-bottom: none;
        }
      `}</style>

      {/* ── SALES & MARKETING SIGNATURE BANNER ── */}
      <div style={{
        backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.88), rgba(18,44,65,0.72)), url(${banner})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        borderRadius: 16,
        padding: '28px 32px 110px',
        position: 'relative',
        marginBottom: 72,
        boxShadow: '0 4px 20px rgba(18,44,65,0.15)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#93c5fd', marginBottom: 4 }}>
              Customer Support & Field Service Execution
            </div>
            <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
              Site Tracking & Commissioning ({filteredSites.length})
            </h1>
            <p style={{ margin: '6px 0 0', color: '#cbd5e1', fontSize: 13.5 }}>
              Active customer sites where equipment was dispatched and awaits on-site engineering visits.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={handleOpenCreateModal}
              style={{
                background: '#fff',
                border: 'none',
                color: PRIMARY,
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
              }}
            >
              + Register Open Site
            </button>
            <button
              onClick={() => navigate(`/${role}/field-service/tickets`)}
              style={{
                background: 'rgba(255,255,255,0.12)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.25)',
                padding: '11px 18px',
                borderRadius: 10,
                fontSize: 13.5,
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: FONT,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              View Service Tickets →
            </button>
          </div>
        </div>

        {/* ── FLOATING STAT CARDS (SALES & MARKETING PATTERN) ── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 14,
          position: 'absolute',
          bottom: -52,
          left: 32,
          right: 32,
        }}>
          {statCards.map((s, i) => (
            <div
              key={i}
              className="stat-card"
              onClick={() => setActiveTab(s.tabKey)}
              style={{
                background: '#fff',
                border: `1px solid ${BORDER}`,
                borderRadius: 12,
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                boxShadow: '0 4px 20px rgba(0,0,0,.09)',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#6b7280' }}>{s.label}</span>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: s.iconBg || '#1e88e515',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {s.icon}
                </div>
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.02em', lineHeight: 1 }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── TABLE CARD CONTAINER ── */}
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px' }}>
        <div style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 14,
          padding: '24px 24px 20px',
          boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
        }}>

          {/* ── TOP CONTROLS & FILTER BAR ── */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 20,
          }}>
            {/* Status Tabs */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'ALL', label: 'All Sites', count: counts.ALL },
                { id: 'OPEN', label: 'Awaiting Visit', count: counts.OPEN },
                { id: 'TICKET_RAISED', label: 'Ticket Raised', count: counts.TICKET_RAISED },
                { id: 'CLOSED', label: 'Closed', count: counts.CLOSED },
              ].map(tab => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 8,
                      border: 'none',
                      background: isActive ? PRIMARY : 'transparent',
                      color: isActive ? '#fff' : '#475569',
                      fontSize: 12.5,
                      fontWeight: isActive ? 700 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span>{tab.label}</span>
                    <span style={{
                      fontSize: 11,
                      background: isActive ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                      color: isActive ? '#fff' : '#475569',
                      padding: '1px 6px',
                      borderRadius: 99,
                      fontWeight: 700,
                    }}>
                      {tab.count}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Region Dropdown & Search Input */}
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={regionFilter}
                onChange={e => setRegionFilter(e.target.value)}
                className="filter-input"
                style={{ width: 160 }}
              >
                <option value="ALL">All Regions</option>
                <option value="NORTH">North Region</option>
                <option value="SOUTH">South Region</option>
                <option value="EAST">East Region</option>
                <option value="WEST">West Region</option>
                <option value="CENTRAL">Central Region</option>
              </select>

              <div style={{ position: 'relative', width: 280 }}>
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search site #, customer, city..."
                  className="filter-input"
                  style={{ paddingRight: 32 }}
                />
                {search && (
                  <button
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
                      fontSize: 15,
                      fontWeight: 700,
                    }}
                    title="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ── TABLE VIEW ── */}
          {loading ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
              Loading open sites records...
            </div>
          ) : filteredSites.length === 0 ? (
            <div style={{ padding: 56, textAlign: 'center', color: '#64748b' }}>
              <div style={{ fontWeight: 600, color: PRIMARY, fontSize: 16 }}>No open sites found</div>
              <div style={{ fontSize: 13, marginTop: 4, marginBottom: 16 }}>
                {search ? 'Try clearing your search query' : 'When dispatches require on-site visits, active sites appear here automatically, or you can register one manually.'}
              </div>
              {!search && (
                <button
                  onClick={handleOpenCreateModal}
                  className="btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, margin: '0 auto' }}
                >
                  + Register First Open Site
                </button>
              )}
            </div>
          ) : (
            <div style={{ overflowX: 'auto', borderRadius: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead className="sales-thead">
                  <tr>
                    <th>Site Number</th>
                    <th>Customer & Plant</th>
                    <th>Location & Region</th>
                    <th>Dispatched Equipment</th>
                    <th>Target Visit Date</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody className="sales-tbody">
                  {filteredSites.map((site, idx) => {
                    const st = STATUS_CONFIG[site.status] || STATUS_CONFIG.OPEN
                    const productsCount = (site.products_summary || []).length
                    const dispatchesCount = site.dispatches_count || (site.dispatches || []).length || 1
                    const rc = REGION_COLORS[site.region] || { bg: '#f1f5f9', color: '#475569', label: site.region }
                    const isOverdue = checkOverdue(site.target_visit_date, site.status)

                    return (
                      <tr
                        key={site.id || idx}
                        className="site-row"
                        onClick={() => navigate(`/${role}/field-service/open-sites/${site.id}`)}
                      >
                        {/* 1. Site Number */}
                        <td>
                          <span style={{
                            display: 'inline-block',
                            fontWeight: 700,
                            fontFamily: 'monospace',
                            color: PRIMARY,
                            background: '#f1f5f9',
                            border: `1px solid ${BORDER}`,
                            padding: '4px 10px',
                            borderRadius: 6,
                            fontSize: 12.5,
                          }}>
                            {site.site_number}
                          </span>
                        </td>

                        {/* 2. Customer & Plant */}
                        <td>
                          <div style={{ fontWeight: 700, color: PRIMARY, fontSize: 13.5 }}>
                            {site.customer_name || '—'}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                            {site.site_name || 'Client Plant Site'}
                          </div>
                        </td>

                        {/* 3. Location & Region Badge */}
                        <td>
                          <div style={{ fontWeight: 500, color: '#334155', fontSize: 13 }}>
                            {site.site_city || '—'}
                          </div>
                          <span style={{
                            display: 'inline-block',
                            marginTop: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            color: rc.color,
                            background: rc.bg,
                            padding: '2px 8px',
                            borderRadius: 4,
                          }}>
                            {site.region_display || rc.label || site.region}
                          </span>
                        </td>

                        {/* 4. Dispatched Equipment */}
                        <td>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            background: '#e0f2fe',
                            color: '#0369a1',
                            fontSize: 12,
                            fontWeight: 600,
                            padding: '3px 10px',
                            borderRadius: 99,
                          }}>
                            {dispatchesCount} Dispatch{dispatchesCount !== 1 ? 'es' : ''} • {productsCount} Item{productsCount !== 1 ? 's' : ''}
                          </span>
                        </td>

                        {/* 5. Target Visit Date */}
                        <td>
                          {site.target_visit_date ? (
                            isOverdue ? (
                              <span style={{
                                display: 'inline-block',
                                background: '#fef2f2',
                                color: '#dc2626',
                                border: '1px solid #fecaca',
                                padding: '3px 9px',
                                borderRadius: 99,
                                fontSize: 11.5,
                                fontWeight: 700,
                              }}>
                                {fmtDate(site.target_visit_date)} (Overdue)
                              </span>
                            ) : (
                              <span style={{ fontWeight: 600, color: '#334155', fontSize: 13 }}>
                                {fmtDate(site.target_visit_date)}
                              </span>
                            )
                          ) : (
                            <span style={{ color: '#94a3b8', fontSize: 12.5 }}>Awaiting readiness</span>
                          )}
                        </td>

                        {/* 6. Status Badge */}
                        <td>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            background: st.bg,
                            color: st.color,
                            border: `1px solid ${st.border}`,
                            padding: '4px 12px',
                            borderRadius: 20,
                            fontSize: 11.5,
                            fontWeight: 700,
                          }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />
                            {st.label}
                          </span>
                        </td>

                        {/* 7. Actions Column */}
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>
                            {site.status === 'OPEN' && (
                              <button
                                className="btn-primary"
                                onClick={e => {
                                  e.stopPropagation()
                                  handleOpenRaiseTicket(site)
                                }}
                                style={{ padding: '6px 14px', fontSize: 12 }}
                              >
                                + Raise Ticket
                              </button>
                            )}

                            <button
                              className="btn-outline"
                              onClick={e => {
                                e.stopPropagation()
                                navigate(`/${role}/field-service/open-sites/${site.id}`)
                              }}
                              style={{ padding: '6px 12px', fontSize: 12 }}
                            >
                              View Details →
                            </button>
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
      </div>

      {/* ── RAISE SERVICE TICKET MODAL ── */}
      {raiseTicketModalSite && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16,
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 14,
            width: '100%',
            maxWidth: 540,
            padding: 24,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 18, color: PRIMARY, fontWeight: 700 }}>
              Raise Commissioning Field Service Ticket
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              Site: <strong>{raiseTicketModalSite.site_number}</strong> • Customer: <strong>{raiseTicketModalSite.customer_name}</strong>
            </p>

            <form onSubmit={handleConfirmRaiseTicket}>
              <div style={{ display: 'grid', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Ticket Type *
                    </label>
                    <select
                      value={ticketType}
                      onChange={e => setTicketType(e.target.value)}
                      className="filter-input"
                    >
                      <option value="INSTALLATION">Installation & Commissioning</option>
                      <option value="CALIBRATION">Calibration Visit</option>
                      <option value="PREVENTIVE_AMC">Preventive AMC Visit</option>
                      <option value="WARRANTY">Warranty Service</option>
                      <option value="GENERAL">General Service Request</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Priority *
                    </label>
                    <select
                      value={ticketPriority}
                      onChange={e => setTicketPriority(e.target.value)}
                      className="filter-input"
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="CRITICAL">Critical</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Lead Field Engineer
                    </label>
                    <select
                      value={assignedEngineer}
                      onChange={e => {
                        const newId = e.target.value
                        setAssignedEngineer(newId)
                        setSecondaryEngineers(prev => prev.filter(x => String(x) !== String(newId)))
                      }}
                      className="filter-input"
                    >
                      <option value="">-- Assign Later --</option>
                      {engineersList.map(eng => {
                        const userId = eng.user || eng.user_detail?.id || eng.id
                        const name = eng.user_detail?.full_name || eng.username || `Engineer #${userId}`
                        const skill = SKILL_LEVELS[eng.skill_level]?.label || eng.skill_level || ''
                        return (
                          <option key={eng.id} value={userId}>
                            {name} ({skill})
                          </option>
                        )
                      })}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      SLA Target Date
                    </label>
                    <input
                      type="date"
                      value={slaDeadline}
                      onChange={e => setSlaDeadline(e.target.value)}
                      className="filter-input"
                    />
                  </div>
                </div>

                {/* Supporting Engineers (Secondary) */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b' }}>
                      Supporting Team Members (Optional)
                    </label>
                    <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                      {secondaryEngineers.length} selected
                    </span>
                  </div>
                  <div style={{ maxHeight: 120, overflowY: 'auto', border: `1px solid ${BORDER}`, borderRadius: 6, padding: '6px 10px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {engineersList
                      .filter(eng => String(eng.user || eng.user_detail?.id || eng.id) !== String(assignedEngineer))
                      .map(eng => {
                        const userId = eng.user || eng.user_detail?.id || eng.id
                        const isChecked = secondaryEngineers.some(x => String(x) === String(userId))
                        const name = eng.user_detail?.full_name || eng.username || `Engineer #${userId}`
                        const skill = SKILL_LEVELS[eng.skill_level]?.label || eng.skill_level || ''
                        return (
                          <label
                            key={eng.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              fontSize: 12,
                              cursor: 'pointer',
                              padding: '3px 6px',
                              borderRadius: 4,
                              background: isChecked ? '#eff6ff' : '#fff',
                              border: `1px solid ${isChecked ? '#bfdbfe' : '#e2e8f0'}`,
                              color: isChecked ? '#1d4ed8' : '#334155',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={e => {
                                if (e.target.checked) {
                                  setSecondaryEngineers(prev => [...prev, userId])
                                } else {
                                  setSecondaryEngineers(prev => prev.filter(x => String(x) !== String(userId)))
                                }
                              }}
                            />
                            <span style={{ fontWeight: isChecked ? 600 : 400 }}>{name}</span>
                            <span style={{ fontSize: 11, color: '#64748b', marginLeft: 'auto' }}>
                              {eng.primary_region || 'WEST'} · {skill}
                            </span>
                          </label>
                        )
                      })}
                    {engineersList.filter(eng => String(eng.user || eng.user_detail?.id || eng.id) !== String(assignedEngineer)).length === 0 && (
                      <div style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', padding: '6px 0' }}>
                        No additional engineers available to assign.
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                    Problem / Scope Description *
                  </label>
                  <textarea
                    rows={3}
                    value={ticketDescription}
                    onChange={e => setTicketDescription(e.target.value)}
                    className="filter-input"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  onClick={() => setRaiseTicketModalSite(null)}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingTicket}
                  className="btn-primary"
                >
                  {submittingTicket ? 'Raising Ticket...' : 'Confirm & Raise Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── REGISTER OPEN SITE MODAL ── */}
      {showCreateModal && (
        <div
          onClick={handleCloseCreateModal}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: 14,
              width: '100%',
              maxWidth: 620,
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: 24,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: 18, color: PRIMARY, fontWeight: 700 }}>
                  Register Commissioning Site
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
                  Add a customer plant site requiring on-site installation, testing, or commissioning.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseCreateModal}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: 22,
                  lineHeight: 1,
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '2px 6px',
                }}
                title="Close"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateSite}>
              <div style={{ display: 'grid', gap: 14 }}>
                {/* Customer search select */}
                <div>
                  <CustomerSearchSelect
                    value={createForm.customer}
                    onChange={(custId, customer) => {
                      setCreateForm(prev => ({
                        ...prev,
                        customer: custId,
                        site_name: prev.site_name || (customer ? `${customer.company_name} Plant` : ''),
                        site_city: customer?.city || prev.site_city,
                        site_address: customer?.address || prev.site_address,
                        region: customer?.region || prev.region || 'WEST',
                        contact_person: customer?.contact_person || prev.contact_person,
                        contact_email: customer?.email || prev.contact_email,
                        contact_phone: customer?.phone || prev.contact_phone,
                      }))
                    }}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Plant / Site Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Unit 4 Thermal Plant"
                      value={createForm.site_name}
                      onChange={e => setCreateForm({ ...createForm, site_name: e.target.value })}
                      className="filter-input"
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Region *
                    </label>
                    <select
                      value={createForm.region}
                      onChange={e => setCreateForm({ ...createForm, region: e.target.value })}
                      className="filter-input"
                    >
                      {REGIONS.map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Site City
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Pune, Dadri"
                      value={createForm.site_city}
                      onChange={e => setCreateForm({ ...createForm, site_city: e.target.value })}
                      className="filter-input"
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Target Visit Date
                    </label>
                    <input
                      type="date"
                      value={createForm.target_visit_date}
                      onChange={e => setCreateForm({ ...createForm, target_visit_date: e.target.value })}
                      className="filter-input"
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                    Detailed Site Address *
                  </label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Plot / Survey No., Industrial Area, Landmark..."
                    value={createForm.site_address}
                    onChange={e => setCreateForm({ ...createForm, site_address: e.target.value })}
                    className="filter-input"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Site Contact Person
                    </label>
                    <input
                      type="text"
                      placeholder="Contact Name"
                      value={createForm.contact_person}
                      onChange={e => setCreateForm({ ...createForm, contact_person: e.target.value })}
                      className="filter-input"
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Contact Phone
                    </label>
                    <input
                      type="text"
                      placeholder="+91 98..."
                      value={createForm.contact_phone}
                      onChange={e => setCreateForm({ ...createForm, contact_phone: e.target.value })}
                      className="filter-input"
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Contact Email
                    </label>
                    <input
                      type="email"
                      placeholder="user@plant.com"
                      value={createForm.contact_email}
                      onChange={e => setCreateForm({ ...createForm, contact_email: e.target.value })}
                      className="filter-input"
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                    Equipment / Products Landed on Site (One per line)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. SWAS Conditioning Panel Unit 4&#10;CEMS Flue Gas Analyzer SCN-1014"
                    value={createForm.equipment_lines}
                    onChange={e => setCreateForm({ ...createForm, equipment_lines: e.target.value })}
                    className="filter-input"
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                    Readiness / Logistics Notes
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Civil foundation ready, awaiting safety gate pass"
                    value={createForm.notes}
                    onChange={e => setCreateForm({ ...createForm, notes: e.target.value })}
                    className="filter-input"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  onClick={handleCloseCreateModal}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingSite}
                  className="btn-primary"
                >
                  {creatingSite ? 'Registering...' : 'Register Site'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
