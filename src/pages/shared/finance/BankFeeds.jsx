// pages/shared/finance/BankFeeds.jsx
// Live bank feeds: statements picked up automatically every hour from a folder (bank host-to-host / SFTP link,
// net-banking downloads) or an e-mail inbox, imported, de-duplicated and auto-matched.
import { useCallback, useEffect, useState } from 'react'
import { financeApi } from './financeApi'
import { BORDER, MUTED, apiError, fmtDateTime, ic, useAccess, useLedgers, useToast } from './financeCore'
import { Alert, Card, EmptyState, Field, Grid, Icon, Modal, Page, PageBanner, Spinner } from './financeUI'
import { Pill } from './p2UI'

const blank = { bank_ledger: '', source: 'FOLDER', folder_path: '', imap_host: '', imap_user: '', imap_password_env: '', imap_folder: 'INBOX', sender_filter: '', pdf_password_env: '', is_active: true }

export default function BankFeeds() {
  const { can } = useAccess()
  const { ledgers } = useLedgers()
  const banks = ledgers.filter(l => l.kind === 'BANK')
  const [toastNode, toast] = useToast()
  const [rows, setRows] = useState(null)
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(null)
  const canEdit = can('integrations.manage')
  const load = useCallback(() => financeApi.bankFeeds().then(setRows).catch(e => toast(apiError(e).message, 'error')), [toast])
  useEffect(() => { load() }, [load])
  const set = (k, v) => setEdit(e => ({ ...e, [k]: v }))
  const save = async () => {
    try {
      const { id, bank_name, password_found, recent_files, last_checked, last_status, ...p } = edit // eslint-disable-line no-unused-vars
      await financeApi.saveBankFeed(id, p)
      toast('Saved')
      setEdit(null)
      load()
    } catch (e) { toast(apiError(e).message, 'error') }
  }
  const check = async f => {
    setBusy(f.id)
    try { const r = await financeApi.checkBankFeed(f.id); toast(r.last_status, r.last_status.startsWith('Problem') ? 'error' : 'success'); load() }
    catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(null) }
  }
  return (
    <Page>
      {toastNode}
      <PageBanner title="Bank feeds" compact subtitle="Statements arrive and reconcile by themselves — checked every hour while the app is running" />
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <Alert tone="info" title="Two ways to connect a bank">
          <b>Folder:</b> ask your bank for a host-to-host (H2H / SFTP) statement feed in MT940 or CAMT.053 — the bank's sync tool drops a file in a folder every day.
          Or simply save each net-banking download (Excel, CSV or PDF) into the folder. <b>E-mail:</b> most banks can e-mail a daily statement; point the feed at that
          mailbox. Each file is read once; lines already imported are skipped, the rest are matched to your entries.
        </Alert>
        <Card title="Feeds" padded={false} actions={canEdit && <button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setEdit({ ...blank, bank_ledger: banks[0]?.id || '' })}><Icon d={ic.plus} size={14} /> Add feed</button>}>
          {!rows ? <Spinner /> : rows.length === 0 ? <EmptyState title="No bank feeds yet" message="Add one for each bank account you want to reconcile automatically." /> : (
            <div style={{ display: 'grid' }}>
              {rows.map(f => (
                <div key={f.id} style={{ padding: '14px 18px', borderTop: `1px solid ${BORDER}`, display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <span><b>{f.bank_name}</b> · {f.source === 'FOLDER' ? <>folder <code style={{ fontSize: 12 }}>{f.folder_path}</code></> : <>mail {f.imap_user} @ {f.imap_host}</>} {!f.is_active && <Pill>paused</Pill>}
                      <span style={{ display: 'block', fontSize: 12.5, color: f.last_status?.startsWith('Problem') ? '#b42318' : MUTED }}>
                        {f.last_checked ? `Checked ${fmtDateTime(f.last_checked)} — ${f.last_status}` : 'Not checked yet'}</span></span>
                    <span style={{ display: 'flex', gap: 6 }}>
                      <button className="fin-btn fin-btn-outline fin-btn-sm" disabled={busy === f.id} onClick={() => check(f)}><Icon d={ic.refresh} size={14} /> {busy === f.id ? 'Checking…' : 'Check now'}</button>
                      {canEdit && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => setEdit({ ...f })}><Icon d={ic.edit} size={14} /></button>}
                      {canEdit && <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={async () => { if (window.confirm('Delete this feed? Imported statements stay.')) { await financeApi.deleteBankFeed(f.id); load() } }}><Icon d={ic.trash} size={14} /></button>}
                    </span>
                  </div>
                  {f.source === 'IMAP' && !f.password_found.imap && <Alert tone="warn">The mailbox password line <code>{f.imap_password_env || '(not named)'}</code> is not in backend\.env yet.</Alert>}
                  {f.pdf_password_env && !f.password_found.pdf && <Alert tone="warn">The PDF password line <code>{f.pdf_password_env}</code> is not in backend\.env yet.</Alert>}
                  {f.recent_files.length > 0 && (
                    <div style={{ display: 'grid', gap: 3 }}>
                      {f.recent_files.map((x, i) => (
                        <div key={i} style={{ fontSize: 12.5, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <Pill color={x.status === 'IMPORTED' ? '#067647' : '#a51f1f'} bg={x.status === 'IMPORTED' ? '#ecfdf3' : '#fdf0f0'}>{x.status === 'IMPORTED' ? 'Imported' : 'Could not read'}</Pill>
                          <span>{x.file_name}</span><span style={{ color: MUTED }}>{x.message} · {fmtDateTime(x.created_at)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
        <p style={{ fontSize: 12, color: MUTED, margin: 0 }}>Files read: CSV and Excel from any bank, MT940 (.sta / .940 / .txt), CAMT.053 (.xml) and PDF statements, including password-protected PDFs.</p>
      </div>
      <Modal open={!!edit} title={edit?.id ? 'Edit bank feed' : 'Add a bank feed'} onClose={() => setEdit(null)} width={640}
        footer={<><button className="fin-btn fin-btn-outline" onClick={() => setEdit(null)}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={!edit?.bank_ledger} onClick={save}>Save</button></>}>
        {edit && (
          <div style={{ display: 'grid', gap: 12 }}>
            <Grid min={200}>
              <Field label="Bank account" required><select className="fin-input" value={edit.bank_ledger} onChange={e => set('bank_ledger', e.target.value)}><option value="">Choose…</option>{banks.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
              <Field label="Statements come from"><select className="fin-input" value={edit.source} onChange={e => set('source', e.target.value)}><option value="FOLDER">A folder on this computer / server</option><option value="IMAP">An e-mail inbox</option></select></Field>
            </Grid>
            {edit.source === 'FOLDER' ? (
              <Field label="Folder" required hint="e.g. C:\BankFeeds\HDFC — the app reads new files here every hour (files from the last 60 days)">
                <input className="fin-input" value={edit.folder_path} onChange={e => set('folder_path', e.target.value)} placeholder="C:\BankFeeds\HDFC" />
              </Field>
            ) : (
              <Grid min={200}>
                <Field label="Mail server (IMAP)" required hint="Gmail: imap.gmail.com · Outlook: outlook.office365.com"><input className="fin-input" value={edit.imap_host} onChange={e => set('imap_host', e.target.value)} /></Field>
                <Field label="Mailbox user"><input className="fin-input" value={edit.imap_user} onChange={e => set('imap_user', e.target.value)} placeholder="statements@yourcompany.com" /></Field>
                <Field label="Password is in backend\.env as" hint="Name only — e.g. BANKMAIL_PASSWORD (use an app password)"><input className="fin-input" value={edit.imap_password_env} onChange={e => set('imap_password_env', e.target.value.toUpperCase())} /></Field>
                <Field label="Folder"><input className="fin-input" value={edit.imap_folder} onChange={e => set('imap_folder', e.target.value)} /></Field>
                <Field label="Only from" hint="The bank's sender address or domain"><input className="fin-input" value={edit.sender_filter} onChange={e => set('sender_filter', e.target.value)} placeholder="alerts@hdfcbank.net" /></Field>
              </Grid>
            )}
            <Field label="PDF statement password is in backend\.env as" hint="Only if the bank sends locked PDFs — e.g. HDFC_PDF_PASSWORD"><input className="fin-input" value={edit.pdf_password_env} onChange={e => set('pdf_password_env', e.target.value.toUpperCase())} /></Field>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={edit.is_active} onChange={e => set('is_active', e.target.checked)} /> Check this feed every hour</label>
          </div>
        )}
      </Modal>
    </Page>
  )
}
