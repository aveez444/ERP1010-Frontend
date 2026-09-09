// src/pages/shared/qc/NCRDetail.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmtDate = d => (d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—')

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  checkCircle: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3',
  fileText: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8',
  check: 'M20 6L9 17l-5-5',
}

const STATUS_MAP = {
  OPEN: { label: 'Open', bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
  UNDER_REVIEW: { label: 'Under Review', bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  CLOSED: { label: 'Closed', bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
}

const DISPOSITIONS = [
  { value: 'RETURN_TO_VENDOR', label: 'Return to Vendor (RTV)', desc: 'Ship defective lot back to supplier for credit/replacement.' },
  { value: 'SCRAP', label: 'Scrap Item', desc: 'Material cannot be salvaged and will be discarded.' },
  { value: 'REWORK', label: 'Rework Internal', desc: 'Issue to workshop for modification / re-machining.' },
  { value: 'ACCEPT_DEVIATION', label: 'Accept with Deviation (Concession)', desc: 'Engineering/Customer approved usage despite out-of-spec.' },
]

export default function NCRDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()

  const [ncr, setNcr] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  // Manager Resolution Form
  const [disposition, setDisposition] = useState('')
  const [rootCause, setRootCause] = useState('')
  const [correctiveAction, setCorrectiveAction] = useState('')

  const fetchNCR = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await api.get(`/qc/ncr/${id}/`)
      const data = res.data
      setNcr(data)
      if (data.disposition) setDisposition(data.disposition)
      if (data.root_cause) setRootCause(data.root_cause)
      if (data.corrective_action) setCorrectiveAction(data.corrective_action)
    } catch (err) {
      console.error('Failed to load NCR:', err)
      setError(err.response?.data?.detail || 'Failed to load NCR details.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchNCR()
  }, [fetchNCR])

  const handleResolveNCR = async (e) => {
    e.preventDefault()
    if (!disposition) {
      alert('Please select a disposition decision.')
      return
    }

    try {
      setActionLoading(true)
      const res = await api.post(`/qc/ncr/${id}/close/`, {
        disposition,
        root_cause: rootCause,
        corrective_action: correctiveAction,
      })
      setNcr(res.data)
      alert(`NCR successfully closed with disposition: ${disposition}`)
    } catch (err) {
      console.error('Failed to resolve NCR:', err)
      alert(err.response?.data?.detail || err.response?.data?.disposition || 'Failed to resolve NCR.')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b', fontFamily: FONT }}>
        <Icon d={ic.refresh} size={30} color="#94a3b8" />
        <p style={{ marginTop: 12, fontSize: 14 }}>Loading NCR #{id}...</p>
      </div>
    )
  }

  if (error || !ncr) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#dc2626', fontFamily: FONT }}>
        <p style={{ fontSize: 16, fontWeight: 600 }}>{error || 'NCR record not found.'}</p>
        <button
          onClick={() => navigate(`/${role}/qc/ncrs`)}
          style={{
            marginTop: 12,
            padding: '8px 16px',
            background: PRIMARY,
            color: '#fff',
            border: 'none',
            borderRadius: 7,
            cursor: 'pointer',
          }}
        >
          Back to NCR List
        </button>
      </div>
    )
  }

  const s = STATUS_MAP[ncr.status] || { label: ncr.status, bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  const isClosed = ncr.status === 'CLOSED'
  const isManager = role === 'manager'

  return (
    <div style={{ padding: '24px 30px', fontFamily: FONT, color: '#1e293b', minHeight: '100vh', background: '#f8fafc' }}>
      {/* ── TOP BREADCRUMB ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <button
          onClick={() => navigate(`/${role}/qc/ncrs`)}
          style={{
            background: 'none',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: 0,
          }}
        >
          <Icon d={ic.arrowLeft} size={16} /> Back to NCRs
        </button>

        <button
          onClick={fetchNCR}
          style={{
            background: '#fff',
            border: `1px solid ${BORDER}`,
            color: '#334155',
            padding: '7px 14px',
            borderRadius: 7,
            fontSize: 12.5,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
          }}
        >
          <Icon d={ic.refresh} size={14} /> Refresh
        </button>
      </div>

      {/* ── HEADER SUMMARY CARD ── */}
      <div
        style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          padding: '22px 24px',
          marginBottom: 20,
          boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${BORDER}`, paddingBottom: 16, marginBottom: 18 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>
                {ncr.ncr_number}
              </h1>
              <span
                style={{
                  background: s.bg,
                  color: s.color,
                  padding: '4px 12px',
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot }} />
                {s.label}
              </span>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
              Raised on {fmtDate(ncr.created_at)} by <strong>{ncr.raised_by_name || 'System Auto-Trigger'}</strong>
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: 12, color: '#64748b', display: 'block' }}>Related QC Inspection</span>
            {ncr.inspection_order ? (
              <Link
                to={`/${role}/qc/inspections/${ncr.inspection_order}`}
                style={{ color: ACCENT, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}
              >
                {ncr.qc_number || 'View Inspection'} →
              </Link>
            ) : (
              <span style={{ color: '#94a3b8' }}>Manual NCR</span>
            )}
          </div>
        </div>

        {/* Details Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, fontSize: 13 }}>
          <div>
            <span style={{ color: '#64748b', fontSize: 12, display: 'block' }}>Defective Item</span>
            <strong style={{ color: '#0f172a', fontSize: 14 }}>{ncr.item_code || '—'}</strong>
          </div>

          <div>
            <span style={{ color: '#64748b', fontSize: 12, display: 'block' }}>Vendor / Origin</span>
            <strong style={{ color: '#0f172a', fontSize: 13.5 }}>{ncr.vendor_name || 'Internal Production'}</strong>
          </div>

          <div>
            <span style={{ color: '#64748b', fontSize: 12, display: 'block' }}>Current Disposition</span>
            <strong style={{ color: ncr.disposition ? '#0284c7' : '#94a3b8', fontSize: 13 }}>
              {ncr.disposition ? ncr.disposition.replace(/_/g, ' ') : 'Pending Manager Review'}
            </strong>
          </div>

          {isClosed && (
            <div>
              <span style={{ color: '#64748b', fontSize: 12, display: 'block' }}>Closed By & Date</span>
              <strong style={{ color: '#0a9e6e' }}>{ncr.disposition_by_name || 'Manager'}</strong>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>{fmtDate(ncr.disposition_at)}</div>
            </div>
          )}
        </div>

        {/* Defect Description */}
        <div style={{ marginTop: 18, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '14px 16px' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#dc2626', display: 'block', marginBottom: 4 }}>
            DEFECT DESCRIPTION & CHECKLIST FAILURE:
          </span>
          <p style={{ margin: 0, fontSize: 13.5, color: '#7f1d1d', lineHeight: 1.5 }}>
            {ncr.description || 'No defect description provided.'}
          </p>
        </div>
      </div>

      {/* ── RESOLUTION & CAPA SECTION ── */}
      <div
        style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          padding: '22px 24px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ marginBottom: 18 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>
            Disposition & Corrective Action (CAPA)
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
            {isClosed
              ? 'This NCR has been resolved and closed.'
              : isManager
              ? 'Managers can determine the disposition decision, document the root cause, and mandate corrective actions to close this NCR.'
              : 'Review ongoing resolution details. Only managers can close NCRs.'}
          </p>
        </div>

        {isClosed ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ padding: '14px 16px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#16a34a', display: 'block', marginBottom: 4 }}>
                APPROVED DISPOSITION:
              </span>
              <strong style={{ fontSize: 15, color: '#14532d' }}>
                {DISPOSITIONS.find((d) => d.value === ncr.disposition)?.label || ncr.disposition}
              </strong>
            </div>

            <div>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Root Cause Analysis
              </span>
              <div style={{ background: '#f8fafc', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '12px 14px', fontSize: 13.5, color: '#1e293b' }}>
                {ncr.root_cause || 'None recorded.'}
              </div>
            </div>

            <div>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                Corrective & Preventive Action (CAPA)
              </span>
              <div style={{ background: '#f8fafc', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '12px 14px', fontSize: 13.5, color: '#1e293b' }}>
                {ncr.corrective_action || 'None recorded.'}
              </div>
            </div>
          </div>
        ) : isManager ? (
          <form onSubmit={handleResolveNCR}>
            {/* Disposition Choice */}
            <div style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 8 }}>
                Select Disposition Decision *
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                {DISPOSITIONS.map((d) => (
                  <div
                    key={d.value}
                    onClick={() => setDisposition(d.value)}
                    style={{
                      border: disposition === d.value ? `2px solid ${PRIMARY}` : `1px solid ${BORDER}`,
                      background: disposition === d.value ? '#f0f4f8' : '#fff',
                      borderRadius: 8,
                      padding: '12px 14px',
                      cursor: 'pointer',
                      transition: 'border-color 0.1s',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong style={{ fontSize: 13, color: PRIMARY }}>{d.label}</strong>
                      {disposition === d.value && <Icon d={ic.check} size={15} color={PRIMARY} />}
                    </div>
                    <p style={{ margin: 0, fontSize: 11.5, color: '#64748b', lineHeight: 1.4 }}>{d.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Root Cause */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                Root Cause Analysis (Why did this defect occur?)
              </label>
              <textarea
                rows={3}
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="e.g. Tooling wear, raw material supplier deviation, improper heat treatment..."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: FONT,
                  outline: 'none',
                  resize: 'vertical',
                }}
              />
            </div>

            {/* Corrective Action */}
            <div style={{ marginBottom: 22 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                Corrective & Preventive Action (CAPA)
              </label>
              <textarea
                rows={3}
                value={correctiveAction}
                onChange={(e) => setCorrectiveAction(e.target.value)}
                placeholder="e.g. Issued CAR to supplier, replaced drill bit, updated inspection tolerances..."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: FONT,
                  outline: 'none',
                  resize: 'vertical',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="submit"
                disabled={actionLoading}
                style={{
                  padding: '10px 22px',
                  background: '#16a34a',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Icon d={ic.checkCircle} size={15} color="#fff" /> Resolve & Close NCR
              </button>
            </div>
          </form>
        ) : (
          <div style={{ padding: '24px', background: '#f8fafc', borderRadius: 8, textAlign: 'center', color: '#64748b' }}>
            <p style={{ margin: 0, fontSize: 14 }}>
              This NCR is currently <strong>{ncr.status}</strong> and pending manager review and disposition.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
