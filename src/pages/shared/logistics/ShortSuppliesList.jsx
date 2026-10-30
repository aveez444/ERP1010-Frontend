// pages/shared/logistics/ShortSuppliesList.jsx
import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'

const PRIMARY = '#122C41'
const BORDER  = '#e2e8f0'
const FONT    = "'Inter', 'Segoe UI', sans-serif"

const STATUS_CONFIG = {
  PENDING:   { label: 'Pending', bg: '#fef3c7', text: '#92400e', dot: '#d97706' },
  FULFILLED: { label: 'Fulfilled', bg: '#dcfce7', text: '#15803d', dot: '#16a34a' },
  CANCELLED: { label: 'Cancelled', bg: '#f1f5f9', text: '#475569', dot: '#94a3b8' },
}

export default function ShortSuppliesList({ role = 'manager' }) {
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [shortages, setShortages] = useState([])
  const [activeTab, setActiveTab] = useState('ALL')
  const [search, setSearch] = useState('')

  // Fulfill modal state
  const [fulfillModalItem, setFulfillModalItem] = useState(null)
  const [fulfillNotes, setFulfillNotes] = useState('')
  const [fulfillingBoNumber, setFulfillingBoNumber] = useState('')
  const [submittingAction, setSubmittingAction] = useState(false)

  const fetchShortSupplies = useCallback(async () => {
    try {
      setLoading(true)
      const res = await api.get('/logistics/short-supplies/')
      const data = Array.isArray(res.data) ? res.data : (res.data?.results || [])
      setShortages(data)
    } catch (err) {
      console.error('Failed to load short supplies:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchShortSupplies()
  }, [fetchShortSupplies])

  const counts = useMemo(() => {
    return {
      ALL: shortages.length,
      PENDING: shortages.filter(s => s.status === 'PENDING').length,
      FULFILLED: shortages.filter(s => s.status === 'FULFILLED').length,
      CANCELLED: shortages.filter(s => s.status === 'CANCELLED').length,
    }
  }, [shortages])

  const filteredShortages = useMemo(() => {
    return shortages.filter(item => {
      if (activeTab !== 'ALL' && item.status !== activeTab) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchNumber = item.short_supply_number?.toLowerCase().includes(q)
        const matchItem = item.item_name?.toLowerCase().includes(q)
        const matchDesc = item.description?.toLowerCase().includes(q)
        const matchBO = item.back_order_number?.toLowerCase().includes(q)
        const matchCust = item.customer_name?.toLowerCase().includes(q)
        const matchOrder = item.order_number?.toLowerCase().includes(q)
        return matchNumber || matchItem || matchDesc || matchBO || matchCust || matchOrder
      }
      return true
    })
  }, [shortages, activeTab, search])

  const handleOpenFulfill = (item) => {
    setFulfillModalItem(item)
    setFulfillNotes('')
    setFulfillingBoNumber('')
  }

  const handleConfirmFulfill = async () => {
    if (!fulfillModalItem) return
    setSubmittingAction(true)
    try {
      await api.post(`/logistics/short-supplies/${fulfillModalItem.id}/fulfill/`, {
        notes: fulfillNotes.trim() || undefined,
      })
      alert(`Short supply item ${fulfillModalItem.short_supply_number} marked as Fulfilled!`)
      setFulfillModalItem(null)
      fetchShortSupplies()
    } catch (err) {
      console.error(err)
      alert(err.response?.data?.message || 'Failed to fulfill item')
    } finally {
      setSubmittingAction(false)
    }
  }

  const handleCancelItem = async (item) => {
    if (!window.confirm(`Are you sure you want to cancel short supply ${item.short_supply_number}?`)) {
      return
    }
    try {
      await api.post(`/logistics/short-supplies/${item.id}/cancel/`, {
        notes: 'Cancelled manually by user',
      })
      fetchShortSupplies()
    } catch (err) {
      console.error(err)
      alert('Failed to cancel item')
    }
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh', paddingBottom: 48 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        
        .filter-input {
          border: 1.5px solid #e2e8f0;
          border-radius: 8px;
          padding: 9px 14px 9px 36px;
          font-size: 13px;
          font-family: ${FONT};
          width: 100%;
          background: #fff;
          color: #1e293b;
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s;
          box-sizing: border-box;
        }
        .filter-input:focus {
          border-color: #122C41;
          box-shadow: 0 0 0 3px rgba(18,44,65,0.08);
        }
        .filter-input::placeholder { color: #94a3b8; }

        .tab-btn {
          background: transparent;
          border: none;
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 500;
          color: #64748b;
          cursor: pointer;
          border-radius: 8px;
          transition: all 0.15s;
          font-family: ${FONT};
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .tab-btn:hover { background: #f1f5f9; color: ${PRIMARY}; }
        .tab-btn.active {
          background: ${PRIMARY};
          color: #fff;
          font-weight: 600;
        }

        thead th {
          background: ${PRIMARY};
          color: #e2e8f0;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          padding: 13px 16px;
          text-align: left;
          border-bottom: none;
          white-space: nowrap;
        }
        thead th:first-child { border-radius: 8px 0 0 0; }
        thead th:last-child { border-radius: 0 8px 0 0; }

        tbody td {
          padding: 13px 16px;
          font-size: 13px;
          color: #374151;
          border-bottom: 1px solid #f1f5f9;
        }
        tbody tr:last-child td { border-bottom: none; }
        
        .row-hover { transition: background 0.15s; }
        .row-hover:hover { background: #f8fafc; }
        .row-hover:hover td { border-color: #e2e8f0; }

        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* ── BANNER SECTION ── */}
      <div style={{
        backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.86), rgba(11,30,45,0.55)), url(${banner})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        borderRadius: 16,
        padding: '28px 32px 110px',
        position: 'relative',
        margin: '24px 32px 0',
        marginBottom: 72,
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'relative',
          zIndex: 2,
        }}>
          <div>
            <p style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: 1,
              color: 'rgba(255,255,255,.6)',
              marginBottom: 6,
              textTransform: 'uppercase',
            }}>
              Outbound Fulfilment
            </p>
            <h1 style={{
              color: '#fff',
              fontSize: 26,
              margin: 0,
              fontWeight: 700,
              letterSpacing: '-0.3px',
            }}>
              Short Supply Tracking
            </h1>
            <p style={{
              color: 'rgba(255,255,255,.8)',
              fontSize: 13,
              marginTop: 6,
              marginBottom: 0,
            }}>
              Track delayed accessories, transmitters, and missing components across partial dispatches
            </p>
          </div>
          <button
            onClick={() => navigate(`/${role}/logistics/back-orders`)}
            style={{
              background: '#fff',
              border: 'none',
              padding: '11px 22px',
              borderRadius: 10,
              fontWeight: 700,
              fontSize: 14,
              cursor: 'pointer',
              color: PRIMARY,
              fontFamily: FONT,
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              transition: 'transform 0.1s ease, box-shadow 0.15s ease',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            View All Dispatches
          </button>
        </div>

        {/* ── METRIC CARDS (Default Application Theme) ── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 16,
          position: 'absolute',
          bottom: -52,
          left: 32,
          right: 32,
          zIndex: 3,
        }}>
          {[
            { label: 'Total Shortages', val: counts.ALL },
            { label: 'Pending Shortages', val: counts.PENDING },
            { label: 'Fulfilled / Delivered', val: counts.FULFILLED },
            { label: 'Cancelled', val: counts.CANCELLED },
          ].map((m, i) => (
            <div
              key={i}
              style={{
                background: '#fff',
                border: `1px solid ${BORDER}`,
                borderRadius: 12,
                padding: '20px 22px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b', fontWeight: 500 }}>
                  {m.label}
                </p>
              </div>
              <h2 style={{ margin: 0, fontSize: 32, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.5px' }}>
                {m.val}
              </h2>
            </div>
          ))}
        </div>
      </div>

      {/* ── MAIN TABLE CARD ── */}
      <div style={{
        background: '#fff',
        border: `1px solid ${BORDER}`,
        borderRadius: 14,
        padding: '24px',
        boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
        margin: '0 32px',
      }}>
        {/* TABS & SEARCH ROW */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          marginBottom: 20,
          flexWrap: 'wrap',
          borderBottom: `1px solid ${BORDER}`,
          paddingBottom: 16,
        }}>
          {/* Tabs without emojis */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: 'All Shortages', count: counts.ALL },
              { id: 'PENDING', label: 'Pending', count: counts.PENDING },
              { id: 'FULFILLED', label: 'Fulfilled', count: counts.FULFILLED },
              { id: 'CANCELLED', label: 'Cancelled', count: counts.CANCELLED },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              >
                <span>{tab.label}</span>
                <span style={{
                  fontSize: 11,
                  background: activeTab === tab.id ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                  color: activeTab === tab.id ? '#fff' : '#475569',
                  padding: '1px 7px',
                  borderRadius: 99,
                  fontWeight: 700,
                }}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', width: 340 }}>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search shortage #, item, dispatch, customer..."
              className="filter-input"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: 14,
                  padding: 2,
                }}
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* TOP BAR / COUNT INFO */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}>
          <div style={{ fontSize: 13, color: '#64748b' }}>
            Showing {filteredShortages.length} shortage{filteredShortages.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* TABLE */}
        <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
          {loading ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <div style={{
                  width: 18,
                  height: 18,
                  border: `2px solid ${BORDER}`,
                  borderTopColor: PRIMARY,
                  borderRadius: '50%',
                  animation: 'spin .8s linear infinite',
                }} />
                Loading short supply records...
              </div>
            </div>
          ) : filteredShortages.length === 0 ? (
            <div style={{ padding: 56, textAlign: 'center', color: '#94a3b8' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.5" style={{ margin: '0 auto 12px', display: 'block' }}>
                <path d="M9 12h6m-6 4h6m2-10h.01M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
              </svg>
              <div style={{ fontWeight: 600, color: PRIMARY, fontSize: 16 }}>No short supply records found</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>
                {search ? 'Try clearing your search query' : 'When items are marked as short during dispatch creation, they appear here.'}
              </div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
              <thead>
                <tr>
                  <th style={{ width: 140 }}>Short Supply ID</th>
                  <th>Item &amp; Missing Qty</th>
                  <th style={{ width: 150 }}>Origin Dispatch</th>
                  <th>Customer &amp; Order</th>
                  <th style={{ width: 140 }}>Expected Date</th>
                  <th style={{ width: 130 }}>Status</th>
                  <th style={{ width: 150, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredShortages.map((item, idx) => {
                  const st = STATUS_CONFIG[item.status] || STATUS_CONFIG.PENDING
                  return (
                    <tr key={item.id || idx} className="row-hover">
                      {/* ID */}
                      <td>
                        <span style={{ fontWeight: 700, fontFamily: 'monospace', color: PRIMARY, fontSize: 13 }}>
                          {item.short_supply_number}
                        </span>
                      </td>

                      {/* Item Name */}
                      <td>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>
                          {item.item_name}
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                          Shortage: <strong style={{ color: '#b45309' }}>{item.short_quantity} {item.unit}</strong>
                          {item.notes ? ` • "${item.notes}"` : ''}
                        </div>
                      </td>

                      {/* Origin Dispatch */}
                      <td>
                        <button
                          onClick={() => navigate(`/${role}/logistics/back-orders/${item.back_order}`)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            fontWeight: 700,
                            color: '#0284c7',
                            cursor: 'pointer',
                            textDecoration: 'underline',
                            fontFamily: 'monospace',
                            fontSize: 13,
                          }}
                        >
                          {item.back_order_number}
                        </button>
                      </td>

                      {/* Customer */}
                      <td>
                        <div style={{ fontWeight: 600, color: '#334155' }}>
                          {item.customer_name || '—'}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748b', fontFamily: 'monospace' }}>
                          Order: {item.order_number || '—'}
                        </div>
                      </td>

                      {/* Expected Date */}
                      <td style={{ color: '#334155' }}>
                        {item.expected_fulfillment_date || '—'}
                      </td>

                      {/* Status */}
                      <td>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          background: st.bg,
                          color: st.text,
                          padding: '4px 10px',
                          borderRadius: 99,
                          fontSize: 11.5,
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                        }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot }} />
                          {st.label}
                        </span>

                        {item.status === 'FULFILLED' && item.fulfilled_by_number && (
                          <div style={{ fontSize: 11, color: '#16a34a', marginTop: 3 }}>
                            Via: {item.fulfilled_by_number}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        {item.status === 'PENDING' ? (
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button
                              onClick={() => handleOpenFulfill(item)}
                              style={{
                                background: '#15803d',
                                color: '#fff',
                                border: 'none',
                                padding: '6px 14px',
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                transition: 'background 0.15s ease',
                              }}
                            >
                              Fulfill
                            </button>
                            <button
                              onClick={() => handleCancelItem(item)}
                              style={{
                                background: '#fff',
                                border: '1px solid #cbd5e1',
                                color: '#64748b',
                                padding: '6px 12px',
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 500,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: '#94a3b8' }}>
                            {item.resolved_by_name ? `By ${item.resolved_by_name}` : 'Resolved'}
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── Fulfill Modal ── */}
      {fulfillModalItem && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 14,
            width: 480,
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 17, color: PRIMARY, fontWeight: 700 }}>
              Mark Short Supply as Fulfilled
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              Item: <strong>{fulfillModalItem.item_name}</strong> ({fulfillModalItem.short_quantity} {fulfillModalItem.unit})
              <br />
              Original Dispatch: <strong>{fulfillModalItem.back_order_number}</strong>
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 4 }}>
                Resolution Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={fulfillNotes}
                onChange={e => setFulfillNotes(e.target.value)}
                placeholder="e.g. Delivered via emergency courier or hand carried by site engineer"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: `1.5px solid ${BORDER}`,
                  borderRadius: 6,
                  fontSize: 13,
                  fontFamily: FONT,
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                onClick={() => setFulfillModalItem(null)}
                style={{
                  padding: '8px 16px',
                  background: '#fff',
                  border: `1px solid ${BORDER}`,
                  borderRadius: 6,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmFulfill}
                disabled={submittingAction}
                style={{
                  padding: '8px 20px',
                  background: '#15803d',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: submittingAction ? 'not-allowed' : 'pointer',
                }}
              >
                {submittingAction ? 'Fulfilling...' : 'Confirm Fulfillment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
