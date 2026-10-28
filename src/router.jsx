// router.jsx
import { Suspense } from 'react'
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { lazyPage } from './routing/lazyPage'
import { registerRoutes } from './routing/preload'
import PageSkeleton from './components/PageSkeleton'

import Login from './pages/Login'
const ForgotPassword = lazyPage(() => import('./pages/ForgotPassword'))
const ResetPassword = lazyPage(() => import('./pages/ResetPassword'))
const SecuritySettings = lazyPage(() => import('./pages/shared/SecuritySettings'))
import EmployeeLayout from './components/EmployeeLayout'
import ManagerLayout from './components/ManagerLayout'
import financeRoutes from './pages/shared/finance/financeRoutes'
import hrRoutes from './pages/shared/hr/hrRoutes'
// Module dashboards (chart kit)
const PurchaseDashboard = lazyPage(() => import('./pages/shared/purchase/PurchaseDashboard'))
const InventoryDashboard = lazyPage(() => import('./pages/shared/inventory/InventoryDashboard'))
const VendorsDashboard = lazyPage(() => import('./pages/shared/vendors/VendorsDashboard'))
const EngineeringDashboard = lazyPage(() => import('./pages/shared/engineering/EngineeringDashboard'))
const ProjectsDashboard = lazyPage(() => import('./pages/manager/projects/ProjectsDashboard'))
const MRPDashboard = lazyPage(() => import('./pages/manager/mrp/MRPDashboard'))

// Sales & Marketing imports (employee)
const Dashboard = lazyPage(() => import('./pages/employee/Dashboard'))
const Customers = lazyPage(() => import('./pages/employee/Customers'))
const CustomerList = lazyPage(() => import('./pages/employee/CustomerList'))
const AddCustomer = lazyPage(() => import('./pages/employee/AddCustomer'))
const CustomerDetail = lazyPage(() => import('./pages/employee/CustomerDetail'))
const Enquiries = lazyPage(() => import('./pages/employee/Enquiries'))
const EnquiryDetail = lazyPage(() => import('./pages/employee/EnquiryDetail'))
const Quotations = lazyPage(() => import('./pages/employee/Quotations'))
const QuotationDetail = lazyPage(() => import('./pages/employee/QuotationDetail'))
const QuotationExternalDetail = lazyPage(() => import('./pages/employee/QuotationExternalDetail'))
const OAList = lazyPage(() => import('./pages/employee/Oalist'))
const OADetail = lazyPage(() => import('./pages/employee/Oadetail'))
const Orders = lazyPage(() => import('./pages/employee/Orders'))
const OrderDetail = lazyPage(() => import('./pages/employee/OrderDetail'))
const ProformaInvoice = lazyPage(() => import('./pages/employee/ProformaInvoice'))
const ProformaDetail = lazyPage(() => import('./pages/employee/ProformaDetail'))
const NotificationsPage = lazyPage(() => import('./pages/employee/NotificationsPage'))
const NotificationDetail = lazyPage(() => import('./pages/employee/NotificationDetail'))
const SendNotification = lazyPage(() => import('./pages/manager/SendNotification'))
const OrderList = lazyPage(() => import('./pages/employee/OrderList'))
const VisitReportLanding = lazyPage(() => import('./pages/employee/Visitreportlanding'))
const VisitReportFullList = lazyPage(() => import('./pages/employee/VisitReportFullList'))
const VisitReportDetail = lazyPage(() => import('./pages/employee/VisitReportDetail'))
const ListEnquiry = lazyPage(() => import('./pages/employee/ListEnquiry'))

// Sales & Marketing imports (manager)
const ManagerDashboard = lazyPage(() => import('./pages/manager/ManagerDashboard'))
const ManagerCustomers = lazyPage(() => import('./pages/manager/ManagerCustomers'))
const ManagerCustomerList = lazyPage(() => import('./pages/manager/ManagerCustomerList'))
const ManagerAddCustomer = lazyPage(() => import('./pages/manager/ManagerAddCustomer'))
const ManagerCustomerDetail = lazyPage(() => import('./pages/manager/ManagerCustomerDetail'))
const ManagerEnquiries = lazyPage(() => import('./pages/manager/ManagerEnquiries'))
const ManagerEnquiryAllList = lazyPage(() => import('./pages/manager/ManagerEnquiryAllList'))
const ManagerEnquiryDetail = lazyPage(() => import('./pages/manager/ManagerEnquiryDetail'))
const ManagerQuotations = lazyPage(() => import('./pages/manager/ManagerQuotations'))
const ManagerQuotationDetail = lazyPage(() => import('./pages/manager/ManagerQuotationDetail'))
const ManagerOADetail = lazyPage(() => import('./pages/manager/ManagerOadetail'))
const ManagerOAList = lazyPage(() => import('./pages/manager/Manageroalist'))
const ManagerOrders = lazyPage(() => import('./pages/manager/ManagerOrders'))
const ManagerProformaDetail = lazyPage(() => import('./pages/manager/Managerproformadetail'))
const ManagerProformaInvoice = lazyPage(() => import('./pages/manager/Managerproformainvoice'))
const ManagerOrderDetail = lazyPage(() => import('./pages/manager/Managerorderdetail'))
const PermissionsManager = lazyPage(() => import('./pages/manager/PermissionsManager'))
const CrmLink = lazyPage(() => import('./pages/manager/CrmLink'))
const ManagerQuotationDataList = lazyPage(() => import('./pages/manager/ManagerQuotationDataList'))
const ManagerQuotationExternalDetail = lazyPage(() => import('./pages/manager/ManagerQuotationExternalDetail'))
const ManagerVisitReportLanding = lazyPage(() => import('./pages/manager/Managervisitreportlanding'))
const ManagerVisitReportFullList = lazyPage(() => import('./pages/manager/Managervisitreportfulllist'))
const ManagerVisitReportDetail = lazyPage(() => import('./pages/manager/Managervisitreportdetail'))

// Shared imports - LOGISTICS MODULE (same for both roles)
const CustomReports = lazyPage(() => import('./pages/shared/CustomReports'))
const PendingInvoices = lazyPage(() => import('./pages/shared/logistics/Pendinginvoices'))
const CreateDispatch = lazyPage(() => import('./pages/shared/logistics/CreateDispatch'))
const BackOrders = lazyPage(() => import('./pages/shared/logistics/BackOrders'))
const BackOrderDetail = lazyPage(() => import('./pages/shared/logistics/BackOrderDetail'))
const ShortSuppliesList = lazyPage(() => import('./pages/shared/logistics/ShortSuppliesList'))
const InvoiceDetail = lazyPage(() => import('./pages/shared/logistics/InvoiceDetail'))
const OrderTracking = lazyPage(() => import('./pages/shared/logistics/OrderTracking'))
const LogisticsOrderDetail = lazyPage(() => import('./pages/shared/logistics/LogisticsOrderDetail'))
const LogisticsDashboard = lazyPage(() => import('./pages/shared/logistics/LogisticsDashboard'))
const Invoices = lazyPage(() => import('./pages/shared/logistics/Invoices'))
const CreateInvoice = lazyPage(() => import('./pages/shared/logistics/CreateInvoice'))
const OrderLogisticsList = lazyPage(() => import('./pages/shared/logistics/OrderLogisticsList'))
const OrderLogisticsDetail = lazyPage(() => import('./pages/shared/logistics/OrderLogisticsDetail'))

// ── Products (Shared) ──────────────────────────────────────────────────────
const Products = lazyPage(() => import('./pages/shared/products/Products'))  // NEW - Dashboard view
const ProductList = lazyPage(() => import('./pages/shared/products/ProductList'))
const ProductDetail = lazyPage(() => import('./pages/shared/products/ProductDetail'))
const ProductForm = lazyPage(() => import('./pages/shared/products/ProductForm'))


// Shared imports - VENDORS
const Vendors = lazyPage(() => import('./pages/shared/vendors/Vendors'))
const VendorList = lazyPage(() => import('./pages/shared/vendors/VendorList'))
const VendorDetail = lazyPage(() => import('./pages/shared/vendors/VendorDetail'))
const VendorEdit = lazyPage(() => import('./pages/shared/vendors/VendorEdit'))
const AVLList = lazyPage(() => import('./pages/shared/vendors/AVLList'))
const AVLDetail = lazyPage(() => import('./pages/shared/vendors/AVLDetail'))


// ============================================================
// NEW: ENGINEERING MODULE IMPORTS (Shared)
// ============================================================
// import EngineeringItems from './pages/shared/engineering/EngineeringItems'
const EngineeringItemList = lazyPage(() => import('./pages/shared/engineering/EngineeringItemList'))
const EngineeringItemCreate = lazyPage(() => import('./pages/shared/engineering/EngineeringItemCreate'))
const EngineeringItemDetail = lazyPage(() => import('./pages/shared/engineering/EngineeringItemDetail'))
// import BOMs from './pages/shared/engineering/BOMs'

// Document Preview Engine import
const DocumentPreviewPage = lazyPage(() => import('./pages/documents/DocumentPreviewPage'))
const BOMList = lazyPage(() => import('./pages/shared/engineering/BOMList'))
const BOMCreate = lazyPage(() => import('./pages/shared/engineering/BOMCreate'))
const BOMDetail = lazyPage(() => import('./pages/shared/engineering/BOMDetail'))

// ============================================================
// NEW: PROJECTS MODULE IMPORTS (Manager Only)
// ============================================================
// import Projects from './pages/manager/projects/Projects'
const ProjectList = lazyPage(() => import('./pages/manager/projects/ProjectList'))
const CreateProject = lazyPage(() => import('./pages/manager/projects/CreateProject'))
const ProjectDetail = lazyPage(() => import('./pages/manager/projects/ProjectDetail'))

// ============================================================
// NEW: MRP MODULE IMPORTS (Manager Only) - Coming Soon
// ============================================================
const MRPRuns = lazyPage(() => import('./pages/manager/mrp/MRPRuns'))
const MRPRunDetail = lazyPage(() => import('./pages/manager/mrp/MRPRunDetail'))

// ============================================================
// NEW: PURCHASE MODULE IMPORTS (Shared)
// ============================================================
const IndentList = lazyPage(() => import('./pages/shared/purchase/IndentList'))
const IndentDetail = lazyPage(() => import('./pages/shared/purchase/IndentDetail'))
const IndentCreate = lazyPage(() => import('./pages/shared/purchase/IndentCreate'))
const RFQList = lazyPage(() => import('./pages/shared/purchase/RFQList'))
const RFQDetail = lazyPage(() => import('./pages/shared/purchase/RFQDetail'))
const RFQCreate = lazyPage(() => import('./pages/shared/purchase/RFQCreate'))
const POList = lazyPage(() => import('./pages/shared/purchase/POList'))
const PODetail = lazyPage(() => import('./pages/shared/purchase/PODetail'))
const POCreate = lazyPage(() => import('./pages/shared/purchase/POCreate'))
const GRNList = lazyPage(() => import('./pages/shared/purchase/GRNList'))
const GRNDetail = lazyPage(() => import('./pages/shared/purchase/GRNDetail'))
const GRNCreate = lazyPage(() => import('./pages/shared/purchase/GRNCreate'))
const PurchaseInvoiceList = lazyPage(() => import('./pages/shared/purchase/InvoiceList'))
const PurchaseInvoiceDetail = lazyPage(() => import('./pages/shared/purchase/InvoiceDetail'))
const PurchaseInvoiceCreate = lazyPage(() => import('./pages/shared/purchase/InvoiceCreate'))

// ============================================================
// NEW: INVENTORY MODULE IMPORTS (Shared)
// ============================================================
const StockList = lazyPage(() => import('./pages/shared/inventory/StockList'))
const StockLedger = lazyPage(() => import('./pages/shared/inventory/StockLedger'))
const IssueSlips = lazyPage(() => import('./pages/shared/inventory/IssueSlips'))
const IssueSlipDetail = lazyPage(() => import('./pages/shared/inventory/IssueSlipDetail'))
const IssueSlipCreate = lazyPage(() => import('./pages/shared/inventory/IssueSlipCreate'))
const Reservations = lazyPage(() => import('./pages/shared/inventory/Reservations'))
const ReservationDetail = lazyPage(() => import('./pages/shared/inventory/ReservationDetail'))
const ReservationCreate = lazyPage(() => import('./pages/shared/inventory/ReservationCreate'))
const WarehouseList = lazyPage(() => import('./pages/shared/inventory/WarehouseList'))
const WarehouseDetail = lazyPage(() => import('./pages/shared/inventory/WarehouseDetail'))
const WarehouseCreate = lazyPage(() => import('./pages/shared/inventory/WarehouseCreate'))
const ItemMasterList = lazyPage(() => import('./pages/shared/inventory/ItemMasterList'))
const ItemMasterDetail = lazyPage(() => import('./pages/shared/inventory/ItemMasterDetail'))
const ItemMasterCreate = lazyPage(() => import('./pages/shared/inventory/ItemMasterCreate'))
const BarcodeScanner = lazyPage(() => import('./pages/shared/inventory/BarcodeScanner'))

// ============================================================
// NEW: PRODUCTION MODULE IMPORTS (Shared)
// ============================================================
const ProductionDashboard = lazyPage(() => import('./pages/shared/production/ProductionDashboard'))
const ProductionOrders = lazyPage(() => import('./pages/shared/production/ProductionOrders'))
const ProductionOrderDetail = lazyPage(() => import('./pages/shared/production/ProductionOrderDetail'))
const RoutingTemplates = lazyPage(() => import('./pages/shared/production/RoutingTemplates'))
const ShopFloorBoard = lazyPage(() => import('./pages/shared/production/ShopFloorBoard'))
const MyTasks = lazyPage(() => import('./pages/shared/production/MyTasks'))

// ============================================================
// DOCUMENTS MODULE IMPORTS (Shared)
// ============================================================
const DocumentsLanding = lazyPage(() => import('./pages/shared/documents/DocumentsLanding'))
const DocumentFolderList = lazyPage(() => import('./pages/shared/documents/DocumentFolderList'))

// ============================================================
// NEW: QC MODULE IMPORTS (Shared)
// ============================================================
const Inspections = lazyPage(() => import('./pages/shared/qc/Inspections'))
const InspectionDetail = lazyPage(() => import('./pages/shared/qc/InspectionDetail'))
const NCRList = lazyPage(() => import('./pages/shared/qc/NCRList'))
const NCRDetail = lazyPage(() => import('./pages/shared/qc/NCRDetail'))
const InspectionPlanList = lazyPage(() => import('./pages/shared/qc/InspectionPlanList'))
const InspectionPlanForm = lazyPage(() => import('./pages/shared/qc/InspectionPlanForm'))
const QCAnalytics = lazyPage(() => import('./pages/shared/qc/QCAnalytics'))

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
      { path: 'quotation-data', element: <ManagerQuotationDataList role="employee" /> },   // the full list (pages/employee/QuotationDataList.jsx was a detail-page copy that needed an id)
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
      { path: 'engineering/dashboard', element: <EngineeringDashboard role="employee" /> },
      { path: 'engineering/items/list', element: <EngineeringItemList role="employee" /> },
      { path: 'engineering/items/new', element: <Navigate to="../list" relative="path" replace /> },
      { path: 'engineering/items/:id', element: <EngineeringItemDetail role="employee" /> },
      { path: 'engineering/boms', element: <Navigate to="list" replace /> },
      { path: 'engineering/boms/list', element: <BOMList role="employee" /> },
      { path: 'engineering/boms/new', element: <Navigate to="../list" relative="path" replace /> },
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
      { path: 'vendors/dashboard', element: <VendorsDashboard role="employee" /> },
      { path: 'vendors', element: <Vendors role="employee" /> },
      { path: 'vendors/list', element: <VendorList role="employee" basePath="/employee/vendors" /> },
      { path: 'vendors/:id', element: <VendorDetail role="employee" /> },
      { path: 'vendors/:id/edit', element: <VendorEdit role="employee" /> },
      { path: 'vendors/avl', element: <AVLList role="employee" /> },
      { path: 'vendors/avl/:id', element: <AVLDetail role="employee" /> },

      // ── Purchase (Coming Soon) ────────────────────────────────────────
      { path: 'purchase/dashboard', element: <PurchaseDashboard role="employee" /> },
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
      { path: 'inventory/dashboard', element: <InventoryDashboard role="employee" /> },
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

      // ── HR & People (V1) ─────────────────────────────────────────────
      ...hrRoutes('employee'),

      // ── My account: two-step sign-in, password ──────────────────────
      { path: 'security', element: <SecuritySettings role="employee" /> },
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
      { path: 'crm-link', element: <CrmLink /> },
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
      { path: 'projects/dashboard', element: <ProjectsDashboard /> },
      { path: 'projects/list', element: <ProjectList /> },
      { path: 'projects/new', element: <CreateProject /> },
      { path: 'projects/:id', element: <ProjectDetail /> },

      // ── MRP (Manager Only - Coming Soon) ──────────────────────────────
      { path: 'mrp/dashboard', element: <MRPDashboard /> },
      { path: 'mrp/runs', element: <MRPRuns /> },
      { path: 'mrp/runs/:id', element: <MRPRunDetail /> },

      // ── Engineering (Full Access - Create/Approve) ────────────────────
      { path: 'engineering/items', element: <Navigate to="list" replace /> },
      { path: 'engineering/dashboard', element: <EngineeringDashboard role="manager" /> },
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
      { path: 'vendors/dashboard', element: <VendorsDashboard role="manager" /> },
      { path: 'vendors', element: <Vendors role="manager" /> },
      { path: 'vendors/list', element: <VendorList role="manager" basePath="/manager/vendors" /> },
      { path: 'vendors/:id', element: <VendorDetail role="manager" /> },
      { path: 'vendors/:id/edit', element: <VendorEdit role="manager" /> },
      { path: 'vendors/avl', element: <AVLList role="manager" /> },
      { path: 'vendors/avl/:id', element: <AVLDetail role="manager" /> },

      // ── Purchase (Coming Soon) ────────────────────────────────────────
      { path: 'purchase/dashboard', element: <PurchaseDashboard role="manager" /> },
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
      { path: 'inventory/dashboard', element: <InventoryDashboard role="manager" /> },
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

      // ── HR & People (V1) ─────────────────────────────────────────────
      ...hrRoutes('manager'),

      // ── My account: two-step sign-in, password, team's two-step status ──
      { path: 'security', element: <SecuritySettings role="manager" /> },
    ],
  },

  // Root and catch-all routes
  { path: '/', element: <RootRedirect /> },
  // An unknown address sends a signed-in person to their dashboard (it used to show the login page, which looked like a sign-out)
  { path: '*', element: <RootRedirect /> },
])

registerRoutes(router.routes)   // lets the sidebar preload a page's code on hover

export default function AppRouter() {
  return (
    <Suspense fallback={<div style={{ padding: 24 }}><PageSkeleton /></div>}>
      <RouterProvider router={router} />
    </Suspense>
  )
}