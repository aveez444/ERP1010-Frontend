import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import './Sidebar.css'
import apoCorpLogo from '../../assets/apoCorp-logo.png'
import { buildFinanceNav } from '../../pages/shared/finance/financeNav'
import { loadAccess } from '../../pages/shared/finance/financeCore'
import { buildHrNav } from '../../pages/shared/hr/hrNav'
import { hrNavState, loadHrMe } from '../../pages/shared/hr/hrSession'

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
  support: (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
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
      {
        label: 'Reports',
        icon: Icons.reports,
        children: [
          { label: 'Reports', path: `/${r}/reports/custom` },
          { label: 'Logistics Reports', path: `/${r}/logistics/reports/logistics` },
        ],
      },
    ],
  }

  const vendors = {
    moduleLabel: 'Vendors',
    modulePath: `/${r}/vendors`,
    items: [
      { label: 'Vendor Directory', path: `/${r}/vendors`, icon: Icons.vendors },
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
          { label: 'Items', path: `/${r}/engineering/items/list`, icon: Icons.engineering },
          { label: 'BOMs', path: `/${r}/engineering/boms/list`, icon: Icons.bom },
        ],
  }

  // ── PROJECTS MODULE (Manager Only) ──
  const projects = {
    moduleLabel: 'Projects',
    modulePath: `/${r}/projects`,
    items: [
      { label: 'Project List', path: `/${r}/projects/list`, icon: Icons.projects },
    ],
  }

  // ── MRP MODULE (Manager Only) ──
  const mrp = {
    moduleLabel: 'MRP',
    modulePath: `/${r}/mrp`,
    items: [
      { label: 'MRP Runs', path: `/${r}/mrp/runs`, icon: Icons.mrp },
    ],
  }

  // ── PURCHASE MODULE ──
  const purchase = {
    moduleLabel: 'Purchase',
    modulePath: `/${r}/purchase`,
    items: [
      { label: 'Indents', path: `/${r}/purchase/indents`, icon: Icons.purchase },
      { label: 'RFQs', path: `/${r}/purchase/rfqs`, icon: Icons.purchase },
      { label: 'Purchase Orders', path: `/${r}/purchase/purchase-orders`, icon: Icons.purchase },
      { label: 'GRNs', path: `/${r}/purchase/grns`, icon: Icons.purchase },
      { label: 'Invoices', path: `/${r}/purchase/invoices`, icon: Icons.purchase },
    ],
  }


  // ── INVENTORY MODULE ──
  const inventory = {
    moduleLabel: 'Inventory',
    modulePath: `/${r}/inventory`,
    items: [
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

  // HR & People (V1): menu filtered by the person's HR role; shown once the HR server answers
  const hrPeople = hrMe && { moduleLabel: 'HR & People', modulePath: `/${r}/hr`, items: buildHrNav(hrNavState(hrMe, r)) }

  // Build the modules array based on role
  const modules = [
    salesAndMarketing,
    logistics,
    customerSupport,
    finance,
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
    modules.splice(5, 0, projects) // Insert after engineering
    modules.splice(6, 0, mrp) // Insert after projects
  }

  // HR & People goes right after Finance — added last so every other module keeps its place
  if (hrPeople) modules.splice(modules.indexOf(finance) + 1, 0, hrPeople)

  const helpSupport = {
    moduleLabel: 'Help & Support',
    items: [
      { label: 'My Tickets', path: `/${r}/support`, icon: Icons.support },
    ],
  }
  modules.push(helpSupport)

  return modules
}

/* ─────────────────────────────────────────────
   WHICH ENTRY IS THE CURRENT PAGE
   Exactly one entry lights up: the one with the longest path the address falls under, so
   /payroll/setup lights "Salary structures" and not "Payroll runs" (/payroll) as well.
───────────────────────────────────────────── */
const isPathMatch = (currentPath, targetPath) =>
  !!targetPath && (currentPath === targetPath || currentPath.startsWith(targetPath + '/'))

const itemPaths = item => [item.path, ...(item.extraPaths || []), ...(item.children || []).map(c => c.path)]

function findActivePath(modules, pathname) {
  let best = ''
  modules.forEach(module => module.items.forEach(item => itemPaths(item).forEach(p => {
    if (p && p.length > best.length && isPathMatch(pathname, p)) best = p
  })))
  return best
}

const isItemActive = (item, activePath) =>
  !!activePath && (item.path === activePath || !!item.extraPaths?.includes(activePath))

const isModuleActive = (module, pathname, activePath, rolePrefix) =>
  (!!module.modulePath && module.modulePath !== rolePrefix && isPathMatch(pathname, module.modulePath)) ||
  (!!activePath && module.items.some(item => itemPaths(item).includes(activePath)))

/* ─────────────────────────────────────────────
   OPEN / CLOSED SECTIONS
   Each module and sub-menu opens and closes on its own (opening one never closes another), and the
   choice is remembered in this browser across reloads. Sub-menus are keyed by module too, so the
   "Reports" in Sales and the "Reports" in Logistics no longer open and close together.
───────────────────────────────────────────── */
const DEFAULT_OPEN_GROUPS = new Set([
  'Reports', 'Items', 'BOMs', 'Inspections', 'NCRs', 'Outbound Fulfilment', 'Vouchers', 'Finance Reports',
])
const SAVED_KEY = 'apocorp.sidebar'

const groupKey = (module, item) => `${module.moduleLabel}/${item.label}`
const isGroupOpen = (groups, module, item) => groups[groupKey(module, item)] ?? DEFAULT_OPEN_GROUPS.has(item.label)

function readSaved() {
  const flags = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => typeof v === 'boolean'))
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_KEY)) || {}
    return { modules: flags(saved.modules), groups: flags(saved.groups) }
  } catch {
    return { modules: {}, groups: {} }   // storage blocked or damaged: start with everything closed
  }
}

// Scrolls the menu just enough to show `el`, never past its top — a section taller than the
// screen keeps its header in view.
function revealInMenu(nav, el) {
  if (!nav || !el) return
  const pad = 8
  const box = nav.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  const by = Math.min(Math.max(0, r.bottom - (box.bottom - pad)), r.top - (box.top + pad))
  if (Math.abs(by) < 1) return
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  nav.scrollTo({ top: nav.scrollTop + by, behavior: calm ? 'auto' : 'smooth' })
}

/* ─────────────────────────────────────────────
   COLLAPSE — slides a section open or shut (see .sb-collapse in Sidebar.css). Closed content
   is inert: out of the Tab order and hidden from screen readers.
───────────────────────────────────────────── */
function Collapse({ open, onOpened, children }) {
  return (
    <div
      className={`sb-collapse${open ? ' is-open' : ''}`}
      inert={!open}
      onTransitionEnd={e => {
        if (open && e.target === e.currentTarget && e.propertyName === 'grid-template-rows') onOpened?.(e.currentTarget)
      }}
    >
      <div className="sb-collapse-inner">{children}</div>
    </div>
  )
}

/* ─────────────────────────────────────────────
   CHEVRON
───────────────────────────────────────────── */
function Chevron({ open }) {
  return (
    <svg
      className={`sb-chevron${open ? ' is-open' : ''}`}
      width="12" height="12" fill="none" viewBox="0 0 24 24"
      stroke="currentColor" strokeWidth={2.5} aria-hidden="true"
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
  const [open, setOpen] = useState(readSaved)   // { modules: { label: bool }, groups: { 'Module/Group': bool } }
  const navRef = useRef(null)
  const revealNext = useRef(null)   // the section just clicked open — scrolled into view once it has slid open

  const { logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Finance shows only for people with a Finance role (ERP employees start with "No Access")
  const [hasFinance, setHasFinance] = useState(true)
  // HR & People: hidden until /api/hr/me/ answers, and stays hidden if it cannot (HR problems never affect this menu)
  const [hrMe, setHrMe] = useState(null)
  useEffect(() => {
    let alive = true
    loadHrMe().then(me => { if (alive) setHrMe(me) }).catch(() => {})
    return () => { alive = false }
  }, [])
  useEffect(() => {
    let alive = true
    // Hide only when the server says "no Finance role" — if the check itself fails, keep the menu (pages show the error)
    loadAccess().then(a => { if (alive) setHasFinance(!!a?.failed || (a?.capabilities || []).length > 0) })
    return () => { alive = false }
  }, [])

  const navModules = useMemo(
    () => buildNavModules(role, hrMe).filter(m => hasFinance || m.moduleLabel !== 'Finance & Accounts'),
    [role, hrMe, hasFinance],
  )
  const rolePrefix = `/${role === 'manager' ? 'manager' : 'employee'}`
  const activePath = useMemo(() => findActivePath(navModules, location.pathname), [navModules, location.pathname])

  // When the address changes, or a menu arrives late (HR, Finance access), open the current page's module
  // and sub-menu — leaving every other section as the person left it. Adjusted while rendering (React's
  // pattern for state that follows props), so the menu never flashes closed for a frame.
  const routeKey = `${location.pathname}|${navModules.map(m => m.moduleLabel).join()}`
  const [syncedRoute, setSyncedRoute] = useState('')
  if (syncedRoute !== routeKey) {
    setSyncedRoute(routeKey)
    const module = navModules.find(m => isModuleActive(m, location.pathname, activePath, rolePrefix))
    const group = module?.items.find(item => item.children?.some(c => c.path === activePath))
    if (module) {
      setOpen(p => {
        const needModule = !p.modules[module.moduleLabel]
        const needGroup = !!group && !isGroupOpen(p.groups, module, group)
        if (!needModule && !needGroup) return p
        return {
          modules: needModule ? { ...p.modules, [module.moduleLabel]: true } : p.modules,
          groups: needGroup ? { ...p.groups, [groupKey(module, group)]: true } : p.groups,
        }
      })
    }
  }

  useEffect(() => {
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(open)) } catch { /* private window / storage full: the menu still works */ }
  }, [open])

  // After moving to another page, scroll the menu to that page's entry — once any section that is sliding
  // open has settled, so the measurement is of the finished layout.
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return undefined
    let alive = true
    const sliding = nav.getAnimations?.({ subtree: true }) ?? []
    Promise.allSettled(sliding.map(a => a.finished)).then(() => {
      const link = alive && nav.querySelector('.sb-active')
      if (link && !link.closest('.sb-collapse:not(.is-open)')) revealInMenu(nav, link)
    })
    return () => { alive = false }
  }, [routeKey])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const toggleModule = (module) => {
    const label = module.moduleLabel
    revealNext.current = open.modules[label] ? null : label
    setOpen(p => ({ ...p, modules: { ...p.modules, [label]: !p.modules[label] } }))
  }

  const toggleGroup = (module, item) => {
    const key = groupKey(module, item)
    if (collapsed) {
      // From the icon-only menu: widen it and show this sub-menu, opening its module too so it is visible
      setCollapsed(false)
      revealNext.current = key
      setOpen(p => ({ modules: { ...p.modules, [module.moduleLabel]: true }, groups: { ...p.groups, [key]: true } }))
      return
    }
    revealNext.current = isGroupOpen(open.groups, module, item) ? null : key
    setOpen(p => ({ ...p, groups: { ...p.groups, [key]: !isGroupOpen(p.groups, module, item) } }))
  }

  // A section the person opened has finished sliding: bring as much of it into view as fits
  const sectionOpened = (key, el) => {
    if (revealNext.current !== key) return
    revealNext.current = null
    revealInMenu(navRef.current, el.parentElement)
  }

  /* ── Renders a single nav item (may have sub-children) ── */
  const renderItem = (module, item) => {
    if (item.children) {
      const key = groupKey(module, item)
      const isOpen = !collapsed && isGroupOpen(open.groups, module, item)
      const hasActive = item.children.some(c => c.path === activePath)

      return (
        <div key={item.label}>
          <button
            type="button"
            className={`sb-link sb-group${hasActive ? ' has-active' : ''}`}
            onClick={() => toggleGroup(module, item)}
            title={item.label}
            aria-expanded={isOpen}
          >
            <span className="sb-icon">{item.icon}</span>
            {!collapsed && (
              <>
                <span className="sb-label">{item.label}</span>
                <Chevron open={isOpen} />
              </>
            )}
          </button>

          <Collapse open={isOpen} onOpened={el => sectionOpened(key, el)}>
            <div className="sb-sublist">
              {/* Routes with :id params are dynamic — they cannot be linked from the menu */}
              {item.children.filter(child => !child.path.includes(':id')).map(child => {
                const active = child.path === activePath
                return (
                  <Link
                    key={child.path}
                    to={child.path}
                    className={`sb-sublink${active ? ' sb-active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    {child.label}
                  </Link>
                )
              })}
            </div>
          </Collapse>
        </div>
      )
    }

    /* Regular nav item */
    const active = isItemActive(item, activePath)
    return (
      <Link
        key={item.label}
        to={item.path}
        title={item.label}
        className={`sb-link${active ? ' sb-active' : ''}`}
        aria-current={active ? 'page' : undefined}
      >
        <span className="sb-icon">{item.icon}</span>
        {!collapsed && <span className="sb-label">{item.label}</span>}
      </Link>
    )
  }

  return (
    <aside className={`sb${collapsed ? ' is-collapsed' : ''}`}>

      {/* Logo, with the collapse button — or, when collapsed, just the expand button */}
      <div className="sb-head">
        {collapsed ? (
          <button type="button" className="sb-toggle" onClick={() => setCollapsed(false)} title="Expand menu" aria-label="Expand menu">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path d="M13 5l7 7-7 7M6 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : (
          <>
            <div className="sb-logo">
              <img src={apoCorpLogo} alt="ApoCorp" />
            </div>
            <button type="button" className="sb-toggle" onClick={() => setCollapsed(true)} title="Collapse menu" aria-label="Collapse menu">
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path d="M11 19l-7-7 7-7M18 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* Nav — scrollable */}
      <nav ref={navRef} className="sb-nav" aria-label="Main menu">
        {navModules.map((module) => {
          const isOpen = collapsed || !!open.modules[module.moduleLabel]

          return (
            <div key={module.moduleLabel} className="sb-module">
              {!collapsed ? (
                <button
                  type="button"
                  className={`sb-module-btn${isModuleActive(module, location.pathname, activePath, rolePrefix) ? ' is-active' : ''}`}
                  onClick={() => toggleModule(module)}
                  aria-expanded={isOpen}
                >
                  <span>{module.moduleLabel}</span>
                  <Chevron open={isOpen} />
                </button>
              ) : (
                /* Collapsed: a thin divider line instead of the label */
                <div className="sb-divider" />
              )}

              <Collapse open={isOpen} onOpened={el => sectionOpened(module.moduleLabel, el)}>
                {module.items.map(item => renderItem(module, item))}
              </Collapse>
            </div>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="sb-foot">
        <button type="button" className="sb-link sb-logout" onClick={handleLogout} title={collapsed ? 'Logout' : undefined}>
          <span className="sb-icon">
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  )
}
