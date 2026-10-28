// pages/shared/logistics/ShortSuppliesList.jsx
import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'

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
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh', padding: '32px' }}>
      <div style={{ maxWidth: 1250, margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: PRIMARY }}>
              Short Supply Tracking
            </h1>
            <p style={{ margin: '6px 0 0', color: '#64748b', fontSize: 13.5 }}>
              Track delayed accessories, transmitters, and missing components across partial dispatches.
            </p>
          </div>
          <button
            onClick={() => navigate(`/${role}/logistics/back-orders`)}
            style={{
              background: '#fff',
              border: `1.5px solid ${BORDER}`,
              color: PRIMARY,
              padding: '9px 18px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            ← View All Dispatches
          </button>
        </div>

        {/* Metric Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          {[
            { label: 'Total Shortages', val: counts.ALL, color: PRIMARY, bg: '#fff' },
            { label: 'Pending Shortages', val: counts.PENDING, color: '#b45309', bg: '#fef3c7' },
            { label: 'Fulfilled / Delivered', val: counts.FULFILLED, color: '#15803d', bg: '#dcfce7' },
            { label: 'Cancelled', val: counts.CANCELLED, color: '#475569', bg: '#f1f5f9' },
          ].map((m, i) => (
            <div
              key={i}
              style={{
                background: '#fff',
                border: `1px solid ${BORDER}`,
                borderRadius: 12,
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>{m.label}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: m.color, marginTop: 4 }}>{m.val}</div>
              </div>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: m.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 15,
                color: m.color,
              }}>
                {m.val}
              </div>
            </div>
          ))}
        </div>

        {/* Filter Tabs & Search */}
        <div style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          padding: '14px 20px',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { id: 'ALL', label: 'All Shortages', count: counts.ALL },
              { id: 'PENDING', label: 'Pending ⏳', count: counts.PENDING },
              { id: 'FULFILLED', label: 'Fulfilled ✓', count: counts.FULFILLED },
              { id: 'CANCELLED', label: 'Cancelled ✗', count: counts.CANCELLED },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: 'none',
                  background: activeTab === tab.id ? PRIMARY : 'transparent',
                  color: activeTab === tab.id ? '#fff' : '#475569',
                  fontSize: 12.5,
                  fontWeight: activeTab === tab.id ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>{tab.label}</span>
                <span style={{
                  fontSize: 11,
                  background: activeTab === tab.id ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                  color: activeTab === tab.id ? '#fff' : '#475569',
                  padding: '1px 6px',
                  borderRadius: 99,
                  fontWeight: 700,
                }}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ width: 340 }}>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search shortage #, item, dispatch, customer..."
              style={{
                width: '100%',
                padding: '8px 14px',
                border: `1.5px solid ${BORDER}`,
                borderRadius: 8,
                fontSize: 12.5,
                fontFamily: FONT,
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Table Card */}
        <div style={{
          background: '#fff',
          border: `1px solid ${BORDER}`,
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
        }}>
          {loading ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#64748b', fontSize: 14 }}>
              Loading short supply records...
            </div>
          ) : filteredShortages.length === 0 ? (
            <div style={{ padding: 56, textAlign: 'center', color: '#64748b' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>📦</div>
              <div style={{ fontWeight: 600, color: PRIMARY, fontSize: 16 }}>No short supply records found</div>
              <div style={{ fontSize: 13, marginTop: 4 }}>
                {search ? 'Try clearing your search query' : 'When items are marked as short during dispatch creation, they appear here.'}
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: `1.5px solid ${BORDER}` }}>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Short Supply ID</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Item & Missing Qty</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Origin Dispatch</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Customer & Order</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Expected Date</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569' }}>Status</th>
                    <th style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700, color: '#475569', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredShortages.map((item, idx) => {
                    const st = STATUS_CONFIG[item.status] || STATUS_CONFIG.PENDING
                    return (
                      <tr
                        key={item.id || idx}
                        style={{
                          borderBottom: `1px solid ${BORDER}`,
                          transition: 'background 0.15s ease',
                        }}
                      >
                        {/* ID */}
                        <td style={{ padding: '14px 16px', fontSize: 13 }}>
                          <span style={{ fontWeight: 700, fontFamily: 'monospace', color: PRIMARY }}>
                            {item.short_supply_number}
                          </span>
                        </td>

                        {/* Item Name */}
                        <td style={{ padding: '14px 16px', fontSize: 13 }}>
                          <div style={{ fontWeight: 600, color: '#1e293b' }}>
                            {item.item_name}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                            Shortage: <strong style={{ color: '#b45309' }}>{item.short_quantity} {item.unit}</strong>
                            {item.notes ? ` • "${item.notes}"` : ''}
                          </div>
                        </td>

                        {/* Origin Dispatch */}
                        <td style={{ padding: '14px 16px', fontSize: 13 }}>
                          <button
                            onClick={() => navigate(`/${role}/logistics/back-orders/${item.back_order}`)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              fontWeight: 600,
                              color: '#0284c7',
                              cursor: 'pointer',
                              textDecoration: 'underline',
                              fontFamily: 'monospace',
                            }}
                          >
                            {item.back_order_number}
                          </button>
                        </td>

                        {/* Customer */}
                        <td style={{ padding: '14px 16px', fontSize: 13 }}>
                          <div style={{ fontWeight: 600, color: '#334155' }}>
                            {item.customer_name || '—'}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>
                            Order: {item.order_number || '—'}
                          </div>
                        </td>

                        {/* Expected Date */}
                        <td style={{ padding: '14px 16px', fontSize: 13, color: '#334155' }}>
                          {item.expected_fulfillment_date || '—'}
                        </td>

                        {/* Status */}
                        <td style={{ padding: '14px 16px', fontSize: 13 }}>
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
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          {item.status === 'PENDING' ? (
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                              <button
                                onClick={() => handleOpenFulfill(item)}
                                style={{
                                  background: '#15803d',
                                  color: '#fff',
                                  border: 'none',
                                  padding: '5px 12px',
                                  borderRadius: 6,
                                  fontSize: 12,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Fulfill ✓
                              </button>
                              <button
                                onClick={() => handleCancelItem(item)}
                                style={{
                                  background: '#fff',
                                  border: '1px solid #cbd5e1',
                                  color: '#64748b',
                                  padding: '5px 10px',
                                  borderRadius: 6,
                                  fontSize: 12,
                                  cursor: 'pointer',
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
            </div>
          )}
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
    </div>
  )
}
