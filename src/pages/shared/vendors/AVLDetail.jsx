// pages/shared/vendors/AVLDetail.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from "../../../components/Toast"

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
}

const CATEGORY_LABELS = {
  MECHANICAL: 'Mechanical',
  ELECTRICAL: 'Electrical',
  RAW_MATERIAL: 'Raw Material',
  CONSUMABLE: 'Consumable',
  CIVIL: 'Civil',
  IT: 'IT / Software',
  LOGISTICS: 'Logistics / Transport',
  OTHER: 'Other',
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

const btnSuccess = {
  background: '#16a34a', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnDanger = {
  background: '#dc2626', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const inputBase = {
  width: '100%', padding: '10px 13px',
  border: `1.5px solid ${BORDER}`, borderRadius: 8,
  fontSize: 13.5, fontFamily: FONT, color: '#111827',
  background: '#fff', boxSizing: 'border-box',
}

const labelBase = {
  fontSize: 11, fontWeight: 600, color: '#9ca3af',
  letterSpacing: '.05em', textTransform: 'uppercase',
  display: 'block', marginBottom: 6,
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', padding: '4px 0' }}>
      <span style={{ minWidth: 140, color: '#6b7280', fontSize: 13, fontWeight: 500 }}>{label} :</span>
      <span style={{ color: '#111827', fontSize: 13.5, fontWeight: 500 }}>{value || '—'}</span>
    </div>
  )
}

export default function AVLDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [entry, setEntry] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    vendor: '',
    item_category: '',
    item_code: '',
    valid_until: '',
    remarks: '',
  })
  const [vendors, setVendors] = useState([])

  const fetchEntry = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`/vendors/avl/${id}/`)
      setEntry(res.data)
      setForm({
        vendor: res.data.vendor,
        item_category: res.data.item_category,
        item_code: res.data.item_code || '',
        valid_until: res.data.valid_until || '',
        remarks: res.data.remarks || '',
      })
    } catch (err) {
      console.error('Error fetching AVL entry:', err)
      setError('Could not load AVL entry.')
    } finally {
      setLoading(false)
    }
  }, [id])

  // Fetch vendors for dropdown
  useEffect(() => {
    api.get('/vendors/?is_approved=true&status=ACTIVE')
      .then(r => {
        const data = r.data?.results || r.data || []
        setVendors(data)
      })
      .catch(e => console.error('Error loading vendors:', e))
  }, [])

  useEffect(() => {
    fetchEntry()
  }, [fetchEntry])

  const handleSave = async () => {
    if (!form.vendor) {
      alert('Please select a vendor.')
      return
    }
    if (!form.item_category) {
      alert('Please select a category.')
      return
    }

    setSaving(true)
    try {
      await api.patch(`/vendors/avl/${id}/`, form)
      setToast('AVL entry updated successfully.')
      await fetchEntry()
      setIsEditing(false)
    } catch (err) {
      console.error('Error updating AVL entry:', err)
      alert(err.response?.data?.detail || 'Failed to update entry.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`Remove this vendor from Approved Vendor List?`)) return
    setSaving(true)
    try {
      await api.delete(`/vendors/avl/${id}/`)
      setToast('Entry removed from AVL.')
      setTimeout(() => navigate(`/${role}/vendors/avl`), 500)
    } catch (err) {
      console.error('Error deleting AVL entry:', err)
      alert('Failed to remove entry.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, fontFamily: FONT }}>
        <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  if (error || !entry) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
        {error || 'AVL entry not found.'}
      </div>
    )
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        input, select, textarea { font-family:${FONT} !important; }
        .btn-primary:hover { background:#1a3f5c !important; }
        .btn-outline:hover { background:#f1f5f9 !important; }
        .btn-success:hover { background:#15803d !important; }
        .btn-danger:hover { background:#b91c1c !important; }
      `}</style>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => navigate(`/${role}/vendors/avl`)}
              className="btn-outline"
              style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            >
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>
                AVL Entry
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                {entry.vendor_name} — {entry.vendor_code}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn-outline"
              style={btnOutline}
              onClick={() => navigate(`/${role}/vendors/${entry.vendor}`)}
            >
              View Full Profile
            </button>
            {isManager && (
              <>
                <button className="btn-outline" style={btnOutline} onClick={() => setIsEditing(true)} disabled={isEditing}>
                  <Icon d={ic.edit} size={14} color="#374151" /> Edit
                </button>
                <button className="btn-danger" style={btnDanger} onClick={handleDelete} disabled={saving}>
                  <Icon d={ic.x} size={14} color="#fff" /> Remove
                </button>
              </>
            )}
          </div>
        </div>

        {/* ── DETAILS ── */}
        <div style={card}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>
            Entry Details
          </h3>

          {isEditing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelBase}>Vendor *</label>
                <select
                  value={form.vendor}
                  onChange={e => setForm({ ...form, vendor: e.target.value })}
                  style={inputBase}
                >
                  <option value="">Select Vendor...</option>
                  {vendors.map(v => (
                    <option key={v.id} value={v.id}>{v.vendor_code} - {v.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelBase}>Category *</label>
                <select
                  value={form.item_category}
                  onChange={e => setForm({ ...form, item_category: e.target.value })}
                  style={inputBase}
                >
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelBase}>Item Code (Optional)</label>
                <input
                  value={form.item_code}
                  onChange={e => setForm({ ...form, item_code: e.target.value })}
                  placeholder="Leave blank for category-level approval"
                  style={inputBase}
                />
                <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                  If left blank, vendor is approved for ALL items in this category.
                </div>
              </div>

              <div>
                <label style={labelBase}>Valid Until (Optional)</label>
                <input
                  type="date"
                  value={form.valid_until}
                  onChange={e => setForm({ ...form, valid_until: e.target.value })}
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Remarks</label>
                <textarea
                  value={form.remarks}
                  onChange={e => setForm({ ...form, remarks: e.target.value })}
                  style={{ ...inputBase, height: 70, resize: 'vertical' }}
                  placeholder="Any notes about this approval"
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                <button className="btn-success" style={btnSuccess} disabled={saving} onClick={handleSave}>
                  <Icon d={ic.save} size={14} color="#fff" /> Save Changes
                </button>
                <button className="btn-outline" style={btnOutline} onClick={() => { setIsEditing(false); fetchEntry() }}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <InfoRow label="Vendor" value={entry.vendor_name} />
                <InfoRow label="Vendor Code" value={entry.vendor_code} />
                <InfoRow label="Category" value={CATEGORY_LABELS[entry.item_category] || entry.item_category} />
                <InfoRow label="Item Code" value={entry.item_code || 'All items (category-level)'} />
              </div>
              <div>
                <InfoRow label="Approved By" value={entry.approved_by_name || '—'} />
                <InfoRow label="Approved At" value={entry.approved_at ? fmtDate(entry.approved_at) : '—'} />
                <InfoRow label="Valid Until" value={entry.valid_until ? fmtDate(entry.valid_until) : '—'} />
                <InfoRow label="Remarks" value={entry.remarks || '—'} />
              </div>
            </div>
          )}
        </div>

        {/* ── STATUS NOTE ── */}
        <div style={{
          ...card, marginTop: 16,
          background: '#f0f7ff', borderColor: ACCENT,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Icon d={ic.check} size={18} color={ACCENT} />
            <span style={{ fontSize: 13.5, color: '#374151' }}>
              This vendor is <strong>approved</strong> to supply 
              {entry.item_code ? (
                <> item <strong>{entry.item_code}</strong></>
              ) : (
                <> <strong>any item</strong> in the <strong>{CATEGORY_LABELS[entry.item_category]}</strong> category</>
              )}
              .
            </span>
          </div>
        </div>

        {/* ── DELETE WARNING ── */}
        {isManager && (
          <div style={{
            ...card, marginTop: 16,
            background: '#fef2f2', borderColor: '#fecaca',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Icon d={ic.alertCircle} size={18} color="#dc2626" />
              <span style={{ fontSize: 13.5, color: '#991b1b' }}>
                Removing this entry will <strong>deactivate</strong> this vendor's approval for 
                {entry.item_code ? (
                  <> item <strong>{entry.item_code}</strong></>
                ) : (
                  <> the <strong>{CATEGORY_LABELS[entry.item_category]}</strong> category</>
                )}
                . They will no longer appear in RFQ vendor selection.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}