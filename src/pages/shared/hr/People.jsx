// pages/shared/hr/People.jsx — Employee directory, org chart and organisation setup (departments, designations,
// grades, locations with geofence, shifts).
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PRIMARY, download, fmtDate, hr, inr, run, useHr, useLoad } from './hrCore'
import MapView from './MapView'
import { Avatar, Badge, Card, Check, Empty, Field, Grid, Icon, Input, Modal, Page, PageBanner, Pill, Select, Spinner, Table, Tabs, Textarea } from './hrUI'
import { ic } from './hrIcons'

export function Employees() {
  const { base, can, lookups, reloadLookups } = useHr()
  const navigate = useNavigate()
  const [loginsOpen, setLoginsOpen] = useState(false)
  const [f, setF] = useState({ q: '', department: '', location: '', work_mode: '', status: 'current' })
  const [view, setView] = useState(() => localStorage.getItem('hr_people_view') || 'cards')
  const { data, loading, reload } = useLoad(() => hr.get('employees/', f), [JSON.stringify(f)])
  const set = k => v => setF(x => ({ ...x, [k]: v }))
  useEffect(() => { try { localStorage.setItem('hr_people_view', view) } catch { /* ignore */ } }, [view])
  return (
    <Page>
      <PageBanner title="Employee directory" compact subtitle={data ? `${data.length} people` : 'Loading…'}
        actions={<>
          {can('employee.view_all') && <button className="hr-btn hr-btn-glass" onClick={() => download(`employees/export/?${new URLSearchParams(f)}`, 'employees.xlsx')}><Icon d={ic.download} />Excel</button>}
          {can('employee.manage') && <button className="hr-btn hr-btn-glass" onClick={() => setLoginsOpen(true)}><Icon d={ic.user} />ERP logins</button>}
          {can('employee.manage') && <button className="hr-btn hr-btn-white" onClick={() => navigate(`${base}/people/new`)}><Icon d={ic.plus} />Add employee</button>}
        </>} />
      <ErpLoginsModal open={loginsOpen} onClose={() => setLoginsOpen(false)} onDone={() => { reload(); reloadLookups() }} onOpen={id => navigate(`${base}/people/${id}`)} />
      <Card padded={false}>
        <div style={{ padding: 12, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 340 }}>
            <span style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }}><Icon d={ic.search} size={15} /></span>
            <input className="hr-input" style={{ paddingLeft: 32 }} placeholder="Name, code, e-mail, phone, designation…" value={f.q} onChange={e => set('q')(e.target.value)} />
          </div>
          <Select style={{ maxWidth: 200 }} value={f.department} onChange={set('department')} placeholder="All departments" options={lookups?.departments || []} />
          <Select style={{ maxWidth: 200 }} value={f.location} onChange={set('location')} placeholder="All locations" options={lookups?.locations || []} />
          <Select style={{ maxWidth: 170 }} value={f.work_mode} onChange={set('work_mode')} placeholder="Any work mode" options={lookups?.choices?.work_mode || []} />
          <Select style={{ maxWidth: 170 }} value={f.status} onChange={set('status')} options={[['current', 'Current staff'], ['ACTIVE', 'Active'], ['ON_NOTICE', 'On notice'], ['ONBOARDING', 'Joining soon'], ['SEPARATED', 'Left'], ['all', 'Everyone']]} />
          <span style={{ flex: 1 }} />
          <div style={{ display: 'flex', gap: 6 }}>
            <button className={`hr-chip ${view === 'cards' ? 'hr-chip-on' : ''}`} onClick={() => setView('cards')}>Cards</button>
            <button className={`hr-chip ${view === 'table' ? 'hr-chip-on' : ''}`} onClick={() => setView('table')}>Table</button>
          </div>
        </div>
        {loading && !data ? <Spinner /> : view === 'table' ? (
          <Table rows={data} onRow={r => navigate(`${base}/people/${r.id}`)} empty="Nobody matches." columns={[
            { key: 'name', label: 'Employee', render: r => <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Avatar name={r.full_name} photo={r.photo_url} size={30} /><span><b>{r.full_name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{r.employee_code}</span></span></span> },
            { key: 'designation_name', label: 'Designation' }, { key: 'department_name', label: 'Department' }, { key: 'location_name', label: 'Location' },
            { key: 'manager_name', label: 'Manager' }, { key: 'mode', label: 'Work mode', render: r => r.work_mode_label },
            { key: 'doj', label: 'Joined', nowrap: true, render: r => fmtDate(r.date_of_joining) },
            { key: 'status', label: 'Status', render: r => <Badge status={r.status} label={r.status_label} small /> },
          ]} />
        ) : (
          <div style={{ padding: 14 }}>
            {data?.length === 0 && <Empty title="Nobody matches" message="Try clearing the filters." />}
            <Grid min={250} gap={12}>
              {data?.map(e => (
                <div key={e.id} onClick={() => navigate(`${base}/people/${e.id}`)} className="hr-card-hover"
                  style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, cursor: 'pointer', background: '#fff', display: 'flex', gap: 12 }}>
                  <Avatar name={e.full_name} photo={e.photo_url} size={46} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.full_name}</div>
                    <div style={{ fontSize: 12.5, color: '#475569' }}>{e.designation_name}</div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{e.department_name}{e.location_name ? ` · ${e.location_name.split(' — ')[0]}` : ''}</div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      {e.status !== 'ACTIVE' && <Badge status={e.status} label={e.status_label} small />}
                      {e.work_mode === 'FIELD' && <Pill color="#7B1FA2" bg="#faf5ff">Field</Pill>}
                      {e.employment_type === 'PROBATION' && <Pill color="#b54708" bg="#fffaeb">Probation</Pill>}
                      <Pill>{e.employee_code}</Pill>
                    </div>
                  </div>
                </div>
              ))}
            </Grid>
          </div>
        )}
      </Card>
    </Page>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
function OrgNode({ n, depth, open, toggle, go }) {
  const isOpen = open[n.id] ?? depth < 2
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div onClick={() => go(n.id)} className="hr-card-hover" style={{ background: '#fff', border: '1px solid #e2e8f0', borderTop: `3px solid ${n.work_mode === 'FIELD' ? '#7B1FA2' : PRIMARY}`,
        borderRadius: 12, padding: '10px 12px', width: 200, textAlign: 'center', cursor: 'pointer', boxShadow: '0 2px 6px rgba(15,23,42,.06)' }}>
        <Avatar name={n.name} photo={n.photo} size={40} />
        <div style={{ fontWeight: 700, fontSize: 13, marginTop: 6, color: '#0f172a' }}>{n.name}</div>
        <div style={{ fontSize: 11.5, color: '#475569' }}>{n.designation}</div>
        <div style={{ fontSize: 11, color: '#94a3b8' }}>{n.department}</div>
        {n.children.length > 0 && (
          <button type="button" onClick={e => { e.stopPropagation(); toggle(n.id, !isOpen) }} style={{ marginTop: 6, border: '1px solid #e2e8f0', background: '#f8fafc', borderRadius: 12, fontSize: 11, padding: '2px 9px', cursor: 'pointer', color: '#334155' }}>
            {isOpen ? '−' : '+'} {n.children.length} direct · {n.team} total
          </button>
        )}
      </div>
      {isOpen && n.children.length > 0 && (
        <>
          <div style={{ width: 2, height: 16, background: '#cbd5e1' }} />
          <div style={{ display: 'flex', gap: 14, position: 'relative', paddingTop: 16 }}>
            {n.children.length > 1 && <div style={{ position: 'absolute', top: 0, left: 100, right: 100, height: 2, background: '#cbd5e1' }} />}
            {n.children.map(c => (
              <div key={c.id} style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', top: -16, left: '50%', width: 2, height: 16, background: '#cbd5e1' }} />
                <OrgNode n={c} depth={depth + 1} open={open} toggle={toggle} go={go} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/** Drag with the mouse to move around a big scrollable area (clicks on cards still work: a click is a drag under 4 px). */
function useDragScroll() {
  const ref = useRef(null)
  const drag = useRef(null)
  const handlers = {
    onMouseDown: e => {
      if (e.button !== 0 || !ref.current) return
      drag.current = { x: e.clientX, y: e.clientY, left: ref.current.scrollLeft, top: ref.current.scrollTop, moved: false }
    },
    onMouseMove: e => {
      const d = drag.current
      if (!d || !ref.current) return
      const dx = e.clientX - d.x
      const dy = e.clientY - d.y
      if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4) return
      d.moved = true
      ref.current.style.cursor = 'grabbing'
      ref.current.scrollLeft = d.left - dx
      ref.current.scrollTop = d.top - dy
    },
    onMouseUp: e => end(e),
    onMouseLeave: e => end(e),
  }
  function end(e) {
    const d = drag.current
    drag.current = null
    if (ref.current) ref.current.style.cursor = 'grab'
    if (d?.moved && e?.type === 'mouseup') {
      // swallow the click that follows a drag, so dragging over a card does not open it
      const stop = ev => { ev.stopPropagation(); ev.preventDefault() }
      window.addEventListener('click', stop, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0)
    }
  }
  return [ref, handlers]
}

export function OrgChart() {
  const { base } = useHr()
  const navigate = useNavigate()
  const { data, loading } = useLoad(() => hr.get('org-chart/'), [])
  const [open, setOpen] = useState({})
  const [zoom, setZoom] = useState(1)
  const toggle = (id, v) => setOpen(o => ({ ...o, [id]: v }))
  const [panRef, panHandlers] = useDragScroll()
  // open centred on the top of the chart (the chart is usually much wider than the screen)
  useEffect(() => {
    const el = panRef.current
    if (!loading && el) el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2)
  }, [loading, panRef])
  return (
    <Page wide>
      <PageBanner title="Org chart" compact subtitle="Who reports to whom. Click a card to open the profile; purple = field staff."
        actions={<>
          <button className="hr-btn hr-btn-glass" onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}>−</button>
          <button className="hr-btn hr-btn-glass" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
          <button className="hr-btn hr-btn-glass" onClick={() => setZoom(z => Math.min(1.4, z + 0.1))}>+</button>
        </>} />
      {loading ? <Spinner /> : (
        <Card padded={false}>
          <p style={{ fontSize: 12, color: '#64748b', padding: '10px 16px 0' }}>Scroll, or drag the chart with the mouse, to see all of it.</p>
          {/* Scrolls both ways; the chart is centred only while it fits (a centred wider chart could not be scrolled to its left
              edge), and zoom uses CSS zoom so the scroll area grows and shrinks with the chart. */}
          <div ref={panRef} {...panHandlers}
            style={{ overflow: 'auto', maxHeight: 'calc(100vh - 290px)', minHeight: 320, padding: '14px 16px 30px', cursor: 'grab', userSelect: 'none' }}>
            <div style={{ display: 'flex', gap: 30, justifyContent: 'center', width: 'max-content', minWidth: '100%', zoom }}>
              {(data || []).map(r => <OrgNode key={r.id} n={r} depth={0} open={open} toggle={toggle} go={id => navigate(`${base}/people/${id}`)} />)}
            </div>
          </div>
        </Card>
      )}
    </Page>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
const MASTERS = {
  departments: { label: 'Departments', fields: [['name', 'Name'], ['code', 'Code'], ['parent', 'Parent department', 'department'], ['head', 'Head', 'employee'], ['cost_center', 'Cost centre'], ['is_active', 'Active', 'bool']],
    cols: [['name', 'Name'], ['code', 'Code'], ['head_name', 'Head'], ['headcount', 'People'], ['cost_center', 'Cost centre']] },
  designations: { label: 'Designations', fields: [['name', 'Name'], ['level', 'Level (1 = top)', 'number'], ['department', 'Department', 'department'], ['job_description', 'Job description', 'text'], ['is_active', 'Active', 'bool']],
    cols: [['name', 'Name'], ['level', 'Level'], ['department_name', 'Department']] },
  grades: { label: 'Grades & pay bands', fields: [['code', 'Code'], ['name', 'Name'], ['min_ctc', 'Minimum CTC (₹/yr)', 'number'], ['max_ctc', 'Maximum CTC (₹/yr)', 'number'], ['notice_days', 'Notice period (days)', 'number'], ['order', 'Order', 'number']],
    cols: [['code', 'Code'], ['name', 'Name'], ['band', 'Pay band'], ['notice_days', 'Notice (days)']] },
  locations: { label: 'Offices & geofences', fields: [['name', 'Name'], ['code', 'Code'], ['address', 'Address', 'text'], ['city', 'City'], ['state', 'State (for PT)', 'state'], ['latitude', 'Latitude'], ['longitude', 'Longitude'], ['radius_m', 'Geofence radius (m)', 'number'], ['is_active', 'Active', 'bool']],
    cols: [['name', 'Name'], ['city', 'City'], ['state', 'State'], ['geo', 'Geofence'], ['headcount', 'People']] },
  shifts: { label: 'Shifts', fields: [['name', 'Name'], ['code', 'Code'], ['start_time', 'Starts', 'time'], ['end_time', 'Ends', 'time'], ['grace_minutes', 'Grace (min)', 'number'], ['break_minutes', 'Break (min)', 'number'], ['is_night', 'Ends after midnight', 'bool'], ['is_default', 'Default shift', 'bool']],
    cols: [['name', 'Name'], ['code', 'Code'], ['times', 'Timing'], ['grace_minutes', 'Grace (min)']] },
}

export function Organisation() {
  const [tab, setTab] = useState('departments')
  const { reloadLookups, lookups } = useHr()
  const m = MASTERS[tab]
  const { data, loading, reload } = useLoad(() => hr.get(`${tab}/`), [tab])
  const [edit, setEdit] = useState(null)
  const rows = useMemo(() => (data || []).map(r => ({ ...r, band: `${inr(r.min_ctc)} – ${inr(r.max_ctc)}`,
    geo: r.latitude ? `${Number(r.latitude).toFixed(4)}, ${Number(r.longitude).toFixed(4)} · ${r.radius_m} m` : 'Not set',
    times: r.start_time ? `${r.start_time.slice(0, 5)} – ${r.end_time.slice(0, 5)}` : '' })), [data])
  const save = async () => {
    const body = { ...edit }
    Object.keys(body).forEach(k => { if (body[k] === '') body[k] = null })
    if (edit.id) await run(hr.patch(`${tab}/${edit.id}/`, body), 'Saved.')
    else await run(hr.post(`${tab}/`, body), 'Added.')
    setEdit(null)
    reload()
    reloadLookups()
  }
  return (
    <Page>
      <PageBanner title="Departments, designations & locations" compact subtitle="The building blocks used on every employee record." />
      <Tabs value={tab} onChange={setTab} tabs={Object.entries(MASTERS).map(([k, v]) => ({ value: k, label: v.label }))} />
      <Card title={m.label} actions={<button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => setEdit({ is_active: true, radius_m: 200 })}><Icon d={ic.plus} />Add</button>} padded={false}>
        {loading ? <Spinner /> : <Table rows={rows} onRow={r => setEdit(r)} columns={m.cols.map(([k, l]) => ({ key: k, label: l }))} />}
      </Card>
      {edit && (
        <Modal open onClose={() => setEdit(null)} title={edit.id ? `Edit ${edit.name || edit.code}` : `Add to ${m.label.toLowerCase()}`} width={tab === 'locations' ? 760 : 520}
          footer={<>{edit.id && <button className="hr-btn hr-btn-danger" style={{ marginRight: 'auto' }} onClick={async () => { await run(hr.del(`${tab}/${edit.id}/`), 'Deleted.'); setEdit(null); reload(); reloadLookups() }}>Delete</button>}
            <button className="hr-btn hr-btn-outline" onClick={() => setEdit(null)}>Cancel</button><button className="hr-btn hr-btn-primary" onClick={save}>Save</button></>}>
          <div style={{ display: 'grid', gridTemplateColumns: tab === 'locations' ? 'minmax(0,1fr) minmax(0,1fr)' : '1fr', gap: 16 }}>
            <div style={{ display: 'grid', gap: 12 }}>
              {m.fields.map(([k, l, type]) => {
                const v = edit[k]
                const set = val => setEdit(x => ({ ...x, [k]: val }))
                if (type === 'bool') return <Check key={k} checked={v} onChange={set} label={l} />
                if (type === 'text') return <Field key={k} label={l}><Textarea value={v} onChange={set} rows={2} /></Field>
                if (type === 'department') return <Field key={k} label={l}><Select value={v} onChange={set} placeholder="—" options={(lookups?.departments || []).filter(d => d.id !== edit.id)} /></Field>
                if (type === 'employee') return <Field key={k} label={l}><Select value={v} onChange={set} placeholder="—" options={(lookups?.employees || []).map(e => [e.id, e.name])} /></Field>
                if (type === 'state') return <Field key={k} label={l}><Select value={v} onChange={set} placeholder="—" options={(lookups?.states || []).map(s => [s.code, s.name])} /></Field>
                return <Field key={k} label={l}><Input type={type || 'text'} value={v} onChange={set} /></Field>
              })}
            </div>
            {tab === 'locations' && (
              <div>
                <p style={{ fontSize: 12.5, color: '#64748b', marginBottom: 8 }}>Click the map to place the office. Office staff can only punch in inside this circle.</p>
                <MapView height={360} center={[18.6, 73.8]} zoom={9} fitKey={`loc-${edit.id}`}
                  onMapClick={ll => setEdit(x => ({ ...x, latitude: ll.lat.toFixed(6), longitude: ll.lng.toFixed(6) }))}
                  markers={edit.latitude ? [{ id: 'o', lat: Number(edit.latitude), lng: Number(edit.longitude), label: '🏢', color: '#fff', ring: PRIMARY, size: 30 }] : []}
                  circles={edit.latitude ? [{ lat: Number(edit.latitude), lng: Number(edit.longitude), radius: Number(edit.radius_m) || 200, color: PRIMARY }] : []} />
              </div>
            )}
          </div>
        </Modal>
      )}
    </Page>
  )
}

/** Every ERP login of the company and the employee it belongs to; one click makes records for the logins without one. */
function ErpLoginsModal({ open, onClose, onDone, onOpen }) {
  const [rows, setRows] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (open) hr.get('logins/').then(setRows).catch(() => setRows([]))
  }, [open])
  const free = (rows || []).filter(r => !r.employee && r.active)
  const createAll = async () => {
    setBusy(true)
    try {
      await run(hr.post('logins/', {}), r => r.detail)
      setRows(await hr.get('logins/'))
      onDone()
    } catch { /* message shown by run() */ } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} width={760} title="ERP logins and employees"
      subtitle="Each ERP login should belong to one employee record — that fills My HR, attendance, leave and pay for that person."
      footer={<>
        <button className="hr-btn hr-btn-outline" onClick={onClose}>Close</button>
        <button className="hr-btn hr-btn-primary" disabled={busy || !free.length} onClick={createAll}>
          {busy ? 'Creating…' : free.length ? `Create employee records for ${free.length} login${free.length === 1 ? '' : 's'}` : 'Every login has a record'}
        </button>
      </>}>
      {!rows ? <Spinner /> : (
        <Table rows={rows} rowKey={r => r.user_id} maxHeight={420} empty="No logins." columns={[
          { key: 'n', label: 'Login', render: r => <span><b>{r.name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{r.username}{r.email ? ` · ${r.email}` : ''}</span></span> },
          { key: 'r', label: 'ERP role', render: r => <span style={{ textTransform: 'capitalize' }}>{r.erp_role}{!r.active && ' · off'}</span> },
          { key: 'e', label: 'Employee', render: r => r.employee
            ? <button type="button" className="hr-link" onClick={() => onOpen(r.employee.id)}>{r.employee.name} · {r.employee.code}</button>
            : <Badge status="PENDING" label="Not linked" small /> },
        ]} />
      )}
      <p style={{ fontSize: 12, color: '#64748b', marginTop: 10 }}>
        New records get the name, e-mail and joining date of the login. Add department, manager and salary on each record afterwards — or link a login to an existing record from that employee's page (Login button).
      </p>
    </Modal>
  )
}
