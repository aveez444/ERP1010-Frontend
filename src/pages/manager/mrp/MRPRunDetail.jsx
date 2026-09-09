// pages/manager/mrp/MRPRunDetail.jsx
import { useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6L6 18M6 6l12 12',
  check: 'M20 6L9 17l-5-5',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  chevDown: 'M6 9l6 6 6-6',
  chevRight: 'M9 18l6-6-6-6',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
}

const STATUS_COLORS = {
  PENDING: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  RUNNING: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  COMPLETED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  FAILED: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
  CANCELLED: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
}

const STATUS_LABELS = {
  PENDING: 'Pending',
  RUNNING: 'Running',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '4px 12px', borderRadius: 20,
      fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {STATUS_LABELS[status] || status}
    </span>
  )
}

function ClassBadge({ itemClass }) {
  const colors = {
    A: { bg: '#fef2f2', color: '#dc2626' },
    B: { bg: '#fffbe6', color: '#c8860a' },
    C: { bg: '#e6fff5', color: '#0a9e6e' },
  }
  const s = colors[itemClass] || { bg: '#f1f5f9', color: '#475569' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '2px 8px', borderRadius: 12,
      fontSize: 11, fontWeight: 600,
    }}>
      {itemClass}
    </span>
  )
}

const card = {
  background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14,
  padding: '20px 22px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
}

const btnPrimary = {
  background: PRIMARY, color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnOutline = {
  border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '9px 18px',
  borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnDanger = {
  background: '#dc2626', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

export default function MRPRunDetail({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isManager = role === 'manager'

  const [selectedLines, setSelectedLines] = useState([])
  const [showConvertModal, setShowConvertModal] = useState(false)
  const [editingLine, setEditingLine] = useState(null)
  const [editQty, setEditQty] = useState('')
  const [convertAll, setConvertAll] = useState(true)

  // ── Fetch MRP Run ──
  const { data: run, isLoading: runLoading, error: runError, refetch } = useQuery({
    queryKey: ['mrp-run', id],
    queryFn: () => api.get(`/mrp/runs/${id}/`).then(r => r.data),
    enabled: !!id,
  })

  // ── Fetch Shortages ──
  const { data: shortages, isLoading: shortagesLoading } = useQuery({
    queryKey: ['mrp-shortages', id],
    queryFn: () => api.get(`/mrp/runs/${id}/shortages/`).then(r => r.data),
    enabled: !!id && run?.status === 'COMPLETED',
  })

  // ── Fetch All Lines (for the full table) ──
  const { data: allLines, isLoading: linesLoading } = useQuery({
    queryKey: ['mrp-lines', id],
    queryFn: () => api.get(`/mrp/runs/${id}/`).then(r => r.data?.lines || []),
    enabled: !!id,
  })

  // ── Convert to Indent Mutation ──
  const convertMutation = useMutation({
    mutationFn: (data) => {
      const payload = {
        line_ids: data.lineIds,
        indent_type: data.indentType || 'PRODUCTION',
        notes: data.notes || '',
      }
      return api.post(`/mrp/runs/${id}/convert-to-indent/`, payload).then(r => r.data)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['mrp-run', id])
      queryClient.invalidateQueries(['mrp-shortages', id])
      setShowConvertModal(false)
      setSelectedLines([])
      // Navigate to the created indent
      if (data.indent?.id) {
        navigate(`/${role}/purchase/indents/${data.indent.id}`)
      } else {
        refetch()
      }
    },
    onError: (error) => {
      alert(error.response?.data?.detail || 'Failed to convert to indent.')
    },
  })

  // ── Edit Quantity Mutation ──
  const editMutation = useMutation({
    mutationFn: ({ lineId, qty }) => 
      api.patch(`/mrp/runs/${id}/lines/${lineId}/`, { override_required_qty: qty }).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries(['mrp-run', id])
      queryClient.invalidateQueries(['mrp-shortages', id])
      queryClient.invalidateQueries(['mrp-lines', id])
      setEditingLine(null)
      setEditQty('')
    },
    onError: (error) => {
      alert(error.response?.data?.detail || 'Failed to update quantity.')
    },
  })

  // ── Export Handler ──
  const handleExport = async () => {
    try {
      const res = await api.get(`/mrp/runs/${id}/export/`)
      const data = res.data
      
      // Create CSV
      const headers = ['Item Code', 'Item Name', 'Item Class', 'Required Qty', 'UOM', 'Available Qty', 'On Order Qty', 'Shortage Qty', 'Has Shortage', 'Recommendation', 'BOM Path']
      const rows = data.lines.map(line => [
        line.item_code,
        line.item_name,
        line.item_class,
        line.required_qty,
        line.uom,
        line.available_qty,
        line.on_order_qty,
        line.shortage_qty,
        line.has_shortage ? 'Yes' : 'No',
        line.recommendation || '',
        line.bom_path || '',
      ])
      
      const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `MRP-${data.run_number}-${new Date().toISOString().split('T')[0]}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      alert('Failed to export MRP data.')
    }
  }

  const handleConvert = () => {
    const lineIds = convertAll 
      ? shortages?.map(s => s.id) || [] 
      : selectedLines
    
    if (lineIds.length === 0) {
      alert('No lines selected to convert.')
      return
    }
    
    convertMutation.mutate({ lineIds })
  }

  const toggleLineSelection = (lineId) => {
    setSelectedLines(prev => 
      prev.includes(lineId) 
        ? prev.filter(id => id !== lineId)
        : [...prev, lineId]
    )
  }

  const toggleAllLines = () => {
    if (!shortages) return
    const allIds = shortages.map(s => s.id)
    const allSelected = allIds.every(id => selectedLines.includes(id))
    setSelectedLines(allSelected ? [] : allIds)
  }

  const handleEditQty = (line) => {
    setEditingLine(line.id)
    setEditQty(line.required_qty.toString())
  }

  const handleSaveEdit = () => {
    if (!editingLine || !editQty) return
    const qty = parseFloat(editQty)
    if (isNaN(qty) || qty < 0) {
      alert('Please enter a valid quantity.')
      return
    }
    editMutation.mutate({ lineId: editingLine, qty })
  }

  // ── Loading State ──
  if (runLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, fontFamily: FONT }}>
        <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  if (runError || !run) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
        {runError?.message || 'MRP run not found.'}
      </div>
    )
  }

  const displayLines = allLines || []
  const hasShortages = run.items_with_shortage > 0

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-outline:hover { background:#f1f5f9 !important; }
        .btn-danger:hover { background:#b91c1c !important; }
        .row-hover { transition: background 0.15s; }
        .row-hover:hover { background: #f8fafc; }
        .shortage-row { background: #fef2f2 !important; }
        .shortage-row:hover { background: #fee2e2 !important; }
        .ok-row { background: #f0fdf4 !important; }
        .ok-row:hover { background: #dcfce7 !important; }
        thead th {
          background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.04em; padding: 10px 14px;
          text-align: left; white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }
        tbody td { padding: 10px 14px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
        tbody tr:last-child td { border-bottom: none; }
      `}</style>

      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── BANNER ── */}
        <div style={{
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.86), rgba(11,30,45,0.55)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: 16,
          padding: '28px 32px 105px',
          position: 'relative',
          marginBottom: 72,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button
                onClick={() => navigate('/manager/mrp/runs')}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  width: 38,
                  height: 38,
                  borderRadius: 9,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#fff',
                  backdropFilter: 'blur(4px)',
                }}
                title="Back to MRP Runs"
              >
                <Icon d={ic.arrowLeft} size={18} color="#fff" />
              </button>
              <div>
                <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.65)', margin: '0 0 6px', textTransform: 'uppercase' }}>
                  Material Requirements Planning · Run Summary
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                    {run.run_number}
                  </h1>
                  <StatusBadge status={run.status} />
                </div>
                <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 13.5, margin: '6px 0 0' }}>
                  {run.project_name} · BOM: {run.bom_name} (v{run.bom_version})
                  {run.run_by_name && <> · Run by: {run.run_by_name}</>}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={handleExport}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  padding: '10px 18px',
                  borderRadius: 9,
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                  color: '#fff',
                  fontFamily: FONT,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  backdropFilter: 'blur(4px)',
                }}
              >
                <Icon d={ic.download} size={14} color="#fff" /> Export
              </button>
              {isManager && run.status === 'COMPLETED' && hasShortages && (
                <button
                  onClick={() => setShowConvertModal(true)}
                  style={{
                    background: '#fff',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: 9,
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: 'pointer',
                    color: PRIMARY,
                    fontFamily: FONT,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  }}
                >
                  <Icon d={ic.package} size={14} color={PRIMARY} /> Convert to Indent
                </button>
              )}
            </div>
          </div>

          {/* Floating Summary Cards */}
          <div style={{
            position: 'absolute',
            bottom: -50,
            left: 32,
            right: 32,
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 16,
            zIndex: 3,
          }}>
            <MetricCard label="Total Items" value={run.total_items} subtext="Across BOM component tree" />
            <MetricCard
              label="Items with Shortage"
              value={run.items_with_shortage}
              color={hasShortages ? '#dc2626' : '#16a34a'}
              subtext={hasShortages ? 'Requires procurement action' : 'All materials in stock'}
            />
            <MetricCard
              label="Total Shortage Value"
              value={`₹${fmt(run.total_shortage_value)}`}
              color={hasShortages ? '#dc2626' : '#16a34a'}
              subtext="Estimated purchase cost"
            />
            <div style={{
              background: '#fff',
              border: `1px solid ${BORDER}`,
              borderRadius: 12,
              padding: '16px 20px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
            }}>
              <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginBottom: 4 }}>Run Execution</div>
              <div style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.4 }}>
                <div>Started: {fmtDate(run.run_at)}</div>
                {run.completed_at && <div>Ended: {fmtDate(run.completed_at)}</div>}
              </div>
            </div>
          </div>
        </div>


        {/* ── SHORTAGE WARNING ── */}
        {run.status === 'COMPLETED' && hasShortages && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 18px', background: '#fef2f2',
            border: '1px solid #fecaca', borderRadius: 10,
            marginBottom: 16,
          }}>
            <Icon d={ic.alertTriangle} size={20} color="#dc2626" />
            <span style={{ color: '#dc2626', fontSize: 13.5, fontWeight: 600 }}>
              {run.items_with_shortage} item(s) have shortages. Review and convert to indents.
            </span>
          </div>
        )}

        {run.status === 'FAILED' && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 18px', background: '#fef2f2',
            border: '1px solid #fecaca', borderRadius: 10,
            marginBottom: 16,
          }}>
            <Icon d={ic.alertCircle} size={20} color="#dc2626" />
            <span style={{ color: '#dc2626', fontSize: 13.5, fontWeight: 600 }}>
              MRP run failed. {run.notes && `Error: ${run.notes}`}
            </span>
          </div>
        )}

        {/* ── LINES TABLE ── */}
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>Material Requirements</h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b7280' }}>
                {displayLines.length} line{displayLines.length !== 1 ? 's' : ''}
                {hasShortages && <span style={{ color: '#dc2626', marginLeft: 8 }}>· {run.items_with_shortage} shortage(s)</span>}
              </p>
            </div>
            {isManager && run.status === 'COMPLETED' && hasShortages && (
              <button className="btn-outline" style={btnOutline} onClick={() => setShowConvertModal(true)}>
                <Icon d={ic.plus} size={14} color="#374151" /> Convert Shortages
              </button>
            )}
          </div>

          {linesLoading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite', display: 'inline-block' }} />
              {' '}Loading lines...
            </div>
          ) : displayLines.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>No lines in this MRP run.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ width: 30 }}>#</th>
                    <th>Item Code</th>
                    <th>Item Name</th>
                    <th style={{ width: 60 }}>Class</th>
                    <th style={{ textAlign: 'right' }}>Required</th>
                    <th style={{ textAlign: 'right' }}>Available</th>
                    <th style={{ textAlign: 'right' }}>On Order</th>
                    <th style={{ textAlign: 'right' }}>Shortage</th>
                    <th>Status</th>
                    <th style={{ minWidth: 200 }}>Recommendation</th>
                    {isManager && <th style={{ width: 80 }}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {displayLines.map((line, index) => {
                    const isShortage = line.has_shortage
                    const isEditing = editingLine === line.id
                    
                    return (
                      <tr key={line.id} className={isShortage ? 'shortage-row' : 'ok-row'}>
                        <td style={{ color: '#9ca3af', fontSize: 11 }}>{index + 1}</td>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                          {line.engineering_item_code || line.inventory_item_code || '—'}
                        </td>
                        <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {line.engineering_item_name || line.inventory_item_code || '—'}
                        </td>
                        <td><ClassBadge itemClass={line.item_class} /></td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>
                          {isEditing ? (
                            <input
                              type="number"
                              step="0.001"
                              value={editQty}
                              onChange={(e) => setEditQty(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                              style={{
                                width: 80, padding: '4px 8px',
                                border: `1.5px solid ${ACCENT}`,
                                borderRadius: 6, fontSize: 13,
                                textAlign: 'right',
                                fontFamily: FONT,
                              }}
                              autoFocus
                            />
                          ) : (
                            fmt(line.required_qty)
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>{fmt(line.available_qty)}</td>
                        <td style={{ textAlign: 'right' }}>{fmt(line.on_order_qty)}</td>
                        <td style={{ 
                          textAlign: 'right', 
                          fontWeight: 700,
                          color: isShortage ? '#dc2626' : '#16a34a',
                        }}>
                          {isShortage ? fmt(line.shortage_qty) : '0'}
                        </td>
                        <td>
                          {isShortage ? (
                            <span style={{ color: '#dc2626', fontWeight: 600, fontSize: 11 }}>⚠ Shortage</span>
                          ) : (
                            <span style={{ color: '#16a34a', fontWeight: 600, fontSize: 11 }}>✓ OK</span>
                          )}
                        </td>
                        <td style={{ fontSize: 12, color: '#6b7280', maxWidth: 200 }}>
                          {line.recommendation || '—'}
                        </td>
                        {isManager && (
                          <td>
                            {isEditing ? (
                              <div style={{ display: 'flex', gap: 4 }}>
                                <button
                                  onClick={handleSaveEdit}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#16a34a' }}
                                >
                                  <Icon d={ic.check} size={14} />
                                </button>
                                <button
                                  onClick={() => { setEditingLine(null); setEditQty('') }}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626' }}
                                >
                                  <Icon d={ic.x} size={14} />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleEditQty(line)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}
                                title="Edit quantity"
                              >
                                <Icon d={ic.edit} size={14} />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── CONVERT TO INDENT MODAL ── */}
      {showConvertModal && (
        <ConvertModal
          shortages={shortages || []}
          selectedLines={selectedLines}
          onToggleLine={toggleLineSelection}
          onToggleAll={toggleAllLines}
          convertAll={convertAll}
          setConvertAll={setConvertAll}
          onConvert={handleConvert}
          onClose={() => setShowConvertModal(false)}
          isPending={convertMutation.isPending}
        />
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// METRIC CARD
// ──────────────────────────────────────────────────────────────────────────────

function MetricCard({ label, value, color, subtext }) {
  return (
    <div
      style={{
        background: '#fff',
        border: `1px solid ${color === '#dc2626' ? '#fecaca' : BORDER}`,
        borderRadius: 12,
        padding: '16px 20px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: color || PRIMARY, lineHeight: 1.2 }}>
        {value}
      </div>
      {subtext && <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 3 }}>{subtext}</div>}
    </div>
  )
}


// ──────────────────────────────────────────────────────────────────────────────
// CONVERT MODAL
// ──────────────────────────────────────────────────────────────────────────────

function ConvertModal({
  shortages,
  selectedLines,
  onToggleLine,
  onToggleAll,
  convertAll,
  setConvertAll,
  onConvert,
  onClose,
  isPending,
}) {
  const [indentType, setIndentType] = useState('PRODUCTION')
  const [notes, setNotes] = useState('')

  const allIds = shortages.map(s => s.id)
  const allSelected = allIds.every(id => selectedLines.includes(id))
  const someSelected = selectedLines.length > 0 && !allSelected

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, backdropFilter: 'blur(4px)', padding: 16,
    }}>
      <div style={{
        background: '#fff', borderRadius: 16, width: '100%', maxWidth: 700,
        boxShadow: '0 20px 56px rgba(0,0,0,.18)', maxHeight: '90vh', overflowY: 'auto',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 22px', borderBottom: `1px solid #f3f4f6`,
        }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: PRIMARY }}>
            Convert to Purchase Indent
          </h2>
          <button
            onClick={onClose}
            style={{
              width: 30, height: 30, borderRadius: 8, border: `1.5px solid ${BORDER}`,
              background: '#fff', cursor: 'pointer', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Icon d={ic.x} size={14} color="#6b7280" />
          </button>
        </div>

        <div style={{ padding: '20px 22px' }}>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
            Select shortage lines to convert into a Purchase Indent.
          </p>

          {/* Convert All Toggle */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={convertAll}
                onChange={(e) => {
                  setConvertAll(e.target.checked)
                  if (e.target.checked) {
                    onToggleAll()
                  }
                }}
              />
              <span style={{ fontSize: 13.5, fontWeight: 600, color: PRIMARY }}>
                Convert all shortages
              </span>
            </label>
            <p style={{ fontSize: 12, color: '#9ca3af', margin: '2px 0 0 26px' }}>
              {shortages.length} shortage line{shortages.length !== 1 ? 's' : ''} will be converted
            </p>
          </div>

          {!convertAll && shortages.length > 0 && (
            <div style={{ marginBottom: 16, border: `1px solid ${BORDER}`, borderRadius: 8, maxHeight: 200, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280' }}>
                      <input
                        type="checkbox"
                        checked={allSelected}
                        ref={(el) => {
                          if (el) el.indeterminate = someSelected
                        }}
                        onChange={onToggleAll}
                      />
                    </th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280' }}>Item</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280' }}>Shortage</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280' }}>Class</th>
                  </tr>
                </thead>
                <tbody>
                  {shortages.map(line => (
                    <tr key={line.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px 12px' }}>
                        <input
                          type="checkbox"
                          checked={selectedLines.includes(line.id)}
                          onChange={() => onToggleLine(line.id)}
                        />
                      </td>
                      <td style={{ padding: '8px 12px', fontWeight: 500 }}>
                        {line.engineering_item_code}
                      </td>
                      <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600, color: '#dc2626' }}>
                        {fmt(line.shortage_qty)}
                      </td>
                      <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                        <ClassBadge itemClass={line.item_class} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Indent Type */}
          <div style={{ marginBottom: 14 }}>
            <label style={{
              fontSize: 11, fontWeight: 600, color: '#9ca3af',
              letterSpacing: '.05em', textTransform: 'uppercase', display: 'block', marginBottom: 6,
            }}>
              Indent Type
            </label>
            <select
              value={indentType}
              onChange={(e) => setIndentType(e.target.value)}
              style={{
                width: '100%', padding: '10px 13px',
                border: `1.5px solid ${BORDER}`, borderRadius: 8,
                fontSize: 13.5, fontFamily: FONT, color: '#111827',
                background: '#fff', boxSizing: 'border-box',
              }}
            >
              <option value="PRODUCTION">Production</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="GENERAL">General</option>
              <option value="PROJECT">Project</option>
            </select>
          </div>

          {/* Notes */}
          <div style={{ marginBottom: 16 }}>
            <label style={{
              fontSize: 11, fontWeight: 600, color: '#9ca3af',
              letterSpacing: '.05em', textTransform: 'uppercase', display: 'block', marginBottom: 6,
            }}>
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes for this indent"
              style={{
                width: '100%', padding: '10px 13px',
                border: `1.5px solid ${BORDER}`, borderRadius: 8,
                fontSize: 13.5, fontFamily: FONT, color: '#111827',
                background: '#fff', boxSizing: 'border-box',
                height: 70, resize: 'vertical',
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button className="btn-outline" style={btnOutline} onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn-primary"
              style={btnPrimary}
              onClick={onConvert}
              disabled={isPending || (shortages.length === 0)}
            >
              {isPending ? 'Converting...' : (
                <>
                  <Icon d={ic.package} size={14} color="#fff" /> Create Indent
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}