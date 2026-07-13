// pages/shared/engineering/EngineeringItemDetail.jsx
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
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  plus: 'M12 5v14M5 12h14',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
  link: 'M17 17h-3v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2h3V9',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  calendar: 'M8 2v4M16 2v4M3 10h18M21 4h-3M3 4h3M5 4h2M17 4h2M19 4h2M3 8h18M3 20h18M8 14h8M8 18h4',
  tag: 'M7 7h.01M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z',
  layers: 'M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
}

const CLASS_LABELS = {
  A: 'Class A - High Value',
  B: 'Class B - Medium Value',
  C: 'Class C - Low Value / Consumables',
}

const STATUS_COLORS = {
  A: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
  B: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  C: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
}

function ClassBadge({ itemClass }) {
  const s = STATUS_COLORS[itemClass] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '4px 12px', borderRadius: 20,
      fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {itemClass}
    </span>
  )
}

function StatusBadge({ active }) {
  return (
    <span style={{
      background: active ? '#e6fff5' : '#f1f5f9',
      color: active ? '#0a9e6e' : '#475569',
      padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600,
      display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: active ? '#0fc878' : '#94a3b8' }} />
      {active ? 'Active' : 'Inactive'}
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

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', padding: '6px 0' }}>
      <span style={{ minWidth: 140, color: '#6b7280', fontSize: 13, fontWeight: 500 }}>{label} :</span>
      <span style={{ color: '#111827', fontSize: 13.5, fontWeight: 500 }}>{value || '—'}</span>
    </div>
  )
}

export default function EngineeringItemDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('details')
  const [actionLoading, setActionLoading] = useState(false)

  const [linkModalOpen, setLinkModalOpen] = useState(false)
  const [revisionModalOpen, setRevisionModalOpen] = useState(false)
  const [inventoryItems, setInventoryItems] = useState([])
  const [selectedInventoryId, setSelectedInventoryId] = useState('')
  const [inventoryLoading, setInventoryLoading] = useState(false)

  const loadItem = useCallback(() => {
    setLoading(true)
    setError(null)
    api.get(`/engineering/items/${id}/`)
      .then(r => setItem(r.data))
      .catch(e => { console.error(e); setError('Could not load engineering item.') })
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => { loadItem() }, [loadItem])

  const handleToggleActive = async () => {
    setActionLoading(true)
    try {
      await api.post(`/engineering/items/${id}/toggle_active/`)
      await loadItem()
    } catch (e) {
      console.error(e)
      alert(e.response?.data?.detail || 'Action failed.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleLinkInventory = async () => {
    if (!selectedInventoryId) {
      alert('Please select an inventory item.')
      return
    }
    setActionLoading(true)
    try {
      await api.post(`/engineering/items/${id}/link-inventory/`, {
        inventory_item_id: selectedInventoryId,
      })
      await loadItem()
      setLinkModalOpen(false)
      setSelectedInventoryId('')
    } catch (e) {
      console.error(e)
      alert(e.response?.data?.detail || 'Could not link inventory item.')
    } finally {
      setActionLoading(false)
    }
  }

  const openLinkModal = () => {
    setInventoryLoading(true)
    api.get('/inventory/items/?is_active=true')
      .then(r => setInventoryItems(r.data?.results || r.data || []))
      .catch(e => console.error(e))
      .finally(() => setInventoryLoading(false))
    setLinkModalOpen(true)
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, fontFamily: FONT }}>
      <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  if (error || !item) return (
    <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
      {error || 'Item not found.'}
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
        .tab-btn { transition: all .15s; }
        .tab-btn:hover:not(.active) { background:#f1f5f9 !important; color:#374151 !important; }
        thead th { background:${PRIMARY}; color:#e2e8f0; font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; padding:10px 14px; text-align:left; }
        thead th:first-child { border-radius:8px 0 0 0; }
        thead th:last-child { border-radius:0 8px 0 0; }
        tbody td { padding:10px 14px; font-size:13px; color:#374151; border-bottom:1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom:none; }
      `}</style>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* HEADER */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => navigate(`/${role}/engineering/items`)}
              className="btn-outline"
              style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            >
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>
                  {item.item_code}
                </h1>
                <ClassBadge itemClass={item.item_class} />
                <StatusBadge active={item.is_active} />
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#6b7280' }}>
                {item.name}
                {item.category && <> · {item.category}</>}
                {item.sub_category && <> / {item.sub_category}</>}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {isManager && (
              <>
                <button className="btn-outline" style={btnOutline} onClick={handleToggleActive} disabled={actionLoading}>
                  {item.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <button className="btn-primary" style={btnPrimary} onClick={() => setRevisionModalOpen(true)}>
                  <Icon d={ic.plus} size={14} color="#fff" /> New Revision
                </button>
              </>
            )}
          </div>
        </div>

        {/* TABS */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 18, background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: 6 }}>
          {[
            { key: 'details', label: 'Details', icon: ic.tag },
            { key: 'revisions', label: 'Revisions', icon: ic.calendar },
            { key: 'documents', label: 'Documents', icon: ic.file },
            { key: 'boms', label: 'BOM Usage', icon: ic.layers },
          ].map(t => (
            <button
              key={t.key}
              className={`tab-btn${activeTab === t.key ? ' active' : ''}`}
              onClick={() => setActiveTab(t.key)}
              style={{
                display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', borderRadius: 8,
                border: 'none', background: activeTab === t.key ? PRIMARY : 'transparent',
                color: activeTab === t.key ? '#fff' : '#6b7280', fontSize: 13, fontWeight: 600,
                cursor: 'pointer', fontFamily: FONT,
              }}
            >
              <Icon d={t.icon} size={14} color={activeTab === t.key ? '#fff' : '#9ca3af'} />
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB CONTENT */}
        {activeTab === 'details' && <DetailsTab item={item} isManager={isManager} onLink={openLinkModal} />}
        {activeTab === 'revisions' && <RevisionsTab item={item} />}
        {activeTab === 'documents' && <DocumentsTab item={item} isManager={isManager} />}
        {activeTab === 'boms' && <BOMUsageTab item={item} />}
      </div>

      {/* MODALS */}
      {linkModalOpen && (
        <ModalShell title="Link Inventory Item" onClose={() => setLinkModalOpen(false)}>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
            Select an inventory item to link to <strong>{item.item_code}</strong>.
            {item.inventory_item && (
              <span style={{ display: 'block', marginTop: 6, color: '#16a34a' }}>
                ✓ Currently linked to {item.inventory_item_code}
              </span>
            )}
          </p>
          {inventoryLoading ? (
            <div style={{ padding: 20, textAlign: 'center', color: '#94a3b8' }}>Loading inventory items...</div>
          ) : (
            <select
              value={selectedInventoryId}
              onChange={e => setSelectedInventoryId(e.target.value)}
              style={{
                width: '100%', padding: '10px 13px', border: `1.5px solid ${BORDER}`,
                borderRadius: 8, fontSize: 13.5, fontFamily: FONT, marginBottom: 16,
              }}
            >
              <option value="">Select an inventory item...</option>
              {inventoryItems.map(i => (
                <option key={i.id} value={i.id}>
                  {i.item_code} — {i.name}
                </option>
              ))}
            </select>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button className="btn-outline" style={btnOutline} onClick={() => setLinkModalOpen(false)}>Cancel</button>
            <button className="btn-primary" style={btnPrimary} disabled={actionLoading} onClick={handleLinkInventory}>
              {actionLoading ? 'Linking...' : 'Link Item'}
            </button>
          </div>
        </ModalShell>
      )}

      {revisionModalOpen && (
        <NewRevisionModal
          item={item}
          onClose={() => setRevisionModalOpen(false)}
          onCreated={() => { setRevisionModalOpen(false); loadItem() }}
        />
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// DETAILS TAB
// ──────────────────────────────────────────────────────────────────────────────

function DetailsTab({ item, isManager, onLink }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <div style={card}>
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: PRIMARY }}>Basic Information</h3>
        <InfoRow label="Item Code" value={item.item_code} />
        <InfoRow label="Name" value={item.name} />
        <InfoRow label="Description" value={item.description} />
        <InfoRow label="Item Class" value={CLASS_LABELS[item.item_class] || item.item_class} />
        <InfoRow label="Category" value={item.category} />
        <InfoRow label="Sub Category" value={item.sub_category} />
        <InfoRow label="UOM" value={item.uom} />
        <InfoRow label="Status" value={item.is_active ? 'Active' : 'Inactive'} />
      </div>

      <div style={card}>
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: PRIMARY }}>Engineering Details</h3>
        <InfoRow label="Drawing Number" value={item.drawing_number} />
        <InfoRow label="Current Revision" value={item.current_revision} />
        <InfoRow label="Make" value={item.make} />
        <InfoRow label="Model" value={item.model} />
        <InfoRow label="Manufacturer Part No." value={item.manufacturer_part_number} />
        <InfoRow label="Customer Part No." value={item.customer_part_number} />

        <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
          <h4 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: PRIMARY }}>Inventory Link</h4>
          {item.inventory_item ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ color: '#16a34a', fontWeight: 600 }}>✓ Linked to</span>
              <span style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY }}>{item.inventory_item_code}</span>
              <span style={{ color: '#6b7280' }}>—</span>
              <span style={{ color: '#374151' }}>{item.inventory_item_name}</span>
            </div>
          ) : (
            <div>
              <p style={{ color: '#9ca3af', fontSize: 13, margin: '0 0 12px' }}>Not linked to any inventory item.</p>
              {isManager && (
                <button className="btn-outline" style={btnOutline} onClick={onLink}>
                  <Icon d={ic.link} size={14} color="#374151" /> Link Inventory Item
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {item.specification && (
        <div style={{ ...card, gridColumn: '1/-1' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: PRIMARY }}>Specification</h3>
          <div style={{ fontSize: 13.5, color: '#374151', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
            {item.specification}
          </div>
        </div>
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// REVISIONS TAB
// ──────────────────────────────────────────────────────────────────────────────

function RevisionsTab({ item }) {
  const [revisions, setRevisions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/engineering/items/${item.id}/revisions/`)
      .then(r => setRevisions(r.data || []))
      .catch(e => console.error(e))
      .finally(() => setLoading(false))
  }, [item.id])

  if (loading) return <div style={{ padding: 20, textAlign: 'center', color: '#94a3b8' }}>Loading revisions...</div>

  return (
    <div style={card}>
      {revisions.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>No revisions recorded.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Revision', 'Drawing No.', 'Effective Date', 'Obsoleted Date', 'Status', 'Change Description'].map(h => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {revisions.map(rev => (
                <tr key={rev.id} style={{ background: rev.is_current ? '#f0fdf4' : 'transparent' }}>
                  <td style={{ fontWeight: 700, color: rev.is_current ? '#16a34a' : PRIMARY }}>
                    {rev.revision}
                    {rev.is_current && <span style={{ marginLeft: 8, fontSize: 10, color: '#16a34a', fontWeight: 600 }}>CURRENT</span>}
                  </td>
                  <td>{rev.drawing_number || '—'}</td>
                  <td>{fmtDate(rev.effective_date)}</td>
                  <td>{rev.obsoleted_date ? fmtDate(rev.obsoleted_date) : '—'}</td>
                  <td>{rev.is_current ? 'Active' : 'Superseded'}</td>
                  <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{rev.change_description || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// DOCUMENTS TAB
// ──────────────────────────────────────────────────────────────────────────────

function DocumentsTab({ item, isManager }) {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)

  const loadDocs = useCallback(() => {
    setLoading(true)
    api.get(`/engineering/items/${item.id}/documents/`)
      .then(r => setDocuments(r.data || []))
      .catch(e => console.error(e))
      .finally(() => setLoading(false))
  }, [item.id])

  useEffect(() => { loadDocs() }, [loadDocs])

  const handleUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)
    formData.append('title', file.name)
    formData.append('doc_type', 'OTHER')

    setUploading(true)
    try {
      await api.post(`/engineering/items/${item.id}/documents/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      await loadDocs()
    } catch (e) {
      console.error(e)
      alert('Could not upload document.')
    } finally {
      setUploading(false)
    }
  }

  if (loading) return <div style={{ padding: 20, textAlign: 'center', color: '#94a3b8' }}>Loading documents...</div>

  return (
    <div style={card}>
      {isManager && (
        <div style={{ marginBottom: 16 }}>
          <label className="btn-outline" style={{ ...btnOutline, cursor: 'pointer', display: 'inline-flex' }}>
            <Icon d={ic.plus} size={14} color="#374151" /> Upload Document
            <input type="file" onChange={handleUpload} disabled={uploading} style={{ display: 'none' }} />
          </label>
          {uploading && <span style={{ marginLeft: 12, color: '#94a3b8', fontSize: 13 }}>Uploading...</span>}
        </div>
      )}

      {documents.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>No documents uploaded.</div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {documents.map(doc => (
            <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: '#f9fafb', borderRadius: 8, border: `1px solid ${BORDER}` }}>
              <Icon d={ic.file} size={20} color={PRIMARY} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: PRIMARY, fontSize: 13.5 }}>{doc.title}</div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>{doc.doc_type} · Uploaded {fmtDate(doc.uploaded_at)}</div>
              </div>
              {doc.file_url && (
                <a href={doc.file_url} target="_blank" rel="noopener noreferrer" style={{ color: ACCENT, textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>
                  Download
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// BOM USAGE TAB
// ──────────────────────────────────────────────────────────────────────────────

function BOMUsageTab({ item }) {
  const [boms, setBoms] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/engineering/boms/?status=APPROVED')
      .then(r => {
        const data = r.data?.results || r.data || []
        // Filter BOMs that use this item
        // Note: This would need a backend endpoint ideally, but for now we filter client-side
        // or we can call /engineering/boms/active-for-item/?item_id= if available
        setBoms(data.filter(b => b.parent_item === item.id))
        setLoading(false)
      })
      .catch(e => { console.error(e); setLoading(false) })
  }, [item.id])

  if (loading) return <div style={{ padding: 20, textAlign: 'center', color: '#94a3b8' }}>Loading BOMs...</div>

  return (
    <div style={card}>
      {boms.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
          <Icon d={ic.layers} size={32} color="#cbd5e1" />
          <p style={{ marginTop: 12 }}>This item is not used as a parent in any BOM.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['BOM Number', 'Name', 'Version', 'Status', 'Effective Date'].map(h => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {boms.map(bom => (
                <tr key={bom.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY }}>{bom.bom_number}</td>
                  <td>{bom.name}</td>
                  <td>{bom.version}</td>
                  <td>
                    <span style={{
                      padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                      background: bom.status === 'APPROVED' ? '#e6fff5' : '#fffbe6',
                      color: bom.status === 'APPROVED' ? '#0a9e6e' : '#c8860a',
                    }}>
                      {bom.status}
                    </span>
                  </td>
                  <td>{fmtDate(bom.effective_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// NEW REVISION MODAL
// ──────────────────────────────────────────────────────────────────────────────

function NewRevisionModal({ item, onClose, onCreated }) {
  const [form, setForm] = useState({
    revision: '',
    drawing_number: item.drawing_number || '',
    specification: item.specification || '',
    change_description: '',
    effective_date: new Date().toISOString().split('T')[0],
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async () => {
    if (!form.revision.trim()) {
      setError('Revision label is required (e.g., "Rev B")')
      return
    }
    if (!form.change_description.trim()) {
      setError('Change description is required.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await api.post(`/engineering/items/${item.id}/revisions/`, form)
      onCreated()
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not create revision.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title="Create New Revision" onClose={onClose}>
      <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
        Create a new revision for <strong>{item.item_code}</strong>.
        This will mark the current revision as superseded.
      </p>

      <FieldGroup label="Revision Label *">
        <input
          value={form.revision}
          onChange={e => setForm({ ...form, revision: e.target.value })}
          placeholder="e.g. Rev B, Rev C"
          style={modalInput}
        />
      </FieldGroup>

      <FieldGroup label="Drawing Number">
        <input
          value={form.drawing_number}
          onChange={e => setForm({ ...form, drawing_number: e.target.value })}
          placeholder="Drawing number at this revision"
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

      <FieldGroup label="Change Description *">
        <textarea
          value={form.change_description}
          onChange={e => setForm({ ...form, change_description: e.target.value })}
          placeholder="What changed vs. previous revision?"
          style={{ ...modalInput, height: 80, resize: 'vertical' }}
        />
      </FieldGroup>

      <FieldGroup label="Specification Snapshot">
        <textarea
          value={form.specification}
          onChange={e => setForm({ ...form, specification: e.target.value })}
          placeholder="Full specification at this revision"
          style={{ ...modalInput, height: 100, resize: 'vertical' }}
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