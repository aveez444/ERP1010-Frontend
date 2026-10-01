// pages/manager/production/RoutingTemplates.jsx
//
// Master data: define standard routing sequences per item or item category,
// with a step editor (work center, standard hours, predecessor).
//
// Route: { path: 'production/routings', element: <RoutingTemplates /> }  // under /manager
//
// Talks to apps/production:
//   GET/POST        /production/routing-templates/
//   PATCH/DELETE     /production/routing-templates/{id}/
//   GET/POST        /production/routing-steps/?template=<uuid>
//   PATCH/DELETE     /production/routing-steps/{id}/
//   GET              /production/work-centers/
//   GET              /inventory/items/?search=...                (item-specific templates)

import { useEffect, useState, useCallback, useMemo } from 'react'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT  = '#1e88e5'
const BORDER  = '#e2e8f0'
const FONT    = "'Inter', 'Segoe UI', sans-serif"
const PRODUCTION_BASE = '/production'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
const ic = {
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6L6 18M6 6l12 12',
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z',
  layers: 'M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  package: 'M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
}

const card = { background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14, boxShadow: '0 1px 6px rgba(0,0,0,0.05)' }
const btnPrimary = { background: PRIMARY, color: '#fff', border: 'none', padding: '9px 16px', borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 7 }
const btnOutline = { border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '8px 15px', borderRadius: 9, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 7 }
const iconBtn = { width: 30, height: 30, borderRadius: 8, border: `1.5px solid ${BORDER}`, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }
const modalInput = { width: '100%', padding: '10px 13px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13.5, fontFamily: FONT, color: '#111827', background: '#fff', boxSizing: 'border-box' }

function FieldGroup({ label, action, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <label style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', letterSpacing: '.05em', textTransform: 'uppercase', display: 'block' }}>{label}</label>
        {action}
      </div>
      {children}
    </div>
  )
}
function ModalShell({ title, onClose, children, maxWidth = 460, zIndex = 1000 }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex, backdropFilter: 'blur(4px)', padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth, boxShadow: '0 20px 56px rgba(0,0,0,.18)', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px', borderBottom: `1px solid #f3f4f6` }}>
          <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: PRIMARY }}>{title}</h2>
          <button onClick={onClose} style={{ ...iconBtn }}><Icon d={ic.x} size={14} color="#6b7280" /></button>
        </div>
        <div style={{ padding: '20px 22px' }}>{children}</div>
      </div>
    </div>
  )
}
function TabLoading({ label }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 40, color: '#94a3b8' }}>
      <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
      {label}
    </div>
  )
}
function EmptyHint({ text }) { return <div style={{ padding: '24px 0', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>{text}</div> }

async function fetchAllPages(url, params) {
  let next = url
  let cfg = { params }
  const results = []
  while (next) {
    const res = await api.get(next, cfg)
    const data = res.data
    results.push(...(Array.isArray(data) ? data : data.results || []))
    next = Array.isArray(data) ? null : data.next
    cfg = undefined
  }
  return results
}

function ItemSearchSelect({ value, label, onChange }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (!query.trim()) { setResults([]); return }
    setSearching(true)
    const t = setTimeout(() => {
      api.get('/inventory/items/', { params: { search: query, is_active: 'true' } })
        .then(r => setResults(Array.isArray(r.data) ? r.data : r.data.results || []))
        .catch(() => setResults([]))
        .finally(() => setSearching(false))
    }, 300)
    return () => clearTimeout(t)
  }, [query])

  if (value) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, ...modalInput }}>
        <span style={{ flex: 1, fontWeight: 600 }}>{label}</span>
        <button type="button" onClick={() => onChange('', '')} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}>
          <Icon d={ic.x} size={14} color="#9ca3af" />
        </button>
      </div>
    )
  }
  return (
    <div style={{ position: 'relative' }}>
      <input value={query} onChange={e => { setQuery(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} placeholder="Search by item code or name…" style={modalInput} />
      {open && query.trim() && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, background: '#fff', border: `1.5px solid ${BORDER}`, borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,.1)', maxHeight: 220, overflowY: 'auto', zIndex: 20 }}>
          {searching ? <div style={{ padding: 12, fontSize: 12.5, color: '#9ca3af' }}>Searching…</div>
            : results.length === 0 ? <div style={{ padding: 12, fontSize: 12.5, color: '#9ca3af' }}>No items found.</div>
            : results.map(item => (
              <div key={item.id} onMouseDown={e => e.preventDefault()}
                onClick={() => { onChange(item.id, `${item.item_code} — ${item.name}`); setOpen(false); setQuery('') }}
                style={{ padding: '9px 12px', fontSize: 13, cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
                <span style={{ fontFamily: 'monospace', color: ACCENT, marginRight: 8 }}>{item.item_code}</span>{item.name}
              </div>
            ))}
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════════════════

export default function RoutingTemplates() {
  const [templates, setTemplates] = useState([])
  const [workCenters, setWorkCenters] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [stepModal, setStepModal] = useState(null)
  const [workCentersModalOpen, setWorkCentersModalOpen] = useState(false)

  const loadTemplates = useCallback(() => {
    setLoading(true)
    setError(null)
    fetchAllPages(`${PRODUCTION_BASE}/routing-templates/`)
      .then(list => {
        setTemplates(list)
        if (!selectedId && list.length) setSelectedId(list[0].id)
      })
      .catch(e => { console.error(e); setError('Could not load routing templates.') })
      .finally(() => setLoading(false))
  }, [selectedId])

  const loadWorkCenters = useCallback(() => {
    return fetchAllPages(`${PRODUCTION_BASE}/work-centers/`).then(setWorkCenters).catch(() => setWorkCenters([]))
  }, [])

  useEffect(() => { loadTemplates() }, [loadTemplates])
  useEffect(() => { loadWorkCenters() }, [loadWorkCenters])

  const selected = useMemo(() => templates.find(t => t.id === selectedId) || null, [templates, selectedId])

  const handleToggleActive = async (tpl) => {
    try {
      await api.patch(`${PRODUCTION_BASE}/routing-templates/${tpl.id}/`, { is_active: !tpl.is_active })
      loadTemplates()
    } catch (e) { alert('Could not update template.') }
  }

  const handleDeleteTemplate = async (tpl) => {
    if (!window.confirm(`Delete "${tpl.name}"? This can't be undone.`)) return
    try {
      await api.delete(`${PRODUCTION_BASE}/routing-templates/${tpl.id}/`)
      if (selectedId === tpl.id) setSelectedId(null)
      loadTemplates()
    } catch (e) { alert(e.response?.data?.detail || 'Could not delete template — it may already be in use on production orders.') }
  }

  const handleDeleteStep = async (step) => {
    if (!window.confirm(`Delete step "${step.name}"?`)) return
    try {
      await api.delete(`${PRODUCTION_BASE}/routing-steps/${step.id}/`)
      loadTemplates()
    } catch (e) { alert(e.response?.data?.detail || 'Could not delete step.') }
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        input, select, textarea { font-family:${FONT} !important; }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-primary:disabled { opacity:.55; cursor:not-allowed; }
        .btn-outline:hover:not(:disabled) { background:#f1f5f9 !important; }
        .icon-btn:hover { background:#f1f5f9 !important; }
        .tpl-row { transition: background .12s; cursor:pointer; }
        .tpl-row:hover { background:#f8fafc; }
        .tpl-row.active { background:#eef2ff; }
        thead th { background:${PRIMARY}; color:#e2e8f0; font-size:11.5px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; padding:10px 12px; text-align:left; white-space:nowrap; }
        tbody td { padding:10px 12px; font-size:13px; color:#374151; border-bottom:1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom:none; }
      `}</style>

      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>Routing Templates</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>Standard operation sequences, by item or item category.</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-outline" style={btnOutline} onClick={loadTemplates}><Icon d={ic.refresh} size={14} color="#6b7280" /> Refresh</button>
            <button className="btn-outline" style={btnOutline} onClick={() => setWorkCentersModalOpen(true)}><Icon d={ic.layers} size={14} color="#6b7280" /> Work Centers</button>
            <button className="btn-primary" style={btnPrimary} onClick={() => setCreateOpen(true)}><Icon d={ic.plus} size={14} color="#fff" /> New Template</button>
          </div>
        </div>

        {loading ? <TabLoading label="Loading templates..." /> : error ? (
          <div style={{ ...card, padding: 20, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 10 }}><Icon d={ic.alertCircle} size={18} color="#dc2626" /> {error}</div>
        ) : templates.length === 0 ? (
          <div style={card}><EmptyHint text="No routing templates yet — create one to start defining standard process sequences." /></div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 16, alignItems: 'flex-start' }}>
            {/* ── TEMPLATE LIST ── */}
            <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
              {templates.map(tpl => (
                <div key={tpl.id} className={`tpl-row${selectedId === tpl.id ? ' active' : ''}`} onClick={() => setSelectedId(tpl.id)}
                  style={{ padding: '13px 16px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: PRIMARY, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tpl.name}</div>
                    <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 2 }}>{tpl.item_name || tpl.item_category || '—'} · {tpl.steps?.length ?? 0} steps</div>
                  </div>
                  <span style={{
                    flexShrink: 0, width: 8, height: 8, borderRadius: '50%',
                    background: tpl.is_active ? '#0fc878' : '#cbd5e1',
                  }} title={tpl.is_active ? 'Active' : 'Inactive'} />
                </div>
              ))}
            </div>

            {/* ── STEP EDITOR ── */}
            {selected && (
              <div style={{ ...card, padding: '18px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: PRIMARY }}>{selected.name}</h3>
                    <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6b7280' }}>{selected.item_name || selected.item_category || 'No item/category set'}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn-outline" style={{ ...btnOutline, padding: '6px 12px', fontSize: 12 }} onClick={() => handleToggleActive(selected)}>
                      {selected.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button className="icon-btn" style={iconBtn} onClick={() => handleDeleteTemplate(selected)} title="Delete template">
                      <Icon d={ic.trash} size={14} color="#dc2626" />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#374151', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Icon d={ic.layers} size={14} color="#6b7280" /> Steps
                  </h4>
                  <button className="btn-outline" style={{ ...btnOutline, padding: '6px 12px', fontSize: 12 }} onClick={() => setStepModal({ mode: 'add' })}>
                    <Icon d={ic.plus} size={12} color="#374151" /> Add Step
                  </button>
                </div>

                {!selected.steps || selected.steps.length === 0 ? (
                  <EmptyHint text="No steps yet." />
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead><tr><th>#</th><th>Name</th><th>Work Center</th><th>Std. Hours</th><th>Depends On</th><th></th></tr></thead>
                    <tbody>
                      {[...selected.steps].sort((a, b) => a.sequence - b.sequence).map(step => (
                        <tr key={step.id}>
                          <td>{step.sequence}</td>
                          <td style={{ fontWeight: 600, color: '#111827' }}>{step.name}</td>
                          <td>{step.work_center_name}</td>
                          <td>{step.standard_hours}</td>
                          <td>{selected.steps.find(s => s.id === step.depends_on_step)?.name || '—'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                              <button className="icon-btn" style={{ ...iconBtn, width: 26, height: 26 }} onClick={() => setStepModal({ mode: 'edit', step })}>
                                <Icon d={ic.edit} size={12} color="#374151" />
                              </button>
                              <button className="icon-btn" style={{ ...iconBtn, width: 26, height: 26 }} onClick={() => handleDeleteStep(step)}>
                                <Icon d={ic.trash} size={12} color="#dc2626" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {createOpen && (
        <CreateTemplateModal onClose={() => setCreateOpen(false)} onCreated={(tpl) => { setCreateOpen(false); loadTemplates(); setSelectedId(tpl.id) }} />
      )}
      {workCentersModalOpen && (
        <WorkCentersModal
          workCenters={workCenters}
          onClose={() => setWorkCentersModalOpen(false)}
          onRefresh={loadWorkCenters}
        />
      )}
      {stepModal && selected && (
        <StepModal
          mode={stepModal.mode}
          step={stepModal.step}
          template={selected}
          workCenters={workCenters}
          onWorkCenterCreated={loadWorkCenters}
          onClose={() => setStepModal(null)}
          onSaved={() => { setStepModal(null); loadTemplates() }}
        />
      )}
    </div>
  )
}

function CreateTemplateModal({ onClose, onCreated }) {
  const [name, setName] = useState('')
  const [targetType, setTargetType] = useState('item')
  const [itemId, setItemId] = useState('')
  const [itemLabel, setItemLabel] = useState('')
  const [itemCategory, setItemCategory] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSave = async () => {
    if (!name.trim()) { setError('Name is required.'); return }
    if (targetType === 'item' && !itemId) { setError('Pick an item.'); return }
    if (targetType === 'category' && !itemCategory.trim()) { setError('Item category is required.'); return }
    setSaving(true); setError(null)
    try {
      const res = await api.post(`${PRODUCTION_BASE}/routing-templates/`, {
        name,
        item: targetType === 'item' ? itemId : null,
        item_category: targetType === 'category' ? itemCategory : '',
        is_active: isActive,
      })
      onCreated(res.data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not create template.')
    } finally { setSaving(false) }
  }

  return (
    <ModalShell title="New Routing Template" onClose={onClose}>
      <FieldGroup label="Name"><input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Standard Panel Assembly" style={modalInput} /></FieldGroup>
      <FieldGroup label="Applies To">
        <div style={{ display: 'flex', gap: 16, marginBottom: 10 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input type="radio" checked={targetType === 'item'} onChange={() => setTargetType('item')} /> Specific item
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <input type="radio" checked={targetType === 'category'} onChange={() => setTargetType('category')} /> Item category
          </label>
        </div>
        {targetType === 'item'
          ? <ItemSearchSelect value={itemId} label={itemLabel} onChange={(id, label) => { setItemId(id); setItemLabel(label) }} />
          : <input value={itemCategory} onChange={e => setItemCategory(e.target.value)} placeholder="e.g. Control Panel" style={modalInput} />}
      </FieldGroup>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 14 }}>
        <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} /> Active
      </label>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>{saving ? 'Creating...' : 'Create Template'}</button>
      </div>
    </ModalShell>
  )
}

function StepModal({ mode, step, template, workCenters, onWorkCenterCreated, onClose, onSaved }) {
  const otherSteps = (template.steps || []).filter(s => s.id !== step?.id)
  const nextSequence = (template.steps || []).reduce((max, s) => Math.max(max, s.sequence), 0) + 1

  const [sequence, setSequence] = useState(step?.sequence ?? nextSequence)
  const [name, setName] = useState(step?.name ?? '')
  const [workCenterId, setWorkCenterId] = useState(step?.work_center ?? '')
  const [standardHours, setStandardHours] = useState(step?.standard_hours ?? '')
  const [dependsOn, setDependsOn] = useState(step?.depends_on_step ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [createWcOpen, setCreateWcOpen] = useState(false)

  const handleSave = async () => {
    if (!name.trim()) { setError('Step name is required.'); return }
    if (!workCenterId) { setError('Work center is required.'); return }
    setSaving(true); setError(null)
    const payload = {
      template: template.id,
      sequence: Number(sequence) || 1,
      name,
      work_center: workCenterId,
      standard_hours: standardHours || 0,
      depends_on_step: dependsOn || null,
    }
    try {
      if (mode === 'edit') await api.patch(`${PRODUCTION_BASE}/routing-steps/${step.id}/`, payload)
      else await api.post(`${PRODUCTION_BASE}/routing-steps/`, payload)
      onSaved()
    } catch (e) {
      setError(e.response?.data?.detail || Object.values(e.response?.data || {})[0]?.[0] || 'Could not save step.')
    } finally { setSaving(false) }
  }

  return (
    <>
      <ModalShell title={mode === 'edit' ? `Edit Step — ${step.name}` : 'Add Step'} onClose={onClose}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: 10 }}>
          <FieldGroup label="Seq."><input type="number" min="1" value={sequence} onChange={e => setSequence(e.target.value)} style={modalInput} /></FieldGroup>
          <FieldGroup label="Step Name"><input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Panel Wiring" style={modalInput} /></FieldGroup>
        </div>
        <FieldGroup
          label="Work Center"
          action={
            <button
              type="button"
              onClick={() => setCreateWcOpen(true)}
              style={{ background: 'none', border: 'none', color: ACCENT, cursor: 'pointer', fontSize: 11.5, fontWeight: 700, padding: 0 }}
            >
              + New Work Center
            </button>
          }
        >
          <select value={workCenterId} onChange={e => setWorkCenterId(e.target.value)} style={modalInput}>
            <option value="">Select a work center…</option>
            {workCenters.map(w => <option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}
          </select>
          {workCenters.length === 0 && (
            <div style={{ fontSize: 12, color: '#b45309', marginTop: 4 }}>
              No work centers available yet. Click <strong>+ New Work Center</strong> above to create one.
            </div>
          )}
        </FieldGroup>
        <FieldGroup label="Standard Hours"><input type="number" min="0" step="0.5" value={standardHours} onChange={e => setStandardHours(e.target.value)} style={modalInput} /></FieldGroup>
        <FieldGroup label="Depends On (optional predecessor)">
          <select value={dependsOn} onChange={e => setDependsOn(e.target.value)} style={modalInput}>
            <option value="">None</option>
            {otherSteps.map(s => <option key={s.id} value={s.id}>{s.sequence}. {s.name}</option>)}
          </select>
        </FieldGroup>
        {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
          <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>{saving ? 'Saving...' : 'Save Step'}</button>
        </div>
      </ModalShell>

      {createWcOpen && (
        <CreateWorkCenterModal
          onClose={() => setCreateWcOpen(false)}
          onCreated={(newWc) => {
            setCreateWcOpen(false)
            if (onWorkCenterCreated) onWorkCenterCreated()
            setWorkCenterId(newWc.id)
          }}
        />
      )}
    </>
  )
}

function WorkCentersModal({ workCenters, onClose, onRefresh }) {
  const [createOpen, setCreateOpen] = useState(false)
  const [search, setSearch] = useState('')

  const filtered = workCenters.filter(w =>
    (w.code || '').toLowerCase().includes(search.toLowerCase()) ||
    (w.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (w.department || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <ModalShell title="Work Centers (Master Data)" onClose={onClose} maxWidth={680}>
      <p style={{ margin: '0 0 14px', fontSize: 12.5, color: '#6b7280' }}>
        Physical stations & departments on your shop floor (e.g. Fabrication, Wiring, Assembly, FAT Bay).
      </p>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Filter work centers by code, name, department..."
          style={{ ...modalInput, flex: 1, padding: '7px 11px', fontSize: 12.5 }}
        />
        <button
          className="btn-primary"
          style={{ ...btnPrimary, padding: '7px 14px', fontSize: 12 }}
          onClick={() => setCreateOpen(true)}
        >
          <Icon d={ic.plus} size={13} color="#fff" /> New Work Center
        </button>
      </div>

      {workCenters.length === 0 ? (
        <EmptyHint text="No work centers defined yet. Click '+ New Work Center' to add one." />
      ) : (
        <div style={{ maxHeight: 380, overflowY: 'auto', border: `1px solid ${BORDER}`, borderRadius: 8 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Department</th>
                <th>Cap (Hrs/Day)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(w => (
                <tr key={w.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{w.code}</td>
                  <td style={{ fontWeight: 600 }}>{w.name}</td>
                  <td style={{ color: '#6b7280' }}>{w.department || '—'}</td>
                  <td>{w.capacity_hours_per_day || 8} hrs</td>
                  <td>
                    <span style={{
                      display: 'inline-block',
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 600,
                      background: w.is_active ? '#ecfdf5' : '#f1f5f9',
                      color: w.is_active ? '#059669' : '#64748b'
                    }}>
                      {w.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Close</button>
      </div>

      {createOpen && (
        <CreateWorkCenterModal
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            setCreateOpen(false)
            onRefresh()
          }}
        />
      )}
    </ModalShell>
  )
}

function CreateWorkCenterModal({ onClose, onCreated }) {
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [department, setDepartment] = useState('')
  const [capacity, setCapacity] = useState('8')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSave = async () => {
    if (!code.trim()) { setError('Work center code is required (e.g. WIRING, FAB).'); return }
    if (!name.trim()) { setError('Work center name is required.'); return }
    setSaving(true); setError(null)
    try {
      const res = await api.post(`${PRODUCTION_BASE}/work-centers/`, {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        department: department.trim(),
        capacity_hours_per_day: Number(capacity) || 8,
        is_active: true,
      })
      onCreated(res.data)
    } catch (e) {
      const msg = e.response?.data?.detail
        || e.response?.data?.code?.[0]
        || e.response?.data?.name?.[0]
        || 'Could not create work center.'
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title="New Work Center" onClose={onClose} maxWidth={440} zIndex={1100}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
        <FieldGroup label="Code">
          <input
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. CNC"
            style={modalInput}
            autoFocus
          />
        </FieldGroup>
        <FieldGroup label="Work Center Name">
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. CNC Machining Center"
            style={modalInput}
          />
        </FieldGroup>
      </div>
      <FieldGroup label="Department (Optional)">
        <input
          value={department}
          onChange={e => setDepartment(e.target.value)}
          placeholder="e.g. Mechanical, Electrical, QA"
          style={modalInput}
        />
      </FieldGroup>
      <FieldGroup label="Daily Capacity (Hours)">
        <input
          type="number"
          min="1"
          max="24"
          step="0.5"
          value={capacity}
          onChange={e => setCapacity(e.target.value)}
          style={modalInput}
        />
      </FieldGroup>
      {error && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button className="btn-outline" style={btnOutline} onClick={onClose}>Cancel</button>
        <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSave}>
          {saving ? 'Creating...' : 'Create Work Center'}
        </button>
      </div>
    </ModalShell>
  )
}
