// pages/manager/CrmLink.jsx
// ERP ↔ ApoCorp CRM link (managers): connect with the CRM's API key, paste the webhook address into the CRM,
// choose the rules, and see what came in (messages) and went out (sync), with Retry for anything that failed.
import { useCallback, useEffect, useState } from 'react'
import api from '../../api/axios'
import { ModuleEyebrow, Page } from '../../components/erp/ErpUI'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const MUTED = '#64748b'
const BORDER = '#e5e7eb'
const FONT = "'DM Sans', 'Segoe UI', sans-serif"

const STATUS = {
  done: { label: 'Done', color: '#067647', bg: '#ecfdf3' },
  ignored: { label: 'Nothing to do', color: '#475569', bg: '#f1f5f9' },
  failed: { label: 'Failed', color: '#a51f1f', bg: '#fdf0f0' },
}
const EVENT = {
  'account.created': 'New CRM account', 'account.updated': 'CRM account changed', 'opportunity.won': 'Deal won',
  ping: 'Test message',
}
const OBJECT = { customer: 'Customer', product: 'Item', document: 'Document', enquiry: 'Enquiry' }

const fmt = d => (d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')
const errText = e => {
  const d = e?.response?.data
  if (!d) return e?.message || 'Something went wrong'
  if (typeof d === 'string') return d
  if (Array.isArray(d)) return d.join(' ')
  return Object.values(d).flat().join(' ')
}

const card = { background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12, padding: 20, marginBottom: 16 }
const input = { width: '100%', padding: '9px 12px', border: `1px solid ${BORDER}`, borderRadius: 7, fontSize: 14, fontFamily: FONT, boxSizing: 'border-box' }
const btn = (primary, disabled) => ({
  padding: '8px 16px', borderRadius: 7, fontSize: 13, fontWeight: 600, fontFamily: FONT, cursor: disabled ? 'default' : 'pointer',
  border: primary ? 'none' : `1px solid ${BORDER}`, background: primary ? (disabled ? '#93a3b5' : PRIMARY) : '#fff',
  color: primary ? '#fff' : PRIMARY, whiteSpace: 'nowrap',
})

function Pill({ s }) {
  const m = STATUS[s] || STATUS.ignored
  return <span style={{ padding: '2px 9px', borderRadius: 99, background: m.bg, color: m.color, fontSize: 11, fontWeight: 700 }}>{m.label}</span>
}

function Tile({ label, value, sub, warn }) {
  return (
    <div style={{ ...card, marginBottom: 0, padding: 16, flex: '1 1 150px' }}>
      <div style={{ fontSize: 12, color: MUTED, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: PRIMARY, marginTop: 4 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: warn ? '#a51f1f' : MUTED, marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

function Field({ label, hint, children }) {
  return (
    <label style={{ display: 'block', marginBottom: 14 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: PRIMARY, marginBottom: 5 }}>{label}</div>
      {children}
      {hint && <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>{hint}</div>}
    </label>
  )
}

function Check({ checked, onChange, label, hint }) {
  return (
    <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10, cursor: 'pointer' }}>
      <input type="checkbox" checked={!!checked} onChange={e => onChange(e.target.checked)} style={{ marginTop: 3 }} />
      <span><span style={{ fontSize: 14, color: PRIMARY }}>{label}</span>
        {hint && <span style={{ display: 'block', fontSize: 12, color: MUTED }}>{hint}</span>}</span>
    </label>
  )
}

export default function CrmLink() {
  const [s, setS] = useState(null)
  const [form, setForm] = useState({})
  const [msgs, setMsgs] = useState([])
  const [problems, setProblems] = useState([])
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState(null)       // {ok, text}
  const [filter, setFilter] = useState('')

  const load = useCallback(async () => {
    const [a, b, c] = await Promise.all([
      api.get('crm-link/settings/'), api.get('crm-link/inbox/', { params: filter ? { status: filter } : {} }), api.get('crm-link/problems/'),
    ])
    setS(a.data)
    setForm(f => (Object.keys(f).length ? f : { ...a.data, api_key: '', webhook_secret: '' }))
    setMsgs(b.data.results)
    setProblems(c.data.results)
  }, [filter])

  useEffect(() => { load().catch(e => setNote({ ok: false, text: errText(e) })) }, [load])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function run(label, fn) {
    setBusy(label); setNote(null)
    try { await fn() } catch (e) { setNote({ ok: false, text: errText(e) }) } finally { setBusy('') }
  }

  const save = () => run('save', async () => {
    const body = {}
    ;['enabled', 'crm_url', 'customer_rule', 'create_enquiries', 'create_quotations', 'push_customers', 'push_items', 'push_documents', 'default_assignee']
      .forEach(k => { body[k] = form[k] })
    if (form.api_key) body.api_key = form.api_key
    if (form.webhook_secret) body.webhook_secret = form.webhook_secret
    const r = await api.put('crm-link/settings/', body)
    setS(r.data); setForm({ ...r.data, api_key: '', webhook_secret: '' })
    setNote({ ok: true, text: 'Saved.' })
  })
  const test = () => run('test', async () => {
    const r = await api.post('crm-link/test/')
    setNote({ ok: r.data.ok, text: r.data.message })
  })
  const sync = (retry) => run('sync', async () => {
    const r = await api.post('crm-link/sync/', retry ? { retry_problems: true } : {})
    const d = r.data
    if (d.error) setNote({ ok: false, text: d.error })
    else if (d.skipped) setNote({ ok: true, text: d.skipped })
    else setNote({ ok: true, text: `Sent: ${d.customers_created + d.customers_updated} customers, ${d.items_created + d.items_updated} items, ${d.documents_sent} documents`
      + (d.documents_removed ? `, ${d.documents_removed} removed` : '') + (d.errors ? ` — ${d.errors} refused by the CRM (see Problems)` : '')
      + (d.more_to_send ? ' — more goes on the next run' : '') + '.' })
    await load()
  })
  const retry = id => run(`retry${id}`, async () => {
    const r = await api.post(`crm-link/inbox/${id}/retry/`)
    setNote({ ok: r.data.status !== 'failed', text: r.data.status === 'failed' ? r.data.error : r.data.result })
    await load()
  })
  const copy = () => { navigator.clipboard?.writeText(s.webhook_url); setNote({ ok: true, text: 'Webhook address copied.' }) }

  if (!s) return <div style={{ padding: 32, fontFamily: FONT, color: MUTED }}>{note ? note.text : 'Loading…'}</div>
  const c = s.counts
  const last = s.last_sync_result || {}

  return (
    <Page>
      <div style={{ maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 18 }}>
        <div>
          <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ margin: 0, fontSize: 24, color: PRIMARY }}>ApoCorp CRM link</h1></div>
          <div style={{ color: MUTED, fontSize: 14, marginTop: 4 }}>
            Won CRM deals become enquiries here; customers, items, orders, invoices and payments go to the CRM.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ padding: '4px 12px', borderRadius: 99, fontSize: 12, fontWeight: 700,
            background: s.ready ? '#ecfdf3' : '#f1f5f9', color: s.ready ? '#067647' : '#475569' }}>
            {s.ready ? 'Link is on' : s.enabled ? 'Not complete' : 'Link is off'}</span>
          <button style={btn(true, !s.ready || busy)} disabled={!s.ready || !!busy} onClick={() => sync(false)}>
            {busy === 'sync' ? 'Sending…' : 'Sync now'}</button>
        </div>
      </div>

      {note && (
        <div role="status" style={{ ...card, padding: '10px 14px', background: note.ok ? '#ecfdf3' : '#fdf0f0',
          borderColor: note.ok ? '#abefc6' : '#f5c2c2', color: note.ok ? '#067647' : '#a51f1f', fontSize: 14 }}>{note.text}</div>
      )}

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <Tile label="Customers linked" value={c.customers} />
        <Tile label="Items in the CRM" value={c.items} />
        <Tile label="Enquiries from won deals" value={c.enquiries} />
        <Tile label="Documents sent" value={c.documents} sub={`last sync ${fmt(s.last_sync_at)}`} />
        <Tile label="Messages from the CRM" value={c.messages} sub={c.failed_messages ? `${c.failed_messages} failed` : 'none failed'} warn={c.failed_messages > 0} />
      </div>
      {s.last_error && <div style={{ ...card, background: '#fdf0f0', borderColor: '#f5c2c2', color: '#a51f1f', fontSize: 14 }}>
        Last sync could not finish: {s.last_error}</div>}
      {last.more_to_send && !s.last_error && <div style={{ ...card, background: '#fffaeb', borderColor: '#fedf89', color: '#b54708', fontSize: 14 }}>
        There was more to send than one run allows — the rest goes on the next run (or press Sync now).</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
        <div style={card}>
          <h2 style={{ fontSize: 16, color: PRIMARY, margin: '0 0 4px' }}>1. Connect to the CRM</h2>
          <p style={{ fontSize: 13, color: MUTED, margin: '0 0 14px' }}>
            In the CRM: Setup → API & webhooks → New key. Choose a user who can see all accounts and “Read and write”.</p>
          <Field label="CRM address" hint="e.g. https://crm.apocorp.com — on a test PC http://127.0.0.1:8013">
            <input style={input} value={form.crm_url || ''} onChange={e => set('crm_url', e.target.value)} placeholder="https://" />
          </Field>
          <Field label="API key" hint={s.has_api_key ? `Saved (${s.api_key_hint}). Paste a new key only to replace it.` : 'Starts with crm_. Shown once in the CRM.'}>
            <input style={input} type="password" autoComplete="off" value={form.api_key || ''} onChange={e => set('api_key', e.target.value)}
              placeholder={s.has_api_key ? '••••••••' : 'crm_…'} />
          </Field>
          <button style={btn(false, busy)} disabled={!!busy || !s.has_api_key} onClick={test}>{busy === 'test' ? 'Checking…' : 'Test connection'}</button>
          {!s.has_api_key && <span style={{ fontSize: 12, color: MUTED, marginLeft: 8 }}>Save the key first</span>}
        </div>

        <div style={card}>
          <h2 style={{ fontSize: 16, color: PRIMARY, margin: '0 0 4px' }}>2. Let the CRM tell the ERP</h2>
          <p style={{ fontSize: 13, color: MUTED, margin: '0 0 14px' }}>
            In the CRM: Setup → API & webhooks → New webhook. Paste this address and tick <b>account.created</b>, <b>account.updated</b> and <b>opportunity.won</b>.</p>
          <Field label="Webhook address (copy into the CRM)">
            <div style={{ display: 'flex', gap: 8 }}>
              <input style={{ ...input, background: '#f8fafc', fontFamily: 'Consolas, monospace', fontSize: 12 }} readOnly value={s.webhook_url} onFocus={e => e.target.select()} />
              <button style={btn(false)} onClick={copy}>Copy</button>
            </div>
          </Field>
          <Field label="Signing secret" hint={s.has_webhook_secret ? `Saved (${s.webhook_secret_hint}).` : 'Starts with whsec_. The CRM shows it once when you make the webhook.'}>
            <input style={input} type="password" autoComplete="off" value={form.webhook_secret || ''} onChange={e => set('webhook_secret', e.target.value)}
              placeholder={s.has_webhook_secret ? '••••••••' : 'whsec_…'} />
          </Field>
        </div>

        <div style={card}>
          <h2 style={{ fontSize: 16, color: PRIMARY, margin: '0 0 12px' }}>3. Rules</h2>
          <Field label="Make an ERP customer from a CRM account">
            <select style={input} value={form.customer_rule || 'won'} onChange={e => set('customer_rule', e.target.value)}>
              <option value="won">When a deal with it is won (recommended)</option>
              <option value="all">For every new CRM account</option>
            </select>
          </Field>
          <Check checked={form.create_enquiries} onChange={v => set('create_enquiries', v)} label="Won deal → enquiry"
            hint="Source “ApoCorp CRM”, given to the deal owner (same e-mail in the ERP)." />
          <Check checked={form.create_quotations} onChange={v => set('create_quotations', v)} label="… with a draft quotation from the deal products"
            hint="Check prices, terms and GST, approve it, then make the OA as usual." />
          <Field label="When the deal owner has no ERP login, give the enquiry to">
            <select style={input} value={form.default_assignee || ''} onChange={e => set('default_assignee', e.target.value ? Number(e.target.value) : null)}>
              <option value="">Nobody (assign by hand)</option>
              {s.people.map(p => <option key={p.id} value={p.id}>{p.name}{p.email ? ` — ${p.email}` : ''}</option>)}
            </select>
          </Field>
          <Check checked={form.push_customers} onChange={v => set('push_customers', v)} label="Send every ERP customer to the CRM"
            hint="Off: only customers that came from the CRM are kept up to date." />
          <Check checked={form.push_items} onChange={v => set('push_items', v)} label="Send ERP items to the CRM product list" />
          <Check checked={form.push_documents} onChange={v => set('push_documents', v)} label="Send orders, invoices, payments and deliveries"
            hint="Sales see what is ordered, owed and overdue on the account’s ERP tab in the CRM." />
          <div style={{ borderTop: `1px solid ${BORDER}`, margin: '14px 0', paddingTop: 14 }}>
            <Check checked={form.enabled} onChange={v => set('enabled', v)} label="Link is on" hint="Off: the ERP ignores CRM messages and sends nothing." />
          </div>
          <button style={btn(true, busy)} disabled={!!busy} onClick={save}>{busy === 'save' ? 'Saving…' : 'Save'}</button>
        </div>
      </div>

      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
          <h2 style={{ fontSize: 16, color: PRIMARY, margin: 0 }}>Messages from the CRM</h2>
          <select style={{ ...input, width: 'auto' }} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All</option><option value="failed">Failed</option><option value="done">Done</option><option value="ignored">Nothing to do</option>
          </select>
        </div>
        {msgs.length === 0 ? <div style={{ color: MUTED, fontSize: 14, padding: '12px 0' }}>No messages yet. Use “Send a test” on the webhook in the CRM.</div> : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead><tr style={{ background: PRIMARY, color: '#fff', textAlign: 'left' }}>
                {['Received', 'What', 'Record', 'Status', 'What the ERP did', ''].map(h => <th key={h} style={{ padding: '8px 10px', fontWeight: 600 }}>{h}</th>)}
              </tr></thead>
              <tbody>{msgs.map((m, i) => (
                <tr key={m.id} style={{ background: i % 2 ? '#FAF9F9' : '#fff', borderBottom: `1px solid ${BORDER}` }}>
                  <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>{fmt(m.received_at)}</td>
                  <td style={{ padding: '8px 10px' }}>{EVENT[m.event_type] || m.event_type}{m.by && <div style={{ color: MUTED, fontSize: 12 }}>by {m.by}</div>}</td>
                  <td style={{ padding: '8px 10px' }}>{m.name || '—'}</td>
                  <td style={{ padding: '8px 10px' }}><Pill s={m.status} /></td>
                  <td style={{ padding: '8px 10px', color: m.status === 'failed' ? '#a51f1f' : PRIMARY }}>{m.status === 'failed' ? m.error : m.result}</td>
                  <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                    {m.status === 'failed' && <button style={btn(false, busy)} disabled={!!busy} onClick={() => retry(m.id)}>{busy === `retry${m.id}` ? '…' : 'Retry'}</button>}
                  </td>
                </tr>))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {problems.length > 0 && (
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <div>
              <h2 style={{ fontSize: 16, color: PRIMARY, margin: 0 }}>Problems — the CRM refused these</h2>
              <div style={{ fontSize: 13, color: MUTED }}>Fix the record in the ERP (it is sent again once it changes), or try them all again.</div>
            </div>
            <button style={btn(false, busy || !s.ready)} disabled={!!busy || !s.ready} onClick={() => sync(true)}>Try these again</button>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <tbody>{problems.map((p, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                <td style={{ padding: '7px 10px', whiteSpace: 'nowrap', color: MUTED }}>{OBJECT[p.object] || p.object}</td>
                <td style={{ padding: '7px 10px', fontWeight: 600, color: PRIMARY }}>{p.code}</td>
                <td style={{ padding: '7px 10px', color: '#a51f1f' }}>{p.error}</td>
              </tr>))}
            </tbody>
          </table>
        </div>
      )}
    </div>
    </Page>
  )
}
