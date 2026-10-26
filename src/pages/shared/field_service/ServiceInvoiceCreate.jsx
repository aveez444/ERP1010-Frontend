// src/pages/shared/field_service/ServiceInvoiceCreate.jsx
import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../../api/axios'
import CustomerSearchSelect from './CustomerSearchSelect'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
} from './fieldServiceConstants'

export default function ServiceInvoiceCreate({ role = 'manager' }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const basePath = `/${role}/field-service`

  const soaId = searchParams.get('soa_id')
  const contractId = searchParams.get('contract_id')
  const visitId = searchParams.get('visit_id')

  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Header & Source
  const [customer, setCustomer] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [serviceOa, setServiceOa] = useState(soaId || '')
  const [soaNumber, setSoaNumber] = useState('')
  const [serviceContract, setServiceContract] = useState(contractId || '')
  const [contractNumber, setContractNumber] = useState('')
  const [serviceVisit, setServiceVisit] = useState(visitId || '')
  const [visitNumber, setVisitNumber] = useState('')
  const [serviceTicket, setServiceTicket] = useState('')

  const [invoiceType, setInvoiceType] = useState('SOA_BILLING')
  const [poNumber, setPoNumber] = useState('')
  const [poDate, setPoDate] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0])
  const [paymentDueDate, setPaymentDueDate] = useState('')

  // Addresses
  const [billTo, setBillTo] = useState({
    company_name: '',
    address: '',
    city: '',
    state: '',
    gstin: '',
  })
  const [shipTo, setShipTo] = useState({
    company_name: '',
    address: '',
    city: '',
    state: '',
    gstin: '',
  })
  const [placeOfSupply, setPlaceOfSupply] = useState('')
  const [stateCode, setStateCode] = useState('')

  // Contact
  const [contactName, setContactName] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [contactEmail, setContactEmail] = useState('')

  // Line items
  const [lineItems, setLineItems] = useState([
    {
      line_type: 'SERVICE',
      service_type: 'AMC',
      item_name: 'Annual Maintenance Contract Service',
      description: '',
      sac_code: '9987',
      hsn_code: '',
      quantity: 1,
      unit: 'LOT',
      unit_price: 0,
      tax_percent: 18,
    },
  ])

  const [notes, setNotes] = useState('')
  const [paymentTerms, setPaymentTerms] = useState('Payment due within 30 days of invoice date.')

  // Check and execute pre-fill
  useEffect(() => {
    let source_type = ''
    let source_id = ''

    if (soaId) {
      source_type = 'SOA'
      source_id = soaId
      setInvoiceType('SOA_BILLING')
    } else if (contractId) {
      source_type = 'CONTRACT'
      source_id = contractId
      setInvoiceType('CONTRACT_AMC')
    } else if (visitId) {
      source_type = 'VISIT'
      source_id = visitId
      setInvoiceType('VISIT_COMPLETION')
    }

    if (source_type && source_id) {
      loadPrefill(source_type, source_id)
    }
  }, [soaId, contractId, visitId])

  const loadPrefill = async (source_type, source_id) => {
    setLoading(true)
    try {
      const res = await api.get('/field-service/invoices/prefill/', {
        params: { source_type, source_id },
      })
      const d = res.data
      if (d.customer) setCustomer(d.customer)
      if (d.customer_name) setCustomerName(d.customer_name)
      if (d.service_oa) setServiceOa(d.service_oa)
      if (d.soa_number) setSoaNumber(d.soa_number)
      if (d.service_contract) setServiceContract(d.service_contract)
      if (d.contract_number) setContractNumber(d.contract_number)
      if (d.service_visit) setServiceVisit(d.service_visit)
      if (d.visit_number) setVisitNumber(d.visit_number)
      if (d.service_ticket) setServiceTicket(d.service_ticket)
      if (d.invoice_type) setInvoiceType(d.invoice_type)
      if (d.po_number) setPoNumber(d.po_number)
      if (d.po_date) setPoDate(d.po_date)
      if (d.bill_to) {
        setBillTo({
          company_name: d.bill_to.company_name || '',
          address: d.bill_to.address || '',
          city: d.bill_to.city || '',
          state: d.bill_to.state || '',
          gstin: d.bill_to.gstin || d.bill_to.gst_number || '',
        })
      }
      if (d.ship_to) {
        setShipTo({
          company_name: d.ship_to.company_name || '',
          address: d.ship_to.address || '',
          city: d.ship_to.city || '',
          state: d.ship_to.state || '',
          gstin: d.ship_to.gstin || d.ship_to.gst_number || '',
        })
      }
      if (d.state_code) setStateCode(d.state_code)
      if (d.place_of_supply) setPlaceOfSupply(d.place_of_supply)
      if (d.contact_name) setContactName(d.contact_name)
      if (d.contact_phone) setContactPhone(d.contact_phone)
      if (d.contact_email) setContactEmail(d.contact_email)

      if (d.line_items && d.line_items.length > 0) {
        setLineItems(
          d.line_items.map(li => ({
            ...li,
            quantity: parseFloat(li.quantity) || 1,
            unit_price: parseFloat(li.unit_price) || 0,
            tax_percent: parseFloat(li.tax_percent) || 18,
          }))
        )
      }
    } catch (err) {
      console.error('Error prefilling service invoice:', err)
      const msg = err.response?.data?.detail || err.response?.data?.message || err.message || 'Could not prefill invoice details from source.'
      alert(`Could not prefill invoice details: ${msg}`)
    } finally {
      setLoading(false)
    }
  }

  // Handle Customer Selection
  const handleCustomerChange = (custId, custObj) => {
    setCustomer(custId)
    if (custObj) {
      setCustomerName(custObj.company_name || '')
      const poc = custObj.pocs?.[0]
      const billingAddr = custObj.addresses?.find(a => a.address_type === 'BILLING') || custObj.addresses?.[0]
      const shippingAddr = custObj.addresses?.find(a => a.address_type === 'SHIPPING') || billingAddr

      setContactName(custObj.contact_person || poc?.name || '')
      setContactPhone(custObj.phone || custObj.telephone_primary || poc?.phone || '')
      setContactEmail(custObj.email || poc?.email || '')
      setPlaceOfSupply(billingAddr?.city || custObj.city || '')
      setStateCode(billingAddr?.state || custObj.state || '')

      const addr = {
        company_name: custObj.company_name || '',
        address: billingAddr?.address_line || custObj.address || '',
        city: billingAddr?.city || custObj.city || '',
        state: billingAddr?.state || custObj.state || '',
        gstin: custObj.gst_number || custObj.gstin || '',
      }
      setBillTo(addr)

      const ship = {
        company_name: custObj.company_name || '',
        address: shippingAddr?.address_line || billingAddr?.address_line || custObj.address || '',
        city: shippingAddr?.city || billingAddr?.city || custObj.city || '',
        state: shippingAddr?.state || billingAddr?.state || custObj.state || '',
        gstin: custObj.gst_number || custObj.gstin || '',
      }
      setShipTo(ship)
    }
  }

  // Line item handlers
  const handleLineChange = (index, field, value) => {
    setLineItems(prev => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  const addLine = (line_type = 'SERVICE') => {
    setLineItems(prev => [
      ...prev,
      {
        line_type,
        service_type: line_type === 'SERVICE' ? 'AMC' : '',
        item_name: line_type === 'SERVICE' ? 'Engineering Service' : 'Spare Part',
        description: '',
        sac_code: line_type === 'SERVICE' ? '9987' : '',
        hsn_code: line_type === 'SERVICE' ? '' : '8421',
        quantity: 1,
        unit: line_type === 'SERVICE' ? 'DAYS' : 'NOS',
        unit_price: 0,
        tax_percent: 18,
      },
    ])
  }

  const removeLine = index => {
    if (lineItems.length === 1) {
      alert('Invoice must have at least one line item.')
      return
    }
    setLineItems(prev => prev.filter((_, i) => i !== index))
  }

  // Calculate totals
  const taxableAmount = lineItems.reduce((acc, li) => {
    const q = parseFloat(li.quantity) || 0
    const p = parseFloat(li.unit_price) || 0
    return acc + q * p
  }, 0)

  const taxAmount = lineItems.reduce((acc, li) => {
    const q = parseFloat(li.quantity) || 0
    const p = parseFloat(li.unit_price) || 0
    const t = parseFloat(li.tax_percent) || 0
    return acc + (q * p * t) / 100
  }, 0)

  const rawGrandTotal = taxableAmount + taxAmount
  const grandTotal = Math.round(rawGrandTotal)
  const roundOff = (grandTotal - rawGrandTotal).toFixed(2)

  // Submit Handler
  const handleSubmit = async (shouldConfirm = false) => {
    if (!customer) {
      alert('Please select a customer for this invoice.')
      return
    }

    if (lineItems.length === 0) {
      alert('Please add at least one line item.')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        customer,
        service_oa: serviceOa || undefined,
        service_contract: serviceContract || undefined,
        service_ticket: serviceTicket || undefined,
        service_visit: serviceVisit || undefined,
        invoice_type: invoiceType,
        po_number: poNumber,
        po_date: poDate || undefined,
        invoice_date: invoiceDate,
        payment_due_date: paymentDueDate || undefined,
        bill_to: billTo,
        ship_to: shipTo,
        place_of_supply: placeOfSupply,
        state_code: stateCode,
        contact_name: contactName,
        contact_phone: contactPhone,
        contact_email: contactEmail,
        notes,
        payment_terms: paymentTerms,
        line_items: lineItems.map(li => ({
          service_oa_line_item: li.service_oa_line_item || undefined,
          service_contract: li.service_contract || undefined,
          line_type: li.line_type,
          service_type: li.service_type || '',
          item_name: li.item_name,
          description: li.description || '',
          sac_code: li.sac_code || '',
          hsn_code: li.hsn_code || '',
          quantity: parseFloat(li.quantity) || 1,
          unit: li.unit || 'NOS',
          unit_price: parseFloat(li.unit_price) || 0,
          tax_percent: parseFloat(li.tax_percent) || 18,
        })),
      }

      const res = await api.post('/field-service/invoices/', payload)
      const createdInvoice = res.data

      if (shouldConfirm && createdInvoice.id) {
        await api.post(`/field-service/invoices/${createdInvoice.id}/confirm/`)
      }

      navigate(`${basePath}/invoices/${createdInvoice.id}`)
    } catch (err) {
      console.error('Error creating service invoice:', err)
      let msg = 'Failed to create service invoice.'
      if (err.response?.data) {
        if (typeof err.response.data === 'string') {
          msg = err.response.data
        } else if (err.response.data.detail) {
          msg = err.response.data.detail
        } else if (err.response.data.message) {
          msg = err.response.data.message
        } else {
          msg = Object.entries(err.response.data)
            .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : JSON.stringify(errors)}`)
            .join('\n')
        }
      }
      alert(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ fontFamily: FONT, color: '#1e293b', maxWidth: 1100, margin: '0 auto', paddingBottom: 60 }}>
      {/* Top Breadcrumb & Title */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            onClick={() => navigate(`${basePath}/invoices`)}
            title="Back to Service Invoices"
            style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              border: '1.5px solid #e5e7eb',
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
              transition: 'all 0.15s',
              flexShrink: 0,
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = '#cbd5e1'
              e.currentTarget.style.background = '#f8fafc'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = '#e5e7eb'
              e.currentTarget.style.background = '#fff'
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: PRIMARY, margin: 0 }}>
              Generate Service Invoice
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
              Raise a GST Tax Invoice against an approved Service OA, AMC Contract, or Field Engineering Visit.
            </p>
          </div>
        </div>

        {/* Source badge if prefilled */}
        {(soaNumber || contractNumber || visitNumber) && (
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '8px 14px', fontSize: 12.5, color: '#1e40af' }}>
            <strong>Prefilled from:</strong> {soaNumber ? `SOA #${soaNumber}` : contractNumber ? `Contract #${contractNumber}` : `Visit #${visitNumber}`}
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>Loading source details...</div>
      ) : (
        <form onSubmit={e => { e.preventDefault(); handleSubmit(false); }}>
          {/* Card 1: Invoice Header & Source */}
          <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: 24, marginBottom: 20, boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}`, paddingBottom: 10 }}>
              1. Customer & Invoice Reference
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <CustomerSearchSelect
                  value={customer}
                  onChange={handleCustomerChange}
                  label="Customer *"
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                  Invoice Type *
                </label>
                <select
                  value={invoiceType}
                  onChange={e => setInvoiceType(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${BORDER}`, fontSize: 13, fontFamily: FONT, background: '#fff' }}
                >
                  <option value="SOA_BILLING">Service OA Billing (Milestone / Full)</option>
                  <option value="CONTRACT_AMC">Contract / AMC Periodic Installment</option>
                  <option value="VISIT_COMPLETION">Visit Completion & Spares Consumed</option>
                  <option value="ADHOC_SERVICE">Ad-hoc Standalone Service</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                  Invoice Date *
                </label>
                <input
                  type="date"
                  required
                  value={invoiceDate}
                  onChange={e => setInvoiceDate(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${BORDER}`, fontSize: 13, fontFamily: FONT }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                  Payment Due Date
                </label>
                <input
                  type="date"
                  value={paymentDueDate}
                  onChange={e => setPaymentDueDate(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${BORDER}`, fontSize: 13, fontFamily: FONT }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                  PO Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. PO-8849-REV"
                  value={poNumber}
                  onChange={e => setPoNumber(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${BORDER}`, fontSize: 13, fontFamily: FONT }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 6 }}>
                  PO Date
                </label>
                <input
                  type="date"
                  value={poDate}
                  onChange={e => setPoDate(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1.5px solid ${BORDER}`, fontSize: 13, fontFamily: FONT }}
                />
              </div>
            </div>
          </div>

          {/* Card 2: Line Items & Pricing */}
          <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: 24, marginBottom: 20, boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: `1px solid ${BORDER}`, paddingBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: PRIMARY }}>
                2. Service & Spare Line Items
              </h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => addLine('SERVICE')}
                  style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  + Add Service Row
                </button>
                <button
                  type="button"
                  onClick={() => addLine('PRODUCT_SPARE')}
                  style={{ background: '#f8fafc', color: '#475569', border: `1px solid ${BORDER}`, padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  + Add Spare Row
                </button>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: `1px solid ${BORDER}`, textAlign: 'left' }}>
                    <th style={{ padding: '8px 10px', width: '30%' }}>Item / Service Description *</th>
                    <th style={{ padding: '8px 10px', width: '10%' }}>Type</th>
                    <th style={{ padding: '8px 10px', width: '12%' }}>SAC / HSN</th>
                    <th style={{ padding: '8px 10px', width: '10%' }}>Qty</th>
                    <th style={{ padding: '8px 10px', width: '10%' }}>Unit</th>
                    <th style={{ padding: '8px 10px', width: '14%', textAlign: 'right' }}>Rate (₹) *</th>
                    <th style={{ padding: '8px 10px', width: '8%', textAlign: 'right' }}>GST %</th>
                    <th style={{ padding: '8px 10px', width: '14%', textAlign: 'right' }}>Total (₹)</th>
                    <th style={{ padding: '8px 6px', width: '2%', textAlign: 'center' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {lineItems.map((li, idx) => {
                    const lineBase = (parseFloat(li.quantity) || 0) * (parseFloat(li.unit_price) || 0)
                    const lineTax = (lineBase * (parseFloat(li.tax_percent) || 0)) / 100
                    const totalWithTax = lineBase + lineTax

                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '8px 10px' }}>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Annual Maintenance Contract"
                            value={li.item_name}
                            onChange={e => handleLineChange(idx, 'item_name', e.target.value)}
                            style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12.5 }}
                          />
                        </td>

                        <td style={{ padding: '8px 10px' }}>
                          <select
                            value={li.line_type}
                            onChange={e => {
                              const t = e.target.value
                              handleLineChange(idx, 'line_type', t)
                              if (t === 'SERVICE' && !li.sac_code) handleLineChange(idx, 'sac_code', '9987')
                              if (t === 'PRODUCT_SPARE' && !li.hsn_code) handleLineChange(idx, 'hsn_code', '8421')
                            }}
                            style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12 }}
                          >
                            <option value="SERVICE">Service</option>
                            <option value="PRODUCT_SPARE">Spare</option>
                          </select>
                        </td>

                        <td style={{ padding: '8px 10px' }}>
                          {li.line_type === 'SERVICE' ? (
                            <input
                              type="text"
                              placeholder="SAC (9987)"
                              value={li.sac_code}
                              onChange={e => handleLineChange(idx, 'sac_code', e.target.value)}
                              style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12 }}
                            />
                          ) : (
                            <input
                              type="text"
                              placeholder="HSN (8421)"
                              value={li.hsn_code}
                              onChange={e => handleLineChange(idx, 'hsn_code', e.target.value)}
                              style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12 }}
                            />
                          )}
                        </td>

                        <td style={{ padding: '8px 10px' }}>
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            required
                            value={li.quantity}
                            onChange={e => handleLineChange(idx, 'quantity', e.target.value)}
                            style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12.5 }}
                          />
                        </td>

                        <td style={{ padding: '8px 10px' }}>
                          <input
                            type="text"
                            value={li.unit}
                            onChange={e => handleLineChange(idx, 'unit', e.target.value)}
                            style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12 }}
                          />
                        </td>

                        <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            required
                            value={li.unit_price}
                            onChange={e => handleLineChange(idx, 'unit_price', e.target.value)}
                            style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12.5, textAlign: 'right' }}
                          />
                        </td>

                        <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                          <select
                            value={li.tax_percent}
                            onChange={e => handleLineChange(idx, 'tax_percent', e.target.value)}
                            style={{ width: '100%', padding: '6px 4px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12, textAlign: 'right' }}
                          >
                            <option value="18">18%</option>
                            <option value="12">12%</option>
                            <option value="5">5%</option>
                            <option value="0">0%</option>
                          </select>
                        </td>

                        <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: PRIMARY }}>
                          {fmtAmt(totalWithTax)}
                        </td>

                        <td style={{ padding: '8px 6px', textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 16 }}
                            title="Remove line"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Subtotal & Tax Breakup Box */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <div style={{ width: 320, background: '#f8fafc', borderRadius: 8, padding: '14px 18px', border: `1px solid ${BORDER}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span style={{ color: '#64748b' }}>Taxable Amount:</span>
                  <span style={{ fontWeight: 600 }}>{fmtAmt(taxableAmount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span style={{ color: '#64748b' }}>GST (CGST/SGST/IGST):</span>
                  <span style={{ fontWeight: 600 }}>{fmtAmt(taxAmount)}</span>
                </div>
                {parseFloat(roundOff) !== 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#64748b', marginBottom: 6 }}>
                    <span>Round Off:</span>
                    <span>{roundOff > 0 ? `+${roundOff}` : roundOff}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800, color: PRIMARY, borderTop: `1px solid ${BORDER}`, paddingTop: 8, marginTop: 4 }}>
                  <span>Grand Total:</span>
                  <span>{fmtAmt(grandTotal)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Address Snapshots & Notes */}
          <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${BORDER}`, padding: 24, marginBottom: 24, boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}`, paddingBottom: 10 }}>
              3. Address Snapshots & Payment Terms
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 18 }}>
              {/* Bill To */}
              <div style={{ border: `1px solid ${BORDER}`, borderRadius: 8, padding: 14 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: PRIMARY, marginBottom: 8 }}>Bill To (Customer)</div>
                <input
                  type="text"
                  placeholder="Billing Company Name"
                  value={billTo.company_name}
                  onChange={e => setBillTo({ ...billTo, company_name: e.target.value })}
                  style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12.5, marginBottom: 6 }}
                />
                <textarea
                  rows={2}
                  placeholder="Billing Address line"
                  value={billTo.address}
                  onChange={e => setBillTo({ ...billTo, address: e.target.value })}
                  style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12.5, marginBottom: 6 }}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <input
                    type="text"
                    placeholder="City"
                    value={billTo.city}
                    onChange={e => setBillTo({ ...billTo, city: e.target.value })}
                    style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12 }}
                  />
                  <input
                    type="text"
                    placeholder="GSTIN"
                    value={billTo.gstin}
                    onChange={e => setBillTo({ ...billTo, gstin: e.target.value })}
                    style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12 }}
                  />
                </div>
              </div>

              {/* Ship To */}
              <div style={{ border: `1px solid ${BORDER}`, borderRadius: 8, padding: 14 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: PRIMARY, marginBottom: 8 }}>Ship / Site Location</div>
                <input
                  type="text"
                  placeholder="Site / Plant Name"
                  value={shipTo.company_name}
                  onChange={e => setShipTo({ ...shipTo, company_name: e.target.value })}
                  style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12.5, marginBottom: 6 }}
                />
                <textarea
                  rows={2}
                  placeholder="Site Address line"
                  value={shipTo.address}
                  onChange={e => setShipTo({ ...shipTo, address: e.target.value })}
                  style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12.5, marginBottom: 6 }}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <input
                    type="text"
                    placeholder="City / Region"
                    value={shipTo.city}
                    onChange={e => setShipTo({ ...shipTo, city: e.target.value })}
                    style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12 }}
                  />
                  <input
                    type="text"
                    placeholder="State / Code"
                    value={stateCode}
                    onChange={e => setStateCode(e.target.value)}
                    style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12 }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Payment Terms
                </label>
                <textarea
                  rows={2}
                  value={paymentTerms}
                  onChange={e => setPaymentTerms(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12.5, fontFamily: FONT }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Internal / Delivery Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Invoiced as per quarterly SLA visit schedule"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 12.5, fontFamily: FONT }}
                />
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              onClick={() => navigate(`${basePath}/invoices`)}
              style={{ background: '#fff', border: `1.5px solid ${BORDER}`, color: '#475569', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              style={{ background: '#f8fafc', border: `1.5px solid ${BORDER}`, color: PRIMARY, padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
            >
              Save as Draft
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit(true)}
              style={{ background: PRIMARY, color: '#fff', border: 'none', padding: '10px 24px', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 8px rgba(18,44,65,0.2)' }}
            >
              {submitting ? 'Generating...' : 'Save & Confirm Invoice →'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
