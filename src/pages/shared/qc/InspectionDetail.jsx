// src/pages/shared/qc/InspectionDetail.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import api from '../../../api/axios'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'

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
  play: 'M5 3l14 9-14 9V3z',
  checkCircle: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3',
  xCircle: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  fileText: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
}

const STATUS_MAP = {
  PENDING: { label: 'Pending', bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  IN_PROGRESS: { label: 'In Progress', bg: '#eff6ff', color: '#1d4ed8', dot: '#3b82f6' },
  COMPLETED: { label: 'Completed', bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
}

const OUTCOME_MAP = {
  PASS: { label: 'Passed', bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  FAIL: { label: 'Failed', bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
  HOLD: { label: 'On Hold', bg: '#fff7ed', color: '#c2410c', dot: '#f97316' },
}

function StatusBadge({ status, map = STATUS_MAP, defaultLabel = '—' }) {
  const s = map[status] || { label: status || defaultLabel, bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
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
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {s.label}
    </span>
  )
}

export default function InspectionDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  // Evaluation Form State (parameter results map)
  // parameter_id -> { measured_value, status, remarks }
  const [checklist, setChecklist] = useState({})

  // Modals state
  const [showCloseModal, setShowCloseModal] = useState(false)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [showDispositionModal, setShowDispositionModal] = useState(false)
  const [showUploadModal, setShowUploadModal] = useState(false)

  // Close modal inputs
  const [closeOutcome, setCloseOutcome] = useState('PASS')
  const [closeRemarks, setCloseRemarks] = useState('')
  const [acceptedQty, setAcceptedQty] = useState('')

  // Assign modal inputs
  const [users, setUsers] = useState([])
  const [selectedInspectorId, setSelectedInspectorId] = useState('')

  // Disposition modal inputs
  const [dispOutcome, setDispOutcome] = useState('PASS')
  const [dispRemarks, setDispRemarks] = useState('')

  // Upload modal inputs
  const [uploadFile, setUploadFile] = useState(null)
  const [uploadDesc, setUploadDesc] = useState('')

  const fetchOrderDetail = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await api.get(`/qc/inspection-orders/${id}/`)
      const ord = res.data
      setOrder(ord)

      // Initialize checklist state from existing results or plan parameters
      const initialMap = {}
      const existingResults = ord.results || []
      const planParams = ord.plan_parameters || []

      // Combine plan parameters with any recorded results
      planParams.forEach((param) => {
        const foundResult = existingResults.find((r) => r.parameter === param.id)
        initialMap[param.id] = {
          parameter_id: param.id,
          parameter_name: param.parameter_name,
          parameter_type: param.parameter_type,
          acceptance_criteria: param.acceptance_criteria,
          measurement_unit: param.measurement_unit,
          min_value: param.min_value,
          max_value: param.max_value,
          is_mandatory: param.is_mandatory,
          measured_value: foundResult ? foundResult.measured_value : '',
          status: foundResult ? foundResult.status : 'PASS',
          remarks: foundResult ? foundResult.remarks : '',
        }
      })

      // If there are results not tied to planParams
      existingResults.forEach((r) => {
        if (!initialMap[r.parameter]) {
          initialMap[r.parameter] = {
            parameter_id: r.parameter,
            parameter_name: r.parameter_name || `Parameter #${r.parameter}`,
            parameter_type: r.parameter_type || 'GENERAL',
            acceptance_criteria: r.acceptance_criteria || '',
            measured_value: r.measured_value || '',
            status: r.status || 'PASS',
            remarks: r.remarks || '',
          }
        }
      })

      setChecklist(initialMap)
      setAcceptedQty(ord.sample_qty || '')
    } catch (err) {
      console.error('Failed to load inspection order:', err)
      setError(err.response?.data?.detail || 'Failed to load inspection order.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchOrderDetail()
  }, [fetchOrderDetail])

  // Fetch users when assign modal opens
  const openAssignModal = async () => {
    setShowAssignModal(true)
    if (users.length === 0) {
      try {
        const res = await api.get('/accounts/users/?role=all')
        setUsers(res.data || [])
      } catch (err) {
        console.error('Failed to fetch users:', err)
      }
    }
  }

  // ── Actions ──
  const handleStartInspection = async () => {
    if (!window.confirm('Start this inspection now?')) return
    try {
      setActionLoading(true)
      const res = await api.post(`/qc/inspection-orders/${id}/start/`)
      setOrder(res.data)
      alert('Inspection started!')
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to start inspection.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleAssignInspector = async () => {
    if (!selectedInspectorId) {
      alert('Please select an inspector.')
      return
    }
    try {
      setActionLoading(true)
      await api.post(`/qc/inspection-orders/${id}/assign/`, {
        inspector_id: selectedInspectorId,
      })
      setShowAssignModal(false)
      fetchOrderDetail()
      alert('Inspector assigned successfully.')
    } catch (err) {
      alert(err.response?.data?.detail || err.response?.data?.inspector_id || 'Failed to assign inspector.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCloseInspection = async () => {
    try {
      setActionLoading(true)
      const payload = {
        outcome: closeOutcome,
        remarks: closeRemarks,
        results: Object.values(checklist).map((p) => ({
          parameter_id: p.parameter_id,
          measured_value: String(p.measured_value || ''),
          status: p.status || 'PASS',
          remarks: p.remarks || '',
        })),
      }
      if (acceptedQty !== '' && !isNaN(acceptedQty)) {
        payload.accepted_qty = parseFloat(acceptedQty)
      }

      const res = await api.post(`/qc/inspection-orders/${id}/close/`, payload)
      setOrder(res.data)
      setShowCloseModal(false)

      if (closeOutcome === 'FAIL') {
        alert('Inspection closed as FAILED. An NCR has been automatically created.')
        navigate(`/${role}/qc/ncrs`)
      } else if (closeOutcome === 'HOLD') {
        alert('Inspection closed with HOLD status. It is now awaiting Manager disposition.')
      } else {
        alert('Inspection successfully completed and stock updated!')
      }
    } catch (err) {
      console.error('Failed to close inspection:', err)
      alert(err.response?.data?.detail || 'Failed to complete inspection.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleResolveDisposition = async () => {
    try {
      setActionLoading(true)
      const res = await api.post(`/qc/inspection-orders/${id}/disposition/`, {
        outcome: dispOutcome,
        remarks: dispRemarks,
      })
      setOrder(res.data)
      setShowDispositionModal(false)
      alert(`HOLD status resolved to ${dispOutcome}.`)
    } catch (err) {
      alert(err.response?.data?.detail || err.response?.data?.outcome || 'Failed to resolve disposition.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDownloadPDF = async () => {
    try {
      setActionLoading(true)
      const res = await api.get(`/qc/inspection-orders/${id}/report/pdf/`, {
        responseType: 'blob',
      })
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `QC-${order.qc_number || id}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Failed to download PDF:', err)
      alert('Failed to generate QC Certificate PDF.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleUploadAttachment = async (e) => {
    e.preventDefault()
    if (!uploadFile) {
      alert('Please select a file to upload.')
      return
    }
    try {
      setActionLoading(true)
      const formData = new FormData()
      formData.append('file', uploadFile)
      if (uploadDesc) formData.append('description', uploadDesc)

      await api.post(`/qc/inspection-orders/${id}/upload/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setShowUploadModal(false)
      setUploadFile(null)
      setUploadDesc('')
      fetchOrderDetail()
      alert('Attachment uploaded successfully.')
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to upload attachment.')
    } finally {
      setActionLoading(false)
    }
  }

  // Value change helper with numeric auto-evaluation against min/max
  const handleParamValueChange = (paramId, value) => {
    setChecklist((prev) => {
      const p = prev[paramId]
      if (!p) return prev

      let autoStatus = p.status
      if (p.min_value != null || p.max_value != null) {
        const num = parseFloat(value)
        if (!isNaN(num)) {
          const passMin = p.min_value == null || num >= parseFloat(p.min_value)
          const passMax = p.max_value == null || num <= parseFloat(p.max_value)
          autoStatus = passMin && passMax ? 'PASS' : 'FAIL'
        }
      }

      return {
        ...prev,
        [paramId]: {
          ...p,
          measured_value: value,
          status: autoStatus,
        },
      }
    })
  }

  const handleParamStatusChange = (paramId, status) => {
    setChecklist((prev) => ({
      ...prev,
      [paramId]: { ...prev[paramId], status },
    }))
  }

  const handleParamRemarksChange = (paramId, remarks) => {
    setChecklist((prev) => ({
      ...prev,
      [paramId]: { ...prev[paramId], remarks },
    }))
  }

  if (loading) {
    return (
      <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b', fontFamily: FONT }}>
        <Icon d={ic.refresh} size={30} color="#94a3b8" />
        <p style={{ marginTop: 12, fontSize: 14 }}>Loading QC inspection details...</p>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#dc2626', fontFamily: FONT }}>
        <p style={{ fontSize: 16, fontWeight: 600 }}>{error || 'Inspection order not found.'}</p>
        <button
          onClick={() => navigate(`/${role}/qc/inspections`)}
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
          Back to Inspections
        </button>
      </div>
    )
  }

  const isPending = order.status === 'PENDING'
  const isInProgress = order.status === 'IN_PROGRESS'
  const isCompleted = order.status === 'COMPLETED'
  const isHold = order.outcome === 'HOLD'
  const isManager = role === 'manager'

  const paramsList = Object.values(checklist)

  return (
    <Page>
      {/* ── BREADCRUMB & TOP NAV ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <button
          onClick={() => navigate(`/${role}/qc/inspections`)}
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
          <Icon d={ic.arrowLeft} size={16} /> Back to QC Inspections
        </button>

        <div style={{ display: 'flex', gap: 10 }}>
          {/* Start button */}
          {isPending && (
            <button
              onClick={handleStartInspection}
              disabled={actionLoading}
              style={{
                background: '#16a34a',
                color: '#fff',
                border: 'none',
                padding: '9px 18px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Icon d={ic.play} size={14} color="#fff" /> Start Inspection
            </button>
          )}

          {/* Assign button (manager only) */}
          {isManager && !isCompleted && (
            <button
              onClick={openAssignModal}
              disabled={actionLoading}
              style={{
                background: '#fff',
                border: `1.5px solid ${BORDER}`,
                color: '#334155',
                padding: '9px 16px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Icon d={ic.user} size={15} /> Assign Inspector
            </button>
          )}

          {/* Close / Complete button */}
          {isInProgress && (
            <button
              onClick={() => setShowCloseModal(true)}
              disabled={actionLoading}
              style={{
                background: ACCENT,
                color: '#fff',
                border: 'none',
                padding: '9px 18px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Icon d={ic.checkCircle} size={15} color="#fff" /> Complete & Submit QC
            </button>
          )}

          {/* Disposition button (manager resolving HOLD) */}
          {isManager && isHold && (
            <button
              onClick={() => setShowDispositionModal(true)}
              disabled={actionLoading}
              style={{
                background: '#ea580c',
                color: '#fff',
                border: 'none',
                padding: '9px 18px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Icon d={ic.alertTriangle} size={15} color="#fff" /> Resolve Hold (Disposition)
            </button>
          )}

          {/* PDF Certificate button */}
          {isCompleted && (
            <button
              onClick={handleDownloadPDF}
              disabled={actionLoading}
              style={{
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                padding: '9px 16px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Icon d={ic.download} size={15} color="#fff" /> QC Certificate (PDF)
            </button>
          )}

          {/* Upload attachment button */}
          <button
            onClick={() => setShowUploadModal(true)}
            style={{
              background: '#fff',
              border: `1.5px solid ${BORDER}`,
              color: '#334155',
              padding: '9px 16px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Icon d={ic.upload} size={15} /> Upload File
          </button>
        </div>
      </div>

      {/* ── HEADER CARD ── */}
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
              <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY }}>
                {order.qc_number}
              </h1></div>
              <StatusBadge status={order.status} map={STATUS_MAP} />
              {order.outcome && <StatusBadge status={order.outcome} map={OUTCOME_MAP} />}
            </div>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
              Created on {fmtDate(order.created_at)} • Type: <strong>{order.qc_type}</strong>
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: 12, color: '#64748b', display: 'block' }}>Assigned Inspector</span>
            <span style={{ fontSize: 14, fontWeight: 600, color: order.inspector_name ? '#1e293b' : '#94a3b8' }}>
              {order.inspector_name || 'Unassigned'}
            </span>
          </div>
        </div>

        {/* 4-Column Grid Details */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, fontSize: 13 }}>
          <div>
            <span style={{ color: '#64748b', fontSize: 12, display: 'block' }}>Item Code / Name</span>
            <strong style={{ color: '#0f172a', fontSize: 14 }}>{order.item_code}</strong>
            <div style={{ color: '#475569', fontSize: 12.5 }}>{order.item_name}</div>
          </div>

          <div>
            <span style={{ color: '#64748b', fontSize: 12, display: 'block' }}>Batch / Lot Number</span>
            <strong style={{ fontFamily: 'monospace', color: '#0f172a', fontSize: 13 }}>
              {order.batch_number || 'N/A'}
            </strong>
            {order.grn_number && (
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                GRN: <Link to={`/${role}/purchase/grns/${order.reference_id}`} style={{ color: ACCENT, textDecoration: 'none', fontWeight: 600 }}>{order.grn_number}</Link>
              </div>
            )}
          </div>

          <div>
            <span style={{ color: '#64748b', fontSize: 12, display: 'block' }}>Vendor / Source</span>
            <strong style={{ color: '#0f172a' }}>{order.vendor_name || order.reference_type || '—'}</strong>
            <div style={{ fontSize: 12, color: '#64748b' }}>
              Ref Type: {order.reference_type || 'Manual'}
            </div>
          </div>

          <div>
            <span style={{ color: '#64748b', fontSize: 12, display: 'block' }}>Lot Quantities</span>
            <div style={{ display: 'flex', gap: 14, marginTop: 2 }}>
              <div>
                <span style={{ fontSize: 11, color: '#64748b' }}>Sample: </span>
                <strong>{order.sample_qty}</strong>
              </div>
              <div>
                <span style={{ fontSize: 11, color: '#0a9e6e' }}>Passed: </span>
                <strong style={{ color: '#0a9e6e' }}>{order.passed_qty}</strong>
              </div>
              <div>
                <span style={{ fontSize: 11, color: '#dc2626' }}>Failed: </span>
                <strong style={{ color: '#dc2626' }}>{order.failed_qty}</strong>
              </div>
            </div>
          </div>
        </div>

        {order.remarks && (
          <div style={{ marginTop: 16, background: '#f8fafc', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '10px 14px', fontSize: 13 }}>
            <strong style={{ color: '#334155' }}>Inspection Remarks:</strong> {order.remarks}
          </div>
        )}
      </div>

      {/* ── PARAMETER CHECKLIST EVALUATION ── */}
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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: PRIMARY }}>
              Inspection Parameters & Checklist
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#64748b' }}>
              {isInProgress
                ? 'Enter measured values and mark parameter status before completing inspection.'
                : isPending
                ? 'Checklist configured for this item. Click "Start Inspection" to begin recording measurements.'
                : 'Final checklist evaluation results.'}
            </p>
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>
            {paramsList.length} Parameter{paramsList.length === 1 ? '' : 's'}
          </span>
        </div>

        {paramsList.length === 0 ? (
          <div style={{ padding: '30px 0', textAlign: 'center', color: '#94a3b8' }}>
            <p style={{ fontSize: 14 }}>No inspection plan parameters assigned to this item.</p>
            <p style={{ fontSize: 12, margin: '4px 0 0' }}>The inspector can proceed with overall lot evaluation.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}` }}>
                  <th style={{ padding: '10px 14px', fontWeight: 600, color: '#475569', width: '22%' }}>Parameter</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600, color: '#475569', width: '14%' }}>Type</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600, color: '#475569', width: '24%' }}>Acceptance Criteria / Spec</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600, color: '#475569', width: '18%' }}>Measured Value</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600, color: '#475569', width: '12%' }}>Status</th>
                  <th style={{ padding: '10px 14px', fontWeight: 600, color: '#475569', width: '10%' }}>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {paramsList.map((p) => {
                  const hasTolerance = p.min_value != null || p.max_value != null
                  return (
                    <tr key={p.parameter_id} style={{ borderBottom: `1px solid ${BORDER}` }}>
                      {/* Parameter Name */}
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{p.parameter_name}</div>
                        {p.is_mandatory && (
                          <span style={{ fontSize: 11, color: '#dc2626', fontWeight: 500 }}>* Mandatory</span>
                        )}
                      </td>

                      {/* Type */}
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            background: '#f1f5f9',
                            color: '#334155',
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 11.5,
                            fontWeight: 500,
                          }}
                        >
                          {p.parameter_type}
                        </span>
                      </td>

                      {/* Criteria / Specs */}
                      <td style={{ padding: '12px 14px', color: '#475569' }}>
                        {p.acceptance_criteria && <div>{p.acceptance_criteria}</div>}
                        {hasTolerance && (
                          <div style={{ fontSize: 12, color: '#0369a1', marginTop: 2, fontFamily: 'monospace' }}>
                            Spec: [{p.min_value ?? '-∞'} to {p.max_value ?? '+∞'}] {p.measurement_unit}
                          </div>
                        )}
                      </td>

                      {/* Measured Value */}
                      <td style={{ padding: '12px 14px' }}>
                        {isInProgress ? (
                          <input
                            type="text"
                            placeholder={hasTolerance ? 'Numeric value...' : 'Observation...'}
                            value={p.measured_value}
                            onChange={(e) => handleParamValueChange(p.parameter_id, e.target.value)}
                            style={{
                              width: '100%',
                              padding: '7px 10px',
                              border: `1px solid ${BORDER}`,
                              borderRadius: 6,
                              fontSize: 13,
                              fontFamily: FONT,
                              outline: 'none',
                            }}
                          />
                        ) : (
                          <span style={{ fontWeight: 600, color: '#0f172a' }}>
                            {p.measured_value || '—'} {hasTolerance && p.measurement_unit ? p.measurement_unit : ''}
                          </span>
                        )}
                      </td>

                      {/* Status Toggle / Badge */}
                      <td style={{ padding: '12px 14px' }}>
                        {isInProgress ? (
                          <div style={{ display: 'inline-flex', borderRadius: 6, overflow: 'hidden', border: `1px solid ${BORDER}` }}>
                            <button
                              type="button"
                              onClick={() => handleParamStatusChange(p.parameter_id, 'PASS')}
                              style={{
                                border: 'none',
                                background: p.status === 'PASS' ? '#16a34a' : '#fff',
                                color: p.status === 'PASS' ? '#fff' : '#475569',
                                padding: '5px 9px',
                                fontSize: 11.5,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              PASS
                            </button>
                            <button
                              type="button"
                              onClick={() => handleParamStatusChange(p.parameter_id, 'FAIL')}
                              style={{
                                borderLeft: `1px solid ${BORDER}`,
                                borderRight: `1px solid ${BORDER}`,
                                borderTop: 'none',
                                borderBottom: 'none',
                                background: p.status === 'FAIL' ? '#dc2626' : '#fff',
                                color: p.status === 'FAIL' ? '#fff' : '#475569',
                                padding: '5px 9px',
                                fontSize: 11.5,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              FAIL
                            </button>
                            <button
                              type="button"
                              onClick={() => handleParamStatusChange(p.parameter_id, 'NA')}
                              style={{
                                border: 'none',
                                background: p.status === 'NA' ? '#64748b' : '#fff',
                                color: p.status === 'NA' ? '#fff' : '#475569',
                                padding: '5px 9px',
                                fontSize: 11.5,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              N/A
                            </button>
                          </div>
                        ) : (
                          <span
                            style={{
                              background: p.status === 'PASS' ? '#e6fff5' : p.status === 'FAIL' ? '#fef2f2' : '#f1f5f9',
                              color: p.status === 'PASS' ? '#0a9e6e' : p.status === 'FAIL' ? '#dc2626' : '#475569',
                              padding: '3px 9px',
                              borderRadius: 14,
                              fontSize: 11.5,
                              fontWeight: 700,
                            }}
                          >
                            {p.status || '—'}
                          </span>
                        )}
                      </td>

                      {/* Remarks */}
                      <td style={{ padding: '12px 14px' }}>
                        {isInProgress ? (
                          <input
                            type="text"
                            placeholder="Remarks..."
                            value={p.remarks}
                            onChange={(e) => handleParamRemarksChange(p.parameter_id, e.target.value)}
                            style={{
                              width: '100%',
                              padding: '6px 8px',
                              border: `1px solid ${BORDER}`,
                              borderRadius: 6,
                              fontSize: 12,
                              fontFamily: FONT,
                              outline: 'none',
                            }}
                          />
                        ) : (
                          <span style={{ color: '#64748b', fontSize: 12 }}>{p.remarks || '—'}</span>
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

      {/* ── ATTACHMENTS & CERTIFICATES ── */}
      <div
        style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          padding: '22px 24px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: PRIMARY }}>
              Test Reports & Attachments
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#64748b' }}>
              Upload mill test certificates, lab reports, calibration records, or photo evidence.
            </p>
          </div>
          <button
            onClick={() => setShowUploadModal(true)}
            style={{
              background: '#fff',
              border: `1px solid ${BORDER}`,
              padding: '6px 12px',
              borderRadius: 7,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Icon d={ic.upload} size={14} /> Add Attachment
          </button>
        </div>

        {order.attachments && order.attachments.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {order.attachments.map((att) => (
              <div
                key={att.id}
                style={{
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
                  <Icon d={ic.fileText} size={22} color={ACCENT} />
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontWeight: 600, fontSize: 13, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {att.description || 'Inspection File'}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{fmtDate(att.uploaded_at)}</div>
                  </div>
                </div>

                <a
                  href={att.file_url || att.file}
                  target="_blank"
                  rel="noreferrer"
                  download
                  style={{
                    color: ACCENT,
                    textDecoration: 'none',
                    fontWeight: 600,
                    fontSize: 12,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Icon d={ic.download} size={14} /> Download
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ margin: 0, color: '#94a3b8', fontSize: 13, fontStyle: 'italic' }}>
            No attachments uploaded yet.
          </p>
        )}
      </div>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* MODAL: CLOSE / COMPLETE INSPECTION                                    */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {showCloseModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 14,
              width: '100%',
              maxWidth: 520,
              padding: '24px 26px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 700, color: PRIMARY }}>
              Complete Inspection Order
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: 13, color: '#64748b' }}>
              Finalize evaluation results for <strong>{order.qc_number}</strong>. Submitting will update stock and inventory registers.
            </p>

            {/* Outcome Radio / Buttons */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 8 }}>
                Final Inspection Outcome
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setCloseOutcome('PASS')}
                  style={{
                    border: closeOutcome === 'PASS' ? '2px solid #16a34a' : `1px solid ${BORDER}`,
                    background: closeOutcome === 'PASS' ? '#f0fdf4' : '#fff',
                    color: closeOutcome === 'PASS' ? '#16a34a' : '#334155',
                    padding: '12px',
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                >
                  ✓ PASS
                </button>
                <button
                  type="button"
                  onClick={() => setCloseOutcome('FAIL')}
                  style={{
                    border: closeOutcome === 'FAIL' ? '2px solid #dc2626' : `1px solid ${BORDER}`,
                    background: closeOutcome === 'FAIL' ? '#fef2f2' : '#fff',
                    color: closeOutcome === 'FAIL' ? '#dc2626' : '#334155',
                    padding: '12px',
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                >
                  ✗ FAIL
                </button>
                <button
                  type="button"
                  onClick={() => setCloseOutcome('HOLD')}
                  style={{
                    border: closeOutcome === 'HOLD' ? '2px solid #ea580c' : `1px solid ${BORDER}`,
                    background: closeOutcome === 'HOLD' ? '#fff7ed' : '#fff',
                    color: closeOutcome === 'HOLD' ? '#ea580c' : '#334155',
                    padding: '12px',
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                >
                  ⏸ HOLD
                </button>
              </div>
            </div>

            {/* Accepted Qty (if Inward GRN) */}
            {order.reference_type === 'GRN' && (
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Accepted Quantity (Max: {order.sample_qty})
                </label>
                <input
                  type="number"
                  step="any"
                  value={acceptedQty}
                  onChange={(e) => setAcceptedQty(e.target.value)}
                  placeholder="Quantity to accept into stock..."
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: FONT,
                    outline: 'none',
                  }}
                />
                <span style={{ fontSize: 11.5, color: '#64748b', marginTop: 4, display: 'block' }}>
                  Remainder ({Math.max(0, (order.sample_qty || 0) - (parseFloat(acceptedQty) || 0))}) will be flagged as rejected stock.
                </span>
              </div>
            )}

            {/* Overall Remarks */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                General Findings & Remarks
              </label>
              <textarea
                rows={3}
                value={closeRemarks}
                onChange={(e) => setCloseRemarks(e.target.value)}
                placeholder="Notes on batch quality, packaging condition, or deviation justification..."
                style={{
                  width: '100%',
                  padding: '9px 12px',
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
                type="button"
                onClick={() => setShowCloseModal(false)}
                style={{
                  padding: '9px 16px',
                  background: '#f1f5f9',
                  color: '#475569',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCloseInspection}
                disabled={actionLoading}
                style={{
                  padding: '9px 20px',
                  background: closeOutcome === 'PASS' ? '#16a34a' : closeOutcome === 'FAIL' ? '#dc2626' : '#ea580c',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Confirm & Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* MODAL: ASSIGN INSPECTOR (Manager only)                                */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {showAssignModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 14,
              width: '100%',
              maxWidth: 440,
              padding: '24px 26px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 700, color: PRIMARY }}>
              Assign Inspector
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              Assign an inspector to take charge of <strong>{order.qc_number}</strong>.
            </p>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                Select User
              </label>
              <select
                value={selectedInspectorId}
                onChange={(e) => setSelectedInspectorId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: FONT,
                  background: '#fff',
                  outline: 'none',
                }}
              >
                <option value="">-- Choose inspector --</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.first_name ? `${u.first_name} ${u.last_name || ''}` : u.username} ({u.role || 'User'})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                style={{
                  padding: '9px 16px',
                  background: '#f1f5f9',
                  color: '#475569',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAssignInspector}
                disabled={actionLoading}
                style={{
                  padding: '9px 20px',
                  background: PRIMARY,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* MODAL: RESOLVE HOLD / DISPOSITION (Manager only)                      */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {showDispositionModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 14,
              width: '100%',
              maxWidth: 480,
              padding: '24px 26px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 700, color: PRIMARY }}>
              Resolve Inspection Hold
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              Manager disposition for lot on hold. Choose final outcome.
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 8 }}>
                Override / Resolution Outcome
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setDispOutcome('PASS')}
                  style={{
                    border: dispOutcome === 'PASS' ? '2px solid #16a34a' : `1px solid ${BORDER}`,
                    background: dispOutcome === 'PASS' ? '#f0fdf4' : '#fff',
                    color: dispOutcome === 'PASS' ? '#16a34a' : '#334155',
                    padding: '12px',
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                >
                  ✓ PASS (Accept Lot)
                </button>
                <button
                  type="button"
                  onClick={() => setDispOutcome('FAIL')}
                  style={{
                    border: dispOutcome === 'FAIL' ? '2px solid #dc2626' : `1px solid ${BORDER}`,
                    background: dispOutcome === 'FAIL' ? '#fef2f2' : '#fff',
                    color: dispOutcome === 'FAIL' ? '#dc2626' : '#334155',
                    padding: '12px',
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                >
                  ✗ FAIL (Reject & NCR)
                </button>
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                Disposition Justification Remarks
              </label>
              <textarea
                rows={3}
                value={dispRemarks}
                onChange={(e) => setDispRemarks(e.target.value)}
                placeholder="Reason for approving deviation or confirming lot rejection..."
                style={{
                  width: '100%',
                  padding: '9px 12px',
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
                type="button"
                onClick={() => setShowDispositionModal(false)}
                style={{
                  padding: '9px 16px',
                  background: '#f1f5f9',
                  color: '#475569',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResolveDisposition}
                disabled={actionLoading}
                style={{
                  padding: '9px 20px',
                  background: dispOutcome === 'PASS' ? '#16a34a' : '#dc2626',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Apply Disposition
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* MODAL: UPLOAD ATTACHMENT                                              */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {showUploadModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 14,
              width: '100%',
              maxWidth: 440,
              padding: '24px 26px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 700, color: PRIMARY }}>
              Upload QC Attachment
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              Upload test certificates, lab reports, or defect photos.
            </p>

            <form onSubmit={handleUploadAttachment}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  File Document / Image *
                </label>
                <input
                  type="file"
                  required
                  onChange={(e) => setUploadFile(e.target.files[0])}
                  style={{
                    width: '100%',
                    padding: '8px',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: FONT,
                  }}
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Description / Label
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mill Test Certificate, Chemical Assay"
                  value={uploadDesc}
                  onChange={(e) => setUploadDesc(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: FONT,
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  style={{
                    padding: '9px 16px',
                    background: '#f1f5f9',
                    color: '#475569',
                    border: 'none',
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{
                    padding: '9px 20px',
                    background: PRIMARY,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Upload
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Page>
  )
}
