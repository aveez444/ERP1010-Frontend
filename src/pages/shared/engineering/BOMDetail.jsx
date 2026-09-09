// pages/shared/engineering/BOMDetail.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleDateString() : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  layers: 'M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  chevDown: 'M6 9l6 6 6-6',
  chevRight: 'M9 18l6-6-6-6',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
}

const STATUS_COLORS = {
  DRAFT: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  PENDING_APPROVAL: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  APPROVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  OBSOLETE: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
}

const STATUS_LABELS = {
  DRAFT: 'Draft',
  PENDING_APPROVAL: 'Pending Approval',
  APPROVED: 'Approved',
  OBSOLETE: 'Obsolete',
}

const CLASS_LABELS = {
  A: 'Class A',
  B: 'Class B',
  C: 'Class C',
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

export default function BOMDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [bom, setBom] = useState(null)
  const [explosion, setExplosion] = useState(null)
  const [loading, setLoading] = useState(true)
  const [explosionLoading, setExplosionLoading] = useState(false)
  const [error, setError] = useState(null)
  const [view, setView] = useState('tree')
  const [actionLoading, setActionLoading] = useState(false)
  const [lineModalOpen, setLineModalOpen] = useState(false)
  const [editingLine, setEditingLine] = useState(null)
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRevisionModal, setShowRevisionModal] = useState(false)
  const [engineeringItems, setEngineeringItems] = useState([])

  const loadBom = useCallback(() => {
    if (!id || id === 'new') return
    setLoading(true)
    setError(null)
    api.get(`/engineering/boms/${id}/tree/`)
      .then(r => setBom(r.data))
      .catch(e => { console.error(e); setError('Could not load BOM.') })
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => { loadBom() }, [loadBom])

  const loadExplosion = () => {
    setExplosionLoading(true)
    api.get(`/engineering/boms/${id}/explode/`)
      .then(r => setExplosion(r.data))
      .catch(e => console.error(e))
      .finally(() => setExplosionLoading(false))
  }

  useEffect(() => { if (view === 'explode' && !explosion) loadExplosion() }, [view])

  const runAction = async (url, opts = {}) => {
    setActionLoading(true)
    try {
      await api.post(url, opts.body || {})
      await loadBom()
      if (opts.onSuccess) opts.onSuccess()
    } catch (e) {
      console.error(e)
      alert(e.response?.data?.detail || 'Action failed.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleApprove = async () => {
    await runAction(`/engineering/boms/${id}/approve/`, {
      onSuccess: () => setShowApproveModal(false)
    })
  }

  const handleSubmitForApproval = () => {
    runAction(`/engineering/boms/${id}/submit-for-approval/`)
  }

  const handleAddLine = async (lineData) => {
    setActionLoading(true)
    try {
      await api.post(`/engineering/boms/${id}/lines/`, lineData)
      await loadBom()
      setLineModalOpen(false)
    } catch (e) {
      console.error(e)
      alert(e.response?.data?.detail || 'Could not add line.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleUpdateLine = async (lineId, lineData) => {
    setActionLoading(true)
    try {
      await api.patch(`/engineering/boms/${id}/lines/${lineId}/`, lineData)
      await loadBom()
      setEditingLine(null)
    } catch (e) {
      console.error(e)
      alert(e.response?.data?.detail || 'Could not update line.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDeleteLine = async (lineId) => {
    if (!window.confirm('Delete this BOM line?')) return
    setActionLoading(true)
    try {
      await api.delete(`/engineering/boms/${id}/lines/${lineId}/`)
      await loadBom()
    } catch (e) {
      console.error(e)
      alert(e.response?.data?.detail || 'Could not delete line.')
    } finally {
      setActionLoading(false)
    }
  }

  const fetchEngineeringItems = () => {
    api.get('/engineering/items/dropdown/')
      .then(r => setEngineeringItems(r.data || []))
      .catch(e => console.error(e))
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, fontFamily: FONT }}>
      <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  if (error || !bom) return (
    <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
      {error || 'BOM not found.'}
    </div>
  )

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-outline:hover { background:#f1f5f9 !important; }
        .row-hover { transition: background 0.15s; }
        .row-hover:hover { background: #f8fafc; }
        thead th { background:${PRIMARY}; color:#e2e8f0; font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; padding:10px 14px; text-align:left; }
        thead th:first-child { border-radius:8px 0 0 0; }
        thead th:last-child { border-radius:0 8px 0 0; }
        tbody td { padding:10px 14px; font-size:13px; color:#374151; border-bottom:1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom:none; }
        .tree-row { transition: all .15s; }
        .tree-row:hover { background:#f8fafc; }
      `}</style>

      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* HEADER */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => navigate(`/${role}/engineering/boms`)}
              className="btn-outline"
              style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            >
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>
                  {bom.bom_number}
                </h1>
                <StatusBadge status={bom.status} />
                {bom.is_active && <span style={{ fontSize: 11, color: '#16a34a', fontWeight: 600 }}>● ACTIVE</span>}
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 14, color: '#6b7280' }}>
                {bom.name} · v{bom.version}
                {bom.parent_item_code && <> · Parent: {bom.parent_item_code} — {bom.parent_item_name}</>}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {/* Approval actions - manager only */}
            {isManager && bom.status === 'DRAFT' && (
              <button className="btn-outline" style={btnOutline} disabled={actionLoading} onClick={handleSubmitForApproval}>
                Submit for Approval
              </button>
            )}
            {isManager && bom.status === 'PENDING_APPROVAL' && (
              <button className="btn-primary" style={btnPrimary} disabled={actionLoading} onClick={() => setShowApproveModal(true)}>
                <Icon d={ic.check} size={14} color="#fff" /> Approve BOM
              </button>
            )}
            {isManager && bom.status === 'APPROVED' && (
              <button className="btn-outline" style={btnOutline} disabled={actionLoading} onClick={() => setShowRevisionModal(true)}>
                <Icon d={ic.plus} size={14} color="#374151" /> New Revision
              </button>
            )}
          </div>
        </div>

        {/* BOM METADATA */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 18 }}>
          {[
            ['Version', bom.version],
            ['Effective Date', fmtDate(bom.effective_date)],
            ['Lines', bom.lines?.length || 0],
            ['Created', fmtDate(bom.created_at)],
          ].map(([label, value]) => (
            <div key={label} style={card}>
              <p style={{ margin: 0, fontSize: 11.5, color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>
                {label}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 16, fontWeight: 700, color: PRIMARY }}>{value}</p>
            </div>
          ))}
        </div>

        {/* VIEW TOGGLE + ADD LINE */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setView('tree')}
              style={{
                ...btnOutline,
                background: view === 'tree' ? PRIMARY : '#fff',
                color: view === 'tree' ? '#fff' : '#374151',
                border: view === 'tree' ? 'none' : `1.5px solid ${BORDER}`,
              }}
            >
              <Icon d={ic.layers} size={14} color={view === 'tree' ? '#fff' : '#374151'} /> Tree View
            </button>
            <button
              onClick={() => setView('explode')}
              style={{
                ...btnOutline,
                background: view === 'explode' ? PRIMARY : '#fff',
                color: view === 'explode' ? '#fff' : '#374151',
                border: view === 'explode' ? 'none' : `1.5px solid ${BORDER}`,
              }}
            >
              <Icon d={ic.package} size={14} color={view === 'explode' ? '#fff' : '#374151'} /> Exploded View
            </button>
          </div>

          {(bom.status === 'DRAFT' || bom.status === 'PENDING_APPROVAL') && isManager && (
            <button
              className="btn-primary"
              style={btnPrimary}
              onClick={() => { fetchEngineeringItems(); setLineModalOpen(true); }}
            >
              <Icon d={ic.plus} size={14} color="#fff" /> Add Line
            </button>
          )}
        </div>

        {/* CONTENT */}
        {view === 'tree' ? (
          <div style={card}>
            {(!bom.lines || bom.lines.length === 0) ? (
              <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af' }}>
                <Icon d={ic.layers} size={36} color="#cbd5e1" />
                <p style={{ marginTop: 12 }}>This BOM has no lines yet.</p>
                {(bom.status === 'DRAFT' || bom.status === 'PENDING_APPROVAL') && isManager && (
                  <button className="btn-outline" style={btnOutline} onClick={() => { fetchEngineeringItems(); setLineModalOpen(true); }}>
                    Add First Line
                  </button>
                )}
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                {bom.lines.map(line => (
                  <BomTreeRow
                    key={line.id}
                    line={line}
                    depth={0}
                    isEditable={(bom.status === 'DRAFT' || bom.status === 'PENDING_APPROVAL') && isManager}
                    onEdit={() => { fetchEngineeringItems(); setEditingLine(line) }}
                    onDelete={() => handleDeleteLine(line.id)}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div style={card}>
            {explosion?.warning && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px',
                background: '#fffbe6', border: '1px solid #fde68a', borderRadius: 8,
                color: '#92740a', fontSize: 12.5, marginBottom: 14,
              }}>
                <Icon d={ic.alertCircle} size={15} color="#92740a" /> {explosion.warning}
              </div>
            )}
            {explosionLoading ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite', display: 'inline-block' }} />
                {' '}Exploding BOM...
              </div>
            ) : !explosion?.explosion?.length ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>No exploded items.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      {['Item Code', 'Item Name', 'Class', 'Qty', 'UOM', 'Type', 'Path'].map(h => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {explosion.explosion.map((row, i) => (
                      <tr key={i}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                          {row.item_code}
                        </td>
                        <td>{row.item_name}</td>
                        <td><ClassBadge itemClass={row.item_class} /></td>
                        <td style={{ fontWeight: 600 }}>{fmt(row.quantity)}</td>
                        <td>{row.uom}</td>
                        <td>
                          {row.is_assembly ? (
                            <span style={{ color: '#3b82f6', fontWeight: 600 }}>Assembly</span>
                          ) : (
                            <span style={{ color: '#6b7280' }}>Component</span>
                          )}
                        </td>
                        <td style={{ fontSize: 11.5, color: '#9ca3af' }}>{row.path}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODALS */}
      {lineModalOpen && (
        <AddLineModal
          bomId={id}
          engineeringItems={engineeringItems}
          onClose={() => setLineModalOpen(false)}
          onSave={handleAddLine}
        />
      )}

      {editingLine && (
        <EditLineModal
          line={editingLine}
          engineeringItems={engineeringItems}
          onClose={() => setEditingLine(null)}
          onSave={(data) => handleUpdateLine(editingLine.id, data)}
        />
      )}

      {showApproveModal && (
        <ModalShell title="Approve BOM" onClose={() => setShowApproveModal(false)}>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
            Approve <strong>{bom.bom_number}</strong> — {bom.name}?
            <br />
            <span style={{ fontSize: 12, color: '#9ca3af' }}>
              This BOM has {bom.lines?.length || 0} lines. Once approved, it can be assigned to projects for MRP.
            </span>
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button className="btn-outline" style={btnOutline} onClick={() => setShowApproveModal(false)}>Cancel</button>
            <button className="btn-primary" style={btnPrimary} disabled={actionLoading} onClick={handleApprove}>
              {actionLoading ? 'Approving...' : 'Approve BOM'}
            </button>
          </div>
        </ModalShell>
      )}

      {showRevisionModal && (
        <NewRevisionModal
          bom={bom}
          onClose={() => setShowRevisionModal(false)}
          onCreated={() => { setShowRevisionModal(false); loadBom() }}
        />
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// TREE ROW COMPONENT (Recursive)
// ──────────────────────────────────────────────────────────────────────────────

function BomTreeRow({ line, depth, isEditable, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = line.children && line.children.length > 0

  return (
    <div>
      <div
        className="tree-row"
        style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '8px 6px',
          paddingLeft: depth * 20 + 6, borderBottom: '1px solid #f9fafb',
        }}
      >
        <div style={{ minWidth: 20 }}>
          {hasChildren ? (
            <button
              onClick={() => setExpanded(e => !e)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex' }}
            >
              <Icon d={expanded ? ic.chevDown : ic.chevRight} size={14} color="#9ca3af" />
            </button>
          ) : (
            <span style={{ display: 'inline-block', width: 14 }} />
          )}
        </div>

        <span style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5, minWidth: 90 }}>
          {line.item_code}
        </span>

        <span style={{ flex: 1, fontSize: 13, color: '#374151' }}>{line.item_name}</span>

        {line.is_phantom && (
          <span style={{ fontSize: 10.5, color: '#9ca3af', fontStyle: 'italic', background: '#f1f5f9', padding: '1px 8px', borderRadius: 8 }}>
            phantom
          </span>
        )}

        <span style={{ fontSize: 11, color: '#9ca3af', background: '#f1f5f9', padding: '2px 8px', borderRadius: 8 }}>
          {CLASS_LABELS[line.item_class] || line.item_class}
        </span>

        <span style={{ fontSize: 13, fontWeight: 600, minWidth: 70, textAlign: 'right' }}>
          {fmt(line.quantity)} {line.uom}
        </span>

        {isEditable && (
          <div style={{ display: 'flex', gap: 4, marginLeft: 8 }}>
            <button
              onClick={onEdit}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: '#6b7280' }}
            >
              <Icon d={ic.edit} size={14} />
            </button>
            <button
              onClick={onDelete}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: '#dc2626' }}
            >
              <Icon d={ic.x} size={14} />
            </button>
          </div>
        )}
      </div>

      {hasChildren && expanded && line.children.map(child => (
        <BomTreeRow
          key={child.id}
          line={child}
          depth={depth + 1}
          isEditable={isEditable}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// ADD LINE MODAL
// ──────────────────────────────────────────────────────────────────────────────

function AddLineModal({ bomId, engineeringItems, onClose, onSave }) {
  const [form, setForm] = useState({
    item: '',
    quantity: 1,
    uom: 'NOS',
    parent_line: null,
    is_phantom: false,
    reference_designator: '',
    note: '',
    sort_order: 0,
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = () => {
    if (!form.item) { alert('Please select an item.'); return }
    if (!form.quantity || form.quantity <= 0) { alert('Quantity must be greater than 0.'); return }
    setSaving(true)
    onSave(form).finally(() => setSaving(false))
  }

  return (
    <ModalShell title="Add BOM Line" onClose={onClose}>
      <FieldGroup label="Component Item *">
        <select
          value={form.item}
          onChange={e => setForm({ ...form, item: e.target.value })}
          style={modalInput}
        >
          <option value="">Select an engineering item...</option>
          {engineeringItems.map(item => (
            <option key={item.id} value={item.id}>
              {item.item_code} — {item.name} ({item.uom})
            </option>
          ))}
        </select>
      </FieldGroup>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <FieldGroup label="Quantity *">
          <input
            type="number"
            step="0.001"
            min="0.001"
            value={form.quantity}
            onChange={e => setForm({ ...form, quantity: parseFloat(e.target.value) || 0 })}
            style={modalInput}
          />
        </FieldGroup>
        <FieldGroup label="UOM">
          <input
            value={form.uom}
            onChange={e => setForm({ ...form, uom: e.target.value })}
            style={modalInput}
            placeholder="e.g. NOS, KG"
          />
        </FieldGroup>
      </div>

      <FieldGroup label="Reference Designator">
        <input
          value={form.reference_designator}
          onChange={e => setForm({ ...form, reference_designator: e.target.value })}
          style={modalInput}
          placeholder="e.g. PLC-001, V-003"
        />
      </FieldGroup>

      <FieldGroup label="Note">
        <input
          value={form.note}
          onChange={e => setForm({ ...form, note: e.target.value })}
          style={modalInput}
          placeholder="Engineering notes / substitution info"
        />
      </FieldGroup>

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={form.is_phantom}
          onChange={e => setForm({ ...form, is_phantom: e.target.checked })}
        />
        <span style={{ fontSize: 13, color: '#374151' }}>Is Phantom Assembly?</span>
        <span style={{ fontSize: 11, color: '#9ca3af', marginLeft: 4 }}>
          (exploded through, not procured)
        </span>
      </label>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSubmit}>
          {saving ? 'Adding...' : 'Add Line'}
        </button>
      </div>
    </ModalShell>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// EDIT LINE MODAL
// ──────────────────────────────────────────────────────────────────────────────

function EditLineModal({ line, engineeringItems, onClose, onSave }) {
  const [form, setForm] = useState({
    item: line.item || '',
    quantity: line.quantity || 1,
    uom: line.uom || 'NOS',
    reference_designator: line.reference_designator || '',
    note: line.note || '',
    is_phantom: line.is_phantom || false,
    sort_order: line.sort_order || 0,
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = () => {
    if (!form.item) { alert('Please select an item.'); return }
    if (!form.quantity || form.quantity <= 0) { alert('Quantity must be greater than 0.'); return }
    setSaving(true)
    onSave(form).finally(() => setSaving(false))
  }

  return (
    <ModalShell title="Edit BOM Line" onClose={onClose}>
      <FieldGroup label="Component Item *">
        <select
          value={form.item}
          onChange={e => setForm({ ...form, item: e.target.value })}
          style={modalInput}
        >
          <option value="">Select an engineering item...</option>
          {engineeringItems.map(item => (
            <option key={item.id} value={item.id}>
              {item.item_code} — {item.name} ({item.uom})
            </option>
          ))}
        </select>
      </FieldGroup>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <FieldGroup label="Quantity *">
          <input
            type="number"
            step="0.001"
            min="0.001"
            value={form.quantity}
            onChange={e => setForm({ ...form, quantity: parseFloat(e.target.value) || 0 })}
            style={modalInput}
          />
        </FieldGroup>
        <FieldGroup label="UOM">
          <input
            value={form.uom}
            onChange={e => setForm({ ...form, uom: e.target.value })}
            style={modalInput}
          />
        </FieldGroup>
      </div>

      <FieldGroup label="Reference Designator">
        <input
          value={form.reference_designator}
          onChange={e => setForm({ ...form, reference_designator: e.target.value })}
          style={modalInput}
        />
      </FieldGroup>

      <FieldGroup label="Note">
        <input
          value={form.note}
          onChange={e => setForm({ ...form, note: e.target.value })}
          style={modalInput}
        />
      </FieldGroup>

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={form.is_phantom}
          onChange={e => setForm({ ...form, is_phantom: e.target.checked })}
        />
        <span style={{ fontSize: 13, color: '#374151' }}>Is Phantom Assembly?</span>
      </label>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSubmit}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </ModalShell>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// NEW REVISION MODAL (for BOM)
// ──────────────────────────────────────────────────────────────────────────────

function NewRevisionModal({ bom, onClose, onCreated }) {
  const [form, setForm] = useState({
    new_version: '',
    effective_date: new Date().toISOString().split('T')[0],
    description: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async () => {
    if (!form.new_version.trim()) { setError('Version label is required.'); return }
    if (!form.effective_date) { setError('Effective date is required.'); return }

    setSaving(true)
    setError(null)
    try {
      await api.post(`/engineering/boms/${bom.id}/new-revision/`, form)
      onCreated()
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not create revision.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title="Create New BOM Revision" onClose={onClose}>
      <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
        Clone <strong>{bom.bom_number}</strong> into a new DRAFT revision.
        The current version will be marked OBSOLETE once the new one is approved.
      </p>

      <FieldGroup label="New Version Label *">
        <input
          value={form.new_version}
          onChange={e => setForm({ ...form, new_version: e.target.value })}
          placeholder="e.g. Rev B, Rev C"
          style={modalInput}
        />
      </FieldGroup>

      <FieldGroup label="Effective Date *">
        <input
          type="date"
          value={form.effective_date}
          onChange={e => setForm({ ...form, effective_date: e.target.value })}
          style={modalInput}
        />
      </FieldGroup>

      <FieldGroup label="Description (optional)">
        <textarea
          value={form.description}
          onChange={e => setForm({ ...form, description: e.target.value })}
          style={{ ...modalInput, height: 70, resize: 'vertical' }}
          placeholder="Changes in this revision..."
        />
      </FieldGroup>

      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSubmit}>
          {saving ? 'Creating...' : 'Create Revision'}
        </button>
      </div>
    </ModalShell>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// SHARED COMPONENTS
// ──────────────────────────────────────────────────────────────────────────────

const modalInput = {
  width: '100%', padding: '10px 13px', border: `1.5px solid ${BORDER}`, borderRadius: 8,
  fontSize: 13.5, fontFamily: FONT, color: '#111827', background: '#fff', boxSizing: 'border-box',
}

function FieldGroup({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{
        fontSize: 11, fontWeight: 600, color: '#9ca3af',
        letterSpacing: '.05em', textTransform: 'uppercase', display: 'block', marginBottom: 6,
      }}>
        {label}
      </label>
      {children}
    </div>
  )
}

function ModalShell({ title, onClose, children }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, backdropFilter: 'blur(4px)', padding: 16,
    }}>
      <div style={{
        background: '#fff', borderRadius: 16, width: '100%', maxWidth: 520,
        boxShadow: '0 20px 56px rgba(0,0,0,.18)', maxHeight: '90vh', overflowY: 'auto',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 22px', borderBottom: `1px solid #f3f4f6`,
        }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: PRIMARY }}>{title}</h2>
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
        <div style={{ padding: '20px 22px' }}>{children}</div>
      </div>
    </div>
  )
}