import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import Toast from '../../components/Toast'
import EditQuoteModal from '../../components/modals/EditQuoteModal'
import { ModuleEyebrow, Page } from '../../components/erp/ErpUI'

// ── Styles (scoped by .qd) ────────────────────────────────────────────────────
const CSS = `
.qd{font-family:'Inter','Segoe UI',sans-serif;color:#232323}
.qd *{box-sizing:border-box}
.qd-layout{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:24px;align-items:start}
.qd-main{display:flex;flex-direction:column;gap:18px;min-width:0}
.qd-aside{position:sticky;top:16px;display:flex;flex-direction:column;gap:16px}
.qd-head{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:16px}
.qd-titlerow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.qd-title{font-size:22px;font-weight:800;color:#122C41;margin:0;letter-spacing:.2px}
.qd-sub{display:flex;gap:16px;flex-wrap:wrap;margin-top:4px;font-size:13px;color:#6b7280}
.qd-sub span{display:inline-flex;align-items:center;gap:5px}
.qd-actions{display:flex;gap:8px;flex-wrap:wrap}
.qd-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:10px 18px;border-radius:8px;font:600 13px Lato,sans-serif;cursor:pointer;border:1px solid #d1d5db;background:#fff;color:#374151;transition:background .15s,box-shadow .15s}
.qd-btn:hover:not(:disabled){background:#f3f4f6}
.qd-btn:disabled{opacity:.6;cursor:not-allowed}
.qd-btn:focus-visible,.qd-tab:focus-visible{outline:2px solid #1E88E5;outline-offset:2px}
.qd-btn.navy{background:#122C41;border-color:#122C41;color:#fff}
.qd-btn.navy:hover:not(:disabled){background:#0d2132}
.qd-btn.green{background:#16a34a;border-color:#16a34a;color:#fff;box-shadow:0 1px 3px rgba(22,163,74,.35)}
.qd-btn.green:hover:not(:disabled){background:#15803d}
.qd-btn.red{border-color:#ef4444;color:#dc2626}
.qd-btn.red:hover:not(:disabled){background:#fef2f2}
.qd-btn.solidred{background:#ef4444;border-color:#ef4444;color:#fff}
.qd-btn.solidred:hover:not(:disabled){background:#dc2626}
.qd-btn.block{width:100%}
.qd-strip{display:grid;grid-template-columns:1.5fr repeat(4,minmax(0,1fr));gap:12px;margin-bottom:20px}
.qd-stat{display:flex;align-items:center;gap:12px;padding:14px 16px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;min-width:0}
.qd-stat .ic{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;flex-shrink:0;background:var(--bg);color:var(--fg)}
.qd-stat .t{min-width:0}
.qd-stat .qd-lbl{margin:0}
.qd-stat b{display:block;font-size:15px;font-weight:700;color:#122C41;margin-top:2px;white-space:nowrap}
.qd-stat small{display:block;font-size:11.5px;font-weight:600;color:var(--fg);margin-top:1px}
.qd-stat.amount{background:#122C41;border-color:#122C41}
.qd-stat.amount .ic{background:rgba(255,255,255,.14);color:#fff}
.qd-stat.amount .qd-lbl{color:#9db4c7}
.qd-stat.amount b{color:#fff;font-size:21px;font-weight:800}
.qd-stat.amount small{color:#9db4c7}
.qd-stat.late{border-color:#fecaca;background:#fffafa}
@media (max-width:900px){.qd-strip{grid-template-columns:repeat(2,minmax(0,1fr))}.qd-stat.amount{grid-column:1/-1}}
.qd-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:thin}
.qd-tab{flex-shrink:0;padding:9px 16px;border-radius:999px;border:1px solid transparent;background:transparent;font:500 13.5px Lato,sans-serif;color:#6b7280;cursor:pointer}
.qd-tab:hover{background:#eef1f5}
.qd-tab.on{background:#fff;border-color:#d7dde5;color:#122C41;font-weight:700;box-shadow:0 1px 2px rgba(16,24,40,.06)}
.qd-card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:20px 24px}
.qd-card h3{margin:0 0 16px;font-size:15px;font-weight:700;color:#122C41}
.qd-card h4{margin:0 0 10px;font-size:13px;font-weight:700;color:#122C41}
.qd-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px 28px}
.qd-fields .wide{grid-column:1/-1}
.qd-lbl{font-size:12px;font-weight:600;color:#6b7280;margin-bottom:3px}
.qd-val{font-size:13.5px;font-weight:600;color:#1f2937;overflow-wrap:anywhere;white-space:pre-wrap}
.qd-val.soft{font-weight:400;color:#4b5563}
.qd-sep{border:0;border-top:1px solid #f0f1f3;margin:20px 0}
.qd-tablewrap{overflow-x:auto;border:1px solid #e5e7eb;border-radius:10px;-webkit-overflow-scrolling:touch}
.qd-table{width:100%;border-collapse:collapse;font-size:12.5px}
.qd-table th{background:#122C41;color:#fff;font-weight:700;text-align:left;padding:11px 12px;white-space:nowrap}
.qd-table td{padding:11px 12px;border-bottom:1px solid #f0f1f3;vertical-align:top;white-space:nowrap}
.qd-table td.wrap{white-space:normal;min-width:260px;line-height:1.45}
.qd-table .num{text-align:right;font-variant-numeric:tabular-nums}
.qd-table tbody tr:nth-child(even){background:#fafbfc}
.qd-table tbody tr:last-child td{border-bottom:0}
.qd-totals{margin:14px 0 0 auto;max-width:360px;display:flex;flex-direction:column;gap:6px;font-size:13px}
.qd-totals div{display:flex;justify-content:space-between;gap:16px;color:#4b5563}
.qd-totals .grand{border-top:1px solid #e5e7eb;padding-top:8px;margin-top:2px;font-size:15px;font-weight:800;color:#122C41}
.qd-check{display:flex;align-items:center;gap:10px;padding:10px 14px;border:1px solid #e5e7eb;border-radius:8px;background:#fafafa;font-size:13px;font-weight:600;color:#4b5563}
.qd-check.on{background:#f0fdf4;border-color:#bbf7d0;color:#14532d}
.qd-check i{width:20px;height:20px;border-radius:50%;background:#d1d5db;color:#fff;font-size:11px;font-style:normal;display:grid;place-items:center;flex-shrink:0}
.qd-check.on i{background:#22c55e}
.qd-row{display:flex;gap:12px;align-items:center;padding:10px 14px;background:#fafafa;border:1px solid #e5e7eb;border-radius:8px;font-size:13px;font-weight:500}
.qd-file{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border:1px solid #e5e7eb;border-radius:10px;background:#fafafa}
.qd-file a{color:#6b7280;display:flex;padding:4px}
.qd-file a:hover{color:#122C41}
.qd-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 14px;border-radius:20px;font-size:12px;font-weight:600;border:1px solid}
.qd-panel{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:18px 20px;display:flex;flex-direction:column;gap:12px}
.qd-panel>strong{font-size:14px;color:#122C41}
.qd-select,.qd-text{width:100%;padding:10px 12px;border:1px solid #d1d5db;border-radius:8px;font:13px Lato,sans-serif;color:#232323;background:#fff;outline:none}
.qd-select:focus,.qd-text:focus{border-color:#1E88E5;box-shadow:0 0 0 3px rgba(30,136,229,.15)}
.qd-text{resize:vertical}
.qd-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.qd-seg button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 0;border:1px solid #e5e7eb;border-radius:8px;background:#fff;font:600 12px Lato,sans-serif;color:#6b7280;cursor:pointer}
.qd-seg button:hover{background:#f9fafb}
.qd-meta{display:flex;justify-content:space-between;font-size:12.5px;color:#6b7280}
.qd-meta b{color:#122C41}
.qd-overlay{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:1000;display:grid;place-items:center;padding:16px}
.qd-modal{background:#fff;border-radius:14px;width:100%;max-width:460px;box-shadow:0 20px 60px rgba(0,0,0,.18);padding:24px}
.qd-modal h2{margin:0 0 10px;font-size:18px;color:#122C41}
.qd-modal p{margin:0 0 16px;font-size:13px;line-height:1.6;color:#6b7280}
.qd-modal .foot{display:flex;gap:10px;justify-content:flex-end;margin-top:18px}
@media (max-width:1100px){.qd-layout{grid-template-columns:minmax(0,1fr)}.qd-aside{position:static}}
`

// ── Helpers ───────────────────────────────────────────────────────────────────
const REVIEW = {
  UNDER_REVIEW: ['#FFF8E1', '#F59E0B', 'Pending'],
  APPROVED: ['#EEFFEE', '#43A047', 'Approved'],
  REJECTED: ['#FFF5F5', '#E53935', 'Rejected'],
}
const CLIENT = {
  DRAFT: ['#F3F4F6', '#6B7280', 'Draft'],
  SENT: ['#E2F1FF', '#1E88E5', 'Quoted'],
  UNDER_NEGOTIATION: ['#FAE7FF', '#8E24AA', 'Under Negotiation'],
  ACCEPTED: ['#EEFFEE', '#43A047', 'Accepted'],
  REJECTED_BY_CLIENT: ['#FFF5F5', '#E53935', 'Rejected by Client'],
}
const PRIORITIES = [
  { key: 'LOW', color: '#22c55e', label: 'Low' },
  { key: 'MEDIUM', color: '#f59e0b', label: 'Medium' },
  { key: 'HIGH', color: '#ef4444', label: 'High' },
]
const toPriorityKey = p => (p === 'HIGH' || p === 1 ? 'HIGH' : p === 'LOW' || p === 3 ? 'LOW' : 'MEDIUM')

const SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' }
const money = (v, cur = 'INR') => {
  if (v == null || v === '' || isNaN(Number(v))) return '—'
  return `${SYMBOLS[cur] || cur + ' '}${Number(v).toLocaleString('en-IN')}`
}
const dash = v => (v === 0 || v ? v : '—')

function Icon({ d, size = 14, color = 'currentColor', children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {d ? <path d={d} /> : children}
    </svg>
  )
}
function Flag({ color, active = true, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={active ? color : '#f3f4f6'} stroke={active ? color : '#d1d5db'} strokeWidth={1.5}>
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" />
    </svg>
  )
}

function StatusBadge({ status, external }) {
  const [bg, color, label] = (external ? CLIENT : REVIEW)[status] || ['#f3f4f6', '#6b7280', status || '—']
  return (
    <span className="qd-badge" style={{ background: bg, color, borderColor: color + '44' }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />
      {label}
    </span>
  )
}

const Card = ({ title, children }) => (
  <section className="qd-card">{title && <h3>{title}</h3>}{children}</section>
)
const Field = ({ label, value, wide, soft }) => (
  <div className={wide ? 'wide' : undefined}>
    <div className="qd-lbl">{label}</div>
    <div className={`qd-val${soft ? ' soft' : ''}`}>{dash(value)}</div>
  </div>
)
const Fields = ({ items }) => (
  <div className="qd-fields">{items.map(([label, value, wide]) => <Field key={label} label={label} value={value} wide={wide} />)}</div>
)
const Checks = ({ data }) => (
  <div className="qd-fields" style={{ gap: 10 }}>
    {Object.entries(data || {}).map(([k, v]) => (
      <div key={k} className={`qd-check${v ? ' on' : ''}`}><i>{v ? '✓' : '✕'}</i>{k}</div>
    ))}
  </div>
)
function DataTable({ cols, rows, min = 600 }) {
  return (
    <div className="qd-tablewrap">
      <table className="qd-table" style={{ minWidth: min }}>
        <thead><tr>{cols.map(c => <th key={c.h} className={c.num ? 'num' : undefined}>{c.h}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {cols.map(c => (
                <td key={c.h} className={[c.num && 'num', c.wrap && 'wrap'].filter(Boolean).join(' ') || undefined}>{dash(c.get(row, i))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
function FileCard({ url, title, sub }) {
  return (
    <div className="qd-file">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: '#EEF3FF', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          <Icon color="#122C41" size={16}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></Icon>
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="qd-lbl" style={{ margin: 0 }}>{sub}</div>
          <div title={title} style={{ fontSize: 13, fontWeight: 600, color: '#122C41', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>{title}</div>
        </div>
      </div>
      <div style={{ display: 'flex', flexShrink: 0 }}>
        <a href={url} target="_blank" rel="noopener noreferrer" title="Open"><Icon size={15}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></Icon></a>
        <a href={url} download title="Download"><Icon size={15}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></Icon></a>
      </div>
    </div>
  )
}
const FileGrid = ({ children }) => <div className="qd-fields" style={{ gap: 12 }}>{children}</div>

function Modal({ title, onClose, children, footer }) {
  return (
    <div className="qd-overlay" onClick={onClose}>
      <div className="qd-modal" onClick={e => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
        <div className="foot">{footer}</div>
      </div>
    </div>
  )
}

// ── Tab sections ──────────────────────────────────────────────────────────────
function CommercialTerms({ terms }) {
  if (!terms) return <Card title="Commercial Terms & Conditions"><div className="qd-val soft">No commercial terms added.</div></Card>
  const t = terms
  const milestones = t.payment_milestones || []
  const notes = t.special_notes || []
  const escalation = t.escalation_metrics || []
  const delivery = [t.delivery_period_weeks && `${t.delivery_period_weeks} Weeks`, t.delivery_basis && `(${t.delivery_basis})`].filter(Boolean).join(' ') || t.delivery
  const commissioning = t.commissioning_support
    ? `${t.commissioning_support}${t.commissioning_visits || t.commissioning_days ? ` (${t.commissioning_visits || 0} visits, ${t.commissioning_days || 0} days)` : ''}`
    : null
  const optional = [
    ['Technical specification note', t.technical_spec_note, true],
    ['Erection guidelines', t.erection_guidelines],
    ['Commissioning assistance', commissioning],
    ['Ordering information', t.ordering_info, true],
    ['Force majeure', t.force_majeure, true],
  ].filter(x => x[1])

  return (
    <Card title="Commercial Terms & Conditions">
      <Fields items={[
        ['Price basis', t.price_basis],
        ['Packing & forwarding', `${t.packing_forwarding || '—'}${t.packing_forwarding === 'Extra' && t.packing_extra_percentage ? ` (${t.packing_extra_percentage}%)` : ''}`],
        ['Freight', t.freight],
        ['Insurance', t.insurance],
        ['GST / Sales tax', t.gst_terms || t.sales_tax],
        ['Drawing approval', t.drawing_approval],
        ['Delivery', delivery],
        ['Inspection & dispatch', t.inspection],
        ['Price validity', t.price_validity || t.validity],
        ['PO cancellation', t.po_cancellation],
        ['Late delivery charges', t.late_delivery_charges],
        ['Cost overrun', t.cost_over_run],
        ['Country of origin certs', t.country_origin_material_certs],
        ['Warranty', t.warranty, true],
      ]} />
      {optional.length > 0 && <><hr className="qd-sep" /><Fields items={optional} /></>}
      {milestones.length > 0 && (
        <>
          <hr className="qd-sep" />
          <h4>10) Terms of payment</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {milestones.map((m, i) => (
              <div key={i} className="qd-row">
                <b style={{ color: '#1E88E5', minWidth: 44 }}>{m.percentage}%</b>
                <span>
                  {m.description || m.option_label || m.option}
                  {m.option === 'credit_days' && m.days_after_invoice ? ` - ${m.days_after_invoice} Days` : ''}
                  {m.option === 'letter_of_credit' && m.lc_usance_days ? ` - ${m.lc_usance_days} LC Days` : ''}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
      {notes.length > 0 && (
        <>
          <hr className="qd-sep" />
          <h4>11) Special notes</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {notes.map((n, i) => (
              <div key={i} className="qd-row">
                {n.percentage ? <b style={{ color: '#F59E0B' }}>{n.percentage}%</b> : null}
                <span>{n.description || n.option_label || n.option}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {escalation.length > 0 && (
        <>
          <hr className="qd-sep" />
          <h4>21) Escalation matrix</h4>
          <div className="qd-fields" style={{ gap: 12 }}>
            {escalation.map((e, i) => (
              <div key={i} className="qd-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                <b style={{ color: '#122C41' }}>{e.name}</b>
                <span style={{ color: '#6b7280', fontSize: 12 }}>{e.designation || 'Contact'}</span>
                <span>Phone: {e.phone || '—'}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  )
}

function FollowUps({ followUps }) {
  if (!followUps?.length) return <Card title="Follow ups"><div className="qd-val soft">No follow ups yet.</div></Card>
  return (
    <Card title={`Follow ups (${followUps.length})`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {followUps.map((fu, i) => (
          <div key={i} style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: '16px 20px', background: '#fafafa' }}>
            <div className="qd-meta" style={{ marginBottom: 12 }}>
              <b>Follow up #{i + 1}</b>
              {fu.created_at && <span>Created {new Date(fu.created_at).toLocaleDateString()}</span>}
            </div>
            <Fields items={[
              ['Follow up date', fu.follow_up_date],
              ['Contact person', fu.contact_person],
              ['Contact phone', fu.contact_phone],
              ['Contact email', fu.contact_email],
              ...(fu.remarks ? [['Remarks', fu.remarks, true]] : []),
            ]} />
          </div>
        ))}
      </div>
    </Card>
  )
}

function ProductTable({ q, cur }) {
  const items = q.line_items || []
  const rate = Number(q.exchange_rate)
  const inrNote = cur !== 'INR' && rate && rate !== 1
  return (
    <>
      <h4>Product details ({items.length})</h4>
      <DataTable min={1020} rows={items} cols={[
        { h: '#', get: (_, i) => i + 1 },
        { h: 'Job code', get: r => r.job_code },
        { h: 'Cust. part no', get: r => r.customer_part_no },
        { h: 'Part no.', get: r => r.part_no },
        { h: 'Name', wrap: true, get: r => r.product_name_snapshot },
        { h: 'HSN', get: r => r.hsn_snapshot },
        { h: 'Qty', num: true, get: r => r.quantity },
        { h: 'Unit', get: r => r.unit_snapshot },
        { h: 'Unit price', num: true, get: r => money(r.unit_price, cur) },
        { h: 'Total', num: true, get: r => money(r.line_total, cur) },
        { h: 'Tax', get: r => r.tax_group_code },
      ]} />
      <div className="qd-totals">
        <div><span>Subtotal</span><b>{money(q.total_amount, cur)}</b></div>
        <div><span>Tax</span><b>{money(q.tax_amount, cur)}</b></div>
        <div className="grand"><span>Grand total</span><span>{money(q.grand_total, cur)}</span></div>
        {inrNote && <div style={{ color: '#0369a1', justifyContent: 'flex-end' }}>≈ ₹{Math.round(Number(q.grand_total) * rate).toLocaleString('en-IN')} INR</div>}
      </div>
    </>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function ManagerQuotationDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [quotation, setQuotation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [sending, setSending] = useState(false)
  const [showSendConfirm, setShowSendConfirm] = useState(false)
  const [showApproveConfirm, setShowApproveConfirm] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectRemark, setRejectRemark] = useState('')
  const [approving, setApproving] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [employees, setEmployees] = useState([])
  const [selectedEmployee, setSelectedEmployee] = useState('')
  const [savingAssignment, setSavingAssignment] = useState(false)
  const [selectedPriority, setSelectedPriority] = useState('MEDIUM')
  const [savingPriority, setSavingPriority] = useState(false)
  const [managerRemark, setManagerRemark] = useState('')
  const [activeTab, setActiveTab] = useState('details')

  const applyData = d => {
    setQuotation(d)
    setSelectedPriority(toPriorityKey(d.enquiry_priority))
    setSelectedEmployee(d.assigned_to != null ? String(d.assigned_to) : '')
    setManagerRemark(d.manager_remark || '')
  }
  const refresh = async () => {
    const r = await api.get(`/quotations/${id}/`)
    applyData(r.data)
  }

  useEffect(() => {
    api.get(`/quotations/${id}/`)
      .then(r => applyData(r.data))
      .catch(() => navigate('/manager/quotations'))
      .finally(() => setLoading(false))

    // GET /api/accounts/tenant/employees/ → [{id, username, role, ...}]
    api.get('/accounts/tenant/employees/')
      .then(r => setEmployees(r.data || []))
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, navigate])

  const handleEditSuccess = async ({ quotationNumber }) => {
    await refresh()
    setToast(`${quotationNumber} updated successfully!`)
  }
  const handleApprove = async () => {
    setApproving(true)
    try {
      await api.post(`/quotations/${id}/approve/`)
      await refresh()
      setShowApproveConfirm(false)
      setToast(`${quotation.quotation_number} approved!`)
    } catch (err) { alert(err?.response?.data?.detail || 'Approval failed') }
    finally { setApproving(false) }
  }
  const handleReject = async () => {
    setRejecting(true)
    try {
      await api.post(`/quotations/${id}/reject/`, { manager_remark: rejectRemark })
      await refresh()
      setShowRejectModal(false)
      setRejectRemark('')
      setToast(`${quotation.quotation_number} rejected.`)
    } catch (err) { alert(err?.response?.data?.detail || 'Rejection failed') }
    finally { setRejecting(false) }
  }
  const handleSend = async () => {
    setSending(true)
    try {
      await api.post(`/quotations/${id}/send_to_client/`)
      await refresh()
      setShowSendConfirm(false)
      setToast(`${quotation.quotation_number} sent to client!`)
    } catch (err) { alert(err?.response?.data?.error || 'Must be Approved first.') }
    finally { setSending(false) }
  }
  const handleSaveAssignment = async () => {
    if (!selectedEmployee) return
    setSavingAssignment(true)
    try {
      const enquiryId = quotation.enquiry || quotation.enquiry_id
      await api.post(`/enquiries/${enquiryId}/assign/`, { assigned_to: selectedEmployee })
      await refresh()
      setToast('Assignment updated successfully!')
    } catch (err) {
      console.error(err)
      setToast(err?.response?.data?.message || 'Failed to update assignment')
    } finally { setSavingAssignment(false) }
  }
  const handleSavePriority = async () => {
    setSavingPriority(true)
    try {
      const enquiryId = quotation.enquiry || quotation.enquiry_id
      await api.patch(`/enquiries/${enquiryId}/`, { priority: selectedPriority })
      await refresh()
      setToast('Priority updated!')
    } catch { setToast('Failed to update priority') }
    finally { setSavingPriority(false) }
  }

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: '#9ca3af', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Loading...</div>
  if (!quotation) return null

  const q = quotation
  const isExternal = q.visibility === 'EXTERNAL'
  const canReview = q.review_status === 'UNDER_REVIEW'
  const canSend = q.review_status === 'APPROVED' && q.client_status !== 'SENT'
  const currentPriorityKey = toPriorityKey(q.enquiry_priority)
  const currentPriority = PRIORITIES.find(p => p.key === currentPriorityKey)
  const cur = q.currency || q.enquiry_currency || 'INR'
  const rate = Number(q.exchange_rate)
  const dueDate = q.enquiry_due_date || q.due_date
  const overdue = !!dueDate && canReview && new Date(dueDate) < new Date(new Date().toDateString())

  // ── Customer extraction (nested serializer) ──
  const customer = q.customer_detail || {}
  const pick = (v, byPrimary) => (Array.isArray(v) ? v.find(byPrimary) || v[0] : v)
  const primaryPoc = pick(customer.pocs, p => p.is_primary)
  const billing = pick(customer.addresses, a => a.address_type === 'BILLING')
  const pocName = q.enquiry_poc_name || q.enquiry?.poc_name || primaryPoc?.name || customer.contact_person || customer.company_name
  const pocDesignation = q.enquiry_poc_designation || q.enquiry?.poc_designation || primaryPoc?.designation || customer.designation
  const pocPhone = q.enquiry_poc_phone || q.enquiry?.poc_phone || primaryPoc?.phone || customer.phone_mobile || customer.telephone_primary
  const pocEmail = q.enquiry_poc_email || q.enquiry?.poc_email || primaryPoc?.email || customer.email
  const city = billing?.city || customer.city
  const state = billing?.state || customer.state
  const country = billing?.country || customer.country
  const fullAddress = [billing?.address_line || billing?.street, city, state, country].filter(Boolean).join(', ')
  const loc = [city, country].filter(Boolean).join(', ')
  const company = customer.company_name || q.customer_name

  // ── Attachments: "Category - name.ext" files are quotation documents ──
  const attachments = q.attachments || []
  const decodeName = url => decodeURIComponent(url?.split('/').pop() || '')
  const quoteDocs = attachments.filter(a => decodeName(a.file).indexOf(' - ') > 0)
  const otherFiles = attachments.filter(a => decodeName(a.file).indexOf(' - ') <= 0)

  // ── Tabs ──
  const scopeItems = q.scope_of_supply || []
  const hasScopeMatrix = Object.values(q.scope_boundary_matrix || {}).some(Boolean)
  const hasExclusions = Object.values(q.exclusions_deliverables || {}).some(Boolean)
  const warranty = Object.entries(q.warranty_matrix || {}).filter(([, v]) => v && v !== 'Excluded')
  const spares = q.recommended_spares || []
  const hasSupport = Object.values(q.after_sales_support || {}).some(Boolean)
  const tabs = [['details', 'Quotation details']]
  if (quoteDocs.length) tabs.push(['docs', 'Documents'])
  if (q.proposal_index && Object.keys(q.proposal_index).length) tabs.push(['proposal', 'Proposal index'])
  if (q.covering_letter_to || q.covering_letter_subject || q.covering_letter_body) tabs.push(['covering', 'Covering letter'])
  if (scopeItems.length || hasScopeMatrix) tabs.push(['scope', 'Scope of supply'])
  if (q.technical_compliance?.length) tabs.push(['tech', 'Technical compliance'])
  if (hasExclusions) tabs.push(['exclusions', 'Exclusions'])
  if (warranty.length || spares.length || hasSupport) tabs.push(['warranty', 'Warranty & support'])
  tabs.push(['terms', 'Commercial terms'], ['followups', 'Follow ups'])

  const employeeLabel = e => {
    const name = [e.first_name, e.last_name].filter(Boolean).join(' ')
    return name ? `${name} (${e.username})` : e.username
  }
  const assignmentChanged = selectedEmployee !== (q.assigned_to != null ? String(q.assigned_to) : '')

  return (
    <Page>
      <style>{CSS}</style>
      <header className="qd-head">
        <div style={{ minWidth: 0 }}>
          <div className="qd-titlerow">
            <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 className="qd-title">{q.quotation_number}</h1></div>
            <StatusBadge status={isExternal ? q.client_status : q.review_status} external={isExternal} />
            <span className="qd-badge" style={{ background: '#fff', color: currentPriority.color, borderColor: currentPriority.color + '55' }}>
              <Flag color={currentPriority.color} size={13} />{currentPriority.label} priority
            </span>
          </div>
          <div className="qd-sub">
            <span><Icon color="#9ca3af" size={13}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></Icon>{company || '—'}</span>
            {loc && <span><Icon color="#9ca3af" size={13}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></Icon>{loc}</span>}
          </div>
        </div>
        <div className="qd-actions">
          <button className="qd-btn" onClick={() => setShowEditModal(true)}>
            <Icon><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></Icon>
            Edit
          </button>
          {canReview && (
            <>
              <button className="qd-btn red" onClick={() => { setRejectRemark(managerRemark); setShowRejectModal(true) }}>
                <Icon><path d="M18 6L6 18M6 6l12 12" /></Icon>Reject
              </button>
              <button className="qd-btn green" onClick={() => setShowApproveConfirm(true)}>
                <Icon><polyline points="20 6 9 17 4 12" /></Icon>Approve
              </button>
            </>
          )}
          {canSend && (
            <button className="qd-btn navy" onClick={() => setShowSendConfirm(true)}>
              <Icon><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></Icon>
              Send to client
            </button>
          )}
        </div>
      </header>

      <div className="qd-strip">
        <div className="qd-stat amount">
          <span className="ic"><Icon size={19}><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></Icon></span>
          <div className="t">
            <div className="qd-lbl">Quotation amount</div>
            <b>{money(q.grand_total, cur)}</b>
            {cur !== 'INR' && rate && rate !== 1 && q.grand_total && <small>≈ ₹{Math.round(Number(q.grand_total) * rate).toLocaleString('en-IN')}</small>}
          </div>
        </div>
        <div className="qd-stat" style={{ '--bg': '#E2F1FF', '--fg': '#1E88E5' }}>
          <span className="ic"><Icon size={19}><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></Icon></span>
          <div className="t"><div className="qd-lbl">Quotation date</div><b>{q.created_at?.slice(0, 10) || '—'}</b></div>
        </div>
        <div className={`qd-stat${overdue ? ' late' : ''}`} style={overdue ? { '--bg': '#FFF5F5', '--fg': '#E53935' } : { '--bg': '#FFF3E0', '--fg': '#F59E0B' }}>
          <span className="ic"><Icon size={19}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></Icon></span>
          <div className="t"><div className="qd-lbl">Due date</div><b>{dueDate || '—'}</b>{overdue && <small>Overdue</small>}</div>
        </div>
        <div className="qd-stat" style={{ '--bg': '#EEFFEE', '--fg': '#43A047' }}>
          <span className="ic"><Icon size={19}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><polyline points="9 12 11 14 15 10" /></Icon></span>
          <div className="t"><div className="qd-lbl">Valid till</div><b>{q.valid_till_date || '—'}</b></div>
        </div>
        <div className="qd-stat" style={{ '--bg': '#FAE7FF', '--fg': '#8E24AA' }}>
          <span className="ic"><Icon size={19}><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></Icon></span>
          <div className="t"><div className="qd-lbl">Line items</div><b>{q.line_items?.length || 0}</b></div>
        </div>
      </div>

      <div className="qd-layout">
        {/* ── MAIN ── */}
        <div className="qd-main">
          {/* Tabs */}
          <div className="qd-tabs" role="tablist">
            {tabs.map(([key, label]) => (
              <button key={key} role="tab" aria-selected={activeTab === key} className={`qd-tab${activeTab === key ? ' on' : ''}`} onClick={() => setActiveTab(key)}>{label}</button>
            ))}
          </div>

          {activeTab === 'details' && (
            <>
              <Card title="Enquiry details">
                <Fields items={[
                  ['Entity name', company],
                  ['Contact person (POC)', pocName],
                  ['Designation', pocDesignation],
                  ['Company landline', customer.telephone_primary || q.phone_landline],
                  ['Contact mobile', pocPhone || q.phone_mobile],
                  ['Contact email', pocEmail || q.email],
                  ['Region', customer.region || q.region],
                  ['City', city || q.city],
                  ['State', state || q.state],
                  ['Detailed address', fullAddress || q.detailed_address, true],
                ]} />
              </Card>

              <Card title="Requirement details">
                <Fields items={[
                  ['Email subject', q.enquiry_subject || q.subject, true],
                  ['Enquiry number', q.enquiry_number || q.quotation_number],
                  ['Product / item', q.enquiry_product_name || q.product_name],
                  ['Prospective value', (q.enquiry_prospective_value || q.prospective_value) ? `INR ${Number(q.enquiry_prospective_value || q.prospective_value).toLocaleString('en-IN')}` : null],
                  ['Inside sales (Reg.)', q.enquiry_created_by],
                  ['Sales rep (Site)', q.sales_rep_name || q.enquiry_sales_rep || 'Direct Enquiry'],
                  ['Enquiry assigned to', q.assigned_to_name],
                  ['Regional manager', q.regional_manager_name],
                  ['Region', q.enquiry_region || customer.region || q.region],
                  ['Enquiry type', q.enquiry_type],
                  ['Order type', q.enquiry_order_type],
                  ['Division', q.enquiry_division],
                  ['Proposal engineer', q.proposal_engineer_name || q.enquiry_proposal_engineer],
                  ['Source of enquiry', q.enquiry_source || q.source_of_enquiry],
                  ['Due date', q.enquiry_due_date || q.due_date],
                  ['Target DT submission', q.enquiry_target_date || q.target_submission_date],
                  ['Created at', q.enquiry_created_at ? new Date(q.enquiry_created_at).toLocaleDateString() : null],
                ]} />
              </Card>

              <Card title="Quotation details">
                <Fields items={[
                  ['Quote created by', q.assigned_to_name],
                  ['Quote days', q.quote_days != null ? `${q.quote_days} Days` : null],
                  ['Quotation number', q.quotation_number],
                  ['Quotation date', q.created_at?.slice(0, 10)],
                  ...(cur !== 'INR' && rate && rate !== 1
                    ? [['Exchange rate', `1 ${cur} = ₹${rate.toFixed(2)}${q.grand_total ? ` (≈ ₹${Math.round(Number(q.grand_total) * rate).toLocaleString('en-IN')} INR)` : ''}`]]
                    : []),
                ]} />
                {q.line_items?.length > 0 && (<><hr className="qd-sep" /><ProductTable q={q} cur={cur} /></>)}
              </Card>

              {otherFiles.length > 0 && (
                <Card title={`Attached files (${otherFiles.length})`}>
                  <FileGrid>
                    {otherFiles.map((a, i) => {
                      const name = a.file?.split('/').pop() || `File ${i + 1}`
                      return <FileCard key={i} url={a.file} title={decodeURIComponent(name)} sub={`${name.split('.').pop()?.toUpperCase() || 'FILE'} file`} />
                    })}
                  </FileGrid>
                </Card>
              )}
            </>
          )}

          {activeTab === 'docs' && (
            <Card title="Quotation documents">
              <FileGrid>
                {quoteDocs.map((d, i) => {
                  const name = decodeName(d.file)
                  const at = name.indexOf(' - ')
                  return <FileCard key={i} url={d.file} title={name.slice(at + 3)} sub={name.slice(0, at)} />
                })}
              </FileGrid>
            </Card>
          )}

          {activeTab === 'proposal' && <Card title="Proposal index"><Checks data={q.proposal_index} /></Card>}

          {activeTab === 'covering' && (
            <Card title="Covering letter">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {q.covering_letter_to && <Field label="To" value={q.covering_letter_to} />}
                {q.covering_letter_subject && <Field label="Subject" value={q.covering_letter_subject} />}
                {q.covering_letter_body && (
                  <div>
                    <div className="qd-lbl">Message</div>
                    <div className="qd-val soft" style={{ background: '#fafafa', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 20px', lineHeight: 1.6 }}>{q.covering_letter_body}</div>
                  </div>
                )}
              </div>
            </Card>
          )}

          {activeTab === 'scope' && (
            <>
              {scopeItems.length > 0 && (
                <Card title="Scope of supply">
                  <DataTable min={480} rows={scopeItems} cols={[
                    { h: 'Item / equipment description', wrap: true, get: s => s.item },
                    { h: 'Quantity', get: s => s.qty },
                  ]} />
                </Card>
              )}
              {hasScopeMatrix && <Card title="Scope boundary matrix"><Checks data={q.scope_boundary_matrix} /></Card>}
            </>
          )}

          {activeTab === 'tech' && (
            <Card title="Technical compliance matrix">
              <DataTable min={800} rows={q.technical_compliance || []} cols={[
                { h: 'Parameter', wrap: true, get: c => c.parameter },
                { h: 'Requirement', wrap: true, get: c => c.requirement },
                { h: 'Compliance', get: c => c.compliance },
                { h: 'Deviation / remarks', wrap: true, get: c => c.deviation },
              ]} />
            </Card>
          )}

          {activeTab === 'exclusions' && <Card title="Exclusions & deliverables"><Checks data={q.exclusions_deliverables} /></Card>}

          {activeTab === 'warranty' && (
            <>
              {warranty.length > 0 && <Card title="Warranty matrix"><Fields items={warranty} /></Card>}
              {spares.length > 0 && (
                <Card title="Recommended spares">
                  <DataTable min={600} rows={spares} cols={[
                    { h: 'Item name', wrap: true, get: s => s.item },
                    { h: 'Part number', get: s => s.part_no },
                    { h: 'Quantity', num: true, get: s => s.qty },
                    { h: 'Unit price', num: true, get: s => (s.unit_price ? money(s.unit_price, cur) : null) },
                  ]} />
                </Card>
              )}
              {hasSupport && <Card title="After sales support"><Checks data={q.after_sales_support} /></Card>}
            </>
          )}

          {activeTab === 'terms' && <CommercialTerms terms={q.terms} />}
          {activeTab === 'followups' && <FollowUps followUps={q.follow_ups} />}
        </div>

        {/* ── ASIDE ── */}
        <aside className="qd-aside">
          <div className="qd-panel">
            <strong>Review status</strong>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <StatusBadge status={q.review_status} external={false} />
              {isExternal && <StatusBadge status={q.client_status} external />}
            </div>
            {q.manager_remark && q.review_status === 'REJECTED' && (
              <div style={{ padding: '10px 12px', background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 8 }}>
                <div className="qd-lbl" style={{ color: '#ef4444' }}>Rejection remark</div>
                <div style={{ fontSize: 12.5, color: '#374151' }}>{q.manager_remark}</div>
              </div>
            )}
            <div className="qd-meta"><span>Quote days</span><b>{q.quote_days != null ? `${q.quote_days} Days` : '—'}</b></div>
            <div className="qd-meta"><span>Valid till</span><b>{q.valid_till_date || '—'}</b></div>
            <div className="qd-meta"><span>Visibility</span><b>{q.visibility || '—'}</b></div>
          </div>

          <div className="qd-panel">
            <strong>Assigned to</strong>
            <div className="qd-meta"><span>Enquiry</span><b>{q.enquiry_number || '—'}</b></div>
            <select className="qd-select" value={selectedEmployee} onChange={e => setSelectedEmployee(e.target.value)} aria-label="Assign to">
              <option value="">— Select employee —</option>
              {employees.map(emp => <option key={emp.id} value={String(emp.id)}>{employeeLabel(emp)}</option>)}
            </select>
            {assignmentChanged && (
              <button className="qd-btn navy block" onClick={handleSaveAssignment} disabled={savingAssignment || !selectedEmployee}>
                {savingAssignment ? 'Updating...' : 'Update assignment'}
              </button>
            )}
            <div className="qd-meta" style={{ borderTop: '1px solid #e5e7eb', paddingTop: 10 }}>
              <span>Current assignee</span><b>{q.assigned_to_name || 'Unassigned'}</b>
            </div>
          </div>

          <div className="qd-panel">
            <strong>Priority</strong>
            <div className="qd-seg">
              {PRIORITIES.map(({ key, color, label }) => {
                const on = selectedPriority === key
                return (
                  <button key={key} onClick={() => setSelectedPriority(key)} aria-pressed={on} style={on ? { borderColor: color, background: color + '14', color } : undefined}>
                    <Flag color={color} active={on} size={20} />{label}
                  </button>
                )
              })}
            </div>
            {selectedPriority !== currentPriorityKey && (
              <button className="qd-btn navy block" onClick={handleSavePriority} disabled={savingPriority}>
                {savingPriority ? 'Saving...' : 'Save priority'}
              </button>
            )}
          </div>

          <div className="qd-panel">
            <strong>Manager remarks</strong>
            <textarea className="qd-text" rows={4} value={managerRemark} onChange={e => setManagerRemark(e.target.value)} placeholder="Add manager remarks..." />
          </div>
        </aside>
      </div>

      {/* ── Modals ── */}
      <EditQuoteModal open={showEditModal} onClose={() => setShowEditModal(false)} quotation={quotation} onSuccess={handleEditSuccess} />

      {showApproveConfirm && (
        <Modal
          title="Approve quotation"
          onClose={() => setShowApproveConfirm(false)}
          footer={
            <>
              <button className="qd-btn" onClick={() => setShowApproveConfirm(false)}>Cancel</button>
              <button className="qd-btn green" onClick={handleApprove} disabled={approving}>{approving ? 'Approving...' : 'Approve quotation'}</button>
            </>
          }
        >
          <p>Approve <strong style={{ color: '#122C41' }}>{q.quotation_number}</strong>? It will be marked <strong>Approved</strong> and can then be sent to the client.</p>
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '12px 16px' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#15803d' }}>{q.quotation_number}</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>{company}</div>
            {q.grand_total && <div style={{ fontSize: 13, fontWeight: 600, color: '#122C41', marginTop: 4 }}>{money(q.grand_total, cur)}/-</div>}
          </div>
        </Modal>
      )}

      {showRejectModal && (
        <Modal
          title="Reject quotation"
          onClose={() => setShowRejectModal(false)}
          footer={
            <>
              <button className="qd-btn" onClick={() => setShowRejectModal(false)}>Back</button>
              <button className="qd-btn solidred" onClick={handleReject} disabled={rejecting}>{rejecting ? 'Rejecting...' : 'Reject quotation'}</button>
            </>
          }
        >
          <div style={{ background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 8, padding: '12px 16px', marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: '#122C41' }}>{q.quotation_number}</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>{company}</div>
          </div>
          <div className="qd-lbl">Manager remark (optional)</div>
          <textarea className="qd-text" rows={3} value={rejectRemark} onChange={e => setRejectRemark(e.target.value)} placeholder="Reason for rejection..." />
        </Modal>
      )}

      {showSendConfirm && (
        <Modal
          title="Send quotation"
          onClose={() => setShowSendConfirm(false)}
          footer={
            <>
              <button className="qd-btn" onClick={() => setShowSendConfirm(false)}>Cancel</button>
              <button className="qd-btn navy" onClick={handleSend} disabled={sending}>{sending ? 'Sending...' : 'Send quotation'}</button>
            </>
          }
        >
          <p>Send <strong style={{ color: '#122C41' }}>{q.quotation_number}</strong> to the client? Its status will change to <strong>Sent</strong>.</p>
        </Modal>
      )}

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </Page>
  )
}