// pages/manager/mrp/MRPDashboard.jsx
// MRP dashboard (managers): runs per month, shortage value trend, biggest open shortages, shortages by item class, line status.
import { useNavigate } from 'react-router-dom'
import {
  ChartCard, ChartEmpty, DonutRing, GradientArea, GradientBars, Legend, ProgressCards, SERIES, count, inr, inrShort, rupeeShort,
} from '../../../components/charts'
import { ChartRow, DashboardFrame, KpiGrid, KpiTile } from '../../../components/dashboard/ModuleDashboard'
import { useModuleDashboard } from '../../../components/dashboard/useModuleDashboard'
import { classItems, countItems, trendIsEmpty, trendRows } from '../../../components/dashboard/dashboardData'

export default function MRPDashboard() {
  const navigate = useNavigate()
  const base = '/manager/mrp'
  const { data, error, loading, reload } = useModuleDashboard('mrp')
  const k = data?.kpis || {}
  const lastRun = k.last_run ? new Date(k.last_run).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
  return (
    <DashboardFrame eyebrow="MRP" title="MRP Dashboard" loading={loading} error={error} onRefresh={reload}
      subtitle="Material requirement runs, shortages still to be covered and what is already on indent">
      <KpiGrid>
        <KpiTile loading={loading} label="MRP runs · 12 months" value={count(k.runs_12m)} sub={k.failed_runs_12m ? `${count(k.failed_runs_12m)} failed` : 'none failed'}
          onClick={() => navigate(`${base}/runs`)} />
        <KpiTile loading={loading} label="Last completed run" value={lastRun} sub={k.last_run_number || undefined} />
        <KpiTile loading={loading} label="Open shortages" value={count(k.open_shortages)} sub="no indent raised yet" tone={k.open_shortages ? 'warn' : undefined} />
        <KpiTile loading={loading} label="Shortage value · last run" value={rupeeShort(k.shortage_value_last_run)} />
        <KpiTile loading={loading} label="Indents raised from MRP" value={count(k.indents_raised)} onClick={() => navigate('/manager/purchase/indents')} />
      </KpiGrid>

      <ChartRow cols="1:1">
        <ChartCard title="MRP runs month on month" subtitle="Last 12 months" onOpen={() => navigate(`${base}/runs`)} openLabel="Open MRP runs"
          legend={<Legend items={[{ label: 'Completed', color: SERIES[0] }, { label: 'Failed', color: '#C2185B' }]} />}>
          {!data || trendIsEmpty(data.trend) ? <ChartEmpty height={240} text="No MRP runs in the last 12 months" /> : (
            <GradientBars stack height={240} data={trendRows(data.trend)} xKey="month"
              series={[{ key: 'completed', label: 'Completed', color: SERIES[0] }, { key: 'failed', label: 'Failed', color: '#C2185B' }]} />
          )}
        </ChartCard>
        <ChartCard title="Shortage value month on month" subtitle="Value short at the end of each completed run">
          {!data || trendIsEmpty(data.shortage_value) ? <ChartEmpty height={240} text="No shortages recorded" /> : (
            <GradientArea data={trendRows(data.shortage_value)} xKey="month" height={240} yFormat={inrShort} valueFormat={v => `₹${inr(v)}`}
              series={[{ key: 'shortage_value', label: 'Shortage value', color: SERIES[1] }]} />
          )}
        </ChartCard>
      </ChartRow>

      <ChartRow cols="2:1">
        <ChartCard title="Biggest open shortages" subtitle="Available against required — raise indents for these first">
          <ProgressCards maxHeight={320} empty="No open shortages" color="#B54708"
            rows={(data?.top_shortages || []).map((l, i) => ({ key: `${l.run}-${i}`, name: l.name, badge: `${l.run} · short ${Number(l.shortage)} ${l.uom}`,
              value: Number(l.available), max: Number(l.required), valueText: `${Number(l.available)} ${l.uom} available`, maxText: `${Number(l.required)} required` }))} />
        </ChartCard>
        <div style={{ display: 'grid', gap: 18, minWidth: 0 }}>
          <ChartCard title="Open shortages by item class">
            {!data?.shortage_by_class?.length ? <ChartEmpty height={150} text="No open shortages" /> : (
              <DonutRing size={160} thickness={26} centerSub="lines" items={classItems(data.shortage_by_class)} />
            )}
          </ChartCard>
          <ChartCard title="MRP lines by status">
            {!data?.line_status?.length ? <ChartEmpty height={150} text="No MRP lines yet" /> : (
              <DonutRing size={160} thickness={26} centerSub="lines" items={countItems(data.line_status).map((it, i) => ({ ...it, color: SERIES[i] }))} />
            )}
          </ChartCard>
        </div>
      </ChartRow>
    </DashboardFrame>
  )
}
