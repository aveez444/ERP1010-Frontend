// pages/shared/quality/PlanEditor.jsx — one inspection plan with its characteristics.
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, dangerBtn, errorText, input, outlineBtn, primaryBtn, td, th, Field, ItemPicker, Modal, PageHeader } from '../engineering/engUI'
import { KIND_LABEL, STAGES } from './qc'
import { CharFields } from './LotDetail'

const BLANK_CHAR = { name: '', kind: 'MEASURE', unit: 'mm', nominal: '', lower_limit: '', upper_limit: '', test_pressure: '', hold_seconds: '', test_medium: 'Water', method: '', is_critical: true, on_certificate: true }

function requirement(c) {
  if (c.kind === 'MEASURE') {
    const lo = c.lower_limit === '' || c.lower_limit === null ? null : c.lower_limit
    const hi = c.upper_limit === '' || c.upper_limit === null ? null : c.upper_limit
    const nom = c.nominal === '' || c.nominal === null ? '' : `${c.nominal} `
    if (lo !== null && hi !== null) return `${nom}(${lo} – ${hi}) ${c.unit || ''}`
    if (lo !== null) return `min ${lo} ${c.unit || ''}`
    if (hi !== null) return `max ${hi} ${c.unit || ''}`
    return ''
  }
  if (c.kind === 'PRESSURE') return `${c.test_pressure} bar, ${c.hold_seconds || 0} s, ${c.test_medium || ''}, no leakage`
  if (c.kind === 'ATTRIBUTE') return c.method || 'No defects'
  return c.method || ''
}

export default function PlanEditor({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isNew = !id
  const canEdit = role === 'manager'
  const [p, setP] = useState(isNew ? { item: null, stage: 'FINAL', is_active: true, sampling: 'ALL', sample_value: '', standard_ref: '', notes: '', characteristics: [] } : null)
  const [editing, setEditing] = useState(null)   // index or 'new'
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (isNew) return
    api.get(`/quality/plans/${id}/`).then(r => setP({ ...r.data, item: { id: r.data.item, part_no: r.data.part_no, name: r.data.item_name } })).catch(e => setToast(errorText(e)))
  }, [id, isNew])
  if (!p) return <div style={{ fontFamily: FONT, padding: 20, color: '#94a3b8' }}>{toast || 'Loading…'}</div>
  const set = (k, v) => setP({ ...p, [k]: v })
  const save = () => {
    setBusy(true)
    const clean = c => Object.fromEntries(Object.entries(c).filter(([k]) => !['id', 'requirement'].includes(k)).map(([k, v]) => [k, v === '' ? null : v]))
    const body = { ...p, item: p.item?.id, sample_value: p.sample_value === '' ? null : p.sample_value, characteristics: p.characteristics.map((c, i) => ({ ...clean(c), sequence: (i + 1) * 10 })) }
    delete body.lot_count
    const req = isNew ? api.post('/quality/plans/', body) : api.put(`/quality/plans/${id}/`, body)
    req.then(r => {
      setToast('Plan saved')
      if (isNew) navigate(`/${role}/quality/plans/${r.data.id}`, { replace: true })
      else setP({ ...r.data, item: p.item })
    }).catch(e => setToast(errorText(e))).finally(() => setBusy(false))
  }
  const move = (i, d) => {
    const cs = [...p.characteristics]; const j = i + d
    if (j < 0 || j >= cs.length) return
    ;[cs[i], cs[j]] = [cs[j], cs[i]]; set('characteristics', cs)
  }
  const putChar = c => {
    const cs = [...p.characteristics]
    if (editing === 'new') cs.push(c); else cs[editing] = c
    set('characteristics', cs); setEditing(null)
  }

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title={isNew ? 'New inspection plan' : `Inspection plan — ${p.item?.part_no} rev ${p.revision}`}
        subtitle={isNew ? 'One active plan per item and stage.' : `${p.lot_count} lot(s) used this plan. Lots keep their own copy of the checks; changing a used plan raises its revision.`}>
        <button style={outlineBtn} onClick={() => navigate(`/${role}/quality/plans`)}>Back</button>
        {canEdit && <button style={primaryBtn} disabled={busy || !p.item} onClick={save}>Save plan</button>}
      </PageHeader>
      <div style={{ ...card, padding: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 12 }}>
          <Field label="Item">{isNew ? <ItemPicker value={p.item} onChange={v => set('item', v)} params={{ sellable: 'all' }} />
            : <div style={{ padding: '8px 0' }}><b style={{ fontFamily: 'monospace' }}>{p.item?.part_no}</b> {p.item?.name}</div>}</Field>
          <Field label="Stage"><select style={input} disabled={!canEdit} value={p.stage} onChange={e => set('stage', e.target.value)}>{STAGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Sampling"><select style={input} disabled={!canEdit} value={p.sampling} onChange={e => set('sampling', e.target.value)}>
            <option value="ALL">Every piece (100%)</option><option value="FIXED">Fixed pieces per lot</option><option value="PERCENT">Percent of lot</option></select></Field>
          <Field label={p.sampling === 'PERCENT' ? 'Percent' : 'Pieces'}><input style={input} type="number" disabled={!canEdit || p.sampling === 'ALL'} value={p.sample_value ?? ''} onChange={e => set('sample_value', e.target.value)} /></Field>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr', gap: 12 }}>
          <Field label="Standard / specification" hint="Printed on certificates, e.g. API 598, ASME B16.34, customer drawing."><input style={input} disabled={!canEdit} value={p.standard_ref} onChange={e => set('standard_ref', e.target.value)} /></Field>
          <Field label="Notes"><input style={input} disabled={!canEdit} value={p.notes} onChange={e => set('notes', e.target.value)} /></Field>
          <Field label="Status"><label style={{ display: 'block', padding: '8px 0', fontSize: 13 }}><input type="checkbox" disabled={!canEdit} checked={p.is_active} onChange={e => set('is_active', e.target.checked)} /> Active</label></Field>
        </div>
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <div style={{ padding: '12px 16px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, color: PRIMARY }}>Checks</span>
          {canEdit && <button style={{ ...outlineBtn, padding: '5px 12px' }} onClick={() => setEditing('new')}>+ Add check</button>}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>#</th><th style={th}>Check</th><th style={th}>Type</th><th style={th}>Requirement</th><th style={th}>Method</th><th style={th}>Critical</th><th style={th}>On cert.</th>{canEdit && <th style={th}></th>}</tr></thead>
          <tbody>
            {p.characteristics.length === 0 ? <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>No checks yet.</td></tr>
              : p.characteristics.map((c, i) => (
                <tr key={i}>
                  <td style={td}>{(i + 1) * 10}</td><td style={td}><b>{c.name}</b></td><td style={td}>{KIND_LABEL[c.kind]}</td>
                  <td style={{ ...td, fontSize: 12.5 }}>{requirement(c)}</td><td style={{ ...td, fontSize: 12.5 }}>{c.method || '—'}</td>
                  <td style={td}>{c.is_critical ? 'Yes' : '—'}</td><td style={td}>{c.on_certificate ? 'Yes' : '—'}</td>
                  {canEdit && <td style={{ ...td, whiteSpace: 'nowrap' }}>
                    <button style={{ ...outlineBtn, padding: '3px 8px' }} onClick={() => move(i, -1)}>↑</button>{' '}
                    <button style={{ ...outlineBtn, padding: '3px 8px' }} onClick={() => move(i, 1)}>↓</button>{' '}
                    <button style={{ ...outlineBtn, padding: '3px 10px' }} onClick={() => setEditing(i)}>Edit</button>{' '}
                    <button style={{ ...dangerBtn, padding: '3px 10px' }} onClick={() => set('characteristics', p.characteristics.filter((_, j) => j !== i))}>Remove</button>
                  </td>}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {editing !== null && <CharModal init={editing === 'new' ? BLANK_CHAR : p.characteristics[editing]} onClose={() => setEditing(null)} onDone={putChar} />}
    </div>
  )
}

function CharModal({ init, onClose, onDone }) {
  const [f, setF] = useState(init)
  return (
    <Modal title={init.name ? `Check — ${init.name}` : 'New check'} onClose={onClose}>
      <CharFields f={f} setF={setF} />
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button style={primaryBtn} disabled={!f.name} onClick={() => onDone(f)}>Done</button></div>
    </Modal>
  )
}
