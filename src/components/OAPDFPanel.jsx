// src/components/OAPDFPanel.jsx
//
// Usage in Oadetail page (header action row):
//
//   <OAPDFPanel
//     oaId={oa.id}
//     oaNumber={oa.oa_number}
//     status={oa.status}
//   />
//
// The panel renders as INLINE BUTTONS (no card wrapper) so it
// sits naturally alongside other action buttons.

import { useState, useEffect } from 'react'

const PRIMARY = '#122C41'
const FONT = "'Lato', 'Inter', 'Segoe UI', sans-serif"
const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

// ── Helpers ───────────────────────────────────────────────────────────────────

function getPdfUrl(id, download = false) {
  return `${BASE_URL}/documents/oa/${id}/pdf/${download ? '?download=true' : ''}`
}

function getAuthHeaders() {
  const token = localStorage.getItem('access_token')
  const tenantId = localStorage.getItem('tenant_id')
  const h = {}
  if (token) h['Authorization'] = `Bearer ${token}`
  if (tenantId) h['x-tenant-id'] = tenantId
  return h
}

async function fetchPdfBlob(oaId, download = false) {
  const res = await fetch(getPdfUrl(oaId, download), { headers: getAuthHeaders() })
  if (!res.ok) throw new Error(`Server returned ${res.status}`)
  return res.blob()
}

// Downloads PDF and returns the local blob URL (caller must revoke when done)
async function downloadPdf(oaId, oaNumber) {
  const blob = await fetchPdfBlob(oaId, true)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `OA_${oaNumber}.pdf`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}

// ── Spinner ───────────────────────────────────────────────────────────────────

function Spinner({ size = 14, color = '#fff' }) {
  return (
    <>
      <style>{`@keyframes oapdf-spin{to{transform:rotate(360deg)}}`}</style>
      <span style={{
        display: 'inline-block', width: size, height: size,
        border: `2px solid rgba(255,255,255,0.3)`,
        borderTopColor: color, borderRadius: '50%',
        animation: 'oapdf-spin 0.7s linear infinite', flexShrink: 0,
      }} />
    </>
  )
}

// ── PDF Preview Modal ─────────────────────────────────────────────────────────

function PDFPreviewModal({ oaId, oaNumber, onClose }) {
  const [blobUrl, setBlobUrl] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    let objectUrl = null
    fetchPdfBlob(oaId)
      .then(blob => {
        objectUrl = URL.createObjectURL(blob)
        setBlobUrl(objectUrl)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [oaId])

  const handleDownload = async () => {
    setDownloading(true)
    try {
      await downloadPdf(oaId, oaNumber)
    } catch (e) {
      alert('Download failed: ' + e.message)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(0,0,0,0.75)',
      display: 'flex', flexDirection: 'column', backdropFilter: 'blur(4px)',
    }}>
      {/* Header */}
      <div style={{
        background: PRIMARY, color: '#fff', flexShrink: 0,
        padding: '12px 20px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
          </svg>
          <span style={{ fontSize: 15, fontWeight: 700, fontFamily: FONT }}>
            {oaNumber} — Preview
          </span>
          {loading && <Spinner size={13} color="rgba(255,255,255,0.7)" />}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handleDownload} disabled={!blobUrl || downloading} style={{
            background: '#16a34a', color: '#fff', border: 'none',
            padding: '7px 16px', borderRadius: 7, fontSize: 12, fontWeight: 600,
            cursor: (!blobUrl || downloading) ? 'not-allowed' : 'pointer',
            fontFamily: FONT, display: 'inline-flex', alignItems: 'center', gap: 6,
            opacity: (!blobUrl || downloading) ? 0.6 : 1,
          }}>
            {downloading ? <Spinner size={12} /> : (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
            )}
            {downloading ? 'Downloading…' : 'Download'}
          </button>
          <button onClick={onClose} style={{
            background: 'rgba(255,255,255,0.15)', color: '#fff',
            border: '1px solid rgba(255,255,255,0.3)',
            padding: '7px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600,
            cursor: 'pointer', fontFamily: FONT,
            display: 'inline-flex', alignItems: 'center', gap: 6,
          }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            Close
          </button>
        </div>
      </div>

      {/* PDF area */}
      <div style={{ flex: 1, overflow: 'hidden', background: '#404040' }}>
        {loading && !error && (
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, color: '#fff' }}>
            <div style={{ width: 36, height: 36, border: '3px solid rgba(255,255,255,0.2)', borderTopColor: '#fff', borderRadius: '50%', animation: 'oapdf-spin 0.8s linear infinite' }} />
            <span style={{ fontFamily: FONT, fontSize: 14 }}>Generating PDF…</span>
            <span style={{ fontFamily: FONT, fontSize: 12, opacity: 0.55 }}>May take a few seconds for large documents</span>
          </div>
        )}
        {error && (
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#fca5a5', padding: 32 }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <div style={{ fontFamily: FONT, textAlign: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>PDF generation failed</div>
              <div style={{ fontSize: 13, opacity: 0.8 }}>{error}</div>
            </div>
          </div>
        )}
        {blobUrl && (
          <iframe
            src={`${blobUrl}#toolbar=0&navpanes=0`}
            style={{ width: '100%', height: '100%', border: 'none' }}
            title="PDF Preview"
          />
        )}
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function OAPDFPanel({
  oaId,
  oaNumber,
  status = 'PENDING',
}) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const handleDirectDownload = async () => {
    if (downloading) return
    setDownloading(true)
    try {
      await downloadPdf(oaId, oaNumber)
    } catch (e) {
      alert('Download failed: ' + e.message)
    } finally {
      setDownloading(false)
    }
  }

  const outlineBtn = {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 18px',
    border: '1.5px solid #e2e8f0', borderRadius: 8,
    background: '#fff', fontSize: '13px', fontWeight: 600,
    cursor: 'pointer', color: PRIMARY, fontFamily: FONT,
  }

  return (
    <>
      {/* React Document Engine Preview & Print */}
      <button
        onClick={() => {
          const currentPath = window.location.pathname
          const prefix = currentPath.includes('/manager') ? '/manager' : '/employee'
          window.location.href = `${prefix}/print-preview/oa/${oaId}`
        }}
        style={{ ...outlineBtn, borderColor: '#0284c7', color: '#0284c7', background: '#f0f9ff', fontWeight: 700 }}
        title="Preview & Print Document"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 6 2 18 2 18 9"></polyline>
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
          <rect x="6" y="14" width="12" height="8"></rect>
        </svg>
        Print / Save PDF
      </button>

      {/* Preview PDF (Commented out - uncomment to re-enable) */}
      {/*
      <button
        onClick={() => setPreviewOpen(true)}
        style={outlineBtn}
        title="Preview PDF"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        Preview PDF
      </button>
      */}

      {/* Download PDF (Commented out - uncomment to re-enable) */}
      {/*
      <button
        onClick={handleDirectDownload}
        disabled={downloading}
        style={{ ...outlineBtn, opacity: downloading ? 0.65 : 1, cursor: downloading ? 'not-allowed' : 'pointer' }}
        title="Download PDF"
      >
        {downloading
          ? <Spinner size={13} color={PRIMARY} />
          : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#122c41" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
            </svg>
          )
        }
        {downloading ? 'Downloading…' : 'Download PDF'}
      </button>
      */}

      {/* Modals */}
      {/*
      {previewOpen && (
        <PDFPreviewModal
          oaId={oaId}
          oaNumber={oaNumber}
          onClose={() => setPreviewOpen(false)}
        />
      )}
      */}
    </>
  )
}
