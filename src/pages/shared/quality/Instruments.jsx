// pages/shared/quality/Instruments.jsx — gauge / instrument register with calibration status, and quality settings.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dateIN, errorText, input, primaryBtn, td, th, Field, Modal, PageHeader, Row, Tabs } from '../engineering/engUI'
import { QPill } from './qcUI'

const BLANK = { code: '', name: '', instrument_type: '', make: '', serial_no: '', range_text: '', least_count: '', location: '', calibration_agency: '',
  calibration_frequency_days: 365, last_calibrated_on: '', calibration_due_on: '', calibration_certificate_no: '', is_active: true, remarks: '' }

export default function Instruments({ role = 'employee' }) {
  const [tab, setTab] = useState('instruments')
  return (
    <div style={{ fontFamily: FONT }}>
      <PageHeader title="Gauges & Settings" subtitle="Every measurement is tied to the instrument used; a gauge past its calibration date cannot be used to record results." />
      <Tabs value={tab} onChange={setTab} tabs={[['instruments', 'Instruments'], ['settings', 'Quality settings']]} />
      {tab === 'instruments' ? <Register isMgr={role === 'manager'} /> : <Settings isMgr={role === 'manager'} />}
    </div>
  )
}

function Register({ isMgr }) {
  const [list, setList] = useState([])
  const [showAll, setShowAll] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState(null)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    api.get('/quality/instruments/', { params: { active: showAll ? undefined : 'true' } }).then(r => setList(r.data || [])).catch(e => setToast(errorText(e)))
  }, [showAll, reload])
  const order = { OVERDUE: 0, DUE_SOON: 1, UNKNOWN: 2, OK: 3 }
  const sorted = [...list].sort((a, b) => order[a.calibration_status] - order[b.calibration_status] || a.code.localeCompare(b.code))
  return (
    <>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
        <label style={{ fontSize: 13 }}><input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} /> Include retired instruments</label>
        {isMgr && <button style={primaryBtn} onClick={() => setEditing(BLANK)}>+ Add instrument</button>}
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Code</th><th style={th}>Instrument</th><th style={th}>Range / LC</th><th style={th}>Serial</th><th style={th}>Location</th><th style={th}>Last calibrated</th><th style={th}>Due</th><th style={th}>Cal. cert.</th><th style={th}>Status</th></tr></thead>
          <tbody>
            {sorted.length === 0 ? <tr><td colSpan={9} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No instruments registered.</td></tr>
              : sorted.map(i => (
                <Row key={i.id} onClick={isMgr ? () => setEditing(i) : undefined}>
                  <td style={{ ...td, fontWeight: 700, color: PRIMARY }}>{i.code}</td>
                  <td style={td}>{i.name}<div style={{ fontSize: 11.5, color: '#64748b' }}>{[i.instrument_type, i.make].filter(Boolean).join(' · ')}</div></td>
                  <td style={{ ...td, fontSize: 12.5 }}>{i.range_text || '—'}{i.least_count && <div style={{ color: '#64748b' }}>LC {i.least_count}</div>}</td>
                  <td style={{ ...td, fontSize: 12.5 }}>{i.serial_no || '—'}</td>
                  <td style={{ ...td, fontSize: 12.5 }}>{i.location || '—'}</td>
                  <td style={td}>{dateIN(i.last_calibrated_on)}{i.calibration_agency && <div style={{ fontSize: 11.5, color: '#64748b' }}>{i.calibration_agency}</div>}</td>
                  <td style={td}>{dateIN(i.calibration_due_on)}</td>
                  <td style={{ ...td, fontSize: 12.5 }}>{i.calibration_certificate ? <a href={i.calibration_certificate} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ color: '#2563eb' }}>{i.calibration_certificate_no || 'view'}</a> : (i.calibration_certificate_no || '—')}</td>
                  <td style={td}>{i.is_active ? <QPill value={i.calibration_status} /> : <QPill value="CANCELLED" label="Retired" />}</td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      {editing && <InstrumentModal init={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); setReload(x => x + 1) }} setToast={setToast} />}
    </>
  )
}

function InstrumentModal({ init, onClose, onDone, setToast }) {
  const [f, setF] = useState(() => Object.fromEntries(Object.keys(BLANK).map(k => [k, init[k] ?? ''])))
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF({ ...f, [k]: v })
  const save = () => {
    setBusy(true)
    const fd = new FormData()
    Object.entries(f).forEach(([k, v]) => {
      if (v === '' && ['last_calibrated_on', 'calibration_due_on'].includes(k)) return
      fd.append(k, typeof v === 'boolean' ? (v ? 'true' : 'false') : v)
    })
    if (file) fd.append('calibration_certificate', file)
    const req = init.id ? api.patch(`/quality/instruments/${init.id}/`, fd) : api.post('/quality/instruments/', fd)
    req.then(onDone).catch(e => setToast(errorText(e))).finally(() => setBusy(false))
  }
  return (
    <Modal title={init.id ? `Instrument ${init.code}` : 'New instrument'} onClose={onClose} width={680}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1fr', gap: 12 }}>
        <Field label="Code"><input style={input} value={f.code} onChange={e => set('code', e.target.value)} placeholder="VC-01" /></Field>
        <Field label="Name"><input style={input} value={f.name} onChange={e => set('name', e.target.value)} placeholder="Digital vernier caliper" /></Field>
        <Field label="Type"><input style={input} value={f.instrument_type} onChange={e => set('instrument_type', e.target.value)} placeholder="Vernier, gauge…" /></Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <Field label="Make"><input style={input} value={f.make} onChange={e => set('make', e.target.value)} /></Field>
        <Field label="Serial no."><input style={input} value={f.serial_no} onChange={e => set('serial_no', e.target.value)} /></Field>
        <Field label="Range"><input style={input} value={f.range_text} onChange={e => set('range_text', e.target.value)} placeholder="0-150 mm" /></Field>
        <Field label="Least count"><input style={input} value={f.least_count} onChange={e => set('least_count', e.target.value)} placeholder="0.01 mm" /></Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <Field label="Location"><input style={input} value={f.location} onChange={e => set('location', e.target.value)} /></Field>
        <Field label="Calibration agency"><input style={input} value={f.calibration_agency} onChange={e => set('calibration_agency', e.target.value)} /></Field>
        <Field label="Frequency (days)"><input style={input} type="number" value={f.calibration_frequency_days} onChange={e => set('calibration_frequency_days', e.target.value)} /></Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <Field label="Last calibrated"><input style={input} type="date" value={f.last_calibrated_on || ''} onChange={e => setF({ ...f, last_calibrated_on: e.target.value, calibration_due_on: '' })} /></Field>
        <Field label="Due on" hint="Blank = last calibrated + frequency."><input style={input} type="date" value={f.calibration_due_on || ''} onChange={e => set('calibration_due_on', e.target.value)} /></Field>
        <Field label="Cal. certificate no."><input style={input} value={f.calibration_certificate_no} onChange={e => set('calibration_certificate_no', e.target.value)} /></Field>
      </div>
      <Field label="Calibration certificate (PDF / image)"><input type="file" accept=".pdf,image/*" onChange={e => setFile(e.target.files[0] || null)} /></Field>
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: 12 }}>
        <Field label="Remarks"><input style={input} value={f.remarks} onChange={e => set('remarks', e.target.value)} /></Field>
        <Field label="Status"><label style={{ display: 'block', padding: '8px 0', fontSize: 13 }}><input type="checkbox" checked={!!f.is_active} onChange={e => set('is_active', e.target.checked)} /> In use</label></Field>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button style={primaryBtn} disabled={busy || !f.code || !f.name} onClick={save}>Save</button></div>
    </Modal>
  )
}

function Settings({ isMgr }) {
  const [s, setS] = useState(null)
  const [toast, setToast] = useState(null)
  useEffect(() => { api.get('/quality/settings/').then(r => setS(r.data)).catch(e => setToast(errorText(e))) }, [])
  if (!s) return <div style={{ color: '#94a3b8' }}>{toast || 'Loading…'}</div>
  const set = (k, v) => setS({ ...s, [k]: v })
  const save = () => api.put('/quality/settings/', s).then(r => { setS(r.data); setToast('Settings saved') }).catch(e => setToast(errorText(e)))
  return (
    <div style={{ ...card, padding: 18, maxWidth: 820 }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <Field label="Final inspection of work-order output" hint="Goods received from production wait in quarantine until the lot is decided.">
        <select style={input} disabled={!isMgr} value={s.final_inspection} onChange={e => set('final_inspection', e.target.value)}>
          <option value="PLAN">Only items that have an active final inspection plan</option>
          <option value="ALL">Every item received from production</option>
          <option value="OFF">Off: output goes straight to stock</option>
        </select>
      </Field>
      <Field label="Certificate statement" hint="Printed above the signature on every certificate.">
        <textarea style={{ ...input, minHeight: 80 }} disabled={!isMgr} value={s.certificate_statement} onChange={e => set('certificate_statement', e.target.value)} />
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Authorised signatory"><input style={input} disabled={!isMgr} value={s.authorised_signatory} onChange={e => set('authorised_signatory', e.target.value)} /></Field>
        <Field label="Designation"><input style={input} disabled={!isMgr} value={s.signatory_designation} onChange={e => set('signatory_designation', e.target.value)} placeholder="QA Manager" /></Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
        <Field label="Calibration alert (days before due)"><input style={input} type="number" disabled={!isMgr} value={s.calibration_alert_days} onChange={e => set('calibration_alert_days', e.target.value)} /></Field>
        <Field label="Overdue gauges"><label style={{ display: 'block', padding: '8px 0', fontSize: 13 }}><input type="checkbox" disabled={!isMgr} checked={s.block_overdue_instruments} onChange={e => set('block_overdue_instruments', e.target.checked)} /> Block recording results with a gauge past its due date</label></Field>
      </div>
      {isMgr && <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button style={primaryBtn} onClick={save}>Save settings</button></div>}
      {!isMgr && <div style={{ fontSize: 12, color: '#64748b' }}>Only a manager can change these.</div>}
    </div>
  )
}
