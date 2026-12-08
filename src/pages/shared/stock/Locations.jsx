// pages/shared/stock/Locations.jsx — stock locations, including job worker premises.
import { useCallback, useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  PRIMARY, errorText, input, useVendors,
  Page, PageBanner, Card, Btn, ic, Table, Row, EmptyRow, Modal, Field, Check,
} from '../erpUI'

const KINDS = [['STORES', 'Stores'], ['WIP', 'Work in progress'], ['FINISHED', 'Finished goods'], ['QUARANTINE', 'Quarantine (awaiting QC)'],
  ['REJECTED', 'Rejected'], ['SCRAP', 'Scrap'], ['JOB_WORKER', "Job worker's premises"]]

const KIND_TONE = {
  STORES: ['#e6f0ff', '#1a7fd4'], WIP: ['#fff7ed', '#c2410c'], FINISHED: ['#e6fff5', '#0a9e6e'], QUARANTINE: ['#fffbe6', '#c8860a'],
  REJECTED: ['#fef2f2', '#dc2626'], SCRAP: ['#f1f5f9', '#475569'], JOB_WORKER: ['#eef2ff', '#4338ca'],
}

function Tag({ bg, fg, dot, children }) {
  return (
    <span style={{ background: bg, color: fg, padding: '4px 11px', borderRadius: 20, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {dot && <span style={{ width: 7, height: 7, borderRadius: '50%', background: dot }} />}{children}
    </span>
  )
}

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
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Stock · Setup"
        title="Stock Locations"
        subtitle="Stores, quarantine, rejected, finished goods and job worker premises. Goods at a job worker are still your stock."
        actions={canEdit && <Btn variant="white" icon={ic.plus} onClick={() => setEdit({ code: '', name: '', kind: 'STORES', vendor_id: '', address: '', is_default: false, is_active: true })}>Location</Btn>}
      />
      <Card>
        <Table head={<><th>Code</th><th>Name</th><th>Kind</th><th>Job worker</th><th>Default</th><th>Status</th>{canEdit && <th />}</>}>
          {rows.length === 0 ? <EmptyRow cols={canEdit ? 7 : 6} text="No locations yet." />
            : rows.map(w => {
              const [bg, fg] = KIND_TONE[w.kind] || ['#f1f5f9', '#475569']
              return (
                <Row key={w.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: PRIMARY }}>{w.code}</td>
                  <td>{w.name}</td><td><Tag bg={bg} fg={fg}>{w.kind_display}</Tag></td><td>{w.vendor_name || '—'}</td>
                  <td>{w.is_default ? <Tag bg="#e6f0ff" fg="#1a7fd4">Default</Tag> : ''}</td>
                  <td>{w.is_active ? <Tag bg="#e6fff5" fg="#0a9e6e" dot="#0fc878">Active</Tag> : <Tag bg="#f1f5f9" fg="#475569" dot="#94a3b8">Inactive</Tag>}</td>
                  {canEdit && <td style={{ textAlign: 'right' }}><Btn small onClick={() => setEdit({ ...w, vendor_id: w.vendor_id || '' })}>Edit</Btn></td>}
                </Row>
              )
            })}
        </Table>
      </Card>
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
          <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
            <Check checked={edit.is_default} onChange={e => setEdit(x => ({ ...x, is_default: e.target.checked }))}>Default for its kind</Check>
            <Check checked={edit.is_active} onChange={e => setEdit(x => ({ ...x, is_active: e.target.checked }))}>Active</Check>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
            <Btn onClick={() => setEdit(null)}>Cancel</Btn>
            <Btn variant="primary" icon={ic.save} onClick={save}>Save</Btn>
          </div>
        </Modal>
      )}
    </Page>
  )
}
