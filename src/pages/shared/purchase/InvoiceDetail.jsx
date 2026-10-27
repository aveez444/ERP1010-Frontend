// pages/shared/purchase/InvoiceDetail.jsx
import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import { FinancePostingCard } from '../finance/FinanceLink'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  check: 'M20 6L9 17l-5-5',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  fileText: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  alertCircle: 'M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  checkCircle: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3',
  link: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71',
}

const MATCH_STATUS_COLORS = {
  PENDING: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8', label: 'Pending Match' },
  MATCHED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878', label: '3-Way Matched' },
  MISMATCH: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626', label: 'Mismatch Detected' },
  APPROVED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6', label: 'Approved for Payment' },
}

const PAYMENT_STATUS_COLORS = {
  UNPAID: { bg: '#fffbe6', color: '#c8860a', label: 'Unpaid' },
  PARTIAL: { bg: '#eff6ff', color: '#2563eb', label: 'Partially Paid' },
  PAID: { bg: '#e6fff5', color: '#0a9e6e', label: 'Paid' },
}

function MatchBadge({ status }) {
  const s = MATCH_STATUS_COLORS[status] || MATCH_STATUS_COLORS.PENDING
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '5px 14px', borderRadius: 20,
      fontSize: 12.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {s.label}
    </span>
  )
}

function PaymentBadge({ status }) {
  const s = PAYMENT_STATUS_COLORS[status] || PAYMENT_STATUS_COLORS.UNPAID
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '4px 12px', borderRadius: 14,
      fontSize: 12, fontWeight: 600,
    }}>
      {s.label}
    </span>
  )
}

const card = {
  background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14,
  padding: '22px 24px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
}

const btnPrimary = {
  background: PRIMARY, color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnSuccess = {
  background: '#16a34a', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnOutline = {
  border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '9px 18px',
  borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', padding: '5px 0' }}>
      <span style={{ minWidth: 150, color: '#64748b', fontSize: 13, fontWeight: 500 }}>{label}:</span>
      <span style={{ color: '#1e293b', fontSize: 13.5, fontWeight: 600 }}>{value || '—'}</span>
    </div>
  )
}

export default function InvoiceDetail({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [matchRunning, setMatchRunning] = useState(false)
  const [matchResult, setMatchResult] = useState(null)
  const [approving, setApproving] = useState(false)

  const fetchInvoice = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`/purchase/vendor-invoices/${id}/`)
      setInvoice(res.data)
    } catch (err) {
      console.error('Error fetching vendor invoice:', err)
      setError('Could not load vendor invoice.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchInvoice()
  }, [fetchInvoice])

  // Run 3-Way Match
  const handleRunThreeWayMatch = async () => {
    setMatchRunning(true)
    try {
      const res = await api.post(`/purchase/vendor-invoices/${id}/three-way-match/`)
      setMatchResult(res.data)
      await fetchInvoice()
      if (res.data?.matched) {
        alert('3-Way Match Passed! PO, GRN, and Invoice values reconcile within tolerance.')
      } else {
        alert('Discrepancy detected! Please review the mismatch notes.')
      }
    } catch (err) {
      console.error('Error running 3-way match:', err)
      alert(err.response?.data?.detail || 'Failed to execute 3-way match.')
    } finally {
      setMatchRunning(false)
    }
  }

  // Manager Approve for Payment
  const handleApprove = async () => {
    if (!window.confirm('Approve this invoice for payment?')) return
    setApproving(true)
    try {
      await api.post(`/purchase/vendor-invoices/${id}/approve/`)
      await fetchInvoice()
      alert('Invoice approved for payment successfully!')
    } catch (err) {
      console.error('Error approving invoice:', err)
      alert(err.response?.data?.detail || 'Failed to approve invoice.')
    } finally {
      setApproving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400, fontFamily: FONT }}>
        <div style={{ width: 36, height: 36, border: `3px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  if (error || !invoice) {
    return (
      <div style={{ padding: 32, fontFamily: FONT }}>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '16px 20px', borderRadius: 10 }}>
          {error || 'Invoice not found.'}
        </div>
        <button className="btn-outline" style={{ ...btnOutline, marginTop: 16 }} onClick={() => navigate(`/${role}/purchase/invoices`)}>
          <Icon d={ic.arrowLeft} size={15} /> Back to Invoices
        </button>
      </div>
    )
  }

  // Determine values for 3-way comparison cards
  const poVal = matchResult?.po_value ?? (invoice.po ? invoice.total_amount : '—')
  const grnVal = matchResult?.grn_value ?? (invoice.grn ? invoice.total_amount : '—')
  const invVal = matchResult?.invoice_amount ?? invoice.total_amount

  return (
    <Page>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        {/* Top Navigation & Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              className="btn-outline"
              style={{ ...btnOutline, padding: '8px 12px' }}
              onClick={() => navigate(`/${role}/purchase/invoices`)}
            >
              <Icon d={ic.arrowLeft} size={15} /> Invoices
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: PRIMARY }}>
                  {invoice.invoice_number}
                </h1></div>
                <MatchBadge status={invoice.match_status} />
                <PaymentBadge status={invoice.payment_status} />
              </div>
              <p style={{ margin: '3px 0 0', fontSize: 13, color: '#64748b' }}>
                Vendor: <span style={{ fontWeight: 600, color: PRIMARY }}>{invoice.vendor_name || 'Vendor'}</span> ({invoice.vendor_code})
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            {/* 3-Way Match Button */}
            {invoice.match_status !== 'APPROVED' && (
              <button
                className="btn-primary"
                style={btnPrimary}
                disabled={matchRunning}
                onClick={handleRunThreeWayMatch}
              >
                <Icon d={ic.refresh} size={14} color="#fff" />
                {matchRunning ? 'Matching...' : 'Run 3-Way Match'}
              </button>
            )}

            {/* Approve Button (Manager only, once MATCHED) */}
            {isManager && invoice.match_status === 'MATCHED' && (
              <button
                className="btn-success"
                style={btnSuccess}
                disabled={approving}
                onClick={handleApprove}
              >
                <Icon d={ic.check} size={14} color="#fff" />
                {approving ? 'Approving...' : 'Approve for Payment'}
              </button>
            )}
          </div>
        </div>

        {/* ── ACCOUNTS: the Purchase voucher made when the bill was approved ── */}
        <FinancePostingCard type="VENDOR_BILL" id={invoice.id} role={role} refreshKey={`${invoice.match_status}-${invoice.payment_status}`} style={{ marginBottom: 22 }} />

        {/* ── 3-WAY MATCHING RECONCILIATION PANEL ── */}
        <div style={{ ...card, marginBottom: 22, borderColor: invoice.match_status === 'MATCHED' ? '#86efac' : invoice.match_status === 'MISMATCH' ? '#fca5a5' : BORDER }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: `1px solid ${BORDER}`, paddingBottom: 12 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: PRIMARY, letterSpacing: '-.01em' }}>
                Three-Way Match Reconciliation
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Rule: PO Value = Invoice Total, and GRN Accepted Value (qty × cost, before GST) = Invoice Amount before tax (Tolerance: ±₹1.00)
              </p>
            </div>
            <MatchBadge status={invoice.match_status} />
          </div>

          {/* 3 Comparison Columns */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 16 }}>
            {/* PO Card */}
            <div style={{ background: '#f8fafc', border: `1.5px solid ${BORDER}`, borderRadius: 10, padding: 16 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.04em' }}>
                1. Purchase Order Target
              </span>
              <div style={{ fontSize: 22, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>
                {invoice.po ? `₹${fmt(poVal)}` : 'No PO Linked'}
              </div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                {invoice.po_number ? (
                  <span
                    onClick={() => navigate(`/${role}/purchase/purchase-orders/${invoice.po}`)}
                    style={{ color: ACCENT, cursor: 'pointer', fontWeight: 600, textDecoration: 'underline' }}
                  >
                    PO: {invoice.po_number}
                  </span>
                ) : (
                  'Not linked to PO'
                )}
              </div>
            </div>

            {/* GRN Card */}
            <div style={{ background: '#f8fafc', border: `1.5px solid ${BORDER}`, borderRadius: 10, padding: 16 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.04em' }}>
                2. GRN Accepted Value
              </span>
              <div style={{ fontSize: 22, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>
                {invoice.grn ? `₹${fmt(grnVal)}` : 'No GRN Linked'}
              </div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                {invoice.grn_number ? (
                  <span
                    onClick={() => navigate(`/${role}/purchase/grns/${invoice.grn}`)}
                    style={{ color: ACCENT, cursor: 'pointer', fontWeight: 600, textDecoration: 'underline' }}
                  >
                    GRN: {invoice.grn_number}
                  </span>
                ) : (
                  'Not linked to GRN'
                )}
              </div>
            </div>

            {/* Invoice Card */}
            <div style={{ background: '#f8fafc', border: `1.5px solid ${BORDER}`, borderRadius: 10, padding: 16 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.04em' }}>
                3. Billed Invoice Amount
              </span>
              <div style={{ fontSize: 22, fontWeight: 800, color: PRIMARY, marginTop: 4 }}>
                ₹{fmt(invVal)}
              </div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                Base: ₹{fmt(invoice.amount)} + Tax: ₹{fmt(invoice.tax_amount)}
              </div>
            </div>
          </div>

          {/* Reconciliation Status Callout */}
          {invoice.match_status === 'MATCHED' && (
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, color: '#166534' }}>
              <Icon d={ic.checkCircle} size={18} color="#16a34a" />
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                Reconciliation successful. The billed invoice amount perfectly matches the PO value and GRN accepted value within tolerance.
              </div>
            </div>
          )}

          {invoice.match_status === 'MISMATCH' && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '12px 16px', color: '#991b1b' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>
                <Icon d={ic.alertCircle} size={18} color="#dc2626" />
                Discrepancy Detected During 3-Way Match
              </div>
              <div style={{ fontSize: 12.5, whiteSpace: 'pre-line', lineHeight: 1.5 }}>
                {invoice.mismatch_notes || 'Variance detected between PO, GRN accepted goods, and invoice totals.'}
              </div>
            </div>
          )}

          {invoice.match_status === 'APPROVED' && (
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, color: '#1e40af' }}>
              <Icon d={ic.checkCircle} size={18} color="#2563eb" />
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                This invoice has been reviewed and approved for payment by {invoice.approved_by_name || 'Management'}.
              </div>
            </div>
          )}
        </div>

        {/* ── METADATA & LINKED RECORDS GRID ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Invoice Information */}
          <div style={card}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}`, paddingBottom: 10 }}>
              Invoice Details
            </h3>
            <InfoRow label="Invoice Number" value={invoice.invoice_number} />
            <InfoRow label="Invoice Date" value={fmtDate(invoice.invoice_date)} />
            <InfoRow label="Due Date" value={fmtDate(invoice.due_date)} />
            <InfoRow label="Base Amount" value={`₹${fmt(invoice.amount)}`} />
            <InfoRow label="Tax Amount" value={`₹${fmt(invoice.tax_amount)}`} />
            <InfoRow label="Total Amount" value={`₹${fmt(invoice.total_amount)}`} />
            <InfoRow label="Created At" value={fmtDate(invoice.created_at)} />
            {invoice.approved_by_name && <InfoRow label="Approved By" value={invoice.approved_by_name} />}
          </div>

          {/* Linked Documents & Attachments */}
          <div style={card}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}`, paddingBottom: 10 }}>
              Linked Documents & Attachment
            </h3>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#64748b', marginBottom: 6 }}>Linked Purchase Order:</div>
              {invoice.po ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: '#f8fafc', border: `1px solid ${BORDER}`, borderRadius: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, color: PRIMARY }}>{invoice.po_number}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>Vendor: {invoice.vendor_code}</div>
                  </div>
                  <button
                    className="btn-outline"
                    style={{ ...btnOutline, padding: '5px 12px', fontSize: 12 }}
                    onClick={() => navigate(`/${role}/purchase/purchase-orders/${invoice.po}`)}
                  >
                    View PO
                  </button>
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: '#9ca3af' }}>No Purchase Order linked.</p>
              )}
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#64748b', marginBottom: 6 }}>Linked Goods Receipt (GRN):</div>
              {invoice.grn ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: '#f8fafc', border: `1px solid ${BORDER}`, borderRadius: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, color: PRIMARY }}>{invoice.grn_number}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>Warehouse Receipt</div>
                  </div>
                  <button
                    className="btn-outline"
                    style={{ ...btnOutline, padding: '5px 12px', fontSize: 12 }}
                    onClick={() => navigate(`/${role}/purchase/grns/${invoice.grn}`)}
                  >
                    View GRN
                  </button>
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: '#9ca3af' }}>No GRN linked.</p>
              )}
            </div>

            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#64748b', marginBottom: 6 }}>Scanned Invoice Document:</div>
              {invoice.attachment_url || invoice.attachment ? (
                <a
                  href={invoice.attachment_url || invoice.attachment}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 7,
                    background: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe',
                    padding: '8px 14px', borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: 'none',
                  }}
                >
                  <Icon d={ic.download} size={15} color="#2563eb" /> Download / View Scanned Invoice
                </a>
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: '#9ca3af' }}>No invoice document uploaded.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </Page>
  )
}
