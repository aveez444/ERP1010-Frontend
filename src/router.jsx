// router.jsx
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'

import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import EmployeeLayout from './components/EmployeeLayout'
import ManagerLayout from './components/ManagerLayout'
import hrRoutes from './pages/shared/hr/hrRoutes'

// Sales & Marketing imports (employee)
import Dashboard from './pages/employee/Dashboard'
import Customers from './pages/employee/Customers'
import CustomerList from './pages/employee/CustomerList'
import AddCustomer from './pages/employee/AddCustomer'
import CustomerDetail from './pages/employee/CustomerDetail'
import Enquiries from './pages/employee/Enquiries'
import EnquiryDetail from './pages/employee/EnquiryDetail'
import Quotations from './pages/employee/Quotations'
import QuotationDetail from './pages/employee/QuotationDetail'
import QuotationExternalDetail from './pages/employee/QuotationExternalDetail'
import QuotationDataList from './pages/employee/QuotationDataList'
import OAList from './pages/employee/Oalist'
import OADetail from './pages/employee/Oadetail'
import Orders from './pages/employee/Orders'
import OrderDetail from './pages/employee/OrderDetail'
import ProformaInvoice from './pages/employee/ProformaInvoice'
import ProformaDetail from './pages/employee/ProformaDetail'
import NotificationsPage from './pages/employee/NotificationsPage'
import NotificationDetail from './pages/employee/NotificationDetail'
import SendNotification from './pages/manager/SendNotification'
import OrderList from './pages/employee/OrderList'
import VisitReportLanding from './pages/employee/Visitreportlanding'
import VisitReportFullList from './pages/employee/VisitReportFullList'
import VisitReportDetail from './pages/employee/VisitReportDetail'
import ListEnquiry from './pages/employee/ListEnquiry'

// Sales & Marketing imports (manager)
import ManagerDashboard from './pages/manager/ManagerDashboard'
import ManagerCustomers from './pages/manager/ManagerCustomers'
import ManagerCustomerList from './pages/manager/ManagerCustomerList'
import ManagerAddCustomer from './pages/manager/ManagerAddCustomer'
import ManagerCustomerDetail from './pages/manager/ManagerCustomerDetail'
import ManagerEnquiries from './pages/manager/ManagerEnquiries'
import ManagerEnquiryAllList from './pages/manager/ManagerEnquiryAllList'
import ManagerEnquiryDetail from './pages/manager/ManagerEnquiryDetail'
import ManagerQuotations from './pages/manager/ManagerQuotations'
import ManagerQuotationDetail from './pages/manager/ManagerQuotationDetail'
import ManagerOADetail from './pages/manager/ManagerOadetail'
import ManagerOAList from './pages/manager/Manageroalist'
import ManagerOrders from './pages/manager/ManagerOrders'
import ManagerProformaDetail from './pages/manager/Managerproformadetail'
import ManagerProformaInvoice from './pages/manager/Managerproformainvoice'
import ManagerOrderDetail from './pages/manager/Managerorderdetail'
import PermissionsManager from './pages/manager/PermissionsManager'
import ManagerQuotationDataList from './pages/manager/ManagerQuotationDataList'
import ManagerQuotationExternalDetail from './pages/manager/ManagerQuotationExternalDetail'
import ManagerVisitReportLanding from './pages/manager/Managervisitreportlanding'
import ManagerVisitReportFullList from './pages/manager/Managervisitreportfulllist'
import ManagerVisitReportDetail from './pages/manager/Managervisitreportdetail'

// Shared imports - LOGISTICS MODULE (same for both roles)
import CustomReports from './pages/shared/CustomReports'
import PendingInvoices from './pages/shared/logistics/Pendinginvoices'
import CreateDispatch from './pages/shared/logistics/CreateDispatch'
import BackOrders from './pages/shared/logistics/BackOrders'
import BackOrderDetail from './pages/shared/logistics/BackOrderDetail'
import ShortSuppliesList from './pages/shared/logistics/ShortSuppliesList'
import InvoiceDetail from './pages/shared/logistics/InvoiceDetail'
import OrderTracking from './pages/shared/logistics/OrderTracking'
import LogisticsOrderDetail from './pages/shared/logistics/LogisticsOrderDetail'
import LogisticsDashboard from './pages/shared/logistics/LogisticsDashboard'
import Invoices from './pages/shared/logistics/Invoices'
import CreateInvoice from './pages/shared/logistics/CreateInvoice'
import OrderLogisticsList from './pages/shared/logistics/OrderLogisticsList'
import OrderLogisticsDetail from './pages/shared/logistics/OrderLogisticsDetail'

// ── Products (Shared) ──────────────────────────────────────────────────────
import Products from './pages/shared/products/Products'  // NEW - Dashboard view
import ProductList from './pages/shared/products/ProductList'
import ProductDetail from './pages/shared/products/ProductDetail'
import ProductForm from './pages/shared/products/ProductForm'

// Shared imports - VENDORS
import Vendors from './pages/shared/vendors/Vendors'
import VendorList from './pages/shared/vendors/VendorList'
import VendorDetail from './pages/shared/vendors/VendorDetail'
import VendorEdit from './pages/shared/vendors/VendorEdit'
import AVLList from './pages/shared/vendors/AVLList'
import AVLDetail from './pages/shared/vendors/AVLDetail'

// Document Preview Engine import
import DocumentPreviewPage from './pages/documents/DocumentPreviewPage'

// ============================================================
// DOCUMENTS MODULE IMPORTS (Shared)
// ============================================================
import DocumentsLanding from './pages/shared/documents/DocumentsLanding'
import DocumentFolderList from './pages/shared/documents/DocumentFolderList'

// Engineering (ERP1010): BOMs, routing, work centres, costing
import BOMList from './pages/shared/engineering/BOMList'
import BOMEditor from './pages/shared/engineering/BOMEditor'
import EngineeringSetup from './pages/shared/engineering/EngineeringSetup'

// Stock (ERP1010)
import StockOverview from './pages/shared/stock/StockOverview'
import Batches from './pages/shared/stock/Batches'
import StockEntries from './pages/shared/stock/StockEntries'
import Locations from './pages/shared/stock/Locations'

// Purchase (ERP1010)
import POList from './pages/shared/purchase/POList'
import POEditor from './pages/shared/purchase/POEditor'
import GRNList from './pages/shared/purchase/GRNList'
import GRNEditor from './pages/shared/purchase/GRNEditor'
import Bills from './pages/shared/purchase/Bills'
import DebitNotes from './pages/shared/purchase/DebitNotes'
import JobWorkDashboard from './pages/shared/jobwork/JobWorkDashboard'
import JWOList from './pages/shared/jobwork/JWOList'
import JWOEditor from './pages/shared/jobwork/JWOEditor'
import ChallanList from './pages/shared/jobwork/ChallanList'
import ChallanView from './pages/shared/jobwork/ChallanView'
import JWReceipts from './pages/shared/jobwork/JWReceipts'
import ITC04 from './pages/shared/jobwork/ITC04'
import ProductionDashboard from './pages/shared/production/ProductionDashboard'
import WOList from './pages/shared/production/WOList'
import WOEditor from './pages/shared/production/WOEditor'
import ShiftLog from './pages/shared/production/ShiftLog'
import YieldReport from './pages/shared/production/YieldReport'
import Planning from './pages/shared/production/Planning'
import Capacity from './pages/shared/production/Capacity'
import QualityDashboard from './pages/shared/quality/QualityDashboard'
import LotList from './pages/shared/quality/LotList'
import LotDetail from './pages/shared/quality/LotDetail'
import PlanList from './pages/shared/quality/PlanList'
import PlanEditor from './pages/shared/quality/PlanEditor'
import NCRList from './pages/shared/quality/NCRList'
import NCRDetail from './pages/shared/quality/NCRDetail'
import CertificateList from './pages/shared/quality/CertificateList'
import CertificateEditor from './pages/shared/quality/CertificateEditor'
import Instruments from './pages/shared/quality/Instruments'
import VerifyCertificate from './pages/VerifyCertificate'

// Help & Support
import MySupportTickets from './pages/shared/support/MySupportTickets'
import SupportOpsHub from './pages/shared/support/SupportOpsHub'

function ProtectedRoute({ children, allowedRole }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === 'manager' ? '/manager/dashboard' : '/employee/dashboard'} replace />
  }
  return children
}

function RootRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'manager') return <Navigate to="/manager/dashboard" replace />
  return <Navigate to="/employee/dashboard" replace />
}

const router = createBrowserRouter([
  // Public routes
  { path: '/login', element: <Login /> },
  { path: '/forgot-password', element: <ForgotPassword /> },
  { path: '/reset-password', element: <ResetPassword /> },
  { path: '/verify/certificate/:token', element: <VerifyCertificate /> },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // EMPLOYEE ROUTES
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    path: '/employee',
    element: (
      <ProtectedRoute allowedRole="employee">
        <EmployeeLayout />
      </ProtectedRoute>
    ),
    children: [
      // ── Sales & Marketing ──────────────────────────────────────────────
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <Dashboard /> },
      { path: 'customers', element: <Customers /> },
      { path: 'customers/list', element: <CustomerList /> },
      { path: 'customers/new', element: <AddCustomer /> },
      { path: 'customers/:id', element: <CustomerDetail /> },
      { path: 'enquiries', element: <Enquiries /> },
      { path: 'enquiries/:id', element: <EnquiryDetail /> },
      { path: 'enquiries/list', element: <ListEnquiry /> },
      { path: 'quotations', element: <Quotations /> },
      { path: 'quotations/:id', element: <QuotationDetail /> },
      { path: 'quotations/:id/external', element: <QuotationExternalDetail /> },
      { path: 'print-preview/:type/:id', element: <DocumentPreviewPage /> },
      { path: 'quotation-data', element: <QuotationDataList /> },
      { path: 'order-acknowledgements', element: <OAList /> },
      { path: 'order-acknowledgements/new', element: <OADetail /> },
      { path: 'order-acknowledgements/:id', element: <OADetail /> },
      { path: 'orders', element: <Orders /> },
      { path: 'orders/:id', element: <OrderDetail /> },
      { path: 'orders/list', element: <OrderList /> },
      { path: 'proforma-invoice', element: <ProformaInvoice /> },
      { path: 'proforma-invoices/:id', element: <ProformaDetail /> },
      { path: 'reports/visit-reports', element: <VisitReportLanding /> },
      { path: 'reports/visit-reports/:id', element: <VisitReportDetail /> },
      { path: 'reports/visit-reports/all', element: <VisitReportFullList /> },
      { path: 'reports/custom', element: <CustomReports role="employee" /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'notifications/:id', element: <NotificationDetail /> },

      { path: 'products', element: <Products role="employee" basePath="/employee/products" /> },
      { path: 'products/list', element: <ProductList role="employee" basePath="/employee/products" /> },
      { path: 'products/:id', element: <ProductDetail role="employee" basePath="/employee/products" /> },

      // ── Engineering (view; changes need manager role) ─────────────────
      { path: 'engineering/boms', element: <BOMList role="employee" /> },
      { path: 'engineering/boms/:id', element: <BOMEditor role="employee" /> },
      { path: 'engineering/setup', element: <EngineeringSetup /> },

      // ── Stock ────────────────────────────────────────────────────────
      { path: 'stock', element: <StockOverview /> },
      { path: 'stock/batches', element: <Batches /> },
      { path: 'stock/entries', element: <StockEntries /> },
      { path: 'stock/locations', element: <Locations /> },

      // ── Purchase ─────────────────────────────────────────────────────
      { path: 'purchase/orders', element: <POList role="employee" /> },
      { path: 'purchase/orders/new', element: <POEditor role="employee" /> },
      { path: 'purchase/orders/:id', element: <POEditor role="employee" /> },
      { path: 'purchase/grns', element: <GRNList role="employee" /> },
      { path: 'purchase/grns/new', element: <GRNEditor role="employee" /> },
      { path: 'purchase/grns/:id', element: <GRNEditor role="employee" /> },
      { path: 'purchase/bills', element: <Bills role="employee" /> },
      { path: 'purchase/bills/:id', element: <Bills role="employee" /> },
      { path: 'purchase/debit-notes', element: <DebitNotes /> },
      { path: 'jobwork', element: <JobWorkDashboard role="employee" /> },
      { path: 'jobwork/orders', element: <JWOList role="employee" /> },
      { path: 'jobwork/orders/new', element: <JWOEditor role="employee" /> },
      { path: 'jobwork/orders/:id', element: <JWOEditor role="employee" /> },
      { path: 'jobwork/challans', element: <ChallanList role="employee" /> },
      { path: 'jobwork/challans/:id', element: <ChallanView role="employee" /> },
      { path: 'jobwork/receipts', element: <JWReceipts role="employee" /> },
      { path: 'jobwork/itc04', element: <ITC04 role="employee" /> },
      { path: 'production', element: <ProductionDashboard role="employee" /> },
      { path: 'production/work-orders', element: <WOList role="employee" /> },
      { path: 'production/work-orders/new', element: <WOEditor role="employee" /> },
      { path: 'production/work-orders/:id', element: <WOEditor role="employee" /> },
      { path: 'production/shift-log', element: <ShiftLog role="employee" /> },
      { path: 'production/yield', element: <YieldReport role="employee" /> },
      { path: 'production/planning', element: <Planning role="employee" /> },
      { path: 'production/capacity', element: <Capacity role="employee" /> },
      { path: 'quality', element: <QualityDashboard role="employee" /> },
      { path: 'quality/lots', element: <LotList role="employee" /> },
      { path: 'quality/lots/:id', element: <LotDetail role="employee" /> },
      { path: 'quality/plans', element: <PlanList role="employee" /> },
      { path: 'quality/plans/new', element: <PlanEditor role="employee" /> },
      { path: 'quality/plans/:id', element: <PlanEditor role="employee" /> },
      { path: 'quality/ncrs', element: <NCRList role="employee" /> },
      { path: 'quality/ncrs/:id', element: <NCRDetail role="employee" /> },
      { path: 'quality/certificates', element: <CertificateList role="employee" /> },
      { path: 'quality/certificates/new', element: <CertificateEditor role="employee" /> },
      { path: 'quality/certificates/:id', element: <CertificateEditor role="employee" /> },
      { path: 'quality/instruments', element: <Instruments role="employee" /> },

      // ── Logistics (Shared) ────────────────────────────────────────────
      { path: 'logistics/pending-invoices', element: <PendingInvoices role="employee" /> },
      { path: 'logistics/create-dispatch/:orderId', element: <CreateDispatch role="employee" /> },
      { path: 'logistics/back-orders', element: <BackOrders role="employee" /> },
      { path: 'logistics/back-orders/:id', element: <BackOrderDetail role="employee" /> },
      { path: 'logistics/short-supplies', element: <ShortSuppliesList role="employee" /> },
      { path: 'logistics/invoices', element: <Invoices role="employee" /> },
      { path: 'logistics/invoices/create', element: <CreateInvoice role="employee" /> },
      { path: 'logistics/invoices/:id', element: <InvoiceDetail role="employee" /> },
      { path: 'logistics/order-tracking', element: <OrderTracking role="employee" /> },
      { path: 'logistics/order/:id', element: <LogisticsOrderDetail role="employee" /> },
      { path: 'logistics/dashboard', element: <LogisticsDashboard role="employee" /> },
      { path: 'logistics/order-logistics', element: <OrderLogisticsList role="employee" /> },
      { path: 'logistics/order-logistics/:id', element: <OrderLogisticsDetail role="employee" /> },

      // ── Vendors (Shared) ──────────────────────────────────────────────
      { path: 'vendors', element: <Vendors role="employee" /> },
      { path: 'vendors/list', element: <VendorList role="employee" basePath="/employee/vendors" /> },
      { path: 'vendors/:id', element: <VendorDetail role="employee" /> },
      { path: 'vendors/:id/edit', element: <VendorEdit role="employee" /> },
      { path: 'vendors/avl', element: <AVLList role="employee" /> },
      { path: 'vendors/avl/:id', element: <AVLDetail role="employee" /> },

      // ── Documents (Shared) ────────────────────────────────────────────
      { path: 'documents', element: <DocumentsLanding role="employee" /> },
      { path: 'documents/:folderSlug', element: <DocumentFolderList role="employee" /> },

      // ── HR & People V1 (Shared; pages load only when opened) ─────────
      ...hrRoutes('employee'),

      // ── Help & Support ──
      { path: 'support', element: <MySupportTickets /> },
    ],
  },

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // MANAGER ROUTES
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    path: '/manager',
    element: (
      <ProtectedRoute allowedRole="manager">
        <ManagerLayout />
      </ProtectedRoute>
    ),
    children: [
      // ── Sales & Marketing ──────────────────────────────────────────────
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <ManagerDashboard /> },
      { path: 'enquiries', element: <ManagerEnquiries /> },
      { path: 'enquiries/all', element: <ManagerEnquiryAllList /> },
      { path: 'enquiries/:id', element: <ManagerEnquiryDetail /> },
      { path: 'quotations', element: <ManagerQuotations /> },
      { path: 'quotation-data', element: <ManagerQuotationDataList /> },
      { path: 'quotations/:id', element: <ManagerQuotationDetail /> },
      { path: 'quotations/:id/external', element: <ManagerQuotationExternalDetail /> },
      { path: 'print-preview/:type/:id', element: <DocumentPreviewPage /> },
      { path: 'customers', element: <ManagerCustomers /> },
      { path: 'customers/list', element: <ManagerCustomerList /> },
      { path: 'customers/new', element: <ManagerAddCustomer /> },
      { path: 'customers/:id', element: <ManagerCustomerDetail /> },
      { path: 'notifications/send', element: <SendNotification /> },
      { path: 'order-acknowledgements', element: <ManagerOAList /> },
      { path: 'order-acknowledgements/new', element: <ManagerOADetail /> },
      { path: 'order-acknowledgements/:id', element: <ManagerOADetail /> },
      { path: 'orders', element: <ManagerOrders /> },
      { path: 'orders/:id', element: <ManagerOrderDetail /> },
      { path: 'proforma-invoice', element: <ManagerProformaInvoice /> },
      { path: 'proforma-invoices/:id', element: <ManagerProformaDetail /> },
      { path: 'permissions', element: <PermissionsManager /> },
      { path: 'reports/visit-reports', element: <ManagerVisitReportLanding /> },
      { path: 'reports/visit-reports/all', element: <ManagerVisitReportFullList /> },
      { path: 'reports/visit-reports/:id', element: <ManagerVisitReportDetail /> },
      { path: 'reports/custom', element: <CustomReports role="manager" /> },

      // In manager routes (under /manager)

      // ── Products (Full Access for Manager) ─────────────────────────────────────
      { path: 'products', element: <Products role="manager" basePath="/manager/products" /> },
      { path: 'products/list', element: <ProductList role="manager" basePath="/manager/products" /> },
      { path: 'products/:id', element: <ProductDetail role="manager" basePath="/manager/products" /> },
      { path: 'products/new', element: <ProductForm role="manager" basePath="/manager/products" /> },
      { path: 'products/:id/edit', element: <ProductForm role="manager" basePath="/manager/products" /> },

      // ── Engineering (BOMs, routing, work centres, costing) ────────────
      { path: 'engineering/boms', element: <BOMList role="manager" /> },
      { path: 'engineering/boms/new', element: <BOMEditor role="manager" /> },
      { path: 'engineering/boms/:id', element: <BOMEditor role="manager" /> },
      { path: 'engineering/setup', element: <EngineeringSetup /> },

      // ── Stock ────────────────────────────────────────────────────────
      { path: 'stock', element: <StockOverview /> },
      { path: 'stock/batches', element: <Batches /> },
      { path: 'stock/entries', element: <StockEntries /> },
      { path: 'stock/locations', element: <Locations /> },

      // ── Purchase ─────────────────────────────────────────────────────
      { path: 'purchase/orders', element: <POList role="manager" /> },
      { path: 'purchase/orders/new', element: <POEditor role="manager" /> },
      { path: 'purchase/orders/:id', element: <POEditor role="manager" /> },
      { path: 'purchase/grns', element: <GRNList role="manager" /> },
      { path: 'purchase/grns/new', element: <GRNEditor role="manager" /> },
      { path: 'purchase/grns/:id', element: <GRNEditor role="manager" /> },
      { path: 'purchase/bills', element: <Bills role="manager" /> },
      { path: 'purchase/bills/:id', element: <Bills role="manager" /> },
      { path: 'purchase/debit-notes', element: <DebitNotes /> },
      { path: 'jobwork', element: <JobWorkDashboard role="manager" /> },
      { path: 'jobwork/orders', element: <JWOList role="manager" /> },
      { path: 'jobwork/orders/new', element: <JWOEditor role="manager" /> },
      { path: 'jobwork/orders/:id', element: <JWOEditor role="manager" /> },
      { path: 'jobwork/challans', element: <ChallanList role="manager" /> },
      { path: 'jobwork/challans/:id', element: <ChallanView role="manager" /> },
      { path: 'jobwork/receipts', element: <JWReceipts role="manager" /> },
      { path: 'jobwork/itc04', element: <ITC04 role="manager" /> },
      { path: 'production', element: <ProductionDashboard role="manager" /> },
      { path: 'production/work-orders', element: <WOList role="manager" /> },
      { path: 'production/work-orders/new', element: <WOEditor role="manager" /> },
      { path: 'production/work-orders/:id', element: <WOEditor role="manager" /> },
      { path: 'production/shift-log', element: <ShiftLog role="manager" /> },
      { path: 'production/yield', element: <YieldReport role="manager" /> },
      { path: 'production/planning', element: <Planning role="manager" /> },
      { path: 'production/capacity', element: <Capacity role="manager" /> },
      { path: 'quality', element: <QualityDashboard role="manager" /> },
      { path: 'quality/lots', element: <LotList role="manager" /> },
      { path: 'quality/lots/:id', element: <LotDetail role="manager" /> },
      { path: 'quality/plans', element: <PlanList role="manager" /> },
      { path: 'quality/plans/new', element: <PlanEditor role="manager" /> },
      { path: 'quality/plans/:id', element: <PlanEditor role="manager" /> },
      { path: 'quality/ncrs', element: <NCRList role="manager" /> },
      { path: 'quality/ncrs/:id', element: <NCRDetail role="manager" /> },
      { path: 'quality/certificates', element: <CertificateList role="manager" /> },
      { path: 'quality/certificates/new', element: <CertificateEditor role="manager" /> },
      { path: 'quality/certificates/:id', element: <CertificateEditor role="manager" /> },
      { path: 'quality/instruments', element: <Instruments role="manager" /> },

      // ── Logistics (Shared) ────────────────────────────────────────────
      { path: 'logistics/pending-invoices', element: <PendingInvoices role="manager" /> },
      { path: 'logistics/back-orders', element: <BackOrders role="manager" /> },
      { path: 'logistics/create-dispatch/:orderId', element: <CreateDispatch role="manager" /> },
      { path: 'logistics/back-orders/:id', element: <BackOrderDetail role="manager" /> },
      { path: 'logistics/short-supplies', element: <ShortSuppliesList role="manager" /> },
      { path: 'logistics/invoices', element: <Invoices role="manager" /> },
      { path: 'logistics/invoices/create', element: <CreateInvoice role="manager" /> },
      { path: 'logistics/invoices/:id', element: <InvoiceDetail role="manager" /> },
      { path: 'logistics/order-tracking', element: <OrderTracking role="manager" /> },
      { path: 'logistics/order/:id', element: <LogisticsOrderDetail role="manager" /> },
      { path: 'logistics/dashboard', element: <LogisticsDashboard role="manager" /> },
      { path: 'logistics/order-logistics', element: <OrderLogisticsList role="manager" /> },
      { path: 'logistics/order-logistics/:id', element: <OrderLogisticsDetail role="manager" /> },

      // ── Vendors (Shared) ──────────────────────────────────────────────
      { path: 'vendors', element: <Vendors role="manager" /> },
      { path: 'vendors/list', element: <VendorList role="manager" basePath="/manager/vendors" /> },
      { path: 'vendors/:id', element: <VendorDetail role="manager" /> },
      { path: 'vendors/:id/edit', element: <VendorEdit role="manager" /> },
      { path: 'vendors/avl', element: <AVLList role="manager" /> },
      { path: 'vendors/avl/:id', element: <AVLDetail role="manager" /> },

      // ── Documents (Shared) ────────────────────────────────────────────
      { path: 'documents', element: <DocumentsLanding role="manager" /> },
      { path: 'documents/:folderSlug', element: <DocumentFolderList role="manager" /> },

      // ── HR & People V1 (Shared; pages load only when opened) ─────────
      ...hrRoutes('manager'),

      // ── Help & Support ──
      { path: 'support', element: <MySupportTickets /> },
      { path: 'support-hub', element: <SupportOpsHub /> },
    ],
  },

  // Root and catch-all routes
  { path: '/', element: <RootRedirect /> },
  { path: '*', element: <Navigate to="/login" replace /> },
])

export default function AppRouter() {
  return <RouterProvider router={router} />
}
