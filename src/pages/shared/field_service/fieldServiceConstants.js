// src/pages/shared/field_service/fieldServiceConstants.js

export const PRIMARY = '#122C41'
export const BORDER = '#e2e8f0'
export const FONT = "'Inter', 'Segoe UI', sans-serif"

export const fmtAmt = n =>
  `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n ?? 0)}`

export const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)

export function fmtDate(str) {
  if (!str) return '—'
  return new Date(str).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function fmtDateTime(str) {
  if (!str) return '—'
  return new Date(str).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const REGIONS = ['NORTH', 'SOUTH', 'EAST', 'WEST', 'CENTRAL']

export const REGION_COLORS = {
  NORTH: { bg: '#e0f2fe', color: '#0369a1', label: 'North' },
  SOUTH: { bg: '#fef3c7', color: '#b45309', label: 'South' },
  EAST: { bg: '#dcfce7', color: '#15803d', label: 'East' },
  WEST: { bg: '#f3e8ff', color: '#7e22ce', label: 'West' },
  CENTRAL: { bg: '#ffedd5', color: '#c2410c', label: 'Central' },
}

export const CONTRACT_STATUS = {
  ACTIVE: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878', label: 'Active' },
  EXPIRED: { bg: '#fef2f2', color: '#dc2626', dot: '#ef4444', label: 'Expired' },
  EXHAUSTED: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500', label: 'Exhausted' },
  CANCELLED: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8', label: 'Cancelled' },
}

export const TICKET_STATUS = {
  UNASSIGNED: { bg: '#fef2f2', color: '#dc2626', dot: '#ef4444', label: 'Unassigned' },
  ASSIGNED: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500', label: 'Assigned' },
  IN_PROGRESS: { bg: '#e6f0ff', color: '#1a7fd4', dot: '#1a7fd4', label: 'In Progress' },
  RESOLVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878', label: 'Resolved (Under Review)' },
  CLOSED: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8', label: 'Closed' },
  CANCELLED: { bg: '#f1f5f9', color: '#64748b', dot: '#94a3b8', label: 'Cancelled' },
}

export const PRIORITY_CONFIG = {
  LOW: { bg: '#f1f5f9', color: '#475569', label: 'Low' },
  MEDIUM: { bg: '#eff6ff', color: '#2563eb', label: 'Medium' },
  HIGH: { bg: '#fff7ed', color: '#ea580c', label: 'High' },
  CRITICAL: { bg: '#fef2f2', color: '#dc2626', label: 'Critical' },
}

export const VISIT_STATUS = {
  COMPLETED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878', label: 'Logged' },
  DRAFT: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8', label: 'Draft' },
  SUBMITTED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6', label: 'Logged' },
  APPROVED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878', label: 'Approved' },
  REJECTED: { bg: '#fef2f2', color: '#dc2626', dot: '#ef4444', label: 'Rejected' },
}

export const SERVICE_TYPES = {
  AMC: 'Annual Maintenance Contract',
  CALIBRATION: 'Calibration',
  INSTALLATION: 'Installation & Commissioning',
  SHUTDOWN: 'Shutdown Support',
  REPAIR: 'Breakdown / Repair',
  TRAINING: 'Operator Training',
  AUDIT: 'Technical Audit',
  OM: 'Operation & Maintenance',
  SPARES_SUPPLY: 'Spares / Consumables Supply',
}

export const SPARE_BILLING_MODES = {
  INCLUDED_IN_CONTRACT: {
    label: 'Included in Contract',
    badgeBg: '#e6fff5',
    badgeColor: '#0a9e6e',
    description: 'Covered under contract entitlement (no separate billing)',
  },
  BILLABLE_EXTRA: {
    label: 'Billable Extra',
    badgeBg: '#fffbe6',
    badgeColor: '#c8860a',
    description: 'Will be invoiced separately to customer',
  },
}

export const DOC_TYPES = {
  SERVICE_REPORT: 'Service Report',
  CALIBRATION_CERT: 'Calibration Certificate',
  GA_DRAWING: 'GA & Assembly Drawing',
  PID_DIAGRAM: 'P&ID Diagram',
  OM_MANUAL: 'O&M Manual',
  SITE_PHOTO: 'Site Photo',
  TEST_CERT: 'Test / Compliance Certificate',
  DATASHEET: 'Technical Datasheet',
  SOP: 'Standard Operating Procedure',
  OTHER: 'Other',
}

export const SKILL_LEVELS = {
  JUNIOR: { label: 'Junior Engineer', color: '#0369a1', bg: '#e0f2fe' },
  MID: { label: 'Mid-Level Engineer', color: '#15803d', bg: '#dcfce7' },
  SENIOR: { label: 'Senior Engineer', color: '#7e22ce', bg: '#f3e8ff' },
  SPECIALIST: { label: 'Domain Specialist', color: '#c2410c', bg: '#ffedd5' },
  LEAD: { label: 'Team Lead', color: '#b45309', bg: '#fef3c7' },
}

export const REQUIREMENT_STATUS = {
  RAISED: { bg: '#eff6ff', color: '#1d4ed8', label: 'Raised by Engineer' },
  UNDER_REVIEW: { bg: '#fffbe6', color: '#c8860a', label: 'Under Review' },
  APPROVED_FREE: { bg: '#e6fff5', color: '#0a9e6e', label: 'Approved (Free Supply)' },
  APPROVED_BILLABLE: { bg: '#f3e8ff', color: '#7e22ce', label: 'Approved (Billable Enquiry)' },
  REJECTED: { bg: '#fef2f2', color: '#dc2626', label: 'Rejected' },
  INFO_REQUESTED: { bg: '#fff7ed', color: '#ea580c', label: 'Info Requested' },
}

export const REQUIREMENT_TYPES = {
  SPARE: 'Spare Part',
  CONSUMABLE: 'Consumable / Chemical / Gas',
  INSTRUMENT: 'Instrument / Analyzer Replacement',
  ACCESSORY: 'Accessory / Cable / Fitting',
  TOOL: 'Special Tooling',
}

export const SERVICE_ENQUIRY_STATUS = {
  NEW: { bg: '#eff6ff', color: '#1d4ed8', label: 'New Enquiry' },
  QUOTED: { bg: '#f3e8ff', color: '#7e22ce', label: 'Quoted' },
  UNDER_REVIEW: { bg: '#fffbe6', color: '#c8860a', label: 'Under Review' },
  PO_RECEIVED: { bg: '#e6fff5', color: '#0a9e6e', label: 'PO Received' },
  CLOSED: { bg: '#f1f5f9', color: '#475569', label: 'Closed' },
  LOST: { bg: '#fef2f2', color: '#dc2626', label: 'Lost' },
  REGRET: { bg: '#fef2f2', color: '#b91c1c', label: 'Regret' },
}

export const SERVICE_ENQUIRY_ORIGIN = {
  DIRECT: { label: 'Direct Request', bg: '#f1f5f9', color: '#475569' },
  VISIT_REQUIREMENT: { label: 'From Field Visit', bg: '#fff7ed', color: '#ea580c' },
  CONTRACT_RENEWAL: { label: 'AMC Renewal', bg: '#eff6ff', color: '#2563eb' },
}

export const SERVICE_QUOTATION_REVIEW_STATUS = {
  UNDER_REVIEW: { bg: '#fffbe6', color: '#c8860a', label: 'Under Review' },
  APPROVED: { bg: '#e6fff5', color: '#0a9e6e', label: 'Approved' },
  REJECTED: { bg: '#fef2f2', color: '#dc2626', label: 'Rejected' },
}

export const SERVICE_QUOTATION_CLIENT_STATUS = {
  DRAFT: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  SENT: { bg: '#eff6ff', color: '#1d4ed8', label: 'Sent to Customer' },
  UNDER_NEGOTIATION: { bg: '#fffbe6', color: '#b45309', label: 'Under Negotiation' },
  ACCEPTED: { bg: '#e6fff5', color: '#0a9e6e', label: 'Accepted by Client' },
  REJECTED_BY_CLIENT: { bg: '#fef2f2', color: '#dc2626', label: 'Rejected by Client' },
}

export const SERVICE_OA_STATUS = {
  PENDING: { bg: '#fffbe6', color: '#c8860a', label: 'Pending Review' },
  DRAFT: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  CONFIRMED: { bg: '#e6fff5', color: '#0a9e6e', label: 'Confirmed (Contracts Active)' },
  CANCELLED: { bg: '#fef2f2', color: '#dc2626', label: 'Cancelled' },
}


export const SERVICE_INVOICE_STATUS = {
  DRAFT: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500', label: 'Draft' },
  CONFIRMED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878', label: 'Confirmed' },
  CANCELLED: { bg: '#fef2f2', color: '#dc2626', dot: '#ef4444', label: 'Cancelled' },
}

export const SERVICE_INVOICE_TYPES = {
  SOA_BILLING: { label: 'Service OA Billing', bg: '#eff6ff', color: '#1d4ed8' },
  CONTRACT_AMC: { label: 'Contract / AMC Installment', bg: '#f5f3ff', color: '#6d28d9' },
  VISIT_COMPLETION: { label: 'Visit Completion & Spares', bg: '#fef3c7', color: '#b45309' },
  ADHOC_SERVICE: { label: 'Ad-hoc Service', bg: '#f1f5f9', color: '#475569' },
}
