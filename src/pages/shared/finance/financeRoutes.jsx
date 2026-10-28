// pages/shared/finance/financeRoutes.jsx
// Route objects for the Finance pages, used by src/router.jsx for both /manager and /employee.
// They sit under one layout route (FinanceShell) so Ctrl+K works on every Finance page and nowhere else.
import { Navigate } from 'react-router-dom'
import { FinanceShell } from './CommandPalette'
import ErpLink from './ErpLink'
import AskBooks from './AskBooks'
import AuditPortal from './AuditPortal'
import BillCapture from './BillCapture'
import CashForecast from './CashForecast'
import Collections from './Collections'
import Guardian from './Guardian'
import ItcRisk from './ItcRisk'
import MonthClose from './MonthClose'
import Variance from './Variance'
import WorkingCapital from './WorkingCapital'
import BankFeeds from './BankFeeds'
import Consolidation from './Consolidation'
import Developer from './Developer'
import Inventory from './Inventory'
import MobileHome from './MobileHome'
import Payments from './Payments'
import ReportCentre from './ReportCentre'
import TagPnl from './TagPnl'
import BankReconciliation from './BankReconciliation'
import Budgets from './Budgets'
import ChartOfAccounts from './ChartOfAccounts'
import FinanceDashboard from './FinanceDashboard'
import FinanceSettings from './FinanceSettings'
import FixedAssets from './FixedAssets'
import { BalanceSheet, ProfitLoss } from './FinancialStatements'
import LedgerStatement from './LedgerStatement'
import Outstanding from './Outstanding'
import RecurringEntries from './RecurringEntries'
import { CashFlow, ScheduleIII } from './StatutoryStatements'
import TaxGst from './TaxGst'
import TaxTds from './TaxTds'
import TrialBalance from './TrialBalance'
import VoucherDetail from './VoucherDetail'
import VoucherEntry from './VoucherEntry'
import VoucherList from './VoucherList'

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
