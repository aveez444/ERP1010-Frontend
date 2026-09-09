// pages/shared/purchase/InvoiceList.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  filter: 'M22 3H2l8 9.46V19l4 2v-8.54z',
  chevR: 'M9 18l6-6-6-6',
  chevL: 'M15 18l-6-6 6-6',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  plus: 'M12 5v14M5 12h14',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  fileText: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8',
}

const MATCH_STATUS_COLORS = {
  PENDING: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8', label: 'Pending Match' },
  MATCHED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878', label: '3-Way Matched' },
  MISMATCH: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626', label: 'Mismatch Detected' },
  APPROVED: { bg: '#eff6ff', color: '#2563eb', dot: '#3b82f6', label: 'Approved' },
}

const PAYMENT_STATUS_COLORS = {
  UNPAID: { bg: '#fffbe6', color: '#c8860a', label: 'Unpaid' },
  PARTIAL: { bg: '#eff6ff', color: '#2563eb', label: 'Partial' },
  PAID: { bg: '#e6fff5', color: '#0a9e6e', label: 'Paid' },
}

function MatchBadge({ status }) {
  const s = MATCH_STATUS_COLORS[status] || MATCH_STATUS_COLORS.PENDING
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '4px 12px', borderRadius: 20,
      fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {s.label}
    </span>
  )
}

function PaymentBadge({ status }) {
  const s = PAYMENT_STATUS_COLORS[status] || PAYMENT_STATUS_COLORS.UNPAID
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '3px 10px', borderRadius: 12,
      fontSize: 11, fontWeight: 600,
    }}>
      {s.label}
    </span>
  )
}

const STAT_CARDS = [
  { label: 'Total Invoices', key: 'total' },
  { label: 'Pending Match', key: 'pending' },
  { label: 'Matched', key: 'matched' },
  { label: 'Mismatched', key: 'mismatch' },
  { label: 'Approved', key: 'approved' },
]

function StatCard({ label, value }) {
  return (
    <div style={{
      background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12,
      padding: '18px 20px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    }}>
      <p style={{ margin: 0, fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</p>
      <h2 style={{ margin: '6px 0 0', fontSize: 26, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.5px' }}>{value ?? 0}</h2>
    </div>
  )
}

const card = {
  background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14,
  padding: '20px 22px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
}

const btnPrimary = {
  background: PRIMARY, color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnOutline = {
  border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '9px 18px',
  borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

export default function InvoiceList({ role = 'employee' }) {
  const navigate = useNavigate()

  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [matchStatusFilter, setMatchStatusFilter] = useState('')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('')

  const [stats, setStats] = useState({ total: 0, pending: 0, matched: 0, mismatch: 0, approved: 0 })
  const [page, setPage] = useState(1)
  const pageSize = 15

  const fetchInvoices = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (matchStatusFilter) params.match_status = matchStatusFilter
      if (paymentStatusFilter) params.payment_status = paymentStatusFilter

      const res = await api.get('/purchase/vendor-invoices/', { params })
      const data = res.data?.results || res.data || []
      setInvoices(data)

      // Calculate stats
      const total = data.length
      const pending = data.filter(i => i.match_status === 'PENDING').length
      const matched = data.filter(i => i.match_status === 'MATCHED').length
      const mismatch = data.filter(i => i.match_status === 'MISMATCH').length
      const approved = data.filter(i => i.match_status === 'APPROVED').length

      setStats({ total, pending, matched, mismatch, approved })
    } catch (err) {
      console.error('Error fetching vendor invoices:', err)
      setError('Could not load vendor invoices.')
    } finally {
      setLoading(false)
    }
  }, [matchStatusFilter, paymentStatusFilter])

  useEffect(() => {
    fetchInvoices()
  }, [fetchInvoices])

  const filtered = invoices.filter(inv => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (inv.invoice_number && inv.invoice_number.toLowerCase().includes(q)) ||
      (inv.vendor_name && inv.vendor_name.toLowerCase().includes(q)) ||
      (inv.vendor_code && inv.vendor_code.toLowerCase().includes(q)) ||
      (inv.po_number && inv.po_number.toLowerCase().includes(q)) ||
      (inv.grn_number && inv.grn_number.toLowerCase().includes(q))
    )
  })

  const totalPages = Math.ceil(filtered.length / pageSize) || 1
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)

  const clearFilters = () => {
    setSearch('')
    setMatchStatusFilter('')
    setPaymentStatusFilter('')
    setPage(1)
  }

  const hasFilters = search || matchStatusFilter || paymentStatusFilter

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .filter-input {
          border: 1.5px solid ${BORDER}; border-radius: 8px; padding: 9px 12px;
          font-size: 13px; font-family: ${FONT}; width: 100%; background: #fff;
          color: #1e293b; outline: none; box-sizing: border-box;
        }
        .filter-input:focus { border-color: ${ACCENT}; box-shadow: 0 0 0 3px rgba(30,136,229,0.12); }
        .filter-label {
          position: absolute; top: -8px; left: 10px; background: #fff; padding: 0 4px;
          font-size: 11px; color: #64748b; font-weight: 600; pointer-events: none;
        }
        .row-hover:hover { background: #f8fafc; cursor: pointer; }
      `}</style>

      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 20px 60px' }}>

        {/* ── BANNER ── */}
        <div style={{
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.86), rgba(11,30,45,0.55)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: 16,
          padding: '28px 32px 105px',
          position: 'relative',
          marginBottom: 72,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.65)', margin: '0 0 6px', textTransform: 'uppercase' }}>
                Procurement
              </p>
              <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                Vendor Invoices & 3-Way Match
              </h1>
              <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, margin: '6px 0 0' }}>
                Record invoices and reconcile 3-way matching with Purchase Orders and Goods Receipts (GRN)
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={fetchInvoices}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  padding: '10px 18px',
                  borderRadius: 9,
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                  color: '#fff',
                  fontFamily: FONT,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  backdropFilter: 'blur(4px)',
                }}
              >
                <Icon d={ic.refresh} size={14} color="#fff" /> Refresh
              </button>
              <button
                onClick={() => navigate(`/${role}/purchase/invoices/new`)}
                style={{
                  background: '#fff',
                  border: 'none',
                  padding: '10px 22px',
                  borderRadius: 9,
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  color: PRIMARY,
                  fontFamily: FONT,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Icon d={ic.plus} size={15} color={PRIMARY} /> Record Invoice
              </button>
            </div>
          </div>

          {/* ── STAT CARDS ── */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 14,
            position: 'absolute',
            bottom: -50,
            left: 32,
            right: 32,
          }}>
            {STAT_CARDS.map(c => (
              <StatCard key={c.key} label={c.label} value={stats[c.key]} />
            ))}
          </div>
        </div>

      {/* ── MAIN CARD ── */}
      <div style={card}>
        {/* Filters */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 12, marginBottom: 18, alignItems: 'end' }}>
          <div style={{ position: 'relative' }}>
            <span className="filter-label">Search</span>
            <input
              className="filter-input"
              placeholder="Invoice #, vendor, PO #, GRN #..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
            />
          </div>

          <div style={{ position: 'relative' }}>
            <span className="filter-label">3-Way Match</span>
            <select
              className="filter-input"
              value={matchStatusFilter}
              onChange={e => { setMatchStatusFilter(e.target.value); setPage(1) }}
            >
              <option value="">All Match Statuses</option>
              <option value="PENDING">Pending Match</option>
              <option value="MATCHED">3-Way Matched</option>
              <option value="MISMATCH">Mismatch Detected</option>
              <option value="APPROVED">Approved</option>
            </select>
          </div>

          <div style={{ position: 'relative' }}>
            <span className="filter-label">Payment</span>
            <select
              className="filter-input"
              value={paymentStatusFilter}
              onChange={e => { setPaymentStatusFilter(e.target.value); setPage(1) }}
            >
              <option value="">All Payment Statuses</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIAL">Partially Paid</option>
              <option value="PAID">Paid</option>
            </select>
          </div>

          {hasFilters && (
            <button className="btn-outline" style={{ ...btnOutline, padding: '8px 14px' }} onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>
            {error}
          </div>
        )}

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: `2px solid ${BORDER}`, color: '#475569', textAlign: 'left' }}>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Invoice #</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Vendor</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>PO / GRN</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Invoice Date</th>
                <th style={{ padding: '12px 14px', fontWeight: 700 }}>Due Date</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, textAlign: 'right' }}>Total Amount</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, textAlign: 'center' }}>3-Way Match</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, textAlign: 'center' }}>Payment</th>
                <th style={{ padding: '12px 14px', fontWeight: 700, textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 50, color: '#94a3b8' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 18, height: 18, border: `2px solid ${BORDER}`, borderTopColor: PRIMARY, borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
                      Loading vendor invoices...
                    </div>
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 50, color: '#9ca3af' }}>
                    <Icon d={ic.fileText} size={36} color="#cbd5e1" />
                    <p style={{ marginTop: 10, fontSize: 14 }}>No vendor invoices found.</p>
                  </td>
                </tr>
              ) : (
                paginated.map(inv => (
                  <tr
                    key={inv.id}
                    className="row-hover"
                    onClick={() => navigate(`/${role}/purchase/invoices/${inv.id}`)}
                    style={{ borderBottom: `1px solid #f1f5f9` }}
                  >
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: PRIMARY }}>
                      {inv.invoice_number}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 600, color: '#1e293b' }}>{inv.vendor_name || '—'}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{inv.vendor_code}</div>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>
                      {inv.po_number && <div>PO: <span style={{ fontWeight: 600 }}>{inv.po_number}</span></div>}
                      {inv.grn_number && <div style={{ fontSize: 11, color: '#64748b' }}>GRN: {inv.grn_number}</div>}
                      {!inv.po_number && !inv.grn_number && '—'}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>{fmtDate(inv.invoice_date)}</td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>{fmtDate(inv.due_date)}</td>
                    <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: PRIMARY }}>
                      ₹{fmt(inv.total_amount)}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                      <MatchBadge status={inv.match_status} />
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                      <PaymentBadge status={inv.payment_status} />
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                      <button
                        className="btn-outline"
                        style={{ ...btnOutline, padding: '5px 12px', fontSize: 12 }}
                        onClick={() => navigate(`/${role}/purchase/invoices/${inv.id}`)}
                      >
                        <Icon d={ic.eye} size={13} /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, paddingTop: 14, borderTop: `1px solid ${BORDER}`, fontSize: 12.5, color: '#64748b' }}>
            <span>Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filtered.length)} of {filtered.length}</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="btn-outline"
                style={{ ...btnOutline, padding: '5px 10px' }}
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                <Icon d={ic.chevL} size={14} />
              </button>
              <button
                className="btn-outline"
                style={{ ...btnOutline, padding: '5px 10px' }}
                disabled={page >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              >
                <Icon d={ic.chevR} size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
  )
}
