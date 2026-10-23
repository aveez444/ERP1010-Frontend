// pages/manager/ManagerRepCharts.jsx
// Manager dashboard, top row (reference design):
//   MoM Sales     — confirmed sales per rep for the last 12 months, gradient areas, each rep's monthly average as a line
//   Leader Board  — reps ranked by confirmed sales this period; the bar is their share of the team's total
// The ERP does not keep sales targets (dashboard rule), so the flat lines are averages and the bars are shares.

import { useState } from "react";
import {
  ChartCard, ChartEmpty, ChartFilter, ChartSkeleton, GradientArea, Legend, ProgressCards, inr, inrShort, seriesColor,
} from "../../components/charts";
import { formatMoney } from "../employee/dashboardFormat";

export function RepMomChart({ data, loading, onOpen }) {
  const reps = data?.reps || [];
  const [rep, setRep] = useState("all");
  const shown = rep === "all" ? reps : reps.filter((r) => String(r.id) === rep);
  // Colour follows the rep (their place in the full list), never their position after filtering.
  const colorOf = (r) => seriesColor(reps.findIndex((x) => x.id === r.id));
  const rows = (data?.labels || []).map((label, i) => {
    const row = { month: label, key: data.months[i] };
    reps.forEach((r) => { row[`r${r.id}`] = Number(r.values[i] || 0); });
    return row;
  });
  const first = data?.months?.[0];
  const last = data?.months?.[data.months.length - 1];
  const range = first && last
    ? `${new Date(`${first}-01`).toLocaleDateString("en-IN", { month: "short", year: "numeric" })} - ${new Date(`${last}-01`).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`
    : "Last 12 months";

  return (
    <ChartCard
      title="MoM Sales"
      onOpen={onOpen}
      openLabel="Open orders"
      filters={<>
        <span style={{ fontSize: 13.5, color: "#1F2937" }}>{range}</span>
        <ChartFilter label="Sales representative" value={rep} onChange={setRep}
          options={[{ value: "all", label: "All sales representatives" }, ...reps.map((r) => ({ value: String(r.id), label: r.name }))]} />
      </>}
      legend={shown.length > 1 ? <Legend items={shown.map((r) => ({ label: r.name, color: colorOf(r) }))} /> : null}
    >
      {loading ? <ChartSkeleton height={300} /> : !reps.length ? (
        <ChartEmpty height={300} text="No confirmed orders with an assigned sales rep in the last 12 months" />
      ) : (
        <GradientArea
          data={rows}
          xKey="month"
          height={300}
          yLabel="Sales (in INR)"
          yFormat={inrShort}
          valueFormat={(v) => formatMoney(v)}
          series={shown.map((r) => ({
            key: `r${r.id}`, label: r.name, color: colorOf(r),
            line: Number(r.average) > 0 ? Number(r.average) : undefined, lineLabel: shown.length === 1 ? "monthly avg" : undefined,
          }))}
          tooltipExtra={() => <div style={{ fontSize: 11, color: "#6B7280", marginTop: 4 }}>Flat lines = each rep's monthly average</div>}
        />
      )}
    </ChartCard>
  );
}

export function RepLeaderBoard({ data, loading, periodLabel }) {
  const rows = (data || []).filter((r) => Number(r.confirmed_sales) > 0);
  const team = rows.reduce((s, r) => s + Number(r.confirmed_sales || 0), 0);
  const start = periodLabel?.current?.start_date;
  const end = periodLabel?.current?.end_date;
  const fmt = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return (
    <ChartCard title="Leader Board" subtitle={start && end ? `${fmt(start)} – ${fmt(end)}` : undefined}>
      {loading ? <ChartSkeleton height={300} /> : (
        <ProgressCards
          maxHeight={330}
          empty="No confirmed sales by any rep in this period yet"
          rows={rows.map((r, i) => ({
            key: r.employee?.id ?? i,
            name: `${i + 1}. ${r.employee?.name || "—"}`,
            badge: `${r.orders} order${r.orders === 1 ? "" : "s"} · ${team ? Math.round((Number(r.confirmed_sales) / team) * 100) : 0}% of team`,
            value: Number(r.confirmed_sales),
            max: team,
            valueText: inr(r.confirmed_sales),
            maxText: inr(team),
          }))}
        />
      )}
    </ChartCard>
  );
}

export function CompanyMomChart({ data, loading, onOpen }) {
  // Whole-company confirmed sales for the last 12 months, against the same months a year earlier.
  const rows = (data?.labels || []).map((label, i) => ({
    month: label,
    thisYear: Number(data.this_year[i] || 0),
    lastYear: Number(data.last_year[i] || 0),
    orders: data.orders?.[i] || 0,
  }));
  const total = Number(data?.total || 0);
  const prev = Number(data?.total_last_year || 0);
  const change = prev ? Math.round(((total - prev) / prev) * 100) : null;
  const hasLastYear = rows.some((r) => r.lastYear);
  const series = [
    { key: "thisYear", label: "Last 12 months", color: seriesColor(0), line: Number(data?.average) || undefined, lineLabel: "monthly avg" },
    ...(hasLastYear ? [{ key: "lastYear", label: "Same months last year", color: seriesColor(1) }] : []),
  ];
  return (
    <ChartCard
      title="Company Sales — month on month"
      subtitle={data ? `${formatMoney(total)} confirmed in the last 12 months${change !== null ? ` · ${change >= 0 ? "▲" : "▼"} ${Math.abs(change)}% vs the year before` : ""}` : undefined}
      onOpen={onOpen}
      openLabel="Open orders"
      legend={<Legend items={series.map((s) => ({ label: s.label, color: s.color }))} />}
    >
      {loading ? <ChartSkeleton height={300} /> : !rows.some((r) => r.thisYear || r.lastYear) ? (
        <ChartEmpty height={300} text="No confirmed orders in the last 12 months" />
      ) : (
        <GradientArea
          data={rows}
          xKey="month"
          height={300}
          yLabel="Sales (in INR)"
          yFormat={inrShort}
          valueFormat={(v) => formatMoney(v)}
          series={series}
          tooltipExtra={(payload) => (
            <div style={{ fontSize: 11.5, color: "#6B7280", marginTop: 4 }}>{payload?.[0]?.payload?.orders} order(s) this month</div>
          )}
        />
      )}
    </ChartCard>
  );
}
