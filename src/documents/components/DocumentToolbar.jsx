// src/documents/components/DocumentToolbar.jsx
import React from 'react'

export default function DocumentToolbar({ title, onBack }) {
  const handlePrint = () => {
    window.print()
  }

  return (
    <div 
      className="document-toolbar no-print"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '12px 28px',
        display: 'flex',
        alignItems: 'center',
        justify: 'space-between',
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
        fontFamily: "'Inter', 'Segoe UI', sans-serif"
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        {onBack && (
          <button
            onClick={onBack}
            style={{
              backgroundColor: '#f1f5f9',
              color: '#334155',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              padding: '7px 14px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = '#e2e8f0'
              e.currentTarget.style.color = '#0f172a'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = '#f1f5f9'
              e.currentTarget.style.color = '#334155'
            }}
          >
            ← Back
          </button>
        )}
        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#122C41' }}>
          {title || 'Quotation Preview'}
        </h3>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <span style={{ fontSize: '12px', color: '#64748b' }}>
          Tip: Enable <strong>Background Graphics</strong> in print settings.
        </span>

        <button
          onClick={handlePrint}
          style={{
            backgroundColor: '#122C41',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            padding: '8px 18px',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 2px 6px rgba(18, 44, 65, 0.2)',
            transition: 'all 0.2s'
          }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#1d4260'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#122C41'}
        >
          <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z" />
          </svg>
          Print / Save PDF
        </button>
      </div>
    </div>
  )
}
