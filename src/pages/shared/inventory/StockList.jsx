// pages/shared/inventory/StockList.jsx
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
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  box: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  alertTriangle: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  warehouse: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
}

const QC_STATUS_COLORS = {
  PENDING: { bg: '#fffbe6', color: '#c8860a', dot: '#f0a500' },
  PASSED: { bg: '#e6fff5', color: '#0a9e6e', dot: '#0fc878' },
  FAILED: { bg: '#fef2f2', color: '#dc2626', dot: '#dc2626' },
  ON_HOLD: { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
}

const QC_STATUS_LABELS = {
  PENDING: 'Pending QC',
  PASSED: 'QC Passed',
  FAILED: 'QC Failed',
  ON_HOLD: 'On Hold',
}

function QCStatusBadge({ status }) {
  const s = QC_STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '2px 10px', borderRadius: 12,
      fontSize: 11, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {QC_STATUS_LABELS[status] || status}
    </span>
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

function FloatInput({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div style={{ position: 'relative', flex: '1 1 180px', minWidth: 150 }}>
      <span style={{
        position: 'absolute', top: -9, left: 10, background: '#fff',
        padding: '0 4px', fontSize: 11, fontWeight: 600, color: '#9ca3af',
        fontFamily: FONT, zIndex: 1, letterSpacing: '.04em', textTransform: 'uppercase',
      }}>
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%', padding: '10px 14px',
          border: `1.5px solid ${BORDER}`, borderRadius: 8,
          fontSize: 13.5, fontFamily: FONT, color: '#111827',
          background: '#fff', boxSizing: 'border-box',
        }}
      />
    </div>
  )
}

export default function StockList({ role = 'employee' }) {
  const navigate = useNavigate()
  const isManager = role === 'manager'

  const [stockData, setStockData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [expandedItems, setExpandedItems] = useState({})

  // Filters
  const [search, setSearch] = useState('')
  const [warehouseFilter, setWarehouseFilter] = useState('')
  const [qcStatusFilter, setQcStatusFilter] = useState('')
  const [warehouses, setWarehouses] = useState([])
  const [showBelowReorder, setShowBelowReorder] = useState(false)
  const [stockAlerts, setStockAlerts] = useState([])
  const [showAlertBanner, setShowAlertBanner] = useState(true)

  // Pagination
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const PAGE_SIZE = 20

  // Fetch warehouses for filter
  useEffect(() => {
    api.get('/inventory/warehouses/')
      .then(r => {
        const data = r.data?.results || r.data || []
        setWarehouses(data)
      })
      .catch(e => console.error('Error loading warehouses:', e))
  }, [])

  // Fetch stock alerts
  const fetchStockAlerts = useCallback(async () => {
    try {
      const res = await api.get('/inventory/stock-alerts/')
      setStockAlerts(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      console.error('Error fetching stock alerts:', err)
    }
  }, [])

  useEffect(() => {
    fetchStockAlerts()
  }, [fetchStockAlerts])

  const fetchStock = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (search) params.search = search
      if (warehouseFilter) params.warehouse = warehouseFilter
      if (qcStatusFilter) params.qc_status = qcStatusFilter
      params.page = page
      params.page_size = PAGE_SIZE

      const res = await api.get('/inventory/stock/', { params })
      const data = res.data?.results || res.data || []
      setStockData(data)
      setTotalPages(res.data?.total_pages || Math.ceil(data.length / PAGE_SIZE) || 1)
    } catch (err) {
      console.error('Error fetching stock:', err)
      setError('Could not load stock data.')
    } finally {
      setLoading(false)
    }
  }, [search, warehouseFilter, qcStatusFilter, page])

  useEffect(() => {
    fetchStock()
  }, [fetchStock])

  const clearFilters = () => {
    setSearch('')
    setWarehouseFilter('')
    setQcStatusFilter('')
    setShowBelowReorder(false)
    setPage(1)
  }

  const hasFilters = search || warehouseFilter || qcStatusFilter || showBelowReorder

  const toggleExpand = (itemId) => {
    setExpandedItems(prev => ({
      ...prev,
      [itemId]: !prev[itemId],
    }))
  }

  const filteredData = showBelowReorder 
    ? stockData.filter(item => item.below_reorder)
    : stockData

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input:focus, select:focus { outline:none; border-color:${ACCENT} !important; box-shadow:0 0 0 3px ${ACCENT}18 !important; }
        input, select { font-family:${FONT} !important; }

        .filter-input {
          border: 1.5px solid ${BORDER}; border-radius: 8px; padding: 10px 14px;
          font-size: 13px; font-family: ${FONT}; width: 100%; background: #fff;
          color: #1e293b; outline: none; transition: border-color 0.15s, box-shadow 0.15s;
          box-sizing: border-box;
        }
        .filter-input:focus { border-color: ${PRIMARY}; box-shadow: 0 0 0 3px rgba(18,44,65,0.08); }
        .filter-input::placeholder { color: #94a3b8; }

        .filter-label {
          position: absolute; top: -9px; left: 12px; background: #fff; padding: 0 4px;
          font-size: 11px; color: #64748b; font-weight: 500; pointer-events: none;
        }

        .btn-outline {
          border: 1.5px solid ${BORDER}; background: #fff; color: #374151; padding: 9px 18px;
          border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 7px; transition: all 0.15s; white-space: nowrap;
        }
        .btn-outline:hover { background: #f1f5f9; border-color: #cbd5e1; }

        .btn-primary {
          background: ${PRIMARY}; color: #fff; border: none; padding: 10px 20px; border-radius: 8px;
          font-size: 13px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 7px; transition: background 0.15s;
        }
        .btn-primary:hover { background: #1a3f5c; }

        .btn-secondary {
          background: #e2e8f0; color: #334155; border: none; padding: 10px 20px; border-radius: 8px;
          font-size: 13px; font-weight: 600; cursor: pointer; font-family: ${FONT};
          display: inline-flex; align-items: center; gap: 7px; transition: background 0.15s;
        }
        .btn-secondary:hover { background: #cbd5e1; }

        .tag-chip {
          display: inline-flex; align-items: center; gap: 6px; background: #eff6ff; color: #2563eb;
          border: 1px solid #bfdbfe; border-radius: 20px; padding: 4px 12px; font-size: 12px; font-weight: 500;
        }
        .tag-chip button { background: none; border: none; cursor: pointer; color: #93c5fd; font-size: 14px; padding: 0; display: flex; align-items: center; }
        .tag-chip button:hover { color: #2563eb; }

        thead th {
          background: ${PRIMARY}; color: #e2e8f0; font-size: 11px; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.04em; padding: 10px 14px;
          text-align: left; white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }

        tbody td { padding: 10px 14px; font-size: 13px; color: #374151; border-bottom: 1px solid #f1f5f9; }
        tbody tr:last-child td { border-bottom: none; }
        .row-hover { transition: background 0.15s; cursor: pointer; }
        .row-hover:hover { background: #f8fafc; }
        .below-reorder { background: #fef2f2; }
        .below-reorder:hover { background: #fee2e2; }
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
                Inventory Management
              </p>
              <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                Stock Inventory
              </h1>
              <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, margin: '6px 0 0' }}>
                Real-time stock availability, batch tracking, and buffer control across warehouses
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={fetchStock}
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
                onClick={() => setShowBelowReorder(!showBelowReorder)}
                style={{
                  background: showBelowReorder ? '#dc2626' : 'rgba(255,255,255,0.15)',
                  border: `1px solid ${showBelowReorder ? '#dc2626' : 'rgba(255,255,255,0.3)'}`,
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
                <Icon d={ic.alertTriangle} size={14} color="#fff" /> {showBelowReorder ? 'Show All' : 'Below Reorder'}
              </button>
              <button
                onClick={() => navigate(`/${role}/inventory/items/new`)}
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
                <Icon d={ic.box} size={15} color={PRIMARY} /> New Item
              </button>
            </div>
          </div>

          {/* ── STAT CARDS ── */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 16,
            position: 'absolute',
            bottom: -50,
            left: 32,
            right: 32,
          }}>
            {[
              ['Total Items', stockData.length, false],
              ['Below Reorder', stockAlerts.length > 0 ? stockAlerts.length : stockData.filter(i => i.below_reorder).length, true],
              ['Unique Items', new Set(stockData.map(i => i.item_id)).size, false],
              ['Warehouses', warehouses.length, false],
            ].map(([label, value, isAlert]) => (
              <div key={label} style={{
                background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 12,
                padding: '20px 22px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              }}>
                <p style={{ margin: 0, fontSize: 12.5, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</p>
                <h2 style={{ margin: '6px 0 0', fontSize: 30, fontWeight: 700, color: isAlert && value > 0 ? '#dc2626' : PRIMARY, letterSpacing: '-0.5px' }}>{value}</h2>
              </div>
            ))}
          </div>
        </div>

        {/* ── STOCK ALERTS BANNER ── */}
        {stockAlerts.length > 0 && (
          <div style={{
            background: '#fff', border: '1.5px solid #fecaca', borderRadius: 14,
            padding: '18px 22px', marginBottom: 24, boxShadow: '0 1px 6px rgba(220,38,38,0.08)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                 onClick={() => setShowAlertBanner(!showAlertBanner)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  background: '#fef2f2', width: 36, height: 36, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon d={ic.alertTriangle} size={18} color="#dc2626" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#991b1b' }}>
                    Stock Alerts: {stockAlerts.length} Item(s) Below Reorder Level
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#b91c1c' }}>
                    These items have breached safe buffer thresholds and require procurement reorder.
                  </p>
                </div>
              </div>
              <button
                type="button"
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: '#991b1b', fontSize: 12.5, fontWeight: 600,
                }}
              >
                {showAlertBanner ? 'Collapse ▲' : 'Expand Details ▼'}
              </button>
            </div>

            {showAlertBanner && (
              <div style={{ marginTop: 16, overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: '#fef2f2', color: '#991b1b', textAlign: 'left' }}>
                      <th style={{ padding: '8px 12px', borderRadius: '6px 0 0 6px' }}>Item</th>
                      <th style={{ padding: '8px 12px' }}>Available</th>
                      <th style={{ padding: '8px 12px' }}>Reorder Level</th>
                      <th style={{ padding: '8px 12px' }}>Shortfall</th>
                      <th style={{ padding: '8px 12px' }}>Recommended Reorder</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right', borderRadius: '0 6px 6px 0' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockAlerts.map(alert => (
                      <tr key={alert.item_id} style={{ borderBottom: '1px solid #fee2e2' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 600, color: '#111827' }}>
                          {alert.item_code} — {alert.item_name}
                        </td>
                        <td style={{ padding: '8px 12px', color: '#dc2626', fontWeight: 700 }}>
                          {fmt(alert.available_qty)} {alert.uom}
                        </td>
                        <td style={{ padding: '8px 12px', color: '#475569' }}>
                          {fmt(alert.reorder_level)} {alert.uom}
                        </td>
                        <td style={{ padding: '8px 12px', color: '#dc2626', fontWeight: 600 }}>
                          {fmt(alert.shortfall)} {alert.uom}
                        </td>
                        <td style={{ padding: '8px 12px', color: '#16a34a', fontWeight: 600 }}>
                          {fmt(alert.reorder_qty)} {alert.uom}
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`/${role}/purchase/indents/new`)
                            }}
                            style={{
                              background: '#dc2626', color: '#fff', border: 'none',
                              padding: '4px 10px', borderRadius: 6, fontSize: 11.5,
                              fontWeight: 600, cursor: 'pointer',
                            }}
                          >
                            Create Indent
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── TABLE CARD ── */}
        <div style={card}>
          {/* ── FILTERS ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto auto', gap: 12, marginBottom: 16, alignItems: 'end' }}>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Search</span>
              <input
                className="filter-input"
                placeholder="Item code, name..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">Warehouse</span>
              <select
                className="filter-input"
                value={warehouseFilter}
                onChange={e => { setWarehouseFilter(e.target.value); setPage(1) }}
              >
                <option value="">All Warehouses</option>
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>{w.code} - {w.name}</option>
                ))}
              </select>
            </div>
            <div style={{ position: 'relative' }}>
              <span className="filter-label">QC Status</span>
              <select
                className="filter-input"
                value={qcStatusFilter}
                onChange={e => { setQcStatusFilter(e.target.value); setPage(1) }}
              >
                <option value="">All Statuses</option>
                {Object.entries(QC_STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            <button className="btn-primary" onClick={fetchStock}>
              <Icon d={ic.search} size={14} color="#fff" /> Search
            </button>
            <button className="btn-secondary" onClick={clearFilters}>
              Clear
            </button>
          </div>

          {hasFilters && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              {search && <span className="tag-chip">Search: {search}<button onClick={() => setSearch('')}>×</button></span>}
              {warehouseFilter && <span className="tag-chip">Warehouse: {warehouses.find(w => w.id === warehouseFilter)?.code || 'Selected'}<button onClick={() => setWarehouseFilter('')}>×</button></span>}
              {qcStatusFilter && <span className="tag-chip">QC: {QC_STATUS_LABELS[qcStatusFilter]}<button onClick={() => setQcStatusFilter('')}>×</button></span>}
              {showBelowReorder && <span className="tag-chip">Below Reorder <button onClick={() => setShowBelowReorder(false)}>×</button></span>}
            </div>
          )}

          <div style={{ marginBottom: 12, fontSize: 13, color: '#64748b' }}>
            Showing {filteredData.length} stock record{filteredData.length !== 1 ? 's' : ''}
          </div>

          {error && (
            <div style={{
              padding: '12px 16px', background: '#fef2f2',
              border: '1px solid #fecaca', borderRadius: 10,
              color: '#dc2626', fontSize: 13, marginBottom: 16,
            }}>
              {error}
            </div>
          )}

          {/* ── TABLE ── */}
          <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ width: 30 }} />
                  <th>Item Code</th>
                  <th>Item Name</th>
                  <th style={{ textAlign: 'right' }}>On Hand</th>
                  <th style={{ textAlign: 'right' }}>Reserved</th>
                  <th style={{ textAlign: 'right' }}>Available</th>
                  <th>UOM</th>
                  <th>Warehouse</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'center' }}>Batches</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={10} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                        <div style={{
                          width: 18, height: 18,
                          border: `2px solid ${BORDER}`,
                          borderTopColor: PRIMARY,
                          borderRadius: '50%',
                          animation: 'spin .8s linear infinite',
                        }} />
                        Loading stock...
                      </div>
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ padding: 56, textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, color: '#94a3b8' }}>
                        <Icon d={ic.box} size={36} color="#cbd5e1" />
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#64748b' }}>No stock found</div>
                        <div style={{ fontSize: 13 }}>Stock will appear here once GRNs are processed.</div>
                      </div>
                    </td>
                  </tr>
                ) : filteredData.map((item) => {
                  const isExpanded = expandedItems[item.item_id]
                  const isBelowReorder = item.below_reorder

                  return (
                    <tbody key={`${item.item_id}-${item.warehouse_id}`}>
                      <tr className={`${isBelowReorder ? 'below-reorder' : ''} row-hover`}>
                        <td>
                          {item.batches && item.batches.length > 0 && (
                            <button
                              onClick={() => toggleExpand(item.item_id)}
                              style={{
                                background: 'none', border: 'none',
                                cursor: 'pointer', color: '#6b7280',
                                padding: '2px',
                              }}
                            >
                              <Icon d={isExpanded ? ic.chevL : ic.chevR} size={14} />
                            </button>
                          )}
                        </td>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600, color: PRIMARY, fontSize: 12.5 }}>
                          {item.item_code}
                        </td>
                        <td style={{ fontWeight: 500 }}>{item.item_name}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(item.on_hand)}</td>
                        <td style={{ textAlign: 'right', color: '#f59e0b' }}>{fmt(item.reserved)}</td>
                        <td style={{
                          textAlign: 'right',
                          fontWeight: 700,
                          color: item.available > 0 ? '#16a34a' : '#dc2626',
                        }}>
                          {fmt(item.available)}
                          {isBelowReorder && <span style={{ marginLeft: 6, fontSize: 10, color: '#dc2626' }}>⚠</span>}
                        </td>
                        <td>{item.uom}</td>
                        <td>{item.warehouse_code}</td>
                        <td>
                          <span style={{
                            padding: '2px 10px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                            background: isBelowReorder ? '#fef2f2' : '#e6fff5',
                            color: isBelowReorder ? '#dc2626' : '#0a9e6e',
                          }}>
                            {isBelowReorder ? 'Below Reorder' : 'OK'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {item.batches?.length || 0}
                        </td>
                      </tr>
                      {isExpanded && item.batches && item.batches.length > 0 && (
                        <tr>
                          <td colSpan={10} style={{ padding: 0 }}>
                            <div style={{ padding: '8px 16px 16px 40px', background: '#f9fafb' }}>
                              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                                <thead>
                                  <tr style={{ background: '#f1f5f9' }}>
                                    <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 600, color: '#475569' }}>Batch</th>
                                    <th style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 600, color: '#475569' }}>On Hand</th>
                                    <th style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 600, color: '#475569' }}>Reserved</th>
                                    <th style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 600, color: '#475569' }}>Available</th>
                                    <th style={{ padding: '6px 10px', textAlign: 'center', fontWeight: 600, color: '#475569' }}>QC Status</th>
                                    <th style={{ padding: '6px 10px', textAlign: 'center', fontWeight: 600, color: '#475569' }}>Expiry</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {item.batches.map((batch, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                      <td style={{ padding: '6px 10px', fontFamily: 'monospace', fontSize: 12 }}>
                                        {batch.batch_number}
                                      </td>
                                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{fmt(batch.quantity_on_hand)}</td>
                                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{fmt(batch.quantity_reserved)}</td>
                                      <td style={{
                                        padding: '6px 10px', textAlign: 'right',
                                        fontWeight: 600,
                                        color: batch.quantity_available > 0 ? '#16a34a' : '#dc2626',
                                      }}>
                                        {fmt(batch.quantity_available)}
                                      </td>
                                      <td style={{ padding: '6px 10px', textAlign: 'center' }}>
                                        <QCStatusBadge status={batch.qc_status} />
                                      </td>
                                      <td style={{ padding: '6px 10px', textAlign: 'center', color: '#6b7280' }}>
                                        {batch.expiry_date ? fmtDate(batch.expiry_date) : '—'}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* ── PAGINATION ── */}
          {totalPages > 1 && (
            <div style={{
              display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', padding: '13px 0 0',
              borderTop: `1px solid ${BORDER}`, marginTop: 16,
            }}>
              <span style={{ fontSize: 13, color: '#6b7280' }}>
                Page {page} of {totalPages}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{
                    minWidth: 34, height: 34, borderRadius: 7,
                    border: `1.5px solid ${BORDER}`,
                    background: '#fff', color: page === 1 ? '#d1d5db' : '#4b5563',
                    fontSize: 13, fontWeight: 600, cursor: page === 1 ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: FONT, opacity: page === 1 ? 0.5 : 1,
                  }}
                >
                  <Icon d={ic.chevL} size={14} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pg = page
                  if (page <= 3) pg = i + 1
                  else if (page >= totalPages - 2) pg = totalPages - 4 + i
                  else pg = page - 2 + i
                  if (pg < 1 || pg > totalPages) return null
                  return (
                    <button
                      key={pg}
                      onClick={() => setPage(pg)}
                      style={{
                        minWidth: 34, height: 34, borderRadius: 7,
                        border: `1.5px solid ${page === pg ? PRIMARY : BORDER}`,
                        background: page === pg ? PRIMARY : '#fff',
                        color: page === pg ? '#fff' : '#4b5563',
                        fontSize: 13, fontWeight: 600, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontFamily: FONT,
                      }}
                    >
                      {pg}
                    </button>
                  )
                })}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  style={{
                    minWidth: 34, height: 34, borderRadius: 7,
                    border: `1.5px solid ${BORDER}`,
                    background: '#fff', color: page === totalPages ? '#d1d5db' : '#4b5563',
                    fontSize: 13, fontWeight: 600, cursor: page === totalPages ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: FONT, opacity: page === totalPages ? 0.5 : 1,
                  }}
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