// pages/shared/finance/SettingsP2.jsx
// Finance Settings → Automation & AI: the AI switch, GST-credit payment hold, credit-limit rule, overdue interest and UPI details.
import { useEffect, useState } from 'react'
import { financeApi } from './financeApi'
import { MUTED, apiError, ic, useLedgers } from './financeCore'
import { Alert, Card, Field, Grid, Icon, LedgerPicker } from './financeUI'

export function AutomationSettings({ settings, canEdit, onSaved, toast }) {
  const { ledgers } = useLedgers()
  const [f, setF] = useState(settings)
  const [ai, setAi] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => setF(settings), [settings])
  const [gsp, setGsp] = useState(null)
  useEffect(() => { financeApi.aiStatus().then(setAi).catch(() => {}); financeApi.gspStatus().then(setGsp).catch(() => {}) }, [settings])
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  const save = async () => {
    setBusy(true)
    try {
      onSaved(await financeApi.updateSettings({
        ai_enabled: !!f.ai_enabled, itc_hold_mode: f.itc_hold_mode, credit_limit_mode: f.credit_limit_mode,
        overdue_interest_rate: f.overdue_interest_rate || 0, interest_ledger: f.interest_ledger || null,
        upi_id: (f.upi_id || '').trim(), upi_name: (f.upi_name || '').trim(),
        inventory_enabled: !!f.inventory_enabled, negative_stock_mode: f.negative_stock_mode, gsp_mode: f.gsp_mode,
      }))
      toast('Saved')
    } catch (e) { toast(apiError(e).message, 'error') } finally { setBusy(false) }
  }
  const radio = (field, value, label, hint) => (
    <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, cursor: canEdit ? 'pointer' : 'default' }}>
      <input type="radio" name={field} disabled={!canEdit} checked={f[field] === value} onChange={() => set(field, value)} style={{ marginTop: 3 }} />
      <span><b>{label}</b><span style={{ display: 'block', color: MUTED, fontSize: 12 }}>{hint}</span></span>
    </label>
  )
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title="AI (Claude by Anthropic)" subtitle="Reads scanned bills and photos, answers any question in Ask your books, writes variance commentary">
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          {ai && !ai.key_present && (
            <Alert tone="warn" title="No API key on this computer">
              Add a line <code>ANTHROPIC_API_KEY=your-key</code> to <code>backend\.env</code> and restart the app. The Phase 2 guide shows how, step by step.
            </Alert>
          )}
          {ai?.key_present && <Alert tone={ai.enabled ? 'success' : 'info'}>{ai.enabled ? `AI is on — model ${ai.model}.` : 'An API key is installed. Switch AI on below to use it.'}</Alert>}
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13 }}>
            <input type="checkbox" disabled={!canEdit} checked={!!f.ai_enabled} onChange={e => set('ai_enabled', e.target.checked)} style={{ marginTop: 3 }} />
            <span><b>Allow AI features</b><span style={{ display: 'block', color: MUTED, fontSize: 12 }}>
              When on, uploaded bills and the figures needed to answer a question are sent to Anthropic's API. Nothing is stored in the AI; every question is logged here.
              Everything still works with AI off — bills from computer-made PDFs are read offline and common questions are answered offline.</span></span>
          </label>
        </div>
      </Card>
      <Card title="Hold payments when GST credit is at risk" subtitle="Based on the GSTR-2B files you import">
        <div style={{ display: 'grid', gap: 10 }}>
          {radio('itc_hold_mode', 'OFF', 'Off', 'No check.')}
          {radio('itc_hold_mode', 'WARN', 'Warn (recommended)', 'The payment screen shows how much GST is at risk and the safe amount to pay.')}
          {radio('itc_hold_mode', 'HOLD', 'Hold', 'A payment that would eat into the held-back GST cannot be posted.')}
        </div>
      </Card>
      <Card title="Customer credit limits" subtitle="Set limits per customer in Collections → Credit limits or on the ledger">
        <div style={{ display: 'grid', gap: 10 }}>
          {radio('credit_limit_mode', 'OFF', 'Off', 'Limits are shown but never checked.')}
          {radio('credit_limit_mode', 'WARN', 'Warn (recommended)', 'The sales screen warns when an invoice takes a customer over their limit.')}
          {radio('credit_limit_mode', 'BLOCK', 'Block', 'An invoice above the limit cannot be posted until the customer pays or the limit is raised.')}
        </div>
      </Card>
      <Card title="Collections">
        <Grid min={220}>
          <Field label="Interest on overdue bills (% a year)" hint="Printed in final reminders; used by Interest on overdue. MSMED Act allows 3× the RBI bank rate.">
            <input className="fin-input" inputMode="decimal" disabled={!canEdit} value={f.overdue_interest_rate ?? ''} onChange={e => set('overdue_interest_rate', e.target.value.replace(/[^\d.]/g, ''))} />
          </Field>
          <Field label="Interest income ledger" hint="Blank = 'Interest on Late Payments' is created for you">
            <LedgerPicker ledgers={ledgers} disabled={!canEdit} value={f.interest_ledger} onChange={id => set('interest_ledger', id)} filter={l => l.nature === 'INCOME'} />
          </Field>
          <Field label="Your UPI ID" hint="e.g. apocorp@hdfcbank — puts a pay link and QR code in reminders">
            <input className="fin-input" disabled={!canEdit} value={f.upi_id || ''} onChange={e => set('upi_id', e.target.value.trim())} />
          </Field>
          <Field label="Name shown in the UPI app"><input className="fin-input" disabled={!canEdit} value={f.upi_name || ''} onChange={e => set('upi_name', e.target.value)} placeholder={f.legal_name || ''} /></Field>
        </Grid>
        <p style={{ fontSize: 12, color: MUTED, margin: '10px 0 0' }}>E-mail reminders are sent from the server when e-mail is set up in backend\.env ({ai?.email_ready ? 'set up' : 'not set up — reminders open in your own e-mail app instead'}). WhatsApp reminders always open WhatsApp with the message ready for you to press Send.</p>
      </Card>
      <Card title="Inventory" subtitle="Count stock from the item rows of purchase and sales vouchers">
        <div style={{ display: 'grid', gap: 10 }}>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13 }}>
            <input type="checkbox" disabled={!canEdit} checked={!!f.inventory_enabled} onChange={e => set('inventory_enabled', e.target.checked)} style={{ marginTop: 3 }} />
            <span><b>Keep stock</b><span style={{ display: 'block', color: MUTED, fontSize: 12 }}>Item rows that name a stock item move stock in and out of a godown when the voucher is posted. Stock is valued at weighted-average cost; the month-end close posts the closing-stock journal.</span></span>
          </label>
          {radio('negative_stock_mode', 'OFF', 'Selling more than in stock: allowed', 'No check.')}
          {radio('negative_stock_mode', 'WARN', 'Warn (recommended)', 'The sales screen shows the quantity in stock.')}
          {radio('negative_stock_mode', 'BLOCK', 'Block', 'A sale cannot be posted when the godown does not have enough.')}
        </div>
      </Card>
      <Card title="E-invoice and e-way bill — direct connection" subtitle="Generate the IRN and e-way bill from the invoice screen, without uploading JSON files">
        <div style={{ display: 'grid', gap: 10 }}>
          {radio('gsp_mode', 'OFF', 'Off', 'Download the JSON and upload it on the portal yourself (as before).')}
          {radio('gsp_mode', 'SANDBOX', 'Practice (sandbox)', 'A built-in simulator gives IRNs and e-way bill numbers that are NOT registered — for training only.')}
          {radio('gsp_mode', 'LIVE', 'Live', 'Calls the government e-invoice system through your GSP with the login in backend\\.env.')}
          {gsp && f.gsp_mode === 'LIVE' && gsp.gstins.some(g => g.missing.length) && (
            <Alert tone="warn" title={"Lines missing in backend\\.env"}>{gsp.gstins.filter(g => g.missing.length).map(g => <div key={g.gstin}>{g.gstin}: {g.missing.join(', ')}</div>)}</Alert>
          )}
        </div>
      </Card>
      {canEdit && <div><button className="fin-btn fin-btn-primary" disabled={busy} onClick={save}><Icon d={ic.check} size={14} /> {busy ? 'Saving…' : 'Save'}</button></div>}
    </div>
  )
}
