// router.jsx
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'

import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import EmployeeLayout from './components/EmployeeLayout'
import ManagerLayout from './components/ManagerLayout'
import financeRoutes from './pages/shared/finance/financeRoutes'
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


// ============================================================
// NEW: ENGINEERING MODULE IMPORTS (Shared)
// ============================================================
// import EngineeringItems from './pages/shared/engineering/EngineeringItems'
import EngineeringItemList from './pages/shared/engineering/EngineeringItemList'
import EngineeringItemCreate from './pages/shared/engineering/EngineeringItemCreate'
import EngineeringItemDetail from './pages/shared/engineering/EngineeringItemDetail'
// import BOMs from './pages/shared/engineering/BOMs'

// Document Preview Engine import
import DocumentPreviewPage from './pages/documents/DocumentPreviewPage'
import BOMList from './pages/shared/engineering/BOMList'
import BOMCreate from './pages/shared/engineering/BOMCreate'
import BOMDetail from './pages/shared/engineering/BOMDetail'

// ============================================================
// NEW: PROJECTS MODULE IMPORTS (Manager Only)
// ============================================================
// import Projects from './pages/manager/projects/Projects'
import ProjectList from './pages/manager/projects/ProjectList'
import CreateProject from './pages/manager/projects/CreateProject'
import ProjectDetail from './pages/manager/projects/ProjectDetail'

// ============================================================
// NEW: MRP MODULE IMPORTS (Manager Only) - Coming Soon
// ============================================================
import MRPRuns from './pages/manager/mrp/MRPRuns'
import MRPRunDetail from './pages/manager/mrp/MRPRunDetail'

// ============================================================
// NEW: PURCHASE MODULE IMPORTS (Shared)
// ============================================================
import IndentList from './pages/shared/purchase/IndentList'
import IndentDetail from './pages/shared/purchase/IndentDetail'
import IndentCreate from './pages/shared/purchase/IndentCreate'
import RFQList from './pages/shared/purchase/RFQList'
import RFQDetail from './pages/shared/purchase/RFQDetail'
import RFQCreate from './pages/shared/purchase/RFQCreate'
import POList from './pages/shared/purchase/POList'
import PODetail from './pages/shared/purchase/PODetail'
import POCreate from './pages/shared/purchase/POCreate'
import GRNList from './pages/shared/purchase/GRNList'
import GRNDetail from './pages/shared/purchase/GRNDetail'
import GRNCreate from './pages/shared/purchase/GRNCreate'
import PurchaseInvoiceList from './pages/shared/purchase/InvoiceList'
import PurchaseInvoiceDetail from './pages/shared/purchase/InvoiceDetail'
import PurchaseInvoiceCreate from './pages/shared/purchase/InvoiceCreate'

// ============================================================
// NEW: INVENTORY MODULE IMPORTS (Shared)
// ============================================================
import StockList from './pages/shared/inventory/StockList'
import StockLedger from './pages/shared/inventory/StockLedger'
import IssueSlips from './pages/shared/inventory/IssueSlips'
import IssueSlipDetail from './pages/shared/inventory/IssueSlipDetail'
import IssueSlipCreate from './pages/shared/inventory/IssueSlipCreate'
import Reservations from './pages/shared/inventory/Reservations'
import ReservationDetail from './pages/shared/inventory/ReservationDetail'
import ReservationCreate from './pages/shared/inventory/ReservationCreate'
import WarehouseList from './pages/shared/inventory/WarehouseList'
import WarehouseDetail from './pages/shared/inventory/WarehouseDetail'
import WarehouseCreate from './pages/shared/inventory/WarehouseCreate'
import ItemMasterList from './pages/shared/inventory/ItemMasterList'
import ItemMasterDetail from './pages/shared/inventory/ItemMasterDetail'
import ItemMasterCreate from './pages/shared/inventory/ItemMasterCreate'
import BarcodeScanner from './pages/shared/inventory/BarcodeScanner'

// ============================================================
// NEW: PRODUCTION MODULE IMPORTS (Shared)
// ============================================================
import ProductionDashboard from './pages/shared/production/ProductionDashboard'
import ProductionOrders from './pages/shared/production/ProductionOrders'
import ProductionOrderDetail from './pages/shared/production/ProductionOrderDetail'
import RoutingTemplates from './pages/shared/production/RoutingTemplates'
import ShopFloorBoard from './pages/shared/production/ShopFloorBoard'
import MyTasks from './pages/shared/production/MyTasks'

// ============================================================
// DOCUMENTS MODULE IMPORTS (Shared)
// ============================================================
import DocumentsLanding from './pages/shared/documents/DocumentsLanding'
import DocumentFolderList from './pages/shared/documents/DocumentFolderList'

// ============================================================
// NEW: QC MODULE IMPORTS (Shared)
// ============================================================
import Inspections from './pages/shared/qc/Inspections'
import InspectionDetail from './pages/shared/qc/InspectionDetail'
import NCRList from './pages/shared/qc/NCRList'
import NCRDetail from './pages/shared/qc/NCRDetail'
import InspectionPlanList from './pages/shared/qc/InspectionPlanList'
import InspectionPlanForm from './pages/shared/qc/InspectionPlanForm'
import QCAnalytics from './pages/shared/qc/QCAnalytics'

// ============================================================
// NEW: FIELD SERVICE MODULE IMPORTS (Shared)
// ============================================================
import ServiceDashboard from './pages/shared/field_service/ServiceDashboard'
import ServiceContractsList from './pages/shared/field_service/ServiceContractsList'
import ServiceContractDetail from './pages/shared/field_service/ServiceContractDetail'
import ServiceTicketsList from './pages/shared/field_service/ServiceTicketsList'
import ServiceTicketDetail from './pages/shared/field_service/ServiceTicketDetail'
import ServiceVisitsList from './pages/shared/field_service/ServiceVisitsList'
import ServiceVisitDetail from './pages/shared/field_service/ServiceVisitDetail'
import ServiceVisitCreate from './pages/shared/field_service/ServiceVisitCreate'
import EngineerList from './pages/shared/field_service/EngineerList'
import EngineerDetail from './pages/shared/field_service/EngineerDetail'
import ServiceProfitability from './pages/shared/field_service/ServiceProfitability'
import ServiceDocsControl from './pages/shared/field_service/ServiceDocsControl'
import OpenSitesList from './pages/shared/field_service/OpenSitesList'
import OpenSiteDetail from './pages/shared/field_service/OpenSiteDetail'
import ServiceEnquiryList from './pages/shared/field_service/ServiceEnquiryList'
import ServiceEnquiryDetail from './pages/shared/field_service/ServiceEnquiryDetail'
import ServiceQuotationList from './pages/shared/field_service/ServiceQuotationList'
import ServiceQuotationDetail from './pages/shared/field_service/ServiceQuotationDetail'
import ServiceOAList from './pages/shared/field_service/ServiceOAList'
import ServiceOADetail from './pages/shared/field_service/ServiceOADetail'
import ServiceInvoiceList from './pages/shared/field_service/ServiceInvoiceList'
import ServiceInvoiceCreate from './pages/shared/field_service/ServiceInvoiceCreate'
import ServiceInvoiceDetail from './pages/shared/field_service/ServiceInvoiceDetail'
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


      // ── Engineering (View Only) ──────────────────────────────────────
      { path: 'engineering/items', element: <Navigate to="list" replace /> },
      { path: 'engineering/items/list', element: <EngineeringItemList role="employee" /> },
      { path: 'engineering/items/new', element: <Navigate to="../list" replace /> },
      { path: 'engineering/items/:id', element: <EngineeringItemDetail role="employee" /> },
      { path: 'engineering/boms', element: <Navigate to="list" replace /> },
      { path: 'engineering/boms/list', element: <BOMList role="employee" /> },
      { path: 'engineering/boms/new', element: <Navigate to="../list" replace /> },
      { path: 'engineering/boms/:id', element: <BOMDetail role="employee" /> },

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

      // ── Purchase (Coming Soon) ────────────────────────────────────────
      { path: 'purchase/indents', element: <IndentList role="employee" /> },
      { path: 'purchase/indents/new', element: <IndentCreate role="employee" /> },
      { path: 'purchase/indents/:id', element: <IndentDetail role="employee" /> },
      { path: 'purchase/rfqs', element: <RFQList role="employee" /> },
      { path: 'purchase/rfqs/new', element: <RFQCreate role="employee" /> },
      { path: 'purchase/rfqs/:id', element: <RFQDetail role="employee" /> },
      { path: 'purchase/purchase-orders', element: <POList role="employee" /> },
      { path: 'purchase/purchase-orders/new', element: <POCreate role="employee" /> },
      { path: 'purchase/purchase-orders/:id', element: <PODetail role="employee" /> },
      { path: 'purchase/grns', element: <GRNList role="employee" /> },
      { path: 'purchase/grns/:id', element: <GRNDetail role="employee" /> },
      { path: 'purchase/grns/new', element: <GRNCreate role="employee" /> },
      { path: 'purchase/invoices', element: <PurchaseInvoiceList role="employee" /> },
      { path: 'purchase/invoices/new', element: <PurchaseInvoiceCreate role="employee" /> },
      { path: 'purchase/invoices/:id', element: <PurchaseInvoiceDetail role="employee" /> },

      // ── Inventory (Coming Soon) ───────────────────────────────────────
      { path: 'inventory/stock', element: <StockList role="employee" /> },
      { path: 'inventory/ledger', element: <StockLedger role="employee" /> },
      { path: 'inventory/issue-slips', element: <IssueSlips role="employee" /> },
      { path: 'inventory/issue-slips/new', element: <IssueSlipCreate role="employee" /> },
      { path: 'inventory/issue-slips/:id', element: <IssueSlipDetail role="employee" /> },
      { path: 'inventory/reservations', element: <Reservations role="employee" /> },
      { path: 'inventory/reservations/new', element: <ReservationCreate role="employee" /> },
      { path: 'inventory/reservations/:id', element: <ReservationDetail role="employee" /> },
      { path: 'inventory/warehouses', element: <WarehouseList role="employee" /> },
      { path: 'inventory/warehouses/new', element: <WarehouseCreate role="employee" /> },
      { path: 'inventory/warehouses/:id', element: <WarehouseDetail role="employee" /> },
      { path: 'inventory/items', element: <ItemMasterList role="employee" /> },
      { path: 'inventory/items/new', element: <ItemMasterCreate role="employee" /> },
      { path: 'inventory/items/:id', element: <ItemMasterDetail role="employee" /> },
      { path: 'inventory/barcodes', element: <BarcodeScanner role="employee" /> },

      // ── Production ────────────────────────────────────────────────────
      { path: 'production/my-tasks', element: <MyTasks role="employee" /> },
      { path: 'production/shop-floor', element: <ShopFloorBoard role="employee" /> },
      { path: 'production/orders', element: <ProductionOrders role="employee" /> },
      { path: 'production/orders/:id', element: <ProductionOrderDetail role="employee" /> },

      // ── Documents (Shared) ────────────────────────────────────────────
      { path: 'documents', element: <DocumentsLanding role="employee" /> },
      { path: 'documents/:folderSlug', element: <DocumentFolderList role="employee" /> },

      // ── QC (Shared) ───────────────────────────────────────────────────
      { path: 'qc', element: <Navigate to="inspections" replace /> },
      { path: 'qc/inspections', element: <Inspections role="employee" /> },
      { path: 'qc/inspections/:id', element: <InspectionDetail role="employee" /> },
      { path: 'qc/ncrs', element: <NCRList role="employee" /> },
      { path: 'qc/ncrs/:id', element: <NCRDetail role="employee" /> },

      // ── Field Service (Employee) ─────────────────────────────────────
      { path: 'field-service/enquiries', element: <ServiceEnquiryList role="employee" /> },
      { path: 'field-service/enquiries/:id', element: <ServiceEnquiryDetail role="employee" /> },
      { path: 'field-service/quotations', element: <ServiceQuotationList role="employee" /> },
      { path: 'field-service/quotations/:id', element: <ServiceQuotationDetail role="employee" /> },
      { path: 'field-service/soa', element: <ServiceOAList role="employee" /> },
      { path: 'field-service/soa/:id', element: <ServiceOADetail role="employee" /> },
      { path: 'field-service/invoices', element: <ServiceInvoiceList role="employee" /> },
      { path: 'field-service/invoices/new', element: <ServiceInvoiceCreate role="employee" /> },
      { path: 'field-service/invoices/:id', element: <ServiceInvoiceDetail role="employee" /> },
      { path: 'field-service/tickets', element: <ServiceTicketsList role="employee" /> },
      { path: 'field-service/tickets/:id', element: <ServiceTicketDetail role="employee" /> },
      { path: 'field-service/visits', element: <ServiceVisitsList role="employee" /> },
      { path: 'field-service/visits/new', element: <ServiceVisitCreate role="employee" /> },
      { path: 'field-service/visits/:id', element: <ServiceVisitDetail role="employee" /> },
      { path: 'field-service/contracts', element: <ServiceContractsList role="employee" /> },
      { path: 'field-service/contracts/:id', element: <ServiceContractDetail role="employee" /> },
      { path: 'field-service/open-sites', element: <OpenSitesList role="employee" /> },
      { path: 'field-service/open-sites/:id', element: <OpenSiteDetail role="employee" /> },
      { path: 'field-service/engineers/:id', element: <EngineerDetail role="employee" /> },
      { path: 'field-service/documents', element: <ServiceDocsControl role="employee" /> },

      // ── Finance & Accounts (Shared) ──────────────────────────────────
      ...financeRoutes('employee'),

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

      // ── PROJECTS (Manager Only) ──────────────────────────────────────
      // { path: 'projects', element: <Projects /> },
      { path: 'projects/list', element: <ProjectList /> },
      { path: 'projects/new', element: <CreateProject /> },
      { path: 'projects/:id', element: <ProjectDetail /> },

      // ── MRP (Manager Only - Coming Soon) ──────────────────────────────
      { path: 'mrp/runs', element: <MRPRuns /> },
      { path: 'mrp/runs/:id', element: <MRPRunDetail /> },

      // ── Engineering (Full Access - Create/Approve) ────────────────────
      { path: 'engineering/items', element: <Navigate to="list" replace /> },
      { path: 'engineering/items/list', element: <EngineeringItemList role="manager" /> },
      { path: 'engineering/items/new', element: <EngineeringItemCreate role="manager" /> },
      { path: 'engineering/items/:id', element: <EngineeringItemDetail role="manager" /> },

      { path: 'engineering/boms', element: <Navigate to="list" replace /> },
      { path: 'engineering/boms/list', element: <BOMList role="manager" /> },
      { path: 'engineering/boms/new', element: <BOMCreate role="manager" /> },
      { path: 'engineering/boms/:id', element: <BOMDetail role="manager" /> },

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

      // ── Purchase (Coming Soon) ────────────────────────────────────────
      { path: 'purchase/indents', element: <IndentList role="manager" /> },
      { path: 'purchase/indents/new', element: <IndentCreate role="manager" /> },
      { path: 'purchase/indents/:id', element: <IndentDetail role="manager" /> },
      { path: 'purchase/rfqs', element: <RFQList role="manager" /> },
      { path: 'purchase/rfqs/new', element: <RFQCreate role="manager" /> },
      { path: 'purchase/rfqs/:id', element: <RFQDetail role="manager" /> },
      { path: 'purchase/purchase-orders', element: <POList role="manager" /> },
      { path: 'purchase/purchase-orders/new', element: <POCreate role="manager" /> },
      { path: 'purchase/purchase-orders/:id', element: <PODetail role="manager" /> },
      { path: 'purchase/grns', element: <GRNList role="manager" /> },
      { path: 'purchase/grns/:id', element: <GRNDetail role="manager" /> },
      { path: 'purchase/grns/new', element: <GRNCreate role="manager" /> },
      { path: 'purchase/invoices', element: <PurchaseInvoiceList role="manager" /> },
      { path: 'purchase/invoices/new', element: <PurchaseInvoiceCreate role="manager" /> },
      { path: 'purchase/invoices/:id', element: <PurchaseInvoiceDetail role="manager" /> },

      // ── Inventory (Coming Soon) ───────────────────────────────────────
      { path: 'inventory/stock', element: <StockList role="manager" /> },
      { path: 'inventory/ledger', element: <StockLedger role="manager" /> },
      { path: 'inventory/issue-slips', element: <IssueSlips role="manager" /> },
      { path: 'inventory/issue-slips/new', element: <IssueSlipCreate role="manager" /> },
      { path: 'inventory/issue-slips/:id', element: <IssueSlipDetail role="manager" /> },
      { path: 'inventory/reservations', element: <Reservations role="manager" /> },
      { path: 'inventory/reservations/new', element: <ReservationCreate role="manager" /> },
      { path: 'inventory/reservations/:id', element: <ReservationDetail role="manager" /> },
      { path: 'inventory/warehouses', element: <WarehouseList role="manager" /> },
      { path: 'inventory/warehouses/new', element: <WarehouseCreate role="manager" /> },
      { path: 'inventory/warehouses/:id', element: <WarehouseDetail role="manager" /> },
      { path: 'inventory/items', element: <ItemMasterList role="manager" /> },
      { path: 'inventory/items/new', element: <ItemMasterCreate role="manager" /> },
      { path: 'inventory/items/:id', element: <ItemMasterDetail role="manager" /> },
      { path: 'inventory/barcodes', element: <BarcodeScanner role="manager" /> },

      // ── Production (Full Access) ──────────────────────────────────────
      { path: 'production/dashboard', element: <ProductionDashboard role="manager" /> },
      { path: 'production/orders', element: <ProductionOrders role="manager" /> },
      { path: 'production/orders/:id', element: <ProductionOrderDetail role="manager" /> },
      { path: 'production/routings', element: <RoutingTemplates role="manager" /> },
      { path: 'production/shop-floor', element: <ShopFloorBoard role="manager" /> },
      { path: 'production/my-tasks', element: <MyTasks role="manager" /> },


      // ── Documents (Shared) ────────────────────────────────────────────
      { path: 'documents', element: <DocumentsLanding role="manager" /> },
      { path: 'documents/:folderSlug', element: <DocumentFolderList role="manager" /> },

      // ── QC (Full Access for Manager) ──────────────────────────────────
      { path: 'qc', element: <Navigate to="inspections" replace /> },
      { path: 'qc/inspections', element: <Inspections role="manager" /> },
      { path: 'qc/inspections/:id', element: <InspectionDetail role="manager" /> },
      { path: 'qc/ncrs', element: <NCRList role="manager" /> },
      { path: 'qc/ncrs/:id', element: <NCRDetail role="manager" /> },
      { path: 'qc/plans', element: <InspectionPlanList role="manager" /> },
      { path: 'qc/plans/new', element: <InspectionPlanForm role="manager" /> },
      { path: 'qc/plans/:id', element: <InspectionPlanForm role="manager" /> },
      { path: 'qc/analytics', element: <QCAnalytics role="manager" /> },

      // ── Field Service (Manager) ──────────────────────────────────────
      { path: 'field-service/dashboard', element: <ServiceDashboard role="manager" /> },
      { path: 'field-service/enquiries', element: <ServiceEnquiryList role="manager" /> },
      { path: 'field-service/enquiries/:id', element: <ServiceEnquiryDetail role="manager" /> },
      { path: 'field-service/quotations', element: <ServiceQuotationList role="manager" /> },
      { path: 'field-service/quotations/:id', element: <ServiceQuotationDetail role="manager" /> },
      { path: 'field-service/soa', element: <ServiceOAList role="manager" /> },
      { path: 'field-service/soa/:id', element: <ServiceOADetail role="manager" /> },
      { path: 'field-service/invoices', element: <ServiceInvoiceList role="manager" /> },
      { path: 'field-service/invoices/new', element: <ServiceInvoiceCreate role="manager" /> },
      { path: 'field-service/invoices/:id', element: <ServiceInvoiceDetail role="manager" /> },
      { path: 'field-service/tickets', element: <ServiceTicketsList role="manager" /> },
      { path: 'field-service/tickets/:id', element: <ServiceTicketDetail role="manager" /> },
      { path: 'field-service/visits', element: <ServiceVisitsList role="manager" /> },
      { path: 'field-service/visits/new', element: <ServiceVisitCreate role="manager" /> },
      { path: 'field-service/visits/:id', element: <ServiceVisitDetail role="manager" /> },
      { path: 'field-service/contracts', element: <ServiceContractsList role="manager" /> },
      { path: 'field-service/contracts/:id', element: <ServiceContractDetail role="manager" /> },
      { path: 'field-service/open-sites', element: <OpenSitesList role="manager" /> },
      { path: 'field-service/open-sites/:id', element: <OpenSiteDetail role="manager" /> },
      { path: 'field-service/engineers', element: <EngineerList role="manager" /> },
      { path: 'field-service/engineers/:id', element: <EngineerDetail role="manager" /> },
      { path: 'field-service/profitability', element: <ServiceProfitability role="manager" /> },
      { path: 'field-service/documents', element: <ServiceDocsControl role="manager" /> },

      // ── Finance & Accounts (Shared) ──────────────────────────────────
      ...financeRoutes('manager'),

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