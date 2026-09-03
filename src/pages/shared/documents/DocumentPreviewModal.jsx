// src/pages/shared/documents/DocumentPreviewModal.jsx
import { useState, useEffect } from 'react'
import { FILE_TYPE_COLORS, formatFileSize, triggerDownload } from './documentConstants'

const PRIMARY = '#122C41'
const FONT = "'Inter', 'Segoe UI', sans-serif"

export default function DocumentPreviewModal({ doc, open, onClose }) {
  const [blobUrl, setBlobUrl] = useState(null)
  const [loadingPdf, setLoadingPdf] = useState(false)
  const [previewError, setPreviewError] = useState(false)

  // Escape key and body scroll lock
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    if (open) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [open, onClose])

  // Fetch file as blob to guarantee cross-origin iframe embedding and avoid frame-blocking
  useEffect(() => {
    let isCancelled = false
    let currentObjectUrl = null

    async function loadFileBlob() {
      if (!open || !doc) return

      if (!doc.file_url) {
        setBlobUrl(null)
        setLoadingPdf(false)
        setPreviewError(false)
        return
      }

      const ext = (doc.file_type || '').toLowerCase()
      if (ext === 'pdf' || ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) {
        setLoadingPdf(true)
        setPreviewError(false)

        try {
          const res = await fetch(doc.file_url, {
            headers: {
              ...(localStorage.getItem('access_token')
                ? { Authorization: `Bearer ${localStorage.getItem('access_token')}` }
                : {}),
              ...(localStorage.getItem('tenant_id')
                ? { 'x-tenant-id': localStorage.getItem('tenant_id') }
                : {}),
            },
          })

          if (!res.ok) {
            throw new Error(`Server returned HTTP ${res.status}`)
          }

          const blob = await res.blob()
          if (!isCancelled) {
            currentObjectUrl = URL.createObjectURL(blob)
            setBlobUrl(currentObjectUrl)
          }
        } catch (err) {
          console.warn('Direct blob fetch encountered an issue, falling back to direct URL:', err)
          if (!isCancelled) {
            setBlobUrl(doc.file_url)
          }
        } finally {
          if (!isCancelled) {
            setLoadingPdf(false)
          }
        }
      } else {
        setBlobUrl(doc.file_url)
        setLoadingPdf(false)
        setPreviewError(false)
      }
    }

    loadFileBlob()

    return () => {
      isCancelled = true
      if (currentObjectUrl) {
        URL.revokeObjectURL(currentObjectUrl)
      }
      setBlobUrl(null)
    }
  }, [doc, open])

  if (!open || !doc) return null

  const fileType = (doc.file_type || 'pdf').toLowerCase()
  const badgeStyle = FILE_TYPE_COLORS[fileType] || {
    bg: '#f1f5f9',
    color: '#475569',
    border: '#cbd5e1',
    label: fileType.toUpperCase(),
  }
  const formattedDate = new Date(doc.created_at || Date.now()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        fontFamily: FONT,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          width: '100%',
          maxWidth: 980,
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'modalFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <style>{`
          @keyframes modalFadeIn {
            from { opacity: 0; transform: scale(0.97) translateY(8px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
          }
          @keyframes modalSpin {
            to { transform: rotate(360deg); }
          }
        `}</style>

        {/* ── MODAL HEADER ── */}
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '6px 12px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.05em',
                background: badgeStyle.bg,
                color: badgeStyle.color,
                border: `1px solid ${badgeStyle.border}`,
                flexShrink: 0,
              }}
            >
              {badgeStyle.label}
            </span>

            <div style={{ minWidth: 0 }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: 17,
                  fontWeight: 700,
                  color: PRIMARY,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
                title={doc.title}
              >
                {doc.title}
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, fontSize: 12, color: '#64748b' }}>
                <span>{doc.category_display || doc.category}</span>
                <span>•</span>
                <span>Version {doc.version || '1.0'}</span>
                <span>•</span>
                <span>{formatFileSize(doc.file_size)}</span>
                <span>•</span>
                <span>{formattedDate}</span>
              </div>
            </div>
          </div>

          {/* Action buttons & Close */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            {doc.file_url && (
              <a
                href={doc.file_url}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#475569',
                  background: '#f1f5f9',
                  border: '1px solid #e2e8f0',
                  textDecoration: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#e2e8f0')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#f1f5f9')}
              >
                <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                New Tab
              </a>
            )}

            <button
              onClick={() => triggerDownload(doc)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                color: '#fff',
                background: PRIMARY,
                border: 'none',
                cursor: 'pointer',
                transition: 'background 0.15s',
                boxShadow: '0 2px 6px rgba(18, 44, 65, 0.2)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#1a3f5c')}
              onMouseLeave={(e) => (e.currentTarget.style.background = PRIMARY)}
            >
              <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Download
            </button>

            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                borderRadius: 8,
                width: 34,
                height: 34,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#94a3b8',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f1f5f9'
                e.currentTarget.style.color = '#0f172a'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.color = '#94a3b8'
              }}
            >
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* ── PREVIEW BODY ── */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            background: '#f8fafc',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 520,
            position: 'relative',
          }}
        >
          {loadingPdf ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: '#64748b' }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  border: '3px solid #e2e8f0',
                  borderTopColor: PRIMARY,
                  animation: 'modalSpin 0.8s linear infinite',
                }}
              />
              <span style={{ fontSize: 14, fontWeight: 500 }}>Loading document preview...</span>
            </div>
          ) : doc.file_url ? (
            fileType === 'pdf' && blobUrl ? (
              <iframe
                src={`${blobUrl}#toolbar=1&navpanes=0`}
                title={doc.title}
                style={{
                  width: '100%',
                  height: '660px',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  background: '#fff',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                }}
              />
            ) : ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(fileType) && blobUrl ? (
              <img
                src={blobUrl}
                alt={doc.title}
                style={{
                  maxWidth: '100%',
                  maxHeight: '640px',
                  objectFit: 'contain',
                  borderRadius: 10,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
                }}
              />
            ) : (
              <div
                style={{
                  background: '#fff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 14,
                  padding: '40px 32px',
                  textAlign: 'center',
                  maxWidth: 500,
                  boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
                }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 16,
                    background: badgeStyle.bg,
                    color: badgeStyle.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px',
                    fontSize: 20,
                    fontWeight: 700,
                  }}
                >
                  {badgeStyle.label}
                </div>
                <h3 style={{ margin: '0 0 8px', color: PRIMARY, fontSize: 18, fontWeight: 700 }}>{doc.title}</h3>
                <p style={{ margin: '0 0 24px', color: '#64748b', fontSize: 13.5, lineHeight: 1.5 }}>
                  This format ({badgeStyle.label}) can be viewed by downloading to your device or opening directly.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                  <button
                    onClick={() => triggerDownload(doc)}
                    style={{
                      background: PRIMARY,
                      color: '#fff',
                      border: 'none',
                      padding: '10px 20px',
                      borderRadius: 8,
                      fontWeight: 600,
                      fontSize: 13.5,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Download File ({formatFileSize(doc.file_size)})
                  </button>
                  {doc.file_url && (
                    <a
                      href={doc.file_url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        background: '#f1f5f9',
                        color: '#334155',
                        border: '1px solid #cbd5e1',
                        padding: '10px 18px',
                        borderRadius: 8,
                        fontWeight: 600,
                        fontSize: 13.5,
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      Open in Tab
                    </a>
                  )}
                </div>
              </div>
            )
          ) : (
            /* ── VISUAL DOCUMENT SHEET (DEMO/SAMPLE PREVIEW) ── */
            <div
              style={{
                width: '100%',
                maxWidth: 760,
                background: '#fff',
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
                padding: '36px 44px',
                color: '#1e293b',
              }}
            >
              {/* Document Header Banner */}
              <div
                style={{
                  borderBottom: '2px solid #122C41',
                  paddingBottom: 20,
                  marginBottom: 24,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                }}
              >
                <div>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: 1.2,
                      color: '#64748b',
                    }}
                  >
                    ApoCorp Internal Repository
                  </span>
                  <h1 style={{ margin: '6px 0 0', fontSize: 22, fontWeight: 700, color: PRIMARY }}>
                    {doc.title}
                  </h1>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      background: badgeStyle.bg,
                      color: badgeStyle.color,
                      border: `1px solid ${badgeStyle.border}`,
                    }}
                  >
                    {badgeStyle.label}
                  </span>
                </div>
              </div>

              {/* Meta information grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 16,
                  padding: '16px 20px',
                  background: '#f8fafc',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  marginBottom: 28,
                  fontSize: 13,
                }}
              >
                <div>
                  <div style={{ color: '#64748b', fontSize: 11, fontWeight: 500 }}>CATEGORY</div>
                  <div style={{ fontWeight: 600, color: '#0f172a', marginTop: 2 }}>{doc.category_display || doc.category}</div>
                </div>
                <div>
                  <div style={{ color: '#64748b', fontSize: 11, fontWeight: 500 }}>VERSION</div>
                  <div style={{ fontWeight: 600, color: '#0f172a', marginTop: 2 }}>v{doc.version || '1.0'}</div>
                </div>
                <div>
                  <div style={{ color: '#64748b', fontSize: 11, fontWeight: 500 }}>FILE SIZE</div>
                  <div style={{ fontWeight: 600, color: '#0f172a', marginTop: 2 }}>{formatFileSize(doc.file_size)}</div>
                </div>
                <div>
                  <div style={{ color: '#64748b', fontSize: 11, fontWeight: 500 }}>RELEASE DATE</div>
                  <div style={{ fontWeight: 600, color: '#0f172a', marginTop: 2 }}>{formattedDate}</div>
                </div>
              </div>

              {/* Overview & Description Section */}
              <div style={{ marginBottom: 28 }}>
                <h4 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: PRIMARY, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Document Summary & Objective
                </h4>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: '#334155' }}>
                  {doc.description || 'This document is maintained as part of the official ApoCorp organization archives and serves as standard operating reference.'}
                </p>
              </div>

              {/* Document Key Highlights / Sections */}
              <div style={{ marginBottom: 28 }}>
                <h4 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700, color: PRIMARY, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Key Sections Included
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {[
                    '1. Executive Summary & Scope',
                    '2. Standard Operating Procedures',
                    '3. Commercial Terms & SLA Metrics',
                    '4. Technical Compliance & Specifications',
                    '5. Approval Matrix & Authorization',
                    '6. Revision History & Audit Logs',
                  ].map((sec, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 14px',
                        background: '#f1f5f9',
                        borderRadius: 8,
                        fontSize: 13,
                        color: '#334155',
                        fontWeight: 500,
                      }}
                    >
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#3b82f6" strokeWidth={2.5}>
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      {sec}
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Note Box */}
              <div
                style={{
                  padding: '14px 18px',
                  background: '#f0fdf4',
                  borderRadius: 8,
                  border: '1px solid #bbf7d0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth={2}>
                    <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span style={{ fontSize: 13, color: '#15803d', fontWeight: 500 }}>
                    Verified Master Copy • Managed via Django Admin
                  </span>
                </div>
                <button
                  onClick={() => triggerDownload(doc)}
                  style={{
                    background: '#16a34a',
                    color: '#fff',
                    border: 'none',
                    padding: '6px 14px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Download File
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── FOOTER ── */}
        <div
          style={{
            padding: '14px 24px',
            borderTop: '1px solid #e2e8f0',
            background: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
            color: '#64748b',
          }}
        >
          <div>
            ApoCorp Document Repository • Access restricted according to role permissions.
          </div>
          <button
            onClick={onClose}
            style={{
              padding: '6px 16px',
              borderRadius: 6,
              background: '#f1f5f9',
              border: '1px solid #cbd5e1',
              fontSize: 13,
              fontWeight: 600,
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
