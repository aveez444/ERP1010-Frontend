// pages/employee/DashboardProducts.jsx

import { useEffect, useState } from "react";
import { ChartEmpty, DonutRing, GradientBars, Legend, PURPLES, SERIES } from "../../components/charts";
import api from "../../api/axios";
import {
  formatMoney,
  formatMoneyCompact,
  formatPercent,
} from "./dashboardFormat";

const CHART_PRODUCT_LIMIT = 8;
const CHART_LABEL_MAX_CHARS = 10;
const MIX_PRODUCT_LIMIT = 5;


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
                  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><Legend items={[{ label: "Quoted", color: SERIES[1] }, { label: "Confirmed", color: SERIES[0] }]} /></div>
                  <GradientBars data={topProducts.slice(0, CHART_PRODUCT_LIMIT).map((p) => ({
                        name:
                          p.product_name.length > CHART_LABEL_MAX_CHARS
                            ? `${p.product_name.slice(0, CHART_LABEL_MAX_CHARS)}…`
                            : p.product_name,
                        fullName: p.product_name,
                        quoted: Number(p.quoted_value) || 0,
                        confirmed: Number(p.confirmed_value) || 0,
                      }))} xKey="name" height={260} valueFormat={formatMoney} axisFormat={formatMoneyCompact}
                    tooltipLabel={(label, payload) => payload?.[0]?.payload?.fullName || label}
                    series={[{ key: "quoted", label: "Quoted", color: SERIES[1] }, { key: "confirmed", label: "Confirmed", color: SERIES[0] }]} />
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