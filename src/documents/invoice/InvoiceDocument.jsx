// src/documents/invoice/InvoiceDocument.jsx
import React from 'react'
import DocumentHeader from '../components/DocumentHeader'
import DocumentFooter from '../components/DocumentFooter'

const fmt = (n) => {
  if (n === null || n === undefined) return '0.00'
  return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
}

export default function InvoiceDocument({ data }) {
  if (!data) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading invoice data...</div>

  const invoice = data.invoice || {}
  const order = data.order || {}
  const customer = data.customer || {}
  const billTo = data.bill_to || {}
  const shipTo = data.ship_to || {}
  const items = data.line_items || []
  const gstRows = data.gst_rows || []
  const accentColor = data.accent_color || '#122C41'

  const formatDate = (dt) => {
    if (!dt) return '—'
    try {
      return new Date(dt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    } catch {
      return String(dt)
    }
  }

  // Address string formatters
  const formatAddress = (addr) => {
    if (!addr) return ''
    if (typeof addr === 'string') return addr
    if (addr.address_line) return addr.address_line
    return [
      addr.address_line_1 || addr.address_line1 || addr.address,
      addr.address_line_2 || addr.address_line2,
      addr.city,
      addr.state,
      addr.pincode
    ].filter(Boolean).join(', ')
  }

  const billToAddress = formatAddress(billTo)
  const shipToAddress = formatAddress(shipTo)

  // Tax regime: determine if intra-state (CGST + SGST) or inter-state (IGST)
  // If CGST or SGST is greater than 0, or if IGST is 0, default to intra-state (CGST + SGST)
  const hasCgst = parseFloat(data.cgst || 0) > 0
  const hasSgst = parseFloat(data.sgst || 0) > 0
  const hasIgst = parseFloat(data.igst || 0) > 0

  const isIntraState = (hasCgst || hasSgst) || (!hasIgst)
  const isInterState = !isIntraState

  // Helper for key-value row inside details cards
  const KeyValue = ({ label, value, bold = false, color = '#0f172a' }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2.5px 0', fontSize: '8pt', borderBottom: '1px dashed #f1f5f9' }}>
      <span style={{ color: '#64748b', fontWeight: 500 }}>{label}:</span>
      <span style={{ fontWeight: bold ? 700 : 600, color: color, textAlign: 'right' }}>{value || '—'}</span>
    </div>
  )

  return (
    <div className="invoice-document" style={{ color: '#0f172a', fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif" }}>
      {/* 1. Official Letterhead / Header */}
      <DocumentHeader 
        title="TAX INVOICE" 
        docNumber={invoice.invoice_number} 
        docDate={formatDate(invoice.invoice_date)} 
        data={data} 
      />

      {/* 2. Tax Invoice Title Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '7px 12px',
        backgroundColor: '#f8fafc',
        border: '1.5px solid #cbd5e1',
        borderRadius: '5px',
        marginBottom: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
          <span style={{ fontSize: '11.5pt', fontWeight: 800, color: accentColor, letterSpacing: '0.8px' }}>
            TAX INVOICE
          </span>
          <span style={{ fontSize: '7.5pt', fontWeight: 500, color: '#64748b' }}>
            (Issued under Section 31 of CGST Act, 2017 &amp; Rule 46 of CGST Rules, 2017)
          </span>
        </div>
        <div style={{
          fontSize: '8pt',
          fontWeight: 800,
          color: '#1e293b',
          backgroundColor: '#e2e8f0',
          padding: '2px 8px',
          borderRadius: '3px',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          Original for Recipient
        </div>
      </div>

      {/* 3. 2x2 Balanced Metadata Grid: Parties (Left) vs References & Transport (Right) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
        
        {/* Top-Left: Details of Receiver (Billed To) */}
        <div style={{
          border: '1px solid #cbd5e1',
          borderRadius: '4px',
          padding: '9px 12px',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: '7.5pt', fontWeight: 800, textTransform: 'uppercase', color: accentColor, letterSpacing: '0.5px', marginBottom: '4px', borderBottom: '1px solid #e2e8f0', paddingBottom: '3px' }}>
              Details of Receiver (Billed To)
            </div>
            <div style={{ fontSize: '10pt', fontWeight: 800, color: '#0f172a', marginBottom: '2px' }}>
              {billTo.company_name || customer.company_name || '—'}
            </div>
            {billToAddress && (
              <div style={{ fontSize: '8pt', color: '#475569', lineHeight: '1.35', marginBottom: '4px' }}>
                {billToAddress}
              </div>
            )}
          </div>
          <div style={{ borderTop: '1px dashed #e2e8f0', paddingTop: '4px', marginTop: '4px', fontSize: '7.5pt', color: '#334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span><strong>State:</strong> {billTo.state || 'Maharashtra'}</span>
              <span><strong>State Code:</strong> {billTo.state_code || '27'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span><strong>GSTIN / UIN:</strong> {billTo.gstin || customer.gstin || '—'}</span>
              <span><strong>PAN:</strong> {billTo.pan || customer.pan || '—'}</span>
            </div>
            {(billTo.contact_person || invoice.contact_name) && (
              <div style={{ color: '#64748b', marginTop: '2px' }}>
                <strong>Attn:</strong> {billTo.contact_person || invoice.contact_name} {billTo.contact_number || invoice.contact_number ? `(${billTo.contact_number || invoice.contact_number})` : ''}
              </div>
            )}
          </div>
        </div>

        {/* Top-Right: Invoice & Order References */}
        <div style={{
          border: '1px solid #cbd5e1',
          borderRadius: '4px',
          padding: '9px 12px',
          backgroundColor: '#ffffff'
        }}>
          <div style={{ fontSize: '7.5pt', fontWeight: 800, textTransform: 'uppercase', color: accentColor, letterSpacing: '0.5px', marginBottom: '4px', borderBottom: '1px solid #e2e8f0', paddingBottom: '3px' }}>
            Invoice &amp; Order Identifiers
          </div>
          <KeyValue label="Invoice Number" value={invoice.invoice_number} bold={true} color={accentColor} />
          <KeyValue label="Invoice Date" value={formatDate(invoice.invoice_date)} bold={true} />
          <KeyValue label="Buyer's PO Number" value={invoice.po_number ? `${invoice.po_number}${invoice.po_date ? ` (${formatDate(invoice.po_date)})` : ''}` : '—'} />
          <KeyValue label="Internal Order Ref" value={order.order_number} />
          <KeyValue label="OA Reference" value={data.oa_number} />
          {data.back_order_number && <KeyValue label="Back Order Ref" value={data.back_order_number} />}
          <KeyValue label="Payment Due Date" value={formatDate(invoice.payment_due_date)} color="#b91c1c" bold={true} />
        </div>

        {/* Bottom-Left: Details of Consignee (Shipped To) */}
        <div style={{
          border: '1px solid #cbd5e1',
          borderRadius: '4px',
          padding: '9px 12px',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: '7.5pt', fontWeight: 800, textTransform: 'uppercase', color: accentColor, letterSpacing: '0.5px', marginBottom: '4px', borderBottom: '1px solid #e2e8f0', paddingBottom: '3px' }}>
              Details of Consignee (Shipped To)
            </div>
            <div style={{ fontSize: '9.5pt', fontWeight: 700, color: '#0f172a', marginBottom: '2px' }}>
              {shipTo.site_name || shipTo.company_name || billTo.company_name || customer.company_name || 'Same as Billed To'}
            </div>
            <div style={{ fontSize: '8pt', color: '#475569', lineHeight: '1.35', marginBottom: '4px' }}>
              {shipToAddress || billToAddress || 'Same as Billed To'}
            </div>
          </div>
          <div style={{ borderTop: '1px dashed #e2e8f0', paddingTop: '4px', marginTop: '4px', fontSize: '7.5pt', color: '#334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span><strong>State:</strong> {shipTo.state || billTo.state || 'Maharashtra'}</span>
              <span><strong>State Code:</strong> {shipTo.state_code || billTo.state_code || '27'}</span>
              <span><strong>GSTIN:</strong> {shipTo.gstin || billTo.gstin || customer.gstin || '—'}</span>
            </div>
          </div>
        </div>

        {/* Bottom-Right: Transportation & Dispatch Particulars */}
        <div style={{
          border: '1px solid #cbd5e1',
          borderRadius: '4px',
          padding: '9px 12px',
          backgroundColor: '#ffffff'
        }}>
          <div style={{ fontSize: '7.5pt', fontWeight: 800, textTransform: 'uppercase', color: accentColor, letterSpacing: '0.5px', marginBottom: '4px', borderBottom: '1px solid #e2e8f0', paddingBottom: '3px' }}>
            Transportation &amp; Dispatch Details (Rule 46)
          </div>
          <KeyValue label="Mode of Transport" value={invoice.mode_of_transport || 'By Road'} />
          <KeyValue label="Transporter Name" value={invoice.transporter || '—'} />
          <KeyValue label="Vehicle Number" value={invoice.vehicle_number} bold={true} />
          <KeyValue label="LR / GR Number" value={invoice.lr_number} />
          <KeyValue 
            label="Date &amp; Time of Supply" 
            value={invoice.date_of_removal ? `${formatDate(invoice.date_of_removal)} ${invoice.time_of_removal || ''}` : '—'} 
          />
        </div>

      </div>

      {/* 4. Itemized Goods & Services Table */}
      <div style={{ marginBottom: '14px' }}>
        <table className="doc-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '8pt' }}>
          <thead>
            <tr style={{ backgroundColor: '#122C41', color: '#ffffff' }}>
              <th style={{ width: '28px', textAlign: 'center', padding: '6px 4px' }}>#</th>
              <th style={{ textAlign: 'left', padding: '6px 8px' }}>Description of Goods / Scope of Supply</th>
              <th style={{ width: '65px', textAlign: 'center', padding: '6px 4px' }}>HSN/SAC</th>
              <th style={{ width: '45px', textAlign: 'right', padding: '6px 6px' }}>Qty</th>
              <th style={{ width: '45px', textAlign: 'center', padding: '6px 4px' }}>Unit</th>
              <th style={{ width: '80px', textAlign: 'right', padding: '6px 8px' }}>Rate (₹)</th>
              <th style={{ width: '85px', textAlign: 'right', padding: '6px 8px' }}>Taxable (₹)</th>

              {/* Show CGST & SGST only when intra-state */}
              {isIntraState && (
                <>
                  <th style={{ width: '75px', textAlign: 'right', padding: '6px 6px' }}>CGST (₹)</th>
                  <th style={{ width: '75px', textAlign: 'right', padding: '6px 6px' }}>SGST (₹)</th>
                </>
              )}

              {/* Show IGST only when inter-state */}
              {isInterState && (
                <th style={{ width: '85px', textAlign: 'right', padding: '6px 6px' }}>IGST (₹)</th>
              )}

              <th style={{ width: '95px', textAlign: 'right', padding: '6px 8px' }}>Total (₹)</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={isIntraState ? 10 : 9} style={{ textAlign: 'center', color: '#94a3b8', padding: '16px' }}>
                  No invoice line items recorded.
                </td>
              </tr>
            ) : (
              items.map((item, idx) => {
                const qty = item.quantity || 0
                const unitPrice = item.unit_price || 0
                const taxable = item.taxable_amount || (qty * unitPrice)
                const taxPct = parseFloat(item.tax_percent || (data.cgst_rate ? data.cgst_rate * 2 : 18))
                const halfRate = (taxPct / 2).toFixed(1).replace('.0', '')
                const cgstAmt = item.cgst_amount != null ? item.cgst_amount : (taxable * (taxPct / 200))
                const sgstAmt = item.sgst_amount != null ? item.sgst_amount : (taxable * (taxPct / 200))
                const igstAmt = item.igst_amount != null ? item.igst_amount : (taxable * (taxPct / 100))
                const lineTotal = item.total || (taxable + (isIntraState ? (cgstAmt + sgstAmt) : igstAmt))

                return (
                  <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafbfc' }}>
                    <td style={{ textAlign: 'center', color: '#64748b', verticalAlign: 'top', padding: '7px 4px' }}>
                      {idx + 1}
                    </td>
                    <td style={{ verticalAlign: 'top', padding: '7px 8px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a', lineHeight: '1.3' }}>
                        {item.description || 'Equipment Supply'}
                      </div>
                      {(item.part_no || item.customer_part_no || item.job_code) && (
                        <div style={{ fontSize: '7.5pt', color: '#64748b', marginTop: '3px', lineHeight: '1.2' }}>
                          {item.part_no && <span><strong>Part:</strong> {item.part_no} &nbsp;|&nbsp; </span>}
                          {item.customer_part_no && <span><strong>Cust Part:</strong> {item.customer_part_no} &nbsp;|&nbsp; </span>}
                          {item.job_code && <span><strong>Job:</strong> {item.job_code}</span>}
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: 'center', color: '#475569', fontSize: '8pt', verticalAlign: 'top', padding: '7px 4px' }}>
                      {item.hsn_code || '—'}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600, verticalAlign: 'top', padding: '7px 6px' }}>
                      {qty}
                    </td>
                    <td style={{ textAlign: 'center', color: '#64748b', fontSize: '8pt', verticalAlign: 'top', padding: '7px 4px' }}>
                      {item.unit || 'NOS'}
                    </td>
                    <td style={{ textAlign: 'right', verticalAlign: 'top', padding: '7px 8px' }}>
                      {fmt(unitPrice)}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600, verticalAlign: 'top', padding: '7px 8px' }}>
                      {fmt(taxable)}
                    </td>

                    {/* CGST + SGST Columns */}
                    {isIntraState && (
                      <>
                        <td style={{ textAlign: 'right', verticalAlign: 'top', padding: '7px 6px', fontSize: '8pt' }}>
                          <div>{fmt(cgstAmt)}</div>
                          <div style={{ fontSize: '7pt', color: '#64748b' }}>@{halfRate}%</div>
                        </td>
                        <td style={{ textAlign: 'right', verticalAlign: 'top', padding: '7px 6px', fontSize: '8pt' }}>
                          <div>{fmt(sgstAmt)}</div>
                          <div style={{ fontSize: '7pt', color: '#64748b' }}>@{halfRate}%</div>
                        </td>
                      </>
                    )}

                    {/* IGST Column */}
                    {isInterState && (
                      <td style={{ textAlign: 'right', verticalAlign: 'top', padding: '7px 6px', fontSize: '8pt' }}>
                        <div>{fmt(igstAmt)}</div>
                        <div style={{ fontSize: '7pt', color: '#64748b' }}>@{taxPct}%</div>
                      </td>
                    )}

                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#0f172a', verticalAlign: 'top', padding: '7px 8px' }}>
                      {fmt(lineTotal)}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 5. Financial Summary Box + Amount in Words + GST Breakdown Table */}
      <div className="avoid-page-break" style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: '14px', marginBottom: '16px' }}>
        
        {/* Left Side: Amount in Words & HSN GST Summary */}
        <div>
          {/* Amount in words */}
          <div style={{ backgroundColor: '#f8fafc', padding: '8px 12px', borderRadius: '4px', border: '1px solid #e2e8f0', marginBottom: '10px' }}>
            <div style={{ fontSize: '7.5pt', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '3px' }}>
              Invoice Amount in Words
            </div>
            <div style={{ fontSize: '8.5pt', fontWeight: 700, color: accentColor, fontStyle: 'italic', lineHeight: '1.4' }}>
              {data.amount_in_words || 'Zero Rupees Only'}
            </div>
          </div>

          {/* GST Tax Breakdown Table by HSN */}
          {gstRows.length > 0 && (
            <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ fontSize: '7.5pt', fontWeight: 700, textTransform: 'uppercase', color: '#334155', backgroundColor: '#f1f5f9', padding: '4px 8px', borderBottom: '1px solid #cbd5e1' }}>
                GST Tax Summary by HSN/SAC
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '7.5pt' }}>
                <thead>
                  <tr style={{ backgroundColor: '#fafbfc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '4px 6px', textAlign: 'left' }}>HSN/SAC</th>
                    <th style={{ padding: '4px 6px', textAlign: 'right' }}>Taxable (₹)</th>
                    {isIntraState && (
                      <>
                        <th style={{ padding: '4px 6px', textAlign: 'right' }}>CGST Rate</th>
                        <th style={{ padding: '4px 6px', textAlign: 'right' }}>CGST (₹)</th>
                        <th style={{ padding: '4px 6px', textAlign: 'right' }}>SGST Rate</th>
                        <th style={{ padding: '4px 6px', textAlign: 'right' }}>SGST (₹)</th>
                      </>
                    )}
                    {isInterState && (
                      <>
                        <th style={{ padding: '4px 6px', textAlign: 'right' }}>IGST Rate</th>
                        <th style={{ padding: '4px 6px', textAlign: 'right' }}>IGST (₹)</th>
                      </>
                    )}
                    <th style={{ padding: '4px 6px', textAlign: 'right' }}>Total Tax (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {gstRows.map((row, rIdx) => {
                    const rowTaxable = parseFloat(row.taxable || 0)
                    const rowCgst = parseFloat(row.cgst || (isIntraState ? (row.tax_total / 2) : 0))
                    const rowSgst = parseFloat(row.sgst || (isIntraState ? (row.tax_total / 2) : 0))
                    const rowIgst = parseFloat(row.igst || (isInterState ? row.tax_total : 0))
                    const rowTotalTax = parseFloat(row.tax_total || (rowCgst + rowSgst + rowIgst))

                    return (
                      <tr key={rIdx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '4px 6px', fontWeight: 600 }}>{row.hsn}</td>
                        <td style={{ padding: '4px 6px', textAlign: 'right' }}>{fmt(rowTaxable)}</td>
                        {isIntraState && (
                          <>
                            <td style={{ padding: '4px 6px', textAlign: 'right', color: '#64748b' }}>{row.cgst_rate || data.cgst_rate || 9}%</td>
                            <td style={{ padding: '4px 6px', textAlign: 'right' }}>{fmt(rowCgst)}</td>
                            <td style={{ padding: '4px 6px', textAlign: 'right', color: '#64748b' }}>{row.sgst_rate || data.sgst_rate || 9}%</td>
                            <td style={{ padding: '4px 6px', textAlign: 'right' }}>{fmt(rowSgst)}</td>
                          </>
                        )}
                        {isInterState && (
                          <>
                            <td style={{ padding: '4px 6px', textAlign: 'right', color: '#64748b' }}>{row.igst_rate || data.igst_rate || 18}%</td>
                            <td style={{ padding: '4px 6px', textAlign: 'right' }}>{fmt(rowIgst)}</td>
                          </>
                        )}
                        <td style={{ padding: '4px 6px', textAlign: 'right', fontWeight: 700 }}>{fmt(rowTotalTax)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Side: Totals Computation Panel */}
        <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', overflow: 'hidden', backgroundColor: '#fafbfc', height: 'fit-content' }}>
          <table style={{ width: '100%', fontSize: '8.5pt', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ padding: '5px 10px', color: '#475569' }}>Total Taxable Value:</td>
                <td style={{ padding: '5px 10px', textAlign: 'right', fontWeight: 600 }}>₹ {fmt(data.subtotal)}</td>
              </tr>
              {isIntraState && (
                <>
                  <tr>
                    <td style={{ padding: '5px 10px', color: '#475569' }}>Central GST (CGST {data.cgst_rate || 9}%):</td>
                    <td style={{ padding: '5px 10px', textAlign: 'right' }}>₹ {fmt(data.cgst)}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '5px 10px', color: '#475569' }}>State GST (SGST {data.sgst_rate || 9}%):</td>
                    <td style={{ padding: '5px 10px', textAlign: 'right' }}>₹ {fmt(data.sgst)}</td>
                  </tr>
                </>
              )}
              {isInterState && (
                <tr>
                  <td style={{ padding: '5px 10px', color: '#475569' }}>Integrated GST (IGST {data.igst_rate || 18}%):</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right' }}>₹ {fmt(data.igst)}</td>
                </tr>
              )}
              <tr style={{ borderTop: '1px dashed #cbd5e1' }}>
                <td style={{ padding: '5px 10px', color: '#64748b' }}>Total GST Amount:</td>
                <td style={{ padding: '5px 10px', textAlign: 'right', fontWeight: 600 }}>₹ {fmt(data.tax_total)}</td>
              </tr>
              <tr style={{ borderTop: '2px solid #cbd5e1', backgroundColor: '#f1f5f9' }}>
                <td style={{ padding: '8px 10px', fontWeight: 800, color: '#0f172a', fontSize: '9.5pt' }}>
                  Total Invoice Value:
                </td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 800, color: accentColor, fontSize: '11pt' }}>
                  ₹ {fmt(data.grand_total)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Terms & Statutory Declaration */}
      <div className="avoid-page-break" style={{ fontSize: '7.5pt', color: '#475569', borderTop: '1px solid #cbd5e1', paddingTop: '8px', marginBottom: '8px', lineHeight: '1.4' }}>
        <strong>Declaration:</strong> Certified that the particulars given above are true and correct and the amount indicated represents the price actually charged and there is no flow of additional consideration directly or indirectly from the buyer.
      </div>

      {/* 7. Footer Component (Bank Details, Signatures & Disclaimer) */}
      <DocumentFooter data={data} preparedBy={data.prepared_by} />
    </div>
  )
}
