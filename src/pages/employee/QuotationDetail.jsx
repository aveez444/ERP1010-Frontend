// apps/frontend/src/pages/employee/quotations/QuotationDetail.jsx

import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import Toast from '../../components/Toast'
import EditQuoteModal from '../../components/modals/EditQuoteModal'
import { printQuotationDetail } from '../../components/PrintQuotationDetail'
import { Page } from '../../components/erp/ErpUI'

// ─── Status maps ──────────────────────────────────────────────────────────────
const REVIEW_COLORS = {
  UNDER_REVIEW: { bg: '#FFF8E1', color: '#F59E0B', dot: '#F59E0B', label: 'Under Review' },
  APPROVED:     { bg: '#EEFFEE', color: '#43A047', dot: '#43A047', label: 'Approved' },
  REJECTED:     { bg: '#FFF5F5', color: '#E53935', dot: '#E53935', label: 'Rejected' },
}

function StatusBadge({ status }) {
  const s = REVIEW_COLORS[status] || { bg: '#f3f4f6', color: '#6b7280', dot: '#9ca3af', label: status }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: s.bg, color: s.color, padding: '5px 14px', borderRadius: 20, fontSize: '12px', fontWeight: 600, fontFamily: "'Inter', 'Segoe UI', sans-serif", border: `1px solid ${s.dot}44` }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot }} />
      {s.label}
    </span>
  )
}

function InfoItem({ label, value }) {
  return (
    <div>
      <span style={{ fontSize: '13px', color: '#6b7280', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{label} : </span>
      <span style={{ fontSize: '13px', fontWeight: 600, color: '#232323', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{value || '—'}</span>
    </div>
  )
}

function Card({ title, children }) {
  return (
    <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb', padding: '20px 24px' }}>
      <div style={{ fontSize: '15px', fontWeight: 700, color: '#122C41', fontFamily: "'Inter', 'Segoe UI', sans-serif", marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #f3f4f6' }}>{title}</div>
      {children}
    </div>
  )
}

function InfoGrid({ items, cols = 3 }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: '10px 0', marginBottom: 10 }}>
      {items.map(({ label, value }) => <InfoItem key={label} label={label} value={value} />)}
    </div>
  )
}

function FilesGrid({ attachments }) {
  if (!attachments?.length) return null
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
      {attachments.map((att, i) => {
        const filename = att.file?.split('/').pop() || `File ${i + 1}`
        const ext = filename.split('.').pop()?.toUpperCase() || 'FILE'
        const sizeMb = att.size ? `${(att.size / (1024 * 1024)).toFixed(0)} MB` : ''
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: `1.5px solid ${i === 0 ? '#3b82f6' : '#e5e7eb'}`, borderRadius: 8, padding: '12px 14px', background: i === 0 ? '#EEF3FF' : '#fafafa', transition: 'border .15s' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 38, height: 38, borderRadius: 8, background: i === 0 ? '#dbeafe' : '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#122C41" strokeWidth={2}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              </div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: i === 0 ? '#122C41' : '#374151', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{filename.length > 24 ? filename.slice(0, 24) + '…' : filename}</div>
                <div style={{ fontSize: '11px', color: '#9ca3af', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{[sizeMb, ext + ' File'].filter(Boolean).join(' – ')}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <a href={att.file} target="_blank" rel="noopener noreferrer" style={{ color: '#6b7280', display: 'flex', padding: 4 }}>
                <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </a>
              <a href={att.file} download style={{ color: '#6b7280', display: 'flex', padding: 4 }}>
                <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              </a>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Commercial Terms Card ─────────────────────────────────────────────────────
function CommercialTermsCard({ terms }) {
  if (!terms) return null

  const milestones = terms.payment_milestones || []
  const notes = terms.special_notes || []
  const escalation = terms.escalation_metrics || []

  return (
    <Card title="Commercial Terms & Conditions">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
        
        {/* Row 1: Core Pricing Terms */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px 20px' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Price Basis</div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#232323' }}>{terms.price_basis || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Packing & Forwarding</div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#232323' }}>
              {terms.packing_forwarding || '—'} 
              {terms.packing_forwarding === 'Extra' && terms.packing_extra_percentage ? ` (${terms.packing_extra_percentage}%)` : ''}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Freight</div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#232323' }}>{terms.freight || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Insurance</div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#232323' }}>{terms.insurance || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>GST / Sales Tax</div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#232323' }}>{terms.gst_terms || terms.sales_tax || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Drawing Approval</div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#232323' }}>{terms.drawing_approval || '—'}</div>
          </div>
        </div>

        <hr style={{ border: '0', borderTop: '1px solid #f3f4f6', margin: 0 }} />

        {/* Row 2: Delivery, Inspection & Warranty */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px 20px' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Delivery</div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#232323' }}>
              {terms.delivery_period_weeks ? `${terms.delivery_period_weeks} Weeks` : ''} 
              {terms.delivery_basis ? ` (${terms.delivery_basis})` : ''}
              {!terms.delivery_period_weeks && !terms.delivery_basis ? (terms.delivery || '—') : ''}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Inspection & Dispatch</div>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#232323' }}>{terms.inspection || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Warranty Text</div>
            <div style={{ fontSize: '13px', color: '#4b5563', whiteSpace: 'pre-wrap' }}>{terms.warranty || '—'}</div>
          </div>
        </div>

        {/* Milestones Payment Section */}
        {milestones.length > 0 && (
          <>
            <hr style={{ border: '0', borderTop: '1px solid #f3f4f6', margin: 0 }} />
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#122C41', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>10) Terms of Payment</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {milestones.map((m, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: '#fafafa', border: '1px solid #e5e7eb', borderRadius: 8 }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#1E88E5', width: 45 }}>{m.percentage}%</span>
                    <span style={{ fontSize: '13px', fontWeight: 500, color: '#232323' }}>
                      {m.description || m.option_label || m.option}
                      {m.option === 'credit_days' && m.days_after_invoice ? ` - ${m.days_after_invoice} Days` : ''}
                      {m.option === 'letter_of_credit' && m.lc_usance_days ? ` - ${m.lc_usance_days} LC Days` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Special Notes Section */}
        {notes.length > 0 && (
          <>
            <hr style={{ border: '0', borderTop: '1px solid #f3f4f6', margin: 0 }} />
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#122C41', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>11) Special Notes</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {notes.map((n, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: '#fafafa', border: '1px solid #e5e7eb', borderRadius: 8 }}>
                    {n.percentage ? <span style={{ fontSize: '13px', fontWeight: 700, color: '#F59E0B' }}>{n.percentage}%</span> : null}
                    <span style={{ fontSize: '13px', fontWeight: 500, color: '#232323' }}>{n.description || n.option_label || n.option}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Technical / Erection / Commissioning */}
        {(terms.technical_spec_note || terms.erection_guidelines || terms.commissioning_support) && (
          <>
            <hr style={{ border: '0', borderTop: '1px solid #f3f4f6', margin: 0 }} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px 24px' }}>
              {terms.technical_spec_note && (
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Technical Specification Note</div>
                  <div style={{ fontSize: '13px', color: '#4b5563', whiteSpace: 'pre-wrap' }}>{terms.technical_spec_note}</div>
                </div>
              )}
              {terms.erection_guidelines && (
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Erection Guidelines</div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#232323' }}>{terms.erection_guidelines}</div>
                </div>
              )}
              {terms.commissioning_support && (
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Commissioning Assistance</div>
                  <div style={{ fontSize: '13px', color: '#4b5563' }}>
                    {terms.commissioning_support}
                    {terms.commissioning_visits || terms.commissioning_days ? ` (${terms.commissioning_visits || 0} visits, ${terms.commissioning_days || 0} days)` : ''}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Extra Commercial Terms */}
        <hr style={{ border: '0', borderTop: '1px solid #f3f4f6', margin: 0 }} />
        <div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#122C41', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>Extra Commercial Terms</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px 20px' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Price Validity</div>
              <div style={{ fontSize: '13px', fontWeight: 500, color: '#232323' }}>{terms.price_validity || terms.validity || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>PO Cancellation</div>
              <div style={{ fontSize: '13px', fontWeight: 500, color: '#232323' }}>{terms.po_cancellation || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Late Delivery Charges</div>
              <div style={{ fontSize: '13px', fontWeight: 500, color: '#232323' }}>{terms.late_delivery_charges || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Cost Overrun</div>
              <div style={{ fontSize: '13px', fontWeight: 500, color: '#232323' }}>{terms.cost_over_run || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Country of Origin Certs</div>
              <div style={{ fontSize: '13px', fontWeight: 500, color: '#232323' }}>{terms.country_origin_material_certs || '—'}</div>
            </div>
          </div>
          {terms.ordering_info && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Ordering Information</div>
              <div style={{ fontSize: '13px', color: '#4b5563', whiteSpace: 'pre-wrap' }}>{terms.ordering_info}</div>
            </div>
          )}
          {terms.force_majeure && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Force Majeure</div>
              <div style={{ fontSize: '13px', color: '#4b5563', whiteSpace: 'pre-wrap' }}>{terms.force_majeure}</div>
            </div>
          )}
        </div>

        {/* Escalation Metrics */}
        {escalation.length > 0 && (
          <>
            <hr style={{ border: '0', borderTop: '1px solid #f3f4f6', margin: 0 }} />
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#122C41', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>21) Escalation Matrix</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
                {escalation.map((e, idx) => (
                  <div key={idx} style={{ padding: '10px 14px', background: '#fafafa', border: '1px solid #e5e7eb', borderRadius: 8 }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#122C41' }}>{e.name}</div>
                    <div style={{ fontSize: '11.5px', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', marginTop: 2 }}>{e.designation || 'Contact'}</div>
                    <div style={{ fontSize: '12.5px', color: '#232323', marginTop: 4, fontWeight: 500 }}>Phone: {e.phone || '—'}</div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

      </div>
    </Card>
  )
}

// ─── Proposal Index Card ────────────────────────────────────────────────────────
function ProposalIndexCard({ index }) {
  if (!index) return null

  return (
    <Card title="Proposal Index">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
        {Object.entries(index).map(([key, val]) => (
          <div key={key} style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 10, 
            padding: '10px 14px', 
            border: '1px solid #e5e7eb', 
            borderRadius: 8, 
            background: val ? '#f0fdf4' : '#fafafa',
            borderColor: val ? '#bcf0da' : '#e5e7eb'
          }}>
            <div style={{ 
              width: 20, 
              height: 20, 
              borderRadius: '50%', 
              background: val ? '#22c55e' : '#e5e7eb', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                {val ? <polyline points="20 6 9 17 4 12" /> : <line x1="18" y1="6" x2="6" y2="18" />}
              </svg>
            </div>
            <span style={{ fontSize: '13px', fontWeight: 600, color: val ? '#14532d' : '#4b5563' }}>{key}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

// ─── Follow Ups Card ──────────────────────────────────────────────────────────
function FollowUpsCard({ followUps }) {
  if (!followUps?.length) return null
  
  return (
    <Card title={`Follow Ups (${followUps.length})`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {followUps.map((fu, idx) => (
          <div key={idx} style={{ 
            border: '1px solid #e5e7eb', 
            borderRadius: 10, 
            padding: '16px 20px',
            background: idx % 2 === 0 ? '#fafafa' : '#fff'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between', 
              marginBottom: 12,
              paddingBottom: 8,
              borderBottom: '1px solid #e5e7eb'
            }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#122C41', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
                Follow Up #{idx + 1}
              </span>
              {fu.created_at && (
                <span style={{ fontSize: '11px', color: '#9ca3af', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
                  Created: {new Date(fu.created_at).toLocaleDateString()}
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px 16px' }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', marginBottom: 2, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Follow Up Date</div>
                <div style={{ fontSize: '13px', fontWeight: 500, color: '#232323', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{fu.follow_up_date || '—'}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', marginBottom: 2, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Contact Person</div>
                <div style={{ fontSize: '13px', fontWeight: 500, color: '#232323', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{fu.contact_person || '—'}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', marginBottom: 2, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Contact Phone</div>
                <div style={{ fontSize: '13px', fontWeight: 500, color: '#232323', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{fu.contact_phone || '—'}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', marginBottom: 2, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Contact Email</div>
                <div style={{ fontSize: '13px', fontWeight: 500, color: '#232323', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{fu.contact_email || '—'}</div>
              </div>
              {fu.remarks && (
                <div style={{ gridColumn: 'span 2' }}>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', marginBottom: 2, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Remarks</div>
                  <div style={{ fontSize: '13px', fontWeight: 500, color: '#232323', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{fu.remarks}</div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

// ─── Covering Letter Card ───────────────────────────────────────────────────────
function CoveringLetterCard({ quotation }) {
  if (!quotation.covering_letter_to && !quotation.covering_letter_subject && !quotation.covering_letter_body) return null
  return (
    <Card title="Covering Letter">
      <div style={{ fontFamily: "'Inter', 'Segoe UI', sans-serif", lineHeight: '1.6', color: '#232323' }}>
        {quotation.covering_letter_to && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>To</div>
            <div style={{ fontSize: '14px', fontWeight: 600, whiteSpace: 'pre-wrap' }}>{quotation.covering_letter_to}</div>
          </div>
        )}
        {quotation.covering_letter_subject && (
          <div style={{ marginBottom: 20, borderBottom: '1px solid #f3f4f6', paddingBottom: 12 }}>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Subject</div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#122C41' }}>{quotation.covering_letter_subject}</div>
          </div>
        )}
        {quotation.covering_letter_body && (
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Message Body</div>
            <div style={{ fontSize: '13.5px', whiteSpace: 'pre-wrap', background: '#fafafa', borderRadius: 8, padding: '16px 20px', border: '1px solid #e5e7eb' }}>
              {quotation.covering_letter_body}
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}

// ─── Scope of Supply Card ───────────────────────────────────────────────────────
function ScopeOfSupplyCard({ quotation }) {
  const scopeItems = quotation.scope_of_supply || []
  const matrix = quotation.scope_boundary_matrix || {}
  const hasItems = scopeItems.length > 0
  const hasMatrix = Object.values(matrix).some(Boolean)

  if (!hasItems && !hasMatrix) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {hasItems && (
        <Card title="Scope of Supply">
          <div style={{ overflowX: 'auto', borderRadius: 8, border: '1px solid #e5e7eb' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#122C41' }}>
                  <th style={{ padding: '10px 16px', fontSize: '11.5px', fontWeight: 700, color: '#fff', textAlign: 'left' }}>Item / Equipment Description</th>
                  <th style={{ padding: '10px 16px', fontSize: '11.5px', fontWeight: 700, color: '#fff', textAlign: 'left', width: '20%' }}>Quantity</th>
                </tr>
              </thead>
              <tbody>
                {scopeItems.map((s, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f0f0f0', background: idx % 2 === 0 ? '#fafafa' : '#fff' }}>
                    <td style={{ padding: '12px 16px', fontSize: '13px', color: '#232323', fontWeight: 500 }}>{s.item}</td>
                    <td style={{ padding: '12px 16px', fontSize: '13px', color: '#232323', fontWeight: 600 }}>{s.qty || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {hasMatrix && (
        <Card title="Scope Boundary Matrix">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
            {Object.entries(matrix).map(([key, val]) => (
              <div key={key} style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 10, 
                padding: '10px 14px', 
                border: '1px solid #e5e7eb', 
                borderRadius: 8, 
                background: val ? '#f0fdf4' : '#fafafa',
                borderColor: val ? '#bcf0da' : '#e5e7eb'
              }}>
                <div style={{ 
                  width: 20, 
                  height: 20, 
                  borderRadius: '50%', 
                  background: val ? '#22c55e' : '#e5e7eb', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    {val ? <polyline points="20 6 9 17 4 12" /> : <line x1="18" y1="6" x2="6" y2="18" />}
                  </svg>
                </div>
                <span style={{ fontSize: '13px', fontWeight: 600, color: val ? '#14532d' : '#4b5563' }}>{key}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

// ─── Technical Compliance Card ──────────────────────────────────────────────────
function TechnicalComplianceCard({ quotation }) {
  const complianceItems = quotation.technical_compliance || []
  if (!complianceItems.length) return null

  return (
    <Card title="Technical Compliance Matrix">
      <div style={{ overflowX: 'auto', borderRadius: 8, border: '1px solid #e5e7eb' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
          <thead>
            <tr style={{ background: '#122C41' }}>
              <th style={{ padding: '10px 16px', fontSize: '11.5px', fontWeight: 700, color: '#fff', textAlign: 'left' }}>Parameter</th>
              <th style={{ padding: '10px 16px', fontSize: '11.5px', fontWeight: 700, color: '#fff', textAlign: 'left' }}>Requirement</th>
              <th style={{ padding: '10px 16px', fontSize: '11.5px', fontWeight: 700, color: '#fff', textAlign: 'left', width: '15%' }}>Compliance</th>
              <th style={{ padding: '10px 16px', fontSize: '11.5px', fontWeight: 700, color: '#fff', textAlign: 'left', width: '25%' }}>Deviation / Remarks</th>
            </tr>
          </thead>
          <tbody>
            {complianceItems.map((c, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid #f0f0f0', background: idx % 2 === 0 ? '#fafafa' : '#fff' }}>
                <td style={{ padding: '12px 16px', fontSize: '13px', color: '#232323', fontWeight: 600 }}>{c.parameter || '—'}</td>
                <td style={{ padding: '12px 16px', fontSize: '13px', color: '#4b5563' }}>{c.requirement || '—'}</td>
                <td style={{ padding: '12px 16px', fontSize: '13px', color: '#232323', fontWeight: 600 }}>{c.compliance || '—'}</td>
                <td style={{ padding: '12px 16px', fontSize: '13px', color: '#4b5563' }}>{c.deviation || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

// ─── Exclusions & Deliverables Card ─────────────────────────────────────────────
function ExclusionsDeliverablesCard({ quotation }) {
  const matrix = quotation.exclusions_deliverables || {}
  const hasData = Object.values(matrix).some(Boolean)
  if (!hasData) return null

  return (
    <Card title="Exclusions & Deliverables">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
        {Object.entries(matrix).map(([key, val]) => (
          <div key={key} style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 10, 
            padding: '10px 14px', 
            border: '1px solid #e5e7eb', 
            borderRadius: 8, 
            background: val ? '#f0fdf4' : '#fafafa',
            borderColor: val ? '#bcf0da' : '#e5e7eb'
          }}>
            <div style={{ 
              width: 20, 
              height: 20, 
              borderRadius: '50%', 
              background: val ? '#22c55e' : '#e5e7eb', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                {val ? <polyline points="20 6 9 17 4 12" /> : <line x1="18" y1="6" x2="6" y2="18" />}
              </svg>
            </div>
            <span style={{ fontSize: '13px', fontWeight: 600, color: val ? '#14532d' : '#4b5563' }}>{key}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

// ─── Warranty & Support Card ────────────────────────────────────────────────────
function WarrantySupportCard({ quotation }) {
  const warranty = quotation.warranty_matrix || {}
  const spares = quotation.recommended_spares || []
  const support = quotation.after_sales_support || {}

  const hasWarranty = Object.values(warranty).some(val => val && val !== 'Excluded')
  const hasSpares = spares.length > 0
  const hasSupport = Object.values(support).some(Boolean)

  const curr = quotation.currency || quotation.enquiry_currency || 'INR'
  const currSymbol = curr === 'INR' ? '₹' : `${curr} `

  if (!hasWarranty && !hasSpares && !hasSupport) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {hasWarranty && (
        <Card title="Warranty Matrix">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px 24px' }}>
            {Object.entries(warranty).map(([key, val]) => (
              val && val !== 'Excluded' && (
                <div key={key}>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>{key}</div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#232323' }}>{val}</div>
                </div>
              )
            ))}
          </div>
        </Card>
      )}

      {hasSpares && (
        <Card title="Recommended Spares">
          <div style={{ overflowX: 'auto', borderRadius: 8, border: '1px solid #e5e7eb' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
              <thead>
                <tr style={{ background: '#122C41' }}>
                  <th style={{ padding: '10px 16px', fontSize: '11.5px', fontWeight: 700, color: '#fff', textAlign: 'left' }}>Item Name</th>
                  <th style={{ padding: '10px 16px', fontSize: '11.5px', fontWeight: 700, color: '#fff', textAlign: 'left', width: '20%' }}>Part Number</th>
                  <th style={{ padding: '10px 16px', fontSize: '11.5px', fontWeight: 700, color: '#fff', textAlign: 'right', width: '15%' }}>Quantity</th>
                  <th style={{ padding: '10px 16px', fontSize: '11.5px', fontWeight: 700, color: '#fff', textAlign: 'right', width: '20%' }}>Unit Price</th>
                </tr>
              </thead>
              <tbody>
                {spares.map((s, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f0f0f0', background: idx % 2 === 0 ? '#fafafa' : '#fff' }}>
                    <td style={{ padding: '12px 16px', fontSize: '13px', color: '#232323', fontWeight: 500 }}>{s.item}</td>
                    <td style={{ padding: '12px 16px', fontSize: '13px', color: '#4b5563' }}>{s.part_no || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: '13px', color: '#232323', textAlign: 'right', fontWeight: 600 }}>{s.qty || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: '13px', color: '#232323', textAlign: 'right', fontWeight: 600 }}>
                      {s.unit_price ? `${currSymbol}${Number(s.unit_price).toLocaleString('en-IN')}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {hasSupport && (
        <Card title="After Sales Support">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
            {Object.entries(support).map(([key, val]) => (
              <div key={key} style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 10, 
                padding: '10px 14px', 
                border: '1px solid #e5e7eb', 
                borderRadius: 8, 
                background: val ? '#f0fdf4' : '#fafafa',
                borderColor: val ? '#bcf0da' : '#e5e7eb'
              }}>
                <div style={{ 
                  width: 20, 
                  height: 20, 
                  borderRadius: '50%', 
                  background: val ? '#22c55e' : '#e5e7eb', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    {val ? <polyline points="20 6 9 17 4 12" /> : <line x1="18" y1="6" x2="6" y2="18" />}
                  </svg>
                </div>
                <span style={{ fontSize: '13px', fontWeight: 600, color: val ? '#14532d' : '#4b5563' }}>{key}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

// ─── Quotation Documents Card ───────────────────────────────────────────────────
function QuotationDocumentsCard({ docs }) {
  if (!docs || !docs.length) return null

  return (
    <Card title="Quotation Documents">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
        {docs.map((doc, idx) => {
          const filename = doc.file?.split('/').pop() || ''
          const decoded = decodeURIComponent(filename)
          const dashIdx = decoded.indexOf(' - ')
          const displayName = dashIdx > 0 ? decoded.substring(dashIdx + 3) : decoded
          const category = dashIdx > 0 ? decoded.substring(0, dashIdx) : 'Document'

          return (
            <div key={idx} style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between', 
              border: '1.5px solid #e5e7eb', 
              borderRadius: 8, 
              padding: '12px 14px', 
              background: '#fafafa' 
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div style={{ width: 38, height: 38, borderRadius: 8, background: '#EEF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#122C41" strokeWidth={2}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{category}</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#122C41', fontFamily: "'Inter', 'Segoe UI', sans-serif", overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }} title={displayName}>
                    {displayName}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                <a href={doc.file} target="_blank" rel="noopener noreferrer" style={{ color: '#6b7280', display: 'flex', padding: 4 }}>
                  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                </a>
                <a href={doc.file} download style={{ color: '#6b7280', display: 'flex', padding: 4 }}>
                  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                </a>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

export default function QuotationDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [quotation, setQuotation]     = useState(null)
  const [loading, setLoading]         = useState(true)
  const [toast, setToast]             = useState(null)
  const [sending, setSending]         = useState(false)
  const [showSendConfirm, setShowSendConfirm] = useState(false)
  const [showEditModal, setShowEditModal]     = useState(false)
  const [activeTab, setActiveTab] = useState('details') // details, terms, followups
  
  // Add these new states
  const [showAddFollowUpModal, setShowAddFollowUpModal] = useState(false)
  const [addingFollowUp, setAddingFollowUp] = useState(false)
  const [newFollowUp, setNewFollowUp] = useState({
    follow_up_date: '',
    contact_person: '',
    contact_phone: '',
    contact_email: '',
    remarks: ''
  })

  const refresh = async () => {
    const r = await api.get(`/quotations/${id}/`)
    setQuotation(r.data)
  }

  useEffect(() => {
    api.get(`/quotations/${id}/`)
      .then(r => setQuotation(r.data))
      .catch(() => navigate('/employee/quotations'))
      .finally(() => setLoading(false))
  }, [id, navigate])

  const handleEditSuccess = async ({ quotationNumber, wasApproved }) => {
    await refresh()
    setToast(wasApproved
      ? `${quotationNumber} updated — reset to Under Review. Manager re-approval needed.`
      : `${quotationNumber} updated successfully!`
    )
  }

  const handleAddFollowUp = async () => {
  if (!newFollowUp.follow_up_date) {
    alert('Please select a follow-up date')
    return
  }
  
  setAddingFollowUp(true)
  try {
    // Get existing follow-ups
    const currentFollowUps = quotation.follow_ups || []
    
    // Create new payload with existing + new follow-up
    const payload = {
      follow_ups: [
        ...currentFollowUps.map(fu => ({
          follow_up_date: fu.follow_up_date,
          contact_person: fu.contact_person || '',
          contact_phone: fu.contact_phone || '',
          contact_email: fu.contact_email || '',
          remarks: fu.remarks || '',
        })),
        {
          follow_up_date: newFollowUp.follow_up_date,
          contact_person: newFollowUp.contact_person || '',
          contact_phone: newFollowUp.contact_phone || '',
          contact_email: newFollowUp.contact_email || '',
          remarks: newFollowUp.remarks || '',
        }
      ]
    }
    
    await api.patch(`/quotations/${id}/`, payload)
    await refresh()
    setShowAddFollowUpModal(false)
    setNewFollowUp({
      follow_up_date: '',
      contact_person: '',
      contact_phone: '',
      contact_email: '',
      remarks: ''
    })
    setToast('Follow-up added successfully!')
  } catch (err) {
    alert(err?.response?.data ? JSON.stringify(err.response.data) : 'Failed to add follow-up')
  } finally {
    setAddingFollowUp(false)
  }
}

  const handleSend = async () => {
    setSending(true)
    try {
      await api.post(`/quotations/${id}/send_to_client/`)
      await refresh()
      setShowSendConfirm(false)
      setToast(`Quotation ${quotation.quotation_number} sent to client. Now visible in External view.`)
    } catch (err) {
      alert(err?.response?.data?.error || 'Failed to send — quotation must be Approved first.')
    } finally {
      setSending(false)
    }
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: '#9ca3af', fontFamily: "'Inter', 'Segoe UI', sans-serif", gap: 12 }}>
      <div style={{ width: 18, height: 18, border: '2px solid #e2e8f0', borderTopColor: '#122C41', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
      Loading…
    </div>
  )
  if (!quotation) return null

  // ── Data extraction ──
  const customer    = quotation.customer_detail || {}
  const primaryPoc  = customer.pocs?.find(p => p.is_primary) || customer.pocs?.[0] || {}
  const poc         = {
    name: quotation.enquiry_poc_name || quotation.enquiry?.poc_name || primaryPoc.name,
    designation: quotation.enquiry_poc_designation || quotation.enquiry?.poc_designation || primaryPoc.designation,
    phone: quotation.enquiry_poc_phone || quotation.enquiry?.poc_phone || primaryPoc.phone,
    email: quotation.enquiry_poc_email || quotation.enquiry?.poc_email || primaryPoc.email,
  }
  const billing     = customer.addresses?.find(a => a.address_type === 'BILLING') || {}
  const loc         = [customer.city, customer.country].filter(Boolean).join(', ')
  const canSend     = quotation.review_status === 'APPROVED'
  const enqNum      = quotation.enquiry_number

  // Format prospective value
  const curr = quotation.currency || quotation.enquiry_currency || 'INR'
  const currSymbol = curr === 'INR' ? '₹' : `${curr} `

  const prospectiveValue = quotation.enquiry_prospective_value
    ? `${quotation.enquiry_currency || curr} ${Number(quotation.enquiry_prospective_value).toLocaleString('en-IN')}`
    : null

  const attachments = quotation.attachments || []
  const defaultNames = [
    'Company Profile',
    'Manufacturing Capability and Quality Assurance',
    'Customer & Project References'
  ]
  const isQuoteDoc = (fileUrl) => {
    const decoded = decodeURIComponent(fileUrl.split('/').pop() || '')
    const dashIdx = decoded.indexOf(' - ')
    if (dashIdx > 0) {
      const catName = decoded.substring(0, dashIdx)
      return defaultNames.includes(catName) || catName.length > 0
    }
    return false
  }

  const quoteDocs = attachments.filter(att => isQuoteDoc(att.file))
  const otherFiles = attachments.filter(att => !isQuoteDoc(att.file))

  const tabs = [
    ['details', 'Quotation Details'],
  ]

  if (quoteDocs.length > 0) {
    tabs.push(['docs', 'Quotation Documents'])
  }

  const hasProposal = quotation.proposal_index && Object.keys(quotation.proposal_index).length > 0
  if (hasProposal) {
    tabs.push(['proposal', 'Proposal Index'])
  }

  const hasCovering = quotation.covering_letter_to || quotation.covering_letter_subject || quotation.covering_letter_body
  if (hasCovering) {
    tabs.push(['covering', 'Covering Letter'])
  }

  const hasScope = (quotation.scope_of_supply?.length > 0) || Object.values(quotation.scope_boundary_matrix || {}).some(Boolean)
  if (hasScope) {
    tabs.push(['scope', 'Scope of Supply & Matrix'])
  }

  const hasTech = quotation.technical_compliance?.length > 0
  if (hasTech) {
    tabs.push(['tech', 'Technical Compliance Matrix'])
  }

  const hasExclusions = Object.values(quotation.exclusions_deliverables || {}).some(Boolean)
  if (hasExclusions) {
    tabs.push(['exclusions', 'Exclusions & Deliverables'])
  }

  const hasWarranty = Object.values(quotation.warranty_matrix || {}).some(val => val && val !== 'Excluded') || 
                      (quotation.recommended_spares?.length > 0) || 
                      Object.values(quotation.after_sales_support || {}).some(Boolean)
  if (hasWarranty) {
    tabs.push(['warranty', 'Warranty & Support'])
  }

  tabs.push(['terms', 'Commercial Terms'])
  tabs.push(['followups', 'Follow Ups'])

  return (
    <Page>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* ── Top bar ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <button onClick={() => navigate('/employee/quotations')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 0, display: 'flex' }}>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M19 12H5M12 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
            <span style={{ fontSize: '22px', fontWeight: 700, color: '#122C41', letterSpacing: '-0.01em' }}>{quotation.quotation_number}</span>
            <StatusBadge status={quotation.review_status} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingLeft: 28 }}>
            {customer.company_name && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '13px', color: '#6b7280' }}>
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
                {customer.company_name}
              </span>
            )}
            {loc && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '13px', color: '#6b7280' }}>
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="12" r="3"/></svg>
                {loc}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
         {/* <button onClick={() => printQuotationDetail(quotation)} style={outlineBtn}>
          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
          Print
        </button> */}
          <button onClick={() => setShowEditModal(true)} style={outlineBtn}>
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Edit Quotation
          </button>
          <button
            onClick={canSend ? () => setShowSendConfirm(true) : undefined}
            disabled={!canSend}
            title={!canSend ? 'Quotation must be Approved by manager before sending' : 'Send to client'}
            style={{ ...primaryBtn, background: canSend ? '#122C41' : '#94a3b8', cursor: canSend ? 'pointer' : 'not-allowed', opacity: canSend ? 1 : 0.75 }}
          >
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            Send Quotation
          </button>
        </div>
      </div>

      {/* Status banners */}
      {quotation.review_status === 'UNDER_REVIEW' && (
        <div style={{ background: '#FFF8E1', border: '1px solid #F59E0B44', borderRadius: 8, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#F59E0B" strokeWidth={2}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span style={{ fontSize: '13px', color: '#92400e', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
            This quotation is <strong>Under Review</strong> — awaiting manager approval before it can be sent to the client.
          </span>
        </div>
      )}
      {quotation.review_status === 'REJECTED' && (
        <div style={{ background: '#FFF5F5', border: '1px solid #E5393544', borderRadius: 8, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#E53935" strokeWidth={2}><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
          <span style={{ fontSize: '13px', color: '#b91c1c', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
            This quotation was <strong>Rejected</strong> by manager{quotation.manager_remark ? ` — "${quotation.manager_remark}"` : ''}. Please edit and resubmit.
          </span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #e5e7eb', marginBottom: 20, overflowX: 'auto', whiteSpace: 'nowrap' }}>
        {tabs.map(([key, label]) => (
          <button 
            key={key} 
            onClick={() => setActiveTab(key)} 
            style={{
              padding: '12px 20px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontFamily: "'Inter', 'Segoe UI', sans-serif",
              fontSize: '14px',
              fontWeight: activeTab === key ? 700 : 500,
              color: activeTab === key ? '#122C41' : '#6b7280',
              borderBottom: `2px solid ${activeTab === key ? '#122C41' : 'transparent'}`,
              marginBottom: -1,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'details' && (
        <>
          {/* Remarks */}
          {quotation.manager_remark && (
            <Card title="Remarks">
              <InfoItem label="Remark" value={quotation.manager_remark} />
            </Card>
          )}

          {/* Enquiry Details */}
          <Card title="Enquiry Details">
            <InfoGrid items={[
              { label: 'Entity Name',          value: customer.company_name || '—' },
              { label: 'Contact Person (POC)', value: poc.name || '—' },
              { label: 'Designation',          value: poc.designation || '—' },
            ]} />
            <InfoGrid items={[
              { label: 'Company Landline',     value: customer.telephone_primary || '—' },
              { label: 'Contact Mobile',       value: poc.phone || customer.telephone_primary || '—' },
              { label: 'Contact Email',        value: poc.email || customer.email || '—' },
            ]} />
            <InfoGrid items={[
              { label: 'Region', value: customer.region },
              { label: 'City',   value: billing.city || customer.city },
              { label: 'State',  value: billing.state || customer.state },
            ]} />
            <div style={{ fontSize: '13px', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
              <span style={{ color: '#6b7280' }}>Detailed Address : </span>
              <span style={{ fontWeight: 600, color: '#232323' }}>
                {billing.address_line || [customer.city, customer.state, customer.country].filter(Boolean).join(', ') || '—'}
              </span>
            </div>
          </Card>

          {/* Requirement Details - Now with all enquiry fields */}
          <Card title="Requirement Details">
            <div style={{ fontSize: '13px', fontFamily: "'Inter', 'Segoe UI', sans-serif", marginBottom: 12 }}>
              <span style={{ color: '#6b7280' }}>Email Subject : </span>
              <span style={{ fontWeight: 600, color: '#232323' }}>{quotation.enquiry_subject || '—'}</span>
            </div>
            <InfoGrid items={[
              { label: 'Enquiry Number',  value: enqNum },
              { label: 'Product/Item',      value: quotation.enquiry_product_name || '—' },
              { label: 'Prospective Value', value: prospectiveValue || '—' },
            ]} />
            <InfoGrid items={[
              { label: 'Inside Sales (Reg.)', value: quotation.enquiry_created_by || '—' },
              { label: 'Sales Rep (Site)',    value: quotation.sales_rep_name || quotation.enquiry_sales_rep || 'Direct Enquiry' },
              { label: 'Enquiry Assigned to', value: quotation.assigned_to_name || '—' },
            ]} />
            <InfoGrid items={[
              { label: 'Regional Manager',    value: quotation.regional_manager_name || '—' },
              { label: 'Region',              value: quotation.enquiry_region || customer.region || '—' },
              { label: 'Enquiry Type',        value: quotation.enquiry_type || '—' },
            ]} />
            <InfoGrid items={[
              { label: 'Order Type',          value: quotation.enquiry_order_type || '—' },
              { label: 'Division',            value: quotation.enquiry_division || '—' },
              { label: 'Proposal Engineer',   value: quotation.proposal_engineer_name || quotation.enquiry_proposal_engineer || '—' },
            ]} />
            <InfoGrid items={[
              { label: 'Source of Enquiry',   value: quotation.enquiry_source || '—' },
              { label: 'Due Date',            value: quotation.enquiry_due_date || '—' },
              { label: 'Target DT Submission', value: quotation.enquiry_target_date || '—' },
            ]} />
            <InfoGrid items={[
              { label: 'Created At',           value: quotation.enquiry_created_at ? new Date(quotation.enquiry_created_at).toLocaleDateString() : '—' },
            ]} />
          </Card>

        {/* Quotation Details */}
        <Card title="Quotation Details">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: quotation.line_items?.length ? 16 : 0 }}>
            <InfoItem label="Quotation Amount" value={quotation.grand_total ? `${quotation.currency || 'INR'} ${Number(quotation.grand_total).toLocaleString('en-IN')}/-` : null} />
            <InfoItem label="Quotation Number" value={quotation.quotation_number} />
            <InfoItem label="Quotation Date"   value={quotation.created_at?.slice(0, 10)} />
            {curr !== 'INR' && quotation.exchange_rate && Number(quotation.exchange_rate) !== 1 && (
              <InfoItem
                label="Exchange Rate"
                value={`1 ${curr} = ₹${Number(quotation.exchange_rate).toFixed(2)}${quotation.grand_total ? ` (≈ ₹${Math.round(Number(quotation.grand_total) * Number(quotation.exchange_rate)).toLocaleString('en-IN')} INR)` : ''}`}
              />
            )}
          </div>
          {quotation.line_items?.length > 0 && (
            <>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#122C41', fontFamily: "'Inter', 'Segoe UI', sans-serif", marginBottom: 10 }}>
                Product Details ({quotation.line_items.length})
              </div>
              <div style={{ 
                overflowX: 'auto', 
                borderRadius: 8, 
                overflow: 'hidden', 
                border: '1px solid #e5e7eb',
                position: 'relative',
              }}>
                <table style={{ 
                  width: '100%', 
                  borderCollapse: 'collapse', 
                  minWidth: 900,
                  tableLayout: 'fixed'
                }}>
                  <thead>
                    <tr style={{ background: '#122C41' }}>
                      <th style={{ width: '28%', padding: '12px 10px', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'left', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Product Name</th>
                      <th style={{ width: '8%', padding: '12px 10px', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'left', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Job Code</th>
                      <th style={{ width: '8%', padding: '12px 10px', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'left', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Cust. Part No</th>
                      <th style={{ width: '8%', padding: '12px 10px', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'left', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Part No.</th>
                      <th style={{ width: '6%', padding: '12px 10px', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'left', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>HSN</th>
                      <th style={{ width: '6%', padding: '12px 10px', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'right', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Qty</th>
                      <th style={{ width: '6%', padding: '12px 10px', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'left', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Unit</th>
                      <th style={{ width: '10%', padding: '12px 10px', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'right', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Unit Price</th>
                      <th style={{ width: '10%', padding: '12px 10px', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'right', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Total</th>
                      <th style={{ width: '6%', padding: '12px 10px', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'center', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Tax %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotation.line_items.map((item, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #f0f0f0', background: i % 2 === 0 ? '#fafafa' : '#fff' }}>
                        <td style={{ 
                          padding: '12px 10px', 
                          fontSize: '12px', 
                          fontFamily: "'Inter', 'Segoe UI', sans-serif", 
                          color: '#232323',
                          wordWrap: 'break-word',
                          wordBreak: 'break-word',
                          whiteSpace: 'normal',
                          lineHeight: '1.4',
                          verticalAlign: 'top'
                        }}>
                          {item.product_name_snapshot || '—'}
                        </td>
                        <td style={{ 
                          padding: '12px 10px', 
                          fontSize: '12px', 
                          fontFamily: "'Inter', 'Segoe UI', sans-serif", 
                          color: '#232323',
                          wordWrap: 'break-word',
                          wordBreak: 'break-word',
                          whiteSpace: 'normal',
                          verticalAlign: 'top'
                        }}>
                          {item.job_code || '—'}
                        </td>
                        <td style={{ 
                          padding: '12px 10px', 
                          fontSize: '12px', 
                          fontFamily: "'Inter', 'Segoe UI', sans-serif", 
                          color: '#232323',
                          wordWrap: 'break-word',
                          wordBreak: 'break-word',
                          whiteSpace: 'normal',
                          verticalAlign: 'top'
                        }}>
                          {item.customer_part_no || '—'}
                        </td>
                        <td style={{ 
                          padding: '12px 10px', 
                          fontSize: '12px', 
                          fontFamily: "'Inter', 'Segoe UI', sans-serif", 
                          color: '#232323',
                          wordWrap: 'break-word',
                          wordBreak: 'break-word',
                          whiteSpace: 'normal',
                          verticalAlign: 'top'
                        }}>
                          {item.part_no || '—'}
                        </td>
                        <td style={{ 
                          padding: '12px 10px', 
                          fontSize: '12px', 
                          fontFamily: "'Inter', 'Segoe UI', sans-serif", 
                          color: '#232323',
                          verticalAlign: 'top'
                        }}>
                          {item.hsn_snapshot || '—'}
                        </td>
                        <td style={{ 
                          padding: '12px 10px', 
                          fontSize: '12px', 
                          fontFamily: "'Inter', 'Segoe UI', sans-serif", 
                          color: '#232323',
                          textAlign: 'right',
                          verticalAlign: 'top'
                        }}>
                          {item.quantity || '—'}
                        </td>
                        <td style={{ 
                          padding: '12px 10px', 
                          fontSize: '12px', 
                          fontFamily: "'Inter', 'Segoe UI', sans-serif", 
                          color: '#232323',
                          verticalAlign: 'top'
                        }}>
                          {item.unit_snapshot || '—'}
                        </td>
                        <td style={{ 
                          padding: '12px 10px', 
                          fontSize: '12px', 
                          fontFamily: "'Inter', 'Segoe UI', sans-serif", 
                          color: '#232323',
                          textAlign: 'right',
                          verticalAlign: 'top',
                          whiteSpace: 'nowrap'
                        }}>
                          {quotation.currency === 'EUR' ? '€' : (quotation.currency === 'USD' ? '$' : (quotation.currency === 'GBP' ? '£' : (quotation.currency === 'INR' ? '₹' : (quotation.currency || '₹'))))}{Number(item.unit_price).toLocaleString('en-IN')}
                        </td>
                        <td style={{ 
                          padding: '12px 10px', 
                          fontSize: '12px', 
                          fontWeight: 600,
                          fontFamily: "'Inter', 'Segoe UI', sans-serif", 
                          color: '#1E88E5',
                          textAlign: 'right',
                          verticalAlign: 'top',
                          whiteSpace: 'nowrap'
                        }}>
                          {quotation.currency === 'EUR' ? '€' : (quotation.currency === 'USD' ? '$' : (quotation.currency === 'GBP' ? '£' : (quotation.currency === 'INR' ? '₹' : (quotation.currency || '₹'))))}{Number(item.line_total).toLocaleString('en-IN')}
                        </td>
                        <td style={{ 
                          padding: '12px 10px', 
                          fontSize: '12px', 
                          fontFamily: "'Inter', 'Segoe UI', sans-serif", 
                          color: '#232323',
                          textAlign: 'center',
                          verticalAlign: 'top'
                        }}>
                          {item.tax_percent}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: 12, padding: '12px 20px', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb', textAlign: 'right' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#122C41', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
                  Subtotal: <span style={{ fontWeight: 700 }}>{currSymbol}{Number(quotation.total_amount).toLocaleString('en-IN')}</span> &nbsp;|&nbsp;
                  Tax: <span style={{ fontWeight: 700 }}>{currSymbol}{Number(quotation.tax_amount).toLocaleString('en-IN')}</span> &nbsp;|&nbsp;
                  <span style={{ color: '#1E88E5', fontSize: '14px' }}>Grand Total: {currSymbol}{Number(quotation.grand_total).toLocaleString('en-IN')}</span>
                  {curr !== 'INR' && quotation.exchange_rate && Number(quotation.exchange_rate) !== 1 && (
                    <span style={{ color: '#0369a1', fontSize: '13px', fontWeight: 600, marginLeft: 10 }}>
                      (≈ ₹{Math.round(Number(quotation.grand_total) * Number(quotation.exchange_rate)).toLocaleString('en-IN')} INR)
                    </span>
                  )}
                </span>
              </div>
            </>
          )}
        </Card>

          {/* Attached Files */}
          {otherFiles.length > 0 && (
            <Card title={`Attached Files (${otherFiles.length})`}>
              <FilesGrid attachments={otherFiles} />
            </Card>
          )}
        </>
      )}

      {activeTab === 'docs' && (
        <QuotationDocumentsCard docs={quoteDocs} />
      )}

      {activeTab === 'proposal' && (
        <ProposalIndexCard index={quotation.proposal_index} />
      )}

      {activeTab === 'covering' && (
        <CoveringLetterCard quotation={quotation} />
      )}

      {activeTab === 'scope' && (
        <ScopeOfSupplyCard quotation={quotation} />
      )}

      {activeTab === 'tech' && (
        <TechnicalComplianceCard quotation={quotation} />
      )}

      {activeTab === 'exclusions' && (
        <ExclusionsDeliverablesCard quotation={quotation} />
      )}

      {activeTab === 'warranty' && (
        <WarrantySupportCard quotation={quotation} />
      )}

      {activeTab === 'terms' && (
        <CommercialTermsCard terms={quotation.terms} />
      )}

      {activeTab === 'followups' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button 
              onClick={() => setShowAddFollowUpModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 20px',
                background: '#122C41',
                border: 'none',
                borderRadius: 7,
                fontSize: '13px',
                fontWeight: 600,
                color: '#fff',
                cursor: 'pointer',
                fontFamily: "'Inter', 'Segoe UI', sans-serif"
              }}
            >
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Add Follow Up
            </button>
          </div>
          <FollowUpsCard followUps={quotation.follow_ups} />
        </div>
      )}

      {/* Edit Modal */}
      <EditQuoteModal
        open={showEditModal}
        onClose={() => setShowEditModal(false)}
        quotation={quotation}
        onSuccess={handleEditSuccess}
      />

      {/* Send Confirm Modal */}
      {showSendConfirm && (
        <>
          <div onClick={() => setShowSendConfirm(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 1000 }} />
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', background: '#fff', borderRadius: 12, width: '90%', maxWidth: 440, zIndex: 1001, boxShadow: '0 20px 60px rgba(0,0,0,0.18)', padding: '28px' }}>
            <div style={{ fontSize: '18px', fontWeight: 700, color: '#122C41', marginBottom: 12, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Send Quotation</div>
            <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: 20, lineHeight: 1.6, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
              Send <strong style={{ color: '#122C41' }}>{quotation.quotation_number}</strong> to the client? Status will change to <strong>Sent</strong> and it will move to External view.
            </div>
            <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px', marginBottom: 20 }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#122C41', marginBottom: 4, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{quotation.quotation_number}</div>
              <div style={{ fontSize: '12px', color: '#6b7280', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{customer.company_name}{customer.city ? ` • ${customer.city}` : ''}</div>
              {quotation.grand_total && <div style={{ fontSize: '13px', fontWeight: 600, color: '#122C41', marginTop: 4, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>{curr} {Number(quotation.grand_total).toLocaleString('en-IN')}/-</div>}
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowSendConfirm(false)} style={outlineBtn}>Cancel</button>
              <button onClick={handleSend} disabled={sending} style={{ ...primaryBtn, background: sending ? '#94a3b8' : '#122C41', cursor: sending ? 'not-allowed' : 'pointer' }}>
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                {sending ? 'Sending...' : 'Send Quotation'}
              </button>
            </div>
          </div>
        </>
      )}

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

        {/* Add Follow Up Modal */}
{showAddFollowUpModal && (
  <>
    <div onClick={() => setShowAddFollowUpModal(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000 }} />
    <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', background: '#fff', borderRadius: 12, width: '90%', maxWidth: 520, zIndex: 1001, boxShadow: '0 24px 80px rgba(0,0,0,0.2)' }}>
      <div style={{ padding: '20px 28px 16px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontWeight: 700, fontSize: '18px', color: '#122C41', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Add Follow Up</span>
        <button onClick={() => setShowAddFollowUpModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af' }}>
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/></svg>
        </button>
      </div>
      
      <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: 8, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Follow Up Date *</div>
          <input 
            type="date" 
            value={newFollowUp.follow_up_date}
            onChange={e => setNewFollowUp({...newFollowUp, follow_up_date: e.target.value})}
            style={{
              width: '100%',
              padding: '11px 14px',
              border: '1px solid #d1d5db',
              borderRadius: 7,
              fontSize: '13px',
              fontFamily: "'Inter', 'Segoe UI', sans-serif",
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        </div>
        
        <div>
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: 8, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Contact Person</div>
          <input 
            type="text"
            value={newFollowUp.contact_person}
            onChange={e => setNewFollowUp({...newFollowUp, contact_person: e.target.value})}
            placeholder="Enter contact person name"
            style={{
              width: '100%',
              padding: '11px 14px',
              border: '1px solid #d1d5db',
              borderRadius: 7,
              fontSize: '13px',
              fontFamily: "'Inter', 'Segoe UI', sans-serif",
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: 8, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Contact Phone</div>
            <input 
              type="text"
              value={newFollowUp.contact_phone}
              onChange={e => setNewFollowUp({...newFollowUp, contact_phone: e.target.value})}
              placeholder="Phone number"
              style={{
                width: '100%',
                padding: '11px 14px',
                border: '1px solid #d1d5db',
                borderRadius: 7,
                fontSize: '13px',
                fontFamily: "'Inter', 'Segoe UI', sans-serif",
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: 8, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Contact Email</div>
            <input 
              type="email"
              value={newFollowUp.contact_email}
              onChange={e => setNewFollowUp({...newFollowUp, contact_email: e.target.value})}
              placeholder="Email address"
              style={{
                width: '100%',
                padding: '11px 14px',
                border: '1px solid #d1d5db',
                borderRadius: 7,
                fontSize: '13px',
                fontFamily: "'Inter', 'Segoe UI', sans-serif",
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>
        </div>
        
        <div>
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: 8, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>Remarks</div>
          <textarea 
            value={newFollowUp.remarks}
            onChange={e => setNewFollowUp({...newFollowUp, remarks: e.target.value})}
            placeholder="Enter any remarks or notes"
            rows={3}
            style={{
              width: '100%',
              padding: '11px 14px',
              border: '1px solid #d1d5db',
              borderRadius: 7,
              fontSize: '13px',
              fontFamily: "'Inter', 'Segoe UI', sans-serif",
              outline: 'none',
              resize: 'vertical',
              boxSizing: 'border-box'
            }}
          />
        </div>
      </div>
      
      <div style={{ padding: '16px 28px', borderTop: '1px solid #f0f0f0', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button 
          onClick={() => setShowAddFollowUpModal(false)} 
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '9px 22px',
            border: '1px solid #d1d5db',
            borderRadius: 7,
            background: '#fff',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            color: '#374151',
            fontFamily: "'Inter', 'Segoe UI', sans-serif"
          }}
        >
          Cancel
        </button>
        <button 
          onClick={handleAddFollowUp} 
          disabled={addingFollowUp}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '9px 22px',
            border: 'none',
            borderRadius: 7,
            background: addingFollowUp ? '#94a3b8' : '#122C41',
            fontSize: '13px',
            fontWeight: 600,
            cursor: addingFollowUp ? 'not-allowed' : 'pointer',
            color: '#fff',
            fontFamily: "'Inter', 'Segoe UI', sans-serif"
          }}
        >
          {addingFollowUp ? 'Adding...' : 'Add Follow Up'}
        </button>
      </div>
    </div>
  </>
)}
    </div>
    </Page>
  )
}

const outlineBtn = { display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', border: '1px solid #d1d5db', borderRadius: 7, background: '#fff', fontSize: '13px', fontWeight: 600, cursor: 'pointer', color: '#374151', fontFamily: "'Inter', 'Segoe UI', sans-serif" }
const primaryBtn = { display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', border: 'none', borderRadius: 7, background: '#122C41', fontSize: '13px', fontWeight: 600, cursor: 'pointer', color: '#fff', fontFamily: "'Inter', 'Segoe UI', sans-serif" }