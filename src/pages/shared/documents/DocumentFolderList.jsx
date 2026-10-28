// src/pages/shared/documents/DocumentFolderList.jsx
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api from '../../../api/axios'
import { FOLDERS, SAMPLE_DOCUMENTS, FILE_TYPE_COLORS, formatFileSize, triggerDownload } from './documentConstants'
import DocumentPreviewModal from './DocumentPreviewModal'
import UploadDocumentModal from './UploadDocumentModal'
import Toast from '../../../components/Toast'

const PRIMARY = '#122C41'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

export default function DocumentFolderList({ role = 'employee' }) {
  const { folderSlug } = useParams()
  const navigate = useNavigate()

  const currentFolder = useMemo(() => {
    return FOLDERS.find((f) => f.slug === folderSlug) || {
      slug: folderSlug,
      name: folderSlug ? folderSlug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) : 'Documents',
      description: 'Directory documents repository',
      badge: 'Folder',
      badgeBg: '#eff6ff',
      badgeColor: '#2563eb',
      iconColor: '#3b82f6',
      stats: { tags: [] },
    }
  }, [folderSlug])

  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedFormat, setSelectedFormat] = useState('ALL')
  const [selectedDoc, setSelectedDoc] = useState(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState(null)

  const fetchFolderDocs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/documents/repository/', {
        params: { category: folderSlug },
      })
      const backendDocs = res.data?.results || res.data || []
      setDocuments(Array.isArray(backendDocs) ? backendDocs : [])
    } catch (err) {
      console.warn('Backend repository endpoint unavailable or empty.', err)
      setDocuments([])
    } finally {
      setLoading(false)
    }
  }, [folderSlug])

  useEffect(() => {
    fetchFolderDocs()
  }, [fetchFolderDocs])

  // Filtered documents by search term and file format
  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch =
        !searchTerm.trim() ||
        doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (doc.description && doc.description.toLowerCase().includes(searchTerm.toLowerCase()))

      const docExt = (doc.file_type || '').toLowerCase()
      const matchesFormat =
        selectedFormat === 'ALL' ||
        (selectedFormat === 'PDF' && docExt === 'pdf') ||
        (selectedFormat === 'EXCEL' && ['xlsx', 'xls', 'csv'].includes(docExt)) ||
        (selectedFormat === 'WORD' && ['docx', 'doc'].includes(docExt)) ||
        (selectedFormat === 'OTHER' && !['pdf', 'xlsx', 'xls', 'csv', 'docx', 'doc'].includes(docExt))

      return matchesSearch && matchesFormat
    })
  }, [documents, searchTerm, selectedFormat])

  const handleOpenPreview = (doc) => {
    setSelectedDoc(doc)
    setPreviewOpen(true)
  }

  const handleDirectDownload = (e, doc) => {
    e.stopPropagation()
    triggerDownload(doc)
    setToastMessage(`Downloading "${doc.title}"...`)
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh', padding: '0 0 40px' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }

        .search-input {
          border: 1.5px solid #e2e8f0;
          border-radius: 8px;
          padding: 10px 14px 10px 38px;
          font-size: 13.5px;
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

        .filter-btn {
          padding: 7px 14px;
          border-radius: 8px;
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          border: 1px solid #e2e8f0;
          background: #fff;
          color: #64748b;
          transition: all 0.15s;
        }

        .filter-btn:hover {
          background: #f1f5f9;
          color: #1e293b;
        }

        .filter-btn.active {
          background: ${PRIMARY};
          color: #ffffff;
          border-color: ${PRIMARY};
        }

        thead th {
          background: ${PRIMARY};
          color: #e2e8f0;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          padding: 14px 18px;
          text-align: left;
          border-bottom: none;
          white-space: nowrap;
        }
        thead th:first-child { border-radius: 10px 0 0 0; }
        thead th:last-child { border-radius: 0 10px 0 0; }

        tbody td {
          padding: 14px 18px;
          font-size: 13px;
          color: #374151;
          border-bottom: 1px solid #f1f5f9;
          vertical-align: middle;
        }
        tbody tr:last-child td { border-bottom: none; }

        .doc-row {
          transition: background 0.15s;
          cursor: pointer;
        }
        .doc-row:hover {
          background: #f8fafc;
        }
        .doc-row:hover td {
          border-color: #e2e8f0;
        }

        .action-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 12px;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          color: #475569;
        }
        .action-btn:hover {
          background: #f1f5f9;
          color: #0f172a;
          border-color: #cbd5e1;
        }
        .action-btn-primary {
          background: #eff6ff;
          color: #2563eb;
          border-color: #bfdbfe;
        }
        .action-btn-primary:hover {
          background: #dbeafe;
          color: #1d4ed8;
          border-color: #93c5fd;
        }
      `}</style>

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}

      {/* ── TOP BREADCRUMB & BACK BAR ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#64748b' }}>
          <Link
            to={`/${role}/documents`}
            style={{ color: '#64748b', textDecoration: 'none', fontWeight: 500 }}
            onMouseEnter={(e) => (e.currentTarget.style.color = PRIMARY)}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
          >
            Documents
          </Link>
          <span>/</span>
          <span style={{ color: PRIMARY, fontWeight: 600 }}>{currentFolder.name}</span>
        </div>

        <button
          onClick={() => navigate(`/${role}/documents`)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '7px 14px',
            borderRadius: 8,
            border: '1px solid #e2e8f0',
            background: '#fff',
            color: '#475569',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#f1f5f9'
            e.currentTarget.style.borderColor = '#cbd5e1'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#fff'
            e.currentTarget.style.borderColor = '#e2e8f0'
          }}
        >
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M10 19l-7-7m0 0l7-7m-7 7h18" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back to Folders
        </button>
      </div>

      {/* ── FOLDER HEADER CARD ── */}
      <div
        style={{
          background: '#ffffff',
          border: `1px solid ${BORDER}`,
          borderRadius: 14,
          padding: '24px 28px',
          marginBottom: 24,
          boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: 14,
              background: currentFolder.badgeBg,
              color: currentFolder.iconColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="32" height="32" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19.5 21a3 3 0 003-3v-4.5a3 3 0 00-3-3h-1.5V9a3 3 0 00-3-3h-3.379a3 3 0 01-2.121-.879L8.379 4.12A3 3 0 006.257 3.243H4.5A3 3 0 001.5 6.243v11.757a3 3 0 003 3h15z" />
            </svg>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: PRIMARY, letterSpacing: '-0.3px' }}>
                {currentFolder.name}
              </h1>
              <span
                style={{
                  background: currentFolder.badgeBg,
                  color: currentFolder.badgeColor,
                  padding: '4px 10px',
                  borderRadius: 16,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {currentFolder.badge}
              </span>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13.5, color: '#64748b', maxWidth: 700 }}>
              {currentFolder.description}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Folder Files</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: PRIMARY, marginTop: 2 }}>
              {documents.length}
            </div>
          </div>

          <button
            onClick={() => setUploadOpen(true)}
            style={{
              background: PRIMARY,
              color: '#fff',
              border: 'none',
              padding: '10px 20px',
              borderRadius: 10,
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 2px 8px rgba(18, 44, 65, 0.2)',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#1a3f5c')}
            onMouseLeave={(e) => (e.currentTarget.style.background = PRIMARY)}
          >
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
              <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Upload Document
          </button>
        </div>
      </div>

      {/* ── MAIN DOCUMENTS TABLE CARD ── */}
      <div
        style={{
          background: '#ffffff',
          border: `1px solid ${BORDER}`,
          borderRadius: 14,
          padding: '24px',
          boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
        }}
      >
        {/* Search & Format Tabs Row */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            marginBottom: 20,
          }}
        >
          {/* Search */}
          <div style={{ position: 'relative', width: '100%', maxWidth: 360 }}>
            <svg
              width="16"
              height="16"
              fill="none"
              viewBox="0 0 24 24"
              stroke="#94a3b8"
              strokeWidth={2}
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            >
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <input
              className="search-input"
              placeholder="Search by document title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Format Filter Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {['ALL', 'PDF', 'EXCEL', 'WORD', 'OTHER'].map((fmt) => (
              <button
                key={fmt}
                className={`filter-btn ${selectedFormat === fmt ? 'active' : ''}`}
                onClick={() => setSelectedFormat(fmt)}
              >
                {fmt === 'ALL' ? 'All Files' : fmt}
              </button>
            ))}
          </div>
        </div>

        {/* Results Counter */}
        <div style={{ marginBottom: 14, fontSize: 13, color: '#64748b' }}>
          Showing {filteredDocs.length} of {documents.length} document{documents.length !== 1 ? 's' : ''}
        </div>

        {/* Documents Table */}
        <div style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${BORDER}` }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                <th style={{ width: 60 }}>Type</th>
                <th>Document Title</th>
                <th style={{ width: 140 }}>Category</th>
                <th style={{ width: 100 }}>Size</th>
                <th style={{ width: 90 }}>Version</th>
                <th style={{ width: 120 }}>Date</th>
                <th style={{ width: 180, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                    Loading documents...
                  </td>
                </tr>
              ) : filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: 50, textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, color: '#94a3b8' }}>
                      <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <div style={{ fontSize: 15, fontWeight: 600, color: '#64748b' }}>No documents found</div>
                      <div style={{ fontSize: 13 }}>
                        {searchTerm ? 'No documents matched your search filter.' : 'No files have been added to this folder yet.'}
                      </div>
                      {searchTerm ? (
                        <button
                          onClick={() => {
                            setSearchTerm('')
                            setSelectedFormat('ALL')
                          }}
                          style={{
                            marginTop: 8,
                            padding: '6px 14px',
                            borderRadius: 6,
                            border: '1px solid #cbd5e1',
                            background: '#fff',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                            color: PRIMARY,
                          }}
                        >
                          Clear Filters
                        </button>
                      ) : (
                        <button
                          onClick={() => setUploadOpen(true)}
                          style={{
                            marginTop: 8,
                            padding: '8px 16px',
                            borderRadius: 8,
                            border: 'none',
                            background: PRIMARY,
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          Upload Document
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc, idx) => {
                  const ext = (doc.file_type || 'pdf').toLowerCase()
                  const badge = FILE_TYPE_COLORS[ext] || { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', label: ext.toUpperCase() }
                  const dateStr = new Date(doc.created_at || Date.now()).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })

                  return (
                    <tr
                      key={doc.id || idx}
                      className="doc-row"
                      onClick={() => handleOpenPreview(doc)}
                    >
                      {/* Format Badge */}
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            background: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                            letterSpacing: '0.04em',
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>

                      {/* Title & Description */}
                      <td>
                        <div style={{ fontWeight: 600, color: PRIMARY, fontSize: 13.5 }}>
                          {doc.title}
                        </div>
                        {doc.description && (
                          <div
                            style={{
                              fontSize: 12,
                              color: '#64748b',
                              marginTop: 2,
                              maxWidth: 460,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {doc.description}
                          </div>
                        )}
                      </td>

                      {/* Category */}
                      <td>
                        <span style={{ fontSize: 12.5, color: '#475569' }}>
                          {doc.category_display || currentFolder.name}
                        </span>
                      </td>

                      {/* Size */}
                      <td>
                        <span style={{ fontSize: 12.5, color: '#64748b', fontWeight: 500 }}>
                          {formatFileSize(doc.file_size)}
                        </span>
                      </td>

                      {/* Version */}
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 7px',
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 600,
                            background: '#f1f5f9',
                            color: '#475569',
                          }}
                        >
                          v{doc.version || '1.0'}
                        </span>
                      </td>

                      {/* Upload Date */}
                      <td>
                        <span style={{ fontSize: 12.5, color: '#64748b' }}>
                          {dateStr}
                        </span>
                      </td>

                      {/* Actions */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={(e) => e.stopPropagation()}>
                          <button
                            className="action-btn action-btn-primary"
                            onClick={() => handleOpenPreview(doc)}
                            title="Preview Document"
                          >
                            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            Preview
                          </button>

                          <button
                            className="action-btn"
                            onClick={(e) => handleDirectDownload(e, doc)}
                            title="Download Document"
                          >
                            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            Download
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── PREVIEW MODAL ── */}
      <DocumentPreviewModal
        doc={selectedDoc}
        open={previewOpen}
        onClose={() => {
          setPreviewOpen(false)
          setSelectedDoc(null)
        }}
      />

      {/* ── UPLOAD DOCUMENT MODAL ── */}
      <UploadDocumentModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        defaultCategory={folderSlug}
        onSuccess={(newDoc) => {
          setToastMessage(`Document "${newDoc?.title || 'file'}" uploaded successfully!`)
          fetchFolderDocs()
        }}
      />
    </div>
  )
}
