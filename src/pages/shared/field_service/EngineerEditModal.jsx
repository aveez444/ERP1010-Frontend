// src/pages/shared/field_service/EngineerEditModal.jsx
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

export default function EngineerEditModal({ isOpen, onClose, engineer, onSaveSuccess }) {
  const [formData, setFormData] = useState({
    primary_region: 'WEST',
    secondary_regions: [],
    skill_level: 'MID',
    base_daily_rate: 2500,
    region_allowance: 500,
    hourly_overtime_rate: 350,
    phone: '',
    is_active_field_engineer: true,
    skills: [],
  })
  const [newSkill, setNewSkill] = useState('')
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (engineer) {
      setFormData({
        primary_region: engineer.primary_region || 'WEST',
        secondary_regions: Array.isArray(engineer.secondary_regions) ? engineer.secondary_regions : [],
        skill_level: engineer.skill_level || 'MID',
        base_daily_rate: engineer.base_daily_rate != null ? Number(engineer.base_daily_rate) : 2500,
        region_allowance: engineer.region_allowance != null ? Number(engineer.region_allowance) : 500,
        hourly_overtime_rate: engineer.hourly_overtime_rate != null ? Number(engineer.hourly_overtime_rate) : 350,
        phone: engineer.phone || '',
        is_active_field_engineer: engineer.is_active_field_engineer !== false,
        skills: Array.isArray(engineer.skills) ? engineer.skills : [],
      })
      setErrorMsg('')
    }
  }, [engineer, isOpen])

  if (!isOpen || !engineer) return null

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
    setSaving(true)
    setErrorMsg('')
    try {
      const payload = {
        primary_region: formData.primary_region,
        secondary_regions: formData.secondary_regions,
        skill_level: formData.skill_level,
        base_daily_rate: Number(formData.base_daily_rate) || 0,
        region_allowance: Number(formData.region_allowance) || 0,
        hourly_overtime_rate: Number(formData.hourly_overtime_rate) || 0,
        phone: formData.phone,
        is_active_field_engineer: Boolean(formData.is_active_field_engineer),
        skills: formData.skills,
      }

      const res = await api.patch(`/field-service/engineers/${engineer.id}/`, payload)
      if (onSaveSuccess) {
        onSaveSuccess(res.data)
      }
      onClose()
    } catch (err) {
      console.error('Failed to update engineer profile:', err)
      const detail =
        err.response?.data?.detail ||
        (err.response?.data ? JSON.stringify(err.response.data) : 'Failed to update engineer profile')
      setErrorMsg(detail)
    } finally {
      setSaving(false)
    }
  }

  const engName =
    engineer.user_detail?.full_name ||
    engineer.user_detail?.username ||
    engineer.username ||
    'Engineer'

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          width: '100%',
          maxWidth: 620,
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.08)',
          fontFamily: FONT,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            background: PRIMARY,
            color: '#fff',
            padding: '20px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: '#93c5fd', textTransform: 'uppercase' }}>
              Field Engineer Management
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: 18, fontWeight: 800 }}>
              Edit Engineer Profile — {engName}
            </h2>
            <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 2 }}>
              Code: <span style={{ fontWeight: 700, color: '#fff' }}>{engineer.employee_code || 'N/A'}</span>
              {engineer.user_detail?.email && ` • ${engineer.user_detail.email}`}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              borderRadius: '50%',
              width: 32,
              height: 32,
              color: '#fff',
              fontSize: 16,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            &times;
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', padding: '20px 24px', flex: 1 }}>
          {errorMsg && (
            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#dc2626',
                borderRadius: 8,
                padding: '10px 14px',
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 16,
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* Rate Dynamic Preview Box */}
          <div
            style={{
              background: '#f8fafc',
              border: `1px solid ${BORDER}`,
              borderRadius: 10,
              padding: '12px 16px',
              marginBottom: 18,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>
                Dynamic Cost Rate
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: PRIMARY }}>
                {fmtAmt(calculatedEffectiveRate)}{' '}
                <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>/ man-day</span>
              </div>
            </div>
            <div style={{ fontSize: 11, color: '#475569', textAlign: 'right' }}>
              <div>Base: {fmtAmt(formData.base_daily_rate)}</div>
              <div>Allowance: +{fmtAmt(formData.region_allowance)}</div>
              <div style={{ color: '#0369a1', fontWeight: 600 }}>Overtime: {fmtAmt(formData.hourly_overtime_rate)}/hr</div>
            </div>
          </div>

          {/* Row 1: Primary Region & Skill Level */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                Primary Region *
              </label>
              <select
                value={formData.primary_region}
                onChange={e => handlePrimaryRegionChange(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: `1px solid ${BORDER}`,
                  fontSize: 13,
                  outline: 'none',
                  background: '#fff',
                }}
              >
                {REGIONS.map(r => (
                  <option key={r} value={r}>
                    {REGION_COLORS[r]?.label || r} Region ({r})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                Skill Level Tier *
              </label>
              <select
                value={formData.skill_level}
                onChange={e => setFormData({ ...formData, skill_level: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: `1px solid ${BORDER}`,
                  fontSize: 13,
                  outline: 'none',
                  background: '#fff',
                }}
              >
                {Object.entries(SKILL_LEVELS).map(([k, cfg]) => (
                  <option key={k} value={k}>
                    {cfg.label} ({k})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Secondary Regions (Multi-select toggles) */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
              Secondary Eligible Regions
            </label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {REGIONS.map(r => {
                const isPrimary = r === formData.primary_region
                const isSelected = formData.secondary_regions.includes(r)
                return (
                  <button
                    key={r}
                    type="button"
                    disabled={isPrimary}
                    onClick={() => handleToggleSecondaryRegion(r)}
                    style={{
                      background: isPrimary
                        ? '#e2e8f0'
                        : isSelected
                        ? PRIMARY
                        : '#f1f5f9',
                      color: isPrimary ? '#94a3b8' : isSelected ? '#fff' : '#334155',
                      border: 'none',
                      borderRadius: 20,
                      padding: '5px 12px',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: isPrimary ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    {r} {isPrimary ? '(Primary)' : isSelected ? '(Selected)' : '+'}
                  </button>
                )
              })}
            </div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
              Click to toggle backup regions the engineer can be dispatched to.
            </div>
          </div>

          {/* Row 3: Rates (Base, Allowance, Overtime) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                Base Daily Rate (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="50"
                required
                value={formData.base_daily_rate}
                onChange={e => setFormData({ ...formData, base_daily_rate: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: `1px solid ${BORDER}`,
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                Region Allowance (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="50"
                required
                value={formData.region_allowance}
                onChange={e => setFormData({ ...formData, region_allowance: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: `1px solid ${BORDER}`,
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                Overtime Rate (₹/hr)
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
                  borderRadius: 8,
                  border: `1px solid ${BORDER}`,
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Row 4: Phone & Active Status */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                Field Contact Phone
              </label>
              <input
                type="text"
                placeholder="+91 98765 43210"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: `1px solid ${BORDER}`,
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 6 }}>
                Workforce Availability Status
              </label>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                  color: formData.is_active_field_engineer ? '#15803d' : '#dc2626',
                }}
              >
                <input
                  type="checkbox"
                  checked={formData.is_active_field_engineer}
                  onChange={e => setFormData({ ...formData, is_active_field_engineer: e.target.checked })}
                  style={{ width: 18, height: 18, cursor: 'pointer' }}
                />
                {formData.is_active_field_engineer ? '● Available in Field' : '○ Inactive / On Leave'}
              </label>
            </div>
          </div>

          {/* Row 5: Technical Skills & Certifications Tag Input */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
              Technical Competencies & Certifications
            </label>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 8,
              }}
            >
              <input
                type="text"
                placeholder="e.g. SWAS, CEMS, pH Calibration, Commissioning..."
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
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: `1px solid ${BORDER}`,
                  fontSize: 13,
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={handleAddSkill}
                style={{
                  background: '#f1f5f9',
                  color: '#334155',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  padding: '8px 14px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                + Add Tag
              </button>
            </div>

            {/* Rendered Skill Chips */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {formData.skills.length === 0 ? (
                <span style={{ fontSize: 11, color: '#94a3b8' }}>No competency tags added yet.</span>
              ) : (
                formData.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    style={{
                      background: '#f1f5f9',
                      color: PRIMARY,
                      border: `1px solid ${BORDER}`,
                      padding: '3px 10px',
                      borderRadius: 14,
                      fontSize: 11,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#94a3b8',
                        cursor: 'pointer',
                        padding: 0,
                        fontSize: 12,
                        fontWeight: 700,
                        lineHeight: 1,
                      }}
                    >
                      &times;
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
              paddingTop: 12,
              borderTop: `1px solid ${BORDER}`,
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              style={{
                background: '#f1f5f9',
                color: '#475569',
                border: 'none',
                borderRadius: 8,
                padding: '9px 16px',
                fontSize: 13,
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
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '9px 20px',
                fontSize: 13,
                fontWeight: 700,
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
