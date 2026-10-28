// pages/shared/purchase/PurchaseDashboard.jsx
// Purchase dashboard: spend month on month, top vendors, PO status, bills payable by age and the procurement funnel.
import { useNavigate } from 'react-router-dom'
import {
  ChartCard, ChartEmpty, DonutRing, FunnelBand, GradientArea, GradientBars, Legend, ProgressCards, SERIES, count, inr, inrShort, rupeeShort,
} from '../../../components/charts'
import { BannerButton, ChartRow, DashboardFrame, KpiGrid, KpiTile } from '../../../components/dashboard/ModuleDashboard'
import { useModuleDashboard } from '../../../components/dashboard/useModuleDashboard'
import { countItems, trendIsEmpty, trendRows } from '../../../components/dashboard/dashboardData'

const SERIES_DEF = [
  { key: 'po_value', label: 'PO value', color: SERIES[0] },
  { key: 'received_value', label: 'Goods received', color: SERIES[1] },
  { key: 'billed_value', label: 'Vendor bills', color: SERIES[2] },
]
const AGE = [['not_due', 'Not due'], ['d0_30', '1–30 days'], ['d31_60', '31–60 days'], ['d61_90', '61–90 days'], ['d90_plus', '90+ days']]

export default function PurchaseDashboard({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = `/${role === 'manager' ? 'manager' : 'employee'}/purchase`
  const { data, error, loading, reload } = useModuleDashboard('purchase')
  const k = data?.kpis || {}
  const vendorsTotal = (data?.top_vendors || []).reduce((s, v) => s + Number(v.value), 0)
  const f = data?.funnel || {}
  return (
    <DashboardFrame eyebrow="Purchase" title="Purchase Dashboard" loading={loading} error={error} onRefresh={reload}
      subtitle="What we are buying, from whom, what is waiting for approval and what we owe suppliers"
      actions={<BannerButton onClick={() => navigate(`${base}/purchase-orders/new`)}>+ New PO</BannerButton>}>
      <KpiGrid>
        <KpiTile loading={loading} label="PO value · 12 months" value={rupeeShort(k.po_value_12m)} sub={`${count(k.po_count_12m)} purchase orders`} />
        <KpiTile loading={loading} label="Open POs" value={count(k.open_po_count)} sub={`${rupeeShort(k.open_po_value)} still to receive`} onClick={() => navigate(`${base}/purchase-orders`)} />
        <KpiTile loading={loading} label="POs awaiting approval" value={count(k.pending_approval)} tone={k.pending_approval ? 'warn' : undefined} onClick={() => navigate(`${base}/purchase-orders`)} />
        <KpiTile loading={loading} label="Open indents" value={count(k.open_indents)} sub={`${count(k.rfqs_awaiting)} RFQs awaiting quotes`} onClick={() => navigate(`${base}/indents`)} />
        <KpiTile loading={loading} label="Bills to check" value={count((k.bills_to_match || 0) + (k.bills_to_approve || 0))} sub={`${count(k.bills_to_match)} to match · ${count(k.bills_to_approve)} to approve`} onClick={() => navigate(`${base}/invoices`)} />
        <KpiTile loading={loading} label="We owe suppliers" value={rupeeShort(k.payable)} sub={Number(k.overdue_payable) ? `${rupeeShort(k.overdue_payable)} overdue` : 'nothing overdue'} tone={Number(k.overdue_payable) ? 'bad' : undefined} />
      </KpiGrid>

      <ChartRow cols="2:1">
        <ChartCard title="Purchases month on month" subtitle="Last 12 months" onOpen={() => navigate(`${base}/purchase-orders`)} openLabel="Open purchase orders"
          legend={<Legend items={SERIES_DEF.map(s => ({ label: s.label, color: s.color }))} />}>
          {!data || trendIsEmpty(data.trend) ? <ChartEmpty height={290} text="No purchases in the last 12 months" /> : (
            <GradientArea data={trendRows(data.trend)} xKey="month" series={SERIES_DEF} yLabel="Value (in INR)" height={290}
              yFormat={inrShort} valueFormat={v => `₹${inr(v)}`} />
          )}
        </ChartCard>
        <ChartCard title="Top vendors" subtitle="By PO value, last 12 months">
          <ProgressCards maxHeight={300} empty="No purchase orders yet" onRowClick={r => navigate(`/${role === 'manager' ? 'manager' : 'employee'}/vendors/${r.key}`)}
            rows={(data?.top_vendors || []).map((v, i) => ({ key: v.id, name: `${i + 1}. ${v.name}`, badge: `${v.count} PO${v.count === 1 ? '' : 's'}`,
              value: Number(v.value), max: vendorsTotal, valueText: inr(v.value), maxText: inr(vendorsTotal) }))} />
        </ChartCard>
      </ChartRow>

      <ChartRow cols="1:1">
        <ChartCard title="Purchase orders by status" subtitle="All purchase orders">
          {!data?.po_status?.length ? <ChartEmpty height={200} text="No purchase orders yet" /> : (
            <DonutRing size={200} thickness={32} centerSub="purchase orders" items={countItems(data.po_status).map((it, i) => ({ ...it, color: SERIES[i] }))} />
          )}
        </ChartCard>
        <ChartCard title="Bills payable by age" subtitle="Approved vendor bills not yet fully paid">
          {!data || !AGE.some(([key]) => Number(data.payable_ageing?.[key])) ? <ChartEmpty height={200} text="Nothing payable right now" /> : (
            <GradientBars height={220} colorBy="category" valueFormat={v => `₹${inr(v)}`} axisFormat={inrShort}
              data={AGE.map(([key, label], i) => ({ age: label, value: Number(data.payable_ageing[key]), color: ['#2E9E4A', '#E8710A', '#C2185B', '#9B1450', '#6E0E39'][i] }))}
              xKey="age" series={[{ key: 'value', label: 'Payable' }]} />
          )}
        </ChartCard>
      </ChartRow>

      <ChartCard title="Procurement flow" subtitle="Documents raised at each step, last 12 months — an RFQ is optional and one PO can have several goods receipts">
        <FunnelBand showRates={false} onStageClick={s => navigate(`${base}/${s.path}`)}
          stages={[
            { label: 'Indents', value: f.indents || 0, path: 'indents' },
            { label: 'RFQs', value: f.rfqs || 0, path: 'rfqs' },
            { label: 'Purchase orders', value: f.pos || 0, path: 'purchase-orders' },
            { label: 'Goods received', value: f.grns || 0, path: 'grns' },
            { label: 'Vendor bills', value: f.bills || 0, path: 'invoices' },
          ]} />
      </ChartCard>
    </DashboardFrame>
  )
}
