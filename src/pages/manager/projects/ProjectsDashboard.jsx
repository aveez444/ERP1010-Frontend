// pages/manager/projects/ProjectsDashboard.jsx
// Projects dashboard (managers): contract value vs cost, margin, cost mix and monthly cost, milestones, material status.
import { useNavigate } from 'react-router-dom'
import {
  ChartCard, ChartEmpty, DonutRing, GradientArea, GradientBars, Legend, ProgressCards, SERIES, count, inr, inrShort, rupeeShort,
} from '../../../components/charts'
import { BannerButton, ChartRow, DashboardFrame, KpiGrid, KpiTile } from '../../../components/dashboard/ModuleDashboard'
import { useModuleDashboard } from '../../../components/dashboard/useModuleDashboard'
import { countItems, trendIsEmpty, trendRows } from '../../../components/dashboard/dashboardData'

const COSTS = [
  { key: 'procurement', label: 'Procurement', color: SERIES[0] },
  { key: 'inventory', label: 'Inventory', color: SERIES[1] },
  { key: 'labour', label: 'Labour', color: SERIES[2] },
  { key: 'vendor', label: 'Vendor', color: SERIES[3] },
  { key: 'other', label: 'Other', color: SERIES[4] },
]

export default function ProjectsDashboard() {
  const navigate = useNavigate()
  const base = '/manager/projects'
  const { data, error, loading, reload } = useModuleDashboard('projects')
  const k = data?.kpis || {}
  const money = v => `₹${inr(v)}`
  const projects = data?.projects || []
  return (
    <DashboardFrame eyebrow="Projects" title="Projects Dashboard" loading={loading} error={error} onRefresh={reload}
      subtitle="Contract value against cost to date, margin, milestones and materials for every live project"
      actions={<BannerButton onClick={() => navigate(`${base}/new`)}>+ New Project</BannerButton>}>
      <KpiGrid>
        <KpiTile loading={loading} label="Active projects" value={count(k.active)} sub={`${count(k.live)} live incl. planning / on hold`} onClick={() => navigate(`${base}/list`)} />
        <KpiTile loading={loading} label="Contract value" value={rupeeShort(k.contract_value)} sub="live projects" />
        <KpiTile loading={loading} label="Cost to date" value={rupeeShort(k.cost_to_date)} sub={k.margin_pct != null ? `margin ${k.margin_pct}%` : undefined}
          tone={k.margin_pct != null && Number(k.margin_pct) < 0 ? 'bad' : undefined} />
        <KpiTile loading={loading} label="Over budget" value={count(k.over_budget)} tone={k.over_budget ? 'bad' : undefined} sub="cost above contract value" />
        <KpiTile loading={loading} label="Overdue milestones" value={count(k.overdue_milestones)} tone={k.overdue_milestones ? 'warn' : undefined} />
        <KpiTile loading={loading} label="Past end date" value={count(k.late_projects)} tone={k.late_projects ? 'warn' : undefined} sub="live projects" />
      </KpiGrid>

      <ChartRow cols="2:1">
        <ChartCard title="Project costs month on month" subtitle="Costs recorded, last 12 months, by type"
          legend={<Legend items={COSTS.map(s => ({ label: s.label, color: s.color }))} />}>
          {!data || trendIsEmpty(data.trend) ? <ChartEmpty height={280} text="No project costs recorded in the last 12 months" /> : (
            <GradientArea data={trendRows(data.trend)} xKey="month" series={COSTS} stack height={280} yLabel="Cost (in INR)" yFormat={inrShort} valueFormat={money} />
          )}
        </ChartCard>
        <ChartCard title="Cost mix" subtitle="Live projects">
          {!data?.cost_mix?.some(c => Number(c.value)) ? <ChartEmpty height={200} text="No costs yet" /> : (
            <DonutRing size={200} thickness={32} valueFormat={rupeeShort} centerValue={rupeeShort(k.cost_to_date)} centerSub="cost to date"
              items={data.cost_mix.map((c, i) => ({ label: c.label, value: Number(c.value), color: COSTS[i]?.color }))} />
          )}
        </ChartCard>
      </ChartRow>

      <ChartRow cols="2:1">
        <ChartCard title="Contract value vs cost" subtitle="Largest live projects" onOpen={() => navigate(`${base}/list`)} openLabel="Open projects"
          legend={projects.length ? <Legend items={[{ label: 'Contract value', color: SERIES[0] }, { label: 'Cost to date', color: SERIES[1] }]} /> : null}>
          {!projects.length ? <ChartEmpty height={220} text="No live projects" /> : (
            <GradientBars horizontal height={Math.max(180, projects.length * 52)} categoryWidth={130} valueFormat={money} axisFormat={inrShort}
              onBarClick={d => d?.payload?.id && navigate(`${base}/${d.payload.id}`)}
              data={projects.map(p => ({ id: p.id, name: p.number || p.name, full: `${p.number} ${p.name}`, value: Number(p.contract_value), cost: Number(p.cost) }))}
              xKey="name" tooltipLabel={(l, p) => p?.[0]?.payload?.full || l}
              series={[{ key: 'value', label: 'Contract value', color: SERIES[0] }, { key: 'cost', label: 'Cost to date', color: SERIES[1] }]} />
          )}
        </ChartCard>
        <ChartCard title="Projects by status">
          {!data?.by_status?.length ? <ChartEmpty height={200} text="No projects yet" /> : (
            <DonutRing size={200} thickness={32} centerSub="projects" items={countItems(data.by_status).map((it, i) => ({ ...it, color: SERIES[i] }))} />
          )}
        </ChartCard>
      </ChartRow>

      <ChartRow cols="1:1">
        <ChartCard title="Milestones completed" subtitle="Live projects">
          <ProgressCards maxHeight={300} empty="No milestones set on live projects" color="#2E9E4A" onRowClick={r => navigate(`${base}/${r.key}`)}
            rows={projects.filter(p => p.milestones).map(p => ({ key: p.id, name: `${p.number} · ${p.name}`, badge: p.end_date ? `ends ${new Date(p.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : undefined,
              value: p.milestones_done, max: p.milestones, valueText: `${p.milestones_done} done`, maxText: `${p.milestones} milestones` }))} />
        </ChartCard>
        <ChartCard title="Material requirements" subtitle="Live projects, by status">
          {!data?.materials?.length ? <ChartEmpty height={200} text="No material requirements yet" /> : (
            <GradientBars colorBy="category" height={230} data={data.materials.map((r, i) => ({ name: r.label, n: r.count, color: SERIES[i] }))}
              xKey="name" series={[{ key: 'n', label: 'Lines' }]} />
          )}
        </ChartCard>
      </ChartRow>
    </DashboardFrame>
  )
}
