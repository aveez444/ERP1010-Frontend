// pages/shared/finance/financeNav.jsx
// Finance menu, rendered by the ERP sidebar (src/components/Sidebar/Sidebar.jsx) and the Ctrl+K palette.

const svg = children => (
  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
)

export const FinanceIcons = {
  dashboard: svg(<><path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" /></>),
  vouchers: svg(<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></>),
  ledgers: svg(<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>),
  reports: svg(<path d="M18 20V10M12 20V4M6 20v-6" />),
  bank: svg(<><path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18M12 3l9 5H3z" /></>),
  tax: svg(<><path d="M9 14l6-6" /><circle cx="9.5" cy="8.5" r="1.5" /><circle cx="14.5" cy="13.5" r="1.5" /><path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z" /></>),
  assets: svg(<><path d="M2 20h20M4 20V9l8-5 8 5v11" /><path d="M9 20v-6h6v6" /></>),
  plan: svg(<><path d="M3 3v18h18" /><path d="M7 14l3-3 3 3 5-6" /></>),
  ai: svg(<><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></>),
  close: svg(<><path d="M9 11l3 3 8-8" /><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" /></>),
  shield: svg(<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M9 12l2 2 4-4" /></>),
  collect: svg(<><path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>),
  stock: svg(<><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><path d="M3.3 7L12 12l8.7-5M12 22V12" /></>),
  group: svg(<><circle cx="6" cy="7" r="3" /><circle cx="18" cy="7" r="3" /><circle cx="12" cy="17" r="3" /><path d="M8.5 9l2 5.5M15.5 9l-2 5.5" /></>),
  link: svg(<><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>),
  settings: svg(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></>),
}

export function buildFinanceNav(r) {
  return {
    moduleLabel: 'Finance & Accounts',
    modulePath: `/${r}/finance`,
    items: [
      { label: 'Dashboard', path: `/${r}/finance/dashboard`, icon: FinanceIcons.dashboard },
      { label: 'ERP postings', path: `/${r}/finance/erp-link`, icon: FinanceIcons.link },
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
          { label: 'Credit Note (Ctrl+F8)', path: `/${r}/finance/vouchers/new/credit_note` },
          { label: 'Debit Note (Ctrl+F9)', path: `/${r}/finance/vouchers/new/debit_note` },
          { label: 'Scan a bill (AI)', path: `/${r}/finance/capture` },
          { label: 'Recurring & reversing', path: `/${r}/finance/recurring` },
        ],
      },
      {
        label: 'Banking & payments',
        icon: FinanceIcons.bank,
        children: [
          { label: 'Bank Reconciliation', path: `/${r}/finance/banking` },
          { label: 'Bank feeds', path: `/${r}/finance/bank-feeds` },
          { label: 'Cheques & bank payments', path: `/${r}/finance/payments` },
        ],
      },
      { label: 'Collections', path: `/${r}/finance/collections`, icon: FinanceIcons.collect },
      {
        label: 'GST & TDS',
        icon: FinanceIcons.tax,
        children: [
          { label: 'GST returns & e-invoice', path: `/${r}/finance/tax/gst` },
          { label: 'TDS / TCS', path: `/${r}/finance/tax/tds` },
          { label: 'GST credit at risk', path: `/${r}/finance/tax/itc` },
        ],
      },
      {
        label: 'Insights & AI',
        icon: FinanceIcons.ai,
        children: [
          { label: 'Ask your books', path: `/${r}/finance/ask` },
          { label: 'Cash forecast & what-if', path: `/${r}/finance/forecast` },
          { label: 'Why did it change?', path: `/${r}/finance/variance` },
          { label: 'Working capital', path: `/${r}/finance/working-capital` },
          { label: 'Guardian', path: `/${r}/finance/guardian` },
        ],
      },
      { label: 'Month-end close', path: `/${r}/finance/close`, icon: FinanceIcons.close },
      { label: 'Audit & integrity', path: `/${r}/finance/audit`, icon: FinanceIcons.shield },
      { label: 'Inventory', path: `/${r}/finance/inventory`, icon: FinanceIcons.stock },
      { label: 'Fixed Assets', path: `/${r}/finance/assets`, icon: FinanceIcons.assets },
      { label: 'Budgets', path: `/${r}/finance/budgets`, icon: FinanceIcons.plan },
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
          { label: 'Cash Flow Statement', path: `/${r}/finance/reports/cash-flow` },
          { label: 'Schedule III statements', path: `/${r}/finance/reports/schedule-iii` },
          { label: 'Profit & Loss by tag', path: `/${r}/finance/reports/tags` },
          { label: 'Report centre (saved & e-mailed)', path: `/${r}/finance/report-centre` },
          { label: 'Group consolidation', path: `/${r}/finance/consolidation` },
        ],
      },
      {
        label: 'Settings',
        icon: FinanceIcons.settings,
        children: [
          { label: 'Finance Settings', path: `/${r}/finance/settings` },
          { label: 'API & webhooks', path: `/${r}/finance/developer` },
          { label: 'Phone home', path: `/${r}/finance/m` },
        ],
      },
    ],
  }
}
