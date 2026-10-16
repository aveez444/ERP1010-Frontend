// pages/shared/finance/Consolidation.jsx
// Group consolidation: parent + subsidiaries side by side, intercompany balances removed, goodwill and
// non-controlling interest worked out — the group Balance Sheet and Profit & Loss with Excel export.
import { Fragment, useCallback, useEffect, useState } from 'react'
import { financeApi, saveBlob } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, fmtAmt, fyStartISO, ic, todayISO, useLedgers, useToast } from './financeCore'
import { Alert, Card, DateRangeBar, EmptyState, Field, Grid, Icon, LedgerPicker, Modal, Page, PageBanner, Spinner } from './financeUI'
import { Pill, Tabs } from './p2UI'

function Statement({ data, side }) {
  const rows = side === 'BS' ? data.balance_sheet.rows : data.profit_loss.rows
  const sections = side === 'BS' ? [['L', 'Liabilities & equity'], ['A', 'Assets']] : [['INCOME', 'Income'], ['EXPENSE', 'Expenses']]
  const cols = data.companies
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="fin-table">
        <thead><tr><th>Particulars</th>{cols.map(c => <th key={c.id} style={{ textAlign: 'right' }}>{c.name}{!c.is_parent && <div style={{ fontWeight: 400, textTransform: 'none' }}>{Number(c.ownership)}%</div>}</th>)}
          <th style={{ textAlign: 'right' }}>Eliminations</th><th style={{ textAlign: 'right' }}>Group</th></tr></thead>
        <tbody>
          {sections.map(([key, title]) => {
            const part = rows.filter(r => r.side === key)
            const total = part.reduce((a, r) => a + Number(r.total), 0)
            // One heading per account group (its own balance + its sub-groups), sub-groups indented under it.
            const groups = []
            part.forEach(r => {
              let g = groups.find(x => x.name === r.group)
              if (!g) groups.push(g = { name: r.group, rows: [] })
              g.rows.push(r)
            })
            const sum = (rs, f) => rs.reduce((a, r) => a + Number(f(r) || 0), 0)
            const cell = (v, extra) => <td className="fin-num" style={extra}>{Math.abs(v) > 0.004 ? fmtAmt(v) : ''}</td>
            return (
              <Fragment key={key}>
                <tr><td colSpan={cols.length + 3} style={{ background: '#f1f5f9', fontWeight: 800, color: PRIMARY, textTransform: 'uppercase', fontSize: 11.5, letterSpacing: '.05em' }}>{title}</td></tr>
                {groups.map(g => (
                  <Fragment key={g.name}>
                    <tr className="fin-row" style={{ fontWeight: 600 }}>
                      <td style={{ paddingLeft: 14 }}>{g.name}</td>
                      {cols.map(c => <Fragment key={c.id}>{cell(sum(g.rows, r => r.values[c.id]))}</Fragment>)}
                      {cell(sum(g.rows, r => r.elimination), { color: '#8a5a00' })}
                      {cell(sum(g.rows, r => r.total), { fontWeight: 700 })}
                    </tr>
                    {g.rows.filter(r => r.sub).map(r => (
                      <tr key={`${r.group}|${r.sub}`} className="fin-row" style={{ color: '#475569' }}>
                        <td style={{ paddingLeft: 32 }}>{r.label}</td>
                        {cols.map(c => <Fragment key={c.id}>{cell(Number(r.values[c.id]))}</Fragment>)}
                        {cell(Number(r.elimination), { color: '#8a5a00' })}
                        {cell(Number(r.total))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
                <tr><td colSpan={cols.length + 2} style={{ fontWeight: 700 }}>Total {title.toLowerCase()}</td><td className="fin-num" style={{ fontWeight: 800 }}>{fmtAmt(total)}</td></tr>
              </Fragment>
            )
          })}
        </tbody>
        {side === 'PL' && (
          <tfoot>
            <tr><td>Net profit</td>{cols.map(c => <td key={c.id} className="fin-num">{fmtAmt(data.profit_loss.profit_by_company[c.id])}</td>)}<td className="fin-num">{fmtAmt(data.profit_loss.elimination)}</td><td className="fin-num">{fmtAmt(data.profit_loss.net_profit)}</td></tr>
            <tr><td colSpan={cols.length + 2}>of which non-controlling interest</td><td className="fin-num">{fmtAmt(data.profit_loss.non_controlling_share)}</td></tr>
            <tr><td colSpan={cols.length + 2}>owners of the parent</td><td className="fin-num">{fmtAmt(data.profit_loss.owners_share)}</td></tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

function GroupSetup({ group, reload, toast }) {
  const { ledgers } = useLedgers()
  const [add, setAdd] = useState(null)
  const [ic2, setIc] = useState({ company: '', ledger: '', counterparty: '' })
  const [coLedgers, setCoLedgers] = useState([])
  const companies = [{ id: 'parent', company_id: null, company: group.parent }, ...group.members]
  const allCos = [{ id: group.parent_id, name: group.parent }, ...group.members.map(m => ({ id: m.company_id, name: m.company }))]
  useEffect(() => { if (ic2.company) financeApi.groupLedgers(group.id, ic2.company).then(setCoLedgers).catch(() => setCoLedgers([])) }, [ic2.company, group.id])
  const run = async (fn, msg) => { try { await fn(); toast(msg); reload() } catch (e) { toast(apiError(e).message, 'error') } }
  return (
    <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Card title="Companies in the group" actions={<button className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => setAdd({ code: '', ownership_pct: '100', acquired_on: '', investment_ledger: '' })}><Icon d={ic.plus} size={14} /> Add a subsidiary</button>}>
        <div style={{ display: 'grid', gap: 8 }}>
          {companies.map(m => (
            <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', border: `1px solid ${BORDER}`, borderRadius: 10, padding: '10px 14px', alignItems: 'center' }}>
              <span><b>{m.company}</b> {m.id === 'parent' ? <Pill color="#1c5cab" bg="#eef5fd">parent</Pill> : <Pill>{Number(m.ownership_pct)}% owned</Pill>}
                {m.id !== 'parent' && <span style={{ display: 'block', fontSize: 12, color: MUTED }}>
                  {m.acquired_on ? `acquired ${m.acquired_on}` : 'no acquisition date'} · investment ledger: {m.investment_ledger_name || <span style={{ color: '#b42318' }}>not chosen</span>}</span>}</span>
              {m.id !== 'parent' && (
                <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input className="fin-input fin-num" style={{ width: 80, padding: '6px 8px' }} defaultValue={Number(m.ownership_pct)} aria-label="Ownership %"
                    onBlur={e => Number(e.target.value) !== Number(m.ownership_pct) && run(() => financeApi.updateGroupMember(m.id, { ownership_pct: e.target.value }), 'Saved')} />
                  <input type="date" className="fin-input" style={{ width: 150, padding: '6px 8px' }} defaultValue={m.acquired_on || ''} aria-label="Acquired on"
                    onBlur={e => e.target.value !== (m.acquired_on || '') && run(() => financeApi.updateGroupMember(m.id, { acquired_on: e.target.value || null }), 'Saved')} />
                  <div style={{ width: 220 }}><LedgerPicker ledgers={ledgers} value={m.investment_ledger} compact placeholder="Investment ledger" filter={l => l.nature === 'ASSET'}
                    onChange={id => run(() => financeApi.updateGroupMember(m.id, { investment_ledger: id }), 'Saved')} /></div>
                  <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => window.confirm(`Take ${m.company} out of the group?`) && run(() => financeApi.removeGroupMember(m.id), 'Removed')}><Icon d={ic.trash} size={14} /></button>
                </span>
              )}
            </div>
          ))}
        </div>
      </Card>
      <Card title="Intercompany ledgers" subtitle="Ledgers that hold balances or income / expenses with another group company — removed on consolidation">
        <div style={{ display: 'grid', gap: 10 }}>
          {group.intercompany.length === 0 && <p style={{ margin: 0, fontSize: 13, color: MUTED }}>None yet. Mark, for example, the parent's "Loan to Sub Ltd" and the subsidiary's "Loan from Parent Ltd".</p>}
          {group.intercompany.map(x => (
            <div key={x.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13, borderBottom: `1px solid ${BORDER}`, paddingBottom: 6 }}>
              <span><b>{x.ledger}</b> in {x.company} <span style={{ color: MUTED }}>↔ with {x.counterparty}</span></span>
              <button className="fin-btn fin-btn-ghost fin-btn-sm" onClick={() => run(() => financeApi.unmarkIntercompany(x.id), 'Removed')}><Icon d={ic.x} size={13} /></button>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <Field label="Company" style={{ width: 200 }}><select className="fin-input" value={ic2.company} onChange={e => setIc({ company: e.target.value, ledger: '', counterparty: '' })}><option value="">Choose…</option>{allCos.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Ledger" style={{ width: 240 }}><select className="fin-input" value={ic2.ledger} onChange={e => setIc(x => ({ ...x, ledger: e.target.value }))} disabled={!ic2.company}><option value="">Choose…</option>{coLedgers.map(l => <option key={l.id} value={l.id}>{l.name} ({l.group})</option>)}</select></Field>
            <Field label="Deals with" style={{ width: 200 }}><select className="fin-input" value={ic2.counterparty} onChange={e => setIc(x => ({ ...x, counterparty: e.target.value }))}><option value="">Choose…</option>{allCos.filter(c => c.id !== ic2.company).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <button className="fin-btn fin-btn-outline" disabled={!ic2.ledger || !ic2.counterparty} onClick={() => run(() => financeApi.markIntercompany(group.id, { ledger: ic2.ledger, counterparty: ic2.counterparty }), 'Marked').then(() => setIc(x => ({ ...x, ledger: '' })))}>Mark</button>
          </div>
        </div>
      </Card>
      <Modal open={!!add} title="Add a subsidiary" subtitle="Its administrator makes a link code in their Finance Settings → Phone & group" onClose={() => setAdd(null)}
        footer={<><button className="fin-btn fin-btn-outline" onClick={() => setAdd(null)}>Cancel</button>
          <button className="fin-btn fin-btn-primary" disabled={!add?.code} onClick={() => run(() => financeApi.addGroupMember(group.id, { ...add, investment_ledger: add.investment_ledger || null, acquired_on: add.acquired_on || null }), 'Added').then(() => setAdd(null))}>Add</button></>}>
        {add && (
          <Grid min={200}>
            <Field label="Link code" required><input className="fin-input" value={add.code} onChange={e => setAdd(a => ({ ...a, code: e.target.value.toUpperCase() }))} placeholder="GRP-XXXXXX-XXXXXX" /></Field>
            <Field label="We own (%)"><input className="fin-input fin-num" inputMode="decimal" value={add.ownership_pct} onChange={e => setAdd(a => ({ ...a, ownership_pct: e.target.value }))} /></Field>
            <Field label="Bought / formed on" hint="Profits before this date are pre-acquisition"><input type="date" className="fin-input" value={add.acquired_on} onChange={e => setAdd(a => ({ ...a, acquired_on: e.target.value }))} /></Field>
            <Field label="Our investment ledger"><LedgerPicker ledgers={ledgers} value={add.investment_ledger} onChange={id => setAdd(a => ({ ...a, investment_ledger: id }))} filter={l => l.nature === 'ASSET'} /></Field>
          </Grid>
        )}
      </Modal>
    </div>
  )
}

export default function Consolidation() {
  const [toastNode, toast] = useToast()
  const [groups, setGroups] = useState(null)
  const [gid, setGid] = useState('')
  const [tab, setTab] = useState('bs')
  const [range, setRange] = useState([fyStartISO(), todayISO()])
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [name, setName] = useState('')
  const load = useCallback(() => financeApi.groups3().then(g => { setGroups(g); setGid(x => x || g[0]?.id || '') }).catch(e => setErr(apiError(e).message)), [])
  useEffect(() => { load() }, [load])
  const group = groups?.find(g => g.id === gid)
  useEffect(() => {
    if (!gid || tab === 'setup') return
    setData(null)
    financeApi.consolidated(gid, { from_date: range[0], to_date: range[1] }).then(setData).catch(e => toast(apiError(e).message, 'error'))
  }, [gid, tab, range, toast, groups])
  if (err) return <Page><Alert>{err}</Alert></Page>
  if (!groups) return <Page><Spinner /></Page>
  return (
    <Page>
      {toastNode}
      <PageBanner title="Group consolidation" compact subtitle="Parent and subsidiaries as one: intercompany balances removed, goodwill and minority interest worked out" />
      {groups.length === 0 ? (
        <Card title="Make your first group">
          <div style={{ display: 'grid', gap: 10 }}>
            <p style={{ margin: 0, fontSize: 13.5 }}>This company is the parent. Give the group a name, then add each subsidiary with the link code its administrator makes.</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input className="fin-input" style={{ maxWidth: 300 }} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. ApoCorp Group" />
              <button className="fin-btn fin-btn-primary" disabled={!name.trim()} onClick={async () => { try { await financeApi.createGroup3(name.trim()); load(); setTab('setup') } catch (e) { toast(apiError(e).message, 'error') } }}>Create group</button>
            </div>
          </div>
        </Card>
      ) : <>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 14 }}>
          {groups.length > 1 && <Field label="Group" style={{ width: 220 }}><select className="fin-input" value={gid} onChange={e => setGid(e.target.value)}>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>}
          {tab !== 'setup' && <DateRangeBar from={range[0]} to={range[1]} onChange={(f, t) => setRange([f, t])} />}
          {tab !== 'setup' && data && <button className="fin-btn fin-btn-outline" onClick={async () => saveBlob(await financeApi.consolidatedExcel(gid, { from_date: range[0], to_date: range[1] }), 'Consolidated.xlsx')}><Icon d={ic.download} size={14} /> Excel</button>}
        </div>
        <Tabs value={tab} onChange={setTab} tabs={[['bs', 'Group Balance Sheet'], ['pl', 'Group Profit & Loss'], ['setup', 'Companies & intercompany']]} />
        {tab === 'setup' && group && <GroupSetup group={group} reload={load} toast={toast} />}
        {tab !== 'setup' && (!data ? <Spinner /> : (
          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
            {data.companies.length < 2 && <Alert tone="info">Only the parent is in this group yet. Add subsidiaries under Companies &amp; intercompany.</Alert>}
            <div style={{ display: 'grid', gap: 6 }}>
              {data.checks.map((c, i) => <Alert key={i} tone={c.ok ? 'success' : 'warn'}>{c.text}</Alert>)}
              {data.notes.map((n, i) => <Alert key={`n${i}`} tone="info">{n}</Alert>)}
            </div>
            <Card padded={false}><Statement data={data} side={tab === 'bs' ? 'BS' : 'PL'} /></Card>
            {tab === 'bs' && <p style={{ margin: 0, fontSize: 12.5, color: MUTED }}>Total assets ₹{fmtAmt(data.balance_sheet.total_assets)} · total liabilities &amp; equity ₹{fmtAmt(data.balance_sheet.total_liabilities)}.</p>}
            <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Limits: {data.limits.join(' ')}</p>
          </div>
        ))}
      </>}
    </Page>
  )
}
