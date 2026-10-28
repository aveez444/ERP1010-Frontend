// src/pages/shared/field_service/ServiceTicketsList.jsx
import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import CustomerSearchSelect from './CustomerSearchSelect'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtDate,
  fmtDateTime,
  REGIONS,
  REGION_COLORS,
  TICKET_STATUS,
  PRIORITY_CONFIG,
  SERVICE_TYPES,
} from './fieldServiceConstants'

export default function ServiceTicketsList({ role = 'manager' }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const basePath = `/${role}/field-service`

  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('')
  const [selectedRegion, setSelectedRegion] = useState('')
  const [selectedPriority, setSelectedPriority] = useState('')
  const [search, setSearch] = useState('')

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [selectedTicketForAssign, setSelectedTicketForAssign] = useState(null)
  const [engineers, setEngineers] = useState([])
  const [contracts, setContracts] = useState([])

  // Form states
  const [createForm, setCreateForm] = useState({
    customer: '',
    service_contract: searchParams.get('createForContract') || '',
    site_location: '',
    region: 'WEST',
    intake_channel: 'PHONE',
    ticket_type: 'PREVENTIVE_AMC',
    priority: 'MEDIUM',
    problem_description: '',
    sla_deadline: '',
  })

  const [assignForm, setAssignForm] = useState({
    engineer_id: '',
    secondary_engineers: [],
  })

  useEffect(() => {
    fetchTickets()
    fetchEngineers()
  }, [activeTab, selectedRegion, selectedPriority])

  useEffect(() => {
    const contractId = searchParams.get('createForContract')
    if (contractId && contracts.length > 0) {
      const targetContract = contracts.find(c => String(c.id) === String(contractId))
      if (targetContract && (targetContract.has_ticket || targetContract.ticket_id)) {
        alert(`A service ticket (${targetContract.ticket_number || 'already dispatched'}) already exists for contract ${targetContract.contract_number}. Each service contract can only have 1 ticket.`)
        setShowCreateModal(false)
        return
      }
      setShowCreateModal(true)
    } else if (contractId) {
      setShowCreateModal(true)
    }
  }, [searchParams, contracts])

  const fetchTickets = async () => {
    setLoading(true)
    try {
      const params = {}
      if (activeTab) params.status = activeTab
      if (selectedRegion) params.region = selectedRegion
      if (selectedPriority) params.priority = selectedPriority

      const res = await api.get('/field-service/tickets/', { params })
      const data = res.data?.results || res.data || []
      setTickets(data)
    } catch (err) {
      console.error('Error fetching service tickets:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchEngineers = async () => {
    try {
      const res = await api.get('/field-service/engineers/')
      let list = res.data?.results || res.data || []

      // Robust Fallback: If no engineer profile exists yet, fetch tenant users
      if (!list || list.length === 0) {
        const usersRes = await api.get('/accounts/users/?role=all').catch(() => ({ data: [] }))
        const users = usersRes.data?.results || usersRes.data || []
        list = users.map(u => ({
          id: u.id,
          user: u.id,
          username: u.username,
          user_detail: {
            id: u.id,
            username: u.username,
            full_name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username,
          },
          primary_region: 'WEST',
          skill_level: 'MID',
          active_ticket_count: 0,
        }))
      }
      setEngineers(list)
    } catch (err) {
      console.error('Error fetching engineers:', err)
    }
  }

  const handleCustomerChange = async (customerId, customerObj) => {
    setCreateForm(prev => ({
      ...prev,
      customer: customerId,
      ...(customerObj?.region ? { region: customerObj.region } : {}),
      ...(customerObj?.city ? { site_location: customerObj.city } : {}),
    }))
    if (!customerId) {
      setContracts([])
      return
    }
    try {
      const res = await api.get(`/field-service/contracts/?customer=${customerId}&status=ACTIVE`)
      setContracts(res.data?.results || res.data || [])
    } catch (err) {
      console.error('Error fetching customer contracts:', err)
    }
  }

  const handleCreateTicket = async (e) => {
    e.preventDefault()
    if (!createForm.customer) return alert('Please select a customer')
    try {
      const payload = {
        ...createForm,
        service_contract: createForm.service_contract || null,
        sla_deadline: createForm.sla_deadline ? new Date(createForm.sla_deadline).toISOString() : null,
      }
      await api.post('/field-service/tickets/', payload)
      setShowCreateModal(false)
      fetchTickets()
      alert('Service Ticket created successfully!')
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to create service ticket')
    }
  }

  const handleAssignEngineer = async (e) => {
    e.preventDefault()
    if (!assignForm.engineer_id) return alert('Please select a lead engineer')
    try {
      await api.post(`/field-service/tickets/${selectedTicketForAssign.id}/assign/`, {
        assigned_engineer: assignForm.engineer_id,
        secondary_engineers: assignForm.secondary_engineers,
      })
      setShowAssignModal(false)
      setSelectedTicketForAssign(null)
      fetchTickets()
      alert('Field engineers assigned successfully!')
    } catch (err) {
      alert(err.response?.data?.detail || err.response?.data?.assigned_engineer || 'Failed to assign engineer')
    }
  }

  const openAssignModal = (ticket, e) => {
    e.stopPropagation()
    setSelectedTicketForAssign(ticket)
    setAssignForm({
      engineer_id: ticket.assigned_engineer || '',
      secondary_engineers: (ticket.secondary_engineers || []).map(x => (typeof x === 'object' ? x.id : x)),
    })
    setShowAssignModal(true)
  }

  const filtered = tickets.filter(t => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (t.ticket_number || '').toLowerCase().includes(q) ||
      (t.customer_name || '').toLowerCase().includes(q) ||
      (t.site_location || '').toLowerCase().includes(q) ||
      (t.assigned_engineer_name || '').toLowerCase().includes(q)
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
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#93c5fd', marginBottom: 4 }}>
            Customer Support & Field Dispatch
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
            Service Tickets & Dispatcher Board
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#cbd5e1' }}>
            Manage incoming breakdown requests, preventive AMC schedules, SLA tracking, and region-wise engineer allocation.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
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
          + Raise New Ticket
        </button>
      </div>

      {/* Main card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
        {/* Top Controls: Tabs + Filters + Search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
          {/* Status Tabs */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { key: '', label: 'All Tickets' },
              { key: 'UNASSIGNED', label: 'Unassigned' },
              { key: 'ASSIGNED', label: 'Assigned' },
              { key: 'IN_PROGRESS', label: 'In Progress' },
              { key: 'RESOLVED', label: 'Resolved (Under Review)' },
              { key: 'CLOSED', label: 'Closed' },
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
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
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

            {/* Priority select */}
            <select
              value={selectedPriority}
              onChange={e => setSelectedPriority(e.target.value)}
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
              <option value="">All Priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>

            {/* Search */}
            <input
              type="text"
              placeholder="Search ticket / client / engineer..."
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
            Loading tickets...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
            No service tickets found matching criteria.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#fff', textAlign: 'left', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 8px' }}>Ticket #</th>
                  <th style={{ padding: '12px 14px' }}>Customer & Site</th>
                  <th style={{ padding: '12px 14px' }}>Type / Problem</th>
                  <th style={{ padding: '12px 14px' }}>Priority</th>
                  <th style={{ padding: '12px 14px' }}>Region</th>
                  <th style={{ padding: '12px 14px' }}>SLA Target</th>
                  <th style={{ padding: '12px 14px' }}>Assigned Engineer</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px', borderRadius: '0 8px 8px 0' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => {
                  const st = TICKET_STATUS[t.status] || TICKET_STATUS.UNASSIGNED
                  const prio = PRIORITY_CONFIG[t.priority] || PRIORITY_CONFIG.MEDIUM
                  const rc = REGION_COLORS[t.region] || { bg: '#f1f5f9', color: '#475569' }

                  return (
                    <tr
                      key={t.id}
                      onClick={() => navigate(`${basePath}/tickets/${t.id}`)}
                      style={{
                        borderBottom: `1px solid ${BORDER}`,
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '14px', fontWeight: 700, color: PRIMARY }}>
                        {t.ticket_number}
                        {t.is_sla_breached && (
                          <div style={{ color: '#dc2626', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3 }}>
                            <span>SLA OVERDUE</span>
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 600 }}>{t.customer_name || '—'}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{t.site_location || 'Site not specified'}</div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ fontWeight: 600, color: '#1e293b' }}>
                          {t.ticket_type_display || t.ticket_type}
                        </span>
                        <div style={{ fontSize: 11, color: '#64748b', maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {t.problem_description || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ background: prio.bg, color: prio.color, padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700 }}>
                          {prio.label}
                        </span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ background: rc.bg, color: rc.color, padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600 }}>
                          {t.region || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '14px', fontSize: 12 }}>
                        {fmtDateTime(t.sla_deadline)}
                      </td>
                      <td style={{ padding: '14px' }}>
                        {t.assigned_engineer_name ? (
                          <div>
                            <div style={{ fontWeight: 600, color: PRIMARY }}>{t.assigned_engineer_name}</div>
                            {t.secondary_engineers_detail && t.secondary_engineers_detail.length > 0 && (
                              <div
                                title={t.secondary_engineers_detail.map(s => s.full_name || s.username).join(', ')}
                                style={{
                                  fontSize: 10.5,
                                  color: '#0369a1',
                                  background: '#e0f2fe',
                                  borderRadius: 10,
                                  padding: '1px 6px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                  marginTop: 3,
                                  fontWeight: 600,
                                }}
                              >
                                <span>+{t.secondary_engineers_detail.length} supporting</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: '#dc2626', fontWeight: 700, fontSize: 12 }}>
                            Unassigned
                          </span>
                        )}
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
                      <td style={{ padding: '14px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={(e) => openAssignModal(t, e)}
                            style={{
                              background: '#f1f5f9',
                              border: `1px solid ${BORDER}`,
                              borderRadius: 4,
                              padding: '4px 8px',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                              color: PRIMARY,
                            }}
                          >
                            Assign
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

      {/* ── MODAL: RAISE NEW TICKET ───────────────────────────────────── */}
      {showCreateModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 26, width: 560, maxWidth: '92%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, margin: '0 0 16px', color: PRIMARY }}>
              Raise New Service Ticket
            </h2>
            <form onSubmit={handleCreateTicket}>
              {/* Searchable Customer Autocomplete */}
              <CustomerSearchSelect
                value={createForm.customer}
                onChange={handleCustomerChange}
                required
              />

              {/* Linked Service Contract */}
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Linked Service Contract (Claim Ticket)
                </label>
                <select
                  value={createForm.service_contract}
                  onChange={e => setCreateForm({ ...createForm, service_contract: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                >
                  <option value="">None (Ad-hoc breakdown / non-contract)</option>
                  {contracts.map(sc => {
                    const isTaken = sc.has_ticket || !!sc.ticket_number
                    return (
                      <option key={sc.id} value={sc.id} disabled={isTaken}>
                        {sc.contract_number} — {sc.service_type} {isTaken ? `(Already Dispatched: ${sc.ticket_number})` : `(${sc.remaining_man_days || 0} man-days left)`}
                      </option>
                    )
                  })}
                </select>
              </div>

              {/* Grid 2 cols */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                    Intake Channel
                  </label>
                  <select
                    value={createForm.intake_channel}
                    onChange={e => setCreateForm({ ...createForm, intake_channel: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                  >
                    <option value="PHONE">Phone Call</option>
                    <option value="EMAIL">Customer Email</option>
                    <option value="PORTAL">Web Portal</option>
                    <option value="SERVICE_CALL">Service Call</option>
                    <option value="WARRANTY">Warranty Claim</option>
                    <option value="SPARES">Spare Parts Request</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                    Ticket Type
                  </label>
                  <select
                    value={createForm.ticket_type}
                    onChange={e => setCreateForm({ ...createForm, ticket_type: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                  >
                    <option value="PREVENTIVE_AMC">Preventive AMC Visit</option>
                    <option value="BREAKDOWN">Breakdown / Emergency Repair</option>
                    <option value="INSTALLATION">Installation & Commissioning</option>
                    <option value="CALIBRATION">Calibration Visit</option>
                    <option value="SHUTDOWN">Shutdown Support</option>
                    <option value="TRAINING">Operator Training</option>
                    <option value="SPARES">Spare Parts Delivery / Install</option>
                  </select>
                </div>
              </div>

              {/* Grid: Priority, Region, SLA */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                    Priority
                  </label>
                  <select
                    value={createForm.priority}
                    onChange={e => setCreateForm({ ...createForm, priority: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                    Region
                  </label>
                  <select
                    value={createForm.region}
                    onChange={e => setCreateForm({ ...createForm, region: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                  >
                    {REGIONS.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                    SLA Target
                  </label>
                  <input
                    type="datetime-local"
                    value={createForm.sla_deadline}
                    onChange={e => setCreateForm({ ...createForm, sla_deadline: e.target.value })}
                    style={{ width: '100%', padding: '7px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12 }}
                  />
                </div>
              </div>

              {/* Site Location */}
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Site / Plant Address
                </label>
                <input
                  type="text"
                  value={createForm.site_location}
                  onChange={e => setCreateForm({ ...createForm, site_location: e.target.value })}
                  placeholder="e.g. Unit 3 SWAS Shelter, Jamshedpur Works"
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              {/* Problem Description */}
              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Problem Description / Service Scope
                </label>
                <textarea
                  rows={3}
                  value={createForm.problem_description}
                  onChange={e => setCreateForm({ ...createForm, problem_description: e.target.value })}
                  placeholder="Details of complaint, symptoms, or scheduled maintenance checklist..."
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  Create Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: ASSIGN ENGINEER ───────────────────────────────────── */}
      {showAssignModal && selectedTicketForAssign && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, width: 500, maxWidth: '94%' }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 8px', color: PRIMARY }}>
              Assign Field Service Team to {selectedTicketForAssign.ticket_number}
            </h3>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 16 }}>
              Client: <strong>{selectedTicketForAssign.customer_name}</strong> | Region: <strong>{selectedTicketForAssign.region}</strong>
            </div>

            <form onSubmit={handleAssignEngineer}>
              {/* Primary Lead Engineer */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                  Lead Field Engineer *
                </label>
                <select
                  value={assignForm.engineer_id}
                  onChange={e => {
                    const newId = e.target.value
                    setAssignForm(prev => ({
                      ...prev,
                      engineer_id: newId,
                      secondary_engineers: prev.secondary_engineers.filter(x => String(x) !== String(newId)),
                    }))
                  }}
                  required
                  style={{ width: '100%', padding: '10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                >
                  <option value="">Select lead engineer...</option>
                  {engineers.map(eng => {
                    const userId = eng.user || eng.id
                    const displayName = eng.user_detail?.full_name || eng.user_detail?.username || eng.username || `Employee #${userId}`
                    const region = eng.primary_region || 'WEST'
                    const isSameRegion = region.toUpperCase() === (selectedTicketForAssign.region || '').toUpperCase()
                    return (
                      <option key={userId} value={userId}>
                        {isSameRegion ? '[Primary Region] ' : ''}{displayName} — {region} ({eng.active_ticket_count || 0} active tickets, Tier: {eng.skill_level || 'MID'})
                      </option>
                    )
                  })}
                </select>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  The lead engineer owns site visits, customer sign-off, and primary reports.
                </div>
              </div>

              {/* Supporting Engineers (Secondary) */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                    Supporting Team Members (Secondary)
                  </label>
                  <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                    {assignForm.secondary_engineers.length} selected
                  </span>
                </div>
                <div style={{ maxHeight: 150, overflowY: 'auto', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '8px 10px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {engineers
                    .filter(eng => String(eng.user || eng.id) !== String(assignForm.engineer_id))
                    .map(eng => {
                      const uid = eng.user || eng.id
                      const isChecked = assignForm.secondary_engineers.some(x => String(x) === String(uid))
                      const displayName = eng.user_detail?.full_name || eng.user_detail?.username || eng.username || `Employee #${uid}`
                      const region = eng.primary_region || 'WEST'
                      return (
                        <label
                          key={uid}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 12.5,
                            cursor: 'pointer',
                            padding: '4px 6px',
                            borderRadius: 6,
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
                                setAssignForm(prev => ({ ...prev, secondary_engineers: [...prev.secondary_engineers, uid] }))
                              } else {
                                setAssignForm(prev => ({
                                  ...prev,
                                  secondary_engineers: prev.secondary_engineers.filter(x => String(x) !== String(uid)),
                                }))
                              }
                            }}
                          />
                          <span style={{ fontWeight: isChecked ? 600 : 400 }}>{displayName}</span>
                          <span style={{ fontSize: 11, color: '#64748b', marginLeft: 'auto' }}>
                            {region} · Tier {eng.skill_level || 'MID'}
                          </span>
                        </label>
                      )
                    })}
                  {engineers.filter(eng => String(eng.user || eng.id) !== String(assignForm.engineer_id)).length === 0 && (
                    <div style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', padding: '12px 0' }}>
                      No additional engineers available to assign.
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  Supporting engineers gain visibility on their portal to assist during on-site activities.
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  Confirm Team Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
