// src/pages/shared/qc/InspectionPlanForm.jsx
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'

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
  plus: 'M12 5v14M5 12h14',
  trash: 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
  check: 'M20 6L9 17l-5-5',
}

const PARAM_TYPES = [
  { value: 'VISUAL', label: 'Visual Check' },
  { value: 'DIMENSIONAL', label: 'Dimensional' },
  { value: 'FUNCTIONAL', label: 'Functional Test' },
  { value: 'DOCUMENT', label: 'Document Verification' },
  { value: 'CHEMICAL', label: 'Chemical / Composition' },
]

export default function InspectionPlanForm({ role = 'manager' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [items, setItems] = useState([])

  // Form Fields
  const [scopeType, setScopeType] = useState('item') // 'item' | 'category'
  const [selectedItemId, setSelectedItemId] = useState('')
  const [categoryName, setCategoryName] = useState('')
  const [qcType, setQcType] = useState('INWARD')
  const [samplingType, setSamplingType] = useState('HUNDRED_PCT')
  const [aqlLevel, setAqlLevel] = useState('II')
  const [isActive, setIsActive] = useState(true)

  // Parameters list
  const [parameters, setParameters] = useState([
    {
      sequence: 10,
      parameter_name: 'Visual & Surface Inspection',
      parameter_type: 'VISUAL',
      acceptance_criteria: 'Free from scratches, burrs, dents, or corrosion.',
      measurement_unit: '',
      min_value: '',
      max_value: '',
      is_mandatory: true,
    },
  ])

  // Load items dropdown
  useEffect(() => {
    api
      .get('/inventory/items/?is_active=true')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data.results || []
        setItems(list)
      })
      .catch((err) => console.error('Failed to load item list:', err))
  }, [])

  // If edit, load existing plan
  useEffect(() => {
    if (!id) return
    setLoading(true)
    api
      .get(`/qc/inspection-plans/${id}/`)
      .then((res) => {
        const p = res.data
        if (p.item) {
          setScopeType('item')
          setSelectedItemId(p.item)
        } else {
          setScopeType('category')
          setCategoryName(p.item_category || '')
        }
        setQcType(p.qc_type || 'INWARD')
        setSamplingType(p.sampling_type || 'HUNDRED_PCT')
        setAqlLevel(p.aql_level || '')
        setIsActive(p.is_active ?? true)
        if (Array.isArray(p.parameters) && p.parameters.length > 0) {
          setParameters(
            p.parameters.map((param) => ({
              ...param,
              min_value: param.min_value ?? '',
              max_value: param.max_value ?? '',
            }))
          )
        }
      })
      .catch((err) => {
        console.error('Failed to load plan:', err)
        alert('Failed to load inspection plan.')
      })
      .finally(() => setLoading(false))
  }, [id])

  const handleAddParameter = () => {
    setParameters((prev) => [
      ...prev,
      {
        sequence: (prev.length + 1) * 10,
        parameter_name: '',
        parameter_type: 'DIMENSIONAL',
        acceptance_criteria: '',
        measurement_unit: 'mm',
        min_value: '',
        max_value: '',
        is_mandatory: true,
      },
    ])
  }

  const handleRemoveParameter = (index) => {
    if (parameters.length <= 1) {
      alert('Plan must have at least one inspection parameter.')
      return
    }
    setParameters((prev) => prev.filter((_, i) => i !== index))
  }

  const handleParamChange = (index, field, value) => {
    setParameters((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: value }
      return copy
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (scopeType === 'item' && !selectedItemId) {
      alert('Please select an Item for this item-specific plan.')
      return
    }
    if (scopeType === 'category' && !categoryName.trim()) {
      alert('Please enter an Item Category name.')
      return
    }

    // Validate parameters
    for (let i = 0; i < parameters.length; i++) {
      if (!parameters[i].parameter_name.trim()) {
        alert(`Parameter #${i + 1} must have a name.`)
        return
      }
    }

    try {
      setSaving(true)
      const payload = {
        item: scopeType === 'item' ? selectedItemId : null,
        item_category: scopeType === 'category' ? categoryName.trim() : '',
        qc_type: qcType,
        sampling_type: samplingType,
        aql_level: samplingType === 'AQL' ? aqlLevel : '',
        is_active: isActive,
        parameters: parameters.map((p, idx) => ({
          sequence: p.sequence || (idx + 1) * 10,
          parameter_name: p.parameter_name.trim(),
          parameter_type: p.parameter_type,
          acceptance_criteria: p.acceptance_criteria || '',
          measurement_unit: p.measurement_unit || '',
          min_value: p.min_value !== '' && !isNaN(p.min_value) ? parseFloat(p.min_value) : null,
          max_value: p.max_value !== '' && !isNaN(p.max_value) ? parseFloat(p.max_value) : null,
          is_mandatory: Boolean(p.is_mandatory),
        })),
      }

      if (isEdit) {
        await api.put(`/qc/inspection-plans/${id}/`, payload)
        alert('Inspection plan updated successfully!')
      } else {
        await api.post('/qc/inspection-plans/', payload)
        alert('Inspection plan created successfully!')
      }

      navigate(`/${role}/qc/plans`)
    } catch (err) {
      console.error('Failed to save plan:', err)
      alert(err.response?.data?.detail || JSON.stringify(err.response?.data) || 'Failed to save inspection plan.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: '#64748b', fontFamily: FONT }}>
        Loading inspection plan details...
      </div>
    )
  }

  return (
    <Page>
      {/* ── BREADCRUMB ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <button
          onClick={() => navigate(`/${role}/qc/plans`)}
          style={{
            background: 'none',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: 0,
          }}
        >
          <Icon d={ic.arrowLeft} size={16} /> Back to Inspection Plans
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        {/* ── BASIC CONFIG CARD ── */}
        <div
          style={{
            background: '#fff',
            border: `1px solid ${BORDER}`,
            borderRadius: 12,
            padding: '22px 24px',
            marginBottom: 20,
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700, color: PRIMARY }}>
            {isEdit ? 'Edit Inspection Plan' : 'New Inspection Plan'}
          </h1></div>
          <p style={{ margin: '0 0 18px', fontSize: 13, color: '#64748b' }}>
            Define the inspection scope, sampling rule, and default parameter checklist.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
            {/* Scope Selection */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 8 }}>
                Plan Scope Target *
              </label>
              <div style={{ display: 'flex', gap: 12, marginBottom: 10 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="scopeType"
                    checked={scopeType === 'item'}
                    onChange={() => setScopeType('item')}
                  />
                  Item-Specific
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="scopeType"
                    checked={scopeType === 'category'}
                    onChange={() => setScopeType('category')}
                  />
                  Category-Level (Fallback)
                </label>
              </div>

              {scopeType === 'item' ? (
                <select
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: FONT,
                    background: '#fff',
                    outline: 'none',
                  }}
                >
                  <option value="">-- Choose Item Master --</option>
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.item_code} - {it.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="e.g. FASTENERS, SHEET_METAL, RAW_MATERIAL..."
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: FONT,
                    outline: 'none',
                  }}
                />
              )}
            </div>

            {/* QC Type */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                QC Stage / Type *
              </label>
              <select
                value={qcType}
                onChange={(e) => setQcType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: FONT,
                  background: '#fff',
                  outline: 'none',
                }}
              >
                <option value="INWARD">Inward (GRN Receipt)</option>
                <option value="IN_PROCESS">In-Process (Production)</option>
                <option value="FINAL">Final / Pre-Dispatch</option>
                <option value="RETURN">Customer Return</option>
              </select>
            </div>

            {/* Sampling Type */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                Sampling Strategy *
              </label>
              <select
                value={samplingType}
                onChange={(e) => setSamplingType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: FONT,
                  background: '#fff',
                  outline: 'none',
                }}
              >
                <option value="HUNDRED_PCT">100% Inspection (Inspect all units)</option>
                <option value="AQL">AQL Statistical Sampling (ISO 2859-1)</option>
                <option value="SKIP_LOT">Skip-Lot (Audit 1 piece)</option>
              </select>
            </div>

            {/* AQL Level (if AQL) */}
            {samplingType === 'AQL' && (
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  AQL Level
                </label>
                <input
                  type="text"
                  placeholder="e.g. II, S-1, S-2"
                  value={aqlLevel}
                  onChange={(e) => setAqlLevel(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    border: `1px solid ${BORDER}`,
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: FONT,
                    outline: 'none',
                  }}
                />
              </div>
            )}

            {/* Active Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 22 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Enable this plan (Active for auto-resolution)
              </label>
            </div>
          </div>
        </div>

        {/* ── PARAMETERS CHECKLIST BUILDER ── */}
        <div
          style={{
            background: '#fff',
            border: `1px solid ${BORDER}`,
            borderRadius: 12,
            padding: '22px 24px',
            marginBottom: 24,
            boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: PRIMARY }}>
                Checklist Parameters ({parameters.length})
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Define each checkpoint. Dimensional parameters support numeric min/max limits; visual parameters use acceptance criteria.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddParameter}
              style={{
                background: '#fff',
                border: `1.5px solid ${BORDER}`,
                color: PRIMARY,
                padding: '7px 14px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Icon d={ic.plus} size={15} color={PRIMARY} /> Add Checkpoint
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}` }}>
                  <th style={{ padding: '10px 12px', width: '5%', fontWeight: 600, color: '#475569' }}>Seq</th>
                  <th style={{ padding: '10px 12px', width: '22%', fontWeight: 600, color: '#475569' }}>Parameter Name *</th>
                  <th style={{ padding: '10px 12px', width: '16%', fontWeight: 600, color: '#475569' }}>Type</th>
                  <th style={{ padding: '10px 12px', width: '24%', fontWeight: 600, color: '#475569' }}>Acceptance Criteria</th>
                  <th style={{ padding: '10px 12px', width: '10%', fontWeight: 600, color: '#475569' }}>Min Value</th>
                  <th style={{ padding: '10px 12px', width: '10%', fontWeight: 600, color: '#475569' }}>Max Value</th>
                  <th style={{ padding: '10px 12px', width: '8%', fontWeight: 600, color: '#475569' }}>Unit</th>
                  <th style={{ padding: '10px 8px', width: '5%', textAlign: 'center', fontWeight: 600, color: '#475569' }}>Mandatory</th>
                  <th style={{ padding: '10px 10px', width: '5%', textAlign: 'right' }}></th>
                </tr>
              </thead>
              <tbody>
                {parameters.map((p, idx) => (
                  <tr key={idx} style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <td style={{ padding: '10px 12px' }}>
                      <input
                        type="number"
                        value={p.sequence}
                        onChange={(e) => handleParamChange(idx, 'sequence', parseInt(e.target.value) || 0)}
                        style={{ width: 45, padding: '6px', border: `1px solid ${BORDER}`, borderRadius: 5, fontSize: 12, textAlign: 'center' }}
                      />
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <input
                        type="text"
                        placeholder="e.g. Outer Diameter, Coating Thickness"
                        value={p.parameter_name}
                        required
                        onChange={(e) => handleParamChange(idx, 'parameter_name', e.target.value)}
                        style={{ width: '100%', padding: '6px 8px', border: `1px solid ${BORDER}`, borderRadius: 5, fontSize: 12.5 }}
                      />
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <select
                        value={p.parameter_type}
                        onChange={(e) => handleParamChange(idx, 'parameter_type', e.target.value)}
                        style={{ width: '100%', padding: '6px 8px', border: `1px solid ${BORDER}`, borderRadius: 5, fontSize: 12.5, background: '#fff' }}
                      >
                        {PARAM_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <input
                        type="text"
                        placeholder="Criteria description..."
                        value={p.acceptance_criteria}
                        onChange={(e) => handleParamChange(idx, 'acceptance_criteria', e.target.value)}
                        style={{ width: '100%', padding: '6px 8px', border: `1px solid ${BORDER}`, borderRadius: 5, fontSize: 12.5 }}
                      />
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <input
                        type="number"
                        step="any"
                        placeholder="Min"
                        value={p.min_value}
                        onChange={(e) => handleParamChange(idx, 'min_value', e.target.value)}
                        style={{ width: '100%', padding: '6px 8px', border: `1px solid ${BORDER}`, borderRadius: 5, fontSize: 12.5 }}
                      />
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <input
                        type="number"
                        step="any"
                        placeholder="Max"
                        value={p.max_value}
                        onChange={(e) => handleParamChange(idx, 'max_value', e.target.value)}
                        style={{ width: '100%', padding: '6px 8px', border: `1px solid ${BORDER}`, borderRadius: 5, fontSize: 12.5 }}
                      />
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <input
                        type="text"
                        placeholder="mm"
                        value={p.measurement_unit}
                        onChange={(e) => handleParamChange(idx, 'measurement_unit', e.target.value)}
                        style={{ width: '100%', padding: '6px 6px', border: `1px solid ${BORDER}`, borderRadius: 5, fontSize: 12.5 }}
                      />
                    </td>
                    <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={p.is_mandatory}
                        onChange={(e) => handleParamChange(idx, 'is_mandatory', e.target.checked)}
                      />
                    </td>
                    <td style={{ padding: '10px 10px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => handleRemoveParameter(idx)}
                        style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: 4 }}
                      >
                        <Icon d={ic.trash} size={15} color="#dc2626" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── ACTION FOOTER ── */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button
            type="button"
            onClick={() => navigate(`/${role}/qc/plans`)}
            style={{
              padding: '10px 20px',
              background: '#f1f5f9',
              color: '#475569',
              border: 'none',
              borderRadius: 8,
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{
              padding: '10px 24px',
              background: PRIMARY,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              fontSize: 13.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Icon d={ic.check} size={15} color="#fff" /> {saving ? 'Saving...' : isEdit ? 'Update Plan' : 'Create Plan'}
          </button>
        </div>
      </form>
    </Page>
  )
}
