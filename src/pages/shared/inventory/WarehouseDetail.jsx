// pages/shared/inventory/WarehouseDetail.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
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
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  save: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  warehouse: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
  location: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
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

function StatusBadge({ active }) {
  return (
    <span style={{
      padding: '4px 12px', borderRadius: 20,
      fontSize: 12, fontWeight: 600,
      background: active ? '#e6fff5' : '#f1f5f9',
      color: active ? '#0a9e6e' : '#475569',
      display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{
        width: 7, height: 7, borderRadius: '50%',
        background: active ? '#0fc878' : '#94a3b8',
        flexShrink: 0,
      }} />
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

function LocationRow({ location, onEdit, onDelete, isEditing }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '8px 12px', background: '#f9fafb', borderRadius: 8,
      border: `1px solid ${BORDER}`,
    }}>
      <Icon d={ic.location} size={14} color="#6b7280" />
      <span style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 13 }}>
        {location.bin_code}
      </span>
      <span style={{ fontSize: 13, color: '#374151' }}>
        {[location.zone, location.rack, location.shelf].filter(Boolean).join(' / ') || '—'}
      </span>
      {location.capacity && (
        <span style={{ fontSize: 12, color: '#6b7280' }}>
          Cap: {location.capacity}
        </span>
      )}
      <span style={{
        fontSize: 11, padding: '2px 10px', borderRadius: 12,
        background: location.is_active ? '#e6fff5' : '#f1f5f9',
        color: location.is_active ? '#0a9e6e' : '#475569',
      }}>
        {location.is_active ? 'Active' : 'Inactive'}
      </span>
      <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
        {onEdit && (
          <button
            onClick={() => onEdit(location)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}
          >
            <Icon d={ic.edit} size={14} />
          </button>
        )}
        {onDelete && (
          <button
            onClick={() => onDelete(location.id)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626' }}
          >
            <Icon d={ic.x} size={14} />
          </button>
        )}
      </div>
    </div>
  )
}

export default function WarehouseDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [warehouse, setWarehouse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ code: '', name: '', address: '', is_active: true })
  const [locations, setLocations] = useState([])

  // Location modal
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [editingLocation, setEditingLocation] = useState(null)
  const [locationForm, setLocationForm] = useState({
    zone: '', rack: '', shelf: '', capacity: '', is_active: true,
  })

  const fetchWarehouse = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`/inventory/warehouses/${id}/`)
      setWarehouse(res.data)
      setForm({
        code: res.data.code || '',
        name: res.data.name || '',
        address: res.data.address || '',
        is_active: res.data.is_active ?? true,
      })
      setLocations(res.data.locations || [])
    } catch (err) {
      console.error('Error fetching warehouse:', err)
      setError('Could not load warehouse.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchWarehouse()
  }, [fetchWarehouse])

  const handleSave = async () => {
    if (!form.code.trim()) { alert('Code is required.'); return }
    if (!form.name.trim()) { alert('Name is required.'); return }

    setSaving(true)
    try {
      await api.patch(`/inventory/warehouses/${id}/`, form)
      await fetchWarehouse()
      setIsEditing(false)
    } catch (err) {
      console.error('Error saving warehouse:', err)
      alert(err.response?.data?.detail || 'Failed to save.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async () => {
    setSaving(true)
    try {
      await api.patch(`/inventory/warehouses/${id}/`, { is_active: !form.is_active })
      await fetchWarehouse()
    } catch (err) {
      console.error('Error toggling status:', err)
      alert('Failed to update status.')
    } finally {
      setSaving(false)
    }
  }

  const handleAddLocation = async () => {
    if (!locationForm.zone && !locationForm.rack && !locationForm.shelf) {
      alert('At least one of Zone, Rack, or Shelf is required.')
      return
    }

    setSaving(true)
    try {
      const payload = { ...locationForm, warehouse: id }
      const res = await api.post('/inventory/storage-locations/', payload)
      setLocations([...locations, res.data])
      setShowLocationModal(false)
      setLocationForm({ zone: '', rack: '', shelf: '', capacity: '', is_active: true })
    } catch (err) {
      console.error('Error adding location:', err)
      alert(err.response?.data?.detail || 'Failed to add location.')
    } finally {
      setSaving(false)
    }
  }

  const handleEditLocation = (location) => {
    setEditingLocation(location)
    setLocationForm({
      zone: location.zone || '',
      rack: location.rack || '',
      shelf: location.shelf || '',
      capacity: location.capacity || '',
      is_active: location.is_active ?? true,
    })
    setShowLocationModal(true)
  }

  const handleUpdateLocation = async () => {
    if (!locationForm.zone && !locationForm.rack && !locationForm.shelf) {
      alert('At least one of Zone, Rack, or Shelf is required.')
      return
    }

    setSaving(true)
    try {
      await api.patch(`/inventory/storage-locations/${editingLocation.id}/`, locationForm)
      await fetchWarehouse()
      setShowLocationModal(false)
      setEditingLocation(null)
      setLocationForm({ zone: '', rack: '', shelf: '', capacity: '', is_active: true })
    } catch (err) {
      console.error('Error updating location:', err)
      alert(err.response?.data?.detail || 'Failed to update location.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteLocation = async (locationId) => {
    if (!window.confirm('Delete this storage location?')) return
    setSaving(true)
    try {
      await api.delete(`/inventory/storage-locations/${locationId}/`)
      setLocations(locations.filter(l => l.id !== locationId))
    } catch (err) {
      console.error('Error deleting location:', err)
      alert('Failed to delete location.')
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

  if (error || !warehouse) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af', fontFamily: FONT }}>
        {error || 'Warehouse not found.'}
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
      `}</style>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── HEADER ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => navigate(`/${role}/inventory/warehouses`)}
              className="btn-outline"
              style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
            >
              <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>
                  {warehouse.code}
                </h1>
                <StatusBadge active={warehouse.is_active} />
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
                {warehouse.name}
                {warehouse.address && <> · {warehouse.address}</>}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {isManager && (
              <>
                <button className="btn-outline" style={btnOutline} onClick={handleToggleActive} disabled={saving}>
                  {warehouse.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <button className="btn-primary" style={btnPrimary} onClick={() => setIsEditing(true)}>
                  <Icon d={ic.edit} size={14} color="#fff" /> Edit
                </button>
              </>
            )}
          </div>
        </div>

        {/* ── DETAILS ── */}
        <div style={card}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>
            Warehouse Details
          </h3>

          {isEditing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label style={labelBase}>Code *</label>
                  <input
                    value={form.code}
                    onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    style={inputBase}
                    placeholder="e.g. WH-001"
                  />
                </div>
                <div>
                  <label style={labelBase}>Name *</label>
                  <input
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    style={inputBase}
                    placeholder="e.g. Main Warehouse"
                  />
                </div>
              </div>

              <div>
                <label style={labelBase}>Address</label>
                <textarea
                  value={form.address}
                  onChange={e => setForm({ ...form, address: e.target.value })}
                  style={{ ...inputBase, height: 70, resize: 'vertical' }}
                  placeholder="Full address"
                />
              </div>

              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <span style={{ fontSize: 13.5, color: '#374151', fontWeight: 500 }}>Active</span>
                </label>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                <button className="btn-success" style={btnSuccess} disabled={saving} onClick={handleSave}>
                  <Icon d={ic.save} size={14} color="#fff" /> Save Changes
                </button>
                <button className="btn-outline" style={btnOutline} onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <p style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', margin: 0 }}>Code</p>
                <p style={{ fontSize: 14, fontWeight: 600, color: PRIMARY, margin: '4px 0 8px' }}>{warehouse.code}</p>
              </div>
              <div>
                <p style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', margin: 0 }}>Name</p>
                <p style={{ fontSize: 14, fontWeight: 600, color: '#111827', margin: '4px 0 8px' }}>{warehouse.name}</p>
              </div>
              <div style={{ gridColumn: '1/-1' }}>
                <p style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', margin: 0 }}>Address</p>
                <p style={{ fontSize: 14, color: '#374151', margin: '4px 0 8px' }}>{warehouse.address || '—'}</p>
              </div>
              <div>
                <p style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', margin: 0 }}>Status</p>
                <p style={{ margin: '4px 0 8px' }}><StatusBadge active={warehouse.is_active} /></p>
              </div>
              <div>
                <p style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', margin: 0 }}>Storage Locations</p>
                <p style={{ fontSize: 14, fontWeight: 600, color: PRIMARY, margin: '4px 0 8px' }}>{locations.length}</p>
              </div>
            </div>
          )}
        </div>

        {/* ── STORAGE LOCATIONS ── */}
        <div style={{ ...card, marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>
              Storage Locations ({locations.length})
            </h3>
            {isManager && (
              <button className="btn-primary" style={{ ...btnPrimary, padding: '7px 16px', fontSize: 13 }} onClick={() => { setEditingLocation(null); setLocationForm({ zone: '', rack: '', shelf: '', capacity: '', is_active: true }); setShowLocationModal(true) }}>
                <Icon d={ic.plus} size={14} color="#fff" /> Add Location
              </button>
            )}
          </div>

          {locations.length === 0 ? (
            <div style={{ padding: 30, textAlign: 'center', color: '#9ca3af' }}>
              No storage locations defined.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {locations.map(loc => (
                <LocationRow
                  key={loc.id}
                  location={loc}
                  onEdit={isManager ? handleEditLocation : null}
                  onDelete={isManager ? handleDeleteLocation : null}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── LOCATION MODAL ── */}
      {showLocationModal && (
        <ModalShell
          title={editingLocation ? 'Edit Storage Location' : 'Add Storage Location'}
          onClose={() => { setShowLocationModal(false); setEditingLocation(null); setLocationForm({ zone: '', rack: '', shelf: '', capacity: '', is_active: true }) }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <label style={labelBase}>Zone</label>
              <input
                value={locationForm.zone}
                onChange={e => setLocationForm({ ...locationForm, zone: e.target.value.toUpperCase() })}
                placeholder="e.g. A"
                style={inputBase}
              />
            </div>
            <div>
              <label style={labelBase}>Rack</label>
              <input
                value={locationForm.rack}
                onChange={e => setLocationForm({ ...locationForm, rack: e.target.value })}
                placeholder="e.g. 01"
                style={inputBase}
              />
            </div>
            <div>
              <label style={labelBase}>Shelf</label>
              <input
                value={locationForm.shelf}
                onChange={e => setLocationForm({ ...locationForm, shelf: e.target.value })}
                placeholder="e.g. 03"
                style={inputBase}
              />
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={labelBase}>Capacity</label>
            <input
              type="number"
              value={locationForm.capacity}
              onChange={e => setLocationForm({ ...locationForm, capacity: e.target.value })}
              placeholder="Max capacity"
              style={inputBase}
            />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={locationForm.is_active}
                onChange={e => setLocationForm({ ...locationForm, is_active: e.target.checked })}
              />
              <span style={{ fontSize: 13.5, color: '#374151', fontWeight: 500 }}>Active</span>
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button className="btn-outline" style={btnOutline} onClick={() => { setShowLocationModal(false); setEditingLocation(null) }}>
              Cancel
            </button>
            <button
              className="btn-primary"
              style={btnPrimary}
              disabled={saving}
              onClick={editingLocation ? handleUpdateLocation : handleAddLocation}
            >
              {saving ? 'Saving...' : (editingLocation ? 'Update' : 'Add')}
            </button>
          </div>
        </ModalShell>
      )}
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
        boxShadow: '0 20px 56px rgba(0,0,0,.18)',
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