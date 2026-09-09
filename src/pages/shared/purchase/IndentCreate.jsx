// pages/shared/purchase/IndentCreate.jsx
import { useEffect, useState, useCallback } from 'react'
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
  plus: 'M12 5v14M5 12h14',
  trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6h12z',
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

const INDENT_TYPE_OPTIONS = [
  { value: 'PRODUCTION', label: 'Production' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'GENERAL', label: 'General' },
  { value: 'PROJECT', label: 'Project' },
]

let rowSeq = 0
const emptyRow = () => ({
  _key: ++rowSeq,
  item: '',
  required_qty: '',
  uom: '',
  specifications: '',
})

export default function IndentCreate({ role = 'employee', onClose = null, onSuccess = null }) {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    indent_type: 'PRODUCTION',
    project: '',
    department: '',
    required_by_date: '',
    remarks: '',
  })

  const [rows, setRows] = useState([emptyRow()])
  const [inventoryItems, setInventoryItems] = useState([])
  const [projects, setProjects] = useState([])
  const [loadingRefs, setLoadingRefs] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoadingRefs(true)
    Promise.all([
      api.get('/inventory/items/dropdown/').catch(() => ({ data: [] })),
      api.get('/projects/').catch(() => ({ data: [] })),
    ])
      .then(([itemsRes, projectsRes]) => {
        setInventoryItems(itemsRes.data?.results || itemsRes.data || [])
        setProjects(projectsRes.data?.results || projectsRes.data || [])
      })
      .finally(() => setLoadingRefs(false))
  }, [])

  const updateForm = (patch) => setForm(f => ({ ...f, ...patch }))

  const updateRow = (key, patch) => {
    setRows(rs => rs.map(r => (r._key === key ? { ...r, ...patch } : r)))
  }

  const handleItemSelect = (key, itemId) => {
    const selected = inventoryItems.find(i => String(i.id) === String(itemId))
    updateRow(key, {
      item: itemId,
      uom: selected?.uom || '',
    })
  }

  const addRow = () => setRows(rs => [...rs, emptyRow()])
  const removeRow = (key) => setRows(rs => rs.length > 1 ? rs.filter(r => r._key !== key) : rs)

  const handleSubmit = async () => {
    const validRows = rows.filter(r => r.item && Number(r.required_qty) > 0)

    if (validRows.length === 0) {
      setError('Add at least one item with a quantity greater than 0.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const payload = {
        indent_type: form.indent_type,
        project: form.project || null,
        department: form.department || '',
        required_by_date: form.required_by_date || null,
        remarks: form.remarks || '',
        items: validRows.map(r => ({
          item: r.item,
          required_qty: Number(r.required_qty),
          uom: r.uom,
          specifications: r.specifications || '',
        })),
      }
      const res = await api.post('/purchase/indents/', payload)
      if (onSuccess) {
        onSuccess(res.data)
      } else if (onClose) {
        onClose()
      } else {
        navigate(`/${role}/purchase/indents/${res.data.id}`)
      }
    } catch (e) {
      console.error(e)
      const data = e.response?.data
      const msg = data?.detail || data?.items || data?.project || data?.indent_type || 'Something went wrong.'
      setError(Array.isArray(msg) ? msg[0] : (typeof msg === 'object' ? JSON.stringify(msg) : msg))
    } finally {
      setSaving(false)
    }
  }


  const formContent = (
    <div style={onClose ? { background: '#fff' } : card}>


          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 16 }}>
            <div>
              <label style={labelBase}>Indent Type *</label>
              <select
                value={form.indent_type}
                onChange={e => updateForm({ indent_type: e.target.value })}
                style={inputBase}
              >
                {INDENT_TYPE_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelBase}>Project</label>
              <select
                value={form.project}
                onChange={e => updateForm({ project: e.target.value })}
                style={inputBase}
                disabled={loadingRefs}
              >
                <option value="">{loadingRefs ? 'Loading...' : 'No project (general)'}</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.project_number} — {p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelBase}>Department</label>
              <input
                value={form.department}
                onChange={e => updateForm({ department: e.target.value })}
                placeholder="e.g. Production, QA"
                style={inputBase}
              />
            </div>

            <div>
              <label style={labelBase}>Required By</label>
              <input
                type="date"
                value={form.required_by_date}
                onChange={e => updateForm({ required_by_date: e.target.value })}
                style={inputBase}
              />
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <label style={labelBase}>Remarks</label>
            <textarea
              value={form.remarks}
              onChange={e => updateForm({ remarks: e.target.value })}
              placeholder="Any additional notes for this indent"
              style={{ ...inputBase, height: 70, resize: 'vertical' }}
            />
          </div>

          {/* ITEMS */}
          <div style={{ marginTop: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: PRIMARY }}>Items</h3>
              <button className="btn-outline" style={btnOutline} onClick={addRow} type="button">
                <Icon d={ic.plus} size={14} color="#374151" /> Add Item
              </button>
            </div>

            <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ width: '32%' }}>Item</th>
                    <th style={{ width: '14%' }}>Required Qty</th>
                    <th style={{ width: '10%' }}>UOM</th>
                    <th>Specifications</th>
                    <th style={{ width: 50 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(row => (
                    <tr key={row._key}>
                      <td>
                        <select
                          value={row.item}
                          onChange={e => handleItemSelect(row._key, e.target.value)}
                          style={inputBase}
                          disabled={loadingRefs}
                        >
                          <option value="">{loadingRefs ? 'Loading...' : 'Select item...'}</option>
                          {inventoryItems.map(item => (
                            <option key={item.id} value={item.id}>
                              {item.item_code} — {item.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={row.required_qty}
                          onChange={e => updateRow(row._key, { required_qty: e.target.value })}
                          placeholder="0"
                          style={inputBase}
                        />
                      </td>
                      <td>
                        <input
                          value={row.uom}
                          onChange={e => updateRow(row._key, { uom: e.target.value })}
                          placeholder="—"
                          style={inputBase}
                        />
                      </td>
                      <td>
                        <input
                          value={row.specifications}
                          onChange={e => updateRow(row._key, { specifications: e.target.value })}
                          placeholder="Optional notes for this line"
                          style={inputBase}
                        />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="btn-icon"
                          onClick={() => removeRow(row._key)}
                          style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            color: '#9ca3af', padding: 6, borderRadius: 6,
                            display: 'inline-flex',
                          }}
                        >
                          <Icon d={ic.trash} size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
            <button
              type="button"
              className="btn-outline"
              style={btnOutline}
              onClick={() => (onClose ? onClose() : navigate(`/${role}/purchase/indents`))}
            >
              Cancel
            </button>
            <button className="btn-primary" style={btnPrimary} disabled={saving} onClick={handleSubmit}>
              {saving ? 'Creating...' : (
                <>
                  <Icon d={ic.save} size={14} color="#fff" /> Create Indent
                </>
              )}
            </button>
          </div>
        </div>
  )

  const styles = (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
      * { box-sizing: border-box; }
      input:focus, select:focus, textarea:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
      input, select, textarea { font-family:${FONT} !important; }
      .btn-primary:hover { background:#1a3f5c !important; }
      .btn-outline:hover { background:#f1f5f9 !important; }
      .btn-icon:hover { background:#fef2f2 !important; color:#dc2626 !important; }

      thead th {
        background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600;
        text-transform: uppercase; letter-spacing: 0.04em; padding: 10px 14px;
        text-align: left; white-space: nowrap;
      }
      thead th:first-child { border-radius: 8px 0 0 0; }
      thead th:last-child { border-radius: 0 8px 0 0; }
      tbody td { padding: 8px 10px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
      tbody tr:last-child td { border-bottom: none; }
    `}</style>
  )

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
          maxWidth: 960,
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
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>New Purchase Indent</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Raise a material requirement for procurement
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
    )
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      {styles}
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '24px 20px 60px' }}>
        {/* HEADER */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <button
            onClick={() => navigate(`/${role}/purchase/indents`)}
            className="btn-outline"
            style={{ ...btnOutline, width: 34, height: 34, padding: 0, justifyContent: 'center' }}
          >
            <Icon d={ic.arrowLeft} size={16} color="#6b7280" />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: PRIMARY }}>New Purchase Indent</h1>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              Raise a material requirement for procurement
            </p>
          </div>
        </div>

        {formContent}
      </div>
    </div>
  )
}