// pages/employee/DashboardFunnel.jsx
//
// Signature visual for the employee dashboard: a live pipeline flow
// showing Enquiry -> Quotation -> Order. Stage width reflects relative
// count, connector fill reflects the actual conversion rate between
// stages, and a moving gradient beam gives it a "live line" feel —
// deliberately built from the funnel API data, not a generic donut.

import { useNavigate } from "react-router-dom";
import { formatMoney } from "./dashboardFormat";

const STAGES = [
  { key: "enquiries", label: "Enquiries", path: "/employee/enquiries" },
  { key: "quotations", label: "Quotations", path: "/employee/quotations" },
  { key: "orders", label: "Orders", path: "/employee/orders" },
];

const CONVERSION_KEYS = [
  "enquiry_to_quotation",
  "quotation_to_order",
];

export default function DashboardFunnel({ funnel }) {
  const navigate = useNavigate();

  if (!funnel) {
    return (
      <div className="ed-funnel-empty">No pipeline activity in this period yet.</div>
    );
  }

  const counts = STAGES.map((s) => Number(funnel[s.key]?.count || 0));
  const maxCount = Math.max(...counts, 1);

  return (
    <div className="ed-funnel">
      <div className="ed-funnel-track">
        {STAGES.map((stage, i) => {
          const data = funnel[stage.key] || { count: 0, value: 0 };
          const widthPct = Math.max((counts[i] / maxCount) * 100, counts[i] > 0 ? 22 : 8);
          const conversion =
            i > 0 ? funnel.conversion?.[CONVERSION_KEYS[i - 1]] : null;

          return (
            <div className="ed-funnel-stage-wrap" key={stage.key}>
              {i > 0 && (
                <div className="ed-funnel-connector">
                  <div className="ed-funnel-beam" />
                  <span className="ed-funnel-rate">
                    {conversion?.rate !== null && conversion?.rate !== undefined
                      ? `${Number(conversion.rate).toFixed(0)}%`
                      : "—"}
                  </span>
                </div>
              )}

              <button
                type="button"
                className="ed-funnel-stage"
                onClick={() => navigate(stage.path)}
                style={{ "--stage-w": `${widthPct}%` }}
              >
                <div className="ed-funnel-bar" />
                <div className="ed-funnel-stage-body">
                  <span className="ed-funnel-stage-label">{stage.label}</span>
                  <span className="ed-funnel-stage-count">{data.count}</span>
                  <span className="ed-funnel-stage-value">
                    {formatMoney(data.value)}
                  </span>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      <div className="ed-funnel-footline">
        <span>
          Enquiry → Order:{" "}
          <strong>
            {funnel.conversion?.enquiry_to_order?.rate !== null &&
            funnel.conversion?.enquiry_to_order?.rate !== undefined
              ? `${Number(funnel.conversion.enquiry_to_order.rate).toFixed(1)}%`
              : "—"}
          </strong>{" "}
          overall conversion this period
        </span>
      </div>
    </div>
  );
}