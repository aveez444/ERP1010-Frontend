// src/documents/oa/OrderAcknowledgementDocument.jsx
import React from 'react'
import DocumentHeader from '../components/DocumentHeader'
import DocumentFooter from '../components/DocumentFooter'

const fmt = (n) => {
  if (n === null || n === undefined) return '0.00'
  return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
}

export default function OrderAcknowledgementDocument({ data }) {
  if (!data) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading document data...</div>

  const oa = data.oa || {}
  const quotation = data.quotation || {}
  const customer = data.customer || {}
  const billing = data.billing_address || {}
  const items = data.line_items || []
  const accentColor = data.accent_color || '#122C41'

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

  return (
    <div className="oa-document">
      <DocumentHeader 
        title="ORDER ACKNOWLEDGEMENT" 
        docNumber={oa.oa_number} 
        docDate={formatDate(oa.created_at || oa.date)} 
        data={data} 
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '16px', marginBottom: '20px' }}>
        <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', padding: '10px 12px', backgroundColor: '#fafbfc' }}>
          <div style={{ fontSize: '8pt', fontWeight: 700, textTransform: 'uppercase', color: accentColor, letterSpacing: '0.5px', marginBottom: '4px' }}>
            Customer Information
          </div>
          <div style={{ fontSize: '10.5pt', fontWeight: 700, color: '#0f172a' }}>
            {customer.company_name || 'N/A'}
          </div>
          {customerAddress && (
            <div style={{ fontSize: '8.5pt', color: '#475569', marginTop: '2px', lineHeight: '1.4' }}>
              {customerAddress}
            </div>
          )}
          {customer.gstin && (
            <div style={{ fontSize: '8.5pt', color: '#334155', marginTop: '4px' }}>
              <strong>GSTIN:</strong> {customer.gstin}
            </div>
          )}
        </div>

        <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', padding: '10px 12px', backgroundColor: '#fafbfc' }}>
          <div style={{ fontSize: '8pt', fontWeight: 700, textTransform: 'uppercase', color: accentColor, letterSpacing: '0.5px', marginBottom: '4px' }}>
            Order Acknowledgement Details
          </div>
          <table style={{ width: '100%', fontSize: '8.5pt', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ color: '#64748b', padding: '2px 0', width: '110px' }}>OA Number:</td>
                <td style={{ fontWeight: 700, color: '#0f172a' }}>{oa.oa_number || '—'}</td>
              </tr>
              {quotation.quotation_number && (
                <tr>
                  <td style={{ color: '#64748b', padding: '2px 0' }}>Quotation Ref:</td>
                  <td style={{ fontWeight: 600 }}>{quotation.quotation_number}</td>
                </tr>
              )}
              {oa.po_number && (
                <tr>
                  <td style={{ color: '#64748b', padding: '2px 0' }}>Customer PO:</td>
                  <td style={{ fontWeight: 600 }}>{oa.po_number} {oa.po_date ? `(${formatDate(oa.po_date)})` : ''}</td>
                </tr>
              )}
              {oa.delivery_date && (
                <tr>
                  <td style={{ color: '#64748b', padding: '2px 0' }}>Delivery Date:</td>
                  <td style={{ fontWeight: 600, color: '#166534' }}>{formatDate(oa.delivery_date)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h4 style={{ margin: '0 0 8px 0', fontSize: '10pt', fontWeight: 700, color: accentColor, textTransform: 'uppercase' }}>
          Ordered Items &amp; Delivery Schedule
        </h4>
        <table className="doc-table">
          <thead>
            <tr>
              <th style={{ width: '35px', textAlign: 'center' }}>Sr.</th>
              <th>Item / Job Description</th>
              <th style={{ width: '70px', textAlign: 'center' }}>HSN</th>
              <th style={{ width: '50px', textAlign: 'right' }}>Qty</th>
              <th style={{ width: '90px', textAlign: 'right' }}>Rate (₹)</th>
              <th style={{ width: '100px', textAlign: 'right' }}>Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', color: '#94a3b8', padding: '16px' }}>No line items found.</td>
              </tr>
            ) : (
              items.map((item, idx) => (
                <tr key={idx}>
                  <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{item.description || item.product_name_snapshot || 'Item'}</div>
                    {(item.job_code || item.part_no) && (
                      <div style={{ fontSize: '7.5pt', color: '#64748b', marginTop: '2px' }}>
                        {item.job_code && <span>Job: {item.job_code} | </span>}
                        {item.part_no && <span>Part: {item.part_no}</span>}
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: 'center', color: '#475569' }}>{item.hsn_code || item.hsn_snapshot || '—'}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{item.quantity || 0}</td>
                  <td style={{ textAlign: 'right' }}>{fmt(item.unit_price)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(item.line_amount || item.amount || ((item.quantity || 0) * (item.unit_price || 0)))}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="avoid-page-break" style={{ display: 'flex', justifyContent: 'space-between', gap: '20px', marginBottom: '20px' }}>
        <div style={{ flex: 1.2, backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '8pt', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '4px' }}>
            Amount in Words
          </div>
          <div style={{ fontSize: '9.5pt', fontWeight: 700, color: accentColor, fontStyle: 'italic' }}>
            {data.amount_in_words || 'Zero Rupees Only'}
          </div>
        </div>

        <div style={{ flex: 1 }}>
          <table style={{ width: '100%', fontSize: '9pt', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ padding: '4px 8px', color: '#475569' }}>Subtotal:</td>
                <td style={{ padding: '4px 8px', textAlign: 'right', fontWeight: 600 }}>₹ {fmt(data.subtotal || data.sub_total)}</td>
              </tr>
              {data.cgst > 0 && (
                <tr>
                  <td style={{ padding: '4px 8px', color: '#475569' }}>CGST:</td>
                  <td style={{ padding: '4px 8px', textAlign: 'right' }}>₹ {fmt(data.cgst)}</td>
                </tr>
              )}
              {data.sgst > 0 && (
                <tr>
                  <td style={{ padding: '4px 8px', color: '#475569' }}>SGST:</td>
                  <td style={{ padding: '4px 8px', textAlign: 'right' }}>₹ {fmt(data.sgst)}</td>
                </tr>
              )}
              {data.igst > 0 && (
                <tr>
                  <td style={{ padding: '4px 8px', color: '#475569' }}>IGST:</td>
                  <td style={{ padding: '4px 8px', textAlign: 'right' }}>₹ {fmt(data.igst)}</td>
                </tr>
              )}
              <tr style={{ borderTop: '2px solid #cbd5e1', borderBottom: '2px solid #cbd5e1', backgroundColor: '#f1f5f9' }}>
                <td style={{ padding: '6px 8px', fontWeight: 700, color: '#0f172a' }}>Grand Total:</td>
                <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800, color: accentColor, fontSize: '11pt' }}>
                  ₹ {fmt(data.grand_total || data.total_amount)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <DocumentFooter data={data} preparedBy={data.prepared_by} />
    </div>
  )
}
