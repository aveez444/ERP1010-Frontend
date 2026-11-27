// pages/shared/stock/Locations.jsx — stock locations, including job worker premises.
import { useCallback, useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import { FONT, PRIMARY, errorText, input, th, td, card, primaryBtn, outlineBtn, PageHeader, Modal, Field, useVendors } from '../engineering/engUI'

const KINDS = [['STORES', 'Stores'], ['WIP', 'Work in progress'], ['FINISHED', 'Finished goods'], ['QUARANTINE', 'Quarantine (awaiting QC)'],
  ['REJECTED', 'Rejected'], ['SCRAP', 'Scrap'], ['JOB_WORKER', "Job worker's premises"]]

export default function Locations() {
  const { user } = useAuth()
  const canEdit = user?.role === 'manager'
  const vendors = useVendors()
  const [rows, setRows] = useState([])
  const [edit, setEdit] = useState(null)
  const [toast, setToast] = useState(null)

  const load = useCallback(() => {
    api.get('/stock/warehouses/').then(r => setRows(r.data || [])).catch(e => setToast(errorText(e)))
  }, [])
  useEffect(() => { load() }, [load])

  const save = async () => {
    try {
      const payload = { ...edit, vendor_id: edit.kind === 'JOB_WORKER' ? edit.vendor_id || null : null }
      if (edit.id) await api.patch(`/stock/warehouses/${edit.id}/`, payload)
      else await api.post('/stock/warehouses/', payload)
      setEdit(null)
      load()
    } catch (e) { setToast(errorText(e)) }
  }

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Stock Locations" subtitle="Stores, quarantine, rejected, finished goods and job worker premises. Goods at a job worker are still your stock.">
        {canEdit && <button style={primaryBtn} onClick={() => setEdit({ code: '', name: '', kind: 'STORES', vendor_id: '', address: '', is_default: false, is_active: true })}>+ Location</button>}
      </PageHeader>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Code</th><th style={th}>Name</th><th style={th}>Kind</th><th style={th}>Job worker</th><th style={th}>Default</th><th style={th}>Status</th>{canEdit && <th style={th} />}</tr></thead>
          <tbody>{rows.map(w => (
            <tr key={w.id}>
              <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{w.code}</td>
              <td style={td}>{w.name}</td><td style={td}>{w.kind_display}</td><td style={td}>{w.vendor_name || '—'}</td>
              <td style={td}>{w.is_default ? 'Yes' : ''}</td><td style={td}>{w.is_active ? 'Active' : 'Inactive'}</td>
              {canEdit && <td style={td}><button style={{ ...outlineBtn, padding: '5px 10px' }} onClick={() => setEdit({ ...w, vendor_id: w.vendor_id || '' })}>Edit</button></td>}
            </tr>
          ))}</tbody>
        </table>
      </div>
      {edit && (
        <Modal title={edit.id ? `Edit ${edit.code}` : 'New location'} onClose={() => setEdit(null)} width={500}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
            <Field label="Code *"><input style={input} value={edit.code} onChange={e => setEdit(x => ({ ...x, code: e.target.value }))} /></Field>
            <Field label="Name *"><input style={input} value={edit.name} onChange={e => setEdit(x => ({ ...x, name: e.target.value }))} /></Field>
          </div>
          <Field label="Kind">
            <select style={input} value={edit.kind} onChange={e => setEdit(x => ({ ...x, kind: e.target.value }))}>
              {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          {edit.kind === 'JOB_WORKER' && (
            <Field label="Job worker (vendor) *">
              <select style={input} value={edit.vendor_id} onChange={e => setEdit(x => ({ ...x, vendor_id: e.target.value }))}>
                <option value="">Choose…</option>
                {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Address"><input style={input} value={edit.address} onChange={e => setEdit(x => ({ ...x, address: e.target.value }))} /></Field>
          <div style={{ display: 'flex', gap: 18, fontSize: 13, marginBottom: 16 }}>
            <label><input type="checkbox" checked={edit.is_default} onChange={e => setEdit(x => ({ ...x, is_default: e.target.checked }))} /> Default for its kind</label>
            <label><input type="checkbox" checked={edit.is_active} onChange={e => setEdit(x => ({ ...x, is_active: e.target.checked }))} /> Active</label>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button style={outlineBtn} onClick={() => setEdit(null)}>Cancel</button>
            <button style={primaryBtn} onClick={save}>Save</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
