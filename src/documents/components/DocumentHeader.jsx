// src/documents/components/DocumentHeader.jsx
import React from 'react'

export default function DocumentHeader({ title, docNumber, docDate, data }) {
  const companyName = data?.company_name || ''
  const companyAddress = data?.company_address || ''
  const companyCity = data?.company_city || ''
  const companyPhone = data?.company_phone || ''
  const companyEmail = data?.company_email || ''
  const companyGstin = data?.company_gstin || ''
  const companyPan = data?.company_pan || ''
  const companyStateCode = data?.company_state_code || ''
  const accentColor = data?.accent_color || '#122C41'

  const stripUrl = data?.letterhead_strip_url || data?.letterhead_pdf_url || ''
  const logoUri = data?.logo_uri || ''
  const fullCompanyAddress = [companyAddress, companyCity, data?.company_state, data?.company_pincode].filter(Boolean).join(', ')

  // If tenant uploaded or bundled a full horizontal letterhead strip image
  if (stripUrl) {
    return (
      <div className="doc-header-wrapper" style={{ marginBottom: '14px', width: '100%' }}>
        <img 
          src={stripUrl} 
          alt={companyName || 'Company Letterhead Strip'} 
          style={{ width: '100%', maxHeight: '140px', objectFit: 'contain', display: 'block', margin: '0 auto' }} 
        />
        {(companyGstin || companyPan) && (
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '16px',
            fontSize: '7.5pt',
            color: '#475569',
            marginTop: '4px',
            paddingRight: '6px'
          }}>
            {companyGstin && <span><strong>GSTIN:</strong> {companyGstin} {companyStateCode ? `(State Code: ${companyStateCode})` : ''}</span>}
            {companyPan && <span><strong>PAN:</strong> {companyPan}</span>}
          </div>
        )}
      </div>
    )
  }

  // Fallback if no letterhead strip is uploaded
  return (
    <div className="doc-header-wrapper" style={{ marginBottom: '20px', borderBottom: `2.5px solid ${accentColor}`, paddingBottom: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {/* Left: Tenant Uploaded Logo */}
        <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
          {logoUri && (
            <img 
              src={logoUri} 
              alt="Company Logo" 
              style={{ maxHeight: '65px', maxWidth: '220px', objectFit: 'contain' }} 
            />
          )}
          <div>
            {!logoUri && companyName && companyName.toLowerCase() !== 'apocorp' && (
              <h2 style={{ margin: 0, fontSize: '15pt', fontWeight: 800, color: accentColor, letterSpacing: '0.5px' }}>
                {companyName}
              </h2>
            )}
            {fullCompanyAddress && (
              <p style={{ margin: '3px 0 0 0', fontSize: '8.5pt', color: '#475569', lineHeight: '1.4' }}>
                {fullCompanyAddress}
              </p>
            )}
          </div>
        </div>

        {/* Right: Tenant Contact Strip */}
        <div style={{ textAlign: 'right', fontSize: '8pt', color: '#334155', lineHeight: '1.5' }}>
          {companyGstin && <div><strong>GSTIN:</strong> {companyGstin} {companyStateCode ? `(State Code: ${companyStateCode})` : ''}</div>}
          {companyPan && <div><strong>PAN:</strong> {companyPan}</div>}
          {companyPhone && <div><strong>Ph:</strong> {companyPhone}</div>}
          {companyEmail && <div><strong>Email:</strong> {companyEmail}</div>}
        </div>
      </div>
    </div>
  )
}
