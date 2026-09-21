// pages/shared/finance/financeRoutes.jsx
// Route objects for the Finance pages, used by src/App.jsx for both /manager and /employee.
import { Navigate } from 'react-router-dom'
import ChartOfAccounts from './ChartOfAccounts'
import FinanceDashboard from './FinanceDashboard'
import FinanceSettings from './FinanceSettings'
import { BalanceSheet, ProfitLoss } from './FinancialStatements'
import LedgerStatement from './LedgerStatement'
import Outstanding from './Outstanding'
import TrialBalance from './TrialBalance'
import VoucherDetail from './VoucherDetail'
import VoucherEntry from './VoucherEntry'
import VoucherList from './VoucherList'

export default function financeRoutes(role) {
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
  ]
}
