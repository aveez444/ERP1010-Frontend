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
  cashFlow: params => api.get('/finance/reports/cash-flow/', { params }).then(r => r.data),
  scheduleIII: params => api.get('/finance/reports/schedule-iii/', { params }).then(r => r.data),
  remapScheduleIII: payload => api.post('/finance/reports/schedule-iii/', payload).then(r => r.data),

  // access & roles
  myAccess: () => api.get('/finance/access/me/').then(r => r.data),
  members: () => api.get('/finance/access/members/').then(r => r.data),
  addMember: payload => api.post('/finance/access/members/', payload).then(r => r.data),
  updateMember: (userId, payload) => api.patch('/finance/access/members/', payload, { params: { user: userId } }).then(r => r.data),
  sod: () => api.get('/finance/access/sod/').then(r => r.data),
  roles: () => api.get('/finance/roles/').then(list),
  createRole: payload => api.post('/finance/roles/', payload).then(r => r.data),
  updateRole: (id, payload) => api.patch(`/finance/roles/${id}/`, payload).then(r => r.data),
  deleteRole: id => api.delete(`/finance/roles/${id}/`),
  approvalLevels: ruleId => api.get(`/finance/approval-rules/${ruleId}/levels/`).then(r => r.data),
  saveApprovalLevels: (ruleId, levels) => api.put(`/finance/approval-rules/${ruleId}/levels/`, levels).then(r => r.data),

  // banking
  bankSummary: () => api.get('/finance/banking/summary/').then(r => r.data),
  bankWorkspace: (ledgerId, params) => api.get(`/finance/banking/${ledgerId}/workspace/`, { params }).then(r => r.data),
  importStatement: (bankLedger, file) => {
    const fd = new FormData()
    fd.append('bank_ledger', bankLedger)
    fd.append('file', file)
    return api.post('/finance/banking/import/', fd).then(r => r.data)
  },
  autoMatch: bankLedger => api.post('/finance/banking/auto-match/', { bank_ledger: bankLedger }).then(r => r.data),
  lineSuggestions: lineId => api.get(`/finance/banking/lines/${lineId}/suggestions/`).then(r => r.data),
  lineAction: (lineId, act, payload = {}) => api.post(`/finance/banking/lines/${lineId}/${act}/`, payload).then(r => r.data),
  setBankDate: (entryId, bankDate) => api.post(`/finance/banking/entries/${entryId}/bank-date/`, { bank_date: bankDate }).then(r => r.data),
  deleteStatement: id => api.delete(`/finance/banking/statements/${id}/`),
  brs: params => api.get('/finance/banking/brs/', { params }).then(r => r.data),
  bankRules: () => api.get('/finance/bank-rules/').then(list),
  saveBankRule: (id, payload) => (id ? api.patch(`/finance/bank-rules/${id}/`, payload) : api.post('/finance/bank-rules/', payload)).then(r => r.data),
  deleteBankRule: id => api.delete(`/finance/bank-rules/${id}/`),

  // recurring
  recurring: () => api.get('/finance/recurring/').then(list),
  saveRecurring: (id, payload) => (id ? api.patch(`/finance/recurring/${id}/`, payload) : api.post('/finance/recurring/', payload)).then(r => r.data),
  deleteRecurring: id => api.delete(`/finance/recurring/${id}/`),
  runRecurring: () => api.post('/finance/recurring/run/').then(r => r.data),
  upcomingRecurring: days => api.get('/finance/recurring/upcoming/', { params: { days } }).then(r => r.data),
  recurringFromVoucher: payload => api.post('/finance/recurring/from-voucher/', payload).then(r => r.data),
  recurringRuns: id => api.get(`/finance/recurring/${id}/runs/`).then(r => r.data),

  // budgets
  budgets: () => api.get('/finance/budgets/').then(list),
  saveBudget: (id, payload) => (id ? api.patch(`/finance/budgets/${id}/`, payload) : api.post('/finance/budgets/', payload)).then(r => r.data),
  deleteBudget: id => api.delete(`/finance/budgets/${id}/`),
  budgetLines: id => api.get(`/finance/budgets/${id}/lines/`).then(r => r.data),
  saveBudgetLines: (id, lines) => api.put(`/finance/budgets/${id}/lines/`, { lines }).then(r => r.data),
  budgetReport: (id, upto) => api.get(`/finance/budgets/${id}/report/`, { params: { upto } }).then(r => r.data),
  budgetSuggest: (id, uplift) => api.get(`/finance/budgets/${id}/suggest/`, { params: { uplift } }).then(r => r.data),

  // fixed assets
  assetCategories: () => api.get('/finance/asset-categories/').then(list),
  saveAssetCategory: (id, payload) => (id ? api.patch(`/finance/asset-categories/${id}/`, payload) : api.post('/finance/asset-categories/', payload)).then(r => r.data),
  defaultAssetCategories: () => api.post('/finance/asset-categories/defaults/').then(r => r.data),
  assets: () => api.get('/finance/assets/').then(list),
  saveAsset: (id, payload) => (id ? api.patch(`/finance/assets/${id}/`, payload) : api.post('/finance/assets/', payload)).then(r => r.data),
  deleteAsset: id => api.delete(`/finance/assets/${id}/`),
  assetRegister: params => api.get('/finance/assets/register/', { params }).then(r => r.data),
  assetSchedule: params => api.get('/finance/assets/schedule/', { params }).then(r => r.data),
  assetIncomeTax: params => api.get('/finance/assets/income-tax/', { params }).then(r => r.data),
  depreciationPreview: periodEnd => api.get('/finance/assets/depreciation-preview/', { params: { period_end: periodEnd } }).then(r => r.data),
  runDepreciation: periodEnd => api.post('/finance/assets/run-depreciation/', { period_end: periodEnd }).then(r => r.data),
  depreciationRuns: () => api.get('/finance/assets/runs/').then(r => r.data),
  undoDepreciation: runId => api.post(`/finance/assets/runs/${runId}/undo/`).then(r => r.data),
  disposeAsset: (id, payload) => api.post(`/finance/assets/${id}/dispose/`, payload).then(r => r.data),
  assetPlan: id => api.get(`/finance/assets/${id}/plan/`).then(r => r.data),

  // TDS / TCS
  tdsSections: () => api.get('/finance/tds-sections/').then(list),
  saveTdsSection: (id, payload) => (id ? api.patch(`/finance/tds-sections/${id}/`, payload) : api.post('/finance/tds-sections/', payload)).then(r => r.data),
  tds: (what, params) => api.get(`/finance/tds/${what}/`, { params }).then(r => r.data),
  createChallan: payload => api.post('/finance/tds/challans/', payload).then(r => r.data),
  tdsBackfill: () => api.post('/finance/tds/backfill/').then(r => r.data),
  tdsReturnXlsx: params => api.get('/finance/tds/return/', { params: { ...params, format: 'xlsx' }, responseType: 'blob' }),

  // GST
  gstReturn: (kind, period, gstin) => api.get(`/finance/gst/${kind}/`, { params: { period, gstin: gstin || undefined } }).then(r => r.data),
  gstReturnJson: (kind, period, gstin) => api.get(`/finance/gst/${kind}/`, { params: { period, gstin: gstin || undefined, download: 1 }, responseType: 'blob' }),
  saveGstReturn: (kind, payload) => api.post(`/finance/gst/${kind}/`, payload).then(r => r.data),
  gstReturns: () => api.get('/finance/gst/returns/').then(r => r.data),
  gstr2b: (period, gstin) => api.get('/finance/gst/2b/', { params: { period, gstin: gstin || undefined } }).then(r => r.data),
  importGstr2b: (period, file, gstin) => {
    const fd = new FormData()
    fd.append('period', period)
    if (gstin) fd.append('gstin', gstin)
    fd.append('file', file)
    return api.post('/finance/gst/2b/', fd).then(r => r.data)
  },
  gstInvoices: period => api.get('/finance/gst/invoices/', { params: { period } }).then(r => r.data),
  eDoc: (kind, voucherId, params) => api.get(`/finance/gst/${kind}/${voucherId}/`, { params }).then(r => r.data),
  eDocJson: (kind, voucherId, params) => api.get(`/finance/gst/${kind}/${voucherId}/`, { params: { ...params, download: 1 }, responseType: 'blob' }),
  saveEDoc: (kind, voucherId, payload) => api.post(`/finance/gst/${kind}/${voucherId}/`, payload).then(r => r.data),

  // currencies & forex
  currencies: () => api.get('/finance/currencies/').then(list),
  saveCurrency: (id, payload) => (id ? api.patch(`/finance/currencies/${id}/`, payload) : api.post('/finance/currencies/', payload)).then(r => r.data),
  currencyRates: id => api.get(`/finance/currencies/${id}/rates/`).then(r => r.data),
  addCurrencyRate: (id, payload) => api.post(`/finance/currencies/${id}/rates/`, payload).then(r => r.data),
  forex: (what, params) => api.get(`/finance/forex/${what}/`, { params }).then(r => r.data),
  revalue: payload => api.post('/finance/forex/revalue/', payload).then(r => r.data),

  // import & backups
  imports: () => api.get('/finance/import/').then(r => r.data),
  startImport: (source, file) => {
    const fd = new FormData()
    fd.append('source', source)
    fd.append('file', file)
    return api.post('/finance/import/', fd).then(r => r.data)
  },
  commitImport: id => api.post('/finance/import/', { commit: id }).then(r => r.data),
  importTemplate: kind => api.get('/finance/import/', { params: { template: kind }, responseType: 'blob' }),
  backups: () => api.get('/finance/backups/').then(r => r.data),
  createBackup: () => api.post('/finance/backups/').then(r => r.data),
  downloadBackup: name => api.get('/finance/backups/', { params: { download: name }, responseType: 'blob' }),

  /* ── Phase 2 ── */
  aiStatus: () => api.get('/finance/ai/status/').then(r => r.data),

  // AI bill capture
  captures: params => api.get('/finance/capture/', { params }).then(r => r.data),
  capture: id => api.get(`/finance/capture/${id}/`).then(r => r.data),
  captureFile: id => api.get(`/finance/capture/${id}/`, { params: { file: 1 }, responseType: 'blob' }),
  uploadBill: file => {
    const fd = new FormData()
    fd.append('file', file)
    return api.post('/finance/capture/', fd).then(r => r.data)
  },
  checkCapture: (id, payload) => api.post(`/finance/capture/${id}/check/`, payload).then(r => r.data),
  draftFromCapture: (id, payload) => api.post(`/finance/capture/${id}/draft/`, payload).then(r => r.data),
  discardCapture: id => api.delete(`/finance/capture/${id}/`),

  // Ask your books
  assistantHome: () => api.get('/finance/assistant/').then(r => r.data),
  ask: (question, history, guide) => api.post('/finance/assistant/', { question, history, guide }).then(r => r.data),

  // Guardian 2.0
  guardian: () => api.get('/finance/guardian/').then(r => r.data),
  reviewFinding: payload => api.post('/finance/guardian/review/', payload).then(r => r.data),
  reopenFinding: key => api.delete('/finance/guardian/review/', { params: { key } }),

  // Learning forecast
  forecast: () => api.get('/finance/forecast/').then(r => r.data),
  forecastScenario: scenario => api.post('/finance/forecast/', { scenario }).then(r => r.data),

  // Month-end close
  closeOverview: fy => api.get('/finance/close/', { params: { fy } }).then(r => r.data),
  closeChecklist: periodId => api.get(`/finance/close/${periodId}/`).then(r => r.data),
  closeAction: (periodId, act, payload = {}) => api.post(`/finance/close/${periodId}/${act}/`, payload).then(r => r.data),
  closeTasks: () => api.get('/finance/close-tasks/').then(r => r.data),
  saveCloseTask: (id, payload) => (id ? api.patch(`/finance/close-tasks/${id}/`, payload) : api.post('/finance/close-tasks/', payload)).then(r => r.data),
  deleteCloseTask: id => api.delete(`/finance/close-tasks/${id}/`),

  // Ledger integrity
  integrity: () => api.get('/finance/integrity/').then(r => r.data),
  saveFingerprint: note => api.post('/finance/integrity/', { note }).then(r => r.data),

  // Auditor portal
  engagements: () => api.get('/finance/audit/engagements/').then(r => r.data),
  createEngagement: payload => api.post('/finance/audit/engagements/', payload).then(r => r.data),
  engagement: id => api.get(`/finance/audit/engagements/${id}/`).then(r => r.data),
  updateEngagement: (id, payload) => api.patch(`/finance/audit/engagements/${id}/`, payload).then(r => r.data),
  deleteEngagement: id => api.delete(`/finance/audit/engagements/${id}/`),
  auditPopulation: (id, payload) => api.post(`/finance/audit/engagements/${id}/population/`, payload).then(r => r.data),
  createSample: (id, payload) => api.post(`/finance/audit/engagements/${id}/samples/`, payload).then(r => r.data),
  raiseQuery: (id, payload) => api.post(`/finance/audit/engagements/${id}/queries/`, payload).then(r => r.data),
  workingPaper: id => api.get(`/finance/audit/engagements/${id}/working-paper/`, { responseType: 'blob' }),
  sample: id => api.get(`/finance/audit/samples/${id}/`).then(r => r.data),
  deleteSample: id => api.delete(`/finance/audit/samples/${id}/`),
  tickSampleItem: (id, payload) => api.patch(`/finance/audit/items/${id}/`, payload).then(r => r.data),
  updateQuery: (id, payload) => api.patch(`/finance/audit/queries/${id}/`, payload).then(r => r.data),

  // Collections, interest, credit limits
  collections: () => api.get('/finance/collections/').then(r => r.data),
  reminderDraft: (partyId, tone, channel) => api.get(`/finance/collections/${partyId}/message/`, { params: { tone, channel } }).then(r => r.data),
  collectionHistory: partyId => api.get(`/finance/collections/${partyId}/history/`).then(r => r.data),
  sendReminder: (partyId, payload) => api.post(`/finance/collections/${partyId}/send/`, payload).then(r => r.data),
  logCollection: (partyId, payload) => api.post(`/finance/collections/${partyId}/log/`, payload).then(r => r.data),
  setCreditLimit: (partyId, creditLimit) => api.post(`/finance/collections/${partyId}/limit/`, { credit_limit: creditLimit }).then(r => r.data),
  upiQr: (partyId, amount) => api.get(`/finance/collections/${partyId}/qr/`, { params: { amount }, responseType: 'blob' }),
  interestPreview: params => api.get('/finance/collections/interest/', { params }).then(r => r.data),
  chargeInterest: payload => api.post('/finance/collections/interest/', payload).then(r => r.data),
  creditCheck: (party, amount) => api.get('/finance/collections/credit-check/', { params: { party, amount } }).then(r => r.data),

  // ITC at risk
  itcRisk: () => api.get('/finance/itc/').then(r => r.data),
  itcCheck: (party, amount, date) => api.get('/finance/itc/', { params: { party, amount, date } }).then(r => r.data),

  // Variance, working capital, search
  variance: params => api.get('/finance/variance/', { params }).then(r => r.data),
  workingCapital: () => api.get('/finance/working-capital/').then(r => r.data),
  search: q => api.get('/finance/search/', { params: { q } }).then(r => r.data),

  // ── Phase 3 ──
  // Branches, GSTINs and analysis tags
  branches: () => api.get('/finance/branches/').then(list),
  saveBranch: (id, payload) => (id ? api.patch(`/finance/branches/${id}/`, payload) : api.post('/finance/branches/', payload)).then(r => r.data),
  deleteBranch: id => api.delete(`/finance/branches/${id}/`),
  gstins: () => api.get('/finance/gst/gstins/').then(r => r.data),
  dimensions: () => api.get('/finance/dimensions/').then(list),
  saveDimension: (id, payload) => (id ? api.patch(`/finance/dimensions/${id}/`, payload) : api.post('/finance/dimensions/', payload)).then(r => r.data),
  deleteDimension: id => api.delete(`/finance/dimensions/${id}/`),
  saveDimensionValue: (id, payload) => (id ? api.patch(`/finance/dimension-values/${id}/`, payload) : api.post('/finance/dimension-values/', payload)).then(r => r.data),
  deleteDimensionValue: id => api.delete(`/finance/dimension-values/${id}/`),
  tagPnl: params => api.get('/finance/tags/pnl/', { params }).then(r => r.data),

  // Inventory
  godowns: () => api.get('/finance/godowns/').then(list),
  saveGodown: (id, payload) => (id ? api.patch(`/finance/godowns/${id}/`, payload) : api.post('/finance/godowns/', payload)).then(r => r.data),
  deleteGodown: id => api.delete(`/finance/godowns/${id}/`),
  stockItems: params => api.get('/finance/stock-items/', { params }).then(list),
  saveStockItem: (id, payload) => (id ? api.patch(`/finance/stock-items/${id}/`, payload) : api.post('/finance/stock-items/', payload)).then(r => r.data),
  deleteStockItem: id => api.delete(`/finance/stock-items/${id}/`),
  itemLedger: (id, params) => api.get(`/finance/stock-items/${id}/ledger/`, { params }).then(r => r.data),
  stockSummary: params => api.get('/finance/inventory/summary/', { params }).then(r => r.data),
  stockOnHand: params => api.get('/finance/inventory/on-hand/', { params }).then(r => r.data),
  stockJournals: () => api.get('/finance/inventory/journals/').then(r => r.data),
  createStockJournal: payload => api.post('/finance/inventory/journals/', payload).then(r => r.data),
  cancelStockJournal: id => api.post(`/finance/inventory/journals/${id}/cancel/`).then(r => r.data),
  stockValuation: as_of => api.get('/finance/inventory/valuation/', { params: { as_of } }).then(r => r.data),
  postStockValuation: as_of => api.post('/finance/inventory/valuation/', { as_of }).then(r => r.data),

  // Cheques and supplier payment runs
  cheques: params => api.get('/finance/cheques/', { params }).then(r => r.data),
  issueCheque: payload => api.post('/finance/cheques/', payload).then(r => r.data),
  chequePrint: id => api.get(`/finance/cheques/${id}/print/`).then(r => r.data),
  chequeAction: (id, act, payload = {}) => api.post(`/finance/cheques/${id}/${act}/`, payload).then(r => r.data),
  spoiltCheque: payload => api.post('/finance/cheques/spoilt/', payload).then(r => r.data),
  addChequeBook: payload => api.post('/finance/cheques/books/', payload).then(r => r.data),
  setChequeBook: payload => api.patch('/finance/cheques/books/', payload).then(r => r.data),
  chequeLayout: bank => api.get(`/finance/cheques/layout/${bank}/`).then(r => r.data),
  saveChequeLayout: (bank, payload) => api.put(`/finance/cheques/layout/${bank}/`, payload).then(r => r.data),
  positivePay: params => api.get('/finance/cheques/positive-pay/', { params, responseType: 'blob' }),
  payableBills: due_by => api.get('/finance/payments/bills/', { params: { due_by } }).then(r => r.data),
  paymentBatches: () => api.get('/finance/payments/batches/').then(r => r.data),
  paymentBatch: id => api.get(`/finance/payments/batches/${id}/`).then(r => r.data),
  createPaymentBatch: payload => api.post('/finance/payments/batches/', payload).then(r => r.data),
  paymentBatchAction: (id, act) => api.post(`/finance/payments/batches/${id}/${act}/`).then(r => r.data),
  paymentBatchFile: id => api.get(`/finance/payments/batches/${id}/file/`, { responseType: 'blob' }),
  deletePaymentBatch: id => api.delete(`/finance/payments/batches/${id}/`),
  bankFileFormat: bank => api.get(`/finance/payments/format/${bank}/`).then(r => r.data),
  saveBankFileFormat: (bank, payload) => api.put(`/finance/payments/format/${bank}/`, payload).then(r => r.data),

  // Bank feeds
  bankFeeds: () => api.get('/finance/bank-feeds/').then(list),
  saveBankFeed: (id, payload) => (id ? api.patch(`/finance/bank-feeds/${id}/`, payload) : api.post('/finance/bank-feeds/', payload)).then(r => r.data),
  deleteBankFeed: id => api.delete(`/finance/bank-feeds/${id}/`),
  checkBankFeed: id => api.post(`/finance/bank-feeds/${id}/check/`).then(r => r.data),

  // Report centre
  reportCenter: () => api.get('/finance/report-center/').then(r => r.data),
  saveReportView: payload => api.post('/finance/report-center/saved/', payload).then(r => r.data),
  updateReportView: (id, payload) => api.patch(`/finance/report-center/saved/${id}/`, payload).then(r => r.data),
  deleteReportView: id => api.delete(`/finance/report-center/saved/${id}/`),
  previewReportView: id => api.get(`/finance/report-center/saved/${id}/`).then(r => r.data),
  downloadReportView: id => api.get(`/finance/report-center/saved/${id}/download/`, { responseType: 'blob' }),
  saveReportSchedule: (id, payload) => (id ? api.patch(`/finance/report-center/schedules/${id}/`, payload) : api.post('/finance/report-center/schedules/', payload)).then(r => r.data),
  deleteReportSchedule: id => api.delete(`/finance/report-center/schedules/${id}/`),
  sendReportNow: id => api.post(`/finance/report-center/schedules/${id}/send-now/`).then(r => r.data),
  reportRunFile: id => api.get(`/finance/report-center/runs/${id}/file/`, { responseType: 'blob' }),

  // Group consolidation
  groups3: () => api.get('/finance/consolidation/groups/').then(r => r.data),
  createGroup3: name => api.post('/finance/consolidation/groups/', { name }).then(r => r.data),
  renameGroup3: (id, name) => api.patch(`/finance/consolidation/groups/${id}/`, { name }).then(r => r.data),
  deleteGroup3: id => api.delete(`/finance/consolidation/groups/${id}/`),
  addGroupMember: (id, payload) => api.post(`/finance/consolidation/groups/${id}/members/`, payload).then(r => r.data),
  updateGroupMember: (memberId, payload) => api.patch(`/finance/consolidation/members/${memberId}/`, payload).then(r => r.data),
  removeGroupMember: memberId => api.delete(`/finance/consolidation/members/${memberId}/`).then(r => r.data),
  groupLedgers: (id, company) => api.get(`/finance/consolidation/groups/${id}/ledgers/`, { params: { company } }).then(r => r.data),
  markIntercompany: (id, payload) => api.post(`/finance/consolidation/groups/${id}/intercompany/`, payload).then(r => r.data),
  unmarkIntercompany: icId => api.delete(`/finance/consolidation/intercompany/${icId}/`),
  consolidated: (id, params) => api.get(`/finance/consolidation/groups/${id}/report/`, { params }).then(r => r.data),
  consolidatedExcel: (id, params) => api.get(`/finance/consolidation/groups/${id}/report/`, { params: { ...params, download: 1 }, responseType: 'blob' }),
  groupLinkCode: () => api.get('/finance/consolidation/link-code/').then(r => r.data),
  makeGroupLinkCode: () => api.post('/finance/consolidation/link-code/').then(r => r.data),

  // API keys, webhooks
  developer: () => api.get('/finance/developer/').then(r => r.data),
  apiKeys: () => api.get('/finance/developer/keys/').then(r => r.data),
  createApiKey: payload => api.post('/finance/developer/keys/', payload).then(r => r.data),
  revokeApiKey: id => api.post(`/finance/developer/keys/${id}/revoke/`).then(r => r.data),
  webhooks: () => api.get('/finance/webhooks/').then(list),
  createWebhook: payload => api.post('/finance/webhooks/', payload).then(r => r.data),
  updateWebhook: (id, payload) => api.patch(`/finance/webhooks/${id}/`, payload).then(r => r.data),
  deleteWebhook: id => api.delete(`/finance/webhooks/${id}/`),
  testWebhook: id => api.post(`/finance/webhooks/${id}/test/`).then(r => r.data),
  rotateWebhookSecret: id => api.post(`/finance/webhooks/${id}/secret/`).then(r => r.data),
  webhookDeliveries: id => api.get(`/finance/webhooks/${id}/deliveries/`).then(r => r.data),
  retryDelivery: id => api.post(`/finance/webhook-deliveries/${id}/retry/`).then(r => r.data),

  // Direct e-invoice / e-way bill
  gspStatus: () => api.get('/finance/gsp/status/').then(r => r.data),
  gspAction: (voucherId, act, payload = {}) => api.post(`/finance/gsp/${voucherId}/${act}/`, payload).then(r => r.data),
  gspQr: voucherId => api.get(`/finance/gsp/${voucherId}/qr/`).then(r => r.data),

  // Mobile
  mobileHome: () => api.get('/finance/mobile/home/').then(r => r.data),
  mobileLink: () => api.get('/finance/mobile/link/').then(r => r.data),

  // ERP link (sales invoices, vendor bills, PO advances and proforma payments → vouchers)
  erpLinkSettings: () => api.get('/finance/erp-link/settings/').then(r => r.data),
  saveErpLinkSettings: payload => api.patch('/finance/erp-link/settings/', payload).then(r => r.data),
  erpDocuments: params => api.get('/finance/erp-link/documents/', { params }).then(r => r.data),
  retryErpDocument: id => api.post(`/finance/erp-link/documents/${id}/retry/`).then(r => r.data),
  erpAction: action => api.post('/finance/erp-link/actions/', { action }).then(r => r.data),
  erpStatus: (type, ids) => api.get('/finance/erp-link/status/', { params: { type, ids: [].concat(ids).join(',') } }).then(r => r.data),
  erpBankAccounts: () => api.get('/finance/erp-link/bank-accounts/').then(r => r.data),
}

/** Saves a file returned by an API call made with responseType 'blob'. */
export function saveBlob(res, fallbackName) {
  const disposition = res.headers?.['content-disposition'] || ''
  const match = disposition.match(/filename="?([^";]+)"?/)
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = url
  a.download = match ? match[1] : fallbackName
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
