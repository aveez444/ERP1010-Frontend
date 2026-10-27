// pages/shared/hr/HrDashboard.jsx — HR Command Centre (HR V1): briefing, KPIs, headcount & attrition, attendance,
// work mode, payroll cost, goal health, flight risk and upcoming events. Data: GET /api/hr/dashboard/ (apps/hr/insights.py).
import { useNavigate } from 'react-router-dom'
import { ChartCard, ChartEmpty, DonutRing, GradientArea, GradientBars, Legend, ProgressCards, SERIES, count, inrShort as axisInr } from '../../../components/charts'
import { BannerButton, ChartRow, DashboardFrame, KpiGrid, KpiTile } from '../../../components/dashboard/ModuleDashboard'
import { HEALTH_COLOR, HEALTH_LABEL, fmtDate, hr, inrShort, useHr, useLoad } from './hrCore'
import { Avatar, Badge, Icon, Pill } from './hrUI'
import { ic } from './hrIcons'

function rowsOf(trend) {
  if (!trend?.labels) return []
  return trend.labels.map((label, i) => {
    const r = { month: label }
    Object.entries(trend.series || {}).forEach(([k, v]) => { r[k] = Number(v[i] || 0) })
    return r
  })
}
const items = rows => (rows || []).map(r => ({ label: r.label, value: Number(r.count || 0) }))

export default function HrDashboard() {
  const { base, can, me } = useHr()
  const navigate = useNavigate()
  const { data: d, loading, error, reload } = useLoad(() => hr.get('dashboard/'), [])
  const go = p => navigate(`${base}/${p}`)
  const k = d?.kpis || {}

  return (
    <DashboardFrame eyebrow="HR & People" title="HR Command Centre"
      subtitle={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${me?.full_name?.split(' ')[0] || ''}. Here is your people picture for today.`}
      onRefresh={reload} loading={loading} error={error}
      actions={<>
        {can('employee.manage') && <BannerButton onClick={() => go('people/new')}>+ Add employee</BannerButton>}
        {can('payroll.view') && <BannerButton onClick={() => go('payroll')}>Payroll</BannerButton>}
      </>}>
      {d && (
        <>
          {d.briefing?.length > 0 && (
            <section style={{ background: '#fff', border: '1px solid #E3E6EB', borderRadius: 10, padding: '14px 18px', marginBottom: 18, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <span style={{ background: '#eff6ff', color: '#1d4ed8', borderRadius: 8, padding: 8, display: 'flex' }}><Icon d={ic.info} size={18} /></span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 6 }}>Today's briefing</div>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 4 }}>
                  {d.briefing.map((b, i) => <li key={i} style={{ fontSize: 13.5, color: '#1f2937', lineHeight: 1.5 }}>{b}</li>)}
                </ul>
              </div>
            </section>
          )}
          <KpiGrid>
            <KpiTile label="Headcount" value={count(k.headcount)} sub={`${k.joiners_month} joined · ${k.leavers_month} left this month`} onClick={() => go('people')} />
            <KpiTile label="Present today" value={count(k.present_today)} sub={`${k.late_today} late · ${k.absent_today} absent`} onClick={() => go('attendance/team')} />
            <KpiTile label="On leave today" value={count(k.on_leave_today)} onClick={() => go('leave/calendar')} />
            <KpiTile label="On notice" value={count(k.on_notice)} sub="serving notice period" onClick={() => go('exits')} />
            <KpiTile label="Waiting for you" value={count(k.approvals_waiting)} tone={k.approvals_waiting ? 'warn' : undefined} sub="approvals" onClick={() => go('home')} />
            <KpiTile label="Attrition (12 m)" value={`${k.attrition_12m}%`} tone={k.attrition_12m > 15 ? 'bad' : undefined} sub="people who left, last 12 months" />
            <KpiTile label="Probation ending" value={count(d.probation?.length || 0)} sub="in the next weeks" onClick={() => go('people')} />
            <KpiTile label="Average tenure" value={`${k.avg_tenure} yrs`} />
          </KpiGrid>

          <ChartRow cols="2:1">
            <ChartCard title="Headcount — last 12 months" subtitle="People on the rolls at each month end"
              legend={<Legend items={[{ label: 'Headcount', color: SERIES[3] }, { label: 'Joined', color: SERIES[0] }, { label: 'Left', color: SERIES[5] }]} />}>
              <GradientArea data={rowsOf(d.headcount_trend)} xKey="month" height={220} yFormat={count} series={[{ key: 'Headcount', label: 'Headcount', color: SERIES[3] }]} />
              <GradientBars data={rowsOf(d.headcount_trend)} xKey="month" height={110} series={[{ key: 'Joined', label: 'Joined', color: SERIES[0] }, { key: 'Left', label: 'Left', color: SERIES[5] }]} />
            </ChartCard>
            <ChartCard title="People by department" onOpen={() => go('people')} openLabel="Open directory">
              <DonutRing items={items(d.departments)} size={190} thickness={30} centerSub="people" colors={['#7B1FA2', '#1565C0', '#2E9E4A', '#E8710A', '#0097A7', '#C2185B', '#6D4C41', '#455A64', '#9E9D24', '#5E35B1', '#00897B']} />
            </ChartCard>
          </ChartRow>

          <ChartRow cols="1:1">
            <ChartCard title="Work mode" subtitle="Office, field, hybrid and remote staff">
              <DonutRing items={items(d.work_mode)} size={210} thickness={32} centerSub="people" />
            </ChartCard>
            <ChartCard title="Attendance — last 30 days" subtitle="Present (incl. paid leave and field duty) out of working people">
              {d.attendance_trend.labels.length ? (
                <GradientArea data={rowsOf(d.attendance_trend)} xKey="month" height={300} yFormat={v => `${v}%`} yDomain={[50, 100]} series={[{ key: 'Present %', label: 'Present', color: SERIES[0] }]} />
              ) : <ChartEmpty height={300} />}
            </ChartCard>
          </ChartRow>

          <ChartRow cols="1:1:1">
            <ChartCard title="Goal health" subtitle={d.cycle ? d.cycle.name : 'No review cycle yet'} onOpen={() => go('performance/team')} openLabel="Team goals">
              <DonutRing items={Object.entries(d.goal_health).map(([kk, v]) => ({ label: HEALTH_LABEL[kk], value: v, color: HEALTH_COLOR[kk] }))} size={170} thickness={28} centerSub="goals" />
            </ChartCard>
            {d.payroll ? (
              <ChartCard title="Payroll cost" subtitle={d.payroll.last ? `${d.payroll.last.period}: ${inrShort(d.payroll.last.cost)} for ${d.payroll.last.employees} people` : ''} onOpen={() => go('payroll')} openLabel="Payroll">
                <GradientBars data={rowsOf(d.payroll)} xKey="month" height={230} stack valueFormat={inrShort} axisFormat={axisInr}
                  series={[{ key: 'Gross pay', label: 'Gross pay', color: SERIES[3] }, { key: 'Employer cost', label: 'Employer PF / ESI', color: SERIES[1] }]} />
              </ChartCard>
            ) : (
              <ChartCard title="Payroll cost" subtitle="Appears after the first payroll run"><ChartEmpty height={230} /></ChartCard>
            )}
            <ChartCard title="Gender & age" subtitle="Current employees">
              <DonutRing items={items(d.gender)} size={130} thickness={22} colors={[SERIES[3], SERIES[1], SERIES[2], '#9CA3AF']} />
              <div style={{ marginTop: 10 }}><GradientBars data={d.age_bands.map(a => ({ band: a.label, People: a.count }))} xKey="band" height={120} series={[{ key: 'People', label: 'People', color: SERIES[4] }]} /></div>
            </ChartCard>
          </ChartRow>

          <ChartRow cols="1:1">
            <ChartCard title="Flight risk" subtitle="Explainable signals — not a black box. Click a person to see why." >
              {d.attrition_risk.length ? (
                <ProgressCards maxHeight={330} onRowClick={r => go(`people/${r.key}`)} rows={d.attrition_risk.map(r => ({
                  key: r.employee, name: r.name, badge: `${r.designation} · ${r.reasons[0]}`, value: r.score, max: 100, valueText: `${r.score}`, maxText: '100',
                  color: r.level === 'HIGH' ? '#C2185B' : r.level === 'MEDIUM' ? '#E8710A' : '#2E9E4A' }))} />
              ) : <ChartEmpty text="No warning signs right now" height={200} />}
            </ChartCard>
            <ChartCard title="Coming up" subtitle="Birthdays, work anniversaries, probation and documents">
              <div style={{ display: 'grid', gap: 8, maxHeight: 330, overflowY: 'auto' }}>
                {d.probation.map(p => (
                  <Row key={`p${p.employee}`} name={p.name} onClick={() => go(`people/${p.employee}`)} tag={<Badge status="PENDING" label="Probation ends" small />} when={fmtDate(p.date, { noYear: true })} />
                ))}
                {d.contracts.map(p => <Row key={`c${p.employee}`} name={p.name} tag={<Badge status="AT_RISK" label="Contract ends" small />} when={fmtDate(p.date, { noYear: true })} />)}
                {d.documents_expiring.map((x, i) => <Row key={`d${i}`} name={x.name} tag={<Badge status="REJECTED" label={`${x.title} expires`} small />} when={fmtDate(x.date)} />)}
                {d.events.map((e, i) => (
                  <Row key={`e${i}`} name={e.name} onClick={() => go(`people/${e.employee}`)}
                    tag={<Pill color={e.kind === 'Birthday' ? '#be185d' : '#1d4ed8'} bg={e.kind === 'Birthday' ? '#fdf2f8' : '#eff6ff'}>{e.kind === 'Birthday' ? '🎂 Birthday' : `🎉 ${e.years} yr${e.years > 1 ? 's' : ''}`}</Pill>}
                    when={e.in_days === 0 ? 'Today' : e.in_days === 1 ? 'Tomorrow' : fmtDate(e.date, { noYear: true })} />
                ))}
                {!d.events.length && !d.probation.length && !d.documents_expiring.length && <ChartEmpty text="Nothing in the next two weeks" height={160} />}
              </div>
            </ChartCard>
          </ChartRow>
        </>
      )}
    </DashboardFrame>
  )
}

function Row({ name, tag, when, onClick }) {
  return (
    <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', border: '1px solid #eef0f3', borderRadius: 8, cursor: onClick ? 'pointer' : 'default' }}>
      <Avatar name={name} size={28} />
      <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
      {tag}<span style={{ fontSize: 12, color: '#6b7280', minWidth: 60, textAlign: 'right' }}>{when}</span>
    </div>
  )
}
