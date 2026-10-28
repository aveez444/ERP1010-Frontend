import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import { useServerList, useDebounced, usePageReset, fetchAllRows } from '../../api/useServerList'
import ListPager from '../../components/ListPager'
import Toast from '../../components/Toast'
import NewEnquiryModal from '../../components/modals/NewEnquiryModal'
import { printEnquiryReport } from '../../components/PrintEnquiryReport'
import { exportToPDF } from '../../components/ExportToPDF'
import { SkeletonRows } from '../../components/PageSkeleton'
import { ModuleEyebrow, Page } from '../../components/erp/ErpUI'

const STATUS_COLORS = {
  'NEW':         { bg: '#E2F1FF', color: '#1E88E5', dot: '#1E88E5', label: 'New Enquiry' },
  'PENDING':     { bg: '#FFF6E5', color: '#F39C12', dot: '#F39C12', label: 'Pending Enquiry' },
  'NEGOTIATION': { bg: '#FAE7FF', color: '#8E24AA', dot: '#8E24AA', label: 'Under Negotiation' },
  'QUOTED':      { bg: '#E8F5E9', color: '#43A047', dot: '#43A047', label: 'Quoted Enquiry' },
  'PO_RECEIVED': { bg: '#EEFFEE', color: '#43A047', dot: '#43A047', label: 'PO Received' },
  'LOST':        { bg: '#FFF5F5', color: '#E53935', dot: '#E53935', label: 'Enquiry Lost' },
  'REGRET':      { bg: '#FFF6EB', color: '#FB8C00', dot: '#FB8C00', label: 'Regret' },
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: '#f3f4f6', color: '#6b7280', dot: '#9ca3af', label: status }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      background: s.bg, color: s.color, padding: '3px 10px',
      borderRadius: 12, fontSize: '11px', fontWeight: 600,
      fontFamily: "'Inter', 'Segoe UI', sans-serif", border: `1px solid ${s.dot}33`, whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: s.dot }} />
      {s.label}
    </span>
  )
}

function PriorityFlags({ priority }) {
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {[
        { key: 'LOW',    color: '#22c55e' },
        { key: 'MEDIUM', color: '#f59e0b' },
        { key: 'HIGH',   color: '#ef4444' },
      ].map(({ key, color }) => (
        <svg key={key} width="13" height="13" viewBox="0 0 24 24"
          fill={priority === key ? color : '#e5e7eb'}
          stroke={priority === key ? color : '#d1d5db'} strokeWidth={1.5}>
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" />
        </svg>
      ))}
    </div>
  )
}

function FloatingInput({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div style={{ position: 'relative', flex: '1 1 160px', minWidth: 130 }}>
      <span style={{ position: 'absolute', top: -9, left: 10, background: '#f4f6fb', padding: '0 4px', fontSize: '11px', color: '#6b7280', fontFamily: "'Inter', 'Segoe UI', sans-serif", zIndex: 1, pointerEvents: 'none' }}>
        {label}
      </span>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 7, fontSize: '13px', fontFamily: "'Inter', 'Segoe UI', sans-serif", outline: 'none', background: '#fff', boxSizing: 'border-box' }}
      />
    </div>
  )
}

const thStyle = {
  padding: '12px 14px', fontSize: '12px', fontWeight: 700,
  fontFamily: "'Inter', 'Segoe UI', sans-serif", color: '#fff', textAlign: 'left', whiteSpace: 'nowrap',
}
const tdStyle = {
  padding: '11px 14px', fontSize: '12px', fontFamily: "'Inter', 'Segoe UI', sans-serif",
  color: '#232323', borderRight: '0.5px solid #E5E5E5', whiteSpace: 'nowrap',
}
const outlineBtn = {
  display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px',
  border: '1px solid #d1d5db', borderRadius: 7, background: '#fff',
  fontSize: '13px', fontWeight: 600, cursor: 'pointer', color: '#374151',
  fontFamily: "'Inter', 'Segoe UI', sans-serif", whiteSpace: 'nowrap',
}
const primaryBtn = {
  display: 'flex', alignItems: 'center', gap: 7, padding: '9px 18px',
  border: 'none', borderRadius: 7, background: '#122C41',
  fontSize: '13px', fontWeight: 600, cursor: 'pointer', color: '#fff',
  fontFamily: "'Inter', 'Segoe UI', sans-serif", whiteSpace: 'nowrap',
}

const TABLE_HEADERS = [
  'Enquiry Number', 'Date', 'Target Date Submission', 'Entity Name',
  'Prospective Value', 'Phone (Mobile)', 'Enq. Type', 'Status',
  'Sales Rep (Site)', 'Assigned To', 'Inside Sales (Reg.)', 'Regional Manager', 'Priority', 'Source of Enquiry', 'Location', 'Days Since Activity',
]

// ── Helper functions for names ────────────────────────────────────────────
function getSalesRepSiteName(enquiry, usersMap = {}) {
  if (enquiry.sales_rep_name) {
    return enquiry.sales_rep_name;
  }
  if (enquiry.sales_rep) {
    return usersMap[enquiry.sales_rep] || `User ${enquiry.sales_rep}`;
  }
  return 'Direct';
}

function getAssignedToName(enquiry, usersMap = {}) {
  if (enquiry.assigned_to_name) {
    return enquiry.assigned_to_name;
  }
  if (enquiry.assigned_to) {
    return usersMap[enquiry.assigned_to] || `User ${enquiry.assigned_to}`;
  }
  return '—';
}

function getCreatedByName(enquiry, usersMap = {}) {
  if (enquiry.created_by_name) {
    return enquiry.created_by_name;
  }
  if (enquiry.created_by) {
    return usersMap[enquiry.created_by] || `User ${enquiry.created_by}`;
  }
  return '—';
}

export default function ManagerEnquiryAllList() {
  const navigate = useNavigate()
  const [showModal, setShowModal] = useState(false)
  const [toast, setToast] = useState(null)
  const [search, setSearch] = useState('')
  const [location, setLocation] = useState('')
  const [date, setDate] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterCreatedBy, setFilterCreatedBy] = useState('') // New filter
  const [showFilters, setShowFilters] = useState(false)
  const [users, setUsers] = useState({}) // Cache for user names

  const [filterAll,     setFilterAll]     = useState(true)
  const [isOpen,        setIsOpen]        = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const handleClickOutside = (e) => {
      if (!e.target.closest('.rm-dropdown-container')) {
        setIsOpen(false)
      }
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [isOpen])

  const fetchEmployees = useCallback(() => {
    api.get('/accounts/tenant/employees/')
      .then(empRes => {
        const empData = empRes.data || [];
        const userMap = {};
        empData.forEach(emp => {
          userMap[emp.id] = emp.username;
        });
        setUsers(userMap);
      })
      .catch(err => console.error('Failed to fetch employees/users:', err));
  }, []);

  useEffect(() => { fetchEmployees() }, [fetchEmployees])

  // The server filters, sorts (newest first) and pages; we only receive the rows on screen
  const PAGE_SIZE = 25
  const filters = {
    search: useDebounced(search.trim()),
    location: useDebounced(location.trim()),
    enquiry_date: date,
    status: filterStatus,
    created_by: filterCreatedBy,
    scope: filterAll ? '' : 'mine',
  }
  const [page, setPage] = usePageReset(JSON.stringify(filters))
  const { rows: filtered, count, loading, fetching, reload: fetchAll } =
    useServerList('/enquiries/', filters, { page, pageSize: PAGE_SIZE })
  const allMatching = () => fetchAllRows('/enquiries/', filters)

  // "Created By" dropdown: [{ id, name }] from the server, not built from the whole list
  const [creatorsList, setCreatorsList] = useState([])
  useEffect(() => {
    api.get('/enquiries/filter_options/')
      .then(r => setCreatorsList(r.data?.created_by || []))
      .catch(() => {})
  }, [])
  const creatorName = creatorsList.find(c => String(c.id) === String(filterCreatedBy))?.name || filterCreatedBy

  const handleExport = async () => {
    const headers = TABLE_HEADERS
    const rows = (await allMatching()).map(e => {
      const cs = e.customer_detail || {}
      const companyName = cs.company_name || cs.entity_name || '—'
      const locationStr = [cs.city, cs.state, cs.country].filter(Boolean).join(', ') || '—'
      return [
        e.enquiry_number, e.enquiry_date, e.target_submission_date,
        companyName,
        e.prospective_value ? `${e.currency || 'INR'} ${e.prospective_value}` : '',
        cs.phone || cs.telephone_primary || '',
        e.enquiry_type, e.status,
        getSalesRepSiteName(e, users),
        getAssignedToName(e, users),
        getCreatedByName(e, users),
        e.regional_manager_name || '—',
        e.priority,
        e.source_of_enquiry,
        locationStr,
        e.days_since_activity ?? '',
      ].map(v => v || '')
    })
    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'all-enquiries.csv'; a.click()
  }

  const handlePrint = async () => {
  printEnquiryReport(await allMatching(), null) // Pass null for stats since this component doesn't have stats
}

  const handlePDFDownload = async () => {
    exportToPDF(await allMatching(), null) // Pass null for stats since this component doesn't have stats
  }

  return (
    <Page>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingTop: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => navigate('/manager/enquiries')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#122C41', display: 'flex' }}>
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div style={{ minWidth: 0 }}><ModuleEyebrow /><h2 style={{ fontSize: '20px', fontWeight: 700, color: '#122C41', margin: 0, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
            Enquiry Stats ({count})
          </h2></div>
        </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {/* <button onClick={handlePrint} style={outlineBtn}>
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              Print Report
            </button> */}
            <button onClick={handlePDFDownload} style={outlineBtn}>
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path d="M12 10v6m0 0l-3-3m3 3l3-3m-6 6h6M4 4h16v16H4z" />
              </svg>
              Download PDF
            </button>
            <button onClick={handleExport} style={outlineBtn}>
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              Export to Excel
            </button>
            <button onClick={() => setShowModal(true)} style={primaryBtn}>
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              New Enquiry
            </button>
          </div>
      </div>

      {/* Search row */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <FloatingInput label="Search Enquiry" value={search} onChange={setSearch} placeholder="Enter Enquiry Name / Number" />
        <FloatingInput label="Location" value={location} onChange={setLocation} placeholder="Enter Location" />
        <FloatingInput label="Date" value={date} onChange={setDate} type="date" />
        
        <div className="rm-dropdown-container" style={{ position: 'relative', flex: '1 1 160px', minWidth: 130 }}>
          <span style={{ position: 'absolute', top: -9, left: 10, background: '#f4f6fb', padding: '0 4px', fontSize: '11px', color: '#6b7280', fontFamily: "'Inter', 'Segoe UI', sans-serif", zIndex: 1, pointerEvents: 'none' }}>
            Regional Manager
          </span>
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #d1d5db',
              borderRadius: 7,
              fontSize: '13px',
              fontFamily: "'Inter', 'Segoe UI', sans-serif",
              outline: 'none',
              background: '#fff',
              boxSizing: 'border-box',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              height: '38px'
            }}
          >
            <span>{filterAll ? 'All' : 'My Enquiries'}</span>
            <span style={{ fontSize: 9, color: '#6b7280' }}>▼</span>
          </button>
          {isOpen && (
            <div style={{
              position: 'absolute', top: '100%', left: 0, right: 0,
              background: '#fff', border: '1px solid #d1d5db', borderRadius: 7,
              padding: '10px 12px', zIndex: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
              marginTop: 4, display: 'flex', alignItems: 'center', gap: 8
            }}>
              <input 
                type="checkbox" 
                id="filter-all-checkbox"
                checked={filterAll} 
                onChange={(e) => setFilterAll(e.target.checked)} 
                style={{ cursor: 'pointer' }}
              />
              <label htmlFor="filter-all-checkbox" style={{ fontSize: 13, fontWeight: 500, cursor: 'pointer', color: '#374151', userSelect: 'none', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
                All
              </label>
            </div>
          )}
        </div>

        <button style={outlineBtn}>
          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" strokeLinecap="round" />
          </svg>
          Search
        </button>
        <button
          onClick={() => setShowFilters(f => !f)}
          style={{ ...outlineBtn, background: showFilters ? '#122C41' : '#fff', color: showFilters ? '#fff' : '#374151', borderColor: showFilters ? '#122C41' : '#d1d5db' }}
        >
          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <line x1="4" y1="6" x2="20" y2="6" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="11" y1="18" x2="13" y2="18" />
          </svg>
          Filters
        </button>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 14px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#6b7280', fontFamily: "'Inter', 'Segoe UI', sans-serif", marginRight: 8 }}>Status:</span>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: '12px', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}
            >
              <option value="">All</option>
              <option value="NEW">New Enquiry</option>
              <option value="PENDING">Pending Enquiry</option>
              <option value="NEGOTIATION">Under Negotiation</option>
              <option value="QUOTED">Quoted Enquiry</option>
              <option value="PO_RECEIVED">PO Received</option>
              <option value="LOST">Enquiry Lost</option>
              <option value="REGRET">Regret</option>
            </select>
          </div>
          
          <div>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#6b7280', fontFamily: "'Inter', 'Segoe UI', sans-serif", marginRight: 8 }}>Created By:</span>
            <select
              value={filterCreatedBy}
              onChange={e => setFilterCreatedBy(e.target.value)}
              style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: '12px', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}
            >
              <option value="">All Users</option>
              {creatorsList.map(creator => (
                <option key={creator.id} value={creator.id}>{creator.name}</option>
              ))}
            </select>
          </div>
          
          <button
            onClick={() => { setFilterStatus(''); setFilterCreatedBy(''); setLocation(''); setDate(''); setSearch('') }}
            style={{ padding: '4px 12px', borderRadius: 20, border: '1px solid #fca5a5', background: '#fff', color: '#dc2626', fontSize: 12, fontWeight: 500, cursor: 'pointer', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}
          >
            Clear All
          </button>
        </div>
      )}

      {/* Active filters chips */}
      {(filterStatus || filterCreatedBy) && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {filterStatus && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: '#eff6ff', color: '#122C41',
              padding: '4px 12px', borderRadius: 20,
              fontSize: 12, fontWeight: 500, border: '1px solid #bfdbfe',
            }}>
              Status: {STATUS_COLORS[filterStatus]?.label || filterStatus}
              <button onClick={() => setFilterStatus('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#93c5fd', fontSize: 14, lineHeight: 1, padding: 0 }}>×</button>
            </span>
          )}
          {filterCreatedBy && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: '#eff6ff', color: '#122C41',
              padding: '4px 12px', borderRadius: 20,
              fontSize: 12, fontWeight: 500, border: '1px solid #bfdbfe',
            }}>
              Created By: {creatorName}
              <button onClick={() => setFilterCreatedBy('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#93c5fd', fontSize: 14, lineHeight: 1, padding: 0 }}>×</button>
            </span>
          )}
        </div>
      )}

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #E5E5E5', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1500 }}>
            <thead>
              <tr style={{ background: '#122C41' }}>
                {TABLE_HEADERS.map(h => <th key={h} style={thStyle}>{h}</th>)}
               </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows cols={TABLE_HEADERS.length} />
              ) : filtered.length === 0 ? (
                <tr><td colSpan={TABLE_HEADERS.length} style={{ padding: '52px', textAlign: 'center', color: '#9ca3af', fontSize: '14px', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>No enquiries found.</td></tr>
              ) : (
                filtered.map((enq, i) => {
                  const cs = enq.customer_detail || {}
                  const companyName = cs.company_name || cs.entity_name || '—'
                  const locationStr = [cs.city, cs.state, cs.country].filter(Boolean).join(', ') || '—'
                  const salesRepSite = enq.sales_rep_name || users[enq.sales_rep] || (enq.sales_rep ? `User ${enq.sales_rep}` : 'Direct');
                  const assignedName = enq.assigned_to_name || users[enq.assigned_to] || (enq.assigned_to ? `User ${enq.assigned_to}` : '—');
                  const createdByName = enq.created_by_name || users[enq.created_by] || (enq.created_by ? `User ${enq.created_by}` : '—');
                  
                  return (
                    <tr
                      key={enq.id}
                      onClick={() => navigate(`/manager/enquiries/${enq.id}`)}
                      style={{ background: i % 2 === 0 ? '#FAF9F9' : '#FFFFFF', borderBottom: '0.5px solid #E5E5E5', cursor: 'pointer' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#EEF3FF'}
                      onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? '#FAF9F9' : '#FFFFFF'}
                    >
                      <td style={{ ...tdStyle, color: '#122C41', fontWeight: 700 }}>{enq.enquiry_number}</td>
                      <td style={tdStyle}>{enq.enquiry_date || '—'}</td>
                      <td style={tdStyle}>{enq.target_submission_date || '—'}</td>
                      <td style={tdStyle}>{companyName}</td>
                      <td style={tdStyle}>{enq.prospective_value ? `${enq.currency || 'INR'} ${Number(enq.prospective_value).toLocaleString('en-IN')}` : '—'}</td>
                      <td style={tdStyle}>{cs.phone || cs.telephone_primary || '—'}</td>
                      <td style={tdStyle}>{enq.enquiry_type || '—'}</td>
                      <td style={tdStyle}><StatusBadge status={enq.status} /></td>
                      <td style={tdStyle}>{salesRepSite}</td>
                      <td style={tdStyle}>{assignedName}</td>
                      <td style={tdStyle}>{createdByName}</td>
                      <td style={tdStyle}>{enq.regional_manager_name || '—'}</td>
                      <td style={tdStyle}><PriorityFlags priority={enq.priority} /></td>
                      <td style={tdStyle}>{enq.source_of_enquiry || '—'}</td>
                      <td style={tdStyle}>{locationStr}</td>
                      <td style={{ ...tdStyle, borderRight: 'none', textAlign: 'center' }}>{enq.days_since_activity ?? '—'}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <ListPager page={page} pageSize={PAGE_SIZE} count={count} onPage={setPage} fetching={fetching} />
      </div>

      <NewEnquiryModal open={showModal} onClose={() => setShowModal(false)} onSuccess={(num) => { setToast(`${num} created successfully!`); fetchAll() }} />
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
    </Page>
  )
}