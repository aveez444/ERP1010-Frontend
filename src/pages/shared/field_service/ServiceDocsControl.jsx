// src/pages/shared/field_service/ServiceDocsControl.jsx
import React, { useState, useEffect } from 'react'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtDate,
  DOC_TYPES,
} from './fieldServiceConstants'

export default function ServiceDocsControl({ role = 'manager' }) {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedType, setSelectedType] = useState('')
  const [search, setSearch] = useState('')

  // Upload modal
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadForm, setUploadForm] = useState({
    doc_type: 'SERVICE_REPORT',
    title: '',
    revision: 'R0',
    file: null,
    is_customer_accessible: true,
  })

  useEffect(() => {
    fetchDocuments()
  }, [selectedType])

  const fetchDocuments = async () => {
    setLoading(true)
    try {
      const params = {}
      if (selectedType) params.doc_type = selectedType

      const res = await api.get('/field-service/documents/', { params })
      const data = res.data?.results || res.data || []
      setDocuments(data)
    } catch (err) {
      console.error('Error fetching service documents:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleUploadSubmit = async (e) => {
    e.preventDefault()
    if (!uploadForm.file) return alert('Please select a file to upload')
    if (!uploadForm.title.trim()) return alert('Please enter document title')

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('doc_type', uploadForm.doc_type)
      formData.append('title', uploadForm.title)
      formData.append('revision', uploadForm.revision)
      formData.append('file', uploadForm.file)
      formData.append('is_customer_accessible', uploadForm.is_customer_accessible)

      await api.post('/field-service/documents/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setShowUploadModal(false)
      setUploadForm({ doc_type: 'SERVICE_REPORT', title: '', revision: 'R0', file: null, is_customer_accessible: true })
      fetchDocuments()
      alert('Document uploaded and revision numbered successfully!')
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to upload document')
    } finally {
      setUploading(false)
    }
  }

  const filtered = documents.filter(d => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (d.doc_number || '').toLowerCase().includes(q) ||
      (d.title || '').toLowerCase().includes(q) ||
      (d.doc_type || '').toLowerCase().includes(q)
    )
  })

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b' }}>
      {/* Banner */}
      <div
        style={{
          borderRadius: 14,
          padding: '24px 30px',
          color: '#fff',
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.92), rgba(18,44,65,0.78)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          boxShadow: '0 4px 20px rgba(18,44,65,0.15)',
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#93c5fd', marginBottom: 4 }}>
            Quality & Compliance Archive
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
            Documentation Control Module
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#cbd5e1' }}>
            Centralized document numbering, revision tracking (R0, R1), calibration certificates, GA drawings, P&ID diagrams, and field service reports.
          </p>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          style={{
            background: '#fff',
            color: PRIMARY,
            border: 'none',
            borderRadius: 8,
            padding: '10px 18px',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          + Upload & Issue Document
        </button>
      </div>

      {/* Main card */}
      <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${BORDER}`, padding: '20px 24px' }}>
        {/* Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>DOCUMENT TYPE:</span>
            <button
              onClick={() => setSelectedType('')}
              style={{
                background: selectedType === '' ? PRIMARY : '#f1f5f9',
                color: selectedType === '' ? '#fff' : '#475569',
                border: 'none',
                borderRadius: 20,
                padding: '5px 12px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              All Types
            </button>
            {Object.entries(DOC_TYPES).slice(0, 6).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setSelectedType(key)}
                style={{
                  background: selectedType === key ? PRIMARY : '#f1f5f9',
                  color: selectedType === key ? '#fff' : '#475569',
                  border: 'none',
                  borderRadius: 20,
                  padding: '5px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Search doc code / title..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              border: `1px solid ${BORDER}`,
              fontSize: 12,
              width: 250,
              outline: 'none',
            }}
          />
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b' }}>
            Loading controlled documents...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#94a3b8' }}>
            No documents found matching criteria.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: PRIMARY, color: '#fff', textAlign: 'left', fontSize: 11, textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 14px', borderRadius: '8px 0 0 8px' }}>Doc Number</th>
                  <th style={{ padding: '12px 14px' }}>Title & Description</th>
                  <th style={{ padding: '12px 14px' }}>Document Type</th>
                  <th style={{ padding: '12px 14px' }}>Revision</th>
                  <th style={{ padding: '12px 14px' }}>Client Access</th>
                  <th style={{ padding: '12px 14px' }}>Uploaded Date</th>
                  <th style={{ padding: '12px 14px', borderRadius: '0 8px 8px 0' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(doc => (
                  <tr key={doc.id} style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <td style={{ padding: '14px', fontWeight: 700, color: PRIMARY }}>
                      {doc.doc_number}
                    </td>
                    <td style={{ padding: '14px', fontWeight: 600 }}>
                      {doc.title}
                    </td>
                    <td style={{ padding: '14px' }}>
                      <span style={{ background: '#f1f5f9', color: '#334155', padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>
                        {DOC_TYPES[doc.doc_type] || doc.doc_type}
                      </span>
                    </td>
                    <td style={{ padding: '14px' }}>
                      <span style={{ fontWeight: 700, background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: 4, fontSize: 11 }}>
                        {doc.revision || 'R0'}
                      </span>
                    </td>
                    <td style={{ padding: '14px' }}>
                      <span style={{ color: doc.is_customer_accessible ? '#0a9e6e' : '#64748b', fontSize: 12, fontWeight: 600 }}>
                        {doc.is_customer_accessible ? '● Customer Visible' : '○ Internal Only'}
                      </span>
                    </td>
                    <td style={{ padding: '14px', color: '#64748b' }}>
                      {fmtDate(doc.created_at)}
                    </td>
                    <td style={{ padding: '14px' }}>
                      {doc.file && (
                        <a
                          href={doc.file}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            background: '#f1f5f9',
                            border: `1px solid ${BORDER}`,
                            borderRadius: 4,
                            padding: '4px 10px',
                            fontSize: 12,
                            fontWeight: 600,
                            color: '#1a7fd4',
                            textDecoration: 'none',
                          }}
                        >
                          View / Download
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upload Document Modal */}
      {showUploadModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, width: 480, maxWidth: '92%' }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 16px', color: PRIMARY }}>
              Upload Controlled Document
            </h3>

            <form onSubmit={handleUploadSubmit}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Document Type *
                </label>
                <select
                  value={uploadForm.doc_type}
                  onChange={e => setUploadForm({ ...uploadForm, doc_type: e.target.value })}
                  style={{ width: '100%', padding: '9px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13 }}
                >
                  {Object.entries(DOC_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Document Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. SWAS System pH-101 Calibration Certificate"
                  required
                  value={uploadForm.title}
                  onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })}
                  style={{ width: '100%', padding: '9px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                    Revision
                  </label>
                  <input
                    type="text"
                    value={uploadForm.revision}
                    onChange={e => setUploadForm({ ...uploadForm, revision: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', paddingTop: 20 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={uploadForm.is_customer_accessible}
                      onChange={e => setUploadForm({ ...uploadForm, is_customer_accessible: e.target.checked })}
                    />
                    <span>Customer Accessible</span>
                  </label>
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Select File (PDF / Drawing / Doc) *
                </label>
                <input
                  type="file"
                  required
                  onChange={e => setUploadForm({ ...uploadForm, file: e.target.files[0] })}
                  style={{ width: '100%', fontSize: 12 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  style={{ background: PRIMARY, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  {uploading ? 'Uploading…' : 'Upload Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
