// pages/shared/vendors/VendorsDashboard.jsx
// Vendors dashboard: vendor base (status, category, MSME), spend by vendor and category, top-rated vendors, new vendors per month.
import { useNavigate } from 'react-router-dom'
import {
  ChartCard, ChartEmpty, DonutRing, GradientArea, GradientBars, ProgressCards, SERIES, count, inr, rupeeShort,
} from '../../../components/charts'
import { ChartRow, DashboardFrame, KpiGrid, KpiTile } from '../../../components/dashboard/ModuleDashboard'
import { useModuleDashboard } from '../../../components/dashboard/useModuleDashboard'
import { countItems, trendIsEmpty, trendRows } from '../../../components/dashboard/dashboardData'

const STATUS_COLOR = { Active: '#2E9E4A', Inactive: '#9CA3AF', Blacklisted: '#C2185B' }
// One colour per category, shared by the count bars and the spend donut; "Other" stays grey.
const CATEGORY_COLOR = {
  Mechanical: SERIES[0], Electrical: SERIES[1], 'Raw Material': SERIES[2], Consumable: SERIES[3],
  'Logistics / Transport': SERIES[4], 'IT / Software': SERIES[5], Other: '#9CA3AF',
}
const categoryColor = label => CATEGORY_COLOR[label] || '#9CA3AF'

export default function VendorsDashboard({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = `/${role === 'manager' ? 'manager' : 'employee'}/vendors`
  const { data, error, loading, reload } = useModuleDashboard('vendors')
  const k = data?.kpis || {}
  const spendTotal = (data?.top_spend || []).reduce((s, v) => s + Number(v.value), 0)
  return (
    <DashboardFrame eyebrow="Vendors" title="Vendors Dashboard" loading={loading} error={error} onRefresh={reload}
      subtitle="Who we buy from, how much, in which categories, and how they are rated">
      <KpiGrid>
        <KpiTile loading={loading} label="Active vendors" value={count(k.active)} sub={`of ${count(k.total)} registered`} onClick={() => navigate(base)} />
        <KpiTile loading={loading} label="Approved" value={count(k.approved)} sub={k.total ? `${Math.round((k.approved / k.total) * 100)}% of vendors` : undefined} />
        <KpiTile loading={loading} label="MSME vendors" value={count(k.msme)} sub="must be paid within 45 days" />
        <KpiTile loading={loading} label="Blacklisted" value={count(k.blacklisted)} tone={k.blacklisted ? 'bad' : undefined} />
        <KpiTile loading={loading} label="Approved vendor list" value={count(k.avl_entries)} sub="item-category approvals" onClick={() => navigate(`${base}/avl`)} />
        <KpiTile loading={loading} label="Spend · 12 months" value={rupeeShort(k.spend_12m)} sub={`${count(k.vendors_used_12m)} vendors used · avg rating ${k.avg_rating ?? '—'}`} />
      </KpiGrid>

      <ChartRow cols="2:1">
        <ChartCard title="Spend by vendor" subtitle="Purchase-order value, last 12 months">
          <ProgressCards maxHeight={310} empty="No purchase orders in the last 12 months" onRowClick={r => navigate(`${base}/${r.key}`)}
            rows={(data?.top_spend || []).map((v, i) => ({ key: v.id, name: `${i + 1}. ${v.name}`, badge: `${v.count} PO${v.count === 1 ? '' : 's'} · ${spendTotal ? Math.round((Number(v.value) / spendTotal) * 100) : 0}%`,
              value: Number(v.value), max: spendTotal, valueText: inr(v.value), maxText: inr(spendTotal) }))} />
        </ChartCard>
        <ChartCard title="Vendors by status">
          {!data?.by_status?.length ? <ChartEmpty height={200} text="No vendors yet" /> : (
            <DonutRing size={200} thickness={32} centerSub="vendors" items={countItems(data.by_status).map(it => ({ ...it, color: STATUS_COLOR[it.label] }))} />
          )}
        </ChartCard>
      </ChartRow>

      <ChartRow cols="1:1">
        <ChartCard title="Vendors by category">
          {!data?.by_category?.length ? <ChartEmpty height={200} text="No vendors yet" /> : (
            <GradientBars horizontal colorBy="category" height={Math.max(160, data.by_category.length * 40)} categoryWidth={140}
              data={data.by_category.map(r => ({ name: r.label, n: r.count, color: categoryColor(r.label) }))} xKey="name" series={[{ key: 'n', label: 'Vendors' }]} />
          )}
        </ChartCard>
        <ChartCard title="Spend by category" subtitle="Last 12 months">
          {!data?.spend_by_category?.length ? <ChartEmpty height={200} text="No purchases in the last 12 months" /> : (
            <DonutRing size={200} thickness={32} valueFormat={rupeeShort} centerValue={rupeeShort(k.spend_12m)} centerSub="spend"
              items={data.spend_by_category.map(r => ({ label: r.label, value: Number(r.value), color: categoryColor(r.label) }))} />
          )}
        </ChartCard>
      </ChartRow>

      <ChartRow cols="1:1">
        <ChartCard title="New vendors month on month" subtitle="Last 12 months">
          {!data || trendIsEmpty(data.trend) ? <ChartEmpty height={230} text="No vendors added in the last 12 months" /> : (
            <GradientArea data={trendRows(data.trend)} xKey="month" height={230} yFormat={count} valueFormat={count}
              series={[{ key: 'new_vendors', label: 'New vendors', color: SERIES[1] }]} />
          )}
        </ChartCard>
        <ChartCard title="Top-rated vendors" subtitle="Rating out of 5">
          <ProgressCards maxHeight={260} empty="No vendors have a rating yet" color="#2E9E4A" onRowClick={r => navigate(`${base}/${r.key}`)}
            rows={(data?.top_rated || []).map(v => ({ key: v.id, name: v.name, value: Number(v.rating), max: 5, valueText: Number(v.rating).toFixed(2), maxText: '5.00' }))} />
        </ChartCard>
      </ChartRow>
    </DashboardFrame>
  )
}
