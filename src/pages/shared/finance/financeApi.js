// pages/shared/finance/financeApi.js
// Every Finance API call in one place. Uses the ERP's shared axios instance (JWT + X-Tenant-ID).
import api from '../../../api/axios'

const list = res => res.data?.results || res.data || []

export const financeApi = {
  // setup & settings
  getSetup: () => api.get('/finance/setup/').then(r => r.data),
  runSetup: payload => api.post('/finance/setup/', payload).then(r => r.data),
  getSettings: () => api.get('/finance/settings/').then(r => r.data),
  updateSettings: payload => api.patch('/finance/settings/', payload).then(r => r.data),

  // financial years & periods
  financialYears: () => api.get('/finance/financial-years/', { params: { page_size: 50 } }).then(list),
  createFinancialYear: start_date => api.post('/finance/financial-years/', { start_date }).then(r => r.data),
  closeFinancialYear: id => api.post(`/finance/financial-years/${id}/close/`).then(r => r.data),
  reopenFinancialYear: id => api.post(`/finance/financial-years/${id}/reopen/`).then(r => r.data),
  closePeriod: id => api.post(`/finance/periods/${id}/close/`).then(r => r.data),
  reopenPeriod: id => api.post(`/finance/periods/${id}/reopen/`).then(r => r.data),

  // approval rules
  approvalRules: () => api.get('/finance/approval-rules/').then(list),
  updateApprovalRule: (id, payload) => api.patch(`/finance/approval-rules/${id}/`, payload).then(r => r.data),

  // chart of accounts
  groups: () => api.get('/finance/groups/').then(list),
  createGroup: payload => api.post('/finance/groups/', payload).then(r => r.data),
  updateGroup: (id, payload) => api.patch(`/finance/groups/${id}/`, payload).then(r => r.data),
  deleteGroup: id => api.delete(`/finance/groups/${id}/`),
  ledgers: params => api.get('/finance/ledgers/', { params }).then(r => r.data),
  ledgerLookup: params => api.get('/finance/ledgers/lookup/', { params }).then(r => r.data),
  ledger: id => api.get(`/finance/ledgers/${id}/`).then(r => r.data),
  createLedger: payload => api.post('/finance/ledgers/', payload).then(r => r.data),
  updateLedger: (id, payload) => api.patch(`/finance/ledgers/${id}/`, payload).then(r => r.data),
  deleteLedger: id => api.delete(`/finance/ledgers/${id}/`),
  ledgerStatement: (id, params) => api.get(`/finance/ledgers/${id}/statement/`, { params }).then(r => r.data),
  ledgerBills: id => api.get(`/finance/ledgers/${id}/bills/`).then(r => r.data),

  costCentres: () => api.get('/finance/cost-centres/').then(list),
  createCostCentre: payload => api.post('/finance/cost-centres/', payload).then(r => r.data),
  updateCostCentre: (id, payload) => api.patch(`/finance/cost-centres/${id}/`, payload).then(r => r.data),

  // vouchers
  vouchers: params => api.get('/finance/vouchers/', { params }).then(r => r.data),
  voucherStats: () => api.get('/finance/vouchers/stats/').then(r => r.data),
  voucher: id => api.get(`/finance/vouchers/${id}/`).then(r => r.data),
  createVoucher: payload => api.post('/finance/vouchers/', payload).then(r => r.data),
  updateVoucher: (id, payload) => api.put(`/finance/vouchers/${id}/`, payload).then(r => r.data),
  deleteVoucher: id => api.delete(`/finance/vouchers/${id}/`),
  submitVoucher: id => api.post(`/finance/vouchers/${id}/submit/`).then(r => r.data),
  approveVoucher: id => api.post(`/finance/vouchers/${id}/approve/`).then(r => r.data),
  rejectVoucher: (id, reason) => api.post(`/finance/vouchers/${id}/reject/`, { reason }).then(r => r.data),
  cancelVoucher: (id, reason) => api.post(`/finance/vouchers/${id}/cancel/`, { reason }).then(r => r.data),
  uploadAttachment: (id, file) => {
    const fd = new FormData()
    fd.append('attachment', file)
    return api.post(`/finance/vouchers/${id}/attachment/`, fd).then(r => r.data)
  },

  // reports
  dashboard: () => api.get('/finance/dashboard/').then(r => r.data),
  trialBalance: params => api.get('/finance/reports/trial-balance/', { params }).then(r => r.data),
  profitLoss: params => api.get('/finance/reports/profit-loss/', { params }).then(r => r.data),
  balanceSheet: params => api.get('/finance/reports/balance-sheet/', { params }).then(r => r.data),
  outstanding: params => api.get('/finance/reports/outstanding/', { params }).then(r => r.data),
  auditLog: params => api.get('/finance/audit-log/', { params }).then(r => r.data),
  exportExcel: payload => api.post('/finance/reports/export/', payload, { responseType: 'blob' }),
}
