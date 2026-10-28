// pages/shared/engineering/EngineeringDashboard.jsx
// Engineering dashboard: items by class, BOM and package status, open change notices and month-on-month activity.
import { useNavigate } from 'react-router-dom'
import { ChartCard, ChartEmpty, DonutRing, GradientArea, GradientBars, Legend, SERIES, count } from '../../../components/charts'
import { ChartRow, DashboardFrame, KpiGrid, KpiTile } from '../../../components/dashboard/ModuleDashboard'
import { useModuleDashboard } from '../../../components/dashboard/useModuleDashboard'
import { classItems, countItems, trendIsEmpty, trendRows } from '../../../components/dashboard/dashboardData'

const ACTIVITY = [
  { key: 'boms', label: 'BOMs created', color: SERIES[0] },
  { key: 'packages', label: 'Packages created', color: SERIES[1] },
  { key: 'ecns', label: 'Change notices raised', color: SERIES[2] },
]
const PRIORITY_COLOR = { Low: '#2E9E4A', Medium: '#E8710A', High: '#C2185B', Critical: '#7A0F3A', Urgent: '#7A0F3A' }

export default function EngineeringDashboard({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = `/${role === 'manager' ? 'manager' : 'employee'}/engineering`
  const { data, error, loading, reload } = useModuleDashboard('engineering')
  const k = data?.kpis || {}
  return (
    <DashboardFrame eyebrow="Engineering" title="Engineering Dashboard" loading={loading} error={error} onRefresh={reload}
      subtitle="Item masters, bills of material, engineering packages and change notices at a glance">
      <KpiGrid>
        <KpiTile loading={loading} label="Active items" value={count(k.items_active)} onClick={() => navigate(`${base}/items/list`)} />
        <KpiTile loading={loading} label="Approved BOMs" value={count(k.boms_approved)} onClick={() => navigate(`${base}/boms/list`)} />
        <KpiTile loading={loading} label="BOMs awaiting approval" value={count(k.boms_pending)} tone={k.boms_pending ? 'warn' : undefined} onClick={() => navigate(`${base}/boms/list`)} />
        <KpiTile loading={loading} label="Packages released · 12 months" value={count(k.packages_released_12m)} sub={`${count(k.packages_in_review)} under review`} />
        <KpiTile loading={loading} label="Open change notices" value={count(k.ecns_open)} tone={k.ecns_open ? 'warn' : undefined} />
        <KpiTile loading={loading} label="Documents · 30 days" value={count(k.docs_30d)} sub="drawings, specs, datasheets" />
      </KpiGrid>

      <ChartRow cols="2:1">
        <ChartCard title="Engineering activity month on month" subtitle="Last 12 months"
          legend={<Legend items={ACTIVITY.map(s => ({ label: s.label, color: s.color }))} />}>
          {!data || trendIsEmpty(data.trend) ? <ChartEmpty height={280} text="No engineering activity in the last 12 months" /> : (
            <GradientArea data={trendRows(data.trend)} xKey="month" series={ACTIVITY} height={280} yFormat={count} valueFormat={count} />
          )}
        </ChartCard>
        <ChartCard title="Active items by class" subtitle="A = critical, C = commodity">
          {!data?.items_by_class?.length ? <ChartEmpty height={200} text="No engineering items yet" /> : (
            <DonutRing size={200} thickness={32} centerSub="items" items={classItems(data.items_by_class)} />
          )}
        </ChartCard>
      </ChartRow>

      <ChartRow cols="1:1:1">
        <ChartCard title="BOMs by status">
          {!data?.bom_status?.length ? <ChartEmpty height={190} text="No BOMs yet" /> : (
            <GradientBars horizontal colorBy="category" height={Math.max(190, data.bom_status.length * 48)} categoryWidth={120}
              data={data.bom_status.map((r, i) => ({ name: r.label, n: r.count, color: SERIES[i] }))} xKey="name" series={[{ key: 'n', label: 'BOMs' }]} />
          )}
        </ChartCard>
        <ChartCard title="Packages by status">
          {!data?.package_status?.length ? <ChartEmpty height={190} text="No engineering packages yet" /> : (
            <DonutRing size={170} thickness={28} centerSub="packages" items={countItems(data.package_status).map((it, i) => ({ ...it, color: SERIES[i] }))} />
          )}
        </ChartCard>
        <ChartCard title="Open change notices by priority">
          {!data?.ecn_priority?.length ? <ChartEmpty height={190} text="No open change notices" /> : (
            <GradientBars colorBy="category" height={200}
              data={data.ecn_priority.map(r => ({ name: r.label, n: r.count, color: PRIORITY_COLOR[r.label] || '#6B7280' }))} xKey="name" series={[{ key: 'n', label: 'Change notices' }]} />
          )}
        </ChartCard>
      </ChartRow>
    </DashboardFrame>
  )
}
