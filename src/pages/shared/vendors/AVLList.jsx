// pages/shared/vendors/AVLList.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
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
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  filter: 'M22 3H2l8 9.46V19l4 2v-8.54z',
  chevR: 'M9 18l6-6-6-6',
  chevL: 'M15 18l-6-6 6-6',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  plus: 'M12 5v14M5 12h14',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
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

const btnDanger = {
  background: '#dc2626', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

function FloatInput({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div style={{ position: 'relative', flex: '1 1 180px', minWidth: 150 }}>
      <span style={{
        position: 'absolute', top: -9, left: 10, background: '#fff',
        padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af',
        fontFamily: FONT, zIndex: 1, letterSpacing: '.04em', textTransform: 'uppercase',
      }}>
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%', padding: '10px 14px',
          border: `1.5px solid ${BORDER}`, borderRadius: 8,
          fontSize: 13.5, fontFamily: FONT, color: '#111827',
          background: '#fff', boxSizing: 'border-box',
        }}
      />
    </div>
  )
}

export default function AVLList({ role = 'employee' }) {
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [avlEntries, setAvlEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  // Filters
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [vendorFilter, setVendorFilter] = useState('')
  const [vendors, setVendors] = useState([])

  // Pagination
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const PAGE_SIZE = 20

  // Modal state
  const [showAddModal, setShowAddModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newEntry, setNewEntry] = useState({
    vendor: '',
    item_category: 'OTHER',
    item_code: '',
    valid_until: '',
    remarks: '',
  })

  // Fetch vendors for dropdown
  useEffect(() => {
    api.get('/vendors/?is_approved=true&status=ACTIVE')
      .then(r => {
        const data = r.data?.results || r.data || []
        setVendors(data)
      })
      .catch(e => console.error('Error loading vendors:', e))
  }, [])

  const fetchAVL = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (search) params.search = search
      if (categoryFilter) params.category = categoryFilter
      if (vendorFilter) params.vendor = vendorFilter
      params.page = page
      params.page_size = PAGE_SIZE

      const res = await api.get('/vendors/avl/', { params })
      const data = res.data?.results || res.data || []
      setAvlEntries(data)
      setTotalPages(res.data?.total_pages || Math.ceil(data.length / PAGE_SIZE) || 1)
    } catch (err) {
      console.error('Error fetching AVL:', err)
      setError('Could not load Approved Vendor List.')
    } finally {
      setLoading(false)
    }
  }, [search, categoryFilter, vendorFilter, page])

  useEffect(() => {
    fetchAVL()
  }, [fetchAVL])

  const clearFilters = () => {
    setSearch('')
    setCategoryFilter('')
    setVendorFilter('')
    setPage(1)
  }

  const hasFilters = search || categoryFilter || vendorFilter

  const handleDelete = async (id, vendorName) => {
    if (!window.confirm(`Remove ${vendorName} from Approved Vendor List?`)) return
    try {
      await api.delete(`/vendors/avl/${id}/`)
      setToast(`${vendorName} removed from AVL.`)
      fetchAVL()
    } catch (err) {
      console.error('Error deleting AVL entry:', err)
      alert('Failed to remove entry.')
    }
  }

  const handleAddEntry = async () => {
    if (!newEntry.vendor) {
      alert('Please select a vendor.')
      return
    }
    if (!newEntry.item_category) {
      alert('Please select a category.')
      return
    }

    setSaving(true)
    try {
      await api.post('/vendors/avl/', newEntry)
      setToast('Vendor added to Approved Vendor List.')
      setShowAddModal(false)
      setNewEntry({ vendor: '', item_category: 'OTHER', item_code: '', valid_until: '', remarks: '' })
      fetchAVL()
    } catch (err) {
      console.error('Error adding AVL entry:', err)
      alert(err.response?.data?.detail || 'Failed to add entry.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        input, select { font-family:${FONT} !important; }

        .filter-input {
          border: 1.5px solid ${BORDER}; border-radius: 8px; padding: 10px 14px;
          font-size: 13px; font-family: ${FONT}; width: 100%; background: #fff;
          color: #1e293b; outline: none; transition: border-color 0.15s, box-shadow 0.15s;
          box-sizing: border-box;
        }
        .filter-input:focus { border-color: ${PRIMARY}; box-shadow: 0 0 0 3px rgba(18,44,65,0.08); }
        .filter-input::placeholder { color: #94a3b8; }

        .filter-label {
          position: absolute; top: -9px; left: 12px; background: #fff; padding: 0 4px;
          font-size: 11px; color: #64748b; font-weight: 500; pointer-events: none;
        }

        .btn-outline {
          border: 1.5px solid ${BORDER}; background: #fff; color: #374151; padding: 9px 18px;
          border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 7px; transition: all 0.15s; white-space: nowrap;
        }
        .btn-outline:hover { background: #f1f5f9; border-color: #cbd5e1; }

        .btn-primary {
          background: ${PRIMARY}; color: #fff; border: none; padding: 10px 20px; border-radius: 8px;
          font-size: 13px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 7px; transition: background 0.15s;
        }
        .btn-primary:hover { background: #1a3f5c; }

        .btn-secondary {
          background: #e2e8f0; color: #334155; border: none; padding: 10px 20px; border-radius: 8px;
          font-size: 13px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 7px; transition: background 0.15s;
        }
        .btn-secondary:hover { background: #cbd5e1; }

        .btn-danger {
          background: #dc2626; color: #fff; border: none; padding: 6px 12px; border-radius: 6px;
          font-size: 12px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 5px; transition: background 0.15s;
        }
        .btn-danger:hover { background: #b91c1c; }

        .tag-chip {
          display: inline-flex; align-items: center; gap: 6px; background: #eff6ff; color: #2563eb;
          border: 1px solid #bfdbfe; border-radius: 20px; padding: 4px 12px; font-size: 12px; font-weight: 500;
        }
        .tag-chip button { background: none; border: none; cursor: pointer; color: #93c5fd; font-size: 14px; padding: 0; display: flex; align-items: center; }
        .tag-chip button:hover { color: #2563eb; }

        thead th {
          background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.04em; padding: 12px 16px;
          text-align: left; white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }

        tbody td { padding: 12px 16px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom: none; }
        .row-hover { transition: background 0.15s; }
        .row-hover:hover { background: #f8fafc; }
      `}</style>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── HEADER ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: PRIMARY }}>Approved Vendor List (AVL)</h1>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: '#6b7280' }}>
              Manage which vendors are approved to supply items
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-outline" style={btnOutline} onClick={fetchAVL}>
              <Icon d={ic.refresh} size={14} color="#374151" /> Refresh
            </button>
            {isManager && (
              <button className="btn-primary" style={btnPrimary} onClick={() => setShowAddModal(true)}>
                <Icon d={ic.plus} size={14} color="#fff" /> Add Vendor
              </button>
            )}
          </div>
        </div>

        {/* ── TABLE CARD ── */}
        <div style={card}>
          {/* ── FILTERS ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto auto', gap: 12, marginBottom: 16, alignItems: 'end' }}>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Search</span>
              <input
                className="filter-input"
                placeholder="Vendor name, item code..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Category</span>
              <select
                className="filter-input"
                value={categoryFilter}
                onChange={e => { setCategoryFilter(e.target.value); setPage(1) }}
              >
                <option value="">All Categories</option>
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Vendor</span>
              <select
                className="filter-input"
                value={vendorFilter}
                onChange={e => { setVendorFilter(e.target.value); setPage(1) }}
              >
                <option value="">All Vendors</option>
                {vendors.map(v => (
                  <option key={v.id} value={v.id}>{v.vendor_code} - {v.name}</option>
                ))}
              </select>
            </div>
            <button className="btn-primary" onClick={fetchAVL}>
              <Icon d={ic.search} size={14} color="#fff" /> Search
            </button>
            <button className="btn-secondary" onClick={clearFilters}>
              Clear
            </button>
          </div>

          {hasFilters && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              {search && <span className="tag-chip">Search: {search}<button onClick={() => setSearch('')}>×</button></span>}
              {categoryFilter && <span className="tag-chip">Category: {CATEGORY_LABELS[categoryFilter]}<button onClick={() => setCategoryFilter('')}>×</button></span>}
              {vendorFilter && <span className="tag-chip">Vendor: {vendors.find(v => v.id === vendorFilter)?.name || 'Selected'}<button onClick={() => setVendorFilter('')}>×</button></span>}
            </div>
          )}

          <div style={{ marginBottom: 12, fontSize: 13, color: '#64748b' }}>
            Showing {avlEntries.length} AVL entr{avlEntries.length !== 1 ? 'ies' : 'y'}
          </div>

          {error && (
            <div style={{
              padding: '12px 16px', background: '#fef2f2',
              border: '1px solid #fecaca', borderRadius: 10,
              color: '#dc2626', fontSize: 13, marginBottom: 16,
            }}>
              {error}
            </div>
          )}

          {/* ── TABLE ── */}
          <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Vendor', 'Vendor Code', 'Category', 'Item Code', 'Approved By', 'Valid Until', 'Remarks', 'Actions'].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                        <div style={{
                          width: 18, height: 18,
                          border: `2px solid ${BORDER}`,
                          borderTopColor: PRIMARY,
                          borderRadius: '50%',
                          animation: 'spin .8s linear infinite',
                        }} />
                        Loading AVL entries...
                      </div>
                    </td>
                  </tr>
                ) : avlEntries.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 56, textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, color: '#94a3b8' }}>
                        <Icon d={ic.check} size={36} color="#cbd5e1" />
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#64748b' }}>No AVL entries found</div>
                        <div style={{ fontSize: 13 }}>Add vendors to the Approved Vendor List.</div>
                      </div>
                    </td>
                  </tr>
                ) : avlEntries.map((entry) => (
                  <tr key={entry.id} className="row-hover">
                    <td style={{ fontWeight: 600 }}>
                      <span
                        onClick={() => navigate(`/${role}/vendors/${entry.vendor}`)}
                        style={{ color: PRIMARY, cursor: 'pointer', textDecoration: 'underline' }}
                        title="View Vendor Profile"
                      >
                        {entry.vendor_name}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                      <span
                        onClick={() => navigate(`/${role}/vendors/${entry.vendor}`)}
                        style={{ cursor: 'pointer', background: '#eff6ff', padding: '2px 6px', borderRadius: 4 }}
                      >
                        {entry.vendor_code}
                      </span>
                    </td>
                    <td>
                      <span style={{
                        padding: '2px 10px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                        background: '#f1f5f9', color: '#475569',
                      }}>
                        {CATEGORY_LABELS[entry.item_category] || entry.item_category}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12.5 }}>
                      {entry.item_code || <span style={{ color: '#059669', fontWeight: 600 }}>All items</span>}
                    </td>
                    <td style={{ fontSize: 12.5 }}>
                      {entry.approved_by_name || '—'}
                    </td>
                    <td style={{ fontSize: 12.5, color: '#6b7280' }}>
                      {entry.valid_until ? fmtDate(entry.valid_until) : '—'}
                    </td>
                    <td style={{ fontSize: 12.5, color: '#6b7280', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {entry.remarks || '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn-outline"
                          style={{ ...btnOutline, padding: '4px 10px', fontSize: 12 }}
                          onClick={() => navigate(`/${role}/vendors/avl/${entry.id}`)}
                          title="View AVL Entry Details"
                        >
                          <Icon d={ic.eye} size={12} color="#374151" /> View
                        </button>
                        {isManager && (
                          <button
                            className="btn-danger"
                            onClick={() => handleDelete(entry.id, entry.vendor_name)}
                            title="Remove from AVL"
                          >
                            <Icon d={ic.x} size={12} color="#fff" /> Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── PAGINATION ── */}
          {totalPages > 1 && (
            <div style={{
              display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', padding: '13px 0 0',
              borderTop: `1px solid ${BORDER}`, marginTop: 16,
            }}>
              <span style={{ fontSize: 13, color: '#6b7280' }}>
                Page {page} of {totalPages}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{
                    minWidth: 34, height: 34, borderRadius: 7,
                    border: `1.5px solid ${BORDER}`,
                    background: '#fff', color: page === 1 ? '#d1d5db' : '#4b5563',
                    fontSize: 13, fontWeight: 600, cursor: page === 1 ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: FONT, opacity: page === 1 ? 0.5 : 1,
                  }}
                >
                  <Icon d={ic.chevL} size={14} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pg = page
                  if (page <= 3) pg = i + 1
                  else if (page >= totalPages - 2) pg = totalPages - 4 + i
                  else pg = page - 2 + i
                  if (pg < 1 || pg > totalPages) return null
                  return (
                    <button
                      key={pg}
                      onClick={() => setPage(pg)}
                      style={{
                        minWidth: 34, height: 34, borderRadius: 7,
                        border: `1.5px solid ${page === pg ? PRIMARY : BORDER}`,
                        background: page === pg ? PRIMARY : '#fff',
                        color: page === pg ? '#fff' : '#4b5563',
                        fontSize: 13, fontWeight: 600, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontFamily: FONT,
                      }}
                    >
                      {pg}
                    </button>
                  )
                })}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  style={{
                    minWidth: 34, height: 34, borderRadius: 7,
                    border: `1.5px solid ${BORDER}`,
                    background: '#fff', color: page === totalPages ? '#d1d5db' : '#4b5563',
                    fontSize: 13, fontWeight: 600, cursor: page === totalPages ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: FONT, opacity: page === totalPages ? 0.5 : 1,
                  }}
                >
                  <Icon d={ic.chevR} size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── ADD AVL MODAL ── */}
      {showAddModal && (
        <ModalShell title="Add Vendor to AVL" onClose={() => setShowAddModal(false)}>
          <div style={{ marginBottom: 14 }}>
            <label style={labelBase}>Vendor *</label>
            <select
              value={newEntry.vendor}
              onChange={e => setNewEntry({ ...newEntry, vendor: e.target.value })}
              style={inputBase}
            >
              <option value="">Select Vendor...</option>
              {vendors.map(v => (
                <option key={v.id} value={v.id}>{v.vendor_code} - {v.name}</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={labelBase}>Category *</label>
            <select
              value={newEntry.item_category}
              onChange={e => setNewEntry({ ...newEntry, item_category: e.target.value })}
              style={inputBase}
            >
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={labelBase}>Item Code (Optional)</label>
            <input
              value={newEntry.item_code}
              onChange={e => setNewEntry({ ...newEntry, item_code: e.target.value })}
              placeholder="Leave blank for category-level approval"
              style={inputBase}
            />
            <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
              If left blank, vendor is approved for ALL items in this category.
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={labelBase}>Valid Until (Optional)</label>
            <input
              type="date"
              value={newEntry.valid_until}
              onChange={e => setNewEntry({ ...newEntry, valid_until: e.target.value })}
              style={inputBase}
            />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={labelBase}>Remarks</label>
            <textarea
              value={newEntry.remarks}
              onChange={e => setNewEntry({ ...newEntry, remarks: e.target.value })}
              style={{ ...inputBase, height: 60, resize: 'vertical' }}
              placeholder="Any notes about this approval"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button className="btn-outline" style={btnOutline} onClick={() => setShowAddModal(false)}>
              Cancel
            </button>
            <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleAddEntry}>
              {saving ? 'Adding...' : 'Add to AVL'}
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  )
}

const labelBase = {
  fontSize: 11, fontWeight: 600, color: '#9ca3af',
  letterSpacing: '.05em', textTransform: 'uppercase',
  display: 'block', marginBottom: 6,
}

const inputBase = {
  width: '100%', padding: '10px 13px',
  border: `1.5px solid ${BORDER}`, borderRadius: 8,
  fontSize: 13.5, fontFamily: FONT, color: '#111827',
  background: '#fff', boxSizing: 'border-box',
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