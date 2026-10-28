// src/pages/shared/field_service/ServiceOADetail.jsx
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
  SERVICE_OA_STATUS,
  CONTRACT_STATUS,
} from './fieldServiceConstants'

export default function ServiceOADetail({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [soa, setSoa] = useState(null)
  const [contracts, setContracts] = useState([])
  const [loading, setLoading] = useState(true)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    fetchSOA()
  }, [id])

  const fetchSOA = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/field-service/oa/${id}/`)
      setSoa(res.data)

      // Fetch spawned contracts
      try {
        const cRes = await api.get('/field-service/contracts/', { params: { service_oa: id } })
        setContracts(cRes.data?.results || cRes.data || [])
      } catch (err) {
        console.error('Error fetching linked contracts:', err)
      }
    } catch (err) {
      console.error('Error fetching SOA:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmSOA = async () => {
    if (!window.confirm('Confirm this Service Order Acknowledgement?\n\nThis will automatically spawn and activate live Service Contracts for all service line items.')) return
    setConfirming(true)
    try {
      const res = await api.post(`/field-service/oa/${id}/confirm/`)
      alert(`SOA confirmed! ${res.data.contracts_spawned_count || 'Service'} active Service Contract(s) spawned successfully.`)
      fetchSOA()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to confirm SOA')
    } finally {
      setConfirming(false)
    }
  }

  if (loading) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#64748b' }}>Loading Service Order Acknowledgement...</div>
  }

  if (!soa) {
    return <div style={{ padding: 40, fontFamily: FONT, textAlign: 'center', color: '#dc2626' }}>Service OA not found.</div>
  }

  const isManager = role === 'manager'
  const st = SERVICE_OA_STATUS[soa.status] || { label: soa.status, bg: '#f1f5f9', color: '#475569' }
  const isConfirmed = soa.status === 'CONFIRMED'

  const serviceLines = (soa.line_items || []).filter(l => l.line_type === 'SERVICE')
  const spareLines = (soa.line_items || []).filter(l => l.line_type === 'PRODUCT_SPARE')

  return (
    <Page>
      {/* Header Document Card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '24px 28px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748b' }}>
                Service Order Acknowledgement (SOA)
              </span>
              <span style={{ background: st.bg, color: st.color, padding: '3px 10px', borderRadius: 12, fontWeight: 700, fontSize: 11 }}>
                {st.label}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '0 0 4px' }}>
              <button
                onClick={() => navigate(`${basePath}/soa`)}
                title="Back to Service SOAs"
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
              <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ fontSize: 26, fontWeight: 800, margin: 0, color: PRIMARY }}>
                {soa.soa_number}
              </h1></div>
            </div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#334155' }}>
              Customer: <strong>{soa.customer_name}</strong>
            </div>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
              Created on {fmtDate(soa.created_at)} | Linked Quotation:{' '}
              <button
                onClick={() => navigate(`${basePath}/quotations/${soa.quotation_id || soa.quotation}`)}
                style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 600, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
              >
                {soa.quotation_number}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {isConfirmed && (
              <button
                onClick={() => navigate(`${basePath}/invoices/new?soa_id=${soa.id}`)}
                style={{
                  background: PRIMARY,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '9px 18px',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  boxShadow: '0 2px 8px rgba(18,44,65,0.2)',
                }}
              >
                + Generate Service Invoice
              </button>
            )}
            <button
              onClick={() => window.print()}
              style={{
                background: '#fff',
                border: `1.5px solid ${BORDER}`,
                color: '#334155',
                borderRadius: 8,
                padding: '9px 16px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              Print SOA
            </button>
            {isManager && !isConfirmed && soa.status !== 'CANCELLED' && (
              <button
                disabled={confirming}
                onClick={handleConfirmSOA}
                style={{
                  background: '#059669',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '10px 20px',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(5,150,105,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                {confirming ? 'Confirming...' : 'Confirm SOA & Generate Contracts'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* PO & Logistics Snapshots */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 20 }}>
        {/* Customer PO Details */}
        <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '18px 20px', fontSize: 13 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 12px', color: PRIMARY }}>Customer Purchase Order</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>PO Number:</span>
              <strong>{soa.po_number || '—'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>PO Date:</span>
              <span>{fmtDate(soa.po_date)}</span>
            </div>
            {soa.po_attachment_url && (
              <div style={{ marginTop: 6, borderTop: `1px solid ${BORDER}`, paddingTop: 8 }}>
                <a
                  href={soa.po_attachment_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'underline' }}
                >
                  Download PO Document ↗
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Billing Address Snapshot */}
        <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '18px 20px', fontSize: 13 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 12px', color: PRIMARY }}>Billing Address Snapshot</h3>
          <div style={{ color: '#334155', whiteSpace: 'pre-wrap' }}>
            {soa.billing_snapshot ? (
              typeof soa.billing_snapshot === 'object' ? (
                <>
                  <div><strong>{soa.billing_snapshot.company_name || soa.customer_name}</strong></div>
                  <div>{soa.billing_snapshot.address_line_1}</div>
                  <div>{soa.billing_snapshot.city}, {soa.billing_snapshot.state} - {soa.billing_snapshot.pincode}</div>
                  {soa.billing_snapshot.gstin && <div>GSTIN: {soa.billing_snapshot.gstin}</div>}
                </>
              ) : soa.billing_snapshot
            ) : (
              <span style={{ color: '#94a3b8' }}>Standard customer billing profile</span>
            )}
          </div>
        </div>

        {/* Shipping / Site Address Snapshot */}
        <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: '18px 20px', fontSize: 13 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 12px', color: PRIMARY }}>Plant / Site Shipping Address</h3>
          <div style={{ color: '#334155', whiteSpace: 'pre-wrap' }}>
            {soa.shipping_snapshot ? (
              typeof soa.shipping_snapshot === 'object' ? (
                <>
                  <div><strong>{soa.shipping_snapshot.site_name || 'Plant Site'}</strong></div>
                  <div>{soa.shipping_snapshot.address_line_1}</div>
                  <div>{soa.shipping_snapshot.city}, {soa.shipping_snapshot.state}</div>
                </>
              ) : soa.shipping_snapshot
            ) : (
              <span style={{ color: '#94a3b8' }}>Standard customer site location</span>
            )}
          </div>
        </div>
      </div>

      {/* Spawned Service Contracts Section (Live Contracts generated from this SOA) */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
                Spawned Active Service Contracts ({contracts.length})
              </h2>
              {isConfirmed && (
                <span style={{ fontSize: 10, background: '#e6fff5', color: '#0a9e6e', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>
                  Active in Field
                </span>
              )}
            </div>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Service contracts automatically generated from service line items upon SOA confirmation.
            </span>
          </div>

          <button
            onClick={() => navigate(`${basePath}/contracts`)}
            style={{ background: '#f1f5f9', border: `1px solid ${BORDER}`, borderRadius: 6, padding: '6px 12px', fontSize: 12, fontWeight: 600, color: PRIMARY, cursor: 'pointer' }}
          >
            All Contracts →
          </button>
        </div>

        {contracts.length === 0 ? (
          <div style={{ padding: '26px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13, background: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1' }}>
            {isConfirmed
              ? 'No service lines were present in this order (Spares-only SOA).'
              : 'Contracts will be automatically created once the SOA is confirmed by the manager.'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}`, textAlign: 'left', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Contract #</th>
                  <th style={{ padding: '10px 14px' }}>Service Type</th>
                  <th style={{ padding: '10px 14px' }}>Duration Period</th>
                  <th style={{ padding: '10px 14px' }}>Total Man-Days</th>
                  <th style={{ padding: '10px 14px' }}>Consumed</th>
                  <th style={{ padding: '10px 14px' }}>Status</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map(c => {
                  const cSt = CONTRACT_STATUS[c.status] || { label: c.status, bg: '#f1f5f9', color: '#475569' }
                  return (
                    <tr key={c.id} style={{ borderBottom: `1px solid ${BORDER}` }}>
                      <td style={{ padding: '10px 14px', fontWeight: 700, color: PRIMARY }}>
                        {c.contract_number}
                      </td>
                      <td style={{ padding: '10px 14px', fontWeight: 600 }}>{c.service_type_display || c.service_type}</td>
                      <td style={{ padding: '10px 14px', color: '#64748b' }}>
                        {c.start_date || c.end_date
                          ? `${fmtDate(c.start_date)} — ${fmtDate(c.end_date)}`
                          : 'Validity not set'}
                      </td>
                      <td style={{ padding: '10px 14px', fontWeight: 600 }}>
                        {c.total_man_days_sold ?? c.total_man_days ?? 0} Days
                      </td>
                      <td style={{ padding: '10px 14px', color: Number(c.man_days_consumed) > 0 ? '#ea580c' : '#64748b' }}>
                        {Number(c.man_days_consumed || 0).toFixed(2)} Days
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ background: cSt.bg, color: cSt.color, padding: '3px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>
                          {cSt.label}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        <button
                          onClick={() => navigate(`${basePath}/contracts/${c.id}`)}
                          style={{
                            background: '#f1f5f9',
                            border: `1px solid ${BORDER}`,
                            borderRadius: 6,
                            padding: '4px 10px',
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          View Contract →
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

      {/* Dual Line Items: Service Lines vs Spares Lines */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px', marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 16px', color: PRIMARY }}>
          Order Items & Execution Breakdown
        </h2>

        {/* Service Lines Table */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1d4ed8', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            Service Line Items (Field Execution & Entitlement)
          </div>
          {serviceLines.length === 0 ? (
            <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: 6, color: '#94a3b8', fontSize: 12 }}>
              No service line items in this order.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}`, textAlign: 'left', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '8px 12px' }}>Scope / Title</th>
                  <th style={{ padding: '8px 12px' }}>Service Type</th>
                  <th style={{ padding: '8px 12px' }}>SAC</th>
                  <th style={{ padding: '8px 12px' }}>Man-Days</th>
                  <th style={{ padding: '8px 12px' }}>Qty</th>
                  <th style={{ padding: '8px 12px' }}>Price (₹)</th>
                  <th style={{ padding: '8px 12px' }}>Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                {serviceLines.map((l, i) => (
                  <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <td style={{ padding: '8px 12px', fontWeight: 600 }}>{l.item_name}</td>
                    <td style={{ padding: '8px 12px' }}>{l.service_type_display || l.service_type}</td>
                    <td style={{ padding: '8px 12px', color: '#64748b' }}>{l.sac_code || '998719'}</td>
                    <td style={{ padding: '8px 12px', fontWeight: 600 }}>{l.man_days} Days</td>
                    <td style={{ padding: '8px 12px' }}>{l.quantity} {l.unit}</td>
                    <td style={{ padding: '8px 12px' }}>{fmtAmt(l.unit_price)}</td>
                    <td style={{ padding: '8px 12px', fontWeight: 700, color: PRIMARY }}>{fmtAmt(l.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Spares Lines Table */}
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#b45309', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            Spares & Consumables (Logistics & Supply)
          </div>
          {spareLines.length === 0 ? (
            <div style={{ padding: '12px 16px', background: '#f8fafc', borderRadius: 6, color: '#94a3b8', fontSize: 12 }}>
              No spare part items in this order.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}`, textAlign: 'left', color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '8px 12px' }}>Part # / Name</th>
                  <th style={{ padding: '8px 12px' }}>HSN</th>
                  <th style={{ padding: '8px 12px' }}>Qty</th>
                  <th style={{ padding: '8px 12px' }}>Price (₹)</th>
                  <th style={{ padding: '8px 12px' }}>Tax %</th>
                  <th style={{ padding: '8px 12px' }}>Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                {spareLines.map((l, i) => (
                  <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <td style={{ padding: '8px 12px' }}>
                      <div style={{ fontWeight: 600 }}>{l.item_name}</div>
                      {l.part_no && <span style={{ fontSize: 11, color: '#64748b' }}>Part #: {l.part_no}</span>}
                    </td>
                    <td style={{ padding: '8px 12px', color: '#64748b' }}>{l.hsn_code || '—'}</td>
                    <td style={{ padding: '8px 12px', fontWeight: 600 }}>{l.quantity} {l.unit}</td>
                    <td style={{ padding: '8px 12px' }}>{fmtAmt(l.unit_price)}</td>
                    <td style={{ padding: '8px 12px', color: '#64748b' }}>{l.tax_percent}%</td>
                    <td style={{ padding: '8px 12px', fontWeight: 700, color: PRIMARY }}>{fmtAmt(l.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Totals Summary */}
        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: 340, background: '#f8fafc', padding: 16, borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
              <span style={{ color: '#64748b' }}>Service Booking Total:</span>
              <strong style={{ color: PRIMARY }}>{fmtAmt(soa.service_total)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
              <span style={{ color: '#64748b' }}>Spares Booking Total:</span>
              <strong style={{ color: PRIMARY }}>{fmtAmt(soa.spare_total)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
              <span style={{ color: '#64748b' }}>GST / Taxes:</span>
              <strong style={{ color: '#0369a1' }}>{fmtAmt(soa.tax_amount)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${BORDER}`, paddingTop: 10, marginTop: 10, fontSize: 16 }}>
              <span style={{ fontWeight: 800, color: PRIMARY }}>SOA Total Value:</span>
              <span style={{ fontWeight: 800, color: PRIMARY }}>{fmtAmt(soa.grand_total)}</span>
            </div>
          </div>
        </div>
      </div>
    </Page>
  )
}
