// pages/shared/finance/SettingsP3.jsx
// Finance Settings tabs added in Phase 3: Branches & GSTINs, Analysis tags, Phone & group access.
// (Sign-in security is not here in the ERP build: the ERP's own login handles sign-in.)
import { useCallback, useEffect, useState } from 'react'
import { INDIAN_STATES } from '../../../constants/indianStates'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtDateTime, ic } from './financeCore'
import { Alert, Card, EmptyState, Field, Grid, Icon, Modal, Spinner } from './financeUI'
import { Pill } from './p2UI'

const blankBranch = { code: '', name: '', gstin: '', state: '', address_line1: '', address_line2: '', city: '', pincode: '', phone: '', email: '', own_series: true, is_active: true }

/* ─────────────── Branches & GSTINs ─────────────── */
export function Branches({ canEdit, toast }) {
  const [rows, setRows] = useState(null)
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => financeApi.branches().then(setRows).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const set = (k, v) => setEdit(e => ({ ...e, [k]: v }))
  const save = async () => {
    setBusy(true)
    try {
      const { id, voucher_count, ...payload } = edit // eslint-disable-line no-unused-vars
      await financeApi.saveBranch(id, payload)
      toast(id ? 'Branch updated' : 'Branch added')
      setEdit(null)
      load()
    } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  if (!rows) return <Spinner />
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Alert tone="info" title="How branches work">
        Vouchers without a branch belong to the head office (the GSTIN in Company details). A branch with its <b>own GSTIN</b> gets its own GST returns,
        e-invoices and invoice numbers (e.g. SALBLR/2627/0001). Reports can be run for one branch at a time.
      </Alert>
      <Card title="Branches" padded={false} actions={canEdit && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setEdit({ ...blankBranch })}><Icon d={ic.plus} size={14} /> Add branch</button>}>
        {rows.length === 0 ? <EmptyState title="Only the head office so far" message="Add a branch when you open another office, plant or warehouse — especially one in another state with its own GSTIN." /> : (
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr><th>Code</th><th>Name</th><th>GSTIN</th><th>State</th><th>Own numbers</th><th style={{ textAlign: 'right' }}>Vouchers</th><th /></tr></thead>
              <tbody>{rows.map(b => (
                <tr key={b.id} className="fin-row">
                  <td><b>{b.code}</b></td><td>{b.name} {!b.is_active && <Pill>off</Pill>}</td>
                  <td style={{ fontSize: 12.5 }}>{b.gstin || <span style={{ color: MUTED }}>uses head-office GSTIN</span>}</td>
                  <td>{b.state}</td><td>{b.own_series ? 'Yes' : 'No'}</td><td className="fin-num">{b.voucher_count}</td>
                  <td>{canEdit && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setEdit({ ...b })}><Icon d={ic.edit} size={14} /> Edit</button>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
      <Modal open={!!edit} title={edit?.id ? `Edit ${edit.name}` : 'Add a branch'} onClose={() => setEdit(null)} width={640}
        footer={<><button className="fin-btn fin-btn-outline" onClick={() => setEdit(null)}>Cancel</button>
          <button className="fin-btn fin-btn-primary" disabled={busy || !edit?.code || !edit?.name} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></>}>
        {edit && (
          <Grid min={180}>
            <Field label="Code (2–3 letters)" required hint="Printed in voucher numbers"><input className="fin-input" maxLength={3} value={edit.code} onChange={e => set('code', e.target.value.toUpperCase())} /></Field>
            <Field label="Name" required><input className="fin-input" value={edit.name} onChange={e => set('name', e.target.value)} /></Field>
            <Field label="GSTIN" hint="Blank = this branch files under the head-office GSTIN"><input className="fin-input" maxLength={15} value={edit.gstin} onChange={e => set('gstin', e.target.value.toUpperCase())} /></Field>
            <Field label="State">
              <select className="fin-input" value={edit.state} onChange={e => set('state', e.target.value)}>
                <option value="">From the GSTIN</option>{INDIAN_STATES.map(s => <option key={s.code} value={s.name}>{s.name}</option>)}
              </select>
            </Field>
            <Field label="Address line 1"><input className="fin-input" value={edit.address_line1} onChange={e => set('address_line1', e.target.value)} /></Field>
            <Field label="Address line 2"><input className="fin-input" value={edit.address_line2} onChange={e => set('address_line2', e.target.value)} /></Field>
            <Field label="City"><input className="fin-input" value={edit.city} onChange={e => set('city', e.target.value)} /></Field>
            <Field label="PIN code"><input className="fin-input" inputMode="numeric" maxLength={6} value={edit.pincode} onChange={e => set('pincode', e.target.value.replace(/\D/g, ''))} /></Field>
            <Field label="Phone"><input className="fin-input" value={edit.phone} onChange={e => set('phone', e.target.value)} /></Field>
            <Field label="E-mail"><input className="fin-input" type="email" value={edit.email} onChange={e => set('email', e.target.value)} /></Field>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={edit.own_series} onChange={e => set('own_series', e.target.checked)} /> Own voucher numbers</label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={edit.is_active} onChange={e => set('is_active', e.target.checked)} /> Active</label>
          </Grid>
        )}
      </Modal>
    </div>
  )
}

/* ─────────────── Analysis tags (dimensions) ─────────────── */
const NATURES = [['EXPENSE', 'Expense lines'], ['INCOME', 'Income lines'], ['ASSET', 'Asset lines'], ['LIABILITY', 'Liability lines']]

export function Tags({ canEdit, toast }) {
  const [dims, setDims] = useState(null)
  const [newDim, setNewDim] = useState('')
  const [newValue, setNewValue] = useState({})
  const load = useCallback(() => financeApi.dimensions().then(setDims).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const run = async (fn, msg) => { try { await fn(); if (msg) toast(msg); load() } catch (e) { toast(apiError(e).message, 'error') } }
  if (!dims) return <Spinner />
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Alert tone="info" title="Tag every entry the way you want to report">
        Make a tag type such as <b>Department</b>, <b>Project</b> or <b>Plant</b> and list its values. The voucher screen then lets you tag a whole voucher (or one line),
        and Reports → Profit &amp; Loss by tag shows one column per value. Cost centres keep working as before.
      </Alert>
      {canEdit && (
        <Card title="Add a tag type">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="fin-input" style={{ maxWidth: 280 }} placeholder="e.g. Department" value={newDim} onChange={e => setNewDim(e.target.value)} />
            <button className="fin-btn fin-btn-primary" disabled={!newDim.trim()} onClick={() => run(() => financeApi.saveDimension(null, { name: newDim.trim() }), 'Tag type added').then(() => setNewDim(''))}>
              <Icon d={ic.plus} size={14} /> Add</button>
          </div>
        </Card>
      )}
      {dims.length === 0 && <Card><EmptyState title="No tag types yet" message="Add Department or Project above to start tagging entries." /></Card>}
      {dims.map(d => (
        <Card key={d.id} title={d.name} subtitle={d.required_for.length ? `Required on ${d.required_for.map(n => n.toLowerCase()).join(' and ')} lines` : 'Optional'}
          actions={canEdit && <button className="fin-btn fin-btn-danger fin-btn-sm" onClick={() => window.confirm(`Delete the tag type ${d.name}?`) && run(() => financeApi.deleteDimension(d.id), 'Deleted')}>
            <Icon d={ic.trash} size={14} /> Delete</button>}>
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13 }}>
              <span style={{ color: MUTED }}>Must be filled on:</span>
              {NATURES.map(([k, label]) => (
                <label key={k} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="checkbox" disabled={!canEdit} checked={d.required_for.includes(k)}
                    onChange={e => run(() => financeApi.saveDimension(d.id, { required_for: e.target.checked ? [...d.required_for, k] : d.required_for.filter(x => x !== k) }))} />
                  {label}
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {d.values.map(v => (
                <span key={v.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: `1px solid ${BORDER}`, borderRadius: 20, padding: '4px 6px 4px 12px', fontSize: 13, background: v.is_active ? '#fff' : '#f1f5f9' }}>
                  {v.name}
                  {canEdit && <button className="fin-btn fin-btn-ghost" style={{ padding: 2 }} aria-label={`Remove ${v.name}`}
                    onClick={() => run(() => financeApi.deleteDimensionValue(v.id).catch(err => {
                      if (window.confirm(`${apiError(err).message}\n\nSwitch "${v.name}" off instead?`)) return financeApi.saveDimensionValue(v.id, { is_active: false })
                      throw err
                    }))}><Icon d={ic.x} size={12} /></button>}
                </span>
              ))}
              {d.values.length === 0 && <span style={{ fontSize: 13, color: MUTED }}>No values yet.</span>}
            </div>
            {canEdit && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input className="fin-input" style={{ maxWidth: 260 }} placeholder={`New ${d.name.toLowerCase()} (e.g. Sales)`} value={newValue[d.id] || ''}
                  onChange={e => setNewValue(n => ({ ...n, [d.id]: e.target.value }))}
                  onKeyDown={e => { if (e.key === 'Enter' && (newValue[d.id] || '').trim()) e.currentTarget.nextSibling.click() }} />
                <button className="fin-btn fin-btn-outline" disabled={!(newValue[d.id] || '').trim()}
                  onClick={() => run(() => financeApi.saveDimensionValue(null, { dimension: d.id, name: newValue[d.id].trim() })).then(() => setNewValue(n => ({ ...n, [d.id]: '' })))}>
                  <Icon d={ic.plus} size={14} /> Add value</button>
              </div>
            )}
          </div>
        </Card>
      ))}
    </div>
  )
}

export function PhoneAndGroup({ canEdit, toast }) {
  const [link, setLink] = useState(null)
  const [group, setGroup] = useState(null)
  const [code, setCode] = useState('')
  useEffect(() => {
    financeApi.mobileLink().then(setLink).catch(() => setLink({}))
    if (canEdit) financeApi.groupLinkCode().then(setGroup).catch(() => setGroup({ member_of: [] }))
  }, [canEdit])
  const make = async () => { try { setCode((await financeApi.makeGroupLinkCode()).code) } catch (e) { toast(apiError(e).message, 'error') } }
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title="Use it on your phone" subtitle="Approve vouchers, scan bills with the camera, check cash and ask questions">
        {!link ? <Spinner /> : (
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            {link.qr && <img src={link.qr} alt="QR code with the phone address" style={{ width: 160, height: 160, border: `1px solid ${BORDER}`, borderRadius: 10 }} />}
            <div style={{ fontSize: 13.5, lineHeight: 1.6, flex: '1 1 280px', minWidth: 0 }}>
              {link.public_url ? <p style={{ margin: 0 }}>Open <b>{link.public_url}</b> on the phone.</p>
                : link.lan_url ? <p style={{ margin: 0 }}>On the same Wi-Fi, scan this code or open <b>{link.lan_url}</b> on the phone.</p>
                  : <p style={{ margin: 0 }}>Open the ERP's web address on the phone, sign in, and go to <b>Finance → Phone home</b> (…/finance/m).</p>}
              <p style={{ margin: '8px 0 0', color: MUTED }}>Then use the browser's <b>Add to Home screen</b> — it opens like an app, with Home, Approve, Scan bill and Ask at the bottom.</p>
            </div>
          </div>
        )}
      </Card>
      {canEdit && (
        <Card title="Join a group (consolidation)" subtitle="For a subsidiary: let the parent company include these books in its group accounts">
          <div style={{ display: 'grid', gap: 10 }}>
            {group?.member_of?.length > 0 && <Alert tone="success">This company is in {group.member_of.map(m => `${m.group} of ${m.parent} (${m.ownership_pct}%)`).join(', ')}.</Alert>}
            <p style={{ fontSize: 13, margin: 0, color: '#334155' }}>Make a one-time link code and give it to the parent company's finance team. It works once and expires in 7 days. The parent can then read these books for group reports — nothing here can be changed by them.</p>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="fin-btn fin-btn-outline" onClick={make}>Make a link code</button>
              {code && <code style={{ fontSize: 18, fontWeight: 800, letterSpacing: 2, color: PRIMARY }}>{code}</code>}
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
