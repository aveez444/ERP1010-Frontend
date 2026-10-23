// src/documents/oa/OrderAcknowledgementDocument.jsx
import React from 'react'

const fmt = (n) => {
  if (n === null || n === undefined || isNaN(Number(n))) return '0.00'
  return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n))
}

export default function OrderAcknowledgementDocument({ data }) {
  if (!data) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading document data...</div>

  const oa = data.oa || {}
  const quotation = data.quotation || {}
  const customer = data.customer || {}
  const billing = data.billing || {}
  const shipping = data.shipping || {}
  const fallbackBilling = data.billing_address || {}
  const transport = data.transport || {}
  const commercial = data.commercial || {}
  const items = data.line_items || []
  const accentColor = data.accent_color || '#122C41'

  const formatDate = (dt) => {
    if (!dt) return '—'
    try {
      const d = new Date(dt)
      if (isNaN(d.getTime())) return String(dt)
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    } catch {
      return String(dt)
    }
  }

  const billingAddressFallback = [
    fallbackBilling.address_line1,
    fallbackBilling.address_line2,
    fallbackBilling.city,
    fallbackBilling.state,
    fallbackBilling.pincode
  ].filter(Boolean).join(', ')

  const subtotal = data.subtotal ?? data.sub_total ?? 0
  const taxTotal = data.tax_total ?? data.total_tax ?? 0
  const grandTotal = data.grand_total ?? oa.total_value ?? 0
  const cgst = data.cgst ?? data.cgst_amount ?? 0
  const sgst = data.sgst ?? data.sgst_amount ?? 0
  const igst = data.igst ?? data.igst_amount ?? 0
  const cgstRate = data.cgst_rate ?? 0
  const sgstRate = data.sgst_rate ?? 0
  const igstRate = data.igst_rate ?? 0
  const amountInWords = data.amount_in_words || ''

  const docCurrency = oa.currency || data.currency || 'INR'
  const currSym = docCurrency === 'EUR' ? '€' : (docCurrency === 'USD' ? '$' : (docCurrency === 'GBP' ? '£' : '₹'))

  // Check LC in payment terms
  const paymentTermsStr = commercial.payment_terms || ''
  const isLC = paymentTermsStr.toLowerCase().includes('letter of credit')

  // Build commercial terms list
  const commercialTermsList = []
  if (commercial.payment_terms) {
    commercialTermsList.push({
      label: 'Payment Terms',
      value: commercial.payment_terms,
      extra: isLC ? (
        <div style={{
          marginTop: '10px',
          padding: '12px 14px',
          border: `1.5px solid ${accentColor}`,
          backgroundColor: '#edf4fa',
          borderRadius: '6px',
          fontSize: '9pt',
          lineHeight: '1.55',
          color: '#1e1e1e',
          boxSizing: 'border-box'
        }}>
          <strong style={{ color: accentColor, display: 'block', marginBottom: '6px', fontSize: '9.5pt', textTransform: 'uppercase' }}>
            Letter of Credit Clauses (Will be Appended to Payment Terms):
          </strong>
          <div>• All Bank Charges to Mutual Accounts.</div>
          <div>• Transporter - Shall be Steam Equipment Ltd's Bank Approved Transporter.</div>
          <div>• Delivery - Shall Strictly be Door Delivery against Consignee copy ONLY.</div>
          <div>• Original LR (Consignee Copy) shall be routed ONLY thru Bank with Original dispatch documents.</div>
          <div>• L.C to be opened against receipt of Inspection call, 4 weeks prior to Inspection date (with minimum 6 weeks validity).</div>
          <div>• We Shall furnish following documents through bank:</div>
          <ul style={{ margin: '4px 0 0 18px', padding: 0, listStyleType: 'square' }}>
            <li>Original LR Copy (Consignee Copy)</li>
            <li>Invoice</li>
            <li>Packing List</li>
            <li>Warranty Certificate</li>
            <li>Test Certificate / test reports / Calibration certificate</li>
          </ul>
        </div>
      ) : null
    })
  }
  if (commercial.delivery) commercialTermsList.push({ label: 'Delivery', value: commercial.delivery })
  if (commercial.warranty) commercialTermsList.push({ label: 'Warranty', value: commercial.warranty })
  if (commercial.price_basis) commercialTermsList.push({ label: 'Price Basis', value: commercial.price_basis })
  if (commercial.packing_forwarding) {
    commercialTermsList.push({
      label: 'Packing & Forwarding',
      value: commercial.packing_forwarding + (commercial.packing_extra_percentage ? ` @ ${commercial.packing_extra_percentage}%` : '')
    })
  }
  if (commercial.freight) commercialTermsList.push({ label: 'Freight', value: commercial.freight })
  if (commercial.insurance) commercialTermsList.push({ label: 'Insurance', value: commercial.insurance })
  if (commercial.gst_terms) commercialTermsList.push({ label: 'GST', value: commercial.gst_terms })
  if (commercial.drawing_approval) commercialTermsList.push({ label: 'Drawing Approval', value: commercial.drawing_approval })
  if (commercial.inspection) commercialTermsList.push({ label: 'Inspection', value: commercial.inspection })
  if (commercial.dispatch_clearance && commercial.dispatch_clearance !== commercial.inspection) {
    commercialTermsList.push({ label: 'Dispatch Clearance', value: commercial.dispatch_clearance })
  }
  if (commercial.test_certificate) commercialTermsList.push({ label: 'Test Certificate', value: commercial.test_certificate })
  if (commercial.technical_spec_note) commercialTermsList.push({ label: 'Technical Specs', value: commercial.technical_spec_note })
  if (commercial.erection_guidelines) commercialTermsList.push({ label: 'Erection Guidelines', value: commercial.erection_guidelines })
  if (commercial.commissioning_support) {
    commercialTermsList.push({
      label: 'Commissioning Support',
      value: <span style={{ whiteSpace: 'pre-wrap' }}>{commercial.commissioning_support}</span>
    })
  }
  if (commercial.special_notes && Array.isArray(commercial.special_notes) && commercial.special_notes.length > 0) {
    commercialTermsList.push({
      label: 'Special Notes',
      value: (
        <ul style={{ margin: 0, paddingLeft: '18px', listStyleType: 'disc' }}>
          {commercial.special_notes.filter(Boolean).map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )
    })
  }
  if (commercial.ld_clause) commercialTermsList.push({ label: 'LD Clause', value: commercial.ld_clause })
  if (commercial.price_validity) commercialTermsList.push({ label: 'Price Validity', value: commercial.price_validity })
  if (commercial.po_cancellation) commercialTermsList.push({ label: 'PO Cancellation', value: commercial.po_cancellation })
  if (commercial.ordering_info) {
    commercialTermsList.push({
      label: 'Ordering Information',
      value: <span style={{ whiteSpace: 'pre-wrap' }}>{commercial.ordering_info}</span>
    })
  }
  if (commercial.force_majeure) {
    commercialTermsList.push({
      label: 'Force Majeure',
      value: <span style={{ whiteSpace: 'pre-wrap' }}>{commercial.force_majeure}</span>
    })
  }
  if (commercial.cost_over_run) commercialTermsList.push({ label: 'Cost Over Run', value: commercial.cost_over_run })
  if (commercial.late_delivery_charges) commercialTermsList.push({ label: 'Late Delivery Charges', value: commercial.late_delivery_charges })
  if (commercial.country_origin_material_certs) {
    commercialTermsList.push({ label: 'Country of Origin / Material Certificates', value: commercial.country_origin_material_certs })
  }
  if (commercial.validity) commercialTermsList.push({ label: 'Validity', value: commercial.validity })
  if (commercial.remarks) commercialTermsList.push({ label: 'Remarks', value: commercial.remarks })

  const hasCommercial = commercialTermsList.length > 0
  const hasEscalation = commercial.escalation_metrics && Array.isArray(commercial.escalation_metrics) && commercial.escalation_metrics.length > 0

  return (
    <div className="oa-document" style={{ fontFamily: "'Helvetica Neue', Arial, sans-serif", color: '#1e1e1e', lineHeight: 1.5, fontSize: '9.5pt' }}>
      
      {/* ── LETTERHEAD HEADER (3-PART BAR MATCHING WEASYPRINT PREVIEW) ── */}
      {data.letterhead_strip_url ? (
        <div style={{ marginBottom: '16px', width: '100%' }}>
          <img
            src={data.letterhead_strip_url}
            alt={data.company_name || 'Letterhead'}
            style={{ width: '100%', maxHeight: '130px', objectFit: 'contain', display: 'block', margin: '0 auto' }}
          />
        </div>
      ) : (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: '14px',
          marginBottom: '16px',
          borderBottom: '1px solid #eaeaea',
          gap: '12px'
        }}>
          {/* Left: Company Logo + ISO / CIN */}
          <div style={{ flex: '0 0 auto', maxWidth: '240px' }}>
            {data.logo_uri ? (
              <img
                src={data.logo_uri}
                alt="Steam Equipments"
                style={{ maxHeight: '55px', maxWidth: '200px', objectFit: 'contain', display: 'block' }}
              />
            ) : (
              <div style={{ fontWeight: 800, fontSize: '13pt', color: accentColor }}>
                {(data.company_name && data.company_name !== 'Apocorp Technologies') ? data.company_name : 'STEAM EQUIPMENTS'}
              </div>
            )}
            <div style={{ fontSize: '7.5pt', color: '#444', marginTop: '3px', lineHeight: 1.3 }}>
              <div>An ISO 9001:2015 Certified Company</div>
              <div>CIN- U29119PN2004PLC019820</div>
            </div>
          </div>

          {/* Center: TÜV Badge */}
          <div style={{ flex: '0 0 auto', textAlign: 'center' }}>
            {data.tuv_logo_uri && (
              <img
                src={data.tuv_logo_uri}
                alt="TÜV SÜD"
                style={{ maxHeight: '52px', maxWidth: '62px', objectFit: 'contain' }}
              />
            )}
          </div>

          {/* Right: Company Address and Contacts */}
          <div style={{ flex: '0 0 auto', textAlign: 'right', fontSize: '8pt', color: '#333', lineHeight: 1.35, maxWidth: '320px' }}>
            <div style={{ color: '#dc2626', fontWeight: 800, fontSize: '11.5pt', marginBottom: '2px' }}>
              {(data.company_name && data.company_name !== 'Apocorp Technologies') ? data.company_name : 'Steam Equipments Limited'}
            </div>
            <div style={{ fontWeight: 600, color: '#333', fontSize: '7.5pt', marginBottom: '2px' }}>
              Formally Known as Steam Equipments Private Limited
            </div>
            <div>{data.company_address || 'No-44, Tiny Co.Op. Industrial Estate,'}</div>
            <div>{data.company_city || 'Kondhwa Budurk, Pune – 411048,'}</div>
            <div>Phone: {data.company_phone || '020-26930908, 26930960, 26930961'}</div>
            <div>Email: {data.company_email || 'sales@steamequipments.com'}</div>
            <div>{data.company_website || 'http://www.steamequipments.com'}</div>
          </div>
        </div>
      )}

      {/* ── DOCUMENT TITLE ── */}
      <div style={{
        textAlign: 'center',
        borderBottom: `3px solid ${accentColor}`,
        paddingBottom: '10px',
        marginBottom: '20px'
      }}>
        <div style={{
          fontSize: '17pt',
          fontWeight: 800,
          color: '#1e1e1e',
          textTransform: 'uppercase',
          letterSpacing: '0.6px'
        }}>
          ORDER ACKNOWLEDGEMENT
        </div>
      </div>

      {/* ── CUSTOMER DETAILS SECTION ── */}
      <div style={{
        marginBottom: '20px',
        borderBottom: '1px solid #eaeaea',
        paddingBottom: '14px'
      }}>
        <div style={{ fontSize: '8.5pt', fontWeight: 700, color: '#777', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>
          CUSTOMER DETAILS
        </div>
        <div style={{ fontSize: '11.5pt', fontWeight: 700, color: '#111', marginBottom: '4px' }}>
          {customer.company_name || '—'}
        </div>
        {customer.telephone_primary && (
          <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
            <strong>Phone:</strong> {customer.telephone_primary}
          </div>
        )}
        {customer.email && (
          <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
            <strong>Email:</strong> {customer.email}
          </div>
        )}
        <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
          <strong>Location:</strong> {[customer.city, customer.state].filter(Boolean).join(', ')}{customer.country ? ` — ${customer.country}` : ''}
        </div>
        <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
          <strong>GSTIN:</strong> {customer.gst_number || customer.gstin || '—'}
        </div>
      </div>

      {/* ── BILLING & SHIPPING DETAILS ROW ── */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '8.5pt', fontWeight: 700, color: '#777', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
          BILLING &amp; SHIPPING DETAILS
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {/* Bill To */}
          <div style={{ borderRight: '1px solid #eaeaea', paddingRight: '16px' }}>
            <div style={{ fontSize: '9.5pt', fontWeight: 700, color: '#111', marginBottom: '4px', borderBottom: '1px solid #ddd', paddingBottom: '2px' }}>
              Bill To:
            </div>
            <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
              <strong>Entity:</strong> {billing.entity_name || customer.company_name || '—'}
            </div>
            {(billing.address_line || billingAddressFallback) && (
              <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
                <strong>Address:</strong> {billing.address_line || billingAddressFallback}
              </div>
            )}
            {billing.contact_person && (
              <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
                <strong>Attn:</strong> {billing.contact_person}
              </div>
            )}
            {billing.contact_number && (
              <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
                <strong>Phone:</strong> {billing.contact_number}
              </div>
            )}
          </div>

          {/* Ship To */}
          <div style={{ paddingLeft: '4px' }}>
            <div style={{ fontSize: '9.5pt', fontWeight: 700, color: '#111', marginBottom: '4px', borderBottom: '1px solid #ddd', paddingBottom: '2px' }}>
              Ship To:
            </div>
            <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
              <strong>Entity:</strong> {shipping.entity_name || customer.company_name || '—'}
            </div>
            {(shipping.address_line || billingAddressFallback) && (
              <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
                <strong>Address:</strong> {shipping.address_line || billingAddressFallback}
              </div>
            )}
            {shipping.contact_person && (
              <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
                <strong>Attn:</strong> {shipping.contact_person}
              </div>
            )}
            {shipping.contact_number && (
              <div style={{ fontSize: '9.2pt', color: '#444', marginBottom: '2px' }}>
                <strong>Phone:</strong> {shipping.contact_number}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── ORDER REFERENCE DETAILS BOX ── */}
      <div style={{
        marginBottom: '20px',
        padding: '10px 14px',
        background: '#edf4fa',
        borderRadius: '6px',
        fontSize: '9.2pt',
        borderLeft: `3.5px solid ${accentColor}`,
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px 14px' }}>
          <div><strong>OA No:</strong> {oa.oa_number || '—'}</div>
          <div><strong>OA Status:</strong> {oa.status || '—'}</div>
          <div><strong>Issue Date:</strong> {data.oa_date || formatDate(oa.created_at)}</div>

          <div><strong>Order No:</strong> {data.order_no || '—'}</div>
          <div><strong>Order Type:</strong> {transport.order_type || '—'}</div>
          <div><strong>Order Date:</strong> {transport.order_date || '—'}</div>

          <div><strong>Book No:</strong> {transport.order_book_number || oa.oa_number || '—'}</div>
          <div><strong>Customer PO:</strong> {transport.customer_po_number || oa.po_number || 'NA'}</div>
          <div><strong>PO Date:</strong> {transport.po_date || formatDate(oa.po_date) || '—'}</div>

          <div><strong>Division:</strong> {transport.division || 'LQP'}</div>
          <div><strong>Project Type:</strong> {transport.project_type || '—'}</div>
          <div><strong>Delivery Date:</strong> {transport.delivery_date || formatDate(oa.delivery_date) || '—'}</div>

          <div><strong>Quote Date:</strong> {transport.quote_date || '—'}</div>
          <div></div>
          <div></div>
        </div>
      </div>

      {/* ── ACKNOWLEDGEMENT NOTE ── */}
      <div className="avoid-page-break" style={{ marginTop: '16px', marginBottom: '20px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontWeight: 700,
          fontSize: '8.8pt',
          color: '#1e1e1e',
          marginBottom: '8px',
          borderBottom: '1px dashed #cbd5e1',
          paddingBottom: '4px'
        }}>
          <div>
            Subject :&nbsp;&nbsp;&nbsp;&nbsp;Your Purchase Order No. :&nbsp;&nbsp;&nbsp;&nbsp;{transport.customer_po_number || oa.po_number || '—'}
          </div>
          <div>
            Dated :&nbsp;&nbsp;&nbsp;&nbsp;{data.oa_date || formatDate(oa.created_at)}
          </div>
        </div>

        <div style={{ fontSize: '9.2pt', fontWeight: 700, color: '#1e1e1e', marginBottom: '4px' }}>Dear sir,</div>
        <div style={{ fontSize: '9pt', color: '#333', lineHeight: 1.5 }}>
          We acknowledge with thanks for your subject purchase order. We hereby are pleased to provide you an conditional
          acknowledgement. Request you to please amend the same to proceed further or give mail confirmation on various
          points. Kindly quote our above referenced order acknowledgement number for all future communications with us.
        </div>
      </div>

      {/* ── ORDER ITEMS TABLE ── */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1e1e1e', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.4px' }}>
          ORDER ITEMS
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9pt', marginBottom: '14px' }}>
          <thead>
            <tr style={{ background: accentColor, color: '#ffffff' }}>
              <th style={{ width: '32px', textAlign: 'center', padding: '8px 4px', border: `1px solid ${accentColor}` }}>#</th>
              <th style={{ width: '95px', textAlign: 'left', padding: '8px 8px', border: `1px solid ${accentColor}` }}>Part No.</th>
              <th style={{ textAlign: 'left', padding: '8px 10px', border: `1px solid ${accentColor}` }}>Description</th>
              <th style={{ width: '70px', textAlign: 'center', padding: '8px 4px', border: `1px solid ${accentColor}` }}>Qty/Unit</th>
              <th style={{ width: '90px', textAlign: 'right', padding: '8px 8px', border: `1px solid ${accentColor}` }}>Unit Price ({currSym})</th>
              <th style={{ width: '100px', textAlign: 'right', padding: '8px 8px', border: `1px solid ${accentColor}` }}>Total ({currSym})</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', color: '#94a3b8', padding: '24px', border: '1px solid #cbd5e1' }}>No line items</td>
              </tr>
            ) : (
              items.map((item, idx) => (
                <tr key={idx} style={{ background: idx % 2 === 1 ? '#edf4fa' : '#ffffff' }}>
                  <td style={{ textAlign: 'center', padding: '7px 4px', border: '1px solid #cbd5e1', color: '#555' }}>{idx + 1}</td>
                  <td style={{ padding: '7px 8px', border: '1px solid #cbd5e1' }}>
                    {item.part_no && <div style={{ fontWeight: 600, color: '#1e1e1e' }}>{item.part_no}</div>}
                    {item.customer_part_no && <div style={{ fontSize: '7.8pt', color: '#555', marginTop: '2px' }}>CPN: {item.customer_part_no}</div>}
                  </td>
                  <td style={{ padding: '7px 10px', border: '1px solid #cbd5e1' }}>
                    <div style={{ fontWeight: 600, color: '#1e1e1e' }}>{item.description || item.product_name_snapshot || 'Item'}</div>
                    {item.hsn_code && <div style={{ fontSize: '7.8pt', color: '#555', marginTop: '2px' }}>HSN: {item.hsn_code}</div>}
                    {item.job_code && (
                      <div style={{ fontSize: '7.5pt', background: '#edf2f7', padding: '2px 5px', borderRadius: '3px', display: 'inline-block', marginTop: '3px' }}>
                        Job: {item.job_code}
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: 'center', padding: '7px 4px', border: '1px solid #cbd5e1' }}>
                    <div style={{ fontWeight: 600, color: '#1e1e1e' }}>{item.quantity || 0}</div>
                    <div style={{ textTransform: 'uppercase', fontSize: '7.5pt', color: '#555', marginTop: '2px' }}>{item.unit || item.unit_snapshot || 'NOS'}</div>
                  </td>
                  <td style={{ textAlign: 'right', padding: '7px 8px', border: '1px solid #cbd5e1', fontWeight: 500 }}>
                    {fmt(item.unit_price)}
                  </td>
                  <td style={{ textAlign: 'right', padding: '7px 8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>
                    {fmt(item.amount || item.line_total || ((item.quantity || 0) * (item.unit_price || 0)))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── TOTALS BOX & AMOUNT IN WORDS ── */}
      <div className="avoid-page-break" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px', marginBottom: '14px' }}>
        <div style={{ width: '310px', background: '#ffffff', border: `2px solid ${accentColor}`, borderRadius: '6px', overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', borderBottom: '1px solid #eaeaea', fontSize: '9.2pt' }}>
            <span style={{ fontWeight: 500, color: '#2c2c2c' }}>Subtotal (excl. tax)</span>
            <span style={{ fontWeight: 600, color: '#1e1e1e' }}>{currSym} {fmt(subtotal)}</span>
          </div>
          {cgst > 0 ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', borderBottom: '1px solid #eaeaea', fontSize: '9.2pt', background: '#fafafc' }}>
                <span style={{ fontWeight: 500, color: '#2c2c2c' }}>CGST ({cgstRate}%)</span>
                <span style={{ fontWeight: 600, color: '#1e1e1e' }}>{currSym} {fmt(cgst)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', borderBottom: '1px solid #eaeaea', fontSize: '9.2pt', background: '#fafafc' }}>
                <span style={{ fontWeight: 500, color: '#2c2c2c' }}>SGST ({sgstRate}%)</span>
                <span style={{ fontWeight: 600, color: '#1e1e1e' }}>{currSym} {fmt(sgst)}</span>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', borderBottom: '1px solid #eaeaea', fontSize: '9.2pt', background: '#fafafc' }}>
              <span style={{ fontWeight: 500, color: '#2c2c2c' }}>IGST ({igstRate}%)</span>
              <span style={{ fontWeight: 600, color: '#1e1e1e' }}>{currSym} {fmt(igst || taxTotal)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', background: '#f0f2f4', borderBottom: '2px solid #d0d0d0', fontSize: '9.2pt' }}>
            <span style={{ fontWeight: 700 }}>Total Tax</span>
            <span style={{ fontWeight: 700 }}>{currSym} {fmt(taxTotal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: accentColor, color: '#ffffff', fontSize: '10.5pt', fontWeight: 800 }}>
            <span>GRAND TOTAL</span>
            <span>{currSym} {fmt(grandTotal)}</span>
          </div>
        </div>
      </div>

      {amountInWords && (
        <div className="avoid-page-break" style={{ marginTop: '10px', marginBottom: '20px', padding: '10px 14px', background: '#edf4fa', borderLeft: `4px solid ${accentColor}`, borderRadius: '4px' }}>
          <div style={{ fontSize: '8.2pt', fontWeight: 700, textTransform: 'uppercase', color: '#3a3a3a', letterSpacing: '0.4px' }}>Amount in Words</div>
          <div style={{ fontSize: '9.2pt', fontWeight: 600, marginTop: '3px', color: '#1e1e1e' }}>{amountInWords}</div>
        </div>
      )}

      {/* ── TRANSPORTATION DETAILS SECTION ── */}
      <div className="avoid-page-break" style={{ marginTop: '20px', marginBottom: '20px' }}>
        <div style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1e1e1e', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.4px' }}>
          TRANSPORTATION DETAILS
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px 12px' }}>
          <div>
            <div style={{ fontSize: '7.8pt', fontWeight: 700, color: '#777', textTransform: 'uppercase', marginBottom: '2px' }}>Mode of Transport</div>
            <div style={{ fontSize: '9.2pt', fontWeight: 600, color: '#111' }}>{transport.mode_of_transport || 'By Road'}</div>
          </div>
          <div>
            <div style={{ fontSize: '7.8pt', fontWeight: 700, color: '#777', textTransform: 'uppercase', marginBottom: '2px' }}>Preferred Transporter</div>
            <div style={{ fontSize: '9.2pt', fontWeight: 600, color: '#111' }}>{transport.preferred_transporter || 'Will be intimated later'}</div>
          </div>
          <div>
            <div style={{ fontSize: '7.8pt', fontWeight: 700, color: '#777', textTransform: 'uppercase', marginBottom: '2px' }}>Packing Type</div>
            <div style={{ fontSize: '9.2pt', fontWeight: 600, color: '#111' }}>{transport.packing_type || 'Card Board'}</div>
          </div>
          <div>
            <div style={{ fontSize: '7.8pt', fontWeight: 700, color: '#777', textTransform: 'uppercase', marginBottom: '2px' }}>ECC Exemption Letter</div>
            <div style={{ fontSize: '9.2pt', fontWeight: 600, color: '#111' }}>{transport.ecc_exemption || 'Not Applicable'}</div>
          </div>
          <div>
            <div style={{ fontSize: '7.8pt', fontWeight: 700, color: '#777', textTransform: 'uppercase', marginBottom: '2px' }}>Road Permit</div>
            <div style={{ fontSize: '9.2pt', fontWeight: 600, color: '#111' }}>{transport.road_permit || 'Not Required'}</div>
          </div>
          <div>
            <div style={{ fontSize: '7.8pt', fontWeight: 700, color: '#777', textTransform: 'uppercase', marginBottom: '2px' }}>Shipping GST Number</div>
            <div style={{ fontSize: '9.2pt', fontWeight: 600, color: '#111' }}>{transport.shipping_gst || 'Not Required'}</div>
          </div>
          <div>
            <div style={{ fontSize: '7.8pt', fontWeight: 700, color: '#777', textTransform: 'uppercase', marginBottom: '2px' }}>LOI Number</div>
            <div style={{ fontSize: '9.2pt', fontWeight: 600, color: '#111' }}>{transport.loi_number || 'NA'}</div>
          </div>
          <div>
            <div style={{ fontSize: '7.8pt', fontWeight: 700, color: '#777', textTransform: 'uppercase', marginBottom: '2px' }}>Project Name</div>
            <div style={{ fontSize: '9.2pt', fontWeight: 600, color: '#111' }}>{transport.project_name || 'NA'}</div>
          </div>
        </div>
      </div>

      {/* ── COMMERCIAL TERMS & CONDITIONS ── */}
      {hasCommercial && (
        <div style={{ marginTop: '24px' }}>
          <div style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1e1e1e', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.4px' }}>
            COMMERCIAL TERMS &amp; CONDITIONS
          </div>
          <div style={{ border: `1.5px solid ${accentColor}`, padding: '10px 16px', background: '#fefefe', borderRadius: '4px' }}>
            {commercialTermsList.map((term, i) => (
              <div
                key={i}
                className="avoid-page-break"
                style={{
                  padding: '7px 0',
                  borderBottom: i < commercialTermsList.length - 1 ? `1px solid ${accentColor}` : 'none',
                  display: 'flex',
                  gap: '14px'
                }}
              >
                <div style={{ width: '160px', flexShrink: 0, fontWeight: 700, fontSize: '9.2pt', color: '#3a3a3a', textTransform: 'uppercase' }}>
                  {term.label}
                </div>
                <div style={{ flex: 1, fontSize: '9.2pt', color: '#333', lineHeight: 1.48 }}>
                  {term.value}
                  {term.extra}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ESCALATION MATRIX ── */}
      {hasEscalation && (
        <div className="avoid-page-break" style={{ marginTop: '22px' }}>
          <div style={{ fontSize: '10.5pt', fontWeight: 700, color: '#1e1e1e', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.4px' }}>
            ESCALATION MATRIX
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.2pt', border: `1.5px solid ${accentColor}` }}>
            <thead>
              <tr style={{ background: accentColor, color: '#ffffff' }}>
                <th style={{ width: '40px', textAlign: 'center', padding: '8px', border: '1px solid #9a9a9a' }}>Sr.</th>
                <th style={{ textAlign: 'left', padding: '8px 12px', border: '1px solid #9a9a9a' }}>Name</th>
                <th style={{ textAlign: 'left', padding: '8px 12px', border: '1px solid #9a9a9a' }}>Phone Number</th>
              </tr>
            </thead>
            <tbody>
              {commercial.escalation_metrics.map((row, idx) => (
                <tr key={idx} style={{ background: idx % 2 === 1 ? '#edf4fa' : '#ffffff' }}>
                  <td style={{ textAlign: 'center', padding: '7px 8px', border: '1px solid #cbd5e1' }}>{idx + 1}</td>
                  <td style={{ padding: '7px 12px', border: '1px solid #cbd5e1', fontWeight: 600 }}>{row.name || '—'}</td>
                  <td style={{ padding: '7px 12px', border: '1px solid #cbd5e1' }}>{row.phone || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── CLOSING & SIGNATURES ── */}
      <div className="avoid-page-break" style={{ marginTop: '22px' }}>
        <div style={{
          background: '#edf4fa',
          padding: '12px 16px',
          borderLeft: `4px solid ${accentColor}`,
          borderRadius: '4px',
          marginBottom: '24px'
        }}>
          <div style={{ fontSize: '9.2pt', fontWeight: 600, color: '#1e1e1e', marginBottom: '6px' }}>
            <strong>For any clarification, please contact our Sales Representative:</strong> {data.prepared_by || 'Sales Team'}{data.company_phone ? ` | ${data.company_phone}` : ''}{data.company_email ? ` | ${data.company_email}` : ''}
          </div>
          <div style={{ fontSize: '8.8pt', color: '#444', lineHeight: 1.5 }}>
            We sincerely thank you for this opportunity and look forward to receiving your valued order.<br />
            We assure you of our best services at all times and remain committed to delivering quality products as per your requirements.
          </div>
        </div>

        {/* Signatures */}
        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '20px', borderTop: '1px dashed #aaa', marginTop: '16px' }}>
          <div style={{ textAlign: 'center', width: '45%' }}>
            <div style={{ borderTop: `2px solid ${accentColor}`, width: '75%', margin: '0 auto 10px auto' }} />
            <div style={{ fontSize: '8.2pt', fontWeight: 700, textTransform: 'uppercase', color: '#555', letterSpacing: '0.5px' }}>
              Prepared By
            </div>
            <div style={{ fontSize: '10pt', fontWeight: 700, color: '#1e1e1e', marginTop: '4px' }}>
              {data.prepared_by || 'Authorised Signatory'}
            </div>
          </div>

          <div style={{ textAlign: 'center', width: '45%' }}>
            <div style={{ borderTop: `2px solid ${accentColor}`, width: '75%', margin: '0 auto 10px auto' }} />
            <div style={{ fontSize: '8.2pt', fontWeight: 700, textTransform: 'uppercase', color: '#555', letterSpacing: '0.5px' }}>
              Customer Acceptance
            </div>
            <div style={{ fontSize: '10pt', fontWeight: 700, color: '#1e1e1e', marginTop: '4px' }}>
              Authorised Signatory
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}
