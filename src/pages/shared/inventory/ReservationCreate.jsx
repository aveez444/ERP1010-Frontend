// pages/shared/inventory/ReservationCreate.jsx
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
  lock: 'M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 10 0v4',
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

const btnSuccess = {
  background: '#16a34a', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

export default function ReservationCreate({ role = 'employee', onClose, onSuccess }) {
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [form, setForm] = useState({
    project: '',
    item: '',
    warehouse: '',
    requested_qty: 1,
    required_by_date: new Date().toISOString().split('T')[0],
    notes: '',
  })

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  // Dropdown data
  const [projects, setProjects] = useState([])
  const [items, setItems] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [loadingData, setLoadingData] = useState(true)

  // Selected item details
  const [selectedItemUom, setSelectedItemUom] = useState('NOS')

  useEffect(() => {
    const fetchData = async () => {
      setLoadingData(true)
      try {
        const [projectsRes, itemsRes, warehousesRes] = await Promise.all([
          api.get('/projects/'),
          api.get('/inventory/items/?is_active=true'),
          api.get('/inventory/warehouses/'),
        ])
        setProjects(projectsRes.data?.results || projectsRes.data || [])
        setItems(itemsRes.data?.results || itemsRes.data || [])
        setWarehouses(warehousesRes.data?.results || warehousesRes.data || [])
      } catch (err) {
        console.error('Error loading data:', err)
        setError('Could not load required data.')
      } finally {
        setLoadingData(false)
      }
    }
    fetchData()
  }, [])

  // Update UOM when item changes
  useEffect(() => {
    if (form.item) {
      const selected = items.find(i => i.id === form.item)
      if (selected) {
        setSelectedItemUom(selected.uom || 'NOS')
      }
    }
  }, [form.item, items])

  const handleSubmit = async () => {
    if (!form.project) {
      setError('Please select a Project.')
      return
    }
    if (!form.item) {
      setError('Please select an Item.')
      return
    }
    if (!form.warehouse) {
      setError('Please select a Warehouse.')
      return
    }
    if (!form.requested_qty || form.requested_qty <= 0) {
      setError('Please enter a valid quantity.')
      return
    }

    setSaving(true)
    setError(null)
    setSuccess(null)

    try {
      const payload = {
        ...form,
        requested_qty: parseFloat(form.requested_qty),
      }

      const res = await api.post('/inventory/reservations/', payload)
      setSuccess(`Reservation created successfully!`)
      
      if (onSuccess) {
        setTimeout(() => {
          onSuccess(res.data)
        }, 500)
      } else {
        setTimeout(() => {
          navigate(`/${role}/inventory/reservations/${res.data.id}`)
        }, 1200)
      }
    } catch (err) {
      console.error('Error creating reservation:', err)
      const data = err.response?.data
      const msg = data?.detail || data?.project || data?.item || 'Failed to create reservation.'
      setError(Array.isArray(msg) ? msg[0] : msg)
    } finally {
      setSaving(false)
    }
  }

  const styles = (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
      * { box-sizing: border-box; }
      input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
      input, select, textarea { font-family:${FONT} !important; }
      .btn-primary:hover { background:#1a3f5c !important; }
      .btn-outline:hover { background:#f1f5f9 !important; }
      .btn-success:hover { background:#15803d !important; }
    `}</style>
  );

  const formContent = loadingData ? (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, fontFamily: FONT }}>
      <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  ) : (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* ── FORM ── */}
            <div style={card}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={labelBase}>Project *</label>
                  <select
                    value={form.project}
                    onChange={e => setForm({ ...form, project: e.target.value })}
                    style={inputBase}
                  >
                    <option value="">Select Project...</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.project_number} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelBase}>Item *</label>
                  <select
                    value={form.item}
                    onChange={e => setForm({ ...form, item: e.target.value })}
                    style={inputBase}
                  >
                    <option value="">Select Item...</option>
                    {items.map(i => (
                      <option key={i.id} value={i.id}>
                        {i.item_code} - {i.name} ({i.uom})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelBase}>Warehouse *</label>
                  <select
                    value={form.warehouse}
                    onChange={e => setForm({ ...form, warehouse: e.target.value })}
                    style={inputBase}
                  >
                    <option value="">Select Warehouse...</option>
                    {warehouses.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.code} - {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelBase}>Requested Quantity *</label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      type="number"
                      step="0.001"
                      min="0.001"
                      value={form.requested_qty}
                      onChange={e => setForm({ ...form, requested_qty: parseFloat(e.target.value) || 0 })}
                      style={{ ...inputBase, flex: 1 }}
                    />
                    <span style={{ fontSize: 13, color: '#6b7280', minWidth: 40 }}>
                      {selectedItemUom}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <label style={labelBase}>Required By Date</label>
                <input
                  type="date"
                  value={form.required_by_date}
                  onChange={e => setForm({ ...form, required_by_date: e.target.value })}
                  style={inputBase}
                />
              </div>

              <div style={{ marginTop: 14 }}>
                <label style={labelBase}>Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm({ ...form, notes: e.target.value })}
                  placeholder="Reason for reservation, priority, etc."
                  style={{ ...inputBase, height: 70, resize: 'vertical' }}
                />
              </div>

              <div style={{ marginTop: 14, padding: '12px 16px', background: '#f0f7ff', borderRadius: 8, border: `1px solid ${ACCENT}` }}>
                <Icon d={ic.lock} size={14} color={ACCENT} />
                <span style={{ marginLeft: 8, fontSize: 13, color: '#374151' }}>
                  This reservation will be <strong>PENDING</strong> and requires store manager approval.
                </span>
              </div>
            </div>

            {/* ── SUCCESS / ERROR ── */}
            {success && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '12px 16px', background: '#f0fdf4',
                border: '1px solid #bbf7d0', borderRadius: 10,
                color: '#16a34a', fontSize: 13,
              }}>
                <Icon d={ic.save} size={16} color="#16a34a" />
                {success}
              </div>
            )}

            {error && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '12px 16px', background: '#fef2f2',
                border: '1px solid #fecaca', borderRadius: 10,
                color: '#dc2626', fontSize: 13,
              }}>
                <Icon d={ic.alertCircle} size={16} color="#dc2626" />
                {error}
              </div>
            )}

            {/* ── ACTIONS ── */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn-outline" style={btnOutline} onClick={() => (onClose ? onClose() : navigate(`/${role}/inventory/reservations`))}>
                Cancel
              </button>
              <button
                className="btn-success"
                style={btnSuccess}
                disabled={saving}
                onClick={handleSubmit}
              >
                {saving ? 'Creating...' : (
                  <>
                    <Icon d={ic.save} size={14} color="#fff" /> Create Reservation
                  </>
                )}
              </button>
            </div>
          </div>
  );

  if (onClose) {
    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}>
        {styles}
        <div style={{
          background: '#fff',
          borderRadius: 16,
          width: '100%',
          maxWidth: 800,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          fontFamily: FONT,
        }}>
          {/* Header */}
          <div style={{
            padding: '18px 24px',
            borderBottom: `1px solid ${BORDER}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc',
            flexShrink: 0,
          }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>New Stock Reservation</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Soft-lock stock for a project (requires store manager approval)
              </p>
            </div>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#64748b',
                padding: 6,
                display: 'flex',
                borderRadius: 6,
              }}
            >
              <Icon d={ic.x} size={20} />
            </button>
          </div>

          {/* Body */}
          <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
            {formContent}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      {styles}
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '24px 20px 60px' }}>
        {/* HEADER */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <button
            onClick={() => navigate(`/${role}/inventory/reservations`)}
            className="btn-outline"
            style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>New Stock Reservation</h1>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              Soft-lock stock for a project (requires store manager approval)
            </p>
          </div>
        </div>

        {formContent}
      </div>
    </div>
  );
}