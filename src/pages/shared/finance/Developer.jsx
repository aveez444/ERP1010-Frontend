// pages/shared/finance/Developer.jsx
// Open API: API keys (each works as its own user with a finance role), webhooks with signed deliveries,
// and a short reference of the most used endpoints with copy-ready examples.
import { useCallback, useEffect, useState } from 'react'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtDate, fmtDateTime, ic, useToast } from './financeCore'
import { Alert, Card, EmptyState, Field, Grid, Icon, Modal, Page, PageBanner, Spinner } from './financeUI'
import { Pill, Tabs } from './p2UI'

const origin = typeof window !== 'undefined' ? window.location.origin : ''
const copy = (text, toast) => navigator.clipboard?.writeText(text).then(() => toast('Copied')).catch(() => toast('Select the text and copy it', 'error'))
const Code = ({ children }) => <pre style={{ margin: 0, background: '#0f1f30', color: '#e2e8f0', borderRadius: 8, padding: '10px 12px', fontSize: 12, overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{children}</pre>

function Keys({ info, toast }) {
  const [rows, setRows] = useState(null)
  const [form, setForm] = useState(null)
  const [made, setMade] = useState(null)
  const load = useCallback(() => financeApi.apiKeys().then(setRows).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const create = async () => {
    try { setMade(await financeApi.createApiKey(form)); setForm(null); load() } catch (e) { toast(apiError(e).message, 'error') }
  }
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      {made && (
        <Alert tone="success" title={`Key "${made.name}" made — copy it now, it will not be shown again`} onClose={() => setMade(null)}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 6 }}>
            <code style={{ fontSize: 13, fontWeight: 700, wordBreak: 'break-all' }}>{made.key}</code>
            <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => copy(made.key, toast)}><Icon d={ic.copy} size={13} /> Copy</button>
          </div>
        </Alert>
      )}
      <Card title="API keys" subtitle="For another program — your website, a payment gateway, a reporting tool — to read and write the books" padded={false}
        actions={<button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setForm({ name: '', role: info.roles.find(r => r.name === 'Accountant')?.id || '', expires_on: '', allowed_ips: '' })}><Icon d={ic.plus} size={14} /> New key</button>}>
        {!rows ? <Spinner /> : rows.length === 0 ? <EmptyState title="No API keys" message="Each key works like a user with the role you choose — the same limits, approvals and audit trail apply." /> : (
          <div style={{ overflowX: 'auto' }}>
            <table className="fin-table">
              <thead><tr><th>Name</th><th>Key</th><th>Role</th><th>Last used</th><th>Expires</th><th /></tr></thead>
              <tbody>{rows.map(k => (
                <tr key={k.id} className="fin-row" style={{ opacity: k.is_active ? 1 : 0.5 }}>
                  <td><b>{k.name}</b><div style={{ fontSize: 11.5, color: MUTED }}>by {k.created_by} · {fmtDate(k.created_at)}{k.allowed_ips && ` · only from ${k.allowed_ips}`}</div></td>
                  <td><code style={{ fontSize: 12 }}>{k.prefix}</code></td><td>{k.role}</td>
                  <td style={{ fontSize: 12.5 }}>{k.last_used_at ? `${fmtDateTime(k.last_used_at)} · ${k.use_count} calls` : 'never'}</td>
                  <td style={{ fontSize: 12.5 }}>{k.expires_on ? fmtDate(k.expires_on) : 'never'}</td>
                  <td>{k.is_active ? <button className="fin-btn fin-btn-danger fin-btn-sm" onClick={async () => { if (window.confirm(`Switch off the key "${k.name}"? Programs using it stop working at once.`)) { await financeApi.revokeApiKey(k.id); load() } }}>Switch off</button> : <Pill>switched off</Pill>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
      <Modal open={!!form} title="New API key" onClose={() => setForm(null)}
        footer={<><button className="fin-btn fin-btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!form?.name || !form?.role} onClick={create}>Make key</button></>}>
        {form && (
          <Grid min={220}>
            <Field label="Name" required hint="Who uses it, e.g. Website orders"><input className="fin-input" autoFocus value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></Field>
            <Field label="Works with the rights of" hint="Give the least it needs — Data Entry can only enter vouchers"><select className="fin-input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>{info.roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
            <Field label="Expires on" hint="Blank = never"><input type="date" className="fin-input" value={form.expires_on} onChange={e => setForm(f => ({ ...f, expires_on: e.target.value }))} /></Field>
            <Field label="Only from these IP addresses" hint="Optional, comma separated, e.g. 203.0.113.10, 10.0.0.0/24"><input className="fin-input" value={form.allowed_ips} onChange={e => setForm(f => ({ ...f, allowed_ips: e.target.value }))} /></Field>
          </Grid>
        )}
      </Modal>
    </div>
  )
}

function Hooks({ info, toast }) {
  const [rows, setRows] = useState(null)
  const [form, setForm] = useState(null)
  const [secret, setSecret] = useState(null)
  const [log, setLog] = useState(null)
  const load = useCallback(() => financeApi.webhooks().then(setRows).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const save = async () => {
    try {
      if (form.id) { await financeApi.updateWebhook(form.id, { name: form.name, url: form.url, events: form.events, is_active: form.is_active }); toast('Saved') }
      else { const r = await financeApi.createWebhook(form); setSecret({ name: r.name, secret: r.secret }) }
      setForm(null)
      load()
    } catch (e) { toast(apiError(e).message, 'error') }
  }
  const test = async h => { try { const r = await financeApi.testWebhook(h.id); toast(r.status === 'SENT' ? `Delivered (HTTP ${r.response_code})` : `Not delivered: ${r.response_code || ''} ${r.response_body}`, r.status === 'SENT' ? 'success' : 'error'); load() } catch (e) { toast(apiError(e).message, 'error') } }
  const toggle = ev => setForm(f => ({ ...f, events: f.events.includes(ev) ? f.events.filter(x => x !== ev) : [...f.events, ev] }))
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      {secret && (
        <Alert tone="success" title={`Signing secret for "${secret.name}" — copy it into the receiving program now`} onClose={() => setSecret(null)}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 6 }}>
            <code style={{ fontSize: 13, fontWeight: 700, wordBreak: 'break-all' }}>{secret.secret}</code>
            <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => copy(secret.secret, toast)}><Icon d={ic.copy} size={13} /> Copy</button>
          </div>
        </Alert>
      )}
      <Card title="Webhooks" subtitle="We call your address the moment something happens; failed calls are retried for about 3 days" padded={false}
        actions={<button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setForm({ name: '', url: 'https://', events: ['voucher.posted'], is_active: true })}><Icon d={ic.plus} size={14} /> New webhook</button>}>
        {!rows ? <Spinner /> : rows.length === 0 ? <EmptyState title="No webhooks" message="Use one to tell another system about new invoices, payments or changed supplier bank details." /> : rows.map(h => (
          <div key={h.id} style={{ padding: '14px 18px', borderTop: `1px solid ${BORDER}`, display: 'grid', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <span><b>{h.name}</b> {!h.is_active && <Pill>paused</Pill>} {h.failure_count > 0 && <Pill color="#a51f1f" bg="#fdf0f0">{h.failure_count} failed in a row</Pill>}
                <span style={{ display: 'block', fontSize: 12, color: MUTED, wordBreak: 'break-all' }}>{h.url}</span>
                <span style={{ display: 'block', fontSize: 12, color: MUTED }}>{h.events.join(', ')}</span></span>
              <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => test(h)}>Send test</button>
                <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={async () => setLog({ hook: h, rows: await financeApi.webhookDeliveries(h.id) })}>Deliveries</button>
                <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={async () => { if (window.confirm('Make a new signing secret? The old one stops working.')) { const r = await financeApi.rotateWebhookSecret(h.id); setSecret({ name: h.name, secret: r.secret }) } }}>New secret</button>
                <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setForm({ ...h })}><Icon d={ic.edit} size={14} /></button>
                <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={async () => { if (window.confirm(`Delete ${h.name}?`)) { await financeApi.deleteWebhook(h.id); load() } }}><Icon d={ic.trash} size={14} /></button>
              </span>
            </div>
          </div>
        ))}
      </Card>
      <Card title="Checking the signature (for the programmer)">
        <div style={{ display: 'grid', gap: 8, fontSize: 13 }}>
          <p style={{ margin: 0 }}>Every call is a POST with JSON and these headers: <code>X-ApoCorp-Event</code>, <code>X-ApoCorp-Delivery</code>, <code>X-ApoCorp-Timestamp</code>, <code>X-ApoCorp-Signature</code>. Reply with any 2xx status within 10 seconds.</p>
          <Code>{`# Python — reject the call unless this is True
import hmac, hashlib
expected = 'sha256=' + hmac.new(SECRET.encode(), f"{timestamp}.{raw_body}".encode(), hashlib.sha256).hexdigest()
ok = hmac.compare_digest(expected, request.headers['X-ApoCorp-Signature'])`}</Code>
        </div>
      </Card>
      <Modal open={!!form} title={form?.id ? 'Edit webhook' : 'New webhook'} onClose={() => setForm(null)} width={620}
        footer={<><button className="fin-btn fin-btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!form?.name || !form?.url || !form?.events?.length} onClick={save}>Save</button></>}>
        {form && (
          <div style={{ display: 'grid', gap: 12 }}>
            <Grid min={220}>
              <Field label="Name" required><input className="fin-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></Field>
              <Field label="Address (URL)" required hint="https:// — or http://localhost while testing"><input className="fin-input" value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value.trim() }))} /></Field>
            </Grid>
            <Field label="Tell me when">
              <div style={{ display: 'grid', gap: 6 }}>
                {Object.entries(info.events).filter(([k]) => k !== 'test').map(([k, label]) => (
                  <label key={k} style={{ display: 'flex', gap: 8, fontSize: 13, alignItems: 'flex-start' }}><input type="checkbox" checked={form.events.includes(k)} onChange={() => toggle(k)} style={{ marginTop: 3 }} />
                    <span><code style={{ fontSize: 12 }}>{k}</code> — {label}</span></label>
                ))}
              </div>
            </Field>
            {form.id && <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} /> Active</label>}
          </div>
        )}
      </Modal>
      <Modal open={!!log} title={`Deliveries — ${log?.hook.name}`} onClose={() => setLog(null)} width={860}>
        {log && (log.rows.length === 0 ? <EmptyState title="Nothing sent yet" /> : (
          <div style={{ overflowX: 'auto', maxHeight: '60vh' }}>
            <table className="fin-table">
              <thead><tr><th>When</th><th>Event</th><th>Status</th><th>Tries</th><th>Reply</th><th /></tr></thead>
              <tbody>{log.rows.map(d => (
                <tr key={d.id} className="fin-row"><td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{fmtDateTime(d.created_at)}</td><td><code style={{ fontSize: 12 }}>{d.event}</code></td>
                  <td><Pill color={d.status === 'SENT' ? '#067647' : d.status === 'FAILED' ? '#a51f1f' : '#8a5a00'} bg={d.status === 'SENT' ? '#ecfdf3' : d.status === 'FAILED' ? '#fdf0f0' : '#fff8e8'}>{d.status === 'PENDING' ? `retry ${fmtDateTime(d.next_attempt_at)}` : d.status.toLowerCase()}</Pill></td>
                  <td className="fin-num">{d.attempts}</td><td style={{ fontSize: 12, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.response_code} {d.response_body}</td>
                  <td>{d.status !== 'SENT' && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={async () => { const r = await financeApi.retryDelivery(d.id); toast(r.status === 'SENT' ? 'Delivered' : 'Still failing', r.status === 'SENT' ? 'success' : 'error'); setLog({ ...log, rows: await financeApi.webhookDeliveries(log.hook.id) }) }}>Retry</button>}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ))}
      </Modal>
    </div>
  )
}

function Docs({ info, toast }) {
  const example = `curl ${origin}/api/finance/ledgers/lookup/ \\\n  -H "Authorization: ApiKey apf_xxxxxxxx_yourkey"`
  const post = `curl -X POST ${origin}/api/finance/vouchers/ \\\n  -H "Authorization: ApiKey apf_xxxxxxxx_yourkey" -H "Content-Type: application/json" \\\n  -d '{"voucher_type":"RECEIPT","voucher_date":"2026-10-01","narration":"Online order 1042",\n       "payment_mode":"UPI","lines":[{"ledger":"<bank id>","side":"DR","amount":"1180.00"},\n       {"ledger":"<customer id>","side":"CR","amount":"1180.00","bill_type":"ON_ACCOUNT"}]}'`
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title="Getting started">
        <div style={{ display: 'grid', gap: 10, fontSize: 13.5 }}>
          <p style={{ margin: 0 }}>Send the key in the <code>Authorization</code> header. Amounts are strings in rupees with two decimals; dates are <code>YYYY-MM-DD</code>. Errors come back as <code>{'{"detail": "…"}'}</code> in plain English.</p>
          <Code>{example}</Code>
          <button className="fin-btn fin-btn-outline fin-btn-sm" style={{ justifySelf: 'start' }} onClick={() => copy(example.replace(/\\\n {2}/g, ''), toast)}><Icon d={ic.copy} size={13} /> Copy</button>
          <p style={{ margin: 0 }}>Make a voucher, then post it with <code>/submit/</code> (it goes for approval when your approval rules say so):</p>
          <Code>{post}</Code>
        </div>
      </Card>
      {info.docs.map(sec => (
        <Card key={sec.section} title={sec.section} padded={false}>
          <table className="fin-table">
            <tbody>{sec.endpoints.map(e => (
              <tr key={e.path + e.method} className="fin-row">
                <td style={{ width: 70 }}><Pill color={e.method === 'GET' ? '#1c5cab' : '#067647'} bg={e.method === 'GET' ? '#eef5fd' : '#ecfdf3'}>{e.method}</Pill></td>
                <td><code style={{ fontSize: 12.5, color: PRIMARY }}>{e.path}</code><div style={{ fontSize: 12.5, color: MUTED }}>{e.text}</div></td>
              </tr>
            ))}</tbody>
          </table>
        </Card>
      ))}
    </div>
  )
}

export default function Developer() {
  const [toastNode, toast] = useToast()
  const [tab, setTab] = useState('keys')
  const [info, setInfo] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { financeApi.developer().then(setInfo).catch(e => setErr(apiError(e).message)) }, [])
  if (err) return <Page><Alert>{err}</Alert></Page>
  if (!info) return <Page><Spinner /></Page>
  return (
    <Page>
      {toastNode}
      <PageBanner title="API & webhooks" compact subtitle="Connect other programs to the books — safely, with the same rules as a person" />
      <Tabs value={tab} onChange={setTab} tabs={[['keys', 'API keys'], ['hooks', 'Webhooks'], ['docs', 'API reference']]} />
      {tab === 'keys' && <Keys info={info} toast={toast} />}
      {tab === 'hooks' && <Hooks info={info} toast={toast} />}
      {tab === 'docs' && <Docs info={info} toast={toast} />}
    </Page>
  )
}
