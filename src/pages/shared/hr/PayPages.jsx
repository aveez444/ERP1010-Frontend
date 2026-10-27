// pages/shared/hr/PayPages.jsx — payroll runs, run detail, salary structures, payslip, my pay & tax, loans, full & final,
// tax declarations. (HR V1 — expense claims come in a later version.)
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import logo from '../../../assets/apoCorp-logo.png'
import { ChartCard, GradientBars, SERIES, inrShort as axisInr } from '../../../components/charts'
import { MONTH_NAMES, PRIMARY, decimal, download, fmtDate, fmtDateTime, hr, inr, inrShort, run, todayISO, useHr, useLoad } from './hrCore'
import { SalaryBreakup } from './EmployeeForm'
import { Alert, Badge, Card, Check, Cols, Confirm, Drawer, Empty, EmployeePicker, Field, Grid, Icon, Input, KV, Modal, Page, PageBanner, Pill, Select, Spinner, Stat, Table, Tabs, Textarea } from './hrUI'
import { ic } from './hrIcons'

// ─────────────────────────────────────────────────────────────────────────────
export function PayrollRuns() {
  const { base, can } = useHr()
  const navigate = useNavigate()
  const { data, loading } = useLoad(() => hr.get('payroll/runs/'), [])
  const now = new Date()
  const [nm, setNm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 })
  const start = async () => {
    const r = await run(hr.post('payroll/runs/', nm))
    navigate(`${base}/payroll/runs/${r.id}`)
  }
  const chart = (data || []).filter(r => ['APPROVED', 'PAID'].includes(r.status)).slice(0, 12).reverse()
  return (
    <Page>
      <PageBanner title="Payroll" compact subtitle="Monthly salary with PF, ESI, professional tax and income tax worked out automatically from attendance and leave."
        actions={can('payroll.run') && <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select className="hr-input" style={{ width: 130 }} value={nm.month} onChange={e => setNm(x => ({ ...x, month: Number(e.target.value) }))}>{MONTH_NAMES.map((mn, i) => <option key={mn} value={i + 1}>{mn}</option>)}</select>
          <select className="hr-input" style={{ width: 95 }} value={nm.year} onChange={e => setNm(x => ({ ...x, year: Number(e.target.value) }))}>{[nm.year - 1, now.getFullYear(), now.getFullYear() + 1].map(y => <option key={y}>{y}</option>)}</select>
          <button className="hr-btn hr-btn-white" onClick={start}><Icon d={ic.play} />Open payroll</button>
        </div>} />
      {chart.length > 1 && (
        <ChartCard title="Payroll cost by month" style={{ marginBottom: 16 }}>
          <GradientBars data={chart.map(r => ({ m: `${MONTH_NAMES[r.month - 1].slice(0, 3)} ${String(r.year).slice(2)}`, Net: Number(r.total_net), Deductions: Number(r.total_deductions), Employer: Number(r.total_employer) }))}
            xKey="m" stack height={240} valueFormat={inrShort} axisFormat={axisInr}
            series={[{ key: 'Net', label: 'Net pay', color: SERIES[0] }, { key: 'Deductions', label: 'Deductions (PF, ESI, PT, TDS…)', color: SERIES[2] }, { key: 'Employer', label: 'Employer PF / ESI', color: SERIES[1] }]} />
        </ChartCard>
      )}
      <Card padded={false}>
        {loading ? <Spinner /> : (
          <Table rows={data} onRow={r => navigate(`${base}/payroll/runs/${r.id}`)} empty="No payroll yet — open the first month above." columns={[
            { key: 'p', label: 'Month', render: r => <b>{r.period_label}</b> },
            { key: 's', label: 'Status', render: r => <Badge status={r.status} label={r.status_label} small /> },
            { key: 'e', label: 'People', align: 'right', render: r => r.employees },
            { key: 'g', label: 'Gross', align: 'right', render: r => inr(r.total_gross) },
            { key: 'd', label: 'Deductions', align: 'right', render: r => inr(r.total_deductions) },
            { key: 'n', label: 'Net pay', align: 'right', render: r => <b>{inr(r.total_net)}</b> },
            { key: 'c', label: 'Employer cost', align: 'right', render: r => inr(r.total_employer) },
            { key: 'by', label: 'Approved by', render: r => (r.approved_by_name ? `${r.approved_by_name}, ${fmtDate(r.approved_at)}` : '—') },
          ]} />
        )}
      </Card>
    </Page>
  )
}

const STEPS = [['DRAFT', 'Open'], ['CALCULATED', 'Calculated'], ['APPROVED', 'Approved'], ['PAID', 'Paid']]

export function PayrollRun() {
  const { id } = useParams()
  const { base, can, lookups } = useHr()
  const navigate = useNavigate()
  const { data: r, loading, reload, setData } = useLoad(() => hr.get(`payroll/runs/${id}/`), [id])
  const [tab, setTab] = useState('payslips')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [inputOpen, setInputOpen] = useState(false)
  const [paid, setPaid] = useState(false)
  const [q, setQ] = useState('')
  if (loading && !r) return <Page><Spinner /></Page>
  if (!r) return <Page><Alert>Not found.</Alert></Page>
  const act = async (path, msg) => {
    setBusy(true)
    try { setData(await run(hr.post(`payroll/runs/${id}/${path}/`), msg)) } catch { /* toast */ } finally { setBusy(false) }
  }
  const step = STEPS.findIndex(s => s[0] === r.status)
  const locked = ['APPROVED', 'PAID'].includes(r.status)
  const slips = (r.payslips || []).filter(p => !q || `${p.employee_name} ${p.employee_code} ${p.department}`.toLowerCase().includes(q.toLowerCase()))
  const fname = `${r.year}-${String(r.month).padStart(2, '0')}`
  return (
    <Page wide>
      <PageBanner eyebrow="Payroll" title={`Payroll — ${r.period_label}`} compact
        subtitle={r.calculated_at ? `Calculated ${fmtDateTime(r.calculated_at)} by ${r.calculated_by_name}${r.approved_by_name ? ` · approved by ${r.approved_by_name}` : ''}${r.paid_on ? ` · paid ${fmtDate(r.paid_on)} (${r.payment_reference})` : ''}` : 'Not calculated yet'}
        actions={<>
          <button className="hr-btn hr-btn-glass" onClick={() => navigate(`${base}/payroll`)}>All months</button>
          {can('payroll.run') && !locked && <button className="hr-btn hr-btn-white" disabled={busy} onClick={() => act('calculate', 'Payroll calculated.')}><Icon d={ic.refresh} />{busy ? 'Working…' : r.status === 'DRAFT' ? 'Calculate' : 'Recalculate'}</button>}
          {can('payroll.approve') && r.status === 'CALCULATED' && <button className="hr-btn hr-btn-success" disabled={busy} onClick={() => setConfirm('approve')}><Icon d={ic.check} />Approve</button>}
          {can('payroll.approve') && r.status === 'APPROVED' && <button className="hr-btn hr-btn-white" onClick={() => setPaid(true)}>Mark as paid</button>}
          {can('payroll.approve') && r.status === 'APPROVED' && <button className="hr-btn hr-btn-glass" onClick={() => setConfirm('reopen')}>Re-open</button>}
        </>}>
        <div style={{ display: 'flex', gap: 0, marginTop: 16, maxWidth: 620 }}>
          {STEPS.map(([k, l], i) => (
            <div key={k} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 26, height: 26, borderRadius: 13, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800, background: i <= step ? '#12b76a' : 'rgba(255,255,255,.15)', color: '#fff' }}>{i < step ? '✓' : i + 1}</span>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: i <= step ? '#fff' : '#94a3b8' }}>{l}</span>
              {i < STEPS.length - 1 && <span style={{ flex: 1, height: 2, background: i < step ? '#12b76a' : 'rgba(255,255,255,.2)', margin: '0 8px' }} />}
            </div>
          ))}
        </div>
      </PageBanner>

      {r.status === 'DRAFT' && <Alert tone="info" style={{ marginBottom: 14 }}>Press <b>Calculate</b>. Attendance for the month is worked out first; days still to come count as present. Add incentives, overtime or one-off deductions under <b>One-off amounts</b> before calculating.</Alert>}
      <Grid min={170} style={{ marginBottom: 14 }}>
        <Stat label="People" value={r.employees} sub={r.previous ? `${r.previous.employees} last month` : undefined} />
        <Stat label="Gross pay" value={inrShort(r.total_gross)} sub={r.previous ? `${inrShort(r.previous.gross)} in ${r.previous.period}` : undefined} />
        <Stat label="Deductions" value={inrShort(r.total_deductions)} />
        <Stat label="Net to bank" value={inrShort(r.total_net)} tone="good" />
        <Stat label="Employer PF / ESI" value={inrShort(r.total_employer)} />
        <Stat label="Total cost" value={inrShort(Number(r.total_gross) + Number(r.total_employer))} />
      </Grid>
      {r.warnings?.length > 0 && (
        <Alert tone="warn" title={`${r.warnings.length} thing(s) to check before approving`} style={{ marginBottom: 14 }}>
          <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{r.warnings.slice(0, 12).map((w, i) => <li key={i}><b>{w.name}:</b> {w.message}</li>)}</ul>
        </Alert>
      )}
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'payslips', label: 'Payslips', count: r.payslips?.length }, { value: 'inputs', label: 'One-off amounts', count: r.inputs?.length },
        r.variances && { value: 'variance', label: 'Changes vs last month', count: r.variances.length },
        r.statutory && { value: 'statutory', label: 'PF / ESI / PT / TDS' }, r.accounting && { value: 'accounting', label: 'Accounting entry' },
        r.payslips?.length > 0 && { value: 'files', label: 'Bank & statutory files' },
      ]} />
      {tab === 'payslips' && (
        <Card padded={false}>
          <div style={{ padding: 12, borderBottom: '1px solid #e2e8f0' }}><input className="hr-input" style={{ maxWidth: 300 }} placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} /></div>
          <Table rows={slips} onRow={p => navigate(`${base}/payroll/payslip/${p.id}`)} empty="Calculate the payroll to see payslips." columns={[
            { key: 'emp', label: 'Employee', render: p => <span><b>{p.employee_name}</b><span style={{ display: 'block', fontSize: 11.5, color: '#64748b' }}>{p.employee_code} · {p.department}</span></span> },
            { key: 'days', label: 'Paid days', align: 'right', render: p => <span>{decimal(p.paid_days)}<span style={{ color: '#94a3b8' }}>/{decimal(p.days_in_period)}</span></span> },
            { key: 'lop', label: 'LOP', align: 'right', render: p => (Number(p.lop_days) ? <span style={{ color: '#b42318', fontWeight: 700 }}>{decimal(p.lop_days)}</span> : '—') },
            { key: 'gross', label: 'Gross', align: 'right', render: p => inr(p.gross) },
            { key: 'tds', label: 'TDS', align: 'right', render: p => (Number(p.tds) ? inr(p.tds) : '—') },
            { key: 'ded', label: 'Deductions', align: 'right', render: p => inr(p.total_deductions) },
            { key: 'net', label: 'Net pay', align: 'right', render: p => <b>{inr(p.net_pay)}</b> },
            { key: 'hold', label: '', render: p => (p.on_hold ? <Pill color="#b42318" bg="#fef3f2" style={{ cursor: 'help' }}>On hold</Pill>
              : (!locked && can('payroll.run') ? <button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={async ev => { ev.stopPropagation(); const reason = window.prompt('Why hold this salary?'); if (reason !== null) { await run(hr.post(`payroll/runs/${id}/hold/`, { employee: p.employee, hold: true, reason }), 'Held.'); reload() } }}>Hold</button> : null)) },
          ]} />
        </Card>
      )}
      {tab === 'inputs' && (
        <Card padded={false} title="One-off amounts for this month" subtitle="Incentives, overtime, bonus, arrears, other deductions, or a loss-of-pay correction."
          actions={!locked && can('payroll.run') && <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => setInputOpen(true)}><Icon d={ic.plus} />Add</button>}>
          <Table rows={r.inputs} empty="None." columns={[
            { key: 'e', label: 'Employee', render: x => x.employee_name }, { key: 'c', label: 'What', render: x => x.component_name || 'Loss-of-pay correction' },
            { key: 'a', label: 'Amount', align: 'right', render: x => (x.component ? inr(x.amount) : `${x.lop_days_override} LOP days`) }, { key: 'n', label: 'Note', render: x => x.note },
            { key: 'x', label: '', render: x => !locked && <button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={async () => { await run(hr.del(`payroll/runs/${id}/inputs/`, { id: x.id }), 'Removed. Recalculate to apply.'); reload() }}><Icon d={ic.trash} size={14} /></button> },
          ]} />
          {r.inputs?.length > 0 && r.status !== 'DRAFT' && !locked && <p style={{ padding: 12, fontSize: 12.5, color: '#b54708' }}>Recalculate after changing one-off amounts.</p>}
        </Card>
      )}
      {tab === 'variance' && (
        <Card padded={false} title="People whose pay changed a lot" subtitle={`Compared with ${r.previous?.period}`}>
          <Table rows={r.variances} rowKey={v => v.employee} empty="No big changes." columns={[{ key: 'name', label: 'Employee' }, { key: 'note', label: 'What changed' }, { key: 'diff', label: 'Difference', align: 'right', render: v => inr(v.diff) }]} />
        </Card>
      )}
      {tab === 'statutory' && r.statutory && (
        <Grid min={280}>
          <Card title="Provident fund (EPFO)">
            <KV cols={1} items={[['Employees covered', r.statutory.pf.employees], ['Employee share (12%)', inr(r.statutory.pf.employee_share)], ['Pension (EPS 8.33%)', inr(r.statutory.pf.eps)],
              ['Employer EPF (3.67%)', inr(r.statutory.pf.epf_employer)], ['Admin charges', inr(r.statutory.pf.admin_charges)], ['EDLI', inr(r.statutory.pf.edli)], ['Challan total', <b key="t">{inr(r.statutory.pf.total_challan)}</b>]]} />
            <p style={{ fontSize: 12, color: '#64748b', marginTop: 10 }}>Pay by the 15th of next month.</p>
          </Card>
          <Card title="ESI">
            <KV cols={1} items={[['Employees covered', r.statutory.esi.employees], ['Employee share (0.75%)', inr(r.statutory.esi.employee_share)], ['Employer share (3.25%)', inr(r.statutory.esi.employer_share)], ['Total', <b key="t">{inr(r.statutory.esi.total)}</b>]]} />
            <p style={{ fontSize: 12, color: '#64748b', marginTop: 10 }}>Pay by the 15th of next month.</p>
          </Card>
          <Card title="Professional tax">
            {r.statutory.pt.by_state.map(s => <div key={s.state} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '5px 0' }}><span>{s.state_name} ({s.employees})</span><b>{inr(s.amount)}</b></div>)}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, padding: '8px 0 0', borderTop: '1px solid #e2e8f0', marginTop: 6 }}><b>Total</b><b>{inr(r.statutory.pt.total)}</b></div>
          </Card>
          <Card title="Income tax (TDS, section 192)"><p style={{ fontSize: 26, fontWeight: 800, color: PRIMARY }}>{inr(r.statutory.tds.total)}</p><p style={{ fontSize: 12, color: '#64748b' }}>Deposit by the 7th of next month; file 24Q quarterly.</p></Card>
        </Grid>
      )}
      {tab === 'accounting' && r.accounting && (
        <Card title="Journal for Finance" subtitle="What Finance posts for this payroll — posted automatically once HR is linked into the ERP (like the Finance ↔ ERP link).">
          <Cols cols="1:1" gap={16}>
            <div><p style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>DEBIT</p>{r.accounting.debit.map(x => <div key={x.ledger} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '5px 0', borderBottom: '1px solid #f1f5f9' }}><span>{x.ledger}</span><b>{inr(x.amount)}</b></div>)}<div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, marginTop: 8 }}><span>Total</span><span>{inr(r.accounting.total_debit)}</span></div></div>
            <div><p style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>CREDIT</p>{r.accounting.credit.map(x => <div key={x.ledger} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '5px 0', borderBottom: '1px solid #f1f5f9' }}><span>{x.ledger}</span><b>{inr(x.amount)}</b></div>)}<div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, marginTop: 8 }}><span>Total</span><span>{inr(r.accounting.total_credit)}</span></div></div>
          </Cols>
        </Card>
      )}
      {tab === 'files' && (
        <Grid min={240}>
          {[['Bank transfer file', 'CSV for your bank\'s bulk NEFT upload', 'bank-file', `salary-bank-${fname}.csv`, ic.rupee],
            ['PF ECR file', 'Text file for the EPFO unified portal', 'ecr', `PF-ECR-${fname}.txt`, ic.file],
            ['ESI contribution sheet', 'Excel for the ESIC portal', 'esi', `ESI-${fname}.xlsx`, ic.file],
            ['Salary register', 'Every component for every employee', 'register', `salary-register-${fname}.xlsx`, ic.download]].map(([t, d, path, file, icon]) => (
            <Card key={path}>
              <span style={{ color: PRIMARY }}><Icon d={icon} size={22} /></span>
              <p style={{ fontWeight: 700, marginTop: 8 }}>{t}</p><p style={{ fontSize: 12.5, color: '#64748b', margin: '4px 0 12px' }}>{d}</p>
              <button className="hr-btn hr-btn-outline hr-btn-sm" onClick={() => download(`payroll/runs/${id}/${path}/`, file)}><Icon d={ic.download} size={14} />Download</button>
            </Card>
          ))}
        </Grid>
      )}
      <Confirm open={confirm === 'approve'} title={`Approve payroll for ${r.period_label}?`} confirmLabel="Approve"
        message={`Net pay ${inr(r.total_net)} for ${r.employees} people. Attendance for the month is locked, loan EMIs are recorded and expense claims are marked paid. Employees can then see their payslips.`}
        onClose={() => setConfirm(null)} onConfirm={async () => { await act('approve', 'Payroll approved — payslips released.'); setConfirm(null) }} />
      <Confirm open={confirm === 'reopen'} title="Re-open this payroll?" danger confirmLabel="Re-open" message="Loan repayments and paid expense claims are undone and attendance is unlocked so you can correct and recalculate."
        onClose={() => setConfirm(null)} onConfirm={async () => { await act('reopen', 'Re-opened.'); setConfirm(null) }} />
      <InputModal open={inputOpen} runId={id} onClose={() => setInputOpen(false)} onDone={reload} lookups={lookups} />
      <PaidModal open={paid} onClose={() => setPaid(false)} onSave={async b => { setData(await run(hr.post(`payroll/runs/${id}/paid/`, b), 'Marked paid.')); setPaid(false) }} />
    </Page>
  )
}

function InputModal({ open, runId, onClose, onDone, lookups }) {
  const [f, setF] = useState({ employee: '', component: '', amount: '', note: '', lop_days_override: '' })
  const comps = (lookups?.components || []).filter(c => c.calc === 'VARIABLE')
  return (
    <Modal open={open} onClose={onClose} title="Add a one-off amount"
      footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button><button className="hr-btn hr-btn-primary" disabled={!f.employee} onClick={async () => { await run(hr.post(`payroll/runs/${runId}/inputs/`, f), 'Added. Recalculate to apply.'); setF({ employee: '', component: '', amount: '', note: '', lop_days_override: '' }); onDone(); onClose() }}>Add</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <Field label="Employee"><EmployeePicker value={f.employee} onChange={v => setF(x => ({ ...x, employee: v }))} allowEmpty={false} /></Field>
        <Field label="What"><Select value={f.component} onChange={v => setF(x => ({ ...x, component: v }))} placeholder="Loss-of-pay correction only" options={comps.map(c => [c.id, `${c.name} (${c.kind === 'DEDUCTION' ? 'deduction' : 'earning'})`])} /></Field>
        {f.component ? <Field label="Amount (₹)"><Input type="number" value={f.amount} onChange={v => setF(x => ({ ...x, amount: v }))} /></Field>
          : <Field label="Loss-of-pay days for this month" hint="Overrides what attendance says"><Input type="number" value={f.lop_days_override} onChange={v => setF(x => ({ ...x, lop_days_override: v }))} /></Field>}
        <Field label="Note"><Input value={f.note} onChange={v => setF(x => ({ ...x, note: v }))} /></Field>
      </div>
    </Modal>
  )
}

function PaidModal({ open, onClose, onSave }) {
  const [b, setB] = useState({ paid_on: todayISO(), reference: '' })
  return (
    <Modal open={open} onClose={onClose} title="Mark salaries as paid" footer={<><button className="hr-btn hr-btn-outline" onClick={onClose}>Cancel</button><button className="hr-btn hr-btn-primary" onClick={() => onSave(b)}>Save</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <Field label="Paid on"><Input type="date" value={b.paid_on} onChange={v => setB(x => ({ ...x, paid_on: v }))} /></Field>
        <Field label="Bank reference / batch number"><Input value={b.reference} onChange={v => setB(x => ({ ...x, reference: v }))} /></Field>
      </div>
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function Payslip() {
  const { id } = useParams()
  const { data: p, loading, error } = useLoad(() => hr.get(`payroll/payslips/${id}/`), [id])
  const [showTax, setShowTax] = useState(false)
  if (loading) return <Page><Spinner /></Page>
  if (error) return <Page><Alert>{error}</Alert></Page>
  const sn = p.snapshot || {}
  const n = Math.max(p.earnings.length, p.deductions.length)
  return (
    <Page>
      <div className="hr-no-print" style={{ display: 'flex', gap: 8, marginBottom: 12, justifyContent: 'flex-end' }}>
        {p.tax_detail?.tax && <button className="hr-btn hr-btn-outline" onClick={() => setShowTax(true)}>How was my tax worked out?</button>}
        <button className="hr-btn hr-btn-primary" onClick={() => window.print()}><Icon d={ic.print} />Print / save PDF</button>
      </div>
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 28, maxWidth: 860, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, borderBottom: `3px solid ${PRIMARY}`, paddingBottom: 14 }}>
          <div><span style={{ display: 'inline-block', background: PRIMARY, borderRadius: 8, padding: '6px 12px' }}><img src={logo} alt="" style={{ height: 34, display: 'block' }} /></span><p style={{ fontWeight: 800, fontSize: 17, color: PRIMARY, marginTop: 6 }}>{p.company.name}</p><p style={{ fontSize: 12, color: '#64748b', maxWidth: 360 }}>{p.company.address}</p></div>
          <div style={{ textAlign: 'right' }}><p style={{ fontSize: 12, color: '#64748b', fontWeight: 700, letterSpacing: '.1em' }}>PAYSLIP</p><p style={{ fontSize: 20, fontWeight: 800, color: PRIMARY }}>{p.period_label}</p></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px 20px', margin: '16px 0', fontSize: 12.5 }}>
          {[['Employee', sn.name], ['Code', sn.code], ['Designation', sn.designation], ['Department', sn.department], ['Joined', fmtDate(sn.doj)], ['PAN', sn.pan],
            ['UAN', sn.uan], ['ESI no.', sn.esi_number], ['Bank', `${sn.bank_name || ''} ${sn.bank_account ? `••••${sn.bank_account.slice(-4)}` : ''}`], ['Days paid', `${decimal(p.paid_days)} of ${decimal(p.days_in_period)}`],
            ['Loss of pay', `${decimal(p.lop_days)} day(s)`], ['Annual CTC', inr(sn.ctc_annual)]].map(([k, v]) => <div key={k}><span style={{ color: '#64748b' }}>{k}: </span><b>{v || '—'}</b></div>)}
        </div>
        <table className="hr-table" style={{ fontSize: 13 }}>
          <thead><tr><th>Earnings</th><th style={{ textAlign: 'right' }}>₹</th><th>Deductions</th><th style={{ textAlign: 'right' }}>₹</th></tr></thead>
          <tbody>
            {Array.from({ length: n }).map((_, i) => (
              <tr key={i}>
                <td>{p.earnings[i]?.name}{p.earnings[i]?.note ? <span style={{ color: '#94a3b8', fontSize: 11 }}> ({p.earnings[i].note})</span> : ''}</td><td className="hr-num" style={{ textAlign: 'right' }}>{p.earnings[i] ? inr(p.earnings[i].amount).slice(1) : ''}</td>
                <td>{p.deductions[i]?.name}</td><td className="hr-num" style={{ textAlign: 'right' }}>{p.deductions[i] ? inr(p.deductions[i].amount).slice(1) : ''}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td>Gross earnings</td><td style={{ textAlign: 'right' }}>{inr(p.gross)}</td><td>Total deductions</td><td style={{ textAlign: 'right' }}>{inr(p.total_deductions)}</td></tr></tfoot>
        </table>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '14px 18px', marginTop: 16 }}>
          <span style={{ fontWeight: 700, color: '#065f46' }}>Net pay (take-home)</span><span style={{ fontSize: 24, fontWeight: 800, color: '#065f46' }}>{inr(p.net_pay)}</span>
        </div>
        {p.employer?.length > 0 && <p style={{ fontSize: 12, color: '#64748b', marginTop: 12 }}>Paid by the company on top (part of CTC): {p.employer.map(e => `${e.name} ${inr(e.amount)}`).join(' · ')}</p>}
        <p style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>Year to date: gross {inr(p.ytd.gross)} · tax deducted {inr(p.ytd.tds)}</p>
        <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 18, textAlign: 'center' }}>This is a system-generated payslip and does not need a signature.</p>
      </div>
      {p.tax_detail?.tax && (
        <Drawer open={showTax} onClose={() => setShowTax(false)} title="How your income tax was worked out" subtitle={`FY ${p.tax_detail.fy} · ${p.tax_detail.regime === 'NEW' ? 'New' : 'Old'} regime`}>
          <KV cols={1} items={[['Salary already paid this year', inr(p.tax_detail.salary_paid_so_far)], ['This month (taxable)', inr(p.tax_detail.this_month_taxable)],
            ['Expected for the rest of the year', inr(p.tax_detail.projected_rest_of_year)], ['Previous employer', inr(p.tax_detail.previous_employer_income)], ['Other income declared', inr(p.tax_detail.other_income)]]} />
          <p style={{ fontWeight: 700, margin: '16px 0 6px' }}>Deductions</p>
          {Object.entries(p.tax_detail.deductions).map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}><span>{k.replace(/_/g, ' ')}</span><span>{inr(v)}</span></div>)}
          <div style={{ background: '#f8fafc', borderRadius: 10, padding: 12, marginTop: 14, display: 'grid', gap: 5, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Taxable income</span><b>{inr(p.tax_detail.taxable_income)}</b></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Tax on slabs</span><span>{inr(p.tax_detail.tax.slab_tax)}</span></div>
            {p.tax_detail.tax.rebate_87a > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: '#067647' }}><span>Rebate (section 87A)</span><span>− {inr(p.tax_detail.tax.rebate_87a)}</span></div>}
            {p.tax_detail.tax.surcharge > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Surcharge ({p.tax_detail.tax.surcharge_rate}%)</span><span>{inr(p.tax_detail.tax.surcharge)}</span></div>}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Health & education cess (4%)</span><span>{inr(p.tax_detail.tax.cess)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, borderTop: '1px solid #e2e8f0', paddingTop: 6 }}><span>Tax for the year</span><span>{inr(p.tax_detail.tax.total)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Already deducted</span><span>{inr(Number(p.tax_detail.tds_so_far) + Number(p.tax_detail.previous_employer_tds))}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: PRIMARY }}><span>This month ({p.tax_detail.months_left_incl_this} months left)</span><span>{inr(p.tax_detail.this_month_tds)}</span></div>
          </div>
          <p style={{ fontSize: 12, color: '#64748b', marginTop: 12 }}>Declare investments under My pay & tax to reduce tax in the old regime.</p>
        </Drawer>
      )}
    </Page>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function MyPay() {
  const { base, employee } = useHr()
  const navigate = useNavigate()
  const [tab, setTab] = useState('payslips')
  const { data: slips, error: slipsError } = useLoad(() => hr.get('me/payslips/'), [])
  const { data: sal } = useLoad(() => (employee ? hr.get(`employees/${employee.id}/salary/`) : Promise.resolve([])), [employee?.id])
  const { data: decl, error: declError, reload: rd } = useLoad(() => hr.get('payroll/declaration/'), [])
  const cur = sal?.[0]
  return (
    <Page>
      <PageBanner title="My pay & tax" compact subtitle={cur ? `Annual CTC ${inr(cur.ctc_annual)} · monthly gross ${inr(cur.gross_monthly)}` : 'Your payslips, salary break-up and income-tax declaration.'} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'payslips', label: 'Payslips' }, { value: 'salary', label: 'Salary break-up' }, { value: 'tax', label: 'Income tax' }]} />
      {tab === 'payslips' && (slipsError ? <Alert>{slipsError}</Alert> : (
        <Card padded={false}>
          <Table rows={slips} onRow={p => navigate(`${base}/payroll/payslip/${p.id}`)} empty="No payslips released yet." columns={[
            { key: 'p', label: 'Month', render: p => <b>{p.period}</b> }, { key: 'g', label: 'Gross', align: 'right', render: p => inr(p.gross) },
            { key: 'd', label: 'Deductions', align: 'right', render: p => inr(p.deductions) }, { key: 'n', label: 'Take-home', align: 'right', render: p => <b>{inr(p.net)}</b> },
            { key: 'v', label: '', render: () => <span className="hr-link">View</span> },
          ]} />
        </Card>
      ))}
      {tab === 'salary' && (cur ? <Card title={`${inr(cur.ctc_annual)} a year`} subtitle={`From ${fmtDate(cur.effective_from)} · ${cur.structure_name}`}><SalaryBreakup lines={cur.breakup} gross={cur.gross_monthly} /></Card> : <Card><Empty title="No salary on record" /></Card>)}
      {tab === 'tax' && (declError ? <Alert>{declError}</Alert> : decl ? <TaxDeclaration decl={decl} onSaved={rd} /> : <Card><Spinner /></Card>)}
    </Page>
  )
}

function TaxDeclaration({ decl, onSaved, employeeId }) {
  const [items, setItems] = useState(decl.items || {})
  const [regime, setRegime] = useState(decl.regime)
  useEffect(() => { setItems(decl.items || {}); setRegime(decl.regime) }, [decl])
  const c = decl.comparison
  const save = async submit => {
    await run(hr.put('payroll/declaration/', { items, regime, submit, fy_start: decl.fy_start, employee: employeeId }), submit ? 'Declaration submitted to payroll.' : 'Saved.')
    onSaved()
  }
  return (
    <Cols cols="3:2" gap={16}>
      <Card title={`Investment declaration — FY ${decl.fy_label}`} subtitle="Used every month to work out your TDS. Payroll may ask for proofs before March."
        actions={<Badge status={decl.status === 'VERIFIED' ? 'VERIFIED' : decl.status === 'SUBMITTED' ? 'SUBMITTED' : 'DRAFT'} label={decl.status === 'VERIFIED' ? 'Verified by payroll' : decl.status === 'SUBMITTED' ? 'Submitted' : 'Draft'} />}>
        <Field label="Tax regime" style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', gap: 8 }}>{[['NEW', 'New regime (lower rates, few deductions)'], ['OLD', 'Old regime (with deductions)']].map(([v, l]) => <button key={v} type="button" className={`hr-chip ${regime === v ? 'hr-chip-on' : ''}`} onClick={() => setRegime(v)}>{l}</button>)}</div>
        </Field>
        <div style={{ display: 'grid', gap: 10 }}>
          {decl.fields.filter(([, , r]) => r === 'BOTH' || regime === 'OLD').map(([k, label]) => (
            <div key={k} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 160px', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#334155' }}>{label}</span>
              <input className="hr-input" type="number" value={items[k] ?? ''} onChange={e => setItems(x => ({ ...x, [k]: e.target.value }))} placeholder="0" />
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
          <button className="hr-btn hr-btn-outline" onClick={() => save(false)}>Save draft</button>
          <button className="hr-btn hr-btn-primary" onClick={() => save(true)}>Submit to payroll</button>
        </div>
      </Card>
      {c && (
        <Card title="Which regime saves you more?" subtitle="Full-year estimate from your current salary and the numbers you entered (press Save to refresh)">
          <Grid min={150} gap={10}>
            {['NEW', 'OLD'].map(k => (
              <div key={k} style={{ border: `2px solid ${c.better === k ? '#12b76a' : '#e2e8f0'}`, borderRadius: 12, padding: 12, position: 'relative' }}>
                {c.better === k && <span style={{ position: 'absolute', top: -10, right: 10, background: '#12b76a', color: '#fff', fontSize: 10.5, fontWeight: 800, borderRadius: 10, padding: '2px 8px' }}>BETTER</span>}
                <p style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>{k === 'NEW' ? 'New regime' : 'Old regime'}</p>
                <p style={{ fontSize: 22, fontWeight: 800, color: PRIMARY, margin: '4px 0' }}>{inr(c[k].tax.total)}</p>
                <p style={{ fontSize: 11.5, color: '#64748b' }}>≈ {inr(c[k].monthly)} a month · taxable {inr(c[k].taxable)}</p>
              </div>
            ))}
          </Grid>
          <Alert tone="success" style={{ marginTop: 12 }}>{c.saving > 0 ? <>The {c.better === 'NEW' ? 'new' : 'old'} regime saves about <b>{inr(c.saving)}</b> this year.</> : 'Both regimes give the same tax this year.'}</Alert>
          <p style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 10 }}>Estimate only — slabs: new regime FY 2025-26 onwards (nil up to ₹12 L taxable after rebate). Check with your tax adviser.</p>
        </Card>
      )}
    </Cols>
  )
}

export function Declarations() {
  const [fy] = useState(() => { const d = new Date(); return d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1 })
  const { data, reload } = useLoad(() => hr.get('payroll/declaration/', { all: 1, fy }), [fy])
  const [sel, setSel] = useState(null)
  const { data: one, reload: r1 } = useLoad(() => (sel ? hr.get('payroll/declaration/', { employee: sel, fy }) : Promise.resolve(null)), [sel])
  return (
    <Page>
      <PageBanner title="Tax declarations" compact subtitle={`FY ${fy}-${String(fy + 1).slice(2)} — what employees declared for TDS`} />
      <Card padded={false}>
        <Table rows={data} onRow={d => setSel(d.employee)} empty="No declarations yet." columns={[
          { key: 'e', label: 'Employee', render: d => <b>{d.employee_name}</b> }, { key: 'r', label: 'Regime', render: d => (d.regime === 'OLD' ? 'Old' : 'New') },
          { key: 'i', label: 'Declared', render: d => Object.entries(d.items || {}).filter(([, v]) => Number(v)).map(([k, v]) => `${k}: ${inr(v)}`).join(' · ') || '—' },
          { key: 's', label: 'Status', render: d => <Badge status={d.status === 'VERIFIED' ? 'VERIFIED' : d.status} small /> },
        ]} />
      </Card>
      <Drawer open={!!sel && !!one} onClose={() => setSel(null)} title={one?.employee_name || ''} width={720}
        footer={one && one.status !== 'VERIFIED' && <button className="hr-btn hr-btn-success" onClick={async () => { await run(hr.put('payroll/declaration/', { employee: sel, fy_start: fy, items: one.items, verify: true }), 'Verified.'); r1(); reload() }}>Mark verified</button>}>
        {one && <TaxDeclaration decl={one} employeeId={sel} onSaved={() => { r1(); reload() }} />}
      </Drawer>
    </Page>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function PayrollSetup() {
  const { can, lookups, reloadLookups } = useHr()
  const [tab, setTab] = useState('structures')
  const { data: comps, reload: rc } = useLoad(() => hr.get('payroll/components/'), [])
  const { data: structs, reload: rs } = useLoad(() => hr.get('payroll/structures/'), [])
  const [edit, setEdit] = useState(null)
  const [comp, setComp] = useState(null)
  const [preview, setPreview] = useState({ ctc: 600000 })
  const { data: pv } = useLoad(() => (edit?.id ? hr.post('salary/preview/', { ctc_annual: preview.ctc, structure: edit.id }) : Promise.resolve(null)), [edit?.id, preview.ctc])
  const canEdit = can('payroll.run')
  const saveStruct = async () => {
    const body = { name: edit.name, description: edit.description, is_default: edit.is_default, lines: edit.lines.map(l => ({ component: l.component, calc: l.calc, value: l.value })) }
    const r = edit.id ? await run(hr.patch(`payroll/structures/${edit.id}/`, body), 'Saved.') : await run(hr.post('payroll/structures/', body), 'Added.')
    setEdit({ ...r, lines: r.lines })
    rs(); reloadLookups()
  }
  return (
    <Page>
      <PageBanner title="Salary structures" compact subtitle="How a CTC is split into Basic, HRA, allowances and employer PF / ESI." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'structures', label: 'Structures' }, { value: 'components', label: 'Salary components' }]} />
      {tab === 'structures' && (
        <Cols cols="1:2" gap={16}>
          <Card title="Structures" actions={canEdit && <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => setEdit({ name: 'New structure', description: '', is_default: false, lines: [] })}><Icon d={ic.plus} />Add</button>} padded={false}>
            {(structs || []).map(s => (
              <button key={s.id} type="button" onClick={() => setEdit(JSON.parse(JSON.stringify(s)))} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '12px 16px', border: 'none', borderBottom: '1px solid #f1f5f9', background: edit?.id === s.id ? '#eff6ff' : '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                <b style={{ fontSize: 13.5 }}>{s.name}</b>{s.is_default && <Pill style={{ marginLeft: 8 }}>Default</Pill>}<div style={{ fontSize: 12, color: '#64748b' }}>{s.description}</div>
              </button>
            ))}
          </Card>
          {edit ? (
            <Card title={edit.id ? edit.name : 'New structure'} actions={canEdit && <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={saveStruct}>Save</button>}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 14 }}>
                <Field label="Name"><Input value={edit.name} onChange={v => setEdit(x => ({ ...x, name: v }))} /></Field>
                <Field label="Description"><Input value={edit.description} onChange={v => setEdit(x => ({ ...x, description: v }))} /></Field>
              </div>
              <Check checked={edit.is_default} onChange={v => setEdit(x => ({ ...x, is_default: v }))} label="Default structure for new employees" />
              <table className="hr-table" style={{ marginTop: 14 }}>
                <thead><tr><th>Component</th><th>Worked out as</th><th style={{ width: 130 }}>Value</th><th /></tr></thead>
                <tbody>
                  {edit.lines.map((l, i) => (
                    <tr key={i}>
                      <td><Select value={l.component} onChange={v => setEdit(x => ({ ...x, lines: x.lines.map((y, j) => (j === i ? { ...y, component: Number(v) } : y)) }))} options={(lookups?.components || []).filter(c => ['EARNING', 'REIMBURSEMENT', 'EMPLOYER'].includes(c.kind) && c.calc !== 'STATUTORY' && c.calc !== 'VARIABLE').map(c => [c.id, c.name])} /></td>
                      <td><Select value={l.calc} onChange={v => setEdit(x => ({ ...x, lines: x.lines.map((y, j) => (j === i ? { ...y, calc: v } : y)) }))} options={[['FIXED', 'Fixed ₹ per month'], ['PCT_CTC', '% of CTC'], ['PCT_BASIC', '% of Basic'], ['BALANCE', 'Balancing (rest of CTC)']]} /></td>
                      <td>{l.calc !== 'BALANCE' && <Input type="number" value={l.value} onChange={v => setEdit(x => ({ ...x, lines: x.lines.map((y, j) => (j === i ? { ...y, value: v } : y)) }))} />}</td>
                      <td><button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={() => setEdit(x => ({ ...x, lines: x.lines.filter((_, j) => j !== i) }))}><Icon d={ic.trash} size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {canEdit && <button className="hr-btn hr-btn-outline hr-btn-sm" style={{ marginTop: 10 }} onClick={() => setEdit(x => ({ ...x, lines: [...x.lines, { component: '', calc: 'FIXED', value: 0 }] }))}><Icon d={ic.plus} size={14} />Add component</button>}
              <p style={{ fontSize: 12, color: '#64748b', marginTop: 10 }}>Employer PF, ESI (and gratuity if switched on in settings) are added automatically and come out of the CTC.</p>
              {edit.id && (
                <div style={{ marginTop: 16, borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
                  <Field label="Try a CTC (₹ a year)" style={{ maxWidth: 220, marginBottom: 10 }}><Input type="number" value={preview.ctc} onChange={v => setPreview({ ctc: v })} /></Field>
                  {pv && <SalaryBreakup lines={pv.lines} gross={pv.gross_monthly} />}
                  {pv?.warnings?.map((w, i) => <Alert key={i} tone="info" style={{ marginTop: 8 }}>{w}</Alert>)}
                </div>
              )}
            </Card>
          ) : <Card><Empty title="Choose a structure" message="Pick one on the left to see and change how it splits the CTC." /></Card>}
        </Cols>
      )}
      {tab === 'components' && (
        <Card padded={false} actions={canEdit && <button className="hr-btn hr-btn-primary hr-btn-sm" onClick={() => setComp({ name: '', code: '', kind: 'EARNING', calc: 'VARIABLE', value: 0, taxable: true, esi_wage: true, prorate: false, is_active: true, show_on_payslip: true })}><Icon d={ic.plus} />Add</button>} title="Components">
          <Table rows={comps} onRow={canEdit ? setComp : undefined} columns={[
            { key: 'name', label: 'Component', render: c => <span><b>{c.name}</b> <span style={{ color: '#94a3b8' }}>{c.code}</span></span> }, { key: 'kind_label', label: 'Kind' }, { key: 'calc_label', label: 'Worked out as' },
            { key: 'flags', label: 'Counts for', render: c => <span style={{ fontSize: 12, color: '#64748b' }}>{[c.taxable && 'income tax', c.pf_wage && 'PF', c.esi_wage && 'ESI', c.prorate && 'reduced for LOP'].filter(Boolean).join(' · ')}</span> },
            { key: 'sys', label: '', render: c => (c.is_system ? <Pill>System</Pill> : '') },
          ]} />
        </Card>
      )}
      {comp && (
        <Modal open onClose={() => setComp(null)} title={comp.id ? comp.name : 'New component'}
          footer={<><button className="hr-btn hr-btn-outline" onClick={() => setComp(null)}>Cancel</button><button className="hr-btn hr-btn-primary" onClick={async () => { if (comp.id) await run(hr.patch(`payroll/components/${comp.id}/`, comp), 'Saved.'); else await run(hr.post('payroll/components/', comp), 'Added.'); setComp(null); rc(); reloadLookups() }}>Save</button></>}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Name"><Input value={comp.name} onChange={v => setComp(x => ({ ...x, name: v }))} /></Field>
            <Field label="Code"><Input value={comp.code} disabled={comp.is_system} onChange={v => setComp(x => ({ ...x, code: v.toUpperCase() }))} /></Field>
            <Field label="Kind"><Select value={comp.kind} disabled={comp.is_system} onChange={v => setComp(x => ({ ...x, kind: v }))} options={lookups?.choices?.component_kind || []} /></Field>
            <Field label="Worked out as"><Select value={comp.calc} disabled={comp.is_system} onChange={v => setComp(x => ({ ...x, calc: v }))} options={lookups?.choices?.component_calc || []} /></Field>
          </div>
          <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
            {[['taxable', 'Taxable (income tax)'], ['pf_wage', 'Counts as wage for PF'], ['esi_wage', 'Counts as wage for ESI'], ['is_basic_da', 'Basic / DA (gratuity, 50% wage rule)'], ['prorate', 'Reduce for loss-of-pay days'], ['show_on_payslip', 'Show on payslip'], ['is_active', 'Active']].map(([k, l]) => (
              <Check key={k} checked={comp[k]} onChange={v => setComp(x => ({ ...x, [k]: v }))} label={l} />
            ))}
          </div>
        </Modal>
      )}
    </Page>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function Loans() {
  const { can } = useHr()
  const all = can('payroll.view')
  const { data, reload } = useLoad(() => hr.get('payroll/loans/', all ? {} : { scope: 'mine' }), [all])
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ kind: 'ADVANCE', amount: '', months: 3, reason: '' })
  return (
    <Page>
      <PageBanner title="Loans & salary advances" compact subtitle="Recovered automatically from salary every month."
        actions={<button className="hr-btn hr-btn-white" onClick={() => setOpen(true)}><Icon d={ic.plus} />Ask for an advance</button>} />
      <Card padded={false}>
        <Table rows={data} empty="No loans or advances." columns={[
          all && { key: 'e', label: 'Employee', render: l => <b>{l.employee_name}</b> }, { key: 'k', label: 'Kind', render: l => l.kind_label },
          { key: 'a', label: 'Amount', align: 'right', render: l => inr(l.amount) }, { key: 'emi', label: 'Monthly recovery', align: 'right', render: l => inr(l.emi) },
          { key: 'b', label: 'Still due', align: 'right', render: l => <b>{inr(l.balance)}</b> }, { key: 'from', label: 'From', render: l => `${MONTH_NAMES[l.start_month - 1].slice(0, 3)} ${l.start_year}` },
          { key: 'r', label: 'Reason', render: l => l.reason }, { key: 's', label: 'Status', render: l => <Badge status={l.status === 'ACTIVE' ? 'IN_PROGRESS' : l.status} label={l.status_label} small /> },
          can('payroll.approve') && { key: 'x', label: '', render: l => l.status === 'PENDING' && <span style={{ display: 'flex', gap: 6 }}>
            <button className="hr-btn hr-btn-success hr-btn-sm" onClick={async () => { await run(hr.post(`payroll/loans/${l.id}/decide/`, { approve: true }), 'Approved.'); reload() }}>Approve</button>
            <button className="hr-btn hr-btn-danger hr-btn-sm" onClick={async () => { await run(hr.post(`payroll/loans/${l.id}/decide/`, { approve: false }), 'Rejected.'); reload() }}>Reject</button></span> },
        ].filter(Boolean)} />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Ask for a salary advance or loan"
        footer={<><button className="hr-btn hr-btn-outline" onClick={() => setOpen(false)}>Cancel</button><button className="hr-btn hr-btn-primary" disabled={!f.amount} onClick={async () => { await run(hr.post('payroll/loans/', f), 'Request sent to payroll.'); setOpen(false); reload() }}>Send request</button></>}>
        <div style={{ display: 'grid', gap: 12 }}>
          <Field label="Kind"><Select value={f.kind} onChange={v => setF(x => ({ ...x, kind: v }))} options={[['ADVANCE', 'Salary advance'], ['LOAN', 'Loan']]} /></Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Amount (₹)"><Input type="number" value={f.amount} onChange={v => setF(x => ({ ...x, amount: v }))} /></Field>
            <Field label="Repay over (months)"><Input type="number" value={f.months} onChange={v => setF(x => ({ ...x, months: v }))} /></Field>
          </div>
          {f.amount && f.months && <p style={{ fontSize: 13, color: '#475569' }}>About {inr(Number(f.amount) / Number(f.months))} will be recovered each month from next month's salary.</p>}
          <Field label="Reason"><Textarea rows={2} value={f.reason} onChange={v => setF(x => ({ ...x, reason: v }))} /></Field>
        </div>
      </Modal>
    </Page>
  )
}

export function Settlements() {
  const { can } = useHr()
  const { data, reload } = useLoad(() => hr.get('payroll/settlements/'), [])
  const [sel, setSel] = useState(null)
  const [emp, setEmp] = useState('')
  return (
    <Page>
      <PageBanner title="Full & final settlement" compact subtitle="Leave encashment, gratuity, notice recovery, loans and unreturned assets — worked out for you to check."
        actions={can('payroll.run') && <div style={{ display: 'flex', gap: 8, minWidth: 320 }}><div style={{ flex: 1 }}><EmployeePicker value={emp} onChange={setEmp} placeholder="Employee who is leaving…" /></div>
          <button className="hr-btn hr-btn-white" disabled={!emp} onClick={async () => { const r = await run(hr.post('payroll/settlements/', { employee: emp }), 'Worked out.'); reload(); setSel(r) }}>Work out F&F</button></div>} />
      <Card padded={false}>
        <Table rows={data} onRow={setSel} empty="No settlements yet." columns={[
          { key: 'e', label: 'Employee', render: s => <b>{s.employee_name}</b> }, { key: 'l', label: 'Last working day', render: s => fmtDate(s.last_working_day) },
          { key: 'pe', label: 'Earnings', align: 'right', render: s => inr(s.total_earnings) }, { key: 'pd', label: 'Recoveries', align: 'right', render: s => inr(s.total_deductions) },
          { key: 'n', label: 'Net payable', align: 'right', render: s => <b>{inr(s.net_amount)}</b> }, { key: 's', label: 'Status', render: s => <Badge status={s.status} label={s.status_label} small /> },
        ]} />
      </Card>
      {sel && <SettlementDrawer s={sel} onClose={() => setSel(null)} onChange={x => { setSel(x); reload() }} />}
    </Page>
  )
}

function SettlementDrawer({ s, onClose, onChange }) {
  const { can } = useHr()
  const [lines, setLines] = useState(s.lines)
  useEffect(() => setLines(s.lines), [s])
  const draft = s.status === 'DRAFT'
  const tot = useMemo(() => lines.reduce((a, l) => a + (l.kind === 'EARNING' ? Number(l.amount) : l.kind === 'DEDUCTION' ? -Number(l.amount) : 0), 0), [lines])
  return (
    <Drawer open onClose={onClose} title={`F&F — ${s.employee_name}`} subtitle={`Last working day ${fmtDate(s.last_working_day)}`} width={680}
      footer={<>
        {draft && can('payroll.run') && <button className="hr-btn hr-btn-outline" onClick={async () => onChange(await run(hr.patch(`payroll/settlements/${s.id}/`, { lines }), 'Saved.'))}>Save changes</button>}
        {draft && can('payroll.approve') && <button className="hr-btn hr-btn-success" onClick={async () => onChange(await run(hr.post(`payroll/settlements/${s.id}/approve/`), 'Approved.'))}>Approve</button>}
        {s.status === 'APPROVED' && can('payroll.approve') && <button className="hr-btn hr-btn-primary" onClick={async () => onChange(await run(hr.post(`payroll/settlements/${s.id}/paid/`, { paid_on: todayISO() }), 'Marked paid.'))}>Mark paid</button>}
      </>}>
      <table className="hr-table">
        <thead><tr><th>Item</th><th>Type</th><th style={{ textAlign: 'right' }}>₹</th>{draft && <th />}</tr></thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}>
              <td>{draft ? <input className="hr-input" value={l.label} onChange={e => setLines(x => x.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)))} /> : l.label}{l.note && <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{l.note}</div>}</td>
              <td>{draft ? <select className="hr-input" value={l.kind} onChange={e => setLines(x => x.map((y, j) => (j === i ? { ...y, kind: e.target.value } : y)))}><option value="EARNING">Pay</option><option value="DEDUCTION">Recover</option><option value="INFO">Info</option></select> : l.kind === 'EARNING' ? 'Pay' : l.kind === 'DEDUCTION' ? 'Recover' : '—'}</td>
              <td style={{ textAlign: 'right', width: 140 }}>{draft && l.kind !== 'INFO' ? <input className="hr-input" type="number" style={{ textAlign: 'right' }} value={l.amount} onChange={e => setLines(x => x.map((y, j) => (j === i ? { ...y, amount: e.target.value } : y)))} /> : l.kind === 'INFO' ? '' : inr(l.amount)}</td>
              {draft && <td><button className="hr-btn hr-btn-ghost hr-btn-sm" onClick={() => setLines(x => x.filter((_, j) => j !== i))}><Icon d={ic.trash} size={14} /></button></td>}
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={2}>Net payable</td><td style={{ textAlign: 'right' }}>{inr(tot)}</td>{draft && <td />}</tr></tfoot>
      </table>
      {draft && <button className="hr-btn hr-btn-outline hr-btn-sm" style={{ marginTop: 10 }} onClick={() => setLines(x => [...x, { label: 'Other', kind: 'EARNING', amount: 0, note: '' }])}><Icon d={ic.plus} size={14} />Add line</button>}
    </Drawer>
  )
}
