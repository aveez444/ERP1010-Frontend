import { useState, useEffect } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import apoCorpLogo from '../../assets/apoCorp-logo.png'
import { buildFinanceNav } from '../../pages/shared/finance/financeNav'
import { loadAccess } from '../../pages/shared/finance/financeCore'
import { buildHrNav } from '../../pages/shared/hr/hrNav'
import { hrNavState, loadHrMe } from '../../pages/shared/hr/hrSession'
import { preloadPath } from '../../routing/preload'
import ErpCommandPalette from '../erp/ErpCommandPalette'

/* ─────────────────────────────────────────────
   SVG ICONS
───────────────────────────────────────────── */
const Icons = {
  dashboard: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  customers: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" strokeLinecap="round" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" />
    </svg>
  ),
  enquiries: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  quotations: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" /><line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  ),
  products: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="3" y1="6" x2="21" y2="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 10a4 4 0 0 1-8 0" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="14" r="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  orderAck: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M9 11l3 3L22 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  orders: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  ),
  invoice: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="14 2 14 8 20 8" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="16" y1="13" x2="8" y2="13" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="16" y1="17" x2="8" y2="17" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="10 9 9 9 8 9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  proforma: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  ),
  reports: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M18 20V10M12 20V4M6 20v-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  crmLink: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  ),
  permissions: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" strokeLinecap="round" />
    </svg>
  ),
  outboundFulfilment: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  backOrder: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="12" y1="22.08" x2="12" y2="12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  orderTracking: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 8v4l3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  orderLogistics: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="12" y1="22.08" x2="12" y2="12" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 8v4l3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  vendors: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="9 22 9 12 15 12 15 22" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  // Engineering Icons
  engineering: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M12 2L2 7l10 5 10-5-10-5z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 17l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  bom: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3" y="3" width="7" height="7" rx="1" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="14" y="3" width="7" height="7" rx="1" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="3" y="14" width="7" height="7" rx="1" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="14" y="14" width="7" height="7" rx="1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  // Projects Icons
  projects: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  // Purchase Icons
  purchase: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="3" y1="6" x2="21" y2="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 10a4 4 0 0 1-8 0" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  // Inventory Icons
  inventory: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M4 4h16v16H4z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 8h8v8H8z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  barcode: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M3 5v14M7 5v14M11 5v14M15 5v14M17 5v14M21 5v14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  // QC Icons
  quality: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M12 2L2 7l10 5 10-5-10-5z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 17l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  // MRP Icon
  mrp: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M12 2L2 7l10 5 10-5-10-5z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 17l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  // Production Icon
  production: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M19.43 12.98A7.97 7.97 0 0 0 19.5 12c0-.34-.02-.67-.07-1l2.11-1.65a.5.5 0 0 0 .12-.64l-2-3.46a.5.5 0 0 0-.61-.22l-2.49 1a7.98 7.98 0 0 0-1.73-1l-1-2.65A.5.5 0 0 0 13.35 2h-4a.5.5 0 0 0-.48.38l-1 2.65c-.63.26-1.22.6-1.74 1l-2.48-1a.5.5 0 0 0-.62.22l-2 3.46a.5.5 0 0 0 .12.64L3.27 11c-.05.33-.07.66-.07 1 0 .34.02.67.07 1l-2.11 1.65a.5.5 0 0 0-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.11.74 1.74 1l1 2.65c.08.22.29.38.52.38h4c.23 0 .44-.16.52-.38l1-2.65c.62-.26 1.21-.6 1.73-1l2.49 1c.22.08.49 0 .61-.22l2-3.46a.5.5 0 0 0-.12-.64l-2.11-1.65zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),

  // Documents Icons
  documents: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  folder: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  fieldService: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
}

/* ─────────────────────────────────────────────
   NAV STRUCTURE
   Each top-level entry is a MODULE (has `children` which are nav items).
   Nav items themselves can also have `children` (sub-dropdown).
───────────────────────────────────────────── */

const buildNavModules = (role, hrMe) => {
  const r = role === 'manager' ? 'manager' : 'employee'

  const salesAndMarketing = {
    moduleLabel: 'Sales & Marketing',
    items: [
      { label: 'Dashboard', path: `/${r}/dashboard`, icon: Icons.dashboard },
      { label: 'Customers', path: `/${r}/customers`, icon: Icons.customers },
      { label: 'Enquiries', path: `/${r}/enquiries`, icon: Icons.enquiries },
      { label: 'Quotations', path: `/${r}/quotations`, extraPaths: [`/${r}/quotation-data`, `/${r}/print-preview`], icon: Icons.quotations },
      { label: 'Products', path: `/${r}/products`, icon: Icons.products },
      { label: 'Order Acknowledgements', path: `/${r}/order-acknowledgements`, icon: Icons.orderAck },
      { label: 'Orders', path: `/${r}/orders`, icon: Icons.orders },
      { label: 'Proforma Invoice', path: `/${r}/proforma-invoice`, extraPaths: [`/${r}/proforma-invoices`], icon: Icons.proforma },
      ...(role === 'manager' ? [{ label: 'Permissions', path: `/${r}/permissions`, icon: Icons.permissions }] : []),
      ...(role === 'manager' ? [{ label: 'CRM Link', path: `/${r}/crm-link`, icon: Icons.crmLink }] : []),
      {
        label: 'Reports',
        icon: Icons.reports,
        children: [
          { label: 'Reports', path: `/${r}/reports/custom` },
          { label: 'Visit Reports', path: `/${r}/reports/visit-reports` },
        ],
      },
    ],
  }

  const logistics = {
    moduleLabel: 'Logistics & Procurement',
    modulePath: `/${r}/logistics`,
    items: [
      { label: 'Dashboard', path: `/${r}/logistics/dashboard`, icon: Icons.dashboard },
      {
        label: 'Outbound Fulfilment',
        icon: Icons.outboundFulfilment,
        children: [
          { label: 'Pending Invoice List', path: `/${r}/logistics/pending-invoices` },
          { label: 'Invoices', path: `/${r}/logistics/invoices` },
        ],
      },
      { label: 'Back Order', path: `/${r}/logistics/back-orders`, icon: Icons.backOrder },
      { label: 'Short Supplies', path: `/${r}/logistics/short-supplies`, icon: Icons.backOrder },
      { label: 'Order Tracking', path: `/${r}/logistics/order-tracking`, icon: Icons.orderTracking },
      { label: 'Order Logistics', path: `/${r}/logistics/order-logistics`, icon: Icons.orderLogistics },
      // "Logistics Reports" used to point at a page that does not exist (it sent people to the login screen);
      // the report builder has the Logistics fields, so the module links there.
      { label: 'Reports', path: `/${r}/reports/custom`, icon: Icons.reports },
    ],
  }

  const vendors = {
    moduleLabel: 'Vendors',
    modulePath: `/${r}/vendors`,
    items: [
      { label: 'Dashboard', path: `/${r}/vendors/dashboard`, icon: Icons.dashboard },
      { label: 'Vendor Directory', path: `/${r}/vendors`, icon: Icons.vendors, exact: true },
      { label: 'Approved Vendor List (AVL)', path: `/${r}/vendors/avl`, icon: Icons.vendors },
    ],
  }

  // ── ENGINEERING MODULE ──
  const isManager = role === 'manager'
  const engineering = {
    moduleLabel: 'Engineering',
    modulePath: `/${r}/engineering`,
    items: isManager
      ? [
          { label: 'Dashboard', path: `/${r}/engineering/dashboard`, icon: Icons.dashboard },
          // Items section - dropdown for Manager
          {
            label: 'Items',
            icon: Icons.engineering,
            children: [
              { label: 'Items List', path: `/${r}/engineering/items/list` },
              { label: 'Create Item', path: `/${r}/engineering/items/new` },
            ],
          },
          // BOMs section - dropdown for Manager
          {
            label: 'BOMs',
            icon: Icons.bom,
            children: [
              { label: 'BOM List', path: `/${r}/engineering/boms/list` },
              { label: 'Create BOM', path: `/${r}/engineering/boms/new` },
            ],
          },
        ]
      : [
          // View-only direct links for Employee
          { label: 'Dashboard', path: `/${r}/engineering/dashboard`, icon: Icons.dashboard },
          { label: 'Items', path: `/${r}/engineering/items/list`, icon: Icons.engineering },
          { label: 'BOMs', path: `/${r}/engineering/boms/list`, icon: Icons.bom },
        ],
  }

  // ── PROJECTS MODULE (Manager Only) ──
  const projects = {
    moduleLabel: 'Projects',
    modulePath: `/${r}/projects`,
    items: [
      { label: 'Dashboard', path: `/${r}/projects/dashboard`, icon: Icons.dashboard },
      { label: 'Project List', path: `/${r}/projects/list`, icon: Icons.projects },
    ],
  }

  // ── MRP MODULE (Manager Only) ──
  const mrp = {
    moduleLabel: 'MRP',
    modulePath: `/${r}/mrp`,
    items: [
      { label: 'Dashboard', path: `/${r}/mrp/dashboard`, icon: Icons.dashboard },
      { label: 'MRP Runs', path: `/${r}/mrp/runs`, icon: Icons.mrp },
    ],
  }

  // ── PURCHASE MODULE ──
  const purchase = {
    moduleLabel: 'Purchase',
    modulePath: `/${r}/purchase`,
    items: [
      { label: 'Dashboard', path: `/${r}/purchase/dashboard`, icon: Icons.dashboard },
      {
        label: 'Indents',
        icon: Icons.purchase,
        children: [
          { label: 'Indent List', path: `/${r}/purchase/indents` },
          { label: 'Create Indent', path: `/${r}/purchase/indents/new` },
        ],
      },
      {
        label: 'RFQs',
        icon: Icons.purchase,
        children: [
          { label: 'RFQ List', path: `/${r}/purchase/rfqs` },
          { label: 'Create RFQ', path: `/${r}/purchase/rfqs/new` },
        ],
      },
      {
        label: 'Purchase Orders',
        icon: Icons.purchase,
        children: [
          { label: 'PO List', path: `/${r}/purchase/purchase-orders` },
          { label: 'Create PO', path: `/${r}/purchase/purchase-orders/new` },
        ],
      },
      {
        label: 'GRNs',
        icon: Icons.purchase,
        children: [
          { label: 'GRN List', path: `/${r}/purchase/grns` },
          { label: 'Create GRN', path: `/${r}/purchase/grns/new` },
        ],
      },
      {
        label: 'Invoices',
        icon: Icons.purchase,
        children: [
          { label: 'Invoice List', path: `/${r}/purchase/invoices` },
          { label: 'Record Invoice', path: `/${r}/purchase/invoices/new` },
        ],
      },
    ],
  }

  // ── INVENTORY MODULE ──
  const inventory = {
    moduleLabel: 'Inventory',
    modulePath: `/${r}/inventory`,
    items: [
      { label: 'Dashboard', path: `/${r}/inventory/dashboard`, icon: Icons.dashboard },
      { label: 'Stock List', path: `/${r}/inventory/stock`, icon: Icons.inventory },
      { label: 'Stock Ledger', path: `/${r}/inventory/ledger`, icon: Icons.inventory },
      { label: 'Warehouses', path: `/${r}/inventory/warehouses`, icon: Icons.inventory },
      { label: 'Items Master', path: `/${r}/inventory/items`, icon: Icons.inventory },
      { label: 'Issue Slips', path: `/${r}/inventory/issue-slips`, icon: Icons.inventory },
      { label: 'Reservations', path: `/${r}/inventory/reservations`, icon: Icons.inventory },
      { label: 'Barcodes & Labels', path: `/${r}/inventory/barcodes`, icon: Icons.barcode },
    ],
  }

  // ── QC MODULE ──
  const quality = {
    moduleLabel: 'Quality Control',
    modulePath: `/${r}/qc`,
    items: role === 'manager' ? [
      {
        label: 'Inspections',
        icon: Icons.quality,
        children: [
          { label: 'Inspection List', path: `/${r}/qc/inspections` },
        ],
      },
      {
        label: 'NCRs',
        icon: Icons.quality,
        children: [
          { label: 'NCR List', path: `/${r}/qc/ncrs` },
        ],
      },
      {
        label: 'Inspection Plans',
        icon: Icons.engineering,
        children: [
          { label: 'Plan Templates', path: `/${r}/qc/plans` },
          { label: 'Create Plan', path: `/${r}/qc/plans/new` },
        ],
      },
      { label: 'QC Analytics', path: `/${r}/qc/analytics`, icon: Icons.reports },
    ] : [
      {
        label: 'Inspections',
        icon: Icons.quality,
        children: [
          { label: 'Inspection List', path: `/${r}/qc/inspections` },
        ],
      },
      {
        label: 'NCRs',
        icon: Icons.quality,
        children: [
          { label: 'NCR List', path: `/${r}/qc/ncrs` },
        ],
      },
    ],
  }

  // ── PRODUCTION MODULE ──
  const production = {
    moduleLabel: 'Production',
    modulePath: `/${r}/production`,
    items: role === 'manager' ? [
      { label: 'Control Center', path: `/${r}/production/dashboard`, icon: Icons.dashboard },
      { label: 'Production Orders', path: `/${r}/production/orders`, icon: Icons.orders },
      { label: 'Routing Templates', path: `/${r}/production/routings`, icon: Icons.engineering },
      { label: 'Shop Floor Board', path: `/${r}/production/shop-floor`, icon: Icons.bom },
      { label: 'My Tasks', path: `/${r}/production/my-tasks`, icon: Icons.dashboard },
    ] : [
      { label: 'My Tasks', path: `/${r}/production/my-tasks`, icon: Icons.dashboard },
      { label: 'Shop Floor Board', path: `/${r}/production/shop-floor`, icon: Icons.bom },
      { label: 'Production Orders', path: `/${r}/production/orders`, icon: Icons.orders },
    ],
  }

  // ── DOCUMENTS MODULE (Shared) ──
  const documents = {
    moduleLabel: 'Documents',
    modulePath: `/${r}/documents`,
    items: [
      { label: 'Documents', path: `/${r}/documents`, icon: Icons.documents },
    ],
  }

  // ── CUSTOMER SUPPORT MODULE ──
  const customerSupport = {
    moduleLabel: 'Customer Support',
    modulePath: `/${r}/field-service`,
    items: role === 'manager' ? [
      { label: 'Control Center', path: `/${r}/field-service/dashboard`, icon: Icons.dashboard },
      { label: 'Site Tracking (Open Sites)', path: `/${r}/field-service/open-sites`, icon: Icons.customers },
      { label: 'Service Contracts', path: `/${r}/field-service/contracts`, icon: Icons.quotations },
      { label: 'Service Enquiries', path: `/${r}/field-service/enquiries`, icon: Icons.enquiries },
      { label: 'Service Quotations', path: `/${r}/field-service/quotations`, icon: Icons.quotations },
      { label: 'Service OA', path: `/${r}/field-service/soa`, icon: Icons.orderAck },
      { label: 'Service Invoices', path: `/${r}/field-service/invoices`, icon: Icons.invoice },
      { label: 'Dispatch & Tickets', path: `/${r}/field-service/tickets`, icon: Icons.orderTracking },
      { label: 'Visit Logs & Approvals', path: `/${r}/field-service/visits`, icon: Icons.reports },
      { label: 'Engineer Load & Regions', path: `/${r}/field-service/engineers`, icon: Icons.customers },
      { label: 'Profitability Analysis', path: `/${r}/field-service/profitability`, icon: Icons.orderAck || Icons.reports },
      { label: 'Documentation Control', path: `/${r}/field-service/documents`, icon: Icons.documents },
    ] : [
      { label: 'Site Tracking (Open Sites)', path: `/${r}/field-service/open-sites`, icon: Icons.customers },
      { label: 'My Assigned Tickets', path: `/${r}/field-service/tickets`, icon: Icons.orderTracking },
      { label: 'Log Service Visit', path: `/${r}/field-service/visits`, icon: Icons.reports },
      { label: 'Service Enquiries', path: `/${r}/field-service/enquiries`, icon: Icons.enquiries },
      { label: 'Service Quotations', path: `/${r}/field-service/quotations`, icon: Icons.quotations },
      { label: 'Service OA', path: `/${r}/field-service/soa`, icon: Icons.orderAck },
      { label: 'Service Invoices', path: `/${r}/field-service/invoices`, icon: Icons.invoice },
      { label: 'Service Contracts', path: `/${r}/field-service/contracts`, icon: Icons.quotations },
      { label: 'Service Documents', path: `/${r}/field-service/documents`, icon: Icons.documents },
    ],
  }

  const finance = buildFinanceNav(r)

  // ── HR & PEOPLE (V1) — menu filtered by the person's HR role, like Finance ──
  const hrItems = hrMe ? buildHrNav(hrNavState(hrMe, r)) : []
  const hrPeople = { moduleLabel: 'HR & People', modulePath: `/${r}/hr`, items: hrItems }

  // Build the modules array based on role
  const modules = [
    salesAndMarketing,
    logistics,
    customerSupport,
    finance,
    hrPeople,
    vendors,
    engineering,
    purchase,
    inventory,
    production,
    quality,
    documents,
  ]

  // Manager-only modules
  if (role === 'manager') {
    modules.splice(6, 0, projects) // after Vendors (HR & People sits before Vendors)
    modules.splice(7, 0, mrp) // after Projects
  }

  return modules
}

/* ─────────────────────────────────────────────
   CHEVRON
───────────────────────────────────────────── */
function Chevron({ open }) {
  return (
    <svg
      width="12" height="12" fill="none" viewBox="0 0 24 24"
      stroke="currentColor" strokeWidth={2.5}
      style={{ transition: 'transform .2s', transform: open ? 'rotate(90deg)' : 'rotate(0deg)', flexShrink: 0 }}
    >
      <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ─────────────────────────────────────────────
   SIDEBAR
───────────────────────────────────────────── */
export default function Sidebar({ role = 'employee' }) {
  const [collapsed, setCollapsed] = useState(false)
  const [openModules, setOpenModules] = useState({})
  const [openGroups, setOpenGroups] = useState({
    Reports: true,
    Items: true,
    BOMs: true,
    Projects: true,
    Indents: true,
    'RFQs': true,
    'Purchase Orders': true,
    'GRNs': true,
    Inspections: true,
    NCRs: true,
    'Outbound Fulfilment': true,
    Vouchers: true,
    'Finance Reports': true,
  })

  const { logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Finance shows only for people with a Finance role (ERP employees start with "No Access")
  const [hasFinance, setHasFinance] = useState(true)
  useEffect(() => {
    let alive = true
    // Hide only when the server says "no Finance role" — if the check itself fails, keep the menu (pages show the error)
    loadAccess().then(a => { if (alive) setHasFinance(!!a?.failed || (a?.capabilities || []).length > 0) })
    return () => { alive = false }
  }, [])

  // HR & People: every ERP login has at least self-service HR; the menu waits for the HR role
  const [hrMe, setHrMe] = useState(null)
  useEffect(() => {
    let alive = true
    loadHrMe().then(me => { if (alive) setHrMe(me) }).catch(() => {})
    return () => { alive = false }
  }, [])

  const navModules = buildNavModules(role, hrMe)
    .filter(m => hasFinance || m.moduleLabel !== 'Finance & Accounts')
    .filter(m => m.items.length > 0)

  const isPathMatch = (currentPath, targetPath) => {
    if (!targetPath) return false
    return currentPath === targetPath || currentPath.startsWith(targetPath + '/')
  }

  const isModuleActive = (module) => {
    const rolePrefix = `/${role === 'manager' ? 'manager' : 'employee'}`
    // If the module has a specific modulePath (e.g. /employee/field-service, /employee/logistics)
    // and it's NOT the base role prefix (/employee or /manager)
    if (module.modulePath && module.modulePath !== rolePrefix) {
      if (isPathMatch(location.pathname, module.modulePath)) {
        return true
      }
    }

    // Check items within the module
    return module.items?.some(item => {
      if (isPathMatch(location.pathname, item.path)) return true
      if (item.extraPaths?.some(ep => isPathMatch(location.pathname, ep))) return true
      if (item.children) {
        return item.children.some(child => isPathMatch(location.pathname, child.path))
      }
      return false
    })
  }

  // Auto-expand active module based on current route
  useEffect(() => {
    const activeModule = navModules.find(m => isModuleActive(m))
    if (activeModule) {
      setOpenModules(prev => {
        if (prev[activeModule.moduleLabel] && Object.values(prev).filter(Boolean).length === 1) {
          return prev
        }
        return { [activeModule.moduleLabel]: true }
      })
    }
  }, [location.pathname, hrMe])   // hrMe: the HR menu arrives a moment after the first render

  // Auto-expand groups based on current route
  useEffect(() => {
    const newOpenGroups = { ...openGroups }
    let changed = false

    navModules.forEach((module) => {
      module.items.forEach((item) => {
        if (item.children) {
          const isActive = item.children.some(c => isPathMatch(location.pathname, c.path))
          if (isActive && !newOpenGroups[item.label]) {
            newOpenGroups[item.label] = true
            changed = true
          }
        }
      })
    })

    if (changed) {
      setOpenGroups(newOpenGroups)
    }
  }, [location.pathname, hrMe])   // hrMe: the HR menu arrives a moment after the first render

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const toggleModule = (label) => {
    setOpenModules(prev => {
      const isCurrentlyOpen = !!prev[label]
      if (isCurrentlyOpen) {
        return { ...prev, [label]: false }
      }
      return { [label]: true }
    })
  }

  const toggleGroup = (label) => setOpenGroups(p => ({ ...p, [label]: !p[label] }))

  const groupIsActive = (children) =>
    children?.some(c => isPathMatch(location.pathname, c.path))

  /* ── Renders a single nav item (may have sub-children) ── */
  const renderItem = (item) => {
    if (item.children) {
      const isOpen = !!openGroups[item.label]
      const hasActive = groupIsActive(item.children)

      return (
        <div key={item.label}>
          <button
            onClick={() => {
              if (collapsed) {
                setCollapsed(false)
                setOpenGroups(p => ({ ...p, [item.label]: true }))
              } else {
                toggleGroup(item.label)
              }
            }}
            title={collapsed ? item.label : undefined}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: collapsed ? '10px 0' : '9px 10px',
              justifyContent: collapsed ? 'center' : 'flex-start',
              width: '100%', borderRadius: 8, border: 'none',
              background: hasActive ? 'rgba(255,255,255,0.09)' : 'transparent',
              cursor: 'pointer',
              color: hasActive ? '#fff' : 'rgba(255,255,255,0.45)',
              fontSize: '0.82rem', fontWeight: hasActive ? 600 : 400,
              transition: 'all 0.15s', marginBottom: 2, textAlign: 'left',
            }}
            onMouseEnter={e => { if (!hasActive) { e.currentTarget.style.color = 'rgba(255,255,255,0.75)'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)' } }}
            onMouseLeave={e => { if (!hasActive) { e.currentTarget.style.color = 'rgba(255,255,255,0.45)'; e.currentTarget.style.background = 'transparent' } }}
          >
            <span style={{ color: hasActive ? '#93c5fd' : 'rgba(255,255,255,0.4)', flexShrink: 0 }}>
              {item.icon}
            </span>
            {!collapsed && (
              <>
                <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.label}
                </span>
                <span style={{ color: 'rgba(255,255,255,0.3)', marginLeft: 'auto' }}>
                  <Chevron open={isOpen} />
                </span>
              </>
            )}
          </button>

          {!collapsed && isOpen && (
            <div style={{ marginBottom: 4 }}>
              {item.children.map(child => {
                // Skip routes with :id params for navigation (they're dynamic)
                if (child.path.includes(':id')) return null

                return (
                  <NavLink
                    key={child.path}
                    to={child.path}
                    end={item.children.some(o => o !== child && o.path.startsWith(child.path + '/'))}
                    style={({ isActive }) => ({
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '7px 10px 7px 36px',
                      borderRadius: 7, marginBottom: 1,
                      textDecoration: 'none', fontSize: '0.80rem',
                      fontWeight: isActive ? 600 : 400,
                      color: isActive ? '#93c5fd' : 'rgba(255,255,255,0.40)',
                      background: isActive ? 'rgba(147,197,253,0.10)' : 'transparent',
                      transition: 'all 0.15s', position: 'relative',
                    })}
                    onMouseEnter={e => { preloadPath(child.path); e.currentTarget.style.color = 'rgba(255,255,255,0.75)'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
                    onFocus={() => preloadPath(child.path)}
                    onMouseLeave={e => {
                      const active = location.pathname.startsWith(child.path)
                      e.currentTarget.style.color = active ? '#93c5fd' : 'rgba(255,255,255,0.40)'
                      e.currentTarget.style.background = active ? 'rgba(147,197,253,0.10)' : 'transparent'
                    }}
                  >
                    <span style={{ position: 'absolute', left: 18, top: '50%', transform: 'translateY(-50%)', width: 1, height: 12, background: 'rgba(255,255,255,0.15)', borderRadius: 1 }} />
                    {child.label}
                  </NavLink>
                )
              })}
            </div>
          )}
        </div>
      )
    }

    /* Regular nav item */
    return (
      <NavLink
        key={item.label}
        to={item.path}
        end={!!item.exact}
        title={collapsed ? item.label : undefined}
        style={({ isActive }) => ({
          display: 'flex', alignItems: 'center', gap: 10,
          padding: collapsed ? '10px 0' : '9px 10px',
          justifyContent: collapsed ? 'center' : 'flex-start',
          borderRadius: 8, marginBottom: 2,
          textDecoration: 'none',
          color: isActive ? '#fff' : 'rgba(255,255,255,0.45)',
          background: isActive ? 'rgba(255,255,255,0.09)' : 'transparent',
          transition: 'all 0.15s', fontSize: '0.82rem',
          fontWeight: isActive ? 600 : 400,
        })}
        onFocus={() => preloadPath(item.path)}
        onMouseEnter={e => { preloadPath(item.path); if (!e.currentTarget.getAttribute('aria-current')) { e.currentTarget.style.color = 'rgba(255,255,255,0.75)'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)' } }}
        onMouseLeave={e => { if (!e.currentTarget.getAttribute('aria-current')) { e.currentTarget.style.color = 'rgba(255,255,255,0.45)'; e.currentTarget.style.background = 'transparent' } }}
      >
        {({ isActive }) => (
          <>
            <span style={{ color: isActive ? '#93c5fd' : 'rgba(255,255,255,0.4)', flexShrink: 0 }}>
              {item.icon}
            </span>
            {!collapsed && (
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {item.label}
              </span>
            )}
          </>
        )}
      </NavLink>
    )
  }

  return (
    <aside style={{
      width: collapsed ? 68 : 220,
      minWidth: collapsed ? 68 : 220,
      height: '100vh',
      background: '#0d1b35',
      display: 'flex',
      flexDirection: 'column',
      transition: 'width 0.25s ease, min-width 0.25s ease',
      overflow: 'hidden',
      flexShrink: 0,
      borderRight: '1px solid rgba(255,255,255,0.05)',
    }}>

      {/* Ctrl+K anywhere in the ERP: jump to any page of this menu */}
      <ErpCommandPalette modules={navModules} />

      {/* Logo */}
      <div style={{
        display: 'flex', alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        padding: collapsed ? '16px 0' : '20px 16px',
        minHeight: 100,
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        {!collapsed && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', padding: '8px 0' }}>
            <img
              src={apoCorpLogo}
              alt="ApoCorp"
              style={{ width: '100%', height: 'auto', maxHeight: '100px', objectFit: 'contain' }}
            />
          </div>
        )}

        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.35)', padding: 4, display: 'flex', flexShrink: 0 }}
          >
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path d="M11 19l-7-7 7-7M18 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', padding: '10px 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M13 5l7 7-7 7M6 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}

      {/* Nav — scrollable */}
      <nav style={{ flex: 1, padding: '4px 8px', overflowY: 'auto', overflowX: 'hidden' }}>
        {navModules.map((module) => {
          const isModuleOpen = !!openModules[module.moduleLabel]
          const hasModuleActive = isModuleActive(module)

          return (
            <div key={module.moduleLabel} style={{ marginBottom: 4 }}>

              {/* ── Module header (collapsible section) ── */}
              {!collapsed ? (
                <button
                  onClick={() => toggleModule(module.moduleLabel)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    width: '100%', padding: '8px 6px 6px',
                    border: 'none', background: 'transparent', cursor: 'pointer',
                    color: hasModuleActive ? 'rgba(147,197,253,0.85)' : 'rgba(255,255,255,0.25)',
                    fontSize: '0.60rem', fontWeight: 700, letterSpacing: '0.10em',
                    textTransform: 'uppercase', transition: 'color 0.15s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.5)' }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = hasModuleActive ? 'rgba(147,197,253,0.85)' : 'rgba(255,255,255,0.25)'
                  }}
                >
                  <span>{module.moduleLabel}</span>
                  <Chevron open={isModuleOpen} />
                </button>
              ) : (
                /* Collapsed: show a thin divider line instead of the label */
                <div style={{ height: 1, background: 'rgba(255,255,255,0.07)', margin: '8px 4px' }} />
              )}

              {/* ── Module items ── */}
              {(isModuleOpen || collapsed) && (
                <div>
                  {module.items.map(renderItem)}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* Security (two-step sign-in, password) + Logout */}
      <div style={{ padding: '8px 8px 16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <NavLink
          to={`/${role === 'manager' ? 'manager' : 'employee'}/security`}
          title={collapsed ? 'Security & sign-in' : undefined}
          onMouseEnter={() => preloadPath(`/${role === 'manager' ? 'manager' : 'employee'}/security`)}
          style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: 10,
            padding: collapsed ? '10px 0' : '9px 10px',
            justifyContent: collapsed ? 'center' : 'flex-start',
            borderRadius: 8, textDecoration: 'none', marginBottom: 2,
            color: isActive ? '#fff' : 'rgba(255,255,255,0.35)',
            background: isActive ? 'rgba(255,255,255,0.09)' : 'transparent',
            fontSize: '0.82rem', transition: 'all 0.15s',
          })}
        >
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} style={{ flexShrink: 0 }}>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {!collapsed && <span>Security &amp; sign-in</span>}
        </NavLink>
        <button
          onClick={handleLogout}
          title={collapsed ? 'Logout' : undefined}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: collapsed ? '10px 0' : '9px 10px',
            justifyContent: collapsed ? 'center' : 'flex-start',
            width: '100%', borderRadius: 8, border: 'none',
            background: 'transparent', cursor: 'pointer',
            color: 'rgba(255,255,255,0.35)', fontSize: '0.82rem',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = '#f87171'; e.currentTarget.style.background = 'rgba(239,68,68,0.08)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.35)'; e.currentTarget.style.background = 'transparent' }}
        >
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} style={{ flexShrink: 0 }}>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  )
}