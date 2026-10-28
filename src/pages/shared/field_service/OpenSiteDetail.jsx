// src/pages/shared/field_service/OpenSiteDetail.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtDate,
  fmtDateTime,
  REGION_COLORS,
  TICKET_STATUS,
  PRIORITY_CONFIG,
  VISIT_STATUS,
  DOC_TYPES,
  SKILL_LEVELS,
} from './fieldServiceConstants'

const SITE_STATUS_CONFIG = {
  OPEN: { label: 'Open (Awaiting Visit)', bg: '#fef3c7', text: '#92400e', dot: '#d97706', border: '#fde68a' },
  TICKET_RAISED: { label: 'Ticket Raised', bg: '#e0f2fe', text: '#0369a1', dot: '#0284c7', border: '#bae6fd' },
  CLOSED: { label: 'Closed', bg: '#f1f5f9', text: '#475569', dot: '#94a3b8', border: '#e2e8f0' },
}

export default function OpenSiteDetail({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [site, setSite] = useState(null)
  const [loading, setLoading] = useState(true)
  const [ticket, setTicket] = useState(null)
  const [visits, setVisits] = useState([])
  const [documents, setDocuments] = useState([])
  const [engineers, setEngineers] = useState([])

  // Equipment search filter
  const [equipmentSearch, setEquipmentSearch] = useState('')

  // Modals
  const [showRaiseTicketModal, setShowRaiseTicketModal] = useState(false)
  const [ticketForm, setTicketForm] = useState({
    ticket_type: 'INSTALLATION',
    priority: 'MEDIUM',
    assigned_engineer: '',
    secondary_engineers: [],
    problem_description: '',
    sla_deadline: '',
  })
  const [submittingTicket, setSubmittingTicket] = useState(false)

  const [showEditReadinessModal, setShowEditReadinessModal] = useState(false)
  const [editForm, setEditForm] = useState({
    target_visit_date: '',
    notes: '',
    contact_person: '',
    contact_phone: '',
    contact_email: '',
    site_name: '',
    site_address: '',
    site_city: '',
  })
  const [submittingEdit, setSubmittingEdit] = useState(false)

  const [showCloseModal, setShowCloseModal] = useState(false)
  const [closeRemarks, setCloseRemarks] = useState('')
  const [submittingClose, setSubmittingClose] = useState(false)

  const [showDocUploadModal, setShowDocUploadModal] = useState(false)
  const [docForm, setDocForm] = useState({
    doc_type: 'GA_DRAWING',
    title: '',
    revision: 'R0',
    file: null,
    is_customer_accessible: false,
  })
  const [uploadingDoc, setUploadingDoc] = useState(false)

  // Fetch Site Details
  const fetchSiteDetail = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get(`/field-service/open-sites/${id}/`)
      const siteData = res.data
      setSite(siteData)

      setEditForm({
        target_visit_date: siteData.target_visit_date || '',
        notes: siteData.notes || '',
        contact_person: siteData.contact_person || '',
        contact_phone: siteData.contact_phone || '',
        contact_email: siteData.contact_email || '',
        site_name: siteData.site_name || '',
        site_address: siteData.site_address || '',
        site_city: siteData.site_city || '',
      })

      // If linked ticket exists, fetch ticket & associated visits and documents
      if (siteData.linked_ticket) {
        const [ticketRes, visitsRes, docsRes] = await Promise.all([
          api.get(`/field-service/tickets/${siteData.linked_ticket}/`).catch(() => ({ data: null })),
          api.get(`/field-service/visits/?ticket=${siteData.linked_ticket}`).catch(() => ({ data: [] })),
          api.get(`/field-service/documents/?ticket=${siteData.linked_ticket}`).catch(() => ({ data: [] })),
        ])
        setTicket(ticketRes?.data || null)
        setVisits(visitsRes.data?.results || visitsRes.data || [])
        setDocuments(docsRes.data?.results || docsRes.data || [])
      } else {
        const docsRes = await api.get('/field-service/documents/').catch(() => ({ data: [] }))
        const allDocs = docsRes.data?.results || docsRes.data || []
        const filteredDocs = allDocs.filter(
          d => (d.title && d.title.includes(siteData.site_number)) || (d.site === siteData.id)
        )
        setDocuments(filteredDocs.length > 0 ? filteredDocs : allDocs.slice(0, 5))
      }
    } catch (err) {
      console.error('Failed to load site details:', err)
    } finally {
      setLoading(false)
    }
  }, [id])

  // Fetch Engineers list for ticket assignment
  const fetchEngineers = useCallback(async () => {
    try {
      const res = await api.get('/field-service/engineers/')
      const data = Array.isArray(res.data) ? res.data : (res.data?.results || [])
      setEngineers(data)
    } catch (err) {
      console.error('Failed to load engineers:', err)
    }
  }, [])

  useEffect(() => {
    fetchSiteDetail()
    fetchEngineers()
  }, [fetchSiteDetail, fetchEngineers])

  // Open Raise Ticket Modal
  const handleOpenRaiseTicket = () => {
    setTicketForm({
      ticket_type: 'INSTALLATION',
      priority: 'MEDIUM',
      assigned_engineer: '',
      secondary_engineers: [],
      sla_deadline: site?.target_visit_date || '',
      problem_description:
        `On-site Installation & Commissioning for site ${site?.site_number} (${site?.customer_name}). ` +
        `Equipment: ${(site?.products_summary || []).length} landed item package(s).`,
    })
    setShowRaiseTicketModal(true)
  }

  // Submit Raise Ticket
  const handleConfirmRaiseTicket = async (e) => {
    e.preventDefault()
    setSubmittingTicket(true)
    try {
      const res = await api.post(`/field-service/open-sites/${site.id}/raise-ticket/`, {
        ticket_type: ticketForm.ticket_type,
        priority: ticketForm.priority,
        assigned_engineer: ticketForm.assigned_engineer || undefined,
        secondary_engineers: ticketForm.secondary_engineers,
        problem_description: ticketForm.problem_description,
        sla_deadline: ticketForm.sla_deadline || undefined,
      })
      const tktNumber = res.data?.ticket?.ticket_number || 'New Ticket'
      alert(`Service Ticket ${tktNumber} raised successfully!`)
      setShowRaiseTicketModal(false)
      fetchSiteDetail()
    } catch (err) {
      console.error(err)
      alert(err.response?.data?.message || err.response?.data?.detail || 'Failed to raise service ticket')
    } finally {
      setSubmittingTicket(false)
    }
  }

  // Update Target Date & Readiness
  const handleSaveReadiness = async (e) => {
    e.preventDefault()
    setSubmittingEdit(true)
    try {
      await api.patch(`/field-service/open-sites/${site.id}/`, {
        target_visit_date: editForm.target_visit_date || null,
        notes: editForm.notes,
        contact_person: editForm.contact_person,
        contact_phone: editForm.contact_phone,
        contact_email: editForm.contact_email,
        site_name: editForm.site_name,
        site_address: editForm.site_address,
        site_city: editForm.site_city,
      })
      alert('Site readiness and target date updated successfully!')
      setShowEditReadinessModal(false)
      fetchSiteDetail()
    } catch (err) {
      console.error(err)
      alert('Failed to update site details')
    } finally {
      setSubmittingEdit(false)
    }
  }

  // Close Site
  const handleConfirmCloseSite = async (e) => {
    e.preventDefault()
    setSubmittingClose(true)
    try {
      await api.post(`/field-service/open-sites/${site.id}/close/`, {
        notes: closeRemarks || 'Commissioning completed and handed over',
        closure_remarks: closeRemarks || 'Commissioning completed and handed over',
      })
      alert('Site marked as Closed successfully.')
      setShowCloseModal(false)
      fetchSiteDetail()
    } catch (err) {
      console.error(err)
      alert('Failed to close site')
    } finally {
      setSubmittingClose(false)
    }
  }

  // Upload Site Document
  const handleUploadDocument = async (e) => {
    e.preventDefault()
    if (!docForm.file) return alert('Please select a file to upload')
    if (!docForm.title.trim()) return alert('Please enter document title')

    setUploadingDoc(true)
    try {
      const formData = new FormData()
      formData.append('doc_type', docForm.doc_type)
      formData.append('title', `${docForm.title} - ${site.site_number}`)
      formData.append('revision', docForm.revision)
      formData.append('file', docForm.file)
      formData.append('is_customer_accessible', docForm.is_customer_accessible)
      if (site.linked_ticket) {
        formData.append('ticket', site.linked_ticket)
      }

      await api.post('/field-service/documents/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      alert('Document uploaded successfully!')
      setShowDocUploadModal(false)
      setDocForm({
        doc_type: 'GA_DRAWING',
        title: '',
        revision: 'R0',
        file: null,
        is_customer_accessible: false,
      })
      if (site.linked_ticket) {
        const dRes = await api.get(`/field-service/documents/?ticket=${site.linked_ticket}`)
        setDocuments(dRes.data?.results || dRes.data || [])
      } else {
        const dRes = await api.get('/field-service/documents/')
        setDocuments(dRes.data?.results || dRes.data || [])
      }
    } catch (err) {
      console.error(err)
      alert(err.response?.data?.error || 'Failed to upload document')
    } finally {
      setUploadingDoc(false)
    }
  }

  // Filtered Equipment List
  const filteredEquipment = useMemo(() => {
    if (!site?.products_summary) return []
    if (!equipmentSearch.trim()) return site.products_summary
    const q = equipmentSearch.toLowerCase()
    return site.products_summary.filter(
      p =>
        (p.description || p.item_name || '').toLowerCase().includes(q) ||
        (p.back_order_number || '').toLowerCase().includes(q) ||
        (p.part_number || '').toLowerCase().includes(q)
    )
  }, [site?.products_summary, equipmentSearch])

  // Overdue calculation
  const isOverdue = useMemo(() => {
    if (!site?.target_visit_date || site?.status === 'CLOSED') return false
    const target = new Date(site.target_visit_date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return target < today
  }, [site?.target_visit_date, site?.status])

  if (loading) {
    return (
      <div style={{ padding: 48, fontFamily: FONT, textAlign: 'center', color: '#64748b' }}>
        Loading open site details...
      </div>
    )
  }

  if (!site) {
    return (
      <div style={{ padding: 48, fontFamily: FONT, textAlign: 'center', color: '#dc2626' }}>
        Site record not found.
      </div>
    )
  }

  const statusConfig = SITE_STATUS_CONFIG[site.status] || SITE_STATUS_CONFIG.OPEN
  const regionConfig = REGION_COLORS[site.region] || { bg: '#f1f5f9', color: '#475569', label: site.region }

  return (
    <Page>
      <style>{`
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

        thead.detail-thead th {
          background: ${PRIMARY};
          color: #e2e8f0;
          font-size: 11.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 12px 16px;
          text-align: left;
          white-space: nowrap;
          border-right: 1px solid rgba(255,255,255,0.07);
        }
        thead.detail-thead th:first-child { border-radius: 8px 0 0 0; }
        thead.detail-thead th:last-child { border-radius: 0 8px 0 0; border-right: none; }

        tbody.detail-tbody td {
          padding: 12px 16px;
          font-size: 13px;
          color: #374151;
          border-bottom: 1px solid #f1f5f9;
        }
        tbody.detail-tbody tr:last-child td {
          border-bottom: none;
        }

        .thin-scrollbar::-webkit-scrollbar {
          height: 6px;
          width: 6px;
        }
        .thin-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 99px;
        }
        .thin-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 99px;
        }
        .thin-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>

      <div style={{ maxWidth: 1280, margin: '0 auto' }}>

        {/* ── DOCUMENT SUMMARY HEADER CARD (SALES & MARKETING PATTERN) ── */}
        <div style={{
          background: '#fff',
          borderRadius: 14,
          border: `1px solid ${BORDER}`,
          padding: '24px 28px',
          marginBottom: 24,
          boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#64748b',
                marginBottom: 8,
              }}>
                Site Tracking & Commissioning File
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 6 }}>
                <button
                  onClick={() => navigate(`${basePath}/open-sites`)}
                  title="Back to Site Tracking"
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
                <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{
                  fontSize: 26,
                  fontWeight: 800,
                  margin: 0,
                  fontFamily: 'monospace',
                  color: PRIMARY,
                  letterSpacing: '-0.02em',
                }}>
                  {site.site_number}
                </h1></div>

                {/* Status Badge */}
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: statusConfig.bg,
                  color: statusConfig.text,
                  border: `1px solid ${statusConfig.border}`,
                  padding: '4px 12px',
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 600,
                }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: statusConfig.dot }} />
                  {statusConfig.label}
                </span>

                {/* Region Badge */}
                <span style={{
                  background: regionConfig.bg,
                  color: regionConfig.color,
                  padding: '4px 10px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                }}>
                  {site.region_display || regionConfig.label || site.region}
                </span>

                {isOverdue && (
                  <span style={{
                    background: '#fef2f2',
                    color: '#dc2626',
                    border: '1px solid #fecaca',
                    padding: '3px 10px',
                    borderRadius: 20,
                    fontSize: 11,
                    fontWeight: 700,
                  }}>
                    Target Date Overdue
                  </span>
                )}
              </div>

              <div style={{ fontSize: 15, fontWeight: 600, color: '#334155' }}>
                Customer: <strong>{site.customer_name}</strong> • Site: <span>{site.site_name || 'Client Plant Site'}</span>
              </div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
                Registered on {fmtDate(site.created_at)} | Source Order:{' '}
                <strong style={{ color: PRIMARY, fontFamily: 'monospace' }}>{site.order_number || 'Direct Dispatch'}</strong>
              </div>
            </div>

            {/* Top Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                onClick={() => window.print()}
                className="btn-outline"
              >
                Print Docket
              </button>

              <button
                onClick={() => setShowEditReadinessModal(true)}
                className="btn-outline"
              >
                Edit Readiness
              </button>

              {site.status === 'OPEN' && (
                <button
                  onClick={handleOpenRaiseTicket}
                  className="btn-primary"
                  style={{ boxShadow: '0 2px 6px rgba(18,44,65,0.2)' }}
                >
                  + Raise Service Ticket
                </button>
              )}

              {site.linked_ticket && (
                <button
                  onClick={() => navigate(`${basePath}/tickets/${site.linked_ticket}`)}
                  className="btn-outline"
                  style={{ color: '#0284c7', borderColor: '#bae6fd', background: '#f0f9ff' }}
                >
                  View Ticket ({site.linked_ticket_number || 'Details'}) →
                </button>
              )}

              {site.status !== 'CLOSED' && (
                <button
                  onClick={() => {
                    setCloseRemarks('')
                    setShowCloseModal(true)
                  }}
                  className="btn-outline"
                  style={{ color: '#64748b' }}
                  title="Mark site commissioning complete"
                >
                  Close Site
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── 2-COLUMN SECTION LAYOUT ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.8fr) minmax(0, 1.2fr)', gap: 24, marginBottom: 24 }}>

          {/* LEFT COLUMN: Customer & Plant Info + Landed Equipment Table */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* Customer & Plant Site Card */}
            <div style={{
              background: '#fff',
              borderRadius: 12,
              border: `1px solid ${BORDER}`,
              padding: '20px 24px',
              boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
            }}>
              <div style={{
                fontSize: 15,
                fontWeight: 700,
                color: PRIMARY,
                marginBottom: 16,
                paddingBottom: 12,
                borderBottom: '1px solid #f3f4f6',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <span>Customer & Plant Site Information</span>
                {site.customer && (
                  <button
                    onClick={() => navigate(`/${role}/customers/${site.customer}`)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#2563eb',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    View Customer Profile →
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px 20px', fontSize: 13 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                    Customer Account
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#232323' }}>
                    {site.customer_name || '—'}
                  </div>
                  {site.customer_code && (
                    <div style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
                      Code: {site.customer_code}
                    </div>
                  )}
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                    Plant / Site Name
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#232323' }}>
                    {site.site_name || 'Client Plant Site'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                    Location & Region
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#232323' }}>
                    {site.site_city || 'City Not Specified'}, {site.region_display || site.region}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                    Delivery Address
                  </div>
                  <div style={{ fontSize: 12.5, color: '#475569', whiteSpace: 'pre-line' }}>
                    {site.site_address || '—'}
                  </div>
                </div>
              </div>

              {/* Primary Contact Person Box */}
              <div style={{
                marginTop: 18,
                padding: '14px 18px',
                background: '#f8fafc',
                borderRadius: 8,
                border: `1px solid ${BORDER}`,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 12,
                fontSize: 12.5,
              }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>
                    Site Contact Person
                  </span>
                  <strong style={{ color: '#1e293b', fontSize: 13 }}>{site.contact_person || 'Not Assigned'}</strong>
                </div>

                <div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>
                    Contact Phone
                  </span>
                  {site.contact_phone ? (
                    <a href={`tel:${site.contact_phone}`} style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}>
                      {site.contact_phone}
                    </a>
                  ) : (
                    <span style={{ color: '#94a3b8' }}>—</span>
                  )}
                </div>

                <div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>
                    Contact Email
                  </span>
                  {site.contact_email ? (
                    <a href={`mailto:${site.contact_email}`} style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}>
                      {site.contact_email}
                    </a>
                  ) : (
                    <span style={{ color: '#94a3b8' }}>—</span>
                  )}
                </div>

                <div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>
                    Source Order Ref
                  </span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY }}>
                    {site.order_number || 'Direct Dispatch'}
                  </span>
                </div>
              </div>
            </div>

            {/* Landed Equipment & Dispatches Table */}
            <div style={{
              background: '#fff',
              borderRadius: 12,
              border: `1px solid ${BORDER}`,
              padding: '20px 24px',
              boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
            }}>
              <div style={{
                fontSize: 15,
                fontWeight: 700,
                color: PRIMARY,
                marginBottom: 16,
                paddingBottom: 12,
                borderBottom: '1px solid #f3f4f6',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Landed Equipment & Dispatches</span>
                  <span style={{
                    background: '#e0f2fe',
                    color: '#0369a1',
                    padding: '2px 8px',
                    borderRadius: 99,
                    fontSize: 11,
                    fontWeight: 700,
                  }}>
                    {(site.products_summary || []).length} Items
                  </span>
                </div>

                <div style={{ width: 220 }}>
                  <input
                    type="text"
                    value={equipmentSearch}
                    onChange={e => setEquipmentSearch(e.target.value)}
                    placeholder="Search equipment or part #..."
                    className="filter-input"
                    style={{ padding: '6px 10px', fontSize: 12 }}
                  />
                </div>
              </div>

              {/* Rolled-up BackOrders summary */}
              {(site.dispatches_details || []).length > 0 && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                  marginBottom: 14,
                  padding: '8px 12px',
                  background: '#f8fafc',
                  borderRadius: 6,
                  border: `1px solid ${BORDER}`,
                }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>
                    Rolled-Up Dispatches ({site.dispatches_details.length}):
                  </span>
                  {site.dispatches_details.map((bo, idx) => (
                    <span
                      key={idx}
                      style={{
                        background: '#e0f2fe',
                        border: '1px solid #bae6fd',
                        color: '#0369a1',
                        padding: '2px 8px',
                        borderRadius: 6,
                        fontSize: 11.5,
                        fontFamily: 'monospace',
                        fontWeight: 600,
                      }}
                    >
                      {bo.back_order_number} {bo.status ? `(${bo.status})` : ''}
                    </span>
                  ))}
                </div>
              )}

              {/* Table */}
              <div
                className="thin-scrollbar"
                style={{
                  borderRadius: 8,
                  overflowX: 'auto',
                  border: `1px solid ${BORDER}`,
                  WebkitOverflowScrolling: 'touch',
                  scrollbarWidth: 'thin',
                  scrollbarColor: '#cbd5e1 #f1f5f9',
                }}
              >
                <table style={{ width: '100%', minWidth: 780, borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead className="detail-thead">
                    <tr>
                      <th style={{ whiteSpace: 'nowrap' }}>Dispatch Ref #</th>
                      <th style={{ minWidth: 180 }}>Item / Equipment Name</th>
                      <th style={{ whiteSpace: 'nowrap' }}>Part / Model #</th>
                      <th style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>Qty & Unit</th>
                      <th style={{ whiteSpace: 'nowrap' }}>Dispatch Date</th>
                      <th style={{ whiteSpace: 'nowrap' }}>Delivery Challan / DC</th>
                    </tr>
                  </thead>
                  <tbody className="detail-tbody">
                    {filteredEquipment.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                          No landed equipment recorded for this site yet.
                        </td>
                      </tr>
                    ) : (
                      filteredEquipment.map((item, i) => (
                        <tr
                          key={i}
                          style={{ background: '#fff', transition: 'background 0.15s ease' }}
                          onMouseEnter={e => (e.currentTarget.style.background = '#f4f7fb')}
                          onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                        >
                          <td style={{ fontSize: 12.5, fontFamily: 'monospace', color: PRIMARY, fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {item.back_order_number || site.primary_back_order_number || 'BO-DIRECT'}
                          </td>
                          <td style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>
                            {item.description || item.item_name || 'Standard Equipment'}
                          </td>
                          <td style={{ fontSize: 12.5, color: '#64748b', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                            {item.part_number || item.model || '—'}
                          </td>
                          <td style={{ fontSize: 13, textAlign: 'right', fontWeight: 700, color: PRIMARY, whiteSpace: 'nowrap' }}>
                            {item.quantity} {item.unit || 'NOS'}
                          </td>
                          <td style={{ fontSize: 12.5, color: '#475569', whiteSpace: 'nowrap' }}>
                            {fmtDate(item.dispatched_date || item.dispatch_date)}
                          </td>
                          <td style={{ fontSize: 12.5, color: '#475569', whiteSpace: 'nowrap' }}>
                            {item.challan_number || item.dc_reference || (
                              <span style={{ color: '#94a3b8' }}>DC-PENDING</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Readiness Timeline, Linked Ticket/Visits, Documents */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* Visit Readiness & Scheduling Timeline Card */}
            <div style={{
              background: '#fff',
              borderRadius: 12,
              border: `1px solid ${BORDER}`,
              padding: '20px 24px',
              boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
            }}>
              <div style={{
                fontSize: 15,
                fontWeight: 700,
                color: PRIMARY,
                marginBottom: 16,
                paddingBottom: 12,
                borderBottom: '1px solid #f3f4f6',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <span>Visit Readiness & Scheduling</span>
                <button
                  onClick={() => setShowEditReadinessModal(true)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#2563eb',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Edit Readiness
                </button>
              </div>

              <div style={{
                background: isOverdue ? '#fef2f2' : '#f0fdf4',
                border: `1px solid ${isOverdue ? '#fecaca' : '#bbf7d0'}`,
                borderRadius: 8,
                padding: '14px 16px',
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: isOverdue ? '#991b1b' : '#166534' }}>
                    Target Visit Date
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: isOverdue ? '#b91c1c' : '#15803d', marginTop: 2 }}>
                    {site.target_visit_date ? fmtDate(site.target_visit_date) : 'Date Not Set'}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 700,
                    background: isOverdue ? '#fee2e2' : '#dcfce7',
                    color: isOverdue ? '#dc2626' : '#15803d',
                    padding: '4px 10px',
                    borderRadius: 99,
                  }}>
                    {isOverdue ? 'Overdue' : site.target_visit_date ? 'Scheduled' : 'Pending Readiness'}
                  </span>
                </div>
              </div>

              {/* Checklist */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#6b7280', marginBottom: 8, letterSpacing: '0.5px' }}>
                  Site Readiness Checklist
                </div>
                <div style={{ display: 'grid', gap: 8, fontSize: 12.5 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#334155' }}>
                    <span style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: site.status === 'TICKET_RAISED' ? '#16a34a' : '#d97706',
                      display: 'inline-block',
                      flexShrink: 0,
                    }} />
                    <span>Equipment Delivered & Inspected at Site</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#334155' }}>
                    <span style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: site.target_visit_date ? '#16a34a' : '#cbd5e1',
                      display: 'inline-block',
                      flexShrink: 0,
                    }} />
                    <span>Target Date Mutually Agreed with Client</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#334155' }}>
                    <span style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: site.linked_ticket ? '#16a34a' : '#cbd5e1',
                      display: 'inline-block',
                      flexShrink: 0,
                    }} />
                    <span>Field Engineer Assigned & Dispatched</span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: '#6b7280', marginBottom: 4, letterSpacing: '0.5px' }}>
                  Logistics & Sales Preparation Notes
                </div>
                <div style={{
                  background: '#f8fafc',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 6,
                  padding: '10px 14px',
                  fontSize: 12.5,
                  color: '#475569',
                  minHeight: 48,
                  whiteSpace: 'pre-line',
                }}>
                  {site.notes || 'No special instructions recorded.'}
                </div>
              </div>
            </div>

            {/* Commissioning Ticket & Field Visit History Card */}
            <div style={{
              background: '#fff',
              borderRadius: 12,
              border: `1px solid ${BORDER}`,
              padding: '20px 24px',
              boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
            }}>
              <div style={{
                fontSize: 15,
                fontWeight: 700,
                color: PRIMARY,
                marginBottom: 16,
                paddingBottom: 12,
                borderBottom: '1px solid #f3f4f6',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <span>Commissioning Ticket & Visits</span>
                {site.linked_ticket && (
                  <button
                    onClick={() => navigate(`${basePath}/visits/new?createForTicket=${site.linked_ticket}`)}
                    className="btn-outline"
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                  >
                    + Log Visit
                  </button>
                )}
              </div>

              {site.linked_ticket ? (
                <div>
                  {/* Linked Ticket Pill Card */}
                  <div style={{
                    padding: '14px 16px',
                    background: '#f8fafc',
                    borderRadius: 8,
                    border: `1px solid ${BORDER}`,
                    marginBottom: 16,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span
                        onClick={() => navigate(`${basePath}/tickets/${site.linked_ticket}`)}
                        style={{
                          fontSize: 14,
                          fontWeight: 700,
                          fontFamily: 'monospace',
                          color: '#0284c7',
                          cursor: 'pointer',
                          textDecoration: 'underline',
                        }}
                      >
                        {site.linked_ticket_number || 'Linked Ticket'}
                      </span>
                      {ticket && (
                        <span style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 99,
                          background: TICKET_STATUS[ticket.status]?.bg || '#f1f5f9',
                          color: TICKET_STATUS[ticket.status]?.color || '#475569',
                        }}>
                          {TICKET_STATUS[ticket.status]?.label || ticket.status}
                        </span>
                      )}
                    </div>

                    <div style={{
                      fontSize: 12.5,
                      color: '#475569',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                      gap: 12,
                    }}>
                      <div>
                        <span style={{ color: '#64748b' }}>Assigned Lead:</span>
                        <div style={{ fontWeight: 600, color: '#1e293b', marginTop: 2 }}>
                          {ticket?.assigned_engineer_name || site?.linked_ticket_assigned_engineer || 'Assigned to Engineer'}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: '#64748b' }}>Supporting Engineer{(ticket?.secondary_engineers_detail?.length > 1 || site?.linked_ticket_secondary_engineers?.length > 1) ? 's' : ''}:</span>
                        <div style={{ marginTop: 2, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {(ticket?.secondary_engineers_detail || site?.linked_ticket_secondary_engineers || []).length > 0 ? (
                            (ticket?.secondary_engineers_detail || site?.linked_ticket_secondary_engineers).map(sec => (
                              <span
                                key={sec.id}
                                style={{
                                  background: '#e0f2fe',
                                  color: '#0369a1',
                                  border: '1px solid #bae6fd',
                                  padding: '1px 8px',
                                  borderRadius: 10,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                              >
                                <span style={{ color: '#0284c7', fontSize: 10 }}>●</span>
                                {sec.full_name || sec.username}
                              </span>
                            ))
                          ) : (
                            <span style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: 12 }}>None</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <span style={{ color: '#64748b' }}>SLA Target:</span>
                        <div style={{ fontWeight: 600, color: '#1e293b', marginTop: 2 }}>
                          {ticket?.sla_deadline ? fmtDate(ticket.sla_deadline) : '—'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Visit Log List */}
                  {(() => {
                    const totalManDays = visits.reduce((sum, v) => sum + (parseFloat(v.man_days_consumed) || 0), 0)
                    return (
                      <div style={{ fontSize: 12 }}>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 10,
                          flexWrap: 'wrap',
                          gap: 6,
                        }}>
                          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.5px' }}>
                            Logged Visits ({visits.length})
                          </div>
                          {visits.length > 0 && (
                            <span style={{
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: '#0369a1',
                              background: '#e0f2fe',
                              padding: '2px 8px',
                              borderRadius: 99,
                              border: '1px solid #bae6fd',
                            }}>
                              Total Effort: {totalManDays.toFixed(2)} Man-Days (≈ {Math.round(totalManDays * 8)} hrs)
                            </span>
                          )}
                        </div>

                        {visits.length === 0 ? (
                          <div style={{ padding: 16, textAlign: 'center', color: '#94a3b8', background: '#f8fafc', borderRadius: 6 }}>
                            No on-site visits logged yet for this ticket. Click <strong>+ Log Visit</strong> above to record daily logs.
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gap: 8 }}>
                            {visits.map((v, i) => {
                              const vs = VISIT_STATUS[v.status] || VISIT_STATUS.DRAFT
                              const rawSupporting = (v.secondary_engineers_detail && v.secondary_engineers_detail.length > 0)
                                ? v.secondary_engineers_detail
                                : (ticket?.secondary_engineers_detail || site?.linked_ticket_secondary_engineers || [])
                              const visitSupporting = rawSupporting.filter(s => {
                                const sName = (s.full_name || s.username || '').toLowerCase().trim()
                                const engName = (v.engineer_name || '').toLowerCase().trim()
                                return sName !== engName
                              })
                              const effortNum = parseFloat(v.man_days_consumed) || 1.0

                              return (
                                <div
                                  key={i}
                                  onClick={() => navigate(`${basePath}/visits/${v.id}`)}
                                  style={{
                                    padding: '10px 14px',
                                    background: '#fff',
                                    border: `1px solid ${BORDER}`,
                                    borderRadius: 6,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    transition: 'all 0.15s ease',
                                  }}
                                  onMouseEnter={e => (e.currentTarget.style.borderColor = '#93c5fd')}
                                  onMouseLeave={e => (e.currentTarget.style.borderColor = BORDER)}
                                >
                                  <div>
                                    <div style={{ fontWeight: 600, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                      <span>{v.visit_number} • {fmtDate(v.check_in_time || v.created_at || v.visit_date)}</span>
                                      <span style={{
                                        background: '#f1f5f9',
                                        color: '#334155',
                                        border: '1px solid #e2e8f0',
                                        padding: '1px 6px',
                                        borderRadius: 4,
                                        fontSize: 11,
                                        fontWeight: 700,
                                      }}>
                                        {effortNum} Day{effortNum > 1 ? 's' : ''} ({Math.round(effortNum * 8)}h)
                                      </span>
                                    </div>
                                    <div style={{ color: '#64748b', fontSize: 11.5, marginTop: 3, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                                      <span>Engineer: <strong style={{ color: '#334155' }}>{v.engineer_name || 'Assigned Engineer'}</strong></span>
                                      {visitSupporting.length > 0 && (
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                          <span style={{ color: '#cbd5e1' }}>•</span>
                                          <span style={{ color: '#64748b' }}>Supporting:</span>
                                          {visitSupporting.map(s => (
                                            <span
                                              key={s.id}
                                              style={{
                                                background: '#f1f5f9',
                                                color: '#0369a1',
                                                padding: '1px 6px',
                                                borderRadius: 8,
                                                fontSize: 10.5,
                                                fontWeight: 600,
                                              }}
                                            >
                                              ● {s.full_name || s.username}
                                            </span>
                                          ))}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <span style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    padding: '2px 8px',
                                    borderRadius: 99,
                                    background: vs.bg,
                                    color: vs.color,
                                  }}>
                                    {vs.label}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })()}
                </div>
              ) : (
                <div style={{
                  padding: 24,
                  textAlign: 'center',
                  background: '#f8fafc',
                  borderRadius: 8,
                  border: `1px dashed #cbd5e1`,
                }}>
                  <div style={{ fontWeight: 600, color: PRIMARY, fontSize: 13.5 }}>
                    No Commissioning Ticket Raised Yet
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', margin: '4px 0 14px' }}>
                    Raise a service ticket to dispatch engineers and track on-site installation work.
                  </div>
                  <button
                    onClick={handleOpenRaiseTicket}
                    className="btn-primary"
                    style={{ fontSize: 12 }}
                  >
                    + Raise Ticket Now
                  </button>
                </div>
              )}
            </div>

            {/* Site Documentation & Attachments (FilesGrid Style) */}
            <div style={{
              background: '#fff',
              borderRadius: 12,
              border: `1px solid ${BORDER}`,
              padding: '20px 24px',
              boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
            }}>
              <div style={{
                fontSize: 15,
                fontWeight: 700,
                color: PRIMARY,
                marginBottom: 16,
                paddingBottom: 12,
                borderBottom: '1px solid #f3f4f6',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <span>Site Drawings & Documents</span>
                <button
                  onClick={() => setShowDocUploadModal(true)}
                  className="btn-outline"
                  style={{ padding: '4px 10px', fontSize: 11.5 }}
                >
                  + Upload Document
                </button>
              </div>

              {documents.length === 0 ? (
                <div style={{
                  padding: 24,
                  textAlign: 'center',
                  background: '#f8fafc',
                  borderRadius: 6,
                  border: '1px dashed #cbd5e1',
                  color: '#94a3b8',
                  fontSize: 12.5,
                }}>
                  No site drawings or documents attached yet.
                  <div style={{ marginTop: 6, fontSize: 11.5, color: '#64748b' }}>
                    Attach GA Layouts, P&ID Diagrams, or Pre-Commissioning checklists.
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {documents.map((doc, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        border: `1.5px solid ${idx === 0 ? '#3b82f6' : '#e5e7eb'}`,
                        borderRadius: 8,
                        padding: '12px 14px',
                        background: idx === 0 ? '#EEF3FF' : '#fafafa',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                        <div style={{
                          width: 38,
                          height: 38,
                          borderRadius: 8,
                          background: idx === 0 ? '#dbeafe' : '#f3f4f6',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#122C41" strokeWidth={2}>
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                          </svg>
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: idx === 0 ? PRIMARY : '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {doc.title || doc.doc_number || 'Document'}
                          </div>
                          <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
                            {DOC_TYPES[doc.doc_type] || doc.doc_type} • Rev: {doc.revision || 'R0'} • {fmtDate(doc.created_at)}
                          </div>
                        </div>
                      </div>

                      {doc.file && (
                        <div style={{ display: 'flex', gap: 6, flexShrink: 0, marginLeft: 8 }}>
                          <a
                            href={doc.file}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#6b7280', display: 'flex', padding: 6, borderRadius: 4, background: '#fff', border: `1px solid ${BORDER}` }}
                            title="Preview File"
                          >
                            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          </a>
                          <a
                            href={doc.file}
                            download
                            style={{ color: '#6b7280', display: 'flex', padding: 6, borderRadius: 4, background: '#fff', border: `1px solid ${BORDER}` }}
                            title="Download File"
                          >
                            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <polyline points="7 10 12 15 17 10" />
                              <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>

      </div>

      {/* ── MODAL 1: Raise Service Ticket ── */}
      {showRaiseTicketModal && (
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
              Raise Commissioning Service Ticket
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              Site: <strong>{site.site_number}</strong> • Customer: <strong>{site.customer_name}</strong>
            </p>

            <form onSubmit={handleConfirmRaiseTicket}>
              <div style={{ display: 'grid', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Ticket Type *
                    </label>
                    <select
                      value={ticketForm.ticket_type}
                      onChange={e => setTicketForm({ ...ticketForm, ticket_type: e.target.value })}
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
                      value={ticketForm.priority}
                      onChange={e => setTicketForm({ ...ticketForm, priority: e.target.value })}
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
                      value={ticketForm.assigned_engineer}
                      onChange={e => {
                        const newId = e.target.value
                        setTicketForm(prev => ({
                          ...prev,
                          assigned_engineer: newId,
                          secondary_engineers: prev.secondary_engineers.filter(x => String(x) !== String(newId)),
                        }))
                      }}
                      className="filter-input"
                    >
                      <option value="">-- Assign Later --</option>
                      {engineers.map(eng => {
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
                      value={ticketForm.sla_deadline}
                      onChange={e => setTicketForm({ ...ticketForm, sla_deadline: e.target.value })}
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
                      {ticketForm.secondary_engineers.length} selected
                    </span>
                  </div>
                  <div className="thin-scrollbar" style={{ maxHeight: 120, overflowY: 'auto', border: `1px solid ${BORDER}`, borderRadius: 6, padding: '6px 10px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {engineers
                      .filter(eng => String(eng.user || eng.user_detail?.id || eng.id) !== String(ticketForm.assigned_engineer))
                      .map(eng => {
                        const userId = eng.user || eng.user_detail?.id || eng.id
                        const isChecked = ticketForm.secondary_engineers.some(x => String(x) === String(userId))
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
                                  setTicketForm(prev => ({ ...prev, secondary_engineers: [...prev.secondary_engineers, userId] }))
                                } else {
                                  setTicketForm(prev => ({
                                    ...prev,
                                    secondary_engineers: prev.secondary_engineers.filter(x => String(x) !== String(userId)),
                                  }))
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
                    {engineers.filter(eng => String(eng.user || eng.user_detail?.id || eng.id) !== String(ticketForm.assigned_engineer)).length === 0 && (
                      <div style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', padding: '6px 0' }}>
                        No additional engineers available to assign.
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                    Scope & Work Description *
                  </label>
                  <textarea
                    rows={3}
                    value={ticketForm.problem_description}
                    onChange={e => setTicketForm({ ...ticketForm, problem_description: e.target.value })}
                    className="filter-input"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  onClick={() => setShowRaiseTicketModal(false)}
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

      {/* ── MODAL 2: Edit Target Date & Readiness ── */}
      {showEditReadinessModal && (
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
            maxWidth: 520,
            padding: 24,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 18, color: PRIMARY, fontWeight: 700 }}>
              Edit Site Readiness & Target Date
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              Site: <strong>{site.site_number}</strong>
            </p>

            <form onSubmit={handleSaveReadiness}>
              <div style={{ display: 'grid', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                    Target Visit Date
                  </label>
                  <input
                    type="date"
                    value={editForm.target_visit_date}
                    onChange={e => setEditForm({ ...editForm, target_visit_date: e.target.value })}
                    className="filter-input"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Contact Person
                    </label>
                    <input
                      type="text"
                      value={editForm.contact_person}
                      onChange={e => setEditForm({ ...editForm, contact_person: e.target.value })}
                      placeholder="e.g. Mr. Sharma"
                      className="filter-input"
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Contact Phone
                    </label>
                    <input
                      type="text"
                      value={editForm.contact_phone}
                      onChange={e => setEditForm({ ...editForm, contact_phone: e.target.value })}
                      placeholder="+91..."
                      className="filter-input"
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                    Logistics / Readiness Notes
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.notes}
                    onChange={e => setEditForm({ ...editForm, notes: e.target.value })}
                    placeholder="Civil foundation readiness, client safety pass approval status, etc."
                    className="filter-input"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  onClick={() => setShowEditReadinessModal(false)}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="btn-primary"
                >
                  {submittingEdit ? 'Saving...' : 'Save Updates'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 3: Close Site Confirmation ── */}
      {showCloseModal && (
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
            maxWidth: 480,
            padding: 24,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 18, color: '#dc2626', fontWeight: 700 }}>
              Close Commissioning Site
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#475569' }}>
              Are you sure you want to mark <strong>{site.site_number}</strong> as Closed?
              This indicates that all equipment installation and customer handover has been completed.
            </p>

            <form onSubmit={handleConfirmCloseSite}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                  Closure Remarks / Handover Notes
                </label>
                <textarea
                  rows={3}
                  value={closeRemarks}
                  onChange={e => setCloseRemarks(e.target.value)}
                  placeholder="e.g. Commissioning protocol signed and handed over to plant head."
                  className="filter-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowCloseModal(false)}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingClose}
                  style={{
                    background: '#dc2626',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 18px',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {submittingClose ? 'Closing Site...' : 'Confirm Closure'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 4: Upload Site Document ── */}
      {showDocUploadModal && (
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
            maxWidth: 500,
            padding: 24,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 18, color: PRIMARY, fontWeight: 700 }}>
              Upload Site Document / Drawing
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              Attach engineering documents to <strong>{site.site_number}</strong>
            </p>

            <form onSubmit={handleUploadDocument}>
              <div style={{ display: 'grid', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                    Document Type *
                  </label>
                  <select
                    value={docForm.doc_type}
                    onChange={e => setDocForm({ ...docForm, doc_type: e.target.value })}
                    className="filter-input"
                  >
                    <option value="GA_DRAWING">GA & Assembly Drawing</option>
                    <option value="PID_DIAGRAM">P&ID Diagram</option>
                    <option value="SERVICE_REPORT">Pre-Commissioning Checklist</option>
                    <option value="SOP">Safety Induction / Clearance Form</option>
                    <option value="SITE_PHOTO">Site Photo</option>
                    <option value="OM_MANUAL">O&M Manual</option>
                    <option value="DATASHEET">Technical Datasheet</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                    Document Title *
                  </label>
                  <input
                    type="text"
                    value={docForm.title}
                    onChange={e => setDocForm({ ...docForm, title: e.target.value })}
                    placeholder="e.g. Sampling System GA Layout Rev 2"
                    className="filter-input"
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Revision
                    </label>
                    <input
                      type="text"
                      value={docForm.revision}
                      onChange={e => setDocForm({ ...docForm, revision: e.target.value })}
                      placeholder="R0, R1, etc."
                      className="filter-input"
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                      Select File *
                    </label>
                    <input
                      type="file"
                      onChange={e => setDocForm({ ...docForm, file: e.target.files[0] })}
                      style={{
                        width: '100%',
                        padding: '6px 0',
                        fontSize: 12,
                        fontFamily: FONT,
                      }}
                      required
                    />
                  </div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', color: '#334155' }}>
                  <input
                    type="checkbox"
                    checked={docForm.is_customer_accessible}
                    onChange={e => setDocForm({ ...docForm, is_customer_accessible: e.target.checked })}
                  />
                  <span>Make accessible to customer in portal</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  onClick={() => setShowDocUploadModal(false)}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingDoc}
                  className="btn-primary"
                >
                  {uploadingDoc ? 'Uploading...' : 'Upload File'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </Page>
  )
}
