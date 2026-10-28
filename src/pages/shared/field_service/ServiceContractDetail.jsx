// src/pages/shared/field_service/ServiceContractDetail.jsx
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  fmtDate,
  CONTRACT_STATUS,
  SERVICE_TYPES,
  TICKET_STATUS,
  PRIORITY_CONFIG,
} from './fieldServiceConstants'

export default function ServiceContractDetail({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [contract, setContract] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tickets, setTickets] = useState([])
  const [visits, setVisits] = useState([])

  // Modal for adding covered instrument
  const [showAddTagModal, setShowAddTagModal] = useState(false)
  const [newTag, setNewTag] = useState({ tag: '', name: '', serial: '' })

  useEffect(() => {
    fetchContractDetail()
  }, [id])

  const fetchContractDetail = async () => {
    setLoading(true)
    try {
      const [res, tRes, vRes] = await Promise.all([
        api.get(`/field-service/contracts/${id}/`),
        api.get(`/field-service/tickets/?service_contract=${id}`).catch(() => ({ data: [] })),
        api.get(`/field-service/visits/?service_contract=${id}`).catch(() => ({ data: [] })),
      ])
      setContract(res.data)
      setTickets(tRes.data?.results || tRes.data || [])
      setVisits(vRes.data?.results || vRes.data || [])
    } catch (err) {
      console.error('Error fetching contract detail:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleAddInstrumentTag = async () => {
    if (!newTag.tag.trim()) return alert('Please enter an instrument tag (e.g. pH-101)')
    try {
      const updatedList = [...(contract.instruments_covered || []), newTag]
      const res = await api.patch(`/field-service/contracts/${id}/`, {
        instruments_covered: updatedList,
      })
      setContract(res.data)
      setShowAddTagModal(false)
      setNewTag({ tag: '', name: '', serial: '' })
    } catch (err) {
      alert('Failed to add instrument tag')
    }
  }

  if (loading) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#64748b' }}>Loading contract...</div>
  }

  if (!contract) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#dc2626' }}>Contract not found.</div>
  }

  const st = CONTRACT_STATUS[contract.status] || CONTRACT_STATUS.ACTIVE
  const sold = parseFloat(contract.total_man_days_sold || 0)
  const used = parseFloat(contract.man_days_consumed || 0)
  const remaining = sold - used
  const percent = sold > 0 ? Math.min(100, Math.round((used / sold) * 100)) : 0
  const isOverrun = used > sold

  const linkedTicket = tickets[0] || (contract.ticket_id ? {
    id: contract.ticket_id,
    ticket_number: contract.ticket_number,
    status: contract.ticket_status,
    assigned_engineer_name: contract.assigned_engineer_name
  } : null)
  const hasTicket = !!linkedTicket || !!contract.has_ticket || !!contract.ticket_id

  return (
    <Page>
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={() => navigate(`${basePath}/contracts`)}
            title="Back to Service Contracts"
            style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              border: '1.5px solid #e5e7eb',
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
              transition: 'all 0.15s',
              flexShrink: 0,
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = '#cbd5e1'
              e.currentTarget.style.background = '#f8fafc'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = '#e5e7eb'
              e.currentTarget.style.background = '#fff'
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>
              {contract.contract_number}
            </h1></div>
            <span
              style={{
                background: st.bg,
                color: st.color,
                padding: '4px 12px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />
              {st.label}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            onClick={() => navigate(`${basePath}/invoices/new?contract_id=${contract.id}`)}
            style={{
              background: PRIMARY,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '8px 16px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 2px 6px rgba(18,44,65,0.2)',
            }}
          >
            + Raise Contract Invoice
          </button>
          <button
            onClick={() => window.print()}
            style={{
              background: '#fff',
              border: `1.5px solid ${BORDER}`,
              borderRadius: 8,
              padding: '8px 16px',
              fontSize: 12,
              fontWeight: 600,
              color: PRIMARY,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            }}
          >
            Print Contract
          </button>

          {hasTicket ? (
            <button
              onClick={() => navigate(`${basePath}/tickets/${linkedTicket.id}`)}
              style={{
                background: '#eff6ff',
                color: '#1d4ed8',
                border: '1.5px solid #bfdbfe',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 1px 3px rgba(29, 78, 216, 0.08)',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" />
              </svg>
              View Linked Ticket ({linkedTicket.ticket_number})
            </button>
          ) : (
            <button
              onClick={() => navigate(`${basePath}/tickets?createForContract=${contract.id}&customer=${contract.customer}`)}
              style={{
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Dispatch New Ticket
            </button>
          )}
        </div>
      </div>

      {/* Contract Header Card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '24px 28px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#334155' }}>
              {contract.customer_name} ({contract.customer_code})
            </div>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
              Service: <strong>{SERVICE_TYPES[contract.service_type] || contract.service_type}</strong> | Billing: {contract.billing_unit} ({contract.billing_frequency})
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Contract Committed Value</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, marginTop: 2 }}>
              {fmtAmt(contract.contract_value)}
            </div>
            {contract.sac_code && (
              <div style={{ fontSize: 11, color: '#64748b' }}>GST SAC Code: {contract.sac_code}</div>
            )}
          </div>
        </div>

        {/* Entitlement Burn Meter */}
        <div style={{ marginTop: 24, paddingTop: 20, borderTop: `1px solid ${BORDER}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}>
            <div>
              <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                Entitled Effort Consumption
              </span>
              <div style={{ fontSize: 15, fontWeight: 700, color: PRIMARY, marginTop: 2 }}>
                {used} / {sold} Man-Days Consumed
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: remaining < 0 ? '#dc2626' : '#0a9e6e' }}>
                {remaining} Man-Days Remaining {isOverrun ? '(OVERRUN!)' : ''}
              </span>
            </div>
          </div>
          <div style={{ height: 10, background: '#e2e8f0', borderRadius: 6, overflow: 'hidden' }}>
            <div
              style={{
                width: `${percent}%`,
                height: '100%',
                background: isOverrun ? '#dc2626' : percent > 85 ? '#ea580c' : '#0a9e6e',
                borderRadius: 6,
                transition: 'width 0.4s ease',
              }}
            />
          </div>
        </div>

        {/* Contract Meta Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginTop: 20, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>ORDER LINKAGE</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: PRIMARY }}>{contract.order_number || 'Standalone'}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>REGION ALLOCATION</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: PRIMARY }}>{contract.region || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>CONTRACT START</div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{fmtDate(contract.start_date)}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>CONTRACT END</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: contract.is_expired ? '#dc2626' : '#1e293b' }}>
              {fmtDate(contract.end_date)} {contract.is_expired ? '(Expired)' : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Linked Service Ticket Section (1 Contract = 1 Ticket Rule) */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
                Linked Service Ticket
              </h2>
              {hasTicket ? (
                <span style={{ fontSize: 11, background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>
                  1/1 Dispatched
                </span>
              ) : (
                <span style={{ fontSize: 11, background: '#fef3c7', color: '#b45309', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>
                  0/1 Dispatched
                </span>
              )}
            </div>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Each service contract allows exactly 1 ticket to drive field operations and engineer dispatch.
            </span>
          </div>

          {hasTicket ? (
            <button
              onClick={() => navigate(`${basePath}/tickets/${linkedTicket.id}`)}
              style={{
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                padding: '7px 14px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              Open Ticket {linkedTicket.ticket_number} →
            </button>
          ) : (
            <button
              onClick={() => navigate(`${basePath}/tickets?createForContract=${contract.id}&customer=${contract.customer}`)}
              style={{
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                padding: '7px 14px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              + Dispatch Ticket
            </button>
          )}
        </div>

        {hasTicket ? (
          <div style={{ background: '#f8fafc', border: `1px solid ${BORDER}`, borderRadius: 10, padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: PRIMARY }}>
                  {linkedTicket.ticket_number}
                </span>
                <span style={{ fontSize: 11, background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>
                  {linkedTicket.status_display || linkedTicket.status || 'Active'}
                </span>
                {linkedTicket.ticket_type_display && (
                  <span style={{ fontSize: 11, background: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: 10, fontWeight: 600 }}>
                    {linkedTicket.ticket_type_display}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12.5, color: '#475569', marginTop: 6 }}>
                <strong>Assigned Lead Engineer:</strong> {linkedTicket.assigned_engineer_name || linkedTicket.assigned_engineer_detail?.full_name || 'Unassigned'}
                {linkedTicket.site_location ? ` | Location: ${linkedTicket.site_location}` : ''}
              </div>
            </div>

            <div style={{ fontSize: 12, color: '#15803d', fontWeight: 600, background: '#f0fdf4', padding: '6px 12px', borderRadius: 6, border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>✓</span>
              <span>Contract ticket dispatched. No additional tickets can be created for this contract.</span>
            </div>
          </div>
        ) : (
          <div style={{ padding: '20px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13, background: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1' }}>
            No service ticket has been dispatched yet for this contract. Click "+ Dispatch Ticket" to create one.
          </div>
        )}
      </div>

      {/* Covered Instruments Section */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
              Covered Instruments & Analyzers ({(contract.instruments_covered || []).length})
            </h2>
            <span style={{ fontSize: 12, color: '#64748b' }}>Specific analyzer tags covered under this service contract scope</span>
          </div>
          <button
            onClick={() => setShowAddTagModal(true)}
            style={{
              background: '#f1f5f9',
              border: `1px solid ${BORDER}`,
              borderRadius: 6,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
              color: PRIMARY,
              cursor: 'pointer',
            }}
          >
            + Add Instrument Tag
          </button>
        </div>

        {(contract.instruments_covered || []).length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            No specific instrument tags linked yet. Click "+ Add Instrument Tag" to register tags like "pH-101", "CC-201".
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left', fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 0', fontWeight: 600 }}>Instrument Tag</th>
                  <th style={{ padding: '12px 14px', fontWeight: 600 }}>Analyzer / Equipment Description</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right', borderRadius: '0 8px 0 0', fontWeight: 600 }}>Serial Number</th>
                </tr>
              </thead>
              <tbody>
                {contract.instruments_covered.map((inst, i) => (
                  <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: PRIMARY }}>{inst.tag || inst}</td>
                    <td style={{ padding: '10px 14px' }}>{inst.name || 'Analyzer'}</td>
                    <td style={{ padding: '10px 14px', color: '#64748b' }}>{inst.serial || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Add Instrument Tag */}
      {showAddTagModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: 400, maxWidth: '90%' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px', color: PRIMARY }}>Add Covered Instrument Tag</h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Instrument Tag (e.g. pH-101, CC-201) *
              </label>
              <input
                type="text"
                value={newTag.tag}
                onChange={e => setNewTag({ ...newTag, tag: e.target.value })}
                placeholder="pH-101"
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Equipment / Analyzer Name
              </label>
              <input
                type="text"
                value={newTag.name}
                onChange={e => setNewTag({ ...newTag, name: e.target.value })}
                placeholder="pH Analyzer with Flow Cell"
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Serial Number
              </label>
              <input
                type="text"
                value={newTag.serial}
                onChange={e => setNewTag({ ...newTag, serial: e.target.value })}
                placeholder="SN-94821"
                style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setShowAddTagModal(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleAddInstrumentTag}
                style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Save Instrument Tag
              </button>
            </div>
          </div>
        </div>
      )}
    </Page>
  )
}
