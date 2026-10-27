// pages/shared/SecuritySettings.jsx — "Security & sign-in" for every ERP login (/manager/security, /employee/security):
// optional two-step sign-in (authenticator app or e-mail code, with backup codes), change password, and for managers
// the team's two-step status with a reset for someone who lost their phone. API: apps/accounts/views_2fa.py.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import { useAuth } from '../../auth/AuthContext'
import { Alert, Card, EmptyState, Field, Grid, Icon, Modal, Page, PageBanner, Spinner, StatusBadge } from '../../components/erp/ErpUI'
import { MUTED, PRIMARY, ic } from '../../components/erp/erpTheme'

const errText = (e, fallback = 'Something went wrong. Please try again.') => e?.response?.data?.error || e?.response?.data?.detail || fallback

function CodeInput({ value, onChange, autoFocus, placeholder = '123456' }) {
  return (
    <input className="fin-input" value={value} onChange={e => onChange(e.target.value)} autoFocus={autoFocus} autoComplete="one-time-code"
      placeholder={placeholder} maxLength={12} style={{ fontSize: 18, letterSpacing: 4, textAlign: 'center', maxWidth: 220, fontVariantNumeric: 'tabular-nums' }} />
  )
}

function BackupCodes({ codes, onDone }) {
  const [copied, setCopied] = useState(false)
  const text = codes.join('\n')
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* clipboard blocked */ }
  }
  const download = () => {
    const blob = new Blob([`ApoCorp ERP — backup codes\nEach code works once. Keep them somewhere safe.\n\n${text}\n`], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'apocorp-backup-codes.txt'
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <div>
      <Alert tone="warn" title="Save these backup codes now">
        If you lose your phone (or cannot get the e-mail), type one of these instead of the code. Each works once. They are shown only this time.
      </Alert>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 8, margin: '14px 0' }}>
        {codes.map(c => (
          <code key={c} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 10px', textAlign: 'center', fontSize: 14, fontWeight: 600, color: PRIMARY, letterSpacing: 1 }}>{c}</code>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="fin-btn fin-btn-outline" onClick={copy}><Icon d={ic.copy} size={14} /> {copied ? 'Copied' : 'Copy'}</button>
        <button className="fin-btn fin-btn-outline" onClick={download}><Icon d={ic.download} size={14} /> Download .txt</button>
        {onDone && <button className="fin-btn fin-btn-primary" onClick={onDone}>I have saved them</button>}
      </div>
    </div>
  )
}

function TwoStepCard() {
  const [status, setStatus] = useState(null)
  const [error, setError] = useState('')
  const [method, setMethod] = useState('totp')
  const [setup, setSetup] = useState(null)        // { method, qr, secret } or { method: 'email', email_hint }
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [codes, setCodes] = useState(null)        // freshly made backup codes (shown once)
  const [dialog, setDialog] = useState(null)      // 'disable' | 'codes'
  const [password, setPassword] = useState('')

  const load = useCallback(() => api.get('/accounts/2fa/').then(r => setStatus(r.data)).catch(e => setError(errText(e))), [])
  useEffect(() => { load() }, [load])

  const run = async fn => {
    setBusy(true)
    setError('')
    try { await fn() } catch (e) { setError(errText(e)) } finally { setBusy(false) }
  }
  const start = () => run(async () => {
    const r = await api.post('/accounts/2fa/setup/', { method })
    setSetup(r.data)
    setCode('')
  })
  const turnOn = () => run(async () => {
    const r = await api.post('/accounts/2fa/enable/', { method: setup.method, code: code.trim() })
    setCodes(r.data.backup_codes)
    setSetup(null)
    setStatus(r.data)
  })
  const closeDialog = () => { setDialog(null); setPassword(''); setCode(''); setError('') }
  const turnOff = () => run(async () => {
    const r = await api.post('/accounts/2fa/disable/', { password, code: code.trim() })
    setStatus(r.data)
    closeDialog()
  })
  const newCodes = () => run(async () => {
    const r = await api.post('/accounts/2fa/backup-codes/', { password })
    setStatus(r.data)
    setCodes(r.data.backup_codes)
    closeDialog()
  })
  const resend = () => run(async () => {
    const r = await api.post('/accounts/2fa/setup/', { method: 'email' })
    setSetup(r.data)
  })

  if (!status) return <Card title="Two-step verification">{error ? <Alert>{error}</Alert> : <Spinner />}</Card>

  return (
    <Card title="Two-step verification" subtitle="After your password, sign-in also asks for a code — so a stolen password alone is not enough."
      actions={<StatusBadge tone={status.enabled ? 'good' : 'neutral'} label={status.enabled ? `On · ${status.method_label}` : 'Off'} />}>
      {error && <div style={{ marginBottom: 14 }}><Alert onClose={() => setError('')}>{error}</Alert></div>}

      {codes ? <BackupCodes codes={codes} onDone={() => setCodes(null)} /> : status.enabled ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 13.5, color: '#334155', lineHeight: 1.6 }}>
            Sign-in asks for a code from your <b>{status.method === 'email' ? `e-mail (${status.email})` : 'authenticator app'}</b>.<br />
            <span style={{ color: status.backup_codes_left <= 2 ? '#b45309' : MUTED }}>{status.backup_codes_left} backup code{status.backup_codes_left === 1 ? '' : 's'} left.</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="fin-btn fin-btn-outline" onClick={() => setDialog('codes')}>New backup codes</button>
            <button className="fin-btn fin-btn-danger" onClick={() => setDialog('disable')}>Turn off</button>
          </div>
        </div>
      ) : setup ? (
        setup.method === 'totp' ? (
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <img src={setup.qr} alt="QR code to scan with your authenticator app" width={180} height={180}
              style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 6, background: '#fff' }} />
            <div style={{ flex: '1 1 300px', fontSize: 13.5, color: '#334155', lineHeight: 1.7 }}>
              <b>1.</b> Open Google Authenticator, Microsoft Authenticator or Authy on your phone and scan this QR code.<br />
              <span style={{ color: MUTED, fontSize: 12.5 }}>Cannot scan? Add an account by key: <code style={{ fontWeight: 700, color: PRIMARY, wordBreak: 'break-all' }}>{setup.secret.match(/.{1,4}/g).join(' ')}</code></span><br />
              <b>2.</b> Type the 6-digit code the app shows:
              <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
                <CodeInput value={code} onChange={setCode} autoFocus />
                <button className="fin-btn fin-btn-primary" disabled={busy || code.trim().length < 6} onClick={turnOn}>{busy ? 'Checking…' : 'Turn on'}</button>
                <button className="fin-btn fin-btn-ghost" onClick={() => setSetup(null)}>Cancel</button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 13.5, color: '#334155' }}>
            We e-mailed a 6-digit code to <b>{setup.email_hint}</b>. Type it here to turn two-step sign-in on:
            <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
              <CodeInput value={code} onChange={setCode} autoFocus />
              <button className="fin-btn fin-btn-primary" disabled={busy || code.trim().length < 6} onClick={turnOn}>{busy ? 'Checking…' : 'Turn on'}</button>
              <button className="fin-btn fin-btn-outline" disabled={busy} onClick={resend}>Send again</button>
              <button className="fin-btn fin-btn-ghost" onClick={() => setSetup(null)}>Cancel</button>
            </div>
          </div>
        )
      ) : (
        <div>
          <p style={{ margin: '0 0 12px', fontSize: 13.5, color: '#334155' }}>Two-step sign-in is <b>off</b>. Choose how you want to get your code:</p>
          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', marginBottom: 14 }}>
            {[
              ['totp', 'Authenticator app (recommended)', 'A free app on your phone makes a new code every 30 seconds. Works without internet.'],
              ['email', 'Code by e-mail', status.has_email ? `A code is e-mailed to ${status.email} each time you sign in.` : 'Your login has no e-mail address — ask your manager to add one.'],
            ].map(([key, title, text]) => {
              const disabled = key === 'email' && !status.has_email
              return (
                <label key={key} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 10, cursor: disabled ? 'not-allowed' : 'pointer',
                  border: `1.5px solid ${method === key ? PRIMARY : '#e2e8f0'}`, background: method === key ? '#f8fafc' : '#fff', opacity: disabled ? 0.55 : 1 }}>
                  <input type="radio" name="tfa-method" checked={method === key} disabled={disabled} onChange={() => setMethod(key)} style={{ marginTop: 3 }} />
                  <span><b style={{ fontSize: 13.5, color: PRIMARY }}>{title}</b><span style={{ display: 'block', fontSize: 12.5, color: MUTED, marginTop: 2 }}>{text}</span></span>
                </label>
              )
            })}
          </div>
          <button className="fin-btn fin-btn-primary" disabled={busy} onClick={start}><Icon d={ic.lock} size={14} /> {busy ? 'Starting…' : 'Set up two-step sign-in'}</button>
        </div>
      )}

      <Modal open={dialog === 'disable'} title="Turn off two-step verification" subtitle="Your account will then be protected by the password only." onClose={closeDialog} width={460}
        footer={<>
          <button className="fin-btn fin-btn-outline" onClick={closeDialog}>Keep it on</button>
          <button className="fin-btn fin-btn-danger" disabled={busy || !password || !code.trim()} onClick={turnOff}>{busy ? 'Working…' : 'Turn off'}</button>
        </>}>
        {error && <div style={{ marginBottom: 12 }}><Alert>{error}</Alert></div>}
        <div style={{ display: 'grid', gap: 14 }}>
          <Field label="Your password" required><input type="password" className="fin-input" value={password} onChange={e => setPassword(e.target.value)} autoFocus /></Field>
          <Field label={status.method === 'email' ? 'A code — use a backup code, or your last e-mailed code' : 'Code from your authenticator app (or a backup code)'} required>
            <CodeInput value={code} onChange={setCode} />
          </Field>
        </div>
      </Modal>

      <Modal open={dialog === 'codes'} title="New backup codes" subtitle="Your old backup codes stop working." onClose={closeDialog} width={440}
        footer={<>
          <button className="fin-btn fin-btn-outline" onClick={closeDialog}>Cancel</button>
          <button className="fin-btn fin-btn-primary" disabled={busy || !password} onClick={newCodes}>{busy ? 'Working…' : 'Make new codes'}</button>
        </>}>
        {error && <div style={{ marginBottom: 12 }}><Alert>{error}</Alert></div>}
        <Field label="Your password" required><input type="password" className="fin-input" value={password} onChange={e => setPassword(e.target.value)} autoFocus /></Field>
      </Modal>
    </Card>
  )
}

function PasswordCard() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [f, setF] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = k => e => { setF(x => ({ ...x, [k]: e.target.value })); setError('') }
  const save = async e => {
    e.preventDefault()
    if (f.new_password !== f.confirm_password) { setError('The new passwords do not match.'); return }
    setBusy(true)
    try {
      await api.post('/accounts/change-password/', f)
      await logout()
      navigate('/login', { replace: true })
    } catch (err) {
      setError(errText(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card title="Change password" subtitle="At least 8 characters. You will be asked to sign in again on every device.">
      <form onSubmit={save}>
        {error && <div style={{ marginBottom: 12 }}><Alert>{error}</Alert></div>}
        <Grid min={200} gap={14}>
          <Field label="Current password" required><input type="password" className="fin-input" value={f.current_password} onChange={set('current_password')} autoComplete="current-password" /></Field>
          <Field label="New password" required><input type="password" className="fin-input" value={f.new_password} onChange={set('new_password')} autoComplete="new-password" minLength={8} /></Field>
          <Field label="Repeat new password" required><input type="password" className="fin-input" value={f.confirm_password} onChange={set('confirm_password')} autoComplete="new-password" /></Field>
        </Grid>
        <div style={{ marginTop: 14 }}>
          <button className="fin-btn fin-btn-primary" disabled={busy || !f.current_password || !f.new_password}>{busy ? 'Saving…' : 'Change password'}</button>
        </div>
      </form>
    </Card>
  )
}

function TeamCard() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [resetting, setResetting] = useState(null)
  const load = useCallback(() => api.get('/accounts/2fa/team/').then(r => setRows(r.data)).catch(e => setError(errText(e))), [])
  useEffect(() => { load() }, [load])
  const reset = async () => {
    try {
      const r = await api.post(`/accounts/2fa/team/${resetting.user_id}/reset/`)
      setMsg(r.data.message)
      setResetting(null)
      load()
    } catch (e) {
      setError(errText(e))
      setResetting(null)
    }
  }
  const on = (rows || []).filter(r => r.two_factor).length
  return (
    <Card title="Team two-step status" subtitle={rows ? `${on} of ${rows.length} logins have two-step sign-in on` : 'Who in the company uses two-step sign-in'} padded={false}>
      {(error || msg) && <div style={{ padding: '12px 18px 0' }}>{error ? <Alert onClose={() => setError('')}>{error}</Alert> : <Alert tone="success" onClose={() => setMsg('')}>{msg}</Alert>}</div>}
      {!rows ? <Spinner /> : rows.length === 0 ? <EmptyState title="No logins yet" /> : (
        <div className="fin-scroll" style={{ padding: 12 }}>
          <table className="fin-table">
            <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Two-step</th><th style={{ textAlign: 'right' }}>Action</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.user_id} className="fin-row">
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  <td>{r.username}</td>
                  <td style={{ textTransform: 'capitalize' }}>{r.role}{!r.active && <span style={{ color: MUTED }}> · inactive</span>}</td>
                  <td><StatusBadge tone={r.two_factor ? 'good' : 'neutral'} label={r.two_factor ? `On · ${r.method}` : 'Off'} /></td>
                  <td style={{ textAlign: 'right' }}>
                    {r.two_factor && <button className="fin-btn fin-btn-outline fin-btn-sm" onClick={() => setResetting(r)}>Reset</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={!!resetting} title="Reset two-step sign-in?" onClose={() => setResetting(null)} width={460}
        subtitle={resetting ? `${resetting.name} can then sign in with the password only, and switch two-step sign-in on again with a new phone.` : ''}
        footer={<>
          <button className="fin-btn fin-btn-outline" onClick={() => setResetting(null)}>Cancel</button>
          <button className="fin-btn fin-btn-danger" onClick={reset}>Reset</button>
        </>}>
        <p style={{ margin: 0, fontSize: 13.5, color: '#334155' }}>Only do this when you are sure it is really them asking (for example they lost their phone).</p>
      </Modal>
    </Card>
  )
}

export default function SecuritySettings({ role = 'employee' }) {
  return (
    <Page>
      <PageBanner eyebrow="My account" title="Security & sign-in" subtitle="Two-step verification and your password — your choice, for your login only." />
      <div style={{ display: 'grid', gap: 18 }}>
        <TwoStepCard />
        <PasswordCard />
        {role === 'manager' && <TeamCard />}
      </div>
    </Page>
  )
}
