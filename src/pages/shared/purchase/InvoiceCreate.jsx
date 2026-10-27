// pages/shared/purchase/InvoiceCreate.jsx
import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import { ModuleEyebrow, Page } from '../../../components/erp/ErpUI'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  check: 'M20 6L9 17l-5-5',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  x: 'M18 6L6 18M6 6l12 12',
}

const card = {
  background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 14,
  padding: '24px', boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
}

const btnPrimary = {
  background: PRIMARY, color: '#fff', border: 'none', padding: '10px 22px', borderRadius: 9,
  fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

const btnOutline = {
  border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151', padding: '9px 18px',
  borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: FONT,
  display: 'inline-flex', alignItems: 'center', gap: 7,
}

export default function InvoiceCreate({ role = 'employee', onClose = null, onSuccess = null }) {

  const navigate = useNavigate()

  const [vendors, setVendors] = useState([])
  const [purchaseOrders, setPurchaseOrders] = useState([])
  const [grns, setGrns] = useState([])
  const [loadingRefs, setLoadingRefs] = useState(true)

  const [form, setForm] = useState({
    vendor: '',
    po: '',
    grn: '',
    invoice_number: '',
    invoice_date: new Date().toISOString().slice(0, 10),
    amount: '',
    tax_amount: '0',
    total_amount: '',
    due_date: '',
  })
  const [attachmentFile, setAttachmentFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  // Load reference data: vendors, POs, GRNs
  useEffect(() => {
    setLoadingRefs(true)
    Promise.all([
      api.get('/vendors/').catch(() => ({ data: [] })),
      api.get('/purchase/purchase-orders/').catch(() => ({ data: [] })),
      api.get('/purchase/grns/').catch(() => ({ data: [] })),
    ])
      .then(([vRes, poRes, grnRes]) => {
        setVendors(vRes.data?.results || vRes.data || [])
        setPurchaseOrders(poRes.data?.results || poRes.data || [])
        setGrns(grnRes.data?.results || grnRes.data || [])
      })
      .finally(() => setLoadingRefs(false))
  }, [])

  // Auto-fill when PO is selected
  const handlePOChange = (poId) => {
    const selectedPO = purchaseOrders.find(p => p.id === poId)
    if (selectedPO) {
      // Find matching GRNs for this PO
      const matchingGRN = grns.find(g => g.po === poId || g.po_id === poId)
      const baseAmt = selectedPO.subtotal || selectedPO.total_value || ''
      const taxAmt = selectedPO.tax_amount || '0'
      const totAmt = selectedPO.total_value || ''

      setForm(f => ({
        ...f,
        po: poId,
        vendor: selectedPO.vendor?.id || selectedPO.vendor || f.vendor,
        grn: matchingGRN ? matchingGRN.id : f.grn,
        amount: baseAmt ? String(baseAmt) : f.amount,
        tax_amount: taxAmt ? String(taxAmt) : f.tax_amount,
        total_amount: totAmt ? String(totAmt) : f.total_amount,
      }))
    } else {
      setForm(f => ({ ...f, po: poId }))
    }
  }

  // Auto-calculate Total Amount when Base or Tax changes
  const handleAmountChange = (amt, tax) => {
    const a = parseFloat(amt) || 0
    const t = parseFloat(tax) || 0
    const total = (a + t).toFixed(2)
    setForm(f => ({
      ...f,
      amount: amt,
      tax_amount: tax,
      total_amount: total > 0 ? total : '',
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.vendor) {
      setError('Please select a vendor.')
      return
    }
    if (!form.invoice_number.trim()) {
      setError('Vendor Invoice Number is required.')
      return
    }
    if (!form.invoice_date) {
      setError('Invoice Date is required.')
      return
    }
    if (!form.amount || parseFloat(form.amount) <= 0) {
      setError('Base amount must be greater than 0.')
      return
    }
    if (!form.total_amount || parseFloat(form.total_amount) <= 0) {
      setError('Total amount must be greater than 0.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      const fd = new FormData()
      fd.append('vendor', form.vendor)
      if (form.po) fd.append('po', form.po)
      if (form.grn) fd.append('grn', form.grn)
      fd.append('invoice_number', form.invoice_number.trim())
      fd.append('invoice_date', form.invoice_date)
      fd.append('amount', form.amount)
      fd.append('tax_amount', form.tax_amount || '0')
      fd.append('total_amount', form.total_amount)
      if (form.due_date) fd.append('due_date', form.due_date)
      if (attachmentFile) fd.append('attachment', attachmentFile)

      const res = await api.post('/purchase/vendor-invoices/', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      if (onSuccess) {
        onSuccess(res.data)
      } else if (onClose) {
        onClose()
      } else {
        navigate(`/${role}/purchase/invoices/${res.data.id}`)
      }
    } catch (err) {
      console.error('Error creating vendor invoice:', err)
      const data = err.response?.data
      let msg = 'Failed to create vendor invoice.'
      if (typeof data === 'string') msg = data
      else if (data?.detail) msg = data.detail
      else if (data?.non_field_errors) msg = data.non_field_errors.join(', ')
      else if (typeof data === 'object') {
        msg = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ')
      }
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const formContent = (
    <div>
      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '12px 16px', borderRadius: 8, marginBottom: 18, fontSize: 13.5 }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={onClose ? { background: '#fff' } : card}>

          <h3 style={{ margin: '0 0 18px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}`, paddingBottom: 10 }}>
            1. PO & GRN Association
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                Purchase Order (Optional / Recommended)
              </label>
              <select
                value={form.po}
                onChange={e => handlePOChange(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, background: '#fff' }}
              >
                <option value="">No PO Linked</option>
                {purchaseOrders.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.po_number} — {p.vendor_name || p.vendor_code || 'Vendor'} (₹{p.total_value})
                  </option>
                ))}
              </select>
              <span style={{ fontSize: 11, color: '#6b7280', marginTop: 3, display: 'block' }}>
                Selecting a PO pre-fills vendor and targets for 3-way match
              </span>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                Goods Receipt Note (GRN)
              </label>
              <select
                value={form.grn}
                onChange={e => setForm(f => ({ ...f, grn: e.target.value }))}
                style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, background: '#fff' }}
              >
                <option value="">No GRN Linked</option>
                {grns.map(g => (
                  <option key={g.id} value={g.id}>
                    {g.grn_number} — {g.po_number ? `(PO: ${g.po_number})` : ''} [{g.status}]
                  </option>
                ))}
              </select>
              <span style={{ fontSize: 11, color: '#6b7280', marginTop: 3, display: 'block' }}>
                Used to verify accepted receipt quantities against the invoice
              </span>
            </div>
          </div>

          <h3 style={{ margin: '20px 0 18px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}`, paddingBottom: 10 }}>
            2. Vendor & Invoice Details
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                Vendor *
              </label>
              <select
                value={form.vendor}
                onChange={e => setForm(f => ({ ...f, vendor: e.target.value }))}
                required
                style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, background: '#fff' }}
              >
                <option value="">Select Vendor</option>
                {vendors.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.vendor_code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                Vendor's Invoice Number *
              </label>
              <input
                type="text"
                value={form.invoice_number}
                onChange={e => setForm(f => ({ ...f, invoice_number: e.target.value }))}
                placeholder="e.g. INV-2026-8812"
                required
                style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                Invoice Date *
              </label>
              <input
                type="date"
                value={form.invoice_date}
                onChange={e => setForm(f => ({ ...f, invoice_date: e.target.value }))}
                required
                style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                Payment Due Date (Optional)
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))}
                style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, boxSizing: 'border-box' }}
              />
              <span style={{ fontSize: 11, color: '#6b7280', marginTop: 3, display: 'block' }}>
                If left blank, auto-calculated from vendor credit days
              </span>
            </div>
          </div>

          <h3 style={{ margin: '20px 0 18px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}`, paddingBottom: 10 }}>
            3. Financial Values
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                Base Amount (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={form.amount}
                onChange={e => handleAmountChange(e.target.value, form.tax_amount)}
                required
                style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                Tax Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={form.tax_amount}
                onChange={e => handleAmountChange(form.amount, e.target.value)}
                style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                Total Invoice Amount (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={form.total_amount}
                onChange={e => setForm(f => ({ ...f, total_amount: e.target.value }))}
                required
                style={{ width: '100%', padding: '10px 12px', border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, fontWeight: 700, fontFamily: FONT, color: PRIMARY, boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <h3 style={{ margin: '20px 0 18px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}`, paddingBottom: 10 }}>
            4. Invoice Document Attachment
          </h3>

          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5 }}>
              Upload Scanned Invoice (PDF / Image)
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={e => setAttachmentFile(e.target.files[0] || null)}
              style={{ width: '100%', padding: '8px 12px', border: `1.5px dashed ${BORDER}`, borderRadius: 8, fontSize: 13, fontFamily: FONT, background: '#f8fafc', boxSizing: 'border-box' }}
            />
          </div>

          {/* Form Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 16, borderTop: `1px solid ${BORDER}` }}>
            <button
              type="button"
              className="btn-outline"
              style={btnOutline}
              onClick={() => (onClose ? onClose() : navigate(`/${role}/purchase/invoices`))}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              style={btnPrimary}
              disabled={submitting}
            >
              <Icon d={ic.check} size={15} color="#fff" />
              {submitting ? 'Saving Invoice...' : 'Save & Run 3-Way Match'}
            </button>
          </div>
        </form>
    </div>
  )

  if (onClose) {
    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}>
        <div style={{
          background: '#fff',
          borderRadius: 16,
          width: '100%',
          maxWidth: 920,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          fontFamily: FONT,
        }}>
          {/* Header */}
          <div style={{
            padding: '18px 24px',
            borderBottom: `1px solid ${BORDER}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc',
            flexShrink: 0,
          }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: PRIMARY }}>Record Vendor Invoice</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                Enter billed amounts and match with PO and GRN for 3-way reconciliation
              </p>
            </div>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#64748b',
                padding: 6,
                display: 'flex',
                borderRadius: 6,
              }}
            >
              <Icon d={ic.x} size={20} />
            </button>
          </div>

          {/* Body */}
          <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
            {formContent}
          </div>
        </div>
      </div>
    )
  }

  return (
    <Page>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        {/* Back and Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
          <button
            className="btn-outline"
            style={{ ...btnOutline, padding: '8px 12px' }}
            onClick={() => navigate(`/${role}/purchase/invoices`)}
          >
            <Icon d={ic.arrowLeft} size={15} /> Back
          </button>
          <div>
            <div style={{ minWidth: 0 }}><ModuleEyebrow /><h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: PRIMARY }}>Record Vendor Invoice</h1></div>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#64748b' }}>
              Enter billed amounts and match with PO and GRN for 3-way reconciliation
            </p>
          </div>
        </div>

        {formContent}
      </div>
    </Page>
  )
}

