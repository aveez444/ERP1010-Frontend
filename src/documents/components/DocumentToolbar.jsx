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
        backgroundColor: '#1e293b',
        color: '#ffffff',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {onBack && (
          <button
            onClick={onBack}
            style={{
              backgroundColor: '#334155',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              padding: '6px 14px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'background-color 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#475569'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#334155'}
          >
            ← Back
          </button>
        )}
        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#f8fafc' }}>
          {title || 'Document Preview'}
        </h3>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <span style={{ fontSize: '12px', color: '#94a3b8' }}>
          Tip: Select <strong>Save as PDF</strong> &amp; enable <strong>Background Graphics</strong> in print dialog.
        </span>

        <button
          onClick={handlePrint}
          style={{
            backgroundColor: '#0284c7',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            padding: '8px 18px',
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
            transition: 'background-color 0.2s'
          }}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#0369a1'}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#0284c7'}
        >
          🖨 Print / Save as PDF
        </button>
      </div>
    </div>
  )
}
