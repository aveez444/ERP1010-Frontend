// src/pages/shared/documents/documentConstants.js

export const FOLDERS = [
  {
    slug: 'sales-marketing',
    id: 'sales-marketing',
    name: 'Sales & Marketing',
    shortName: 'Sales',
    description: 'Product brochures, sales collateral, commercial rate sheets, pitch presentations, and quotation templates.',
    badge: 'Commercial',
    badgeColor: '#2563eb',
    badgeBg: '#eff6ff',
    iconColor: '#3b82f6',
    stats: {
      tags: ['Brochures', 'Rate Cards', 'Presentations', 'Templates'],
    },
  },
  {
    slug: 'logistics',
    id: 'logistics',
    name: 'Logistics & Procurement',
    shortName: 'Logistics',
    description: 'Shipping manifests, dispatch notes, freight forwarding agreements, customs documents, and transit tracking policies.',
    badge: 'Logistics & Dispatch',
    badgeColor: '#0891b2',
    badgeBg: '#ecfeff',
    iconColor: '#06b6d4',
    stats: {
      tags: ['Dispatch Notes', 'Shipping Manifests', 'Customs Docs', 'Freight Contracts'],
    },
  },
  {
    slug: 'vendors',
    id: 'vendors',
    name: 'Vendors',
    shortName: 'Vendors',
    description: 'Approved vendor lists (AVL), supplier onboarding forms, non-disclosure agreements, and compliance certificates.',
    badge: 'Supplier Master',
    badgeColor: '#7c3aed',
    badgeBg: '#f5f3ff',
    iconColor: '#8b5cf6',
    stats: {
      tags: ['AVL Master', 'Supplier NDAs', 'GST Certificates', 'Evaluation Forms'],
    },
  },
  {
    slug: 'engineering',
    id: 'engineering',
    name: 'Engineering',
    shortName: 'Engineering',
    description: 'CAD drawings, technical data sheets, bill of materials (BOM), engineering change orders (ECO), and design specs.',
    badge: 'Technical & Design',
    badgeColor: '#d97706',
    badgeBg: '#fffbeb',
    iconColor: '#f59e0b',
    stats: {
      tags: ['CAD Drawings', 'Data Sheets', 'BOM Master', 'Design Specifications'],
    },
  },
  {
    slug: 'purchase',
    id: 'purchase',
    name: 'Purchase',
    shortName: 'Purchase',
    description: 'Purchase orders (PO), RFQ documents, supplier quotation comparisons, and procurement policy manuals.',
    badge: 'Procurement',
    badgeColor: '#ea580c',
    badgeBg: '#fff7ed',
    iconColor: '#f97316',
    stats: {
      tags: ['Purchase Orders', 'RFQ Requests', 'Price Comparisons', 'Contracts'],
    },
  },
  {
    slug: 'inventory',
    id: 'inventory',
    name: 'Inventory',
    shortName: 'Inventory',
    description: 'Stock audit logs, warehouse layout diagrams, material transfer slips, standard pack sizes, and safety stock guidelines.',
    badge: 'Stock & Warehouse',
    badgeColor: '#4f46e5',
    badgeBg: '#eef2ff',
    iconColor: '#6366f1',
    stats: {
      tags: ['Stock Audits', 'Warehouse Maps', 'Material Slips', 'Stock Limits'],
    },
  },
  {
    slug: 'quality-control',
    id: 'quality-control',
    name: 'Quality Control',
    shortName: 'QC',
    description: 'Inspection test plans (ITP), material test certificates (MTC), non-conformance reports (NCR), and ISO audit certificates.',
    badge: 'QA & Compliance',
    badgeColor: '#e11d48',
    badgeBg: '#fff1f2',
    iconColor: '#f43f5e',
    stats: {
      tags: ['Test Certificates (MTC)', 'Inspection Plans', 'NCR Logs', 'ISO Standards'],
    },
  },
  {
    slug: 'customer-support',
    id: 'customer-support',
    name: 'Customer Support',
    shortName: 'Support',
    description: 'SLA standard contracts, technical troubleshooting manuals, warranty policies, and customer onboarding guides.',
    badge: 'Service & Care',
    badgeColor: '#059669',
    badgeBg: '#ecfdf5',
    iconColor: '#10b981',
    stats: {
      tags: ['SLA Guidelines', 'User Manuals', 'Warranty Policies', 'FAQ Guides'],
    },
  },
]

export const FILE_TYPE_COLORS = {
  pdf: { bg: '#fee2e2', color: '#dc2626', border: '#fca5a5', label: 'PDF' },
  docx: { bg: '#e0e7ff', color: '#4338ca', border: '#a5b4fc', label: 'DOCX' },
  doc: { bg: '#e0e7ff', color: '#4338ca', border: '#a5b4fc', label: 'DOC' },
  xlsx: { bg: '#dcfce7', color: '#15803d', border: '#86efac', label: 'XLSX' },
  xls: { bg: '#dcfce7', color: '#15803d', border: '#86efac', label: 'XLS' },
  pptx: { bg: '#ffedd5', color: '#c2410c', border: '#fdba74', label: 'PPTX' },
  png: { bg: '#f3e8ff', color: '#7e22ce', border: '#d8b4fe', label: 'PNG' },
  jpg: { bg: '#f3e8ff', color: '#7e22ce', border: '#d8b4fe', label: 'JPG' },
  jpeg: { bg: '#f3e8ff', color: '#7e22ce', border: '#d8b4fe', label: 'JPEG' },
}

export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  const mb = kb / 1024
  return `${mb.toFixed(2)} MB`
}

export const SAMPLE_DOCUMENTS = []


export function triggerDownload(doc) {
  if (doc.file_url) {
    // If real uploaded file URL from backend
    const link = document.createElement('a')
    link.href = doc.file_url
    link.download = `${doc.title}.${doc.file_type || 'pdf'}`
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    return
  }

  // Fallback demo file download: Create a cleanly formatted sample file
  const content = `=====================================================
APOCORP DOCUMENT REPOSITORY
=====================================================
Document:    ${doc.title}
Category:    ${doc.category_display || doc.category}
Version:     ${doc.version || '1.0'}
File Type:   ${(doc.file_type || 'PDF').toUpperCase()}
Size:        ${formatFileSize(doc.file_size)}
Date:        ${new Date(doc.created_at || Date.now()).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}

DESCRIPTION:
${doc.description || 'Official company repository document.'}

-----------------------------------------------------
Confidential & Proprietary - ApoCorp Internal Repository
Uploaded and managed via Django Admin Portal.
=====================================================`

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${doc.title.replace(/[^a-zA-Z0-9_-]/g, '_')}_v${doc.version || '1.0'}.${doc.file_type === 'pdf' ? 'txt' : (doc.file_type || 'txt')}`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
