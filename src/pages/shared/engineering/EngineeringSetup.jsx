// pages/shared/engineering/EngineeringSetup.jsx — work centres, process types and costing settings.
import { useCallback, useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  PRIMARY, money, errorText, input, Page, PageBanner, Card, Tabs, Btn, ic, Table, Row, EmptyRow, Modal, Field, Check, Pill, Notice,
} from '../erpUI'

const WC_TYPES = [
  ['CNC', 'CNC lathe'], ['VMC', 'VMC / milling'], ['LATHE', 'Conventional lathe'], ['DRILLING', 'Drilling / tapping'],
  ['GRINDING', 'Grinding / lapping'], ['ASSEMBLY', 'Assembly bench'], ['TESTING', 'Test bench'],
  ['PAINTING', 'Paint booth'], ['WASHING', 'Washing / cleaning'], ['OTHER', 'Other'],
]
const EMPTY_WC = { code: '', name: '', wc_type: 'CNC', hourly_rate: '', machine_count: 1, shifts_per_day: 1, hours_per_shift: 8, department: '', description: '', is_active: true }
const EMPTY_PT = { code: '', name: '', description: '', sort_order: 100, is_active: true }

const ActiveBadge = ({ on }) => <Pill value={on ? 'ACTIVE' : 'OBSOLETE'} label={on ? 'Active' : 'Inactive'} />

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

  const footer = { display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid #f1f5f9', paddingTop: 16 }

  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Engineering · Setup"
        title="Engineering Setup"
        subtitle="Work centres, process types and costing used by BOMs and routings."
        actions={<>
          {canEdit && tab === 'wc' && <Btn variant="white" icon={ic.plus} onClick={() => setEditWc({ ...EMPTY_WC })}>Work centre</Btn>}
          {canEdit && tab === 'pt' && <Btn variant="white" icon={ic.plus} onClick={() => setEditPt({ ...EMPTY_PT })}>Process type</Btn>}
        </>}
      />

      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[['wc', `Work centres (${wcs.length})`], ['pt', `Process types (${pts.length})`], ['cost', 'Costing']]} />

        {tab === 'wc' && (
          <Table head={<>
            <th>Code</th><th>Name</th><th>Type</th>
            <th style={{ textAlign: 'right' }}>Rate / hour</th>
            <th style={{ textAlign: 'right' }}>Machines</th><th style={{ textAlign: 'right' }}>Shifts</th>
            <th style={{ textAlign: 'right' }}>Hours / day</th><th>Status</th>{canEdit && <th />}
          </>}>
            {wcs.length === 0 ? <EmptyRow cols={canEdit ? 9 : 8} text="No work centres yet." hint={canEdit ? 'Add your machines and benches with the Work centre button.' : undefined} />
              : wcs.map(w => (
                <Row key={w.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{w.code}</td>
                  <td>{w.name}</td>
                  <td>{w.wc_type_display}</td>
                  <td className="erp-num" style={{ textAlign: 'right', fontWeight: 600 }}>{money(w.hourly_rate)}</td>
                  <td className="erp-num" style={{ textAlign: 'right' }}>{w.machine_count}</td>
                  <td className="erp-num" style={{ textAlign: 'right' }}>{w.shifts_per_day}</td>
                  <td className="erp-num" style={{ textAlign: 'right' }}>{Number(w.hours_per_day)}</td>
                  <td><ActiveBadge on={w.is_active} /></td>
                  {canEdit && (
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <Btn small onClick={() => setEditWc({ ...w })}>Edit</Btn>
                        <Btn small variant="danger" onClick={() => deleteWc(w)}>Delete</Btn>
                      </div>
                    </td>
                  )}
                </Row>
              ))}
          </Table>
        )}

        {tab === 'pt' && (
          <Table head={<><th>Code</th><th>Name</th><th>Description</th><th>Status</th>{canEdit && <th />}</>}>
            {pts.length === 0 ? <EmptyRow cols={canEdit ? 5 : 4} text="No process types yet." />
              : pts.map(p => (
                <Row key={p.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{p.code}</td>
                  <td>{p.name}</td>
                  <td style={{ color: '#64748b' }}>{p.description || '—'}</td>
                  <td><ActiveBadge on={p.is_active} /></td>
                  {canEdit && <td style={{ textAlign: 'right' }}><Btn small onClick={() => setEditPt({ ...p })}>Edit</Btn></td>}
                </Row>
              ))}
          </Table>
        )}

        {tab === 'cost' && (
          <div style={{ maxWidth: 560 }}>
            <Field
              label="Factory overhead %"
              hint="Added once on material + in-house + job-work cost. Changing it recalculates every standard cost."
            >
              <input
                type="number" step="0.01" min="0" max="100" disabled={!canEdit}
                value={settings.overhead_percent ?? ''}
                onChange={e => setSettings(s => ({ ...s, overhead_percent: e.target.value }))}
                style={{ ...input, maxWidth: 180 }}
              />
            </Field>
            {canEdit ? (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Btn variant="primary" icon={ic.save} disabled={saving} onClick={saveSettings}>Save</Btn>
                <Btn icon={ic.undo} disabled={saving} onClick={recalcAll}>Recalculate all standard costs</Btn>
              </div>
            ) : <Notice>Only managers can change costing settings.</Notice>}
          </div>
        )}
      </Card>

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
          <div style={{ marginBottom: 16 }}><Check checked={editWc.is_active} onChange={e => setEditWc(w => ({ ...w, is_active: e.target.checked }))}>Active</Check></div>
          <div style={footer}>
            <Btn onClick={() => setEditWc(null)}>Cancel</Btn>
            <Btn variant="primary" icon={ic.save} disabled={saving} onClick={saveWc}>{saving ? 'Saving…' : 'Save'}</Btn>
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
          <div style={{ marginBottom: 16 }}><Check checked={editPt.is_active} onChange={e => setEditPt(p => ({ ...p, is_active: e.target.checked }))}>Active</Check></div>
          <div style={footer}>
            <Btn onClick={() => setEditPt(null)}>Cancel</Btn>
            <Btn variant="primary" icon={ic.save} disabled={saving} onClick={savePt}>{saving ? 'Saving…' : 'Save'}</Btn>
          </div>
        </Modal>
      )}
    </Page>
  )
}
