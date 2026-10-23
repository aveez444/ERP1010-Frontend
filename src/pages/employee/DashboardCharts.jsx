// pages/employee/DashboardCharts.jsx
// Sales charts shared by the employee and manager dashboards, drawn with the ERP chart kit
// (components/charts): gradient area for the trend, ring for domestic vs export.

import { ChartEmpty, ChartSkeleton, DonutRing, GradientArea, SERIES, inrShort } from "../../components/charts";
import { formatMoney, formatShortDate } from "./dashboardFormat";

export function SalesTrendChart({ data, loading }) {
  if (loading) return <ChartSkeleton height={260} />;

  if (!data || data.length === 0) {
    return <ChartEmpty text="No confirmed orders in this period yet" height={260} />;
  }

  const chartData = data.map((d) => ({ ...d, value: Number(d.value) }));

  return (
    <GradientArea
      data={chartData}
      xKey="date"
      xFormat={formatShortDate}
      series={[{ key: "value", label: "Confirmed sales", color: SERIES[0] }]}
      yFormat={inrShort}
      valueFormat={(v) => formatMoney(v)}
      yLabel="Sales (in INR)"
      height={260}
      tooltipExtra={(payload) => (
        <div style={{ fontSize: 11.5, color: "#6B7280", marginTop: 4 }}>{payload?.[0]?.payload?.count} order(s)</div>
      )}
    />
  );
}

export function DomesticExportSplit({ data, loading }) {
  if (loading) return <ChartSkeleton height={170} />;

  const domestic = Number(data?.domestic?.value || 0);
  const exportVal = Number(data?.export?.value || 0);

  return (
    <DonutRing
      size={170}
      thickness={28}
      colors={[SERIES[0], SERIES[1]]}
      items={[
        { label: "Domestic", value: domestic },
        { label: "Export", value: exportVal },
      ]}
      centerValue={formatMoney(domestic + exportVal)}
      centerSub="Confirmed"
      valueFormat={(v) => formatMoney(v)}
    />
  );
}
