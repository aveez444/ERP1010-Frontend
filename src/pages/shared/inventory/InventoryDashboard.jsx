// pages/shared/inventory/InventoryDashboard.jsx
// Inventory dashboard: stock value, movement in vs out, value by item type / warehouse, top items and re-order alerts.
import { useNavigate } from 'react-router-dom'
import {
  ChartCard, ChartEmpty, DonutRing, GradientArea, GradientBars, Legend, ProgressCards, SERIES, count, inr, inrShort, rupeeShort,
} from '../../../components/charts'
import { ChartRow, DashboardFrame, KpiGrid, KpiTile } from '../../../components/dashboard/ModuleDashboard'
import { useModuleDashboard } from '../../../components/dashboard/useModuleDashboard'
import { trendIsEmpty, trendRows } from '../../../components/dashboard/dashboardData'

const MOVES = [{ key: 'in_value', label: 'Stock in', color: SERIES[0] }, { key: 'out_value', label: 'Stock out', color: SERIES[1] }]

export default function InventoryDashboard({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = `/${role === 'manager' ? 'manager' : 'employee'}/inventory`
  const { data, error, loading, reload } = useModuleDashboard('inventory')
  const k = data?.kpis || {}
  const money = v => `₹${inr(v)}`
  return (
    <DashboardFrame eyebrow="Inventory" title="Inventory Dashboard" loading={loading} error={error} onRefresh={reload}
      subtitle="Stock value, what moved in and out, where the money sits and what needs re-ordering">
      <KpiGrid>
        <KpiTile loading={loading} label="Stock value" value={rupeeShort(k.stock_value)} sub="quantity on hand × batch cost" onClick={() => navigate(`${base}/stock`)} />
        <KpiTile loading={loading} label="Items in stock" value={count(k.items_in_stock)} sub={`of ${count(k.items_active)} active items`} />
        <KpiTile loading={loading} label="Below re-order level" value={count(k.below_reorder)} tone={k.below_reorder ? 'warn' : undefined} />
        <KpiTile loading={loading} label="Waiting for QC" value={rupeeShort(k.pending_qc_value)} sub="stock not yet passed" />
        <KpiTile loading={loading} label="Open reservations" value={count(k.open_reservations)} onClick={() => navigate(`${base}/reservations`)} />
        <KpiTile loading={loading} label="Issue slips · this month" value={count(k.issues_this_month)} onClick={() => navigate(`${base}/issue-slips`)} />
      </KpiGrid>

      <ChartRow cols="2:1">
        <ChartCard title="Stock movement month on month" subtitle="Value received vs value issued, last 12 months" onOpen={() => navigate(`${base}/ledger`)} openLabel="Open stock ledger"
          legend={<Legend items={MOVES.map(s => ({ label: s.label, color: s.color }))} />}>
          {!data || trendIsEmpty(data.trend) ? <ChartEmpty height={290} text="No stock movements in the last 12 months" /> : (
            <GradientArea data={trendRows(data.trend)} xKey="month" series={MOVES} yLabel="Value (in INR)" height={290} yFormat={inrShort} valueFormat={money} />
          )}
        </ChartCard>
        <ChartCard title="Stock value by type" subtitle="Raw material, finished goods, spares …">
          {!data?.by_type?.length ? <ChartEmpty height={200} text="No stock on hand" /> : (
            <DonutRing size={200} thickness={32} valueFormat={rupeeShort} centerValue={rupeeShort(k.stock_value)} centerSub="in stock"
              items={data.by_type.map((r, i) => ({ label: r.label, value: Number(r.value), color: SERIES[i] }))} />
          )}
        </ChartCard>
      </ChartRow>

      <ChartRow cols="1:1">
        <ChartCard title="Stock value by warehouse" onOpen={() => navigate(`${base}/warehouses`)} openLabel="Open warehouses">
          {!data?.by_warehouse?.length ? <ChartEmpty height={200} text="No stock on hand" /> : (
            <GradientBars horizontal colorBy="category" height={Math.max(160, data.by_warehouse.length * 46)} categoryWidth={140}
              data={data.by_warehouse.map((r, i) => ({ name: r.label, value: Number(r.value), color: SERIES[(i + 3) % SERIES.length] }))}
              xKey="name" series={[{ key: 'value', label: 'Stock value' }]} valueFormat={money} axisFormat={inrShort} />
          )}
        </ChartCard>
        <ChartCard title="Highest-value items" subtitle="Where most of the stock money is">
          {!data?.top_items?.length ? <ChartEmpty height={200} text="No stock on hand" /> : (
            <GradientBars horizontal height={Math.max(160, data.top_items.length * 40)} categoryWidth={150}
              data={data.top_items.map(r => ({ name: r.name.length > 22 ? `${r.name.slice(0, 22)}…` : r.name, full: `${r.code} ${r.name}`, value: Number(r.value) }))}
              xKey="name" tooltipLabel={(l, p) => p?.[0]?.payload?.full || l} series={[{ key: 'value', label: 'Stock value', color: SERIES[3] }]} valueFormat={money} axisFormat={inrShort} />
          )}
        </ChartCard>
      </ChartRow>

      <ChartCard title="Below re-order level" subtitle="On hand compared with the re-order level — re-order the shortest bars first"
        onOpen={() => navigate(`/${role === 'manager' ? 'manager' : 'employee'}/purchase/indents/new`)} openLabel="Raise an indent">
        <ProgressCards empty="Every item is above its re-order level" color="#B54708"
          rows={(data?.below_reorder || []).map(r => ({ key: r.id, name: `${r.code} · ${r.name}`, value: Number(r.on_hand), max: Number(r.reorder_level),
            valueText: `${Number(r.on_hand)} ${r.uom}`, maxText: `${Number(r.reorder_level)} ${r.uom} re-order level` }))} />
      </ChartCard>
    </DashboardFrame>
  )
}
