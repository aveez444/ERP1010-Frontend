// pages/employee/DashboardFunnel.jsx
//
// Sales funnel for the employee and manager dashboards: Enquiry → Quotation → Order (→ Dispatch → Invoicing
// when the dashboard sends them), drawn as the shaded funnel band from the chart kit. Conversion between
// the first stages uses the API's distinct-entity rates; later stages use count ÷ previous count.

import { useLocation, useNavigate } from "react-router-dom";
import { FunnelBand } from "../../components/charts";
import { formatMoney } from "./dashboardFormat";

export default function DashboardFunnel({ funnel }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const role = pathname.startsWith("/manager") ? "manager" : "employee";

  if (!funnel) {
    return (
      <div className="ed-funnel-empty">No pipeline activity in this period yet.</div>
    );
  }

  const rate = (key) => {
    const r = funnel.conversion?.[key]?.rate;
    return r === null || r === undefined ? undefined : Number(r);
  };

  const stages = [
    { label: "Enquiry", data: funnel.enquiries, path: `/${role}/enquiries` },
    { label: "Quotation", data: funnel.quotations, path: `/${role}/quotations`, rate: rate("enquiry_to_quotation") },
    { label: "Orders", data: funnel.orders, path: `/${role}/orders`, rate: rate("quotation_to_order") },
    funnel.dispatched && { label: "Dispatch", data: funnel.dispatched, path: `/${role}/logistics/back-orders` },
    funnel.invoiced && { label: "Invoicing", data: funnel.invoiced, path: `/${role}/logistics/invoices` },
  ]
    .filter(Boolean)
    .map((s) => ({
      label: s.label,
      value: Number(s.data?.count || 0),
      sub: formatMoney(s.data?.value || 0),
      rate: s.rate,
      path: s.path,
    }));

  const overall = funnel.conversion?.enquiry_to_order?.rate;

  return (
    <div>
      <FunnelBand stages={stages} onStageClick={(s) => navigate(s.path)} />
      <div className="ed-funnel-footline" style={{ color: "#4B5563", marginTop: 10, borderTop: "1px solid #E5E7EB" }}>
        <span>
          Enquiry → Order:{" "}
          <strong style={{ color: "#1F2937" }}>{overall !== null && overall !== undefined ? `${Number(overall).toFixed(1)}%` : "—"}</strong>{" "}
          overall conversion this period
        </span>
      </div>
    </div>
  );
}
