// src/components/LiveExchangeRateWidget.jsx
import React from 'react'
import { useLiveExchangeRates } from '../utils/exchangeRates'

export default function LiveExchangeRateWidget({
  currency = 'INR',
  onSelectCurrency,
  grandTotal = 0,
  onExchangeRateChange,
}) {
  const { rates, loading, isLive, refresh, getRate, convertToINR } = useLiveExchangeRates()

  const activeRate = getRate(currency)

  // Report active exchange rate to parent
  React.useEffect(() => {
    if (onExchangeRateChange) {
      onExchangeRateChange(activeRate)
    }
  }, [activeRate, onExchangeRateChange])

  const currencies = [
    { code: 'USD', symbol: '$' },
    { code: 'EUR', symbol: '€' },
    { code: 'GBP', symbol: '£' },
  ]

  const convertedINR = currency !== 'INR' && grandTotal > 0 ? convertToINR(grandTotal, currency) : null

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        background: '#f8fafc',
        border: '1.5px solid #e2e8f0',
        borderRadius: 8,
        padding: '5px 12px',
        gap: 10,
        fontFamily: "'Inter', 'Inter', 'Segoe UI', sans-serif",
        flexWrap: 'wrap',
      }}
    >
      {/* Live Badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: '11px',
          fontWeight: 700,
          color: isLive ? '#059669' : '#64748b',
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          userSelect: 'none',
        }}
        title={isLive ? 'Live market exchange rates' : 'Fallback exchange rates'}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: isLive ? '#10b981' : '#94a3b8',
            boxShadow: isLive ? '0 0 0 2px rgba(16, 185, 129, 0.25)' : 'none',
            display: 'inline-block',
          }}
        />
        <span>{loading ? 'Updating...' : 'Live FX'}</span>
      </div>

      <div style={{ width: 1, height: 18, background: '#cbd5e1' }} />

      {/* Currency Pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {currencies.map(c => {
          const isSelected = currency === c.code
          const rateVal = rates[c.code] || 0
          return (
            <div
              key={c.code}
              onClick={() => onSelectCurrency && onSelectCurrency(c.code)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 9px',
                borderRadius: 6,
                fontSize: '11.5px',
                fontWeight: isSelected ? 700 : 500,
                background: isSelected ? '#122C41' : '#ffffff',
                color: isSelected ? '#ffffff' : '#334155',
                border: isSelected ? '1px solid #122C41' : '1px solid #cbd5e1',
                cursor: onSelectCurrency ? 'pointer' : 'default',
                transition: 'all 0.15s ease',
                boxShadow: isSelected ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
              title={`Click to set currency to ${c.code}`}
            >
              <span>1 {c.code} =</span>
              <span style={{ fontWeight: 700, color: isSelected ? '#38bdf8' : '#0f172a' }}>
                ₹{rateVal.toFixed(2)}
              </span>
            </div>
          )
        })}
      </div>

      {/* Converted Total in INR for foreign currency */}
      {convertedINR !== null && (
        <>
          <div style={{ width: 1, height: 18, background: '#cbd5e1' }} />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              fontSize: '12px',
              fontWeight: 600,
              color: '#0369a1',
              background: '#e0f2fe',
              padding: '3px 8px',
              borderRadius: 6,
              border: '1px solid #bae6fd',
            }}
            title={`Total converted to INR at 1 ${currency} = ₹${activeRate}`}
          >
            <span style={{ fontSize: '11px', color: '#0284c7' }}>≈</span>
            <span>₹{convertedINR.toLocaleString('en-IN')} INR</span>
          </div>
        </>
      )}

      {/* Refresh Button */}
      <button
        type="button"
        onClick={refresh}
        disabled={loading}
        title="Refresh live exchange rates"
        style={{
          background: 'none',
          border: 'none',
          cursor: loading ? 'default' : 'pointer',
          padding: '2px 4px',
          display: 'flex',
          alignItems: 'center',
          color: '#64748b',
          opacity: loading ? 0.5 : 1,
          borderRadius: 4,
          marginLeft: 'auto',
        }}
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}
        >
          <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
        </svg>
      </button>
    </div>
  )
}
