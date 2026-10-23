// pages/manager/ManagerDashboard.jsx

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { SalesTrendChart, DomesticExportSplit } from "../employee/DashboardCharts";
import DashboardFunnel from "../employee/DashboardFunnel";
import { formatMoney, formatChange, formatShortDate } from "../employee/dashboardFormat";
import {
  EmployeePerformanceTable,
  TopCustomersPanel,
  BottlenecksPanel,
  PipelineByStage,
} from "./ManagerDashboardPanels";
import ManagerDashboardProducts from "./ManagerDashboardProducts";
import { CompanyMomChart, RepMomChart, RepLeaderBoard } from "./ManagerRepCharts";
import NewEnquiryModal from "../../components/modals/NewEnquiryModal";
import Toast from "../../components/Toast";
import dashboardBanner from "../../assets/dashboard-banner.png";
import "../employee/employeeDashboard.css";
import "./managerDashboard.css";

const PERIOD_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "this_week", label: "This Week" },
  { value: "this_month", label: "This Month" },
  { value: "this_quarter", label: "This Quarter" },
  { value: "this_year", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const [period, setPeriod] = useState("this_month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const bottlenecksRef = useRef(null);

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
      .get("/dashboard/manager/", { params })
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
    <div className="ed-wrapper md-wrapper">
      {/* ─── HEADER / BANNER + OVERLAPPING KPI STRIP ─── */}
      <div className="md-hero">
        <div
          className="ed-banner"
          style={{ backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.88), rgba(11,30,45,0.55)), url(${dashboardBanner})` }}
        >
          <div>
            <div className="ed-banner-eyebrow">Manager Overview · Team-wide</div>
            <div className="ed-banner-title">Sales &amp; Marketing Command Center</div>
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
        <div className="md-kpi-grid md-kpi-overlap">
          {loading || !kpis
            ? [...Array(8)].map((_, i) => <div key={i} className="ed-kpi-card ed-skeleton" />)
            : [
                {
                  label: "Confirmed Sales",
                  value: formatMoney(kpis.confirmed_sales.value),
                  change: formatChange(kpis.confirmed_sales.change_percentage),
                  onClick: () => navigate("/manager/orders"),
                  definition: data.definitions?.confirmed_sales,
                },
                {
                  label: "Collected",
                  value: formatMoney(kpis.collected.value),
                  change: formatChange(kpis.collected.change_percentage),
                  onClick: () => navigate("/manager/proforma-invoice"),
                  definition: data.definitions?.collected,
                },
                {
                  label: "Outstanding",
                  value: formatMoney(kpis.outstanding.value),
                  change: formatChange(kpis.outstanding.change_percentage),
                  onClick: () => navigate("/manager/proforma-invoice"),
                  definition: data.definitions?.outstanding,
                },
                {
                  label: "Quoted Business",
                  value: formatMoney(kpis.quoted_business.value),
                  change: formatChange(kpis.quoted_business.change_percentage),
                  onClick: () => navigate("/manager/quotations"),
                  definition: data.definitions?.quoted_business,
                },
                {
                  label: "Open Opportunities",
                  value: kpis.open_opportunities.value,
                  sub: formatMoney(kpis.open_opportunities.pipeline_value),
                  onClick: () => navigate("/manager/enquiries"),
                  definition: data.definitions?.open_opportunities,
                },
                {
                  label: "New Enquiries",
                  value: kpis.new_enquiries.value,
                  change: formatChange(kpis.new_enquiries.change_percentage),
                  onClick: () => navigate("/manager/enquiries"),
                  definition: data.definitions?.new_enquiries,
                },
                {
                  label: "Confirmed Orders",
                  value: kpis.orders.value,
                  change: formatChange(kpis.orders.change_percentage),
                  onClick: () => navigate("/manager/orders"),
                },
                {
                  label: "Needs Attention",
                  value: kpis.attention.value,
                  sub: "overdue + expiring soon",
                  tone: kpis.attention.value > 0 ? "warning" : "neutral",
                  onClick: () => bottlenecksRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }),
                  definition: data.definitions?.bottlenecks,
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

      {/* ─── COMPANY SALES, MONTH ON MONTH ─── */}
      <CompanyMomChart data={data?.company_trend} loading={loading} onOpen={() => navigate("/manager/orders")} />

      {/* ─── MONTH-ON-MONTH SALES BY REP + LEADER BOARD ─── */}
      <div className="md-rep-grid">
        <RepMomChart data={data?.rep_trend} loading={loading} onOpen={() => navigate("/manager/orders")} />
        <RepLeaderBoard data={data?.employee_performance} loading={loading} periodLabel={data?.period} />
      </div>

      {/* ─── SALES FUNNEL ─── */}
      <div className="ed-panel">
        <div className="ed-panel-header">
          <span className="ed-panel-title">Sales Funnel</span>
          <span className="ed-panel-sub">Tenant-wide conversion, this period</span>
        </div>
        {loading ? (
          <div className="ed-chart-skeleton" style={{ height: 180 }} />
        ) : (
          <DashboardFunnel funnel={data?.funnel} />
        )}
      </div>

      {/* ─── EMPLOYEE PERFORMANCE ─── */}
      <div className="ed-panel">
        <div className="ed-panel-header">
          <span className="ed-panel-title">Team Performance</span>
          <span className="ed-panel-sub">Ranked by confirmed sales this period</span>
        </div>
        {loading ? (
          <div className="ed-skeleton" style={{ height: 220 }} />
        ) : (
          <EmployeePerformanceTable data={data?.employee_performance} />
        )}
      </div>

      {/* ─── TREND + DOMESTIC/EXPORT ─── */}
      <div className="ed-mid-grid">
        <div className="ed-panel">
          <div className="ed-panel-header">
            <span className="ed-panel-title">Confirmed Sales Trend</span>
            <button className="ed-view-all" onClick={() => navigate("/manager/orders")}>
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

      {/* ─── PIPELINE BY STAGE + TOP CUSTOMERS ─── */}
      <div className="ed-mid-grid">
        <div className="ed-panel">
          <div className="ed-panel-header">
            <span className="ed-panel-title">Pipeline by Stage</span>
            <button className="ed-view-all" onClick={() => navigate("/manager/enquiries")}>
              View All ↗
            </button>
          </div>
          {loading ? (
            <div className="ed-skeleton" style={{ height: 140 }} />
          ) : (
            <PipelineByStage
              byStage={data?.pipeline?.by_stage}
              totalCount={data?.pipeline?.total_count}
              totalValue={data?.pipeline?.total_value}
            />
          )}
        </div>

        <div className="ed-panel">
          <div className="ed-panel-header">
            <span className="ed-panel-title">Top Customers</span>
            <button className="ed-view-all" onClick={() => navigate("/manager/customers")}>
              View All ↗
            </button>
          </div>
          {loading ? (
            <div className="ed-skeleton" style={{ height: 200 }} />
          ) : (
            <TopCustomersPanel data={data?.top_customers} />
          )}
        </div>
      </div>

      {/* ─── PRODUCT ANALYTICS ─── */}
      <ManagerDashboardProducts
        period={period}
        customStart={customStart}
        customEnd={customEnd}
      />

      {/* ─── RECENT CONFIRMED BUSINESS ─── */}
      <div className="ed-panel">
        <div className="ed-panel-header">
          <span className="ed-panel-title">Recent Confirmed Business</span>
          <button className="ed-view-all" onClick={() => navigate("/manager/orders")}>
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
                onClick={() => navigate(`/manager/orders/${order.id}`)}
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
            <div className="ed-empty-sub">Team orders will show here once quotations convert.</div>
          </div>
        )}
      </div>

      {/* ─── BOTTLENECKS ─── */}
      <div className="ed-panel" ref={bottlenecksRef}>
        <div className="ed-panel-header">
          <span className="ed-panel-title">Needs Attention</span>
          <span className="ed-panel-sub">Actionable, not vanity metrics</span>
        </div>
        {loading ? (
          <div className="ed-skeleton" style={{ height: 100 }} />
        ) : (
          <BottlenecksPanel data={data?.bottlenecks} />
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