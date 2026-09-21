// pages/shared/finance/financeNav.jsx
// Sidebar menu definition, rendered by src/components/AppLayout.jsx.

const svg = children => (
  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
)

export const FinanceIcons = {
  dashboard: svg(<><path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" /></>),
  vouchers: svg(<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></>),
  ledgers: svg(<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>),
  reports: svg(<path d="M18 20V10M12 20V4M6 20v-6" />),
  settings: svg(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></>),
}

export function buildFinanceNav(r) {
  return {
    moduleLabel: 'Finance & Accounts',
    modulePath: `/${r}/finance`,
    items: [
      { label: 'Dashboard', path: `/${r}/finance/dashboard`, icon: FinanceIcons.dashboard },
      {
        label: 'Vouchers',
        icon: FinanceIcons.vouchers,
        children: [
          { label: 'Day Book / All Vouchers', path: `/${r}/finance/vouchers` },
          { label: 'Payment (F5)', path: `/${r}/finance/vouchers/new/payment` },
          { label: 'Receipt (F6)', path: `/${r}/finance/vouchers/new/receipt` },
          { label: 'Contra (F4)', path: `/${r}/finance/vouchers/new/contra` },
          { label: 'Journal (F7)', path: `/${r}/finance/vouchers/new/journal` },
          { label: 'Purchase (F9)', path: `/${r}/finance/vouchers/new/purchase` },
          { label: 'Sales (F8)', path: `/${r}/finance/vouchers/new/sales` },
          { label: 'Expense', path: `/${r}/finance/vouchers/new/expense` },
        ],
      },
      { label: 'Chart of Accounts', path: `/${r}/finance/ledgers`, icon: FinanceIcons.ledgers },
      {
        label: 'Finance Reports',
        icon: FinanceIcons.reports,
        children: [
          { label: 'Ledger Statement', path: `/${r}/finance/ledgers/statement` },
          { label: 'Trial Balance', path: `/${r}/finance/reports/trial-balance` },
          { label: 'Profit & Loss', path: `/${r}/finance/reports/profit-loss` },
          { label: 'Balance Sheet', path: `/${r}/finance/reports/balance-sheet` },
          { label: 'Receivables & Payables', path: `/${r}/finance/reports/outstanding` },
        ],
      },
      { label: 'Finance Settings', path: `/${r}/finance/settings`, icon: FinanceIcons.settings },
    ],
  }
}
