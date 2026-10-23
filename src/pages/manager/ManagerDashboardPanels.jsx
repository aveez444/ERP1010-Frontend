// pages/manager/ManagerDashboardPanels.jsx
//
// Manager-specific dashboard panels. The chrome (banner, KPI cards,
// generic panel shell) is reused from pages/employee/employeeDashboard.css
// since it's generic dashboard styling, not employee-specific — these
// four components are the actual manager-only content.

import { useNavigate } from "react-router-dom";
import { NAVY, SERIES } from "../../components/charts";
import { formatMoney, formatPercent } from "../employee/dashboardFormat";

// ─── EMPLOYEE PERFORMANCE (ranked, real numbers — not the old fake leaderboard) ───

export function EmployeePerformanceTable({ data }) {
  if (!data || data.length === 0) {
    return <div className="md-empty">No employee activity in this period yet.</div>;
  }

  const maxSales = Math.max(...data.map((r) => Number(r.confirmed_sales) || 0), 1);

  return (
    <div className="md-perf-table">
      <div className="md-perf-head">
        <span className="md-perf-col-name">Rep</span>
        <span className="md-perf-col-funnel">Enquiry → Quote → Order</span>
        <span className="md-perf-col-rate">Enq→Ord %</span>
        <span className="md-perf-col-sales">Confirmed Sales</span>
      </div>

      {data.map((row, i) => {
        const barPct = (Number(row.confirmed_sales) / maxSales) * 100;
        return (
          <div className="md-perf-row" key={row.employee?.id ?? i}>
            <div className="md-perf-col-name">
              <span className={`md-perf-rank${i < 3 ? ` md-perf-rank-${i + 1}` : ""}`}>{i + 1}</span>
              <span className="md-perf-name">{row.employee?.name || "—"}</span>
            </div>

            <div className="md-perf-col-funnel">
              <span className="md-perf-funnel-num">{row.enquiries}</span>
              <span className="md-perf-funnel-arrow">→</span>
              <span className="md-perf-funnel-num">{row.quotations}</span>
              <span className="md-perf-funnel-arrow">→</span>
              <span className="md-perf-funnel-num">{row.orders}</span>
            </div>

            <div className="md-perf-col-rate">
              <span className={Number(row.enquiry_to_order_rate) > 0 ? "md-rate-good" : "md-rate-flat"}>
                {formatPercent(row.enquiry_to_order_rate)}
              </span>
            </div>

            <div className="md-perf-col-sales">
              <div className="md-perf-bar-track">
                <div className="md-perf-bar-fill" style={{ width: `${Math.max(barPct, 3)}%`, background: `linear-gradient(90deg, ${NAVY}80, ${NAVY})` }} />
              </div>
              <span className="md-perf-sales-value">{formatMoney(row.confirmed_sales)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── TOP CUSTOMERS ───

export function TopCustomersPanel({ data }) {
  const navigate = useNavigate();

  if (!data || data.length === 0) {
    return <div className="md-empty">No confirmed orders yet this period.</div>;
  }

  return (
    <div className="md-customers">
      {data.map((c, i) => (
        <button
          key={c.customer_id ?? i}
          className="md-customer-row"
          onClick={() => c.customer_id && navigate(`/manager/customers/${c.customer_id}`)}
        >
          <span className={`md-perf-rank${i < 3 ? ` md-perf-rank-${i + 1}` : ""}`}>{i + 1}</span>
          <span className="md-customer-name">{c.customer_name || "Unknown customer"}</span>
          <span className="md-customer-orders">{c.orders} order{c.orders === 1 ? "" : "s"}</span>
          <span className="md-customer-value">{formatMoney(c.confirmed_sales)}</span>
        </button>
      ))}
    </div>
  );
}

// ─── BOTTLENECKS (actionable, not vanity) ───

export function BottlenecksPanel({ data }) {
  const navigate = useNavigate();

  const items = [
    {
      label: "Overdue Enquiries",
      value: data?.overdue_enquiries ?? 0,
      hint: "Past due date, still open",
      onClick: () => navigate("/manager/enquiries"),
    },
    {
      label: "Quotations Expiring Soon",
      value: data?.quotations_expiring_within_7_days ?? 0,
      hint: "Valid till within 7 days",
      onClick: () => navigate("/manager/quotations"),
    },
  ];

  return (
    <div className="md-bottlenecks">
      {items.map((item, i) => (
        <button key={i} className={`md-bottleneck-card${item.value > 0 ? " md-bottleneck-active" : ""}`} onClick={item.onClick}>
          <span className="md-bottleneck-value">{item.value}</span>
          <span className="md-bottleneck-label">{item.label}</span>
          <span className="md-bottleneck-hint">{item.hint}</span>
        </button>
      ))}
    </div>
  );
}

// ─── PIPELINE BY STAGE ───

export function PipelineByStage({ byStage, totalCount, totalValue }) {
  const navigate = useNavigate();

  if (!byStage || byStage.length === 0) {
    return <div className="md-empty">No active pipeline right now.</div>;
  }

  const max = Math.max(...byStage.map((s) => Number(s.count) || 0), 1);
  // Gradient fills from the chart kit palette (green for new, purple for negotiation, then the fixed order)
  const stageColor = (stage, i) => {
    const c = { NEW: SERIES[0], NEGOTIATION: SERIES[1] }[stage] || SERIES[(i + 2) % SERIES.length];
    return `linear-gradient(90deg, ${c}66, ${c})`;
  };

  return (
    <div className="md-pipeline-stage">
      {byStage.map((s, i) => (
        <button key={s.stage} className="md-pipeline-row" onClick={() => navigate("/manager/enquiries")}>
          <span className="md-pipeline-label">{s.stage}</span>
          <div className="md-pipeline-track">
            <div
              className="md-pipeline-fill"
              style={{
                width: `${Math.max((Number(s.count) / max) * 100, 6)}%`,
                background: stageColor(s.stage, i),
              }}
            />
          </div>
          <span className="md-pipeline-count">{s.count}</span>
          <span className="md-pipeline-value">{formatMoney(s.value)}</span>
        </button>
      ))}
      <div className="md-pipeline-total">
        Total open pipeline: <strong>{totalCount}</strong> enquiries · <strong>{formatMoney(totalValue)}</strong>
      </div>
    </div>
  );
}