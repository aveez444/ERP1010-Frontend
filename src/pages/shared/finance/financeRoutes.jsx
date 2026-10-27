// pages/shared/finance/financeRoutes.jsx
// Route objects for the Finance pages, used by src/router.jsx for both /manager and /employee.
// They sit under one layout route (FinanceShell) so Ctrl+K works on every Finance page and nowhere else.
import { Navigate } from 'react-router-dom'
import { lazyPage } from '../../../routing/lazyPage'
const FinanceShell = lazyPage(() => import('./CommandPalette'), 'FinanceShell')   // downloads with the first Finance page
const ErpLink = lazyPage(() => import('./ErpLink'))
const AskBooks = lazyPage(() => import('./AskBooks'))
const AuditPortal = lazyPage(() => import('./AuditPortal'))
const BillCapture = lazyPage(() => import('./BillCapture'))
const CashForecast = lazyPage(() => import('./CashForecast'))
const Collections = lazyPage(() => import('./Collections'))
const Guardian = lazyPage(() => import('./Guardian'))
const ItcRisk = lazyPage(() => import('./ItcRisk'))
const MonthClose = lazyPage(() => import('./MonthClose'))
const Variance = lazyPage(() => import('./Variance'))
const WorkingCapital = lazyPage(() => import('./WorkingCapital'))
const BankFeeds = lazyPage(() => import('./BankFeeds'))
const Consolidation = lazyPage(() => import('./Consolidation'))
const Developer = lazyPage(() => import('./Developer'))
const Inventory = lazyPage(() => import('./Inventory'))
const MobileHome = lazyPage(() => import('./MobileHome'))
const Payments = lazyPage(() => import('./Payments'))
const ReportCentre = lazyPage(() => import('./ReportCentre'))
const TagPnl = lazyPage(() => import('./TagPnl'))
const BankReconciliation = lazyPage(() => import('./BankReconciliation'))
const Budgets = lazyPage(() => import('./Budgets'))
const ChartOfAccounts = lazyPage(() => import('./ChartOfAccounts'))
const FinanceDashboard = lazyPage(() => import('./FinanceDashboard'))
const FinanceSettings = lazyPage(() => import('./FinanceSettings'))
const FixedAssets = lazyPage(() => import('./FixedAssets'))
const BalanceSheet = lazyPage(() => import('./FinancialStatements'), 'BalanceSheet')
const ProfitLoss = lazyPage(() => import('./FinancialStatements'), 'ProfitLoss')
const LedgerStatement = lazyPage(() => import('./LedgerStatement'))
const Outstanding = lazyPage(() => import('./Outstanding'))
const RecurringEntries = lazyPage(() => import('./RecurringEntries'))
const CashFlow = lazyPage(() => import('./StatutoryStatements'), 'CashFlow')
const ScheduleIII = lazyPage(() => import('./StatutoryStatements'), 'ScheduleIII')
const TaxGst = lazyPage(() => import('./TaxGst'))
const TaxTds = lazyPage(() => import('./TaxTds'))
const TrialBalance = lazyPage(() => import('./TrialBalance'))
const VoucherDetail = lazyPage(() => import('./VoucherDetail'))
const VoucherEntry = lazyPage(() => import('./VoucherEntry'))
const VoucherList = lazyPage(() => import('./VoucherList'))

export default function financeRoutes(role) {
  return [{ element: <FinanceShell role={role} />, children: financeChildRoutes(role) }]
}

function financeChildRoutes(role) {
  return [
    { path: 'finance', element: <Navigate to="dashboard" replace /> },
    { path: 'finance/dashboard', element: <FinanceDashboard role={role} /> },
    { path: 'finance/vouchers', element: <VoucherList role={role} /> },
    { path: 'finance/vouchers/new/:type', element: <VoucherEntry role={role} /> },
    { path: 'finance/vouchers/:id', element: <VoucherDetail role={role} /> },
    { path: 'finance/vouchers/:id/edit', element: <VoucherEntry role={role} /> },
    { path: 'finance/ledgers', element: <ChartOfAccounts role={role} /> },
    { path: 'finance/ledgers/statement', element: <LedgerStatement role={role} /> },
    { path: 'finance/ledgers/:id', element: <LedgerStatement role={role} /> },
    { path: 'finance/reports/trial-balance', element: <TrialBalance role={role} /> },
    { path: 'finance/reports/profit-loss', element: <ProfitLoss role={role} /> },
    { path: 'finance/reports/balance-sheet', element: <BalanceSheet role={role} /> },
    { path: 'finance/reports/outstanding', element: <Outstanding role={role} /> },
    { path: 'finance/settings', element: <FinanceSettings role={role} /> },
    { path: 'finance/banking', element: <BankReconciliation role={role} /> },
    { path: 'finance/recurring', element: <RecurringEntries role={role} /> },
    { path: 'finance/budgets', element: <Budgets role={role} /> },
    { path: 'finance/assets', element: <FixedAssets role={role} /> },
    { path: 'finance/tax/gst', element: <TaxGst role={role} /> },
    { path: 'finance/tax/tds', element: <TaxTds role={role} /> },
    { path: 'finance/reports/cash-flow', element: <CashFlow role={role} /> },
    { path: 'finance/reports/schedule-iii', element: <ScheduleIII role={role} /> },
    // Phase 2
    { path: 'finance/capture', element: <BillCapture role={role} /> },
    { path: 'finance/ask', element: <AskBooks role={role} /> },
    { path: 'finance/guardian', element: <Guardian role={role} /> },
    { path: 'finance/forecast', element: <CashForecast role={role} /> },
    { path: 'finance/close', element: <MonthClose role={role} /> },
    { path: 'finance/audit', element: <AuditPortal role={role} /> },
    { path: 'finance/collections', element: <Collections role={role} /> },
    { path: 'finance/tax/itc', element: <ItcRisk role={role} /> },
    { path: 'finance/variance', element: <Variance role={role} /> },
    { path: 'finance/working-capital', element: <WorkingCapital role={role} /> },
    // Phase 3
    { path: 'finance/inventory', element: <Inventory role={role} /> },
    { path: 'finance/payments', element: <Payments role={role} /> },
    { path: 'finance/bank-feeds', element: <BankFeeds role={role} /> },
    { path: 'finance/report-centre', element: <ReportCentre role={role} /> },
    { path: 'finance/reports/tags', element: <TagPnl role={role} /> },
    { path: 'finance/consolidation', element: <Consolidation role={role} /> },
    { path: 'finance/developer', element: <Developer role={role} /> },
    { path: 'finance/m', element: <MobileHome role={role} /> },
    // ERP link
    { path: 'finance/erp-link', element: <ErpLink role={role} /> },
  ]
}
