// pages/shared/engineering/BOMCreate.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6L6 18M6 6l12 12',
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

export default function BOMCreate({ role = 'manager' }) {
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [form, setForm] = useState({
    name: '',
    parent_item: '',
    version: 'Rev A',
    description: '',
    effective_date: new Date().toISOString().split('T')[0],
    is_active: true,
  })

  const [engineeringItems, setEngineeringItems] = useState([])
  const [loadingItems, setLoadingItems] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  // Load engineering items for dropdown
  useEffect(() => {
    setLoadingItems(true)
    api.get('/engineering/items/dropdown/')
      .then(r => {
        const data = r.data?.results || r.data || []
        setEngineeringItems(data)
      })
      .catch(e => console.error('Error loading items:', e))
      .finally(() => setLoadingItems(false))
  }, [])

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError('BOM name is required.')
      return
    }
    if (!form.parent_item) {
      setError('Parent item is required.')
      return
    }
    if (!form.effective_date) {
      setError('Effective date is required.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const res = await api.post('/engineering/boms/', form)
      navigate(`/${role}/engineering/boms/${res.data.id}`)
    } catch (e) {
      console.error(e)
      const data = e.response?.data
      const msg = data?.detail || data?.name || data?.parent_item || 'Something went wrong.'
      setError(Array.isArray(msg) ? msg[0] : msg)
    } finally {
      setSaving(false)
    }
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
      `}</style>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* HEADER */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <button
            onClick={() => navigate(`/${role}/engineering/boms`)}
            className="btn-outline"
            style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>New BOM</h1>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              Create a new Bill of Materials
            </p>
          </div>
        </div>

        {/* FORM */}
        <div style={card}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* Left Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelBase}>BOM Name *</label>
                <input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. SWAS Panel BOM"
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Parent Item *</label>
                <select
                  value={form.parent_item}
                  onChange={e => setForm({ ...form, parent_item: e.target.value })}
                  style={inputBase}
                  disabled={loadingItems}
                >
                  <option value="">{loadingItems ? 'Loading items...' : 'Select parent item...'}</option>
                  {engineeringItems.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.item_code} — {item.name} ({item.uom})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelBase}>Version *</label>
                <input
                  value={form.version}
                  onChange={e => setForm({ ...form, version: e.target.value })}
                  placeholder="e.g. Rev A, Rev B"
                  style={inputBase}
                />
              </div>

              <div>
                <label style={labelBase}>Effective Date *</label>
                <input
                  type="date"
                  value={form.effective_date}
                  onChange={e => setForm({ ...form, effective_date: e.target.value })}
                  style={inputBase}
                />
              </div>
            </div>

            {/* Right Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelBase}>Description</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  placeholder="Description of this BOM"
                  style={{ ...inputBase, height: 100, resize: 'vertical' }}
                />
              </div>

              <div style={{ marginTop: 'auto' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <span style={{ fontSize: 13.5, color: '#374151', fontWeight: 500 }}>Active</span>
                </label>
                <p style={{ fontSize: 12, color: '#9ca3af', margin: '4px 0 0 26px' }}>
                  Only one active BOM per parent item at a time
                </p>
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '12px 16px', background: '#fef2f2',
              border: '1px solid #fecaca', borderRadius: 10,
              color: '#dc2626', fontSize: 13, marginTop: 16,
            }}>
              <Icon d={ic.alertCircle} size={16} color="#dc2626" />
              {error}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
            <button className="btn-outline" style={btnOutline} onClick={() => navigate(`/${role}/engineering/boms`)}>
              Cancel
            </button>
            <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSubmit}>
              {saving ? 'Creating...' : (
                <>
                  <Icon d={ic.save} size={14} color="#fff" /> Create BOM
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}