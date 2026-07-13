// components/RevisionHistory.jsx
import { useState, useEffect } from 'react'
import api from '../api/axios'

const FONT = "'Inter', 'Segoe UI', sans-serif"
const PRIMARY = '#122C41'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8">
    <path d={d} />
  </svg>
)

const ic = {
  history: 'M12 8v4l3 3M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z',
  chevronRight: 'M9 18l6-6-6-6',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  gitBranch: 'M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M18 9a3 3 0 0 1-3 3H9a3 3 0 0 0-3 3',
}

export default function RevisionHistory({ enquiryId, currentRevision, onRevisionSelect }) {
  const [revisions, setRevisions] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const [comparing, setComparing] = useState({ from: null, to: null })
  const [differences, setDifferences] = useState(null)

  useEffect(() => {
    if (expanded && enquiryId) {
      fetchRevisions()
    }
  }, [expanded, enquiryId])

  const fetchRevisions = async () => {
    setLoading(true)
    try {
      const response = await api.get(`/enquiries/${enquiryId}/revisions/`)
      setRevisions(response.data.revisions || [])
    } catch (error) {
      console.error('Error fetching revisions:', error)
    } finally {
      setLoading(false)
    }
  }

  const compareRevisions = async (fromRev, toRev) => {
    try {
      const response = await api.get(`/enquiries/${enquiryId}/compare_revision/?from=${fromRev}&to=${toRev}`)
      setDifferences(response.data.differences)
    } catch (error) {
      console.error('Error comparing revisions:', error)
      alert('Failed to compare revisions')
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getChangedFieldsSummary = (changedFields) => {
    if (!changedFields) return []
    return Object.keys(changedFields).map(field => {
      const labels = {
        subject: 'Subject',
        product_name: 'Product',
        priority: 'Priority',
        status: 'Status',
        due_date: 'Due Date',
        target_submission_date: 'Target Date',
        prospective_value: 'Value',
        region: 'Region',
        assigned_to: 'Assigned To',
        enquiry_type: 'Enquiry Type'
      }
      return labels[field] || field
    })
  }

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          background: '#f3f4f6',
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          fontSize: 12,
          fontWeight: 500,
          cursor: 'pointer',
          fontFamily: FONT,
          color: '#374151'
        }}
      >
        <Icon d={ic.history} size={14} color="#6b7280" />
        Revision History ({revisions.length + 1})
      </button>
    )
  }

  return (
    <div style={{
      position: 'fixed',
      right: 0,
      top: 0,
      bottom: 0,
      width: 480,
      background: '#fff',
      boxShadow: '-4px 0 20px rgba(0,0,0,.1)',
      zIndex: 1050,
      display: 'flex',
      flexDirection: 'column',
      fontFamily: FONT
    }}>
      {/* Header */}
      <div style={{
        padding: '20px 24px',
        borderBottom: '1px solid #eef0f4',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>
            Revision History
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6b7280' }}>
            Track all changes to this enquiry
          </p>
        </div>
        <button
          onClick={() => {
            setExpanded(false)
            setDifferences(null)
            setComparing({ from: null, to: null })
          }}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: 20,
            color: '#9ca3af'
          }}
        >
          ×
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#9ca3af' }}>Loading...</div>
        ) : (
          <>
            {/* Current Version */}
            <div style={{
              padding: '14px 16px',
              background: '#e8f4fd',
              borderRadius: 10,
              marginBottom: 16,
              border: '1px solid #b3d9f0'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: PRIMARY }}>
                  Current Version (R{currentRevision || 1})
                </span>
                <span style={{ fontSize: 11, color: '#6b7280' }}>Latest</span>
              </div>
              <div style={{ fontSize: 12, color: '#4b5563' }}>
                {revisions[revisions.length - 1]?.created_at 
                  ? `Updated ${formatDate(revisions[revisions.length - 1].created_at)}`
                  : 'Current active version'}
              </div>
            </div>

            {/* Revision List */}
            {revisions.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', marginBottom: 12, textTransform: 'uppercase' }}>
                  Previous Revisions
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {revisions.map((rev, idx) => (
                    <div
                      key={rev.id}
                      style={{
                        padding: '12px 14px',
                        background: '#f9fafb',
                        borderRadius: 10,
                        border: '1px solid #e5e7eb',
                        cursor: 'pointer',
                        transition: 'all 0.15s'
                      }}
                      onClick={() => onRevisionSelect?.(rev)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Icon d={ic.gitBranch} size={14} color={PRIMARY} />
                          <span style={{ fontWeight: 700, fontSize: 13, color: PRIMARY }}>
                            Revision R{rev.revision_number}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: '#9ca3af' }}>
                          {formatDate(rev.created_at)}
                        </div>
                      </div>
                      
                      {rev.revision_reason && (
                        <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 6 }}>
                          <span style={{ fontWeight: 500 }}>Reason:</span> {rev.revision_reason}
                        </div>
                      )}
                      
                      {rev.changed_fields && Object.keys(rev.changed_fields).length > 0 && (
                        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                          Changed: {getChangedFieldsSummary(rev.changed_fields).join(', ')}
                        </div>
                      )}
                      
                      {rev.created_by_name && (
                        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                          By: {rev.created_by_name}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Compare View */}
            {differences && (
              <div style={{ marginTop: 20 }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12
                }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>
                    Changes from R{comparing.from} → R{comparing.to}
                  </span>
                  <button
                    onClick={() => setDifferences(null)}
                    style={{ fontSize: 11, color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    Clear
                  </button>
                </div>
                <div style={{ background: '#f9fafb', borderRadius: 10, padding: 12 }}>
                  {Object.entries(differences).map(([field, change]) => (
                    <div key={field} style={{ marginBottom: 12, paddingBottom: 10, borderBottom: '1px solid #e5e7eb' }}>
                      <div style={{ fontWeight: 600, fontSize: 12, color: PRIMARY, marginBottom: 6 }}>
                        {field.replace(/_/g, ' ').toUpperCase()}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                        <span style={{ color: '#dc2626', background: '#fee2e2', padding: '2px 6px', borderRadius: 4 }}>
                          {change.old || '—'}
                        </span>
                        <span>→</span>
                        <span style={{ color: '#16a34a', background: '#dcfce7', padding: '2px 6px', borderRadius: 4 }}>
                          {change.new || '—'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}