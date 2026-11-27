// pages/shared/engineering/EngineeringSetup.jsx — work centres, process types and costing settings.
import { useCallback, useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  FONT, PRIMARY, BORDER, money, errorText, input, th, td, primaryBtn, outlineBtn, dangerBtn, card,
  PageHeader, Modal, Field,
} from './engUI'

const WC_TYPES = [
  ['CNC', 'CNC lathe'], ['VMC', 'VMC / milling'], ['LATHE', 'Conventional lathe'], ['DRILLING', 'Drilling / tapping'],
  ['GRINDING', 'Grinding / lapping'], ['ASSEMBLY', 'Assembly bench'], ['TESTING', 'Test bench'],
  ['PAINTING', 'Paint booth'], ['WASHING', 'Washing / cleaning'], ['OTHER', 'Other'],
]
const EMPTY_WC = { code: '', name: '', wc_type: 'CNC', hourly_rate: '', machine_count: 1, shifts_per_day: 1, hours_per_shift: 8, department: '', description: '', is_active: true }
const EMPTY_PT = { code: '', name: '', description: '', sort_order: 100, is_active: true }

export default function EngineeringSetup() {
  const { user } = useAuth()
  const canEdit = user?.role === 'manager'
  const [tab, setTab] = useState('wc')
  const [toast, setToast] = useState(null)

  const [wcs, setWcs] = useState([])
  const [pts, setPts] = useState([])
  const [settings, setSettings] = useState({ overhead_percent: '' })
  const [editWc, setEditWc] = useState(null)
  const [editPt, setEditPt] = useState(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const [w, p, s] = await Promise.all([
        api.get('/engineering/work-centres/'),
        api.get('/engineering/process-types/'),
        api.get('/engineering/settings/'),
      ])
      setWcs(w.data || [])
      setPts(p.data || [])
      setSettings(s.data || {})
    } catch (err) {
      setToast(errorText(err))
    }
  }, [])

  useEffect(() => { load() }, [load])

  const saveWc = async () => {
    setSaving(true)
    try {
      const payload = { ...editWc, hourly_rate: editWc.hourly_rate || 0 }
      if (editWc.id) await api.patch(`/engineering/work-centres/${editWc.id}/`, payload)
      else await api.post('/engineering/work-centres/', payload)
      setToast(editWc.id ? 'Work centre updated. Standard costs using it were recalculated.' : 'Work centre added')
      setEditWc(null)
      load()
    } catch (err) {
      setToast(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  const deleteWc = async wc => {
    if (!window.confirm(`Delete work centre ${wc.code}?`)) return
    try {
      await api.delete(`/engineering/work-centres/${wc.id}/`)
      load()
    } catch (err) {
      setToast(errorText(err))
    }
  }

  const savePt = async () => {
    setSaving(true)
    try {
      if (editPt.id) await api.patch(`/engineering/process-types/${editPt.id}/`, editPt)
      else await api.post('/engineering/process-types/', editPt)
      setEditPt(null)
      load()
    } catch (err) {
      setToast(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  const saveSettings = async () => {
    setSaving(true)
    try {
      const res = await api.patch('/engineering/settings/', { overhead_percent: settings.overhead_percent })
      setSettings(res.data)
      setToast(`Overhead saved. ${res.data.items_recosted} item cost(s) recalculated.`)
    } catch (err) {
      setToast(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  const recalcAll = async () => {
    setSaving(true)
    try {
      const res = await api.post('/engineering/costing/roll-up/')
      setToast(`${res.data.items_recosted} standard cost(s) recalculated.`)
    } catch (err) {
      setToast(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  const tabBtn = key => ({
    padding: '9px 16px', border: 'none', borderBottom: `2.5px solid ${tab === key ? PRIMARY : 'transparent'}`,
    background: 'none', color: tab === key ? PRIMARY : '#64748b', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', fontFamily: FONT,
  })

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Engineering Setup" subtitle="Work centres, process types and costing used by BOMs and routings.">
        {canEdit && tab === 'wc' && <button style={primaryBtn} onClick={() => setEditWc({ ...EMPTY_WC })}>+ Work centre</button>}
        {canEdit && tab === 'pt' && <button style={primaryBtn} onClick={() => setEditPt({ ...EMPTY_PT })}>+ Process type</button>}
      </PageHeader>

      <div style={{ display: 'flex', gap: 4, borderBottom: `1px solid ${BORDER}`, marginBottom: 16 }}>
        <button style={tabBtn('wc')} onClick={() => setTab('wc')}>Work centres ({wcs.length})</button>
        <button style={tabBtn('pt')} onClick={() => setTab('pt')}>Process types ({pts.length})</button>
        <button style={tabBtn('cost')} onClick={() => setTab('cost')}>Costing</button>
      </div>

      {tab === 'wc' && (
        <div style={{ ...card, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={th}>Code</th><th style={th}>Name</th><th style={th}>Type</th>
                <th style={{ ...th, textAlign: 'right' }}>Rate / hour</th>
                <th style={{ ...th, textAlign: 'right' }}>Machines</th><th style={{ ...th, textAlign: 'right' }}>Shifts</th>
                <th style={{ ...th, textAlign: 'right' }}>Hours / day</th><th style={th}>Status</th>{canEdit && <th style={th} />}
              </tr>
            </thead>
            <tbody>
              {wcs.length === 0 ? (
                <tr><td colSpan={9} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 32 }}>No work centres yet.</td></tr>
              ) : wcs.map(w => (
                <tr key={w.id}>
                  <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{w.code}</td>
                  <td style={td}>{w.name}</td>
                  <td style={td}>{w.wc_type_display}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{money(w.hourly_rate)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{w.machine_count}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{w.shifts_per_day}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{Number(w.hours_per_day)}</td>
                  <td style={td}>{w.is_active ? 'Active' : 'Inactive'}</td>
                  {canEdit && (
                    <td style={{ ...td, whiteSpace: 'nowrap' }}>
                      <button style={{ ...outlineBtn, padding: '5px 10px' }} onClick={() => setEditWc({ ...w })}>Edit</button>{' '}
                      <button style={{ ...dangerBtn, padding: '5px 10px' }} onClick={() => deleteWc(w)}>Delete</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'pt' && (
        <div style={{ ...card, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr><th style={th}>Code</th><th style={th}>Name</th><th style={th}>Description</th><th style={th}>Status</th>{canEdit && <th style={th} />}</tr>
            </thead>
            <tbody>
              {pts.map(p => (
                <tr key={p.id}>
                  <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{p.code}</td>
                  <td style={td}>{p.name}</td>
                  <td style={{ ...td, color: '#64748b' }}>{p.description || '—'}</td>
                  <td style={td}>{p.is_active ? 'Active' : 'Inactive'}</td>
                  {canEdit && <td style={td}><button style={{ ...outlineBtn, padding: '5px 10px' }} onClick={() => setEditPt({ ...p })}>Edit</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'cost' && (
        <div style={{ ...card, padding: 22, maxWidth: 560 }}>
          <Field
            label="Factory overhead %"
            hint="Added once on material + in-house + job-work cost. Changing it recalculates every standard cost."
          >
            <input
              type="number" step="0.01" min="0" max="100" disabled={!canEdit}
              value={settings.overhead_percent ?? ''}
              onChange={e => setSettings(s => ({ ...s, overhead_percent: e.target.value }))}
              style={{ ...input, maxWidth: 160 }}
            />
          </Field>
          {canEdit && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button style={primaryBtn} disabled={saving} onClick={saveSettings}>Save</button>
              <button style={outlineBtn} disabled={saving} onClick={recalcAll}>Recalculate all standard costs</button>
            </div>
          )}
        </div>
      )}

      {editWc && (
        <Modal title={editWc.id ? `Edit ${editWc.code}` : 'New work centre'} onClose={() => setEditWc(null)}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
            <Field label="Code *"><input style={input} value={editWc.code} onChange={e => setEditWc(w => ({ ...w, code: e.target.value }))} placeholder="WC-CNC" /></Field>
            <Field label="Name *"><input style={input} value={editWc.name} onChange={e => setEditWc(w => ({ ...w, name: e.target.value }))} /></Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Type">
              <select style={input} value={editWc.wc_type} onChange={e => setEditWc(w => ({ ...w, wc_type: e.target.value }))}>
                {WC_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="Rate per hour (₹)" hint="Operator + power + machine">
              <input style={input} type="number" step="0.01" min="0" value={editWc.hourly_rate} onChange={e => setEditWc(w => ({ ...w, hourly_rate: e.target.value }))} />
            </Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <Field label="Machines"><input style={input} type="number" min="1" value={editWc.machine_count} onChange={e => setEditWc(w => ({ ...w, machine_count: e.target.value }))} /></Field>
            <Field label="Shifts / day"><input style={input} type="number" min="1" value={editWc.shifts_per_day} onChange={e => setEditWc(w => ({ ...w, shifts_per_day: e.target.value }))} /></Field>
            <Field label="Hours / shift"><input style={input} type="number" step="0.5" min="0" value={editWc.hours_per_shift} onChange={e => setEditWc(w => ({ ...w, hours_per_shift: e.target.value }))} /></Field>
          </div>
          <Field label="Department"><input style={input} value={editWc.department} onChange={e => setEditWc(w => ({ ...w, department: e.target.value }))} /></Field>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 16 }}>
            <input type="checkbox" checked={editWc.is_active} onChange={e => setEditWc(w => ({ ...w, is_active: e.target.checked }))} /> Active
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button style={outlineBtn} onClick={() => setEditWc(null)}>Cancel</button>
            <button style={primaryBtn} disabled={saving} onClick={saveWc}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </Modal>
      )}

      {editPt && (
        <Modal title={editPt.id ? `Edit ${editPt.name}` : 'New process type'} onClose={() => setEditPt(null)} width={460}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
            <Field label="Code *"><input style={input} value={editPt.code} onChange={e => setEditPt(p => ({ ...p, code: e.target.value }))} placeholder="COATING" /></Field>
            <Field label="Name *"><input style={input} value={editPt.name} onChange={e => setEditPt(p => ({ ...p, name: e.target.value }))} /></Field>
          </div>
          <Field label="Description"><input style={input} value={editPt.description} onChange={e => setEditPt(p => ({ ...p, description: e.target.value }))} /></Field>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 16 }}>
            <input type="checkbox" checked={editPt.is_active} onChange={e => setEditPt(p => ({ ...p, is_active: e.target.checked }))} /> Active
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button style={outlineBtn} onClick={() => setEditPt(null)}>Cancel</button>
            <button style={primaryBtn} disabled={saving} onClick={savePt}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
