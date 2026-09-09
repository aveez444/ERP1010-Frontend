// src/pages/shared/qc/InspectionPlanList.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'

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
  plus: 'M12 5v14M5 12h14',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  trash: 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  layers: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  checkCircle: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3',
}

const QC_TYPE_LABELS = {
  INWARD: 'Inward (GRN)',
  IN_PROCESS: 'In-Process',
  FINAL: 'Final / Pre-Dispatch',
  RETURN: 'Customer Return',
}

const SAMPLING_LABELS = {
  HUNDRED_PCT: '100% Inspection',
  AQL: 'AQL Sampling',
  SKIP_LOT: 'Skip-Lot',
}

function StatCard({ label, value }) {
  return (
    <div style={{
      background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12,
      padding: '20px 22px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    }}>
      <p style={{ margin: 0, fontSize: 12.5, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</p>
      <h2 style={{ margin: '6px 0 0', fontSize: 30, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.5px' }}>{value}</h2>
    </div>
  )
}

export default function InspectionPlanList({ role = 'manager' }) {
  const navigate = useNavigate()

  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filters
  const [qcTypeFilter, setQcTypeFilter] = useState('')
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('')

  const fetchPlans = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = {}
      if (qcTypeFilter) params.qc_type = qcTypeFilter
      if (activeFilter !== '') params.is_active = activeFilter

      const res = await api.get('/qc/inspection-plans/', { params })
      const list = Array.isArray(res.data) ? res.data : res.data.results || []
      setPlans(list)
    } catch (err) {
      console.error('Failed to load inspection plans:', err)
      setError(err.response?.data?.detail || 'Failed to load inspection plans.')
    } finally {
      setLoading(false)
    }
  }, [qcTypeFilter, activeFilter])

  useEffect(() => {
    fetchPlans()
  }, [fetchPlans])

  const handleDeletePlan = async (e, planId) => {
    e.stopPropagation()
    if (!window.confirm('Are you sure you want to delete this inspection plan?')) return
    try {
      await api.delete(`/qc/inspection-plans/${planId}/`)
      setPlans((prev) => prev.filter((p) => p.id !== planId))
      alert('Inspection plan deleted.')
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete plan.')
    }
  }

  const filteredPlans = plans.filter((p) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (p.item_code && p.item_code.toLowerCase().includes(q)) ||
      (p.item_name && p.item_name.toLowerCase().includes(q)) ||
      (p.item_category && p.item_category.toLowerCase().includes(q))
    )
  })

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── BANNER ── */}
        <div style={{
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.86), rgba(11,30,45,0.55)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: 16,
          padding: '28px 32px 105px',
          position: 'relative',
          marginBottom: 72,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.65)', margin: '0 0 6px', textTransform: 'uppercase' }}>
                Quality Engineering
              </p>
              <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                Inspection Plans & Checklists
              </h1>
              <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, margin: '6px 0 0' }}>
                Configure standard quality checklists, parameter tolerances, and AQL sampling strategies by item or category
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={fetchPlans}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  padding: '10px 18px',
                  borderRadius: 9,
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                  color: '#fff',
                  fontFamily: FONT,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  backdropFilter: 'blur(4px)',
                }}
              >
                <Icon d={ic.refresh} size={14} color="#fff" /> Refresh
              </button>
              <button
                onClick={() => navigate(`/${role}/qc/plans/new`)}
                style={{
                  background: '#fff',
                  border: 'none',
                  padding: '10px 22px',
                  borderRadius: 9,
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  color: PRIMARY,
                  fontFamily: FONT,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Icon d={ic.plus} size={15} color={PRIMARY} /> Create Plan
              </button>
            </div>
          </div>

          {/* ── STAT CARDS ── */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 16,
            position: 'absolute',
            bottom: -50,
            left: 32,
            right: 32,
          }}>
            {[
              { label: 'Total Plans', value: plans.length },
              { label: 'Active Checklists', value: plans.filter(p => p.is_active).length },
              { label: 'Inward (GRN) Plans', value: plans.filter(p => p.qc_type === 'INWARD').length },
              { label: 'In-Process & Final', value: plans.filter(p => ['IN_PROCESS', 'FINAL'].includes(p.qc_type)).length },
            ].map((c, i) => (
              <StatCard key={i} label={c.label} value={c.value} />
            ))}
          </div>
        </div>

      {/* ── FILTERS ── */}
      <div
        style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          padding: '16px 20px',
          marginBottom: 18,
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 240px', display: 'flex', alignItems: 'center' }}>
          <span style={{ position: 'absolute', left: 12, color: '#94a3b8' }}>
            <Icon d={ic.search} size={16} />
          </span>
          <input
            type="text"
            placeholder="Search by Item Code, Item Name, or Category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '9px 12px 9px 36px',
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              fontSize: 13,
              fontFamily: FONT,
              outline: 'none',
            }}
          />
        </div>

        <select
          value={qcTypeFilter}
          onChange={(e) => setQcTypeFilter(e.target.value)}
          style={{
            padding: '9px 12px',
            border: `1px solid ${BORDER}`,
            borderRadius: 8,
            fontSize: 13,
            fontFamily: FONT,
            background: '#fff',
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          <option value="">All QC Types</option>
          <option value="INWARD">Inward (GRN)</option>
          <option value="IN_PROCESS">In-Process</option>
          <option value="FINAL">Final / Pre-Dispatch</option>
          <option value="RETURN">Customer Return</option>
        </select>

        <select
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
          style={{
            padding: '9px 12px',
            border: `1px solid ${BORDER}`,
            borderRadius: 8,
            fontSize: 13,
            fontFamily: FONT,
            background: '#fff',
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          <option value="">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
      </div>

      {/* ── TABLE ── */}
      <div
        style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        }}
      >
        {loading ? (
          <div style={{ padding: '50px 0', textAlign: 'center', color: '#64748b' }}>
            <Icon d={ic.refresh} size={28} color="#94a3b8" />
            <p style={{ marginTop: 10, fontSize: 14 }}>Loading inspection plans...</p>
          </div>
        ) : error ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#dc2626' }}>
            <p style={{ fontWeight: 600 }}>{error}</p>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
            <Icon d={ic.layers} size={36} color="#cbd5e1" />
            <p style={{ marginTop: 12, fontSize: 15, fontWeight: 600, color: '#475569' }}>No Inspection Plans Found</p>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#94a3b8' }}>
              Create your first inspection checklist to automate QC order parameter generation.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}` }}>
                  <th style={{ padding: '12px 18px', fontWeight: 600, color: '#475569' }}>Target Scope</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>QC Stage</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Sampling Strategy</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Checklist Count</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, color: '#475569' }}>Active</th>
                  <th style={{ padding: '12px 18px', fontWeight: 600, color: '#475569', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPlans.map((plan) => (
                  <tr
                    key={plan.id}
                    onClick={() => navigate(`/${role}/qc/plans/${plan.id}`)}
                    style={{
                      borderBottom: `1px solid ${BORDER}`,
                      cursor: 'pointer',
                      transition: 'background 0.12s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                  >
                    <td style={{ padding: '14px 18px' }}>
                      {plan.item ? (
                        <div>
                          <strong style={{ color: PRIMARY, fontSize: 13.5 }}>{plan.item_code}</strong>
                          <div style={{ fontSize: 12, color: '#64748b' }}>{plan.item_name}</div>
                          <span style={{ background: '#e0f2fe', color: '#0369a1', fontSize: 11, padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
                            Item-Specific
                          </span>
                        </div>
                      ) : (
                        <div>
                          <strong style={{ color: '#0f172a', fontSize: 13.5 }}>Category: {plan.item_category}</strong>
                          <div>
                            <span style={{ background: '#f3e8ff', color: '#7e22ce', fontSize: 11, padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
                              Category Template
                            </span>
                          </div>
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          background: '#f1f5f9',
                          color: '#334155',
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {QC_TYPE_LABELS[plan.qc_type] || plan.qc_type}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#334155' }}>
                      <strong>{SAMPLING_LABELS[plan.sampling_type] || plan.sampling_type}</strong>
                      {plan.sampling_type === 'AQL' && plan.aql_level && (
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>AQL Level: {plan.aql_level}</div>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#334155' }}>
                      <strong>{plan.parameters ? plan.parameters.length : 0}</strong> parameters
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          background: plan.is_active ? '#e6fff5' : '#f1f5f9',
                          color: plan.is_active ? '#0a9e6e' : '#64748b',
                          padding: '2px 8px',
                          borderRadius: 12,
                          fontSize: 11.5,
                          fontWeight: 600,
                        }}
                      >
                        {plan.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`/${role}/qc/plans/${plan.id}`)
                          }}
                          title="Edit Plan"
                          style={{
                            background: '#fff',
                            border: `1px solid ${BORDER}`,
                            padding: '6px 10px',
                            borderRadius: 6,
                            cursor: 'pointer',
                            color: '#334155',
                          }}
                        >
                          <Icon d={ic.edit} size={14} />
                        </button>
                        <button
                          onClick={(e) => handleDeletePlan(e, plan.id)}
                          title="Delete Plan"
                          style={{
                            background: '#fff',
                            border: `1px solid ${BORDER}`,
                            padding: '6px 10px',
                            borderRadius: 6,
                            cursor: 'pointer',
                            color: '#dc2626',
                          }}
                        >
                          <Icon d={ic.trash} size={14} color="#dc2626" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  </div>
  )
}
