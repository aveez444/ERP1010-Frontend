// src/documents/quotation/QuotationDocument.jsx
import React from 'react'
import DocumentHeader from '../components/DocumentHeader'
import DocumentFooter from '../components/DocumentFooter'

const fmt = (n) => {
  if (n === null || n === undefined) return '0.00'
  return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
}

export default function QuotationDocument({ data }) {
  if (!data) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading document data...</div>

  const quotation = data.quotation || {}
  const customer = data.customer || {}
  const poc = data.customer_poc || {}
  const billing = data.billing_address || {}
  const items = data.line_items || []
  const terms = data.terms || {}
  const idx = quotation.proposal_index || {}
  const accentColor = data.accent_color || '#122C41'
  const companyName = data.company_name || 'THE COMPANY'

  const formatDate = (dt) => {
    if (!dt) return '—'
    try {
      return new Date(dt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    } catch {
      return String(dt)
    }
  }

  const customerAddress = [
    billing.address_line1,
    billing.address_line2,
    billing.city,
    billing.state,
    billing.pincode
  ].filter(Boolean).join(', ')

  const isSectionActive = (name) => {
    if (!idx || Object.keys(idx).length === 0) return true
    return idx[name] !== false
  }

  const activeSectionsList = [
    { title: 'Manufacturing Capability & Quality Assurance', active: isSectionActive('Manufacturing Capability & Quality Assurance') },
    { title: 'Covering Letter', active: isSectionActive('Covering Letter') && (quotation.covering_letter_body || quotation.subject) },
    { title: 'Technical Compliance Matrix', active: isSectionActive('Technical Compliance Matrix') && Array.isArray(quotation.technical_compliance) && quotation.technical_compliance.length > 0 },
    { title: 'Product Description', active: isSectionActive('Product Description') && items.length > 0 },
    { title: 'Price Schedule', active: isSectionActive('Price Schedule') },
    { title: 'Commercial Terms & Conditions', active: isSectionActive('Commercial Terms & Conditions') },
    { title: 'Warranty Spares & After Sales Support', active: isSectionActive('Warranty Spares & After Sales Support') },
    { title: 'Escalation Matrix', active: isSectionActive('Escalation Matrix') },
  ].filter(s => s.active)

  const docCurrency = quotation.currency || data.currency || 'INR'
  const currSym = docCurrency === 'EUR' ? '€' : (docCurrency === 'USD' ? '$' : (docCurrency === 'GBP' ? '£' : (docCurrency === 'INR' ? '₹' : docCurrency + ' ')))

  return (
    <div className="quotation-document">
      {/* ── PAGE 1: COVER & PROPOSAL OVERVIEW ────────────────────────────────── */}
      <div className="doc-section-card">
        {/* Top Letterhead Header Strip */}
        <DocumentHeader 
          title="QUOTATION PROPOSAL" 
          docNumber={quotation.quotation_number} 
          docDate={formatDate(quotation.created_at || quotation.date)} 
          data={data} 
        />

        {/* 2-Column Split: Customer Info Card vs Reference Details Card */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '16px', marginBottom: '16px' }}>
          {/* Customer Information Card */}
          <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', padding: '12px', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
            <div style={{ fontSize: '8.5pt', fontWeight: 700, textTransform: 'uppercase', color: accentColor, letterSpacing: '0.5px', marginBottom: '6px', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '4px' }}>
              CUSTOMER INFORMATION
            </div>
            <div style={{ fontSize: '11pt', fontWeight: 700, color: '#0f172a' }}>
              {customer.company_name || 'N/A'}
            </div>
            {customerAddress && (
              <div style={{ fontSize: '8.5pt', color: '#475569', marginTop: '3px', lineHeight: '1.4' }}>
                {customerAddress}
              </div>
            )}
            <div style={{ fontSize: '8.5pt', color: '#334155', marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {customer.gstin && <span><strong>GSTIN:</strong> {customer.gstin} {customer.state_code ? `(State Code: ${customer.state_code})` : ''}</span>}
              {customer.pan && <span><strong>PAN:</strong> {customer.pan}</span>}
            </div>
            {(customer.phone || customer.email) && (
              <div style={{ fontSize: '8.5pt', color: '#334155', marginTop: '3px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {customer.phone && <span><strong>Ph:</strong> {customer.phone}</span>}
                {customer.email && <span><strong>Email:</strong> {customer.email}</span>}
              </div>
            )}
            {poc.name && (
              <div style={{ fontSize: '8.5pt', color: '#334155', marginTop: '6px', paddingTop: '6px', borderTop: '1px dashed #e2e8f0' }}>
                <strong>Kind Attn:</strong> {poc.name} {poc.designation ? `(${poc.designation})` : ''}
                {poc.phone && <span> | Ph: {poc.phone}</span>}
                {poc.email && <span> | {poc.email}</span>}
              </div>
            )}
          </div>

          {/* Quotation References Card */}
          <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', padding: '12px', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
            <div style={{ fontSize: '8.5pt', fontWeight: 700, textTransform: 'uppercase', color: accentColor, letterSpacing: '0.5px', marginBottom: '6px', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '4px' }}>
              QUOTATION REFERENCES
            </div>
            <table style={{ width: '100%', fontSize: '8.5pt', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ color: '#64748b', padding: '3px 0', width: '110px' }}>Quotation No:</td>
                  <td style={{ fontWeight: 700, color: '#0f172a' }}>{quotation.quotation_number || '—'}</td>
                </tr>
                <tr>
                  <td style={{ color: '#64748b', padding: '3px 0' }}>Date:</td>
                  <td style={{ fontWeight: 600 }}>{formatDate(quotation.created_at || quotation.date)}</td>
                </tr>
                {quotation.valid_till_date && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '3px 0' }}>Valid Till:</td>
                    <td style={{ fontWeight: 600, color: '#166534' }}>{formatDate(quotation.valid_till_date)}</td>
                  </tr>
                )}
                {quotation.po_number && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '3px 0' }}>Customer Ref:</td>
                    <td style={{ fontWeight: 600 }}>{quotation.po_number} {quotation.po_date ? `(${formatDate(quotation.po_date)})` : ''}</td>
                  </tr>
                )}
                {docCurrency && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '3px 0' }}>Currency:</td>
                    <td style={{ fontWeight: 600 }}>{docCurrency}</td>
                  </tr>
                )}
                {data.prepared_by && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '3px 0' }}>Prepared By:</td>
                    <td style={{ fontWeight: 600 }}>{data.prepared_by}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── PROPOSAL INDEX (Flows naturally on Page 1) ─────────────────────── */}
        {activeSectionsList.length > 0 && (
          <div className="doc-section-card avoid-page-break" style={{ marginTop: '16px' }}>
            <div className="doc-section-heading">PROPOSAL INDEX</div>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '50px', textAlign: 'center' }}>SR.</th>
                  <th>SECTION</th>
                </tr>
              </thead>
              <tbody>
                {activeSectionsList.map((sec, i) => (
                  <tr key={i}>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#64748b' }}>{i + 1}</td>
                    <td style={{ fontWeight: 600, color: '#0f172a' }}>{sec.title}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── PAGE 3: MANUFACTURING CAPABILITY & QA ────────────────────────────── */}
      {isSectionActive('Manufacturing Capability & Quality Assurance') && (
        <div className="doc-section-card doc-page-section">
          <div className="doc-section-heading">MANUFACTURING CAPABILITY &amp; QUALITY ASSURANCE</div>
          <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ backgroundColor: accentColor, color: '#ffffff', padding: '6px 12px', fontWeight: 700, fontSize: '8.5pt', textTransform: 'uppercase' }}>
              FACILITIES &amp; CAPABILITIES
            </div>
            <table className="doc-table" style={{ margin: 0, border: 'none' }}>
              <tbody>
                <tr><td style={{ width: '40px', textAlign: 'center', fontWeight: 700, color: accentColor }}>01</td><td>Machine Shop &amp; CNC Turning Centers</td></tr>
                <tr><td style={{ textAlign: 'center', fontWeight: 700, color: accentColor }}>02</td><td>Fabrication &amp; Assembly Bays</td></tr>
                <tr><td style={{ textAlign: 'center', fontWeight: 700, color: accentColor }}>03</td><td>Hydrostatic &amp; Pneumatic Testing Stations</td></tr>
                <tr><td style={{ textAlign: 'center', fontWeight: 700, color: accentColor }}>04</td><td>Calibration Laboratory &amp; Flow Testing Rigs</td></tr>
                <tr><td style={{ textAlign: 'center', fontWeight: 700, color: accentColor }}>05</td><td>Inspection &amp; Quality Control Department</td></tr>
                <tr><td style={{ textAlign: 'center', fontWeight: 700, color: accentColor }}>06</td><td>Blasting, Painting &amp; Surface Treatment</td></tr>
              </tbody>
            </table>

            <div style={{ backgroundColor: accentColor, color: '#ffffff', padding: '6px 12px', fontWeight: 700, fontSize: '8.5pt', textTransform: 'uppercase', marginTop: '12px' }}>
              QUALITY ASSURANCE STANDARDS
            </div>
            <table className="doc-table" style={{ margin: 0, border: 'none' }}>
              <tbody>
                <tr><td style={{ width: '40px', textAlign: 'center', fontWeight: 700, color: accentColor }}>01</td><td>ISO Certified Quality Management System</td></tr>
                <tr><td style={{ textAlign: 'center', fontWeight: 700, color: accentColor }}>02</td><td>Approved Quality Assurance Plan (QAP) &amp; ITP Standards</td></tr>
                <tr><td style={{ textAlign: 'center', fontWeight: 700, color: accentColor }}>03</td><td>Material Traceability, PMI &amp; NDT Inspections</td></tr>
                <tr><td style={{ textAlign: 'center', fontWeight: 700, color: accentColor }}>04</td><td>Factory Acceptance Testing (FAT) &amp; Third-Party Inspections</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── COVERING LETTER ────────────────────────────────────────────────────── */}
      {isSectionActive('Covering Letter') && (quotation.covering_letter_body || quotation.subject) && (
        <div className="doc-section-card avoid-page-break" style={{ padding: '16px', border: '1px solid #e2e8f0', borderRadius: '4px', marginTop: '16px' }}>
          <div style={{ textAlign: 'right', fontSize: '9pt', color: '#475569', marginBottom: '14px' }}>
            Date: <strong>{formatDate(quotation.created_at || quotation.date)}</strong>
          </div>

          {quotation.covering_letter_to ? (
            <div style={{ fontSize: '9pt', color: '#334155', marginBottom: '14px', whiteSpace: 'pre-line', lineHeight: '1.4' }}>
              <strong>To,</strong><br />
              {quotation.covering_letter_to}
            </div>
          ) : (
            <div style={{ fontSize: '9pt', color: '#334155', marginBottom: '14px' }}>
              <strong>To,</strong><br />
              {customer.company_name}<br />
              {customerAddress}
            </div>
          )}

          <div style={{ backgroundColor: '#f1f5f9', borderLeft: `4px solid ${accentColor}`, padding: '10px 14px', marginBottom: '16px' }}>
            <strong>Subject: </strong>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{quotation.covering_letter_subject || quotation.subject || 'Commercial Quotation Proposal'}</span>
          </div>

          {/* Covering letter body */}
          <div style={{ fontSize: '9pt', color: '#1e293b', lineHeight: '1.6', whiteSpace: 'pre-line', marginBottom: '24px' }}>
            {(() => {
              let body = quotation.covering_letter_body || `Dear Sir/Madam,

Greetings from ${companyName}.

We are pleased to submit our technical and commercial quotation proposal for your kind consideration. Enclosed for your reference are our scope of supply, itemized price schedule, technical compliance details, and commercial terms.

We assure you of our commitment to high quality engineering standards, competitive pricing, and responsive customer support.

Thank you for your valuable time and consideration. We look forward to receiving your valued order.

Yours faithfully,
For ${companyName}

Authorized Signatory

Name: ${data.prepared_by || 'Sales Representative'}
Designation: Sales Representative
Mobile: ${data.company_phone || '—'}
Email: ${data.company_email || '—'}
Website: ${data.company_website || 'www.steamequipments.com'}`

              if (data.prepared_by && body) {
                body = body.replace(/(Name:\s*)([^\r\n]+)/g, `$1${data.prepared_by}`)
              }
              return body
            })()}
          </div>

          {!(quotation.covering_letter_body || '').includes('Authorized Signatory') && (
            <div style={{ textAlign: 'right', fontSize: '9pt', fontWeight: 700, color: '#0f172a' }}>
              Authorized Signatory
            </div>
          )}
        </div>
      )}

      {/* ── PAGE 5: PRODUCT DESCRIPTION ────────────────────────────────────────── */}
      {isSectionActive('Product Description') && items.length > 0 && (
        <div className="doc-section-card doc-page-section">
          <div className="doc-section-heading">PRODUCT DESCRIPTION</div>
          <table className="doc-table">
            <thead>
              <tr>
                <th style={{ width: '50px', textAlign: 'center' }}>SR. NO</th>
                <th>ITEM DESCRIPTION</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={idx}>
                  <td style={{ textAlign: 'center', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                  <td>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '9.5pt' }}>{item.product_name_snapshot || 'Line Item'}</div>
                    {item.description_snapshot && (
                      <div style={{ fontSize: '8.5pt', color: '#334155', whiteSpace: 'pre-line', marginTop: '4px', lineHeight: '1.4' }}>
                        {item.description_snapshot}
                      </div>
                    )}
                    {(item.job_code || item.part_no || item.customer_part_no) && (
                      <div style={{ fontSize: '8pt', color: '#64748b', marginTop: '6px', display: 'flex', gap: '14px' }}>
                        {item.job_code && <span>Job Code: <strong>{item.job_code}</strong></span>}
                        {item.part_no && <span>Part No: <strong>{item.part_no}</strong></span>}
                        {item.customer_part_no && <span>Cust Part: <strong>{item.customer_part_no}</strong></span>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── PAGE 6: TECHNICAL COMPLIANCE MATRIX ────────────────────────────────── */}
      {isSectionActive('Technical Compliance Matrix') && Array.isArray(quotation.technical_compliance) && quotation.technical_compliance.length > 0 && (
        <div className="doc-section-card doc-page-section">
          <div className="doc-section-heading">TECHNICAL COMPLIANCE MATRIX</div>
          <table className="doc-table">
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>SR.</th>
                <th>CUSTOMER SPECIFICATION</th>
                <th style={{ width: '240px' }}>COMPLIANCE REMARKS / REFERENCE</th>
              </tr>
            </thead>
            <tbody>
              {quotation.technical_compliance.map((tc, idx) => (
                <tr key={idx}>
                  <td style={{ textAlign: 'center', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                  <td style={{ color: '#0f172a' }}>{tc.spec || tc.customer_specification || tc.feature}</td>
                  <td style={{ fontWeight: 600, color: (tc.status || tc.remarks || '').toLowerCase().includes('comply') ? '#166534' : '#0f172a' }}>
                    {tc.remarks || tc.status || '[Complied]'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── PAGE 7: WARRANTY, SPARES & AFTER SALES SUPPORT ─────────────────────── */}
      {isSectionActive('Warranty Spares & After Sales Support') && (
        <div className="doc-section-card doc-page-section">
          <div className="doc-section-heading">WARRANTY, SPARES &amp; AFTER-SALES SUPPORT</div>

          {/* Warranty Matrix Table */}
          {quotation.warranty_matrix && Object.keys(quotation.warranty_matrix).length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '8.5pt', fontWeight: 700, color: accentColor, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                WARRANTY MATRIX
              </div>
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>ITEM / COMPONENT</th>
                    <th>WARRANTY PERIOD / COVERAGE</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(quotation.warranty_matrix).map(([item, period], idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 600, color: '#0f172a' }}>{item}</td>
                      <td style={{ color: '#334155' }}>{String(period)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Recommended Spares Table */}
          {Array.isArray(quotation.recommended_spares) && quotation.recommended_spares.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '8.5pt', fontWeight: 700, color: accentColor, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                RECOMMENDED SPARES (2-YEAR OPERATION)
              </div>
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>SPARE ITEM</th>
                    <th style={{ width: '100px' }}>TYPE</th>
                    <th style={{ width: '110px', textAlign: 'center' }}>RECOMMENDED QTY</th>
                    <th style={{ width: '110px', textAlign: 'center' }}>LEAD TIME</th>
                  </tr>
                </thead>
                <tbody>
                  {quotation.recommended_spares.map((sp, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 600, color: '#0f172a' }}>{sp.spare || sp.item}</td>
                      <td>{sp.type || 'Critical'}</td>
                      <td style={{ textAlign: 'center' }}>{sp.recommended_qty || sp.qty || '1 No.'}</td>
                      <td style={{ textAlign: 'center' }}>{sp.lead_time || '4 weeks'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* After Sales Support Offerings */}
          {quotation.after_sales_support && (
            <div>
              <div style={{ fontSize: '8.5pt', fontWeight: 700, color: accentColor, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                AFTER-SALES SUPPORT OFFERINGS
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {Object.entries(quotation.after_sales_support).map(([title, active], idx) => (
                  <span 
                    key={idx} 
                    style={{ 
                      padding: '5px 12px', 
                      borderRadius: '4px', 
                      fontSize: '8.5pt', 
                      fontWeight: 600, 
                      backgroundColor: active ? '#f0fdf4' : '#f8fafc',
                      color: active ? '#166534' : '#94a3b8',
                      border: `1px solid ${active ? '#bbf7d0' : '#e2e8f0'}`
                    }}
                  >
                    {active ? '✓ ' : '✕ '}{title}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── PRICE SCHEDULE ─────────────────────────────────────────────────── */}
      {isSectionActive('Price Schedule') && (
        <div className="doc-section-card doc-page-section">
          <div className="doc-section-heading">PRICE SCHEDULE</div>

          <table className="doc-table">
            <thead>
              <tr>
                <th style={{ width: '35px', textAlign: 'center' }}>SR</th>
                <th style={{ width: '120px' }}>Part No</th>
                <th>Description</th>
                <th style={{ width: '70px', textAlign: 'center' }}>Qty/Unit</th>
                <th style={{ width: '100px', textAlign: 'right' }}>Unit Price</th>
                <th style={{ width: '110px', textAlign: 'right' }}>Total ({currSym})</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: '#94a3b8', padding: '16px' }}>No line items added to this quotation.</td>
                </tr>
              ) : (
                items.map((item, idx) => (
                  <tr key={idx}>
                    <td style={{ textAlign: 'center', color: '#64748b', fontWeight: 600 }}>{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{item.part_no || '—'}</div>
                      {item.hsn_snapshot && (
                        <div style={{ fontSize: '7.5pt', color: '#64748b', marginTop: '2px' }}>
                          HSN: {item.hsn_snapshot}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.product_name_snapshot || 'Line Item'}</div>
                      {item.job_code && (
                        <div style={{ fontSize: '7.5pt', color: '#64748b', marginTop: '3px' }}>
                          Job: {item.job_code}
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 600 }}>{item.quantity || 0} {item.unit_snapshot || 'NOS.'}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(item.unit_price)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>{fmt(item.line_amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Subtotal & Tax Breakdown Box */}
          <div className="avoid-page-break" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
            <div style={{ width: '320px', border: '1px solid #cbd5e1', borderRadius: '4px', overflow: 'hidden' }}>
              <table style={{ width: '100%', fontSize: '9pt', borderCollapse: 'collapse' }}>
                <tbody>
                  <tr>
                    <td style={{ padding: '6px 10px', color: '#475569', backgroundColor: '#f8fafc' }}>Subtotal (excl. tax):</td>
                    <td style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 600 }}>{docCurrency} {fmt(data.subtotal)}</td>
                  </tr>
                  {data.cgst > 0 && (
                    <tr>
                      <td style={{ padding: '6px 10px', color: '#475569', backgroundColor: '#f8fafc' }}>CGST ({data.cgst_rate}%):</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{docCurrency} {fmt(data.cgst)}</td>
                    </tr>
                  )}
                  {data.sgst > 0 && (
                    <tr>
                      <td style={{ padding: '6px 10px', color: '#475569', backgroundColor: '#f8fafc' }}>SGST ({data.sgst_rate}%):</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{docCurrency} {fmt(data.sgst)}</td>
                    </tr>
                  )}
                  {data.igst > 0 && (
                    <tr>
                      <td style={{ padding: '6px 10px', color: '#475569', backgroundColor: '#f8fafc' }}>IGST ({data.igst_rate}%):</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{docCurrency} {fmt(data.igst)}</td>
                    </tr>
                  )}
                  {data.tax_total > 0 && (
                    <tr style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '6px 10px', color: '#334155', fontWeight: 600, backgroundColor: '#f8fafc' }}>Total Tax:</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 600 }}>{docCurrency} {fmt(data.tax_total)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div className="grand-total-banner">
                <span>GRAND TOTAL</span>
                <span>{docCurrency} {fmt(data.grand_total)}</span>
              </div>
            </div>
          </div>

          {/* Amount in Words Callout */}
          <div className="avoid-page-break" style={{ marginTop: '14px', backgroundColor: '#f1f5f9', borderLeft: `4px solid ${accentColor}`, padding: '10px 14px', borderRadius: '0 4px 4px 0' }}>
            <div style={{ fontSize: '8pt', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
              AMOUNT IN WORDS
            </div>
            <div style={{ fontSize: '9.5pt', fontWeight: 700, color: accentColor }}>
              {data.amount_in_words || 'Zero Rupees Only'}
            </div>
          </div>
        </div>
      )}

      {/* ── PAGE 9: COMMERCIAL TERMS & CONDITIONS ──────────────────────────── */}
      {isSectionActive('Commercial Terms & Conditions') && (
        <div className="doc-section-card doc-page-section">
          <div className="doc-section-heading">COMMERCIAL TERMS &amp; CONDITIONS</div>
          <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', padding: '12px 16px', backgroundColor: '#fafbfc' }}>
            <table style={{ width: '100%', fontSize: '8.5pt', borderCollapse: 'collapse' }}>
              <tbody>
                {terms.price_basis && (
                  <tr>
                    <td style={{ width: '160px', color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>PRICE BASIS:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.price_basis}</td>
                  </tr>
                )}
                {terms.packing_forwarding && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>PACKING &amp; FORWARDING:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.packing_forwarding}</td>
                  </tr>
                )}
                {terms.freight && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>FREIGHT:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.freight}</td>
                  </tr>
                )}
                {terms.insurance && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>INSURANCE:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.insurance}</td>
                  </tr>
                )}
                {terms.validity && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>VALIDITY:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.validity}</td>
                  </tr>
                )}
                {terms.warranty && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>WARRANTY:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0', whiteSpace: 'pre-line' }}>{terms.warranty}</td>
                  </tr>
                )}
                {terms.payment_terms && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>TERMS OF PAYMENT:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0', whiteSpace: 'pre-line' }}>{terms.payment_terms}</td>
                  </tr>
                )}
                {terms.gst_terms && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>GST / TAXES:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.gst_terms}</td>
                  </tr>
                )}
                {terms.drawing_approval && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>DRAWING APPROVAL:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.drawing_approval}</td>
                  </tr>
                )}
                {terms.delivery && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>DELIVERY:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.delivery}</td>
                  </tr>
                )}
                {terms.inspection && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>INSPECTION &amp; DISPATCH:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.inspection}</td>
                  </tr>
                )}
                {terms.erection_guidelines && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>ERECTION GUIDELINES:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.erection_guidelines}</td>
                  </tr>
                )}
                {terms.commissioning_support && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>COMMISSIONING ASSISTANCE:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0', whiteSpace: 'pre-line' }}>{terms.commissioning_support}</td>
                  </tr>
                )}
                {terms.po_cancellation && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>PO CANCELLATION:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.po_cancellation}</td>
                  </tr>
                )}
                {terms.ordering_info && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>ORDERING INFO:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.ordering_info}</td>
                  </tr>
                )}
                {terms.cost_over_run && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>COST OVERRUN:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.cost_over_run}</td>
                  </tr>
                )}
                {terms.force_majeure && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>FORCE MAJEURE:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0', whiteSpace: 'pre-line' }}>{terms.force_majeure}</td>
                  </tr>
                )}
                {terms.country_origin_material_certs && (
                  <tr>
                    <td style={{ color: '#64748b', padding: '5px 0', fontWeight: 700, textTransform: 'uppercase' }}>ORIGIN / CERTIFICATES:</td>
                    <td style={{ color: '#0f172a', padding: '5px 0' }}>{terms.country_origin_material_certs}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── PAGE 10: ESCALATION MATRIX ─────────────────────────────────────────── */}
      {isSectionActive('Escalation Matrix') && (
        <div className="doc-section-card doc-page-section">
          <div className="doc-section-heading">ESCALATION MATRIX</div>
          <table className="doc-table">
            <thead>
              <tr>
                <th style={{ width: '50px', textAlign: 'center' }}>SR.</th>
                <th>NAME / CONTACT PERSON</th>
                <th style={{ width: '220px' }}>PHONE NUMBER</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(terms.escalation_metrics) && terms.escalation_metrics.length > 0 ? (
                terms.escalation_metrics.map((contact, idx) => (
                  <tr key={idx}>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#64748b' }}>{idx + 1}</td>
                    <td style={{ fontWeight: 600, color: '#0f172a' }}>{contact.name}</td>
                    <td style={{ color: '#334155' }}>{contact.phone || contact.phone_number}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td style={{ textAlign: 'center', fontWeight: 700, color: '#64748b' }}>1</td>
                  <td style={{ fontWeight: 600, color: '#0f172a' }}>{data.prepared_by || 'Sales Representative'}</td>
                  <td style={{ color: '#334155' }}>{data.company_phone || '—'}</td>
                </tr>
              )}
            </tbody>
          </table>

          <div style={{ marginTop: '16px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '4px', padding: '12px 16px', color: '#0369a1', fontSize: '9pt' }}>
            <strong>For any clarification, please contact our Sales Representative: {data.prepared_by || 'Sales Representative'}</strong><br />
            <span style={{ fontSize: '8.5pt', color: '#0284c7' }}>
              We sincerely thank you for this opportunity and look forward to receiving your valued order. We assure you of our best services at all times.
            </span>
          </div>
        </div>
      )}

      {/* ── FOOTER: SIGNATURES & BANK DETAILS ─────────────────────────────────── */}
      <DocumentFooter data={data} preparedBy={data.prepared_by} />
    </div>
  )
}
