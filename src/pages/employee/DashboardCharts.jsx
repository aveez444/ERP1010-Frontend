// pages/employee/DashboardCharts.jsx

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { formatMoney, formatMoneyCompact, formatShortDate } from "./dashboardFormat";

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="ed-tooltip">
      <div className="ed-tooltip-label">{formatShortDate(label)}</div>
      <div className="ed-tooltip-value">{formatMoney(payload[0].value)}</div>
      <div className="ed-tooltip-sub">{payload[0].payload.count} order(s)</div>
    </div>
  );
}

export function SalesTrendChart({ data, loading }) {
  if (loading) return <div className="ed-chart-skeleton" />;

  if (!data || data.length === 0) {
    return <div className="ed-chart-empty">No confirmed orders in this period yet</div>;
  }

  const chartData = data.map((d) => ({ ...d, value: Number(d.value) }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="edSalesFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={formatShortDate}
          axisLine={false}
          tickLine={false}
          tick={{ fill: "var(--muted)", fontSize: 11 }}
          dy={8}
        />
        <YAxis
          tickFormatter={formatMoneyCompact}
          axisLine={false}
          tickLine={false}
          tick={{ fill: "var(--muted)", fontSize: 11 }}
          width={48}
        />
        <Tooltip content={<TrendTooltip />} />
        <Area
          type="monotone"
          dataKey="value"
          stroke="var(--accent)"
          strokeWidth={2.5}
          fill="url(#edSalesFill)"
          dot={{ r: 3, fill: "var(--accent)", strokeWidth: 0 }}
          activeDot={{ r: 6, strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function DomesticExportSplit({ data, loading }) {
  if (loading) return <div className="ed-chart-skeleton" style={{ height: 90 }} />;

  const domestic = Number(data?.domestic?.value || 0);
  const exportVal = Number(data?.export?.value || 0);
  const total = domestic + exportVal;

  const domesticPct = total ? (domestic / total) * 100 : 50;
  const exportPct = total ? (exportVal / total) * 100 : 50;

  return (
    <div className="ed-split">
      <div className="ed-split-bar">
        <div className="ed-split-bar-domestic" style={{ width: `${domesticPct}%` }} />
        <div className="ed-split-bar-export" style={{ width: `${exportPct}%` }} />
      </div>
      <div className="ed-split-legend">
        <div className="ed-split-legend-item">
          <span className="ed-dot ed-dot-domestic" />
          Domestic — {formatMoney(domestic)}
          {data?.domestic?.percentage !== null && data?.domestic?.percentage !== undefined && (
            <span className="ed-split-pct"> ({Number(data.domestic.percentage).toFixed(0)}%)</span>
          )}
        </div>
        <div className="ed-split-legend-item">
          <span className="ed-dot ed-dot-export" />
          Export — {formatMoney(exportVal)}
          {data?.export?.percentage !== null && data?.export?.percentage !== undefined && (
            <span className="ed-split-pct"> ({Number(data.export.percentage).toFixed(0)}%)</span>
          )}
        </div>
      </div>
    </div>
  );
}