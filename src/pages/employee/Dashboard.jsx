// pages/employee/Dashboard.jsx

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { SalesTrendChart, DomesticExportSplit } from "./DashboardCharts";
import DashboardFunnel from "./DashboardFunnel";
import DashboardProducts from "./DashboardProducts";
import banner from "../../assets/dashboard-banner.png";
import NewEnquiryModal from "../../components/modals/NewEnquiryModal";
import Toast from "../../components/Toast";
import { formatMoney, formatChange, formatShortDate } from "./dashboardFormat";
import "./employeeDashboard.css";

const PERIOD_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "this_week", label: "This Week" },
  { value: "this_month", label: "This Month" },
  { value: "this_quarter", label: "This Quarter" },
  { value: "this_year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const [period, setPeriod] = useState("this_month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  useEffect(() => {
    if (period !== "custom" || (customStart && customEnd)) {
      fetchDashboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, customStart, customEnd]);

  const fetchDashboard = () => {
    setLoading(true);
    setError(null);

    const params = { period };
    if (period === "custom") {
      params.start_date = customStart;
      params.end_date = customEnd;
    }

    api
      .get("/dashboard/", { params })
      .then((res) => setData(res.data?.data))
      .catch((err) => {
        console.error(err);
        setError("Could not load dashboard data. Try again.");
      })
      .finally(() => setLoading(false));
  };

  const kpis = data?.kpis;
  const periodRange = data?.period?.current;

  return (
    <div className="ed-wrapper">
      {/* ─── HEADER / BANNER + OVERLAPPING KPI STRIP ─── */}
      <div className="ed-hero">
        <div
          className="ed-banner"
          style={{ backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.86), rgba(11,30,45,0.55)), url(${banner})` }}
        >
          <div>
            <div className="ed-banner-eyebrow">Sales &amp; Marketing</div>
            <div className="ed-banner-title">Performance Dashboard</div>
            {periodRange && (
              <div className="ed-banner-range">
                {formatShortDate(periodRange.start_date)} – {formatShortDate(periodRange.end_date)}
              </div>
            )}
          </div>

          <div className="ed-banner-actions">
            <div className="ed-period-select">
              <select value={period} onChange={(e) => setPeriod(e.target.value)}>
                {PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button className="ed-primary-btn" onClick={() => setModalOpen(true)}>
              + New Enquiry
            </button>
          </div>
        </div>

        {/* ─── KPI STRIP (overlaps banner bottom edge) ─── */}
        <div className="ed-kpi-grid ed-kpi-overlap">
          {loading || !kpis
            ? [...Array(6)].map((_, i) => <div key={i} className="ed-kpi-card ed-skeleton" />)
            : [
                {
                  label: "Confirmed Sales",
                  value: formatMoney(kpis.confirmed_sales.value),
                  change: formatChange(kpis.confirmed_sales.change_percentage),
                  onClick: () => navigate("/employee/orders"),
                  definition: data.definitions?.confirmed_sales,
                },
                {
                  label: "Collected",
                  value: formatMoney(kpis.collected.value),
                  change: formatChange(kpis.collected.change_percentage),
                  onClick: () => navigate("/employee/proforma-invoice"),
                  definition: data.definitions?.collected,
                },
                {
                  label: "Outstanding",
                  value: formatMoney(kpis.outstanding.value),
                  change: formatChange(kpis.outstanding.change_percentage),
                  onClick: () => navigate("/employee/proforma-invoice"),
                  definition: data.definitions?.outstanding,
                },
                {
                  label: "Quoted Business",
                  value: formatMoney(kpis.quoted_business.value),
                  change: formatChange(kpis.quoted_business.change_percentage),
                  onClick: () => navigate("/employee/quotations"),
                  definition: data.definitions?.quoted_business,
                },
                {
                  label: "Open Opportunities",
                  value: kpis.open_opportunities.value,
                  sub: formatMoney(kpis.open_opportunities.pipeline_value),
                  onClick: () => navigate("/employee/enquiries"),
                  definition: data.definitions?.pipeline,
                },
                {
                  label: "Needs Attention",
                  value: kpis.needs_attention.value,
                  sub: "overdue + expiring soon",
                  tone: kpis.needs_attention.value > 0 ? "warning" : "neutral",
                  onClick: () => navigate("/employee/enquiries"),
                },
              ].map((card, i) => (
                <button
                  key={i}
                  className={`ed-kpi-card${card.tone ? ` ed-kpi-${card.tone}` : ""}`}
                  onClick={card.onClick}
                  title={card.definition || undefined}
                >
                  <div className="ed-kpi-label">{card.label}</div>
                  <div className="ed-kpi-value">{card.value}</div>
                  {card.change && (
                    <div className={`ed-kpi-change ed-change-${card.change.tone}`}>
                      {card.change.label} <span className="ed-kpi-change-sub">vs last period</span>
                    </div>
                  )}
                  {card.sub && !card.change && <div className="ed-kpi-sub">{card.sub}</div>}
                </button>
              ))}
        </div>
      </div>

      {period === "custom" && (
        <div className="ed-custom-range">
          <label>
            From
            <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
          </label>
          <label>
            To
            <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
          </label>
        </div>
      )}

      {error && (
        <div className="ed-error-banner">
          {error} <button onClick={fetchDashboard}>Retry</button>
        </div>
      )}

      {/* ─── SIGNATURE: PIPELINE FLOW ─── */}
      <div className="ed-panel ed-panel-dark">
        <div className="ed-panel-header">
          <span className="ed-panel-title">Pipeline Flow</span>
          <span className="ed-panel-sub">This period's conversion, stage by stage</span>
        </div>
        {loading ? (
          <div className="ed-chart-skeleton" style={{ height: 140, background: "rgba(255,255,255,0.06)" }} />
        ) : (
          <DashboardFunnel funnel={data?.funnel} />
        )}
      </div>

      {/* ─── TREND + DOMESTIC/EXPORT ─── */}
      <div className="ed-mid-grid">
        <div className="ed-panel">
          <div className="ed-panel-header">
            <span className="ed-panel-title">Confirmed Sales Trend</span>
            <button className="ed-view-all" onClick={() => navigate("/employee/orders")}>
              View Orders ↗
            </button>
          </div>
          <SalesTrendChart data={data?.sales_trend} loading={loading} />
        </div>

        <div className="ed-panel">
          <div className="ed-panel-header">
            <span className="ed-panel-title">Domestic vs Export</span>
          </div>
          <DomesticExportSplit data={data?.domestic_export} loading={loading} />

          <div className="ed-mini-stat">
            <span className="ed-mini-stat-label">Avg. Order Value</span>
            <span className="ed-mini-stat-value">
              {loading ? "—" : formatMoney(data?.sales_metrics?.average_order_value)}
            </span>
          </div>
        </div>
      </div>

      {/* ─── MY PRODUCTS ─── */}
      <DashboardProducts period={period} customStart={customStart} customEnd={customEnd} />

      {/* ─── RECENT CONFIRMED BUSINESS ─── */}
      <div className="ed-panel">
        <div className="ed-panel-header">
          <span className="ed-panel-title">Recent Confirmed Business</span>
          <button className="ed-view-all" onClick={() => navigate("/employee/orders")}>
            View All ↗
          </button>
        </div>

        {loading ? (
          <div className="ed-skeleton" style={{ height: 180 }} />
        ) : data?.recent_business?.length > 0 ? (
          <div className="ed-recent-list">
            {data.recent_business.map((order) => (
              <button
                key={order.id}
                className="ed-recent-row"
                onClick={() => navigate(`/employee/orders/${order.id}`)}
              >
                <div className="ed-recent-main">
                  <span className="ed-recent-number">{order.order_number || "—"}</span>
                  <span className="ed-recent-customer">{order.customer || "Unknown customer"}</span>
                </div>
                <div className="ed-recent-side">
                  <span className="ed-recent-value">{formatMoney(order.value)}</span>
                  <span className="ed-recent-date">{formatShortDate(order.date)}</span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="ed-empty-state">
            <div className="ed-empty-icon">📦</div>
            <div className="ed-empty-title">No confirmed orders yet this period</div>
            <div className="ed-empty-sub">Orders will show here once a quotation converts.</div>
          </div>
        )}
      </div>

      {modalOpen && (
        <NewEnquiryModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onSuccess={(msg) => {
            setModalOpen(false);
            setToast(msg || "Enquiry created");
            fetchDashboard();
          }}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}