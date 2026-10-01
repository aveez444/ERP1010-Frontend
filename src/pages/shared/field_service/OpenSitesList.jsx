// pages/shared/field_service/OpenSitesList.jsx
import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const BORDER  = '#e2e8f0'
const FONT    = "'Inter', 'Segoe UI', sans-serif"

const STATUS_CONFIG = {
  OPEN:          { label: 'Open (Awaiting Visit)', bg: '#fef3c7', text: '#92400e', dot: '#d97706' },
  TICKET_RAISED: { label: 'Ticket Raised ✓',      bg: '#e0f2fe', text: '#0369a1', dot: '#0284c7' },
  CLOSED:        { label: 'Closed',               bg: '#f1f5f9', text: '#475569', dot: '#94a3b8' },
}

export default function OpenSitesList({ role = 'manager' }) {
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [sites, setSites] = useState([])
  const [activeTab, setActiveTab] = useState('ALL')
  const [regionFilter, setRegionFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  // Drawer / Details modal state
  const [selectedSite, setSelectedSite] = useState(null)

  // Raise ticket modal state
  const [raiseTicketModalSite, setRaiseTicketModalSite] = useState(null)
  const [ticketType, setTicketType] = useState('INSTALLATION')
  const [ticketPriority, setTicketPriority] = useState('MEDIUM')
  const [assignedEngineer, setAssignedEngineer] = useState('')
  const [ticketDescription, setTicketDescription] = useState('')
  const [slaDeadline, setSlaDeadline] = useState('')
  const [engineersList, setEngineersList] = useState([])
  const [submittingTicket, setSubmittingTicket] = useState(false)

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
    setSlaDeadline(site.target_visit_date || '')
    setTicketDescription(
      `On-site Installation & Commissioning for site ${site.site_number} (${site.customer_name}). ` +
      `Delivered items: ${(site.products_summary || []).length} equipment package(s).`
    )
  }

  const handleConfirmRaiseTicket = async () => {
    if (!raiseTicketModalSite) return
    setSubmittingTicket(true)
    try {
      const res = await api.post(`/field-service/open-sites/${raiseTicketModalSite.id}/raise-ticket/`, {
        ticket_type: ticketType,
        priority: ticketPriority,
        assigned_engineer: assignedEngineer || undefined,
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

  const handleCloseSite = async (site) => {
    if (!window.confirm(`Mark site ${site.site_number} (${site.customer_name}) as Closed?`)) return
    try {
      await api.post(`/field-service/open-sites/${site.id}/close/`, {
        notes: 'Site installation and customer handover completed',
      })
      fetchOpenSites()
    } catch (err) {
      console.error(err)
      alert('Failed to close site')
    }
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh', padding: '32px' }}>
      <div style={{ maxWidth: 1250, margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: PRIMARY }}>
              Installation & Commissioning Sites (Site Tracking)
            </h1>
            <p style={{ margin: '6px 0 0', color: '#64748b', fontSize: 13.5 }}>
              Active customer sites where equipment was dispatched and awaits on-site engineering visits.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={() => navigate(`/${role}/field-service/tickets`)}
              style={{
                background: '#fff',
                border: `1.5px solid ${BORDER}`,
                color: PRIMARY,
                padding: '9px 18px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              View Service Tickets →
            </button>
          </div>
        </div>

        {/* Metric Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          {[
            { label: 'Total Open Sites', val: counts.ALL, color: PRIMARY, bg: '#fff' },
            { label: 'Awaiting Visit', val: counts.OPEN, color: '#b45309', bg: '#fef3c7' },
            { label: 'Ticket Raised', val: counts.TICKET_RAISED, color: '#0369a1', bg: '#e0f2fe' },
            { label: 'Closed / Handed Over', val: counts.CLOSED, color: '#475569', bg: '#f1f5f9' },
          ].map((m, i) => (
            <div
              key={i}
              style={{
                background: '#fff',
                border: `1px solid ${BORDER}`,
                borderRadius: 12,
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>{m.label}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: m.color, marginTop: 4 }}>{m.val}</div>
              </div>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: m.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 15,
                color: m.color,
              }}>
                {m.val}
              </div>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          padding: '14px 20px',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}>
          {/* Status Tabs */}
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { id: 'ALL', label: 'All Sites', count: counts.ALL },
              { id: 'OPEN', label: 'Awaiting Visit ⏳', count: counts.OPEN },
              { id: 'TICKET_RAISED', label: 'Ticket Raised ✓', count: counts.TICKET_RAISED },
              { id: 'CLOSED', label: 'Closed ✗', count: counts.CLOSED },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: 'none',
                  background: activeTab === tab.id ? PRIMARY : 'transparent',
                  color: activeTab === tab.id ? '#fff' : '#475569',
                  fontSize: 12.5,
                  fontWeight: activeTab === tab.id ? 700 : 500,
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
                  background: activeTab === tab.id ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                  color: activeTab === tab.id ? '#fff' : '#475569',
                  padding: '1px 6px',
                  borderRadius: 99,
                  fontWeight: 700,
                }}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Region Filter & Search */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <select
              value={regionFilter}
              onChange={e => setRegionFilter(e.target.value)}
              style={{
                padding: '8px 12px',
                border: `1.5px solid ${BORDER}`,
                borderRadius: 8,
                fontSize: 12.5,
                fontFamily: FONT,
                background: '#fff',
                color: '#334155',
              }}
            >
              <option value="ALL">All Regions</option>
              <option value="NORTH">North Region</option>
              <option value="SOUTH">South Region</option>
              <option value="EAST">East Region</option>
              <option value="WEST">West Region</option>
              <option value="CENTRAL">Central Region</option>
            </select>

            <div style={{ width: 280 }}>
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search site #, customer, city..."
                style={{
                  width: '100%',
                  padding: '8px 14px',
                  border: `1.5px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 12.5,
                  fontFamily: FONT,
                  outline: 'none',
                }}
              />
            </div>
          </div>
        </div>

        {/* Table Card */}
        <div style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
        }}>
          {loading ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
              Loading open sites records...
            </div>
          ) : filteredSites.length === 0 ? (
            <div style={{ padding: 56, textAlign: 'center', color: '#64748b' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>🏭</div>
              <div style={{ fontWeight: 600, color: PRIMARY, fontSize: 16 }}>No open sites found</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>
                {search ? 'Try clearing your search query' : 'When dispatches require on-site visits, active sites appear here.'}
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: `1.5px solid ${BORDER}` }}>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Site Number</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Customer & Plant Site</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Location & Region</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Dispatches & Equipment</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Target Visit Date</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Status</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSites.map((site, idx) => {
                    const st = STATUS_CONFIG[site.status] || STATUS_CONFIG.OPEN
                    const productsCount = (site.products_summary || []).length
                    const dispatchesCount = site.dispatches_count || (site.dispatches || []).length
                    return (
                      <tr
                        key={site.id || idx}
                        style={{
                          borderBottom: `1px solid ${BORDER}`,
                          transition: 'background 0.15s ease',
                        }}
                      >
                        {/* Site Number */}
                        <td style={{ padding: '14px 16px', fontSize: 13 }}>
                          <span style={{ fontWeight: 700, fontFamily: 'monospace', color: PRIMARY }}>
                            {site.site_number}
                          </span>
                        </td>

                        {/* Customer & Plant Site */}
                        <td style={{ padding: '14px 16px', fontSize: 13 }}>
                          <div style={{ fontWeight: 600, color: '#1e293b' }}>
                            {site.customer_name || '—'}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                            {site.site_name || 'Client Plant Site'}
                          </div>
                        </td>

                        {/* Location */}
                        <td style={{ padding: '14px 16px', fontSize: 13 }}>
                          <div style={{ fontWeight: 500, color: '#334155' }}>
                            {site.site_city || '—'}
                          </div>
                          <span style={{
                            display: 'inline-block',
                            marginTop: 3,
                            fontSize: 11,
                            fontWeight: 600,
                            color: '#475569',
                            background: '#f1f5f9',
                            padding: '1px 6px',
                            borderRadius: 4,
                          }}>
                            {site.region_display || site.region}
                          </span>
                        </td>

                        {/* Dispatches & Equipment */}
                        <td style={{ padding: '14px 16px', fontSize: 13 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{
                              background: '#e0f2fe',
                              color: '#0369a1',
                              fontSize: 11.5,
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 99,
                            }}>
                              {dispatchesCount} Dispatch{dispatchesCount > 1 ? 'es' : ''}
                            </span>
                            <span style={{ fontSize: 12, color: '#64748b' }}>
                              • {productsCount} Item line{productsCount > 1 ? 's' : ''}
                            </span>
                          </div>
                          <button
                            onClick={() => setSelectedSite(site)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              marginTop: 4,
                              color: '#0284c7',
                              fontSize: 11.5,
                              fontWeight: 600,
                              cursor: 'pointer',
                              textDecoration: 'underline',
                            }}
                          >
                            View Landed Equipment →
                          </button>
                        </td>

                        {/* Target Date */}
                        <td style={{ padding: '14px 16px', fontSize: 13, color: '#334155' }}>
                          {site.target_visit_date ? (
                            <span style={{ fontWeight: 600 }}>{site.target_visit_date}</span>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>Awaiting readiness</span>
                          )}
                        </td>

                        {/* Status */}
                        <td style={{ padding: '14px 16px', fontSize: 13 }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            background: st.bg,
                            color: st.text,
                            padding: '4px 10px',
                            borderRadius: 99,
                            fontSize: 11.5,
                            fontWeight: 700,
                          }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />
                            {st.label}
                          </span>

                          {site.linked_ticket_number && (
                            <div style={{ marginTop: 4 }}>
                              <button
                                onClick={() => navigate(`/${role}/field-service/tickets`)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  padding: 0,
                                  fontSize: 11.5,
                                  color: '#0284c7',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  textDecoration: 'underline',
                                  fontFamily: 'monospace',
                                }}
                              >
                                Ticket: {site.linked_ticket_number}
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            {site.status === 'OPEN' && (
                              <button
                                onClick={() => handleOpenRaiseTicket(site)}
                                style={{
                                  background: PRIMARY,
                                  color: '#fff',
                                  border: 'none',
                                  padding: '5px 12px',
                                  borderRadius: 6,
                                  fontSize: 12,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                + Raise Ticket
                              </button>
                            )}

                            <button
                              onClick={() => setSelectedSite(site)}
                              style={{
                                background: '#fff',
                                border: '1px solid #cbd5e1',
                                color: '#334155',
                                padding: '5px 10px',
                                borderRadius: 6,
                                fontSize: 12,
                                cursor: 'pointer',
                              }}
                            >
                              Details
                            </button>

                            {site.status !== 'CLOSED' && (
                              <button
                                onClick={() => handleCloseSite(site)}
                                style={{
                                  background: '#fff',
                                  border: '1px solid #cbd5e1',
                                  color: '#64748b',
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  fontSize: 12,
                                  cursor: 'pointer',
                                }}
                                title="Close Site"
                              >
                                Close
                              </button>
                            )}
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

        {/* ── Slide-Over / Details Modal for Landed Equipment ── */}
        {selectedSite && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}>
            <div style={{
              background: '#fff',
              borderRadius: 14,
              width: 650,
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 18, color: PRIMARY, fontWeight: 700 }}>
                    {selectedSite.site_number} • {selectedSite.site_name || 'Plant Site'}
                  </h3>
                  <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                    Customer: <strong>{selectedSite.customer_name}</strong>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedSite(null)}
                  style={{
                    background: '#f1f5f9',
                    border: 'none',
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: 16,
                  }}
                >
                  ×
                </button>
              </div>

              {/* Site Details Card */}
              <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: 8, border: `1px solid ${BORDER}`, marginBottom: 20 }}>
                <div style={{ fontSize: 12.5, color: '#334155', lineHeight: 1.6 }}>
                  <div><strong>Address:</strong> {selectedSite.site_address || '—'}</div>
                  <div><strong>City / Region:</strong> {selectedSite.site_city || '—'} ({selectedSite.region_display || selectedSite.region})</div>
                  <div><strong>Contact:</strong> {selectedSite.contact_person || '—'} {selectedSite.contact_phone ? `(${selectedSite.contact_phone})` : ''}</div>
                  {selectedSite.notes && <div><strong>Site Notes:</strong> {selectedSite.notes}</div>}
                </div>
              </div>

              {/* Dispatches Rolled Up */}
              <h4 style={{ margin: '0 0 10px', fontSize: 14, color: PRIMARY, fontWeight: 700 }}>
                Rolled-Up Dispatches ({selectedSite.dispatches_details?.length || 0})
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
                {(selectedSite.dispatches_details || []).map((bo, i) => (
                  <span
                    key={i}
                    style={{
                      background: '#e0f2fe',
                      border: '1px solid #bae6fd',
                      color: '#0369a1',
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontFamily: 'monospace',
                      fontWeight: 600,
                    }}
                  >
                    {bo.back_order_number} ({bo.status})
                  </span>
                ))}
              </div>

              {/* Products Landed Inventory */}
              <h4 style={{ margin: '0 0 10px', fontSize: 14, color: PRIMARY, fontWeight: 700 }}>
                Delivered Equipment Inventory ({selectedSite.products_summary?.length || 0})
              </h4>
              <div style={{ border: `1px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9', borderBottom: `1px solid ${BORDER}` }}>
                      <th style={{ padding: '8px 12px', textAlign: 'left' }}>Item Description</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right' }}>Qty</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left' }}>Dispatch</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedSite.products_summary || []).map((p, i) => (
                      <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                        <td style={{ padding: '8px 12px', fontWeight: 500 }}>{p.description}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: PRIMARY }}>
                          {p.quantity} {p.unit}
                        </td>
                        <td style={{ padding: '8px 12px', fontFamily: 'monospace', color: '#64748b' }}>
                          {p.back_order_number}
                        </td>
                        <td style={{ padding: '8px 12px', color: '#64748b' }}>
                          {p.dispatch_date || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
                <button
                  onClick={() => setSelectedSite(null)}
                  style={{
                    padding: '8px 20px',
                    background: PRIMARY,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Close View
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Raise Service Ticket Modal ── */}
        {raiseTicketModalSite && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}>
            <div style={{
              background: '#fff',
              borderRadius: 14,
              width: 540,
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}>
              <h3 style={{ margin: '0 0 6px', fontSize: 18, color: PRIMARY, fontWeight: 700 }}>
                Raise Field Service Ticket
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: 13, color: '#64748b' }}>
                Site: <strong>{raiseTicketModalSite.site_number}</strong> • Customer: <strong>{raiseTicketModalSite.customer_name}</strong>
              </p>

              <div style={{ display: 'grid', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Ticket Type *
                    </label>
                    <select
                      value={ticketType}
                      onChange={e => setTicketType(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                        background: '#fff',
                      }}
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
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                        background: '#fff',
                      }}
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="CRITICAL">Critical</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Assign Field Engineer (Optional)
                    </label>
                    <select
                      value={assignedEngineer}
                      onChange={e => setAssignedEngineer(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                        background: '#fff',
                      }}
                    >
                      <option value="">-- Unassigned (Assign Later) --</option>
                      {engineersList.map(eng => {
                        const name = eng.full_name || eng.username || (eng.user ? `${eng.user.first_name} ${eng.user.last_name}` : `Engineer #${eng.id}`)
                        return (
                          <option key={eng.id} value={eng.user?.id || eng.user_id || eng.user}>
                            {name} ({eng.primary_region})
                          </option>
                        )
                      })}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Target SLA / Visit Date
                    </label>
                    <input
                      type="date"
                      value={slaDeadline}
                      onChange={e => setSlaDeadline(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                    Scope / Problem Description *
                  </label>
                  <textarea
                    rows={3}
                    value={ticketDescription}
                    onChange={e => setTicketDescription(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: `1.5px solid ${BORDER}`,
                      borderRadius: 6,
                      fontSize: 13,
                      fontFamily: FONT,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
                <button
                  onClick={() => setRaiseTicketModalSite(null)}
                  style={{
                    padding: '8px 16px',
                    background: '#fff',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 6,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmRaiseTicket}
                  disabled={submittingTicket}
                  style={{
                    padding: '8px 22px',
                    background: PRIMARY,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: submittingTicket ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submittingTicket ? 'Creating Ticket...' : 'Confirm & Raise Ticket'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
