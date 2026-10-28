// src/pages/shared/documents/DocumentsLanding.jsx
import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import { FOLDERS } from './documentConstants'
import UploadDocumentModal from './UploadDocumentModal'
import Toast from '../../../components/Toast'

const PRIMARY = '#122C41'
const FONT = "'Inter', 'Segoe UI', sans-serif"

export default function DocumentsLanding({ role = 'employee' }) {
  const navigate = useNavigate()
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState(null)

  const fetchDocs = async () => {
    try {
      setLoading(true)
      const res = await api.get('/documents/repository/')
      const backendDocs = res.data?.results || res.data || []
      setDocuments(Array.isArray(backendDocs) ? backendDocs : [])
    } catch (err) {
      console.warn('Backend document repository not reachable or empty.', err)
      setDocuments([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDocs()
  }, [])

  // Calculate doc count per folder
  const folderCounts = useMemo(() => {
    const counts = {}
    FOLDERS.forEach((f) => {
      counts[f.slug] = documents.filter((d) => d.category === f.slug).length
    })
    return counts
  }, [documents])


  const totalDocs = documents.length

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh', paddingBottom: 40 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }

        .folder-card {
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          border-radius: 16px;
          padding: 28px;
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
        }

        .folder-card:hover {
          transform: translateY(-4px);
          border-color: #93c5fd;
          box-shadow: 0 16px 32px -8px rgba(18, 44, 65, 0.12);
        }

        .folder-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: transparent;
          transition: background 0.25s;
        }

        .folder-card:hover::before {
          background: ${PRIMARY};
        }

        .search-input {
          border: 1.5px solid #e2e8f0;
          border-radius: 10px;
          padding: 12px 16px 12px 42px;
          font-size: 14px;
          font-family: ${FONT};
          width: 100%;
          background: #fff;
          color: #1e293b;
          outline: none;
          transition: all 0.15s;
        }

        .search-input:focus {
          border-color: ${PRIMARY};
          box-shadow: 0 0 0 3px rgba(18, 44, 65, 0.08);
        }

        .tag-pill {
          display: inline-flex;
          align-items: center;
          background: #f1f5f9;
          color: #475569;
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 11.5px;
          font-weight: 500;
        }
      `}</style>

      {/* ── BANNER HEADER ── */}
      <div
        style={{
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.92), rgba(11,30,45,0.65)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: 16,
          padding: '32px 36px',
          position: 'relative',
          marginBottom: 28,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 }}>
          <div>
            <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2, color: '#93c5fd', marginBottom: 6, textTransform: 'uppercase' }}>
              Company Repository
            </p>
            <h1 style={{ color: '#fff', fontSize: 28, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
              Documents
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14, marginTop: 8, maxWidth: 650, lineHeight: 1.5 }}>
              Access centralized corporate documents, product literature, commercial terms, and customer support guides.
            </p>
          </div>

          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
            <span
              style={{
                background: 'rgba(255,255,255,0.15)',
                color: '#fff',
                padding: '4px 12px',
                borderRadius: 20,
                fontSize: 11.5,
                fontWeight: 600,
                backdropFilter: 'blur(6px)',
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              Enterprise Repository
            </span>

            <button
              onClick={() => setUploadOpen(true)}
              style={{
                background: '#ffffff',
                color: PRIMARY,
                border: 'none',
                padding: '10px 20px',
                borderRadius: 10,
                fontSize: 13.5,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px)'
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.2)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.15)'
              }}
            >
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Upload Document
            </button>
          </div>
        </div>
      </div>

      {/* ── FOLDER TILES GRID ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(420px, 1fr))', gap: 24 }}>
        {FOLDERS.map((folder) => {
          const count = folderCounts[folder.slug] || 0

          return (
            <div
              key={folder.slug}
              className="folder-card"
              onClick={() => navigate(`/${role}/documents/${folder.slug}`)}
            >
              {/* Card Top: Folder Icon & Category Badge */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 14,
                    background: folder.badgeBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: folder.iconColor,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  }}
                >
                  <svg width="30" height="30" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19.5 21a3 3 0 003-3v-4.5a3 3 0 00-3-3h-1.5V9a3 3 0 00-3-3h-3.379a3 3 0 01-2.121-.879L8.379 4.12A3 3 0 006.257 3.243H4.5A3 3 0 001.5 6.243v11.757a3 3 0 003 3h15z" />
                  </svg>
                </div>

                <span
                  style={{
                    background: folder.badgeBg,
                    color: folder.badgeColor,
                    padding: '6px 12px',
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {folder.badge}
                </span>
              </div>

              {/* Folder Title & Description */}
              <h3 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.3px' }}>
                {folder.name}
              </h3>
              <p style={{ margin: '0 0 20px', fontSize: 13.5, color: '#64748b', lineHeight: 1.6, flex: 1 }}>
                {folder.description}
              </p>

              {/* Tags / Subcategories */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20 }}>
                {folder.stats.tags.map((tag, idx) => (
                  <span key={idx} className="tag-pill">
                    {tag}
                  </span>
                ))}
              </div>

              {/* Card Footer: Count & Browse Link */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 16,
                  borderTop: '1px solid #f1f5f9',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '4px 10px',
                      borderRadius: 12,
                      background: '#f1f5f9',
                      fontSize: 12,
                      fontWeight: 700,
                      color: PRIMARY,
                    }}
                  >
                    {count} {count === 1 ? 'Document' : 'Documents'}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    color: PRIMARY,
                  }}
                >
                  <span>Open Folder</span>
                  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}

      {/* ── UPLOAD DOCUMENT MODAL ── */}
      <UploadDocumentModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        defaultCategory="sales-marketing"
        onSuccess={(newDoc) => {
          setToastMessage(`Document "${newDoc?.title || 'file'}" uploaded successfully!`)
          fetchDocs()
        }}
      />
    </div>
  )
}
