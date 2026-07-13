// pages/manager/projects/CreateProject.jsx
import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"
const LABEL = '#6b7280'
const TEXT = '#111827'

// ─── Icons ──────────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = 'currentColor', strokeWidth = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  check: 'M20 6L9 17l-5-5',
  fileText: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8',
  building: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  chevronDown: 'M6 9l6 6 6-6',
  chevronUp: 'M18 15l-6-6-6 6',
  package: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM12 22V12',
  rupee: 'M6 8h8M6 16h8M9 18V6',
  clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6v6l4 2',
  tag: 'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01',
  x: 'M18 6L6 18M6 6l12 12',
}

// ─── Helper Functions ──────────────────────────────────────────────────────────
const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const todayISO = () => new Date().toISOString().split('T')[0]
const fmtDate = (str) => str ? new Date(str).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

// ─── Status Badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    PENDING: { bg: '#fef3c7', color: '#92400e', label: 'Pending' },
    DRAFT: { bg: '#e5e7eb', color: '#4b5563', label: 'Draft' },
    CONVERTED: { bg: '#d1fae5', color: '#065f46', label: 'Converted' },
    CANCELLED: { bg: '#fee2e2', color: '#991b1b', label: 'Cancelled' },
  }
  const s = map[status] || { bg: '#f3f4f6', color: '#6b7280', label: status || '—' }
  return (
    <span style={{
      display: 'inline-flex',
      padding: '3px 12px',
      borderRadius: 99,
      fontSize: 11,
      fontWeight: 600,
      background: s.bg,
      color: s.color,
      fontFamily: FONT,
    }}>
      {s.label}
    </span>
  )
}

// ─── OA Detail Panel ──────────────────────────────────────────────────────────
function OADetailPanel({ oa, onClose }) {
  if (!oa) return null

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15,23,42,0.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      backdropFilter: 'blur(4px)',
      padding: 20,
      animation: 'fadeIn .2s ease',
    }}>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:scale(0.98); } to { opacity:1; transform:scale(1); } }
        @keyframes slideDown { from { opacity:0; transform:translateY(-12px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
      
      <div style={{
        background: '#fff',
        borderRadius: 16,
        maxWidth: 820,
        width: '100%',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 25px 60px rgba(0,0,0,0.25)',
        animation: 'slideDown .25s ease',
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 28px',
          borderBottom: `1px solid ${BORDER}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: LABEL, textTransform: 'uppercase', letterSpacing: '.06em' }}>
              Order Acknowledgement
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 2 }}>
              <span style={{ fontSize: 18, fontWeight: 700, color: PRIMARY }}>{oa.oa_number}</span>
              <StatusBadge status={oa.status} />
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: 'none',
              background: '#f3f4f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'background .15s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#e5e7eb'}
            onMouseLeave={e => e.currentTarget.style.background = '#f3f4f6'}
          >
            <Icon d={ic.x} size={18} color="#6b7280" />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          {/* Customer & Order Info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: LABEL, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 6 }}>
                Customer
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: TEXT }}>{oa.customer_name}</div>
              <div style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{oa.enquiry_number}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: LABEL, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 6 }}>
                Order Value
              </div>
              <div style={{ fontSize: 18, fontWeight: 700, color: PRIMARY }}>
                {oa.currency} {fmt(oa.total_value)}
              </div>
            </div>
          </div>

          {/* Line Items */}
          {oa.line_items && oa.line_items.length > 0 && (
            <div>
              <div style={{
                fontSize: 13,
                fontWeight: 700,
                color: PRIMARY,
                marginBottom: 12,
                paddingBottom: 10,
                borderBottom: `1px solid ${BORDER}`,
              }}>
                Line Items
              </div>
              <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc' }}>
                      <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: LABEL, textTransform: 'uppercase', letterSpacing: '.04em' }}>#</th>
                      <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: LABEL, textTransform: 'uppercase', letterSpacing: '.04em' }}>Part No.</th>
                      <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: LABEL, textTransform: 'uppercase', letterSpacing: '.04em' }}>Description</th>
                      <th style={{ padding: '10px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: LABEL, textTransform: 'uppercase', letterSpacing: '.04em' }}>Qty</th>
                      <th style={{ padding: '10px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: LABEL, textTransform: 'uppercase', letterSpacing: '.04em' }}>Unit Price</th>
                      <th style={{ padding: '10px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: LABEL, textTransform: 'uppercase', letterSpacing: '.04em' }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {oa.line_items.map((item, idx) => (
                      <tr key={idx} style={{ borderBottom: `1px solid ${BORDER}` }}>
                        <td style={{ padding: '10px 14px', color: '#9ca3af', fontWeight: 600 }}>{idx + 1}</td>
                        <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontSize: 12, color: '#4b5563' }}>
                          {item.part_no || '—'}
                        </td>
                        <td style={{ padding: '10px 14px', maxWidth: 200 }}>
                          <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.description || '—'}
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600 }}>{item.quantity}</td>
                        <td style={{ padding: '10px 14px', textAlign: 'right' }}>{oa.currency} {fmt(item.unit_price)}</td>
                        <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, color: PRIMARY }}>{oa.currency} {fmt(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function CreateProject() {
  const navigate = useNavigate()

  // State
  const [oas, setOas] = useState([])
  const [loadingOas, setLoadingOas] = useState(true)
  const [oaError, setOaError] = useState(null)
  const [managers, setManagers] = useState([])
  const [loadingManagers, setLoadingManagers] = useState(true)
  const [selectedOaId, setSelectedOaId] = useState(null)
  const [projectManagerId, setProjectManagerId] = useState('')
  const [startDate, setStartDate] = useState(todayISO())
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [detailOa, setDetailOa] = useState(null)

  // ─── Data Loading ─────────────────────────────────────────────────────────────
  const loadOas = useCallback(async () => {
    setLoadingOas(true)
    setOaError(null)
    try {
      const response = await api.get('/projects/available-oas/')
      let data = []
      if (response.data) {
        if (Array.isArray(response.data)) data = response.data
        else if (response.data.results) data = response.data.results
        else if (response.data.data) data = response.data.data
      }
      setOas(data)
    } catch (error) {
      console.error('Error loading OAs:', error)
      setOaError('Could not load available order acknowledgements.')
    } finally {
      setLoadingOas(false)
    }
  }, [])

  const loadManagers = useCallback(async () => {
    setLoadingManagers(true)
    try {
      const response = await api.get('/projects/eligible-managers/')
      let data = []
      if (response.data) {
        if (Array.isArray(response.data)) data = response.data
        else if (response.data.results) data = response.data.results
        else if (response.data.data) data = response.data.data
      }
      setManagers(data)
    } catch (error) {
      console.error('Error loading managers:', error)
    } finally {
      setLoadingManagers(false)
    }
  }, [])

  useEffect(() => {
    loadOas()
    loadManagers()
  }, [loadOas, loadManagers])

  // ─── Computed ─────────────────────────────────────────────────────────────────
  const selectedOa = useMemo(() => oas.find(o => o.oa_id === selectedOaId) || null, [oas, selectedOaId])

  const filteredOas = useMemo(() => {
    if (!searchQuery.trim()) return oas
    const q = searchQuery.toLowerCase().trim()
    return oas.filter(oa =>
      oa.oa_number?.toLowerCase().includes(q) ||
      oa.customer_name?.toLowerCase().includes(q) ||
      oa.enquiry_number?.toLowerCase().includes(q)
    )
  }, [oas, searchQuery])

  // ─── Handlers ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!selectedOaId) {
      setSubmitError('Please select an Order Acknowledgement to continue.')
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    try {
      const payload = { oa_id: selectedOaId, start_date: startDate }
      if (projectManagerId) payload.project_manager_id = projectManagerId

      const res = await api.post('/projects/create-from-oa/', payload)
      navigate(`/manager/projects/${res.data.id}`)
    } catch (e) {
      console.error(e)
      const data = e.response?.data
      const msg = data?.detail || data?.oa_id || data?.project_manager_id || data?.start_date
      setSubmitError(Array.isArray(msg) ? msg[0] : msg || 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleViewDetail = (oa) => {
    setDetailOa(oa)
  }

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        
        input:focus, select:focus { 
          outline: none; 
          border-color: ${ACCENT} !important; 
          box-shadow: 0 0 0 3px ${ACCENT}18 !important; 
        }
        input, select { font-family: ${FONT} !important; }
        
        .oa-card {
          transition: all .15s;
          cursor: pointer;
          position: relative;
        }
        .oa-card:hover { 
          border-color: ${ACCENT}; 
          background: #f8fbff; 
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(30,136,229,0.08);
        }
        .oa-card.selected { 
          border-color: ${ACCENT}; 
          background: #f0f7ff; 
          box-shadow: 0 0 0 3px ${ACCENT}15;
        }
        
        .btn-primary {
          background: ${PRIMARY}; 
          color: #fff; 
          border: none;
          padding: 11px 28px; 
          border-radius: 9px; 
          font-size: 13.5px; 
          font-weight: 700;
          cursor: pointer; 
          font-family: ${FONT}; 
          display: inline-flex; 
          align-items: center; 
          gap: 8px;
          transition: background .15s, transform .1s;
        }
        .btn-primary:hover:not(:disabled) { 
          background: #1a3f5c; 
          transform: translateY(-1px);
        }
        .btn-primary:disabled { 
          opacity: .55; 
          cursor: not-allowed; 
          transform: none;
        }

        .btn-outline {
          border: 1.5px solid ${BORDER}; 
          background: #fff; 
          color: #374151;
          padding: 10px 20px; 
          border-radius: 9px; 
          font-size: 13.5px; 
          font-weight: 600;
          cursor: pointer; 
          font-family: ${FONT}; 
          display: inline-flex; 
          align-items: center; 
          gap: 7px;
          transition: background .15s;
        }
        .btn-outline:hover { 
          background: #f1f5f9; 
        }
        
        .btn-ghost {
          background: none;
          border: none;
          color: ${ACCENT};
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: ${FONT};
          padding: 4px 8px;
          border-radius: 6px;
          transition: background .15s;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .btn-ghost:hover {
          background: #e3f2fd;
        }
        
        .scrollbar-thin::-webkit-scrollbar {
          width: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #c1c7cd;
          border-radius: 10px;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: #a0a7ae;
        }
      `}</style>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28 }}>
          <button
            onClick={() => navigate(-1)}
            className="btn-outline"
            style={{ width: 38, height: 38, padding: 0, justifyContent: 'center' }}
          >
            <Icon d={ic.arrowLeft} size={17} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.3px' }}>
              Create New Project
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: '#6b7280' }}>
              Select a confirmed order acknowledgement to start a new project
            </p>
          </div>
        </div>

        {/* ── STEP 1: SELECT OA ── */}
        <div style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 14,
          padding: '24px 28px',
          marginBottom: 18,
          boxShadow: '0 1px 6px rgba(0,0,0,0.04)',
          transition: 'box-shadow .2s',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <span style={{
              width: 26,
              height: 26,
              borderRadius: '50%',
              background: PRIMARY,
              color: '#fff',
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>1</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: PRIMARY }}>Select Order Acknowledgement</span>
            <span style={{ fontSize: 12, color: '#9ca3af', marginLeft: 'auto', fontWeight: 500 }}>
              {oas.length} available
            </span>
          </div>

          {/* Search */}
          {oas.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <input
                type="text"
                placeholder="Search by OA number, customer, or enquiry..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 14px',
                  border: `1.5px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 13.5,
                  fontFamily: FONT,
                  color: TEXT,
                  background: '#fafafa',
                  transition: 'border-color .15s, box-shadow .15s',
                  outline: 'none',
                }}
                onFocus={e => {
                  e.currentTarget.style.borderColor = ACCENT
                  e.currentTarget.style.boxShadow = `0 0 0 3px ${ACCENT}18`
                }}
                onBlur={e => {
                  e.currentTarget.style.borderColor = BORDER
                  e.currentTarget.style.boxShadow = 'none'
                }}
              />
            </div>
          )}

          {/* OA List */}
          {loadingOas ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 50, color: '#94a3b8' }}>
              <div style={{ width: 20, height: 20, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
              Loading available order acknowledgements...
            </div>
          ) : oaError ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: 40, color: '#dc2626' }}>
              <Icon d={ic.alertCircle} size={30} color="#dc2626" />
              <span style={{ fontSize: 13.5 }}>{oaError}</span>
              <button className="btn-outline" onClick={loadOas}>Retry</button>
            </div>
          ) : filteredOas.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: 50, color: '#94a3b8' }}>
              <Icon d={ic.inbox} size={36} color="#cbd5e1" />
              <div style={{ fontSize: 15, fontWeight: 600, color: '#64748b' }}>
                {searchQuery ? 'No matching order acknowledgements' : 'No order acknowledgements available'}
              </div>
              <div style={{ fontSize: 13, textAlign: 'center', maxWidth: 380, color: '#94a3b8' }}>
                {searchQuery 
                  ? 'Try adjusting your search terms'
                  : 'Only CONVERTED order acknowledgements without an existing project show up here.'}
              </div>
              {searchQuery && (
                <button className="btn-ghost" onClick={() => setSearchQuery('')}>
                  <Icon d={ic.x} size={14} /> Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="scrollbar-thin" style={{ maxHeight: 440, overflowY: 'auto', marginRight: -4, paddingRight: 4 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {filteredOas.map(oa => {
                  const isSelected = oa.oa_id === selectedOaId
                  return (
                    <div
                      key={oa.oa_id}
                      className={`oa-card${isSelected ? ' selected' : ''}`}
                      onClick={() => setSelectedOaId(oa.oa_id)}
                      style={{
                        border: `1.5px solid ${isSelected ? ACCENT : BORDER}`,
                        borderRadius: 10,
                        padding: '16px 18px',
                        display: 'grid',
                        gridTemplateColumns: 'auto 1fr auto',
                        alignItems: 'center',
                        gap: 14,
                      }}
                    >
                      {/* Radio */}
                      <div style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        flexShrink: 0,
                        border: `2px solid ${isSelected ? ACCENT : '#d1d5db'}`,
                        background: isSelected ? ACCENT : '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all .15s',
                      }}>
                        {isSelected && <Icon d={ic.check} size={12} color="#fff" strokeWidth={3} />}
                      </div>

                      {/* Content */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, color: PRIMARY, fontFamily: 'monospace', fontSize: 14 }}>
                            {oa.oa_number}
                          </span>
                          <StatusBadge status={oa.status} />
                        </div>
                        <div style={{ display: 'flex', gap: 20, marginTop: 4, fontSize: 13, color: '#374151', flexWrap: 'wrap' }}>
                          <span>
                            <span style={{ color: '#9ca3af' }}>Customer:</span>{' '}
                            <strong>{oa.customer_name}</strong>
                          </span>
                          <span>
                            <span style={{ color: '#9ca3af' }}>Enquiry:</span>{' '}
                            {oa.enquiry_number}
                          </span>
                          <span>
                            <span style={{ color: '#9ca3af' }}>Value:</span>{' '}
                            <strong style={{ color: PRIMARY }}>
                              {oa.currency} {fmt(oa.total_value)}
                            </strong>
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        <button
                          className="btn-ghost"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleViewDetail(oa)
                          }}
                          style={{ padding: '6px 10px' }}
                        >
                          <Icon d={ic.eye} size={15} color={ACCENT} />
                          <span style={{ fontSize: 12 }}>View</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── STEP 2: PROJECT DETAILS ── */}
        <div style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 14,
          padding: '24px 28px',
          marginBottom: 18,
          boxShadow: '0 1px 6px rgba(0,0,0,0.04)',
          opacity: selectedOaId ? 1 : 0.5,
          pointerEvents: selectedOaId ? 'auto' : 'none',
          transition: 'opacity .25s',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <span style={{
              width: 26,
              height: 26,
              borderRadius: '50%',
              background: PRIMARY,
              color: '#fff',
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>2</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: PRIMARY }}>Project Details</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
            <div>
              <label style={{
                fontSize: 12,
                fontWeight: 600,
                color: LABEL,
                display: 'block',
                marginBottom: 6,
                textTransform: 'uppercase',
                letterSpacing: '.04em',
              }}>
                Project Manager <span style={{ fontWeight: 400, textTransform: 'none', color: '#9ca3af' }}>(optional)</span>
              </label>
              <select
                value={projectManagerId}
                onChange={e => setProjectManagerId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: `1.5px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 13.5,
                  fontFamily: FONT,
                  color: TEXT,
                  background: '#fff',
                  appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 14px center',
                  paddingRight: 38,
                  cursor: 'pointer',
                  transition: 'border-color .15s, box-shadow .15s',
                }}
                disabled={loadingManagers}
              >
                <option value="">{loadingManagers ? 'Loading managers...' : '— Unassigned —'}</option>
                {managers.map(m => (
                  <option key={m.user_id} value={m.user_id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{
                fontSize: 12,
                fontWeight: 600,
                color: LABEL,
                display: 'block',
                marginBottom: 6,
                textTransform: 'uppercase',
                letterSpacing: '.04em',
              }}>
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: `1.5px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 13.5,
                  fontFamily: FONT,
                  color: TEXT,
                  background: '#fff',
                  transition: 'border-color .15s, box-shadow .15s',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {/* Auto-filled summary */}
          {selectedOa && (
            <div style={{
              marginTop: 20,
              padding: '16px 20px',
              background: '#f9fafb',
              border: `1px solid ${BORDER}`,
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: LABEL, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 4 }}>
                  Auto-filled from {selectedOa.oa_number}
                </div>
                <div style={{ display: 'flex', gap: 24, fontSize: 13, flexWrap: 'wrap' }}>
                  <span>
                    <span style={{ color: '#6b7280' }}>Project Name:</span>{' '}
                    <strong style={{ color: PRIMARY }}>{selectedOa.enquiry_number} — {selectedOa.customer_name}</strong>
                  </span>
                  <span>
                    <span style={{ color: '#6b7280' }}>Contract Value:</span>{' '}
                    <strong style={{ color: PRIMARY }}>{selectedOa.currency} {fmt(selectedOa.total_value)}</strong>
                  </span>
                </div>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                color: '#6b7280',
                background: '#fff',
                padding: '4px 12px',
                borderRadius: 6,
                border: `1px solid ${BORDER}`,
              }}>
                <Icon d={ic.check} size={13} color="#22c55e" />
                Ready to create
              </div>
            </div>
          )}
        </div>

        {/* ── ERROR ── */}
        {submitError && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '14px 18px',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 10,
            color: '#dc2626',
            fontSize: 13.5,
            marginBottom: 18,
            animation: 'fadeIn .2s ease',
          }}>
            <Icon d={ic.alertCircle} size={18} color="#dc2626" />
            {submitError}
          </div>
        )}

        {/* ── ACTIONS ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ fontSize: 13, color: '#9ca3af' }}>
            {selectedOaId ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Icon d={ic.check} size={14} color="#22c55e" />
                1 order acknowledgement selected
              </span>
            ) : (
              <span>No selection</span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-outline" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button
              className="btn-primary"
              onClick={handleSubmit}
              disabled={!selectedOaId || submitting}
            >
              {submitting ? (
                <>
                  <div style={{ width: 16, height: 16, border: `2px solid rgba(255,255,255,.3)`, borderTopColor: '#fff', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
                  Creating Project…
                </>
              ) : (
                <>
                  <Icon d={ic.fileText} size={15} color="#fff" />
                  Create Project
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── OA Detail Modal ── */}
      {detailOa && (
        <OADetailPanel oa={detailOa} onClose={() => setDetailOa(null)} />
      )}
    </div>
  )
}