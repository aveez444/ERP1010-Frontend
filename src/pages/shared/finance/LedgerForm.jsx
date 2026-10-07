// pages/shared/finance/LedgerForm.jsx
// Create / edit ledger modal. Shows party, bank or tax sections depending on the chosen group.
import { useEffect, useMemo, useState } from 'react'
import { INDIAN_STATES } from '../../../constants/indianStates'
import { financeApi } from './financeApi'
import { MUTED, apiError, groupOptions, resolveGroup } from './financeCore'
import { Alert, AmountInput, Field, Grid, Modal } from './financeUI'

const EMPTY = {
  name: '', alias: '', group: '', opening_balance: '', opening_side: 'DR', is_bill_wise: true, credit_days: 0,
  gstin: '', pan: '', state: '', contact_person: '', email: '', phone: '', address: '',
  bank_name: '', account_number: '', ifsc: '', branch: '', tax_type: '', tax_rate: 0,
  cost_centre_required: false, is_active: true,
  pincode: '', currency: '', tds_section: '', deductee_type: '', ldc_rate: '', ldc_certificate: '', ldc_valid_to: '',
  credit_limit: '', is_msme: false,
}
const NULLABLE = ['currency', 'tds_section', 'ldc_rate', 'ldc_valid_to', 'credit_limit']

export default function LedgerForm({ open, onClose, onSaved, ledger, initialName = '', initialGroupId = '', groups: groupsProp }) {
  const [groups, setGroups] = useState(groupsProp || [])
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [sections, setSections] = useState([])
  const [currencies, setCurrencies] = useState([])

  useEffect(() => { if (groupsProp) setGroups(groupsProp) }, [groupsProp])
  useEffect(() => {
    if (!open) return
    financeApi.tdsSections().then(setSections).catch(() => {})
    financeApi.currencies().then(setCurrencies).catch(() => {})
  }, [open])
  useEffect(() => {
    if (!open) return
    setError(null)
    if (!groupsProp) financeApi.groups().then(setGroups).catch(() => {})
    setForm(ledger ? { ...EMPTY, ...Object.fromEntries(Object.entries(ledger).map(([k, v]) => [k, v === null ? '' : v])), opening_balance: ledger.opening_balance === '0.00' ? '' : ledger.opening_balance }
      : { ...EMPTY, name: initialName, group: initialGroupId })
  }, [open, ledger, initialName, initialGroupId, groupsProp])

  const options = useMemo(() => groupOptions(groups), [groups])
  const { kind, nature } = resolveGroup(groups, form.group)
  const isParty = kind === 'CUSTOMER' || kind === 'VENDOR'
  const isPL = nature === 'INCOME' || nature === 'EXPENSE'
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const save = async () => {
    if (!form.name.trim()) return setError('Enter a ledger name.')
    if (!form.group) return setError('Choose the group this ledger belongs to.')
    setSaving(true)
    setError(null)
    const payload = {
      ...form, name: form.name.trim(), opening_balance: isPL ? '0' : (form.opening_balance || '0'),
      credit_days: Number(form.credit_days || 0), tax_rate: form.tax_rate || 0,
      is_bill_wise: isParty ? form.is_bill_wise : false,
    }
    ;['id', 'code', 'kind', 'nature', 'group_name', 'balance', 'has_entries', 'created_by_name', 'created_at', 'updated_at', 'is_system', 'currency_code', 'tds_section_code'].forEach(k => delete payload[k])
    NULLABLE.forEach(k => { if (payload[k] === '' || payload[k] === undefined) payload[k] = null })
    try {
      const saved = ledger ? await financeApi.updateLedger(ledger.id, payload) : await financeApi.createLedger(payload)
      onSaved?.(saved)
      onClose()
    } catch (e) {
      setError(apiError(e).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} width={720}
      title={ledger ? `Edit ledger — ${ledger.name}` : 'Create ledger'}
      subtitle={ledger?.is_system ? 'System ledger: name and group are fixed.' : 'A ledger is an account — a bank, a customer, an expense head.'}
      footer={<>
        <button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button>
        <button className="fin-btn fin-btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : ledger ? 'Save changes' : 'Create ledger'}</button>
      </>}>
      <div style={{ display: 'grid', gap: 14 }} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save() }}>
        {error && <Alert>{error}</Alert>}
        <Grid min={220}>
          <Field label="Ledger name" required>
            <input id="ledger-name" autoFocus className="fin-input" value={form.name} disabled={ledger?.is_system} onChange={e => set('name', e.target.value)} placeholder="e.g. HDFC Bank Current A/c" />
          </Field>
          <Field label="Under group" required hint={kind !== 'GENERAL' ? `Behaves as: ${kind.toLowerCase()}` : undefined}>
            <select id="ledger-group" className="fin-input" value={form.group} disabled={ledger?.is_system} onChange={e => set('group', e.target.value)}>
              <option value="">Select group…</option>
              {options.map(g => <option key={g.id} value={g.id}>{'   '.repeat(g.depth)}{g.name}</option>)}
            </select>
          </Field>
          <Field label="Alias / short name">
            <input id="ledger-alias" className="fin-input" value={form.alias} onChange={e => set('alias', e.target.value)} />
          </Field>
        </Grid>

        {!isPL && form.group && (
          <Grid min={200}>
            <Field label="Opening balance" hint="Balance on the day your books start">
              <AmountInput id="ledger-opening" value={form.opening_balance} onChange={v => set('opening_balance', v)} />
            </Field>
            <Field label="Opening side">
              <select id="ledger-opening-side" className="fin-input" value={form.opening_side} onChange={e => set('opening_side', e.target.value)}>
                <option value="DR">Dr — they owe us / we own it</option>
                <option value="CR">Cr — we owe them</option>
              </select>
            </Field>
          </Grid>
        )}

        {isParty && (
          <fieldset style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 14px', display: 'grid', gap: 12 }}>
            <legend style={{ fontSize: 12, fontWeight: 700, color: MUTED, padding: '0 6px' }}>{kind === 'CUSTOMER' ? 'Customer details' : 'Supplier details'}</legend>
            <Grid min={180}>
              <Field label="GSTIN"><input id="ledger-gstin" className="fin-input" maxLength={15} value={form.gstin} onChange={e => set('gstin', e.target.value.toUpperCase())} /></Field>
              <Field label="PAN"><input id="ledger-pan" className="fin-input" maxLength={10} value={form.pan} onChange={e => set('pan', e.target.value.toUpperCase())} /></Field>
              <Field label="State" hint="Decides CGST+SGST or IGST">
                <select id="ledger-state" className="fin-input" value={form.state} onChange={e => set('state', e.target.value)}>
                  <option value="">Select state…</option>
                  {INDIAN_STATES.map(s => <option key={s.code} value={s.name}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Credit days"><input id="ledger-credit-days" type="number" min="0" className="fin-input" value={form.credit_days} onChange={e => set('credit_days', e.target.value)} /></Field>
              {kind === 'CUSTOMER' && <Field label="Credit limit" hint="Most they may owe you. Blank = no limit"><AmountInput id="ledger-credit-limit" value={form.credit_limit ?? ''} placeholder="No limit" onChange={v => set('credit_limit', v)} /></Field>}
              {kind === 'VENDOR' && (
                <Field label="MSME supplier" hint="Registered under the MSMED Act — pay within 45 days (43B(h))">
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, padding: '9px 0' }}>
                    <input id="ledger-msme" type="checkbox" checked={!!form.is_msme} onChange={e => set('is_msme', e.target.checked)} /> Yes, Udyam registered
                  </label>
                </Field>
              )}
              <Field label="Contact person"><input id="ledger-contact" className="fin-input" value={form.contact_person} onChange={e => set('contact_person', e.target.value)} /></Field>
              <Field label="Phone"><input id="ledger-phone" className="fin-input" value={form.phone} onChange={e => set('phone', e.target.value)} /></Field>
              <Field label="Email"><input id="ledger-email" type="email" className="fin-input" value={form.email} onChange={e => set('email', e.target.value)} /></Field>
            </Grid>
            <Grid min={180}>
              <Field label="Address" style={{ gridColumn: 'span 2' }}><textarea id="ledger-address" rows={2} className="fin-input" value={form.address} onChange={e => set('address', e.target.value)} /></Field>
              <Field label="PIN code" hint="Needed for e-invoices"><input id="ledger-pin" className="fin-input" maxLength={6} value={form.pincode} onChange={e => set('pincode', e.target.value.replace(/\D/g, ''))} /></Field>
              {currencies.length > 1 && (
                <Field label="Currency" hint="For overseas parties">
                  <select id="ledger-currency" className="fin-input" value={form.currency || ''} onChange={e => set('currency', e.target.value)}>
                    <option value="">Rupees (INR)</option>
                    {currencies.filter(c => !c.is_base).map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
                  </select>
                </Field>
              )}
            </Grid>
            <Grid min={180}>
              <Field label={kind === 'VENDOR' ? 'TDS section (deduct on bills)' : 'TCS section (collect on sales)'} hint="Leave blank if it does not apply">
                <select id="ledger-tds" className="fin-input" value={form.tds_section || ''} onChange={e => set('tds_section', e.target.value)}>
                  <option value="">None</option>
                  {sections.filter(x => x.nature === (kind === 'VENDOR' ? 'TDS' : 'TCS') && x.is_active).map(x => <option key={x.id} value={x.id}>{x.code} · {x.description}</option>)}
                </select>
              </Field>
              {form.tds_section && (<>
                <Field label="Deductee type" hint="Blank = worked out from the PAN">
                  <select id="ledger-deductee" className="fin-input" value={form.deductee_type || ''} onChange={e => set('deductee_type', e.target.value)}>
                    <option value="">From PAN</option><option value="COMPANY">Company</option><option value="INDIVIDUAL">Individual / HUF</option><option value="FIRM">Firm / LLP</option><option value="OTHERS">Others</option>
                  </select>
                </Field>
                <Field label="Lower deduction rate %" hint="Section 197 certificate, if any"><input id="ledger-ldc" className="fin-input" value={form.ldc_rate || ''} onChange={e => set('ldc_rate', e.target.value)} /></Field>
                <Field label="Certificate no."><input id="ledger-ldc-no" className="fin-input" value={form.ldc_certificate || ''} onChange={e => set('ldc_certificate', e.target.value)} /></Field>
                <Field label="Valid till"><input id="ledger-ldc-to" type="date" className="fin-input" value={form.ldc_valid_to || ''} onChange={e => set('ldc_valid_to', e.target.value)} /></Field>
              </>)}
            </Grid>
            {form.tds_section && !form.pan && <Alert tone="warn">No PAN — the higher “no PAN” rate will be deducted.</Alert>}
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
              <input id="ledger-billwise" type="checkbox" checked={form.is_bill_wise} onChange={e => set('is_bill_wise', e.target.checked)} />
              Track bill-by-bill (recommended — shows exactly which invoices are pending)
            </label>
          </fieldset>
        )}

        {kind === 'VENDOR' && (
          <fieldset style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 14px' }}>
            <legend style={{ fontSize: 12, fontWeight: 700, color: MUTED, padding: '0 6px' }}>Supplier's bank account (for NEFT / RTGS payment runs)</legend>
            <Grid min={180}>
              <Field label="Bank name"><input id="ledger-v-bank" className="fin-input" value={form.bank_name} onChange={e => set('bank_name', e.target.value)} /></Field>
              <Field label="Account number"><input id="ledger-v-acno" className="fin-input" value={form.account_number} onChange={e => set('account_number', e.target.value.replace(/\s/g, ''))} /></Field>
              <Field label="IFSC" hint="11 characters, e.g. HDFC0001234"><input id="ledger-v-ifsc" className="fin-input" maxLength={11} value={form.ifsc} onChange={e => set('ifsc', e.target.value.toUpperCase())} /></Field>
            </Grid>
            <p style={{ margin: '8px 0 0', fontSize: 11.5, color: MUTED }}>A change here is recorded in the audit trail and flagged by Guardian — confirm new bank details with the supplier by phone before paying.</p>
          </fieldset>
        )}

        {kind === 'BANK' && (
          <fieldset style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 14px' }}>
            <legend style={{ fontSize: 12, fontWeight: 700, color: MUTED, padding: '0 6px' }}>Bank details</legend>
            <Grid min={180}>
              <Field label="Bank name"><input id="ledger-bank" className="fin-input" value={form.bank_name} onChange={e => set('bank_name', e.target.value)} /></Field>
              <Field label="Account number"><input id="ledger-acno" className="fin-input" value={form.account_number} onChange={e => set('account_number', e.target.value)} /></Field>
              <Field label="IFSC"><input id="ledger-ifsc" className="fin-input" maxLength={11} value={form.ifsc} onChange={e => set('ifsc', e.target.value.toUpperCase())} /></Field>
              <Field label="Branch"><input id="ledger-branch" className="fin-input" value={form.branch} onChange={e => set('branch', e.target.value)} /></Field>
              {currencies.length > 1 && (
                <Field label="Account currency" hint="For EEFC / foreign accounts">
                  <select id="ledger-bank-currency" className="fin-input" value={form.currency || ''} onChange={e => set('currency', e.target.value)}>
                    <option value="">Rupees (INR)</option>
                    {currencies.filter(c => !c.is_base).map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
                  </select>
                </Field>
              )}
            </Grid>
          </fieldset>
        )}

        {kind === 'TAX' && (
          <Grid min={180}>
            <Field label="Tax type">
              <select id="ledger-tax-type" className="fin-input" value={form.tax_type} onChange={e => set('tax_type', e.target.value)}>
                <option value="">—</option>
                {['CGST', 'SGST', 'IGST', 'CESS', 'TDS', 'TCS', 'OTHER'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Rate %"><input id="ledger-tax-rate" type="number" step="0.01" min="0" className="fin-input" value={form.tax_rate} onChange={e => set('tax_rate', e.target.value)} /></Field>
          </Grid>
        )}

        <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', fontSize: 13 }}>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input id="ledger-cc" type="checkbox" checked={form.cost_centre_required} onChange={e => set('cost_centre_required', e.target.checked)} />
            Require a cost centre on every entry
          </label>
          {ledger && !ledger.is_system && (
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input id="ledger-active" type="checkbox" checked={form.is_active} onChange={e => set('is_active', e.target.checked)} />
              Active
            </label>
          )}
        </div>
      </div>
    </Modal>
  )
}
