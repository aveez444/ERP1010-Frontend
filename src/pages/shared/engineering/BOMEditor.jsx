// pages/shared/engineering/BOMEditor.jsx — create / view / edit one BOM revision with its routing and cost.
// Routes: /:role/engineering/boms/new[?item=<id>]  and  /:role/engineering/boms/:id
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { useAuth } from '../../../auth/AuthContext'
import {
  FONT, PRIMARY, BORDER, LABEL, money, errorText, input, th, td, primaryBtn, outlineBtn, dangerBtn, card,
  PageHeader, Modal, Field, ItemPicker, StatusPill,
} from './engUI'

const MODES = [['IN_HOUSE', 'In-house'], ['JOB_WORK', 'Job work'], ['EITHER', 'Either (default in-house)']]
const newLine = seq => ({ key: Math.random(), sequence: seq, component: null, quantity: '1', scrap_percent: '0', remarks: '' })
const newOp = seq => ({
  key: Math.random(), sequence: seq, name: '', process_type_id: '', mode: 'IN_HOUSE', work_centre_id: '',
  std_minutes_per_piece: '0', setup_minutes: '0', default_vendor_id: '', job_work_rate: '0', instructions: '',
})

export default function BOMEditor({ role = 'employee' }) {
  const { id } = useParams()
  const isNew = !id
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const canEdit = user?.role === 'manager'
  const base = `/${role}/engineering/boms`

  const [bom, setBom] = useState(null)
  const [item, setItem] = useState(null)
  const [quantity, setQuantity] = useState('1')
  const [remarks, setRemarks] = useState('')
  const [changeNote, setChangeNote] = useState('')
  const [lines, setLines] = useState([newLine(10)])
  const [ops, setOps] = useState([])
  const [cost, setCost] = useState(null)
  const [problems, setProblems] = useState([])
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)
  const [copyOpen, setCopyOpen] = useState(false)
  const [copyTarget, setCopyTarget] = useState(null)

  const [workCentres, setWorkCentres] = useState([])
  const [processTypes, setProcessTypes] = useState([])
  const [vendors, setVendors] = useState([])

  const editable = canEdit && (isNew || bom?.is_editable)

  // ── reference data
  useEffect(() => {
    api.get('/engineering/work-centres/', { params: { active: 'true' } }).then(r => setWorkCentres(r.data || [])).catch(() => {})
    api.get('/engineering/process-types/', { params: { active: 'true' } }).then(r => setProcessTypes(r.data || [])).catch(() => {})
    api.get('/vendors/', { params: { page_size: 200 } })
      .then(r => setVendors(r.data?.results || r.data || []))
      .catch(() => setVendors([]))
  }, [])

  // ── pre-select the item when opened from an item page (?item=<id>)
  useEffect(() => {
    const itemId = searchParams.get('item')
    if (isNew && itemId) {
      api.get(`/products/${itemId}/`).then(r => setItem(r.data)).catch(() => {})
    }
  }, [isNew, searchParams])

  const fillFrom = useCallback(data => {
    setBom(data)
    setItem({ id: data.item_id, part_no: data.part_no, name: data.item_name })
    setQuantity(String(data.quantity))
    setRemarks(data.remarks || '')
    setChangeNote(data.change_note || '')
    setLines(data.lines.length ? data.lines.map(l => ({
      key: l.id, sequence: l.sequence, quantity: String(l.quantity), scrap_percent: String(l.scrap_percent), remarks: l.remarks || '',
      component: { id: l.component_id, part_no: l.part_no, name: l.component_name, unit_symbol: l.unit_symbol },
    })) : [newLine(10)])
    setOps(data.operations.map(o => ({
      key: o.id, sequence: o.sequence, name: o.name, process_type_id: o.process_type_id || '', mode: o.mode,
      work_centre_id: o.work_centre_id || '', std_minutes_per_piece: String(o.std_minutes_per_piece),
      setup_minutes: String(o.setup_minutes), default_vendor_id: o.default_vendor_id || '',
      job_work_rate: String(o.job_work_rate), instructions: o.instructions || '',
    })))
    setDirty(false)
  }, [])

  const loadCost = useCallback(async bomId => {
    try {
      const r = await api.get(`/engineering/boms/${bomId}/cost/`)
      setCost(r.data)
    } catch (err) {
      setCost(null)
      setProblems([errorText(err)])
    }
  }, [])

  const load = useCallback(async () => {
    if (isNew) return
    try {
      const r = await api.get(`/engineering/boms/${id}/`)
      fillFrom(r.data)
      setProblems([])
      loadCost(id)
    } catch (err) {
      setToast(errorText(err))
    }
  }, [id, isNew, fillFrom, loadCost])

  useEffect(() => { load() }, [load])

  // ── edits
  const touch = () => setDirty(true)
  const setLine = (i, f, v) => { setLines(ls => ls.map((l, j) => (j === i ? { ...l, [f]: v } : l))); touch() }
  const setOp = (i, f, v) => { setOps(os => os.map((o, j) => (j === i ? { ...o, [f]: v } : o))); touch() }
  const nextSeq = list => (list.length ? Math.max(...list.map(x => Number(x.sequence) || 0)) + 10 : 10)

  const payload = () => ({
    item_id: item?.id,
    quantity,
    remarks,
    change_note: changeNote,
    lines: lines.filter(l => l.component).map(l => ({
      sequence: Number(l.sequence) || 10, component_id: l.component.id, quantity: l.quantity || '0',
      scrap_percent: l.scrap_percent || '0', remarks: l.remarks,
    })),
    operations: ops.map(o => ({
      sequence: Number(o.sequence) || 10, name: o.name, mode: o.mode,
      process_type_id: o.process_type_id || null,
      work_centre_id: o.mode === 'JOB_WORK' ? null : (o.work_centre_id || null),
      std_minutes_per_piece: o.mode === 'JOB_WORK' ? '0' : (o.std_minutes_per_piece || '0'),
      setup_minutes: o.setup_minutes || '0',
      default_vendor_id: o.default_vendor_id || null,
      job_work_rate: o.job_work_rate || '0',
      instructions: o.instructions,
    })),
  })

  const save = async () => {
    if (!item) { setToast('Choose the item this BOM makes.'); return null }
    setBusy(true)
    try {
      const r = isNew
        ? await api.post('/engineering/boms/', payload())
        : await api.put(`/engineering/boms/${id}/`, payload())
      setToast('BOM saved')
      setDirty(false)
      if (isNew) {
        navigate(`${base}/${r.data.id}`, { replace: true })
      } else {
        fillFrom(r.data)
        loadCost(id)
      }
      return r.data
    } catch (err) {
      setToast(errorText(err))
      return null
    } finally {
      setBusy(false)
    }
  }

  const activate = async () => {
    if (dirty) { setToast('Save your changes first.'); return }
    if (!window.confirm('Make this revision the active BOM? The current active revision (if any) becomes obsolete.')) return
    setBusy(true)
    try {
      const r = await api.post(`/engineering/boms/${id}/activate/`)
      setToast(r.data.message)
      setProblems([])
      fillFrom(r.data.bom)
      loadCost(id)
    } catch (err) {
      setProblems(err?.response?.data?.problems || [errorText(err)])
    } finally {
      setBusy(false)
    }
  }

  const check = async () => {
    try {
      const r = await api.get(`/engineering/boms/${id}/check/`)
      setProblems(r.data.problems)
      if (r.data.ok) setToast('Ready to activate — no problems found.')
    } catch (err) {
      setToast(errorText(err))
    }
  }

  const newRevision = async () => {
    const note = window.prompt('What will change in the new revision?', '')
    if (note === null) return
    setBusy(true)
    try {
      const r = await api.post(`/engineering/boms/${id}/new_revision/`, { change_note: note })
      navigate(`${base}/${r.data.id}`)
    } catch (err) {
      setToast(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const copyTo = async () => {
    if (!copyTarget) return
    setBusy(true)
    try {
      const r = await api.post(`/engineering/boms/${id}/copy_to/`, { item_id: copyTarget.id })
      setCopyOpen(false)
      navigate(`${base}/${r.data.id}`)
    } catch (err) {
      setToast(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm('Delete this draft BOM?')) return
    try {
      await api.delete(`/engineering/boms/${id}/`)
      navigate(base)
    } catch (err) {
      setToast(errorText(err))
    }
  }

  const costByLine = useMemo(() => {
    const m = {}
    ;(cost?.lines || []).forEach(l => { m[l.component_id] = l })
    return m
  }, [cost])

  const subcontractors = vendors

  // An editable box, or plain text when the BOM cannot be edited (active / obsolete revisions).
  const cell = (value, onChange, { type = 'text', minWidth = 70, align = 'left', step, placeholder, disabled = false } = {}) => (
    editable && !disabled
      ? <input style={{ ...input, minWidth, textAlign: align }} type={type} step={step} min={type === 'number' ? 0 : undefined}
          value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
      : <span style={{ display: 'block', textAlign: align, color: disabled && editable ? '#cbd5e1' : undefined }}>
          {value === '' || value === null || value === undefined ? '—' : (type === 'number' ? Number(value) : value)}
        </span>
  )
  const pick = (value, onChange, options, { minWidth = 120, disabled = false, empty = '—' } = {}) => (
    editable && !disabled
      ? <select style={{ ...input, minWidth }} value={value} onChange={e => onChange(e.target.value)}>
          <option value="">{empty}</option>
          {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      : <span>{options.find(([v]) => v === value)?.[1] || '—'}</span>
  )

  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <PageHeader
        title={isNew ? 'New BOM' : `${bom?.part_no || ''} · Rev ${bom?.revision ?? ''}`}
        subtitle={isNew ? 'A new BOM starts as a draft. Activate it when it is ready.' : bom?.item_name}
      >
        <button style={outlineBtn} onClick={() => navigate(base)}>Back</button>
        {!isNew && bom && <StatusPill status={bom.status} />}
        {editable && <button style={primaryBtn} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save draft'}</button>}
        {canEdit && !isNew && bom?.status === 'DRAFT' && (
          <>
            <button style={outlineBtn} disabled={busy} onClick={check}>Check</button>
            <button style={{ ...primaryBtn, background: '#15803d' }} disabled={busy} onClick={activate}>Activate</button>
            <button style={dangerBtn} disabled={busy} onClick={remove}>Delete</button>
          </>
        )}
        {canEdit && !isNew && bom && bom.status !== 'DRAFT' && (
          <button style={outlineBtn} disabled={busy} onClick={newRevision}>New revision</button>
        )}
        {canEdit && !isNew && bom && (
          <button style={outlineBtn} disabled={busy} onClick={() => { setCopyTarget(null); setCopyOpen(true) }}>Copy to item…</button>
        )}
      </PageHeader>

      {problems.length > 0 && (
        <div style={{ ...card, padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca' }}>
          <div style={{ fontWeight: 700, color: '#b91c1c', fontSize: 13, marginBottom: 4 }}>This BOM cannot be activated yet:</div>
          <ul style={{ margin: 0, paddingLeft: 18, color: '#991b1b', fontSize: 13 }}>
            {problems.map((p, i) => <li key={i}>{p}</li>)}
          </ul>
        </div>
      )}

      {/* Header fields */}
      <div style={{ ...card, padding: 20, display: 'grid', gridTemplateColumns: '2fr 1fr 2fr', gap: 16 }}>
        <Field label="Item made by this BOM *">
          <ItemPicker value={item} onChange={setItem} params={{ is_manufactured: true }} disabled={!isNew}
            placeholder="Search manufactured items…" />
        </Field>
        <Field label="BOM quantity" hint="Line quantities are for this many pieces">
          <input style={input} type="number" min="0" step="0.001" value={quantity} disabled={!editable}
            onChange={e => { setQuantity(e.target.value); touch() }} />
        </Field>
        <Field label="Change note">
          <input style={input} value={changeNote} disabled={!editable} placeholder="What changed in this revision"
            onChange={e => { setChangeNote(e.target.value); touch() }} />
        </Field>
      </div>

      {/* Components */}
      <div style={{ ...card, overflowX: editable ? 'visible' : 'auto' }}>
        <div style={{ padding: '14px 18px', borderBottom: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: 15, color: PRIMARY }}>Components</h3>
          {editable && <button style={outlineBtn} onClick={() => { setLines(ls => [...ls, newLine(nextSeq(ls))]); touch() }}>+ Add component</button>}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>Seq</th><th style={th}>Component</th>
              <th style={{ ...th, textAlign: 'right' }}>Qty</th><th style={th}>Unit</th>
              <th style={{ ...th, textAlign: 'right' }}>Scrap %</th><th style={th}>Remarks</th>
              <th style={{ ...th, width: 110, textAlign: 'right' }}>Unit cost</th>
              <th style={{ ...th, width: 120, textAlign: 'right' }}>Extended</th>
              {editable && <th style={{ ...th, width: 40 }} />}
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => {
              const c = l.component ? costByLine[l.component.id] : null
              return (
                <tr key={l.key}>
                  <td style={td}>{cell(l.sequence, v => setLine(i, 'sequence', v), { type: 'number', minWidth: 64 })}</td>
                  <td style={{ ...td, minWidth: 240, maxWidth: 420 }}>
                    {editable
                      ? <ItemPicker value={l.component} onChange={v => setLine(i, 'component', v)} />
                      : l.component && (
                        <div>
                          <div style={{ fontFamily: 'monospace', color: PRIMARY, fontWeight: 600 }}>{l.component.part_no}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>{l.component.name}</div>
                        </div>
                      )}
                  </td>
                  <td style={td}>{cell(l.quantity, v => setLine(i, 'quantity', v), { type: 'number', step: '0.0001', minWidth: 90, align: 'right' })}</td>
                  <td style={{ ...td, color: '#64748b' }}>{l.component?.unit_symbol || ''}</td>
                  <td style={td}>{cell(l.scrap_percent, v => setLine(i, 'scrap_percent', v), { type: 'number', step: '0.01', minWidth: 76, align: 'right' })}</td>
                  <td style={td}>{cell(l.remarks, v => setLine(i, 'remarks', v), { minWidth: 120 })}</td>
                  <td style={{ ...td, textAlign: 'right' }}>
                    {c ? money(c.unit_cost) : '—'}
                    {c && <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{c.source === 'BOM' ? 'from its BOM' : 'purchase'}</div>}
                  </td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{c ? money(c.extended_cost) : '—'}</td>
                  {editable && (
                    <td style={td}>
                      <button title="Remove" style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 18 }}
                        onClick={() => { setLines(ls => ls.filter((_, j) => j !== i)); touch() }}>×</button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Routing */}
      <div style={{ ...card, overflow: 'auto' }}>
        <div style={{ padding: '14px 18px', borderBottom: `1px solid ${BORDER}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: 15, color: PRIMARY }}>Routing (steps)</h3>
          {editable && <button style={outlineBtn} onClick={() => { setOps(os => [...os, newOp(nextSeq(os))]); touch() }}>+ Add step</button>}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={th}>Seq</th><th style={th}>Step</th><th style={th}>Process</th>
              <th style={th}>Mode</th><th style={th}>Work centre</th><th style={{ ...th, textAlign: 'right' }}>Min / pc</th>
              <th style={th}>Job worker</th><th style={{ ...th, textAlign: 'right' }}>Rate / pc</th>
              <th style={{ ...th, width: 100, textAlign: 'right' }}>Cost / pc</th>
              {editable && <th style={{ ...th, width: 40 }} />}
            </tr>
          </thead>
          <tbody>
            {ops.length === 0 ? (
              <tr><td colSpan={10} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 20 }}>No steps yet.</td></tr>
            ) : ops.map((o, i) => {
              const c = cost?.operations?.find(x => Number(x.sequence) === Number(o.sequence))
              const inHouse = o.mode !== 'JOB_WORK'
              const outside = o.mode !== 'IN_HOUSE'
              return (
                <tr key={o.key}>
                  <td style={td}>{cell(o.sequence, v => setOp(i, 'sequence', v), { type: 'number', minWidth: 64 })}</td>
                  <td style={{ ...td, minWidth: 170 }}>{cell(o.name, v => setOp(i, 'name', v), { minWidth: 160, placeholder: 'e.g. CNC facing' })}</td>
                  <td style={td}>{pick(o.process_type_id, v => setOp(i, 'process_type_id', v), processTypes.map(p => [p.id, p.name]))}</td>
                  <td style={td}>
                    {editable
                      ? <select style={{ ...input, minWidth: 130 }} value={o.mode} onChange={e => setOp(i, 'mode', e.target.value)}>
                          {MODES.map(([v, lbl]) => <option key={v} value={v}>{lbl}</option>)}
                        </select>
                      : MODES.find(([v]) => v === o.mode)?.[1]}
                  </td>
                  <td style={td}>{pick(o.work_centre_id, v => setOp(i, 'work_centre_id', v), workCentres.map(w => [w.id, w.code]), { minWidth: 110, disabled: !inHouse, empty: 'Choose…' })}</td>
                  <td style={td}>{cell(inHouse ? o.std_minutes_per_piece : '', v => setOp(i, 'std_minutes_per_piece', v), { type: 'number', step: '0.001', minWidth: 76, align: 'right', disabled: !inHouse })}</td>
                  <td style={td}>{pick(outside ? o.default_vendor_id : '', v => setOp(i, 'default_vendor_id', v), subcontractors.map(v => [v.id, v.name]), { minWidth: 150, disabled: !outside })}</td>
                  <td style={td}>{cell(outside ? o.job_work_rate : '', v => setOp(i, 'job_work_rate', v), { type: 'number', step: '0.01', minWidth: 80, align: 'right', disabled: !outside })}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{c ? money(c.cost_per_piece) : '—'}</td>
                  {editable && (
                    <td style={td}>
                      <button title="Remove" style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 18 }}
                        onClick={() => { setOps(os => os.filter((_, j) => j !== i)); touch() }}>×</button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Cost summary */}
      {!isNew && cost && (
        <div style={{ ...card, padding: 20 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, color: PRIMARY }}>
            Standard cost per piece {dirty && <span style={{ fontSize: 12, color: '#a16207', fontWeight: 500 }}>(save to update)</span>}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
            {[
              ['Material', cost.material], ['In-house', cost.in_house], ['Job work', cost.job_work],
              [`Overhead ${Number(cost.overhead_percent)}%`, cost.overhead], ['Total', cost.total],
            ].map(([label, v], i) => (
              <div key={label} style={{ padding: 12, borderRadius: 10, background: i === 4 ? PRIMARY : '#f8fafc' }}>
                <div style={{ fontSize: 11.5, color: i === 4 ? '#cbd5e1' : LABEL }}>{label}</div>
                <div style={{ fontSize: 17, fontWeight: 700, color: i === 4 ? '#fff' : PRIMARY }}>{money(v)}</div>
              </div>
            ))}
          </div>
          {bom?.status !== 'ACTIVE' && (
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 8 }}>
              Preview only: the item's standard cost changes when this revision is activated.
            </div>
          )}
        </div>
      )}

      <div style={{ ...card, padding: 20 }}>
        <Field label="Remarks">
          <textarea style={{ ...input, minHeight: 60 }} value={remarks} disabled={!editable} onChange={e => { setRemarks(e.target.value); touch() }} />
        </Field>
        {!isNew && bom && (
          <div style={{ fontSize: 12, color: '#94a3b8' }}>
            Created by {bom.created_by_name || '—'}
            {bom.activated_at && ` · Activated by ${bom.activated_by_name || '—'} on ${new Date(bom.activated_at).toLocaleDateString('en-IN')}`}
          </div>
        )}
      </div>

      {copyOpen && (
        <Modal title="Copy this BOM to another item" onClose={() => setCopyOpen(false)} width={520}>
          <p style={{ fontSize: 13, color: '#475569', marginTop: 0 }}>
            Creates a new draft BOM for the chosen item with the same components and steps. Useful for variants (SW / flanged, IBR / non-IBR).
          </p>
          <Field label="Target item (manufactured)">
            <ItemPicker value={copyTarget} onChange={setCopyTarget} params={{ is_manufactured: true }} />
          </Field>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button style={outlineBtn} onClick={() => setCopyOpen(false)}>Cancel</button>
            <button style={primaryBtn} disabled={!copyTarget || busy} onClick={copyTo}>Copy</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
