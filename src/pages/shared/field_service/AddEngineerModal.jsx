// src/pages/shared/field_service/AddEngineerModal.jsx
import React, { useState, useEffect } from 'react'
import api from '../../../api/axios'
import {
  PRIMARY,
  BORDER,
  FONT,
  REGIONS,
  REGION_COLORS,
  SKILL_LEVELS,
  fmtAmt,
} from './fieldServiceConstants'

const PRESET_SKILLS = [
  'SWAS',
  'CEMS',
  'Gas Analyzers',
  'pH Sensors',
  'Conductivity',
  'Turbidity',
  'Dissolved Oxygen',
  'Silica Analyzer',
  'PLC / SCADA',
  'Commissioning',
  'Calibration',
  'Safety Certified',
]

export default function AddEngineerModal({ isOpen, onClose, existingEngineers = [], onAddSuccess }) {
  const [users, setUsers] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const [formData, setFormData] = useState({
    user: '',
    primary_region: 'WEST',
    secondary_regions: [],
    skill_level: 'MID',
    base_daily_rate: 2500,
    region_allowance: 500,
    hourly_overtime_rate: 350,
    phone: '',
    is_active_field_engineer: true,
    skills: ['SWAS', 'Commissioning'],
  })

  const [newSkill, setNewSkill] = useState('')

  useEffect(() => {
    if (isOpen) {
      fetchTenantUsers()
      setFormData({
        user: '',
        primary_region: 'WEST',
        secondary_regions: [],
        skill_level: 'MID',
        base_daily_rate: 2500,
        region_allowance: 500,
        hourly_overtime_rate: 350,
        phone: '',
        is_active_field_engineer: true,
        skills: ['SWAS', 'Commissioning'],
      })
      setErrorMsg('')
      setNewSkill('')
    }
  }, [isOpen])

  const fetchTenantUsers = async () => {
    setLoadingUsers(true)
    try {
      const res = await api.get('/accounts/users/?role=all')
      const userList = Array.isArray(res.data) ? res.data : (res.data?.results || [])
      setUsers(userList)
    } catch (err) {
      console.error('Failed to load tenant users:', err)
      setErrorMsg('Failed to load employee list. Please check your network connection.')
    } finally {
      setLoadingUsers(false)
    }
  }

  if (!isOpen) return null

  // Set of user IDs that are already field engineers
  const registeredUserIds = new Set(
    existingEngineers.map(e => e.user || e.user_detail?.id).filter(Boolean)
  )

  const handleToggleSecondaryRegion = (r) => {
    if (r === formData.primary_region) return
    setFormData(prev => {
      const exists = prev.secondary_regions.includes(r)
      return {
        ...prev,
        secondary_regions: exists
          ? prev.secondary_regions.filter(item => item !== r)
          : [...prev.secondary_regions, r],
      }
    })
  }

  const handlePrimaryRegionChange = (newPrimary) => {
    setFormData(prev => ({
      ...prev,
      primary_region: newPrimary,
      secondary_regions: prev.secondary_regions.filter(r => r !== newPrimary),
    }))
  }

  const handleAddSkill = (e) => {
    e?.preventDefault()
    const trimmed = newSkill.trim()
    if (!trimmed) return
    if (!formData.skills.includes(trimmed)) {
      setFormData(prev => ({ ...prev, skills: [...prev.skills, trimmed] }))
    }
    setNewSkill('')
  }

  const handleTogglePresetSkill = (s) => {
    setFormData(prev => {
      const exists = prev.skills.includes(s)
      return {
        ...prev,
        skills: exists ? prev.skills.filter(item => item !== s) : [...prev.skills, s],
      }
    })
  }

  const handleRemoveSkill = (skillToRemove) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skillToRemove),
    }))
  }

  const calculatedEffectiveRate =
    (Number(formData.base_daily_rate) || 0) + (Number(formData.region_allowance) || 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.user) {
      setErrorMsg('Please select an employee/user to add as a field engineer.')
      return
    }

    setSaving(true)
    setErrorMsg('')
    try {
      const payload = {
        user: Number(formData.user),
        primary_region: formData.primary_region,
        secondary_regions: formData.secondary_regions,
        skill_level: formData.skill_level,
        base_daily_rate: Number(formData.base_daily_rate) || 0,
        region_allowance: Number(formData.region_allowance) || 0,
        hourly_overtime_rate: Number(formData.hourly_overtime_rate) || 0,
        phone: formData.phone.trim(),
        is_active_field_engineer: Boolean(formData.is_active_field_engineer),
        skills: formData.skills,
      }

      const res = await api.post('/field-service/engineers/', payload)
      if (onAddSuccess) {
        onAddSuccess(res.data)
      }
      onClose()
    } catch (err) {
      console.error('Failed to create engineer profile:', err)
      const detail =
        err.response?.data?.user?.[0] ||
        err.response?.data?.user ||
        err.response?.data?.detail ||
        (err.response?.data ? JSON.stringify(err.response.data) : 'Failed to create engineer profile.')
      setErrorMsg(typeof detail === 'string' ? detail : JSON.stringify(detail))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        fontFamily: FONT,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          width: '100%',
          maxWidth: 640,
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          animation: 'fadeIn 0.15s ease',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 26px',
            borderBottom: `1px solid ${BORDER}`,
            background: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748b', marginBottom: 2 }}>
              Field Service Workforce
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: PRIMARY, margin: 0 }}>
              + Add Field Service Engineer
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#64748b' }}>
              Select an employee from your organization and configure their regional posting and costing rates.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: 22,
              color: '#94a3b8',
              cursor: 'pointer',
              lineHeight: 1,
              padding: '2px 6px',
              borderRadius: 6,
            }}
          >
            ×
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div
            style={{
              padding: '22px 26px',
              overflowY: 'auto',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            {/* Error Banner */}
            {errorMsg && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  padding: '10px 14px',
                  borderRadius: 8,
                  fontSize: 12.5,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span>⚠️</span>
                <span style={{ flex: 1 }}>{errorMsg}</span>
              </div>
            )}

            {/* Employee Selection */}
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#1e293b', marginBottom: 6 }}>
                Select Employee / User <span style={{ color: '#ef4444' }}>*</span>
              </label>
              {loadingUsers ? (
                <div style={{ padding: '9px 12px', fontSize: 12, color: '#64748b', background: '#f8fafc', borderRadius: 8, border: `1px solid ${BORDER}` }}>
                  Loading active tenant users...
                </div>
              ) : (
                <select
                  value={formData.user}
                  onChange={e => setFormData({ ...formData, user: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: `1.5px solid ${formData.user ? PRIMARY : BORDER}`,
                    fontSize: 13,
                    fontFamily: FONT,
                    background: '#fff',
                    outline: 'none',
                    color: '#1e293b',
                    fontWeight: 600,
                  }}
                >
                  <option value="">-- Choose an employee to add as engineer --</option>
                  {users.map(u => {
                    const isAlreadyEngineer = registeredUserIds.has(u.id)
                    const label = `${u.full_name || u.username} (@${u.username}) • ${u.role === 'manager' ? 'Manager' : 'Employee'}${isAlreadyEngineer ? ' [ALREADY ADDED]' : ''}`
                    return (
                      <option
                        key={u.id}
                        value={u.id}
                        disabled={isAlreadyEngineer}
                        style={{ color: isAlreadyEngineer ? '#94a3b8' : '#1e293b' }}
                      >
                        {label}
                      </option>
                    )
                  })}
                </select>
              )}
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                Only active members of this tenant who are not yet registered as field engineers can be selected.
              </div>
            </div>

            {/* Primary & Secondary Region */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {/* Primary Region */}
              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#1e293b', marginBottom: 6 }}>
                  Primary Assigned Region <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  value={formData.primary_region}
                  onChange={e => handlePrimaryRegionChange(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: `1px solid ${BORDER}`,
                    fontSize: 13,
                    fontFamily: FONT,
                    background: '#fff',
                    outline: 'none',
                    fontWeight: 600,
                  }}
                >
                  {REGIONS.map(r => (
                    <option key={r} value={r}>
                      {REGION_COLORS[r]?.label || r} Region
                    </option>
                  ))}
                </select>
              </div>

              {/* Skill Level */}
              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#1e293b', marginBottom: 6 }}>
                  Skill Level Tier <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  value={formData.skill_level}
                  onChange={e => setFormData({ ...formData, skill_level: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: `1px solid ${BORDER}`,
                    fontSize: 13,
                    fontFamily: FONT,
                    background: '#fff',
                    outline: 'none',
                    fontWeight: 600,
                  }}
                >
                  {Object.entries(SKILL_LEVELS).map(([key, cfg]) => (
                    <option key={key} value={key}>
                      {cfg.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Secondary Regions */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                Secondary / Travel Support Regions (Optional)
              </label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {REGIONS.map(r => {
                  const isPrimary = r === formData.primary_region
                  const isChecked = formData.secondary_regions.includes(r)
                  return (
                    <button
                      key={r}
                      type="button"
                      disabled={isPrimary}
                      onClick={() => handleToggleSecondaryRegion(r)}
                      style={{
                        padding: '5px 12px',
                        borderRadius: 20,
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: isPrimary ? 'not-allowed' : 'pointer',
                        background: isPrimary ? '#e2e8f0' : isChecked ? '#e0f2fe' : '#f8fafc',
                        color: isPrimary ? '#94a3b8' : isChecked ? '#0369a1' : '#475569',
                        border: `1px solid ${isChecked ? '#7dd3fc' : '#cbd5e1'}`,
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {r} {isPrimary ? '(Primary)' : isChecked ? '✓' : '+'}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Dynamic Rate Configuration Box */}
            <div
              style={{
                background: '#f8fafc',
                border: `1.5px solid ${BORDER}`,
                borderRadius: 12,
                padding: '16px 18px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Dynamic Costing Rates & Allowances
                </span>
                <span
                  style={{
                    background: '#e6fff5',
                    color: '#0a9e6e',
                    border: '1px solid #bbf7d0',
                    padding: '3px 10px',
                    borderRadius: 20,
                    fontSize: 11.5,
                    fontWeight: 800,
                  }}
                >
                  Effective: {fmtAmt(calculatedEffectiveRate)} / day
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                    Base Daily Rate (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={formData.base_daily_rate}
                    onChange={e => setFormData({ ...formData, base_daily_rate: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: `1px solid ${BORDER}`,
                      fontSize: 13,
                      fontFamily: FONT,
                      boxSizing: 'border-box',
                      fontWeight: 700,
                      color: PRIMARY,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                    Region Allowance (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={formData.region_allowance}
                    onChange={e => setFormData({ ...formData, region_allowance: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: `1px solid ${BORDER}`,
                      fontSize: 13,
                      fontFamily: FONT,
                      boxSizing: 'border-box',
                      fontWeight: 700,
                      color: PRIMARY,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                    Hourly Overtime (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="25"
                    value={formData.hourly_overtime_rate}
                    onChange={e => setFormData({ ...formData, hourly_overtime_rate: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: `1px solid ${BORDER}`,
                      fontSize: 13,
                      fontFamily: FONT,
                      boxSizing: 'border-box',
                      fontWeight: 700,
                      color: PRIMARY,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Phone & Availability */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 16, alignItems: 'center' }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                  Contact Phone Number
                </label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: `1px solid ${BORDER}`,
                    fontSize: 13,
                    fontFamily: FONT,
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ paddingTop: 18 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#1e293b' }}>
                  <input
                    type="checkbox"
                    checked={formData.is_active_field_engineer}
                    onChange={e => setFormData({ ...formData, is_active_field_engineer: e.target.checked })}
                    style={{ width: 18, height: 18, accentColor: '#0a9e6e', cursor: 'pointer' }}
                  />
                  <span>Active & Available for Dispatch</span>
                </label>
              </div>
            </div>

            {/* Skills & Competencies */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                Technical Competencies & Equipment Skills
              </label>

              {/* Preset quick chips */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                {PRESET_SKILLS.map(s => {
                  const selected = formData.skills.includes(s)
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleTogglePresetSkill(s)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 14,
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        background: selected ? '#eff6ff' : '#f1f5f9',
                        color: selected ? '#1d4ed8' : '#64748b',
                        border: `1px solid ${selected ? '#bfdbfe' : '#e2e8f0'}`,
                        transition: 'all 0.1s ease',
                      }}
                    >
                      {s} {selected ? '✓' : '+'}
                    </button>
                  )
                })}
              </div>

              {/* Custom skill input */}
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  placeholder="Type other specialty and press Add (e.g. Flame Photometry)..."
                  value={newSkill}
                  onChange={e => setNewSkill(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddSkill()
                    }
                  }}
                  style={{
                    flex: 1,
                    padding: '7px 12px',
                    borderRadius: 6,
                    border: `1px solid ${BORDER}`,
                    fontSize: 12.5,
                    fontFamily: FONT,
                    outline: 'none',
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  style={{
                    background: '#f1f5f9',
                    border: `1px solid ${BORDER}`,
                    color: PRIMARY,
                    padding: '7px 14px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Add Skill
                </button>
              </div>

              {/* Selected skills list */}
              {formData.skills.length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                  {formData.skills.map(s => (
                    <span
                      key={s}
                      style={{
                        background: '#e0f2fe',
                        color: '#0369a1',
                        border: '1px solid #bae6fd',
                        borderRadius: 12,
                        padding: '3px 10px',
                        fontSize: 11.5,
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span>{s}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(s)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#0284c7',
                          cursor: 'pointer',
                          fontWeight: 700,
                          padding: 0,
                          lineHeight: 1,
                        }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div
            style={{
              padding: '16px 26px',
              borderTop: `1px solid ${BORDER}`,
              background: '#f8fafc',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 12,
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              style={{
                background: '#fff',
                border: `1.5px solid ${BORDER}`,
                borderRadius: 8,
                padding: '9px 18px',
                fontSize: 13,
                fontWeight: 600,
                color: '#475569',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              style={{
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '9px 24px',
                fontSize: 13,
                fontWeight: 700,
                cursor: saving ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 2px 8px rgba(18,44,65,0.2)',
              }}
            >
              {saving ? (
                <>
                  <div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid #fff', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
                  <span>Adding Engineer...</span>
                </>
              ) : (
                <span>+ Register Field Engineer</span>
              )}
            </button>
          </div>
        </form>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
