// src/pages/shared/field_service/CustomerSearchSelect.jsx
import React, { useState, useEffect, useRef } from 'react'
import api from '../../../api/axios'
import { PRIMARY, BORDER, FONT } from './fieldServiceConstants'

export default function CustomerSearchSelect({
  value,
  onChange,
  label = 'Customer *',
  required = true,
  placeholder = 'Type to search 4,000+ customers by name, code, city...',
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState(null)

  const containerRef = useRef(null)
  const debounceTimer = useRef(null)

  // Click outside listener to close dropdown
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // If value prop changes or on mount, fetch customer detail if not yet set
  useEffect(() => {
    if (value && (!selectedCustomer || selectedCustomer.id !== value)) {
      api.get(`/customers/${value}/`)
        .then(res => setSelectedCustomer(res.data))
        .catch(() => {})
    } else if (!value) {
      setSelectedCustomer(null)
      setQuery('')
    }
  }, [value])

  // Initial load of top recent customers when opening
  const loadInitialCustomers = async () => {
    if (results.length > 0) return
    setLoading(true)
    try {
      const res = await api.get('/customers/search/', { params: { limit: 10 } })
        .catch(() => api.get('/customers/', { params: { limit: 10 } }))
      const list = res.data?.results || res.data || []
      setResults(list)
    } catch (err) {
      console.error('Error fetching initial customers:', err)
    } finally {
      setLoading(false)
    }
  }

  // Debounced search
  const handleSearchChange = (text) => {
    setQuery(text)
    setIsOpen(true)

    if (debounceTimer.current) clearTimeout(debounceTimer.current)

    debounceTimer.current = setTimeout(async () => {
      setLoading(true)
      try {
        const params = { limit: 15 }
        if (text.trim()) params.q = text.trim()

        const res = await api.get('/customers/search/', { params })
          .catch(() => api.get('/customers/', { params: { search: text.trim(), limit: 15 } }))

        const list = res.data?.results || res.data || []
        setResults(list)
      } catch (err) {
        console.error('Error searching customers:', err)
      } finally {
        setLoading(false)
      }
    }, 250)
  }

  const handleSelect = (cust) => {
    setSelectedCustomer(cust)
    setIsOpen(false)
    setQuery('')
    if (onChange) {
      onChange(cust.id, cust)
    }
  }

  const handleClear = (e) => {
    e.stopPropagation()
    setSelectedCustomer(null)
    setQuery('')
    if (onChange) {
      onChange('', null)
    }
    setTimeout(() => {
      handleSearchChange('')
    }, 50)
  }

  return (
    <div ref={containerRef} style={{ fontFamily: FONT, position: 'relative', marginBottom: 14 }}>
      {label && (
        <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
          {label}
        </label>
      )}

      {/* When a customer is already selected: show clean summary card with Change button */}
      {selectedCustomer ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc',
            border: `1px solid ${PRIMARY}`,
            borderRadius: 8,
            padding: '10px 14px',
            boxShadow: '0 1px 3px rgba(18,44,65,0.06)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: '#e0f2fe',
                color: '#0369a1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {(selectedCustomer.company_name || 'C')[0].toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: PRIMARY }}>
                  {selectedCustomer.company_name}
                </span>
                {selectedCustomer.customer_code && (
                  <span style={{ background: '#f1f5f9', color: '#475569', padding: '1px 6px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
                    {selectedCustomer.customer_code}
                  </span>
                )}
                {selectedCustomer.region && (
                  <span style={{ background: '#dcfce7', color: '#15803d', padding: '1px 6px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>
                    {selectedCustomer.region}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                {[selectedCustomer.city, selectedCustomer.state, selectedCustomer.email].filter(Boolean).join(' • ') || 'Verified Customer'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClear}
            style={{
              background: '#fff',
              border: `1px solid ${BORDER}`,
              color: '#dc2626',
              borderRadius: 6,
              padding: '5px 10px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              marginLeft: 10,
              flexShrink: 0,
            }}
          >
            Change
          </button>
        </div>
      ) : (
        /* Search Input */
        <div style={{ position: 'relative' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              border: `1px solid ${isOpen ? PRIMARY : BORDER}`,
              borderRadius: 8,
              background: '#fff',
              padding: '2px 10px',
              boxShadow: isOpen ? '0 0 0 2px rgba(18,44,65,0.1)' : 'none',
              transition: 'border-color 0.15s, box-shadow 0.15s',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 8, flexShrink: 0 }}>
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              required={required && !value}
              value={query}
              onChange={e => handleSearchChange(e.target.value)}
              onFocus={() => {
                setIsOpen(true)
                loadInitialCustomers()
              }}
              placeholder={placeholder}
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                padding: '8px 0',
                fontSize: 13,
                fontFamily: FONT,
                background: 'transparent',
              }}
            />
            {loading && (
              <span style={{ fontSize: 11, color: '#64748b', marginLeft: 8, whiteSpace: 'nowrap' }}>
                Searching…
              </span>
            )}
          </div>

          {/* Floating Dropdown Results */}
          {isOpen && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                marginTop: 4,
                background: '#fff',
                border: `1px solid ${BORDER}`,
                borderRadius: 8,
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                zIndex: 1100,
                maxHeight: 280,
                overflowY: 'auto',
              }}
            >
              {loading && results.length === 0 ? (
                <div style={{ padding: '16px', textAlign: 'center', fontSize: 12, color: '#64748b' }}>
                  Searching 4,000+ customers database…
                </div>
              ) : results.length === 0 ? (
                <div style={{ padding: '16px', textAlign: 'center', fontSize: 12, color: '#94a3b8' }}>
                  {query ? `No customers found matching "${query}"` : 'Type to search customers…'}
                </div>
              ) : (
                <>
                  <div style={{ padding: '6px 12px', background: '#f8fafc', borderBottom: `1px solid ${BORDER}`, fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    {query ? `Matching Results (${results.length})` : 'Recent Customers'}
                  </div>
                  {results.map(cust => (
                    <div
                      key={cust.id}
                      onClick={() => handleSelect(cust)}
                      style={{
                        padding: '10px 14px',
                        borderBottom: `1px solid #f1f5f9`,
                        cursor: 'pointer',
                        transition: 'background 0.12s ease',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, color: PRIMARY, fontSize: 13 }}>
                          {cust.company_name}
                        </span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {cust.customer_code && (
                            <span style={{ background: '#f1f5f9', color: '#475569', padding: '1px 6px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
                              {cust.customer_code}
                            </span>
                          )}
                          {cust.region && (
                            <span style={{ background: '#dcfce7', color: '#15803d', padding: '1px 6px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>
                              {cust.region}
                            </span>
                          )}
                        </div>
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                        {[cust.city, cust.state, cust.telephone_primary, cust.email].filter(Boolean).join(' • ')}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
