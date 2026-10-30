import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import EngineerEditModal from './EngineerEditModal'
import AddEngineerModal from './AddEngineerModal'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  REGIONS,
  REGION_COLORS,
  SKILL_LEVELS,
} from './fieldServiceConstants'

export default function EngineerList({ role = 'manager' }) {
  const navigate = useNavigate()
  const basePath = `/${role}/field-service`

  const [engineers, setEngineers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedRegion, setSelectedRegion] = useState('')
  const [search, setSearch] = useState('')
  const [editingEngineer, setEditingEngineer] = useState(null)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [successToast, setSuccessToast] = useState('')

  useEffect(() => {
    fetchEngineers()
  }, [selectedRegion])

  const fetchEngineers = async () => {
    setLoading(true)
    try {
      const params = {}
      if (selectedRegion) params.region = selectedRegion

      const res = await api.get('/field-service/engineers/', { params })
      const data = res.data?.results || res.data || []
      setEngineers(data)
    } catch (err) {
      console.error('Error fetching engineers:', err)
      setEngineers([])
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSuccess = (updated) => {
    setEngineers(prev => prev.map(e => e.id === updated.id ? { ...e, ...updated } : e))
    setSuccessToast(`Updated profile for ${updated.employee_code || 'engineer'}`)
    setTimeout(() => setSuccessToast(''), 4000)
    fetchEngineers()
  }

  const handleAddSuccess = (newEng) => {
    const name = newEng.user_detail?.full_name || newEng.username || 'Engineer'
    setSuccessToast(`Successfully registered ${newEng.employee_code} (${name}) as Field Engineer!`)
    setTimeout(() => setSuccessToast(''), 4500)
    fetchEngineers()
  }

  const handleRemoveEngineer = async (e, eng) => {
    e.stopPropagation()
    const name = eng.user_detail?.full_name || eng.username || 'this engineer'
    if (!window.confirm(`Are you sure you want to remove ${name} (${eng.employee_code}) from Field Service?`)) {
      return
    }
    try {
      await api.delete(`/field-service/engineers/${eng.id}/`)
      setSuccessToast(`Removed ${eng.employee_code} (${name}) from Field Service.`)
      setTimeout(() => setSuccessToast(''), 4500)
      fetchEngineers()
    } catch (err) {
      console.error('Failed to remove engineer:', err)
      alert(err.response?.data?.detail || 'Failed to remove engineer from field service.')
    }
  }

  const filtered = engineers.filter(eng => {
    if (selectedRegion) {
      const pReg = (eng.primary_region || '').toUpperCase()
      const sRegs = (eng.secondary_regions || []).map(r => (r || '').toUpperCase())
      if (pReg !== selectedRegion.toUpperCase() && !sRegs.includes(selectedRegion.toUpperCase())) {
        return false
      }
    }
    if (!search) return true
    const q = search.trim().toLowerCase()
    const name = (eng.user_detail?.full_name || eng.username || '').toLowerCase()
    const code = (eng.employee_code || '').toLowerCase()
    return name.includes(q) || code.includes(q)
  })

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b' }}>
      {/* Toast Notification */}
      {successToast && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            right: 24,
            background: '#0a9e6e',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: 8,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1100,
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {successToast}
        </div>
      )}

      {/* Banner */}
      <div
        style={{
          borderRadius: 14,
          padding: '24px 30px',
          color: '#fff',
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.92), rgba(18,44,65,0.78)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          boxShadow: '0 4px 20px rgba(18,44,65,0.15)',
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#93c5fd', marginBottom: 4 }}>
            Field Workforce & Capacity
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
            Engineer Load & Regional Allocation
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#cbd5e1' }}>
            Monitor active ticket loads per engineer, primary & secondary region assignments, competencies, and dynamic costing rates.
          </p>
        </div>

        {role === 'manager' && (
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            style={{
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 20px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 14px rgba(37,99,235,0.35)',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = '#1d4ed8')}
            onMouseLeave={e => (e.currentTarget.style.background = '#2563eb')}
          >
            <span style={{ fontSize: 16, fontWeight: 800 }}>+</span>
            <span>Add Engineer</span>
          </button>
        )}
      </div>

      {/* Main Card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
        {/* Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>FILTER REGION:</span>
            <button
              onClick={() => setSelectedRegion('')}
              style={{
                background: selectedRegion === '' ? PRIMARY : '#f1f5f9',
                color: selectedRegion === '' ? '#fff' : '#475569',
                border: 'none',
                borderRadius: 20,
                padding: '5px 12px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              All
            </button>
            {REGIONS.map(r => (
              <button
                key={r}
                onClick={() => setSelectedRegion(r)}
                style={{
                  background: selectedRegion === r ? PRIMARY : '#f1f5f9',
                  color: selectedRegion === r ? '#fff' : '#475569',
                  border: 'none',
                  borderRadius: 20,
                  padding: '5px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {r}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Search engineer name / code..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              border: `1px solid ${BORDER}`,
              fontSize: 12,
              width: 250,
              outline: 'none',
            }}
          />
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b' }}>
            Loading engineers...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
              No engineers found{selectedRegion ? ` for region ${selectedRegion}` : ''}
            </div>
            <div style={{ fontSize: 13, color: '#94a3b8', maxWidth: 460, margin: '0 auto 16px' }}>
              {selectedRegion
                ? `There are currently no field engineers assigned to the ${selectedRegion} region as primary or secondary.`
                : 'No field engineers have been registered yet, or none match your search criteria.'}
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              {selectedRegion && (
                <button
                  type="button"
                  onClick={() => setSelectedRegion('')}
                  style={{
                    background: '#f1f5f9',
                    color: PRIMARY,
                    border: `1px solid ${BORDER}`,
                    borderRadius: 8,
                    padding: '7px 16px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Clear Region Filter (Show All)
                </button>
              )}
              {role === 'manager' && (
                <button
                  type="button"
                  onClick={() => setIsAddOpen(true)}
                  style={{
                    background: PRIMARY,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '8px 18px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span>+</span>
                  <span>Add First Field Engineer</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#fff', textAlign: 'left', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 8px' }}>Engineer</th>
                  <th style={{ padding: '12px 14px' }}>Primary Region</th>
                  <th style={{ padding: '12px 14px' }}>Secondary Regions</th>
                  <th style={{ padding: '12px 14px' }}>Skill Level Tier</th>
                  <th style={{ padding: '12px 14px' }}>Effective Daily Cost Rate</th>
                  <th style={{ padding: '12px 14px' }}>Active Workload</th>
                  <th style={{ padding: '12px 14px' }}>Availability</th>
                  <th style={{ padding: '12px 14px', borderRadius: '0 8px 8px 0', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(eng => {
                  const rc = REGION_COLORS[eng.primary_region] || { bg: '#f1f5f9', color: '#475569' }
                  const rate = eng.effective_daily_rate || (parseFloat(eng.base_daily_rate || 0) + parseFloat(eng.region_allowance || 0))
                  const count = eng.active_ticket_count || 0
                  const skillCfg = SKILL_LEVELS[eng.skill_level] || { label: eng.skill_level, color: '#334155', bg: '#f1f5f9' }

                  return (
                    <tr
                      key={eng.id}
                      onClick={() => navigate(`${basePath}/engineers/${eng.id}`)}
                      style={{
                        borderBottom: `1px solid ${BORDER}`,
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 700, color: PRIMARY, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>{eng.user_detail?.full_name || eng.username}</span>
                          <span style={{ fontSize: 11, color: '#2563eb' }}>↗</span>
                        </div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>
                          Code: <strong style={{ color: '#334155' }}>{eng.employee_code}</strong> {eng.user_detail?.email ? `| ${eng.user_detail.email}` : ''}
                        </div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ background: rc.bg, color: rc.color, padding: '4px 10px', borderRadius: 14, fontSize: 11, fontWeight: 700 }}>
                          {eng.primary_region}
                        </span>
                      </td>
                      <td style={{ padding: '14px', fontSize: 12, color: '#64748b' }}>
                        {(eng.secondary_regions || []).join(', ') || 'None'}
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ background: skillCfg.bg, color: skillCfg.color, padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
                          {skillCfg.label}
                        </span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{fmtAmt(rate)} / day</div>
                        <div style={{ fontSize: 10, color: '#64748b' }}>
                          Base {fmtAmt(eng.base_daily_rate)} + {fmtAmt(eng.region_allowance)} allowance
                        </div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span
                          style={{
                            background: count > 3 ? '#fef2f2' : count > 0 ? '#fffbe6' : '#e6fff5',
                            color: count > 3 ? '#dc2626' : count > 0 ? '#c8860a' : '#0a9e6e',
                            padding: '4px 10px',
                            borderRadius: 16,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          {count} Active Tickets {count > 3 ? '(Heavy Load)' : ''}
                        </span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span style={{ color: eng.is_active_field_engineer ? '#0a9e6e' : '#dc2626', fontWeight: 600, fontSize: 12 }}>
                          {eng.is_active_field_engineer ? '● In Field' : '○ Inactive / Leave'}
                        </span>
                      </td>
                      <td style={{ padding: '14px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          {role === 'manager' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setEditingEngineer(eng)
                              }}
                              style={{
                                background: '#f1f5f9',
                                color: PRIMARY,
                                border: `1px solid ${BORDER}`,
                                borderRadius: 6,
                                padding: '5px 10px',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              Quick Edit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`${basePath}/engineers/${eng.id}`)
                            }}
                            style={{
                              background: PRIMARY,
                              color: '#fff',
                              border: 'none',
                              borderRadius: 6,
                              padding: '5px 10px',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            View & Manage →
                          </button>
                          {role === 'manager' && (
                            <button
                              type="button"
                              onClick={(e) => handleRemoveEngineer(e, eng)}
                              title="Remove from Field Service"
                              style={{
                                background: '#fef2f2',
                                color: '#dc2626',
                                border: '1px solid #fecaca',
                                borderRadius: 6,
                                padding: '5px 8px',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Edit Modal */}
      <EngineerEditModal
        isOpen={Boolean(editingEngineer)}
        onClose={() => setEditingEngineer(null)}
        engineer={editingEngineer}
        onSaveSuccess={handleSaveSuccess}
      />

      {/* Add Field Engineer Modal */}
      <AddEngineerModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        existingEngineers={engineers}
        onAddSuccess={handleAddSuccess}
      />
    </div>
  )
}
