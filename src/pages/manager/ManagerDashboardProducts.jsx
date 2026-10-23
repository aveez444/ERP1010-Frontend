// pages/manager/ManagerDashboardProducts.jsx

import { useEffect, useState } from "react";
import { ChartEmpty, DonutRing, GradientBars, Legend, PURPLES, SERIES } from "../../components/charts";
import api from "../../api/axios";
import {
  formatMoney,
  formatMoneyCompact,
  formatPercent,
} from "../employee/dashboardFormat";

const CHART_PRODUCT_LIMIT = 10;
const CHART_LABEL_MAX_CHARS = 10;
const MIX_PRODUCT_LIMIT = 5;


function InsightIcon({ type }) {
  const icons = {
    low_conversion: "↓",
    high_demand: "↗",
    high_value: "₹",
    strong_conversion: "✓",
  };

  return (
    <span className={`md-prod-insight-icon md-prod-insight-${type}`}>
      {icons[type] || "•"}
    </span>
  );
}

function ConcentrationCard({ label, bucket }) {
  return (
    <div className="md-prod-concentration-card">
      <div className="md-prod-concentration-label">{label}</div>
      <div className="md-prod-concentration-value">
        {formatPercent(bucket?.percentage)}
      </div>
      <div className="md-prod-concentration-detail">
        Top 10: {formatMoney(bucket?.top_10_value)}
      </div>
      <div className="md-prod-concentration-track">
        <div
          className="md-prod-concentration-fill"
          style={{
            width: `${Math.min(Number(bucket?.percentage) || 0, 100)}%`,
          }}
        />
      </div>
      <div className="md-prod-concentration-total">
        of {formatMoney(bucket?.total_value)} total
      </div>
    </div>
  );
}

function ProductMixDonut({ products }) {
  // "Revenue by product line": confirmed business of the top products, the rest folded into "Others";
  // the grey arc is business quoted but not yet confirmed.
  const source = products.slice(0, MIX_PRODUCT_LIMIT);
  const othersValue = products
    .slice(MIX_PRODUCT_LIMIT)
    .reduce((sum, p) => sum + (Number(p.confirmed_value) || 0), 0);
  const items = [
    ...source.map((p) => ({ label: p.product_name, value: Number(p.confirmed_value) || 0 })),
    ...(othersValue > 0 ? [{ label: "Others", value: othersValue }] : []),
  ].filter((d) => d.value > 0);
  const quoted = products.reduce((sum, p) => sum + (Number(p.quoted_value) || 0), 0);
  const confirmed = items.reduce((sum, d) => sum + d.value, 0);
  if (items.length === 0) return <ChartEmpty height={180} text="No confirmed business to break down yet." />;
  return (
    <DonutRing items={items} colors={PURPLES} size={190} thickness={30} max={quoted > confirmed ? quoted : undefined}
      remainingLabel="Quoted, not yet confirmed" centerValue={formatMoneyCompact(confirmed)}
      centerSub={quoted > confirmed ? `of ${formatMoneyCompact(quoted)} quoted` : "Confirmed"} valueFormat={formatMoneyCompact} legendValues={false} />
  );
}

export default function ManagerDashboardProducts({
  period,
  customStart,
  customEnd,
}) {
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
      .get("/dashboard/manager/products/", { params })
      .then((res) => setData(res.data?.data))
      .catch((err) => {
        console.error(err);
        setError("Could not load manager product analytics.");
      })
      .finally(() => setLoading(false));
  };

  const overview = data?.overview;
  const topProducts = data?.top_products || [];
  const insights = data?.insights || [];
  const concentration = data?.concentration;

  const maxQuoted = Math.max(
    ...topProducts.map((p) => Number(p.quoted_value) || 0),
    1,
  );

  const chartData = topProducts.slice(0, CHART_PRODUCT_LIMIT).map((p) => ({
    name:
      p.product_name.length > CHART_LABEL_MAX_CHARS
        ? `${p.product_name.slice(0, CHART_LABEL_MAX_CHARS)}…`
        : p.product_name,
    fullName: p.product_name,
    quoted: Number(p.quoted_value) || 0,
    confirmed: Number(p.confirmed_value) || 0,
  }));

  return (
    <div className="ed-panel md-prod-panel">
      <div className="ed-panel-header">
        <div>
          <span className="ed-panel-title">Product Performance</span>
          <div className="md-prod-header-sub">
            Team-wide quoted vs confirmed business
          </div>
        </div>
        <span className="ed-panel-sub">Top 15 products · this period</span>
      </div>

      {error && (
        <div className="ed-error-banner">
          {error} <button onClick={fetchProducts}>Retry</button>
        </div>
      )}

      {loading ? (
        <div className="ed-skeleton md-prod-loading" />
      ) : topProducts.length === 0 ? (
        <div className="ed-empty-state">
          <div className="ed-empty-icon">📦</div>
          <div className="ed-empty-title">No quoted products this period</div>
          <div className="ed-empty-sub">
            Product analytics will appear once the team creates quotations.
          </div>
        </div>
      ) : (
        <>
          <div className="md-prod-overview">
            <div className="md-prod-overview-item">
              <span className="md-prod-overview-label">Quoted Business</span>
              <strong>{formatMoney(overview?.quoted_value)}</strong>
            </div>

            <span className="md-prod-overview-arrow">→</span>

            <div className="md-prod-overview-item">
              <span className="md-prod-overview-label">Confirmed Business</span>
              <strong>{formatMoney(overview?.confirmed_value)}</strong>
            </div>

            <span className="md-prod-overview-arrow">→</span>

            <div className="md-prod-overview-item md-prod-overview-highlight">
              <span className="md-prod-overview-label">Value Conversion</span>
              <strong>{formatPercent(overview?.value_conversion_rate)}</strong>
            </div>

            <span className="md-prod-overview-divider" />

            <div className="md-prod-overview-mini">
              <span>Quotation conversion</span>
              <strong>{formatPercent(overview?.quotation_conversion_rate)}</strong>
            </div>
          </div>

          <div className="md-prod-section">
            <div className="md-prod-section-head">
              <div>
                <h3>Top Products</h3>
                <p>Ranked by quoted business</p>
              </div>
              <span className="md-prod-count">Showing {topProducts.length}</span>
            </div>

            <div className="md-prod-chart-grid">
              {/* Bar chart - now takes 2fr, pie takes 1fr */}
              <div style={{ gridColumn: "1 / 2" }}>
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><Legend items={[{ label: "Quoted", color: SERIES[1] }, { label: "Confirmed", color: SERIES[0] }]} /></div>
                  <GradientBars data={chartData} xKey="name" height={300} valueFormat={formatMoney} axisFormat={formatMoneyCompact}
                    tooltipLabel={(label, payload) => payload?.[0]?.payload?.fullName || label}
                    series={[{ key: "quoted", label: "Quoted", color: SERIES[1] }, { key: "confirmed", label: "Confirmed", color: SERIES[0] }]} />
              </div>

              {/* Pie chart - fixed width, not taking extra space */}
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
          </div>

          {concentration && (
            <div className="md-prod-concentration">
              <div className="md-prod-section-head">
                <div>
                  <h3>Product Concentration</h3>
                  <p>
                    Share of total business generated by the top 10 products
                  </p>
                </div>
              </div>

              <div className="md-prod-concentration-grid">
                <ConcentrationCard
                  label="Quoted Business"
                  bucket={concentration.quoted}
                />
                <ConcentrationCard
                  label="Confirmed Business"
                  bucket={concentration.confirmed}
                />
              </div>
            </div>
          )}

          <div className="md-prod-section">
            <div className="md-prod-section-head">
              <div>
                <h3>Product Conversion</h3>
                <p>Quoted value, confirmed value and conversion by product</p>
              </div>
            </div>

            <div className="md-prod-table">
              <div className="md-prod-table-head">
                <span># Product</span>
                <span>Quoted</span>
                <span>Confirmed</span>
                <span>Conversion</span>
              </div>

              {topProducts.map((product, index) => {
                const quoted = Number(product.quoted_value) || 0;
                const confirmed = Number(product.confirmed_value) || 0;
                const barPct = Math.min((quoted / maxQuoted) * 100, 100);
                const conversion = Number(product.value_conversion_rate);

                return (
                  <div
                    className="md-prod-table-row"
                    key={`${product.product_id || product.product_name}-${index}`}
                  >
                    <div className="md-prod-product">
                      <span
                        className={`md-perf-rank${
                          index < 3 ? ` md-perf-rank-${index + 1}` : ""
                        }`}
                      >
                        {index + 1}
                      </span>
                      <div>
                        <strong title={product.product_name}>
                          {product.product_name}
                        </strong>
                        <span>
                          {product.quotation_count} quotation
                          {product.quotation_count === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>

                    <div className="md-prod-money">
                      <span>{formatMoney(quoted)}</span>
                      <div className="md-prod-mini-track">
                        <div
                          style={{
                            width: `${Math.max(barPct, quoted ? 3 : 0)}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="md-prod-money">
                      {formatMoney(confirmed)}
                    </div>

                    <div
                      className={`md-prod-conversion ${
                        Number.isFinite(conversion) && conversion >= 75
                          ? "md-prod-conversion-good"
                          : Number.isFinite(conversion) && conversion < 25
                            ? "md-prod-conversion-low"
                            : ""
                      }`}
                    >
                      {formatPercent(product.value_conversion_rate)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="md-prod-insights">
            <div className="md-prod-section-head">
              <div>
                <h3>Product Insights</h3>
                <p>Rule-based signals generated by the product analytics service</p>
              </div>
            </div>

            {insights.length === 0 ? (
              <div className="md-prod-no-insights">
                No notable product signals for this period.
              </div>
            ) : (
              <div className="md-prod-insight-list">
                {insights.map((insight, index) => (
                  <div
                    className="md-prod-insight"
                    key={`${insight.type}-${insight.product_id || index}`}
                  >
                    <InsightIcon type={insight.type} />
                    <div>
                      <span className="md-prod-insight-type">
                        {insight.type.replaceAll("_", " ")}
                      </span>
                      <p>{insight.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}