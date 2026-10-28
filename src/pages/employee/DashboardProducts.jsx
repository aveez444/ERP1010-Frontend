// pages/employee/DashboardProducts.jsx

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import api from "../../api/axios";
import {
  formatMoney,
  formatMoneyCompact,
  formatPercent,
} from "./dashboardFormat";

const CHART_PRODUCT_LIMIT = 8;
const CHART_LABEL_MAX_CHARS = 10;
const MIX_PRODUCT_LIMIT = 5;
const PIE_COLORS = [
  "#6366F1",
  "#F97316",
  "#EC4899",
  "#DB2777",
  "#A855F7",
  "#818CF8",
];

function ProductChartTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const fullName = payload[0]?.payload?.fullName || label;
  return (
    <div className="ed-tooltip">
      <div className="ed-tooltip-label">{fullName}</div>
      {payload.map((entry) => (
        <div
          key={entry.dataKey}
          className="ed-tooltip-value"
          style={{ color: entry.color, fontSize: 13 }}
        >
          {entry.name}: {formatMoney(entry.value)}
        </div>
      ))}
    </div>
  );
}

function ProductMixDonut({ products }) {
  const source = products.slice(0, MIX_PRODUCT_LIMIT);
  const othersValue = products
    .slice(MIX_PRODUCT_LIMIT)
    .reduce((sum, p) => sum + (Number(p.confirmed_value) || 0), 0);

  const pieData = [
    ...source.map((p) => ({
      name: p.product_name,
      value: Number(p.confirmed_value) || 0,
    })),
    ...(othersValue > 0 ? [{ name: "Others", value: othersValue }] : []),
  ].filter((d) => d.value > 0);

  const total = pieData.reduce((sum, d) => sum + d.value, 0);

  if (pieData.length === 0) {
    return (
      <div className="ed-prod-mix">
        <div className="ed-empty-sub" style={{ textAlign: "center", padding: "20px 0" }}>
          No confirmed business to break down yet.
        </div>
      </div>
    );
  }

  return (
    <div className="ed-prod-mix">
      <div className="ed-prod-mix-chart">
        <PieChart width={170} height={170}>
          <Pie
            data={pieData}
            cx={85}
            cy={85}
            innerRadius={58}
            outerRadius={78}
            paddingAngle={2}
            cornerRadius={4}
            dataKey="value"
            strokeWidth={0}
          >
            {pieData.map((_, i) => (
              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(val) => formatMoney(val)} />
        </PieChart>
        <div className="ed-prod-mix-total">
          <strong>{formatMoneyCompact(total)}</strong>
          <span>Confirmed</span>
        </div>
      </div>

      <div className="ed-prod-mix-legend">
        {pieData.map((d, i) => (
          <div className="ed-prod-mix-legend-row" key={d.name}>
            <span
              className="ed-prod-mix-dot"
              style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
            />
            <span className="ed-prod-mix-name" title={d.name}>{d.name}</span>
            <span className="ed-prod-mix-pct">
              {total ? Math.round((d.value / total) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardProducts({ period, customStart, customEnd }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (period !== "custom" || (customStart && customEnd)) {
      fetchProducts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, customStart, customEnd]);

  const fetchProducts = () => {
    setLoading(true);
    setError(null);

    const params = { period };
    if (period === "custom") {
      params.start_date = customStart;
      params.end_date = customEnd;
    }

    api
      .get("/dashboard/products/", { params })
      .then((res) => setData(res.data?.data))
      .catch((err) => {
        console.error(err);
        setError("Could not load product data.");
      })
      .finally(() => setLoading(false));
  };

  const overview = data?.overview;
  const topProducts = data?.top_products || [];
  const maxQuoted = Math.max(
    ...topProducts.map((p) => Number(p.quoted_value) || 0),
    1,
  );

  return (
    <div className="ed-panel">
      <div className="ed-panel-header">
        <span className="ed-panel-title">My Products</span>
        <span className="ed-panel-sub">Quoted vs confirmed, this period</span>
      </div>

      {error && (
        <div className="ed-error-banner">
          {error} <button onClick={fetchProducts}>Retry</button>
        </div>
      )}

      {loading ? (
        <div className="ed-skeleton" style={{ height: 240 }} />
      ) : (
        <>
          <div className="ed-prod-overview">
            <div className="ed-prod-overview-item">
              <span className="ed-prod-overview-label">Quoted</span>
              <span className="ed-prod-overview-value">
                {formatMoney(overview?.quoted_value)}
              </span>
            </div>
            <span className="ed-prod-overview-arrow">→</span>
            <div className="ed-prod-overview-item">
              <span className="ed-prod-overview-label">Confirmed</span>
              <span className="ed-prod-overview-value">
                {formatMoney(overview?.confirmed_value)}
              </span>
            </div>
            <span className="ed-prod-overview-arrow">→</span>
            <div className="ed-prod-overview-item">
              <span className="ed-prod-overview-label">Value Conversion</span>
              <span className="ed-prod-overview-value ed-prod-overview-rate">
                {formatPercent(overview?.value_conversion_rate)}
              </span>
            </div>
          </div>

          {topProducts.length === 0 ? (
            <div className="ed-empty-state">
              <div className="ed-empty-icon">📦</div>
              <div className="ed-empty-title">
                No quoted products yet this period
              </div>
              <div className="ed-empty-sub">
                Products will show here once you create quotations.
              </div>
            </div>
          ) : (
            <>
              <div className="ed-prod-chart-grid">
                <div style={{ gridColumn: "1 / 2" }}>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart
                      data={topProducts.slice(0, CHART_PRODUCT_LIMIT).map((p) => ({
                        name:
                          p.product_name.length > CHART_LABEL_MAX_CHARS
                            ? `${p.product_name.slice(0, CHART_LABEL_MAX_CHARS)}…`
                            : p.product_name,
                        fullName: p.product_name,
                        quoted: Number(p.quoted_value) || 0,
                        confirmed: Number(p.confirmed_value) || 0,
                      }))}
                      margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                      barGap={4}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--line)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        axisLine={{ stroke: "var(--line)" }}
                        tickLine={false}
                        tick={{ fill: "var(--muted)", fontSize: 11 }}
                        interval={0}
                        angle={0}
                        textAnchor="middle"
                        height={36}
                      />
                      <YAxis
                        tickFormatter={formatMoneyCompact}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "var(--muted)", fontSize: 11 }}
                        width={44}
                      />
                      <Tooltip
                        content={<ProductChartTooltip />}
                        cursor={{ fill: "rgba(26,127,212,0.06)" }}
                      />
                      <Legend
                        verticalAlign="top"
                        align="right"
                        height={30}
                        wrapperStyle={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: "var(--muted)",
                        }}
                      />
                      <Bar
                        dataKey="quoted"
                        name="Quoted"
                        fill="var(--accent)"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="confirmed"
                        name="Confirmed"
                        fill="var(--ink)"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ 
                  gridColumn: "2 / 3", 
                  display: "flex", 
                  justifyContent: "center",
                  alignItems: "center",
                  minWidth: 0,
                  overflow: "hidden"
                }}>
                  <ProductMixDonut products={topProducts} />
                </div>
              </div>

              <div className="ed-prod-list">
                {topProducts.map((p, i) => {
                  const quotedVal = Number(p.quoted_value) || 0;
                  const confirmedVal = Number(p.confirmed_value) || 0;
                  const trackWidthPct = Math.max(
                    (quotedVal / maxQuoted) * 100,
                    quotedVal > 0 ? 8 : 0,
                  );
                  const fillWidthPct =
                    quotedVal > 0
                      ? Math.min((confirmedVal / quotedVal) * 100, 100)
                      : 0;

                  return (
                    <div
                      className="ed-prod-row"
                      key={p.product_id || `${p.product_name}-${i}`}
                    >
                      <div className="ed-prod-row-head">
                        <span className="ed-prod-name">{p.product_name}</span>
                        <span
                          className={`ed-prod-rate${
                            p.value_conversion_rate !== null &&
                            Number(p.value_conversion_rate) >= 50
                              ? " ed-prod-rate-good"
                              : ""
                          }`}
                        >
                          {formatPercent(p.value_conversion_rate)}
                        </span>
                      </div>

                      <div className="ed-prod-bar-outer">
                        <div
                          className="ed-prod-bar-track"
                          style={{ width: `${trackWidthPct}%` }}
                        >
                          <div
                            className="ed-prod-bar-confirmed"
                            style={{ width: `${fillWidthPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="ed-prod-row-foot">
                        <span>
                          {p.quotation_count} quoted ·{" "}
                          {formatMoney(p.quoted_value)}
                        </span>
                        <span>
                          {p.confirmed_quotation_count} confirmed ·{" "}
                          {formatMoney(p.confirmed_value)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}