// pages/employee/dashboardFormat.js
// Shared formatting helpers for the employee dashboard.
// Previously formatNum was copy-pasted across Dashboard.jsx,
// DashboardCharts.jsx, and ManagerDashboardCharts.jsx with slightly
// different edge-case behavior. One source of truth now.

export function formatMoney(value) {
  const n = Number(value);
  if (!n || Number.isNaN(n)) return "₹0";
  const abs = Math.abs(n);
  if (abs >= 10000000) return `₹${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `₹${(abs / 100000).toFixed(2)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

// Compact version without the ₹ symbol, for axis ticks / tight spaces
export function formatMoneyCompact(value) {
  const n = Number(value);
  if (!n || Number.isNaN(n)) return "0";
  const abs = Math.abs(n);
  if (abs >= 10000000) return `${(abs / 10000000).toFixed(1)}Cr`;
  if (abs >= 100000) return `${(abs / 100000).toFixed(1)}L`;
  return n.toLocaleString("en-IN");
}

export function formatPercent(value) {
  if (value === null || value === undefined) return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return "—";
  return `${n.toFixed(1)}%`;
}

export function formatChange(changePercentage) {
  // API sends null when the comparison is mathematically undefined
  // (previous period was zero). Never fabricate a number here.
  if (changePercentage === null || changePercentage === undefined) {
    return { label: "—", tone: "neutral" };
  }
  const n = Number(changePercentage);
  if (Number.isNaN(n)) return { label: "—", tone: "neutral" };
  if (n === 0) return { label: "0%", tone: "neutral" };
  return {
    label: `${n > 0 ? "▲" : "▼"} ${Math.abs(n).toFixed(1)}%`,
    tone: n > 0 ? "up" : "down",
  };
}

export function formatShortDate(isoDate) {
  if (!isoDate) return "—";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}