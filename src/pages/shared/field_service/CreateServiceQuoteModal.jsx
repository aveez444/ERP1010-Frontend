// src/pages/shared/field_service/CreateServiceQuoteModal.jsx
import React, { useState, useRef, useEffect } from 'react'
import api from '../../../api/axios'
import {
  PRIMARY,
  BORDER,
  FONT,
  fmtAmt,
  SERVICE_TYPES,
} from './fieldServiceConstants'

// ── Shared styles matching Sales & Marketing ──────────────────────────────────
const inputStyle = {
  border: '1px solid #d1d5db',
  borderRadius: 6,
  padding: '11px 14px',
  fontSize: '13px',
  fontFamily: FONT,
  color: '#232323',
  outline: 'none',
  background: '#fff',
  width: '100%',
  boxSizing: 'border-box',
}

const readonlyStyle = {
  ...inputStyle,
  background: '#f9fafb',
  color: '#6b7280',
  cursor: 'default',
}

const selectStyle = {
  ...inputStyle,
  appearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 12px center',
  paddingRight: 32,
  cursor: 'pointer',
}

const inputBase = {
  border: '1px solid #d1d5db',
  borderRadius: 7,
  padding: '11px 14px',
  fontSize: '13px',
  fontFamily: FONT,
  color: '#232323',
  outline: 'none',
  background: '#fff',
  width: '100%',
  boxSizing: 'border-box',
  height: '42px',
}

const sectionTitle = {
  fontSize: '15px',
  fontWeight: 700,
  color: PRIMARY,
  fontFamily: FONT,
  marginBottom: 14,
}

const primaryBtn = {
  background: PRIMARY,
  color: '#fff',
  border: 'none',
  borderRadius: 7,
  padding: '10px 22px',
  fontSize: '13px',
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: FONT,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 7,
  transition: 'background 0.15s',
  boxShadow: '0 2px 6px rgba(18,44,65,0.2)',
}

const outlineBtn = {
  background: '#fff',
  color: PRIMARY,
  border: '1.5px solid #d1d5db',
  borderRadius: 7,
  padding: '9px 18px',
  fontSize: '13px',
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: FONT,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  transition: 'all 0.15s',
}

// Floating label wrapper — white bg for editable, gray bg for readonly
function FL({ label, children, gray }) {
  return (
    <div style={{ position: 'relative' }}>
      <span
        style={{
          position: 'absolute',
          top: -9,
          left: 10,
          background: gray ? '#f9fafb' : '#fff',
          padding: '0 4px',
          fontSize: '11px',
          color: '#6b7280',
          fontFamily: FONT,
          zIndex: 1,
          pointerEvents: 'none',
        }}
      >
        {label}
      </span>
      {children}
    </div>
  )
}

function Icon({ d, size = 16, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
      <path d={d} />
    </svg>
  )
}

// ── Commercial Terms clause options ──────────────────────────────────────────
const CLAUSE_OPTIONS = {
  price_basis: ['Ex Works Pune', 'FOR Site', "FOR Customer's Works/Godown", 'FOB Mumbai Port'],
  packing_forwarding: ['Extra', 'Standard Packing included in above price.', 'Fumigation & Seaworthy packing Included'],
  freight: [
    'To be arranged by Customer',
    "Extra as Applicable to Customer's account",
    'To be paid and recovered from Customer',
    'Included in above price',
  ],
  insurance: [
    'Shall have to be arranged by Customer',
    "Extra as Applicable, to Customer's account.",
    'Included in above price',
  ],
  gst_terms: ['Not Applicable', 'Extra as applicable to Customer account.'],
  drawing_approval: [
    'As this is Standard Service – Drawing Approval / Manufacturing Clearance Not Applicable.',
    'Applicable'
  ],
  delivery_basis: [
    'Receipt of technically and commercially clear Purchase order',
    'Receipt of Advance',
    'Receipt of Advance & Site Readiness Confirmation',
  ],
  inspection: [
    'Not Applicable',
    'Against submission of Service & Test Reports',
    'Joint Inspection with Customer Representative on site',
    "Inspection as per Standard Service QAP",
  ],
  erection_guidelines: ['Not Applicable', '1 visit for 2 days is included in above price.'],
  commissioning_support: [
    'Not Applicable',
    'Shall be provided to your Site team - 1 Visit for Total 2 Days.',
  ],
}

const DEFAULT_WARRANTY = `The service and workmanship shall be warranted for a period of 6 months from the date of completion of service or 12 months from invoice date whichever is earlier.
Replacement spares supplied under this quotation carry standard manufacturer warranty against manufacturing defects.
Damage resulting from mishandling, unauthorized tampering, improper operating conditions, power fluctuations, or chemical attacks are not covered under warranty.`

const DEFAULT_TECHNICAL_SPEC = `The service execution shall be performed strictly in accordance with Steam Equipments Limited's standard operating procedures and technical scope recorded in this quotation.`

const PAYMENT_MILESTONE_OPTIONS = [
  { value: 'with_po', label: 'Payment along with Purchase Order' },
  { value: 'advance_mobilization', label: '10% Advance against Mobilization' },
  { value: 'against_dispatch', label: 'Payment against Proforma Invoice prior to dispatch of spares' },
  { value: 'on_completion', label: '100% Payment against Invoice upon completion of site service' },
  { value: 'credit_days', label: 'Payment with Applicable Taxes within _______ Days from Invoice date.' },
  { value: 'letter_of_credit', label: 'Payment through Irrevocable Letter of Credit.' },
  { value: 'custom', label: 'Editable' },
]

function MilestoneDropdown({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const standardOption = PAYMENT_MILESTONE_OPTIONS.find(o => o.value === value.option)
  const isCustom = value.option === 'custom'
  const displayText = isCustom ? (value.label ?? '') : (standardOption ? standardOption.label : '')

  return (
    <div ref={containerRef} style={{ position: 'relative', flex: 1.5 }}>
      <span style={{
        position: 'absolute', top: -8, left: 10,
        background: '#fff', padding: '0 4px', fontSize: 10.5,
        fontWeight: 600, color: '#7a8899', fontFamily: FONT,
        zIndex: 10, whiteSpace: 'nowrap',
      }}>
        Milestone
      </span>
      <div style={{ display: 'flex', width: '100%', alignItems: 'stretch' }}>
        <input
          type="text"
          value={displayText}
          onChange={e => onChange({ option: 'custom', label: e.target.value })}
          placeholder="Select or type milestone..."
          style={{ ...inputBase, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRight: 'none', flex: 1 }}
        />
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          style={{
            background: PRIMARY, border: `1px solid ${PRIMARY}`,
            borderTopRightRadius: 7, borderBottomRightRadius: 7,
            width: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', flexShrink: 0, outline: 'none', padding: 0,
          }}
        >
          <Icon d={isOpen ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'} size={14} color="#fff" />
        </button>
      </div>

      {isOpen && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0,
          marginTop: 4, background: '#fff', border: '1px solid #dde3ea',
          borderRadius: 7, boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 100, maxHeight: 200, overflowY: 'auto',
        }}>
          {PAYMENT_MILESTONE_OPTIONS.map(o => (
            <div
              key={o.value}
              onClick={() => {
                if (o.value === 'custom') {
                  onChange({ option: 'custom', label: '' })
                } else {
                  onChange({ option: o.value, label: '' })
                }
                setIsOpen(false)
              }}
              style={{
                padding: '9px 13px', fontSize: 13, fontFamily: FONT,
                color: '#1a2332', cursor: 'pointer',
                background: value.option === o.value ? '#f1f5f9' : '#fff',
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f8fafc')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = value.option === o.value ? '#f1f5f9' : '#fff')}
            >
              {o.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const SPECIAL_NOTE_OPTIONS = [
  { value: 'nil', label: 'Nil' },
  { value: 'abg', label: 'We shall submit Advance Bank Guarantee.' },
  { value: 'indemnity', label: 'We shall submit Directors Indemnity Bond for ___% Basic PO Value.' },
  { value: 'pbg', label: 'We shall submit Performance Bank Guarantee for ___ % Basic PO Value.' },
  { value: 'custom', label: 'Editable' },
]

function SpecialNoteDropdown({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const standardOption = SPECIAL_NOTE_OPTIONS.find(o => o.value === value.option)
  const isCustom = value.option === 'custom'
  const displayText = isCustom ? (value.label ?? '') : (standardOption ? standardOption.label : '')

  return (
    <div ref={containerRef} style={{ position: 'relative', flex: 1.5 }}>
      <span style={{
        position: 'absolute', top: -8, left: 10,
        background: '#fff', padding: '0 4px', fontSize: 10.5,
        fontWeight: 600, color: '#7a8899', fontFamily: FONT,
        zIndex: 10, whiteSpace: 'nowrap',
      }}>
        Special Note
      </span>
      <div style={{ display: 'flex', width: '100%', alignItems: 'stretch' }}>
        <input
          type="text"
          value={displayText}
          onChange={e => onChange({ option: 'custom', label: e.target.value })}
          placeholder="Select or type special note..."
          style={{ ...inputBase, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRight: 'none', flex: 1 }}
        />
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          style={{
            background: PRIMARY, border: `1px solid ${PRIMARY}`,
            borderTopRightRadius: 7, borderBottomRightRadius: 7,
            width: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', flexShrink: 0, outline: 'none', padding: 0,
          }}
        >
          <Icon d={isOpen ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'} size={14} color="#fff" />
        </button>
      </div>

      {isOpen && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0,
          marginTop: 4, background: '#fff', border: '1px solid #dde3ea',
          borderRadius: 7, boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 100, maxHeight: 200, overflowY: 'auto',
        }}>
          {SPECIAL_NOTE_OPTIONS.map(o => (
            <div
              key={o.value}
              onClick={() => {
                if (o.value === 'custom') {
                  onChange({ option: 'custom', label: '' })
                } else {
                  onChange({ option: o.value, label: '' })
                }
                setIsOpen(false)
              }}
              style={{
                padding: '9px 13px', fontSize: 13, fontFamily: FONT,
                color: '#1a2332', cursor: 'pointer',
                background: value.option === o.value ? '#f1f5f9' : '#fff',
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f8fafc')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = value.option === o.value ? '#f1f5f9' : '#fff')}
            >
              {o.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ClauseDropdown({ label, options, value, onChange, placeholder }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      {label && (
        <span style={{
          position: 'absolute', top: -8, left: 10,
          background: '#fff', padding: '0 4px', fontSize: 10.5,
          fontWeight: 600, color: '#7a8899', fontFamily: FONT,
          zIndex: 10, whiteSpace: 'nowrap',
        }}>
          {label}
        </span>
      )}
      <div style={{ display: 'flex', width: '100%', alignItems: 'stretch' }}>
        <input
          type="text"
          value={value ?? ''}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder || 'Select or type terms...'}
          style={{
            ...inputBase,
            borderTopRightRadius: 0,
            borderBottomRightRadius: 0,
            borderRight: 'none',
            flex: 1,
          }}
        />
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          style={{
            background: PRIMARY,
            border: `1px solid ${PRIMARY}`,
            borderTopRightRadius: 7,
            borderBottomRightRadius: 7,
            width: 38,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0,
            outline: 'none',
            padding: 0,
          }}
        >
          <Icon d={isOpen ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'} size={14} color="#fff" />
        </button>
      </div>

      {isOpen && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0,
          marginTop: 4, background: '#fff', border: '1px solid #dde3ea',
          borderRadius: 7, boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 100, maxHeight: 180, overflowY: 'auto',
        }}>
          {options.map((opt, i) => (
            <div
              key={i}
              onClick={() => {
                onChange(opt)
                setIsOpen(false)
              }}
              style={{
                padding: '9px 13px', fontSize: 13, fontFamily: FONT,
                color: '#1a2332', cursor: 'pointer',
                background: value === opt ? '#f1f5f9' : '#fff',
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f8fafc')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = value === opt ? '#f1f5f9' : '#fff')}
            >
              {opt}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function numToWords(n) {
  if (!n || isNaN(n)) return ''
  const num = Math.round(Number(n))
  if (num === 0) return 'Zero'
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tensArr = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  function convert(n) {
    if (n < 20) return ones[n]
    if (n < 100) return tensArr[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '')
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convert(n % 100) : '')
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '')
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '')
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '')
  }
  return convert(num) + ' Only'
}

function formatINR(n) {
  if (!n) return '0'
  return Number(n).toLocaleString('en-IN')
}

function formatValidityDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr
  const day = date.getDate()
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  const month = months[date.getMonth()]
  const year = date.getFullYear()
  let suffix = 'th'
  if (day === 1 || day === 21 || day === 31) suffix = 'st'
  else if (day === 2 || day === 22) suffix = 'nd'
  else if (day === 3 || day === 23) suffix = 'rd'
  return `Until ${day}${suffix} ${month}, ${year}`
}

function defaultTerms() {
  return {
    price_basis: 'Ex Works Pune',
    packing_forwarding: 'Standard Packing included in above price.',
    packing_extra_percentage: '',
    freight: "Extra as Applicable to Customer's account",
    insurance: "Extra as Applicable, to Customer's account.",
    gst_terms: 'Extra as applicable to Customer account.',
    drawing_approval: 'As this is Standard Service – Drawing Approval / Manufacturing Clearance Not Applicable.',
    delivery_period_weeks: 2,
    delivery_basis: 'Receipt of technically and commercially clear Purchase order',
    inspection: 'Against submission of Service & Test Reports',
    warranty: DEFAULT_WARRANTY,
    payment_milestones: [
      { option: 'on_completion', label: '100% against Invoice on service completion', percentage: 100 }
    ],
    erection_guidelines: 'Not Applicable',
    commissioning_support: 'Not Applicable',
    commissioning_visits: '',
    commissioning_days: '',
    technical_spec_note: DEFAULT_TECHNICAL_SPEC,
    special_notes: [],
    validity: 'Valid upto 30 days from the date of this offer',
    decision_expected: 'Yet to Know',
    remarks: '',
    price_validity: '',
    price_validity_date: '',
    po_cancellation_days: 30,
    po_cancellation: 'For PO cancellation the purchaser shall be liable to pay 10% of the total PO value within 30 days from the date of Cancellation.',
    ordering_info: 'Steam Equipments Limited, No-44, Tiny Industrial Estate, Kondhwa Budruk, Pune-411048 India',
    force_majeure: `The delivery schedule shall be suitably extended if the following FORCE MAJEURE conditions affect the VENDOR/MAJOR SUBCONTRACTORS.\nAct of God.\nFires, Epidemics, Floods, Riots, Wars\nChanges in the government’s Import Policy relevant to vendor’s imported inputs.\nAny Act of Govt’s Bodies/Institutions/Law Enforcing Agencies.\nAny situation beyond the reasonable control of the vendor.`,
    cost_over_run_days: 30,
    cost_over_run: 'If the client is not able to receive the service/system within 30 days from the agreed scheduled date, prices would stand revised as per escalation guidelines.',
    country_origin_material_certs: 'Shall be charged extra if required.',
    escalation_metrics: [
      { name: '', phone: '' },
      { name: '', phone: '' },
      { name: '', phone: '' },
      { name: '', phone: '' },
    ],
  }
}

// ── Stepper Component ──────────────────────────────────────────────────────────
function StepIndicator({ step, onStepChange }) {
  const steps = [
    { n: 1, label: ['Customer', 'Details'] },
    { n: 2, label: ['Quotation', 'Details'] },
  ]

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'center', marginBottom: 24, gap: 0 }}>
      {steps.map((s, i) => {
        const done = step > s.n
        const active = step === s.n
        return (
          <div key={s.n} style={{ display: 'flex', alignItems: 'flex-start' }}>
            <div
              onClick={() => onStepChange(s.n)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
              }}
            >
              <div style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: done ? '#fff' : active ? PRIMARY : '#fff',
                border: `2px solid ${done || active ? PRIMARY : '#d1d5db'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: active ? '#fff' : done ? PRIMARY : '#9ca3af',
                fontWeight: 700,
                fontSize: '14px',
                fontFamily: FONT,
                flexShrink: 0,
                transition: 'all 0.2s ease',
              }}>
                {done
                  ? <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  : s.n}
              </div>
              <div style={{ textAlign: 'center' }}>
                {s.label.map(l => (
                  <div key={l} style={{ fontSize: '10px', fontWeight: active ? 700 : 500, color: active ? PRIMARY : '#9ca3af', fontFamily: FONT, lineHeight: 1.4 }}>
                    {l}
                  </div>
                ))}
              </div>
            </div>
            {i < steps.length - 1 && (
              <div style={{ width: 90, height: 2, background: done ? PRIMARY : '#d1d5db', margin: '18px 6px 0', flexShrink: 0 }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN MODAL COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function CreateServiceQuoteModal({ open, onClose, enquiry, onSuccess }) {
  const fileRef = useRef()
  const [step, setStep] = useState(1)
  const [activeTab, setActiveTab] = useState('service_details')
  const [submitting, setSubmitting] = useState(false)

  // Step 2 Configuration
  const [currency, setCurrency] = useState(enquiry?.currency || 'INR')
  const [exchangeRate, setExchangeRate] = useState(1)
  const [quotationType, setQuotationType] = useState('Projects')
  const [terms, setTerms] = useState(defaultTerms())
  const [files, setFiles] = useState([])
  const [lineItems, setLineItems] = useState([])

  // Line Item Add/Edit Sub-Modal
  const [showItemModal, setShowItemModal] = useState(false)
  const [editingItemIndex, setEditingItemIndex] = useState(null)
  const [itemForm, setItemForm] = useState({
    line_type: 'SERVICE',
    service_type: 'AMC',
    billing_unit: 'MANDAY',
    billing_frequency: 'ONE_TIME',
    man_days: 1.0,
    sac_code: '998719',
    part_no: '',
    hsn_code: '90279090',
    item_name: '',
    description: '',
    quantity: 1,
    unit: 'MANDAY',
    unit_price: 0,
    tax_percent: 18,
  })

  // Pre-fill initial state when opening modal
  useEffect(() => {
    if (!open || !enquiry) return
    setStep(1)
    setActiveTab('service_details')
    setCurrency(enquiry.currency || 'INR')
    setQuotationType(enquiry.service_type_display || 'Projects')
    setTerms(defaultTerms())
    setFiles([])

    // Pre-fill line items from enquiry if available
    const initialLines = []
    if (enquiry.linked_requirement) {
      const req = enquiry.linked_requirement
      const isPart = ['SPARE', 'CONSUMABLE', 'ACCESSORY'].includes(req.requirement_type)
      initialLines.push({
        line_type: isPart ? 'PRODUCT_SPARE' : 'SERVICE',
        service_type: isPart ? '' : (enquiry.service_type || 'AMC'),
        billing_unit: isPart ? '' : 'MANDAY',
        billing_frequency: 'ONE_TIME',
        man_days: isPart ? 0 : 1.0,
        sac_code: isPart ? '' : '998719',
        part_no: req.part_no || '',
        hsn_code: isPart ? '90279090' : '',
        item_name: req.description || 'Replacement Part',
        description: `Requirement Ref: ${req.requirement_number || ''}. ${req.reason || ''}`,
        quantity: parseFloat(req.quantity) || 1,
        unit: req.unit || (isPart ? 'NOS' : 'MANDAY'),
        unit_price: 0,
        tax_percent: 18,
      })
    } else if (enquiry.service_type) {
      initialLines.push({
        line_type: 'SERVICE',
        service_type: enquiry.service_type,
        billing_unit: 'MANDAY',
        billing_frequency: 'ONE_TIME',
        man_days: 1.0,
        sac_code: '998719',
        part_no: '',
        hsn_code: '',
        item_name: enquiry.subject || `${enquiry.service_type_display || enquiry.service_type} Service`,
        description: enquiry.scope_of_work || 'Site service and execution',
        quantity: 1,
        unit: 'MANDAY',
        unit_price: parseFloat(enquiry.estimated_value) || 0,
        tax_percent: 18,
      })
    }
    setLineItems(initialLines)
  }, [open, enquiry])

  if (!open || !enquiry) return null

  // Calculation helpers
  const computedServiceTotal = lineItems
    .filter(i => i.line_type === 'SERVICE')
    .reduce((sum, i) => sum + (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0), 0)

  const computedSpareTotal = lineItems
    .filter(i => i.line_type === 'PRODUCT_SPARE')
    .reduce((sum, i) => sum + (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0), 0)

  const computedTaxTotal = lineItems.reduce((sum, i) => {
    const base = (parseFloat(i.quantity) || 0) * (parseFloat(i.unit_price) || 0)
    return sum + (base * (parseFloat(i.tax_percent) || 0)) / 100
  }, 0)

  const grandTotal = computedServiceTotal + computedSpareTotal + computedTaxTotal
  const paymentTotal = (terms.payment_milestones || []).reduce((acc, m) => acc + (parseFloat(m.percentage) || 0), 0)

  // Payment milestones handlers
  const updateMilestone = (idx, patch) => {
    setTerms(p => {
      const next = [...(p.payment_milestones || [])]
      next[idx] = { ...next[idx], ...patch }
      return { ...p, payment_milestones: next }
    })
  }

  const addMilestone = () => {
    setTerms(p => ({
      ...p,
      payment_milestones: [
        ...(p.payment_milestones || []),
        { option: 'on_completion', label: '', percentage: '' }
      ]
    }))
  }

  const removeMilestone = (idx) => {
    setTerms(p => ({
      ...p,
      payment_milestones: (p.payment_milestones || []).filter((_, i) => i !== idx)
    }))
  }

  // Special notes handlers
  const updateSpecialNote = (idx, patch) => {
    setTerms(p => {
      const next = [...(p.special_notes || [])]
      next[idx] = { ...next[idx], ...patch }
      return { ...p, special_notes: next }
    })
  }

  const addSpecialNote = () => {
    setTerms(p => ({
      ...p,
      special_notes: [...(p.special_notes || []), { option: 'nil', label: '' }]
    }))
  }

  const removeSpecialNote = (idx) => {
    setTerms(p => ({
      ...p,
      special_notes: (p.special_notes || []).filter((_, i) => i !== idx)
    }))
  }

  // File handlers
  const handleFileAdd = (e) => {
    const selected = Array.from(e.target.files || [])
    if (selected.length) {
      setFiles(prev => [...prev, ...selected])
    }
  }

  const removeFile = (idx) => {
    setFiles(prev => prev.filter((_, i) => i !== idx))
  }

  // Line item handlers
  const handleOpenAddModal = (type = 'SERVICE') => {
    setEditingItemIndex(null)
    setItemForm({
      line_type: type,
      service_type: enquiry.service_type || 'AMC',
      billing_unit: type === 'SERVICE' ? 'MANDAY' : '',
      billing_frequency: 'ONE_TIME',
      man_days: type === 'SERVICE' ? 1.0 : 0,
      sac_code: type === 'SERVICE' ? '998719' : '',
      part_no: '',
      hsn_code: type === 'PRODUCT_SPARE' ? '90279090' : '',
      item_name: '',
      description: '',
      quantity: 1,
      unit: type === 'SERVICE' ? 'MANDAY' : 'NOS',
      unit_price: 0,
      tax_percent: 18,
    })
    setShowItemModal(true)
  }

  const handleOpenEditModal = (idx) => {
    setEditingItemIndex(idx)
    setItemForm({ ...lineItems[idx] })
    setShowItemModal(true)
  }

  const handleSaveItem = (e) => {
    e.preventDefault()
    if (!itemForm.item_name.trim()) {
      return alert('Please enter item / scope name')
    }
    if (editingItemIndex !== null) {
      setLineItems(prev => prev.map((item, i) => i === editingItemIndex ? itemForm : item))
    } else {
      setLineItems(prev => [...prev, itemForm])
    }
    setShowItemModal(false)
  }

  const handleDeleteItem = (idx) => {
    setLineItems(prev => prev.filter((_, i) => i !== idx))
  }

  // Submit Handler
  const handleSubmit = async () => {
    if (lineItems.length === 0) {
      return alert('Please add at least one service or spare line item before creating the quotation.')
    }

    setSubmitting(true)
    try {
      const payload = {
        enquiry: enquiry.id,
        currency,
        exchange_rate: exchangeRate,
        scope_of_work: terms.technical_spec_note || enquiry.scope_of_work || '',
        payment_terms: terms.payment_milestones?.length
          ? terms.payment_milestones.map(m => `${m.percentage}% - ${m.label || m.option}`).join('; ')
          : '100% against invoice on completion of service',
        warranty_terms: terms.warranty || '',
        commercial_terms: {
          price_basis: terms.price_basis,
          packing_forwarding: terms.packing_forwarding,
          packing_extra_percentage: terms.packing_extra_percentage,
          freight: terms.freight,
          insurance: terms.insurance,
          gst_terms: terms.gst_terms,
          drawing_approval: terms.drawing_approval,
          delivery_period_weeks: terms.delivery_period_weeks,
          delivery_basis: terms.delivery_basis,
          inspection: terms.inspection,
          warranty: terms.warranty,
          payment_milestones: terms.payment_milestones,
          special_notes: terms.special_notes,
          erection_guidelines: terms.erection_guidelines,
          commissioning_support: terms.commissioning_support,
          commissioning_visits: terms.commissioning_visits,
          commissioning_days: terms.commissioning_days,
          technical_spec_note: terms.technical_spec_note,
          price_validity: terms.price_validity,
          price_validity_date: terms.price_validity_date,
          po_cancellation_days: terms.po_cancellation_days,
          po_cancellation: terms.po_cancellation,
          ordering_info: terms.ordering_info,
          force_majeure: terms.force_majeure,
          cost_over_run_days: terms.cost_over_run_days,
          cost_over_run: terms.cost_over_run,
          country_origin_material_certs: terms.country_origin_material_certs,
          escalation_metrics: terms.escalation_metrics,
          validity: terms.validity,
          decision_expected: terms.decision_expected,
          remarks: terms.remarks,
        },
        line_items: lineItems.map(item => ({
          line_type: item.line_type,
          service_type: item.service_type || '',
          billing_unit: item.billing_unit || '',
          billing_frequency: item.billing_frequency || 'ONE_TIME',
          man_days: item.man_days || 0,
          instruments_covered: item.instruments_covered || [],
          sac_code: item.sac_code || (item.line_type === 'SERVICE' ? '998719' : ''),
          product: item.product || null,
          part_no: item.part_no || '',
          hsn_code: item.hsn_code || (item.line_type === 'PRODUCT_SPARE' ? '90279090' : ''),
          item_name: item.item_name,
          description: item.description || '',
          quantity: item.quantity,
          unit: item.unit || 'NOS',
          unit_price: item.unit_price,
          tax_percent: item.tax_percent || 18,
        })),
        review_status: 'UNDER_REVIEW',
        visibility: 'INTERNAL',
        client_status: 'DRAFT',
      }

      const res = await api.post('/field-service/quotations/', payload)
      const quotationData = res.data
      const quotationId = quotationData.id

      // Upload any attached files
      if (files.length > 0 && quotationId) {
        for (const file of files) {
          try {
            const fd = new FormData()
            fd.append('file', file)
            await api.post(`/field-service/quotations/${quotationId}/upload_file/`, fd, {
              headers: { 'Content-Type': 'multipart/form-data' }
            })
          } catch (uploadErr) {
            console.error(`Upload failed for ${file.name}:`, uploadErr)
          }
        }
      }

      onSuccess?.(quotationData)
      onClose()
    } catch (err) {
      console.error('Failed to create service quotation:', err)
      const data = err?.response?.data
      let msg = 'Failed to create quotation'
      if (data) {
        if (typeof data === 'string') {
          msg = data
        } else if (data.detail) {
          msg = data.detail
        } else if (data.message) {
          msg = data.message
        } else if (typeof data === 'object') {
          const lines = []
          for (const [key, val] of Object.entries(data)) {
            if (Array.isArray(val)) {
              val.forEach((item, idx) => {
                if (typeof item === 'object' && item !== null) {
                  for (const [subKey, subVal] of Object.entries(item)) {
                    const text = Array.isArray(subVal) ? subVal.join(', ') : String(subVal)
                    lines.push(`${key} #${idx + 1} (${subKey}): ${text}`)
                  }
                } else {
                  lines.push(`${key}: ${item}`)
                }
              })
            } else if (typeof val === 'object' && val !== null) {
              for (const [subKey, subVal] of Object.entries(val)) {
                lines.push(`${key}.${subKey}: ${Array.isArray(subVal) ? subVal.join(', ') : subVal}`)
              }
            } else {
              lines.push(`${key}: ${val}`)
            }
          }
          if (lines.length) msg = lines.join('\n')
        }
      }
      alert(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(10,20,35,0.45)', zIndex: 1000 }} />

      {/* Main 2-Step Modal */}
      <div
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '900px',
          maxWidth: '96vw',
          maxHeight: '92vh',
          background: '#fff',
          borderRadius: 14,
          boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
          zIndex: 1001,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          fontFamily: FONT,
        }}
      >
        {/* Header */}
        <div style={{ padding: '18px 28px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <span style={{ fontWeight: 700, fontSize: '18px', color: PRIMARY, fontFamily: FONT }}>
            Create Internal Quote
          </span>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', display: 'flex', padding: 4 }}
          >
            <Icon d="M18 6L6 18M6 6l12 12" size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          {/* Step Indicator */}
          <StepIndicator step={step} onStepChange={setStep} />

          {/* ── STEP 1: Customer Details ── */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {/* Enquiry # recap */}
              <div>
                <div style={sectionTitle}>Enquiry No. & Quotation Number</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 14, alignItems: 'center' }}>
                  <FL label="Enquiry Number" gray>
                    <input style={readonlyStyle} value={enquiry.enquiry_number} readOnly />
                  </FL>
                  <div style={{ display: 'flex', alignItems: 'center', paddingBottom: 2 }}>
                    <svg width="60" height="12" viewBox="0 0 60 12">
                      <line x1="0" y1="6" x2="54" y2="6" stroke={PRIMARY} strokeWidth="1.5" strokeDasharray="5,3" />
                      <path d="M54 2L60 6L54 10" fill="none" stroke={PRIMARY} strokeWidth="1.5" />
                    </svg>
                  </div>
                  <FL label="Quotation Number" gray>
                    <input style={readonlyStyle} value="Auto-generated" readOnly />
                  </FL>
                </div>
              </div>

              {/* Customer Details */}
              <div>
                <div style={sectionTitle}>Customer Details</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <FL label="Entity Name" gray>
                      <input style={readonlyStyle} value={enquiry.customer_name || '—'} readOnly />
                    </FL>
                    <FL label="Contact Person" gray>
                      <input style={readonlyStyle} value={enquiry.poc_name || '—'} readOnly />
                    </FL>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                    <FL label="Email ID" gray>
                      <input style={readonlyStyle} value={enquiry.poc_email || '—'} readOnly />
                    </FL>
                    <FL label="Phone (Landline)" gray>
                      <input style={readonlyStyle} value={enquiry.poc_phone || '—'} readOnly />
                    </FL>
                    <FL label="Phone (Mobile)" gray>
                      <input style={readonlyStyle} value={enquiry.poc_phone || '—'} readOnly />
                    </FL>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                    <FL label="Country" gray>
                      <input style={readonlyStyle} value="India" readOnly />
                    </FL>
                    <FL label="City" gray>
                      <input style={readonlyStyle} value={enquiry.site_city || '—'} readOnly />
                    </FL>
                    <FL label="State" gray>
                      <input style={readonlyStyle} value={enquiry.region || '—'} readOnly />
                    </FL>
                  </div>

                  <FL label="Detailed Address" gray>
                    <textarea style={{ ...readonlyStyle, resize: 'none', minHeight: 72 }} value={enquiry.site_address || '—'} readOnly />
                  </FL>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: Quotation Details ── */}
          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {/* Enquiry # recap */}
              <div>
                <div style={sectionTitle}>Enquiry No. & Quotation Number</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 14, alignItems: 'center' }}>
                  <FL label="Enquiry Number" gray>
                    <input style={readonlyStyle} value={enquiry.enquiry_number} readOnly />
                  </FL>
                  <div style={{ display: 'flex', alignItems: 'center', paddingBottom: 2 }}>
                    <svg width="60" height="12" viewBox="0 0 60 12">
                      <line x1="0" y1="6" x2="54" y2="6" stroke={PRIMARY} strokeWidth="1.5" strokeDasharray="5,3" />
                      <path d="M54 2L60 6L54 10" fill="none" stroke={PRIMARY} strokeWidth="1.5" />
                    </svg>
                  </div>
                  <FL label="Quotation Number" gray>
                    <input style={readonlyStyle} value="Auto-generated" readOnly />
                  </FL>
                </div>
              </div>

              {/* Quotation Type */}
              <div>
                <div style={sectionTitle}>Quotation Type</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <FL label="Select Quotation Type">
                    <select
                      style={selectStyle}
                      value={quotationType}
                      onChange={e => setQuotationType(e.target.value)}
                    >
                      <option value="Projects">Projects</option>
                      <option value="Standard Product">Standard Product</option>
                      <option value="Annual Maintenance Contract (AMC)">Annual Maintenance Contract (AMC)</option>
                      <option value="On-Demand Site Visit">On-Demand Site Visit</option>
                      <option value="Calibration & Testing">Calibration & Testing</option>
                      <option value="Installation & Commissioning">Installation & Commissioning</option>
                      <option value="Overhaul & Retrofit">Overhaul & Retrofit</option>
                    </select>
                  </FL>
                  <div />
                </div>
              </div>

              {/* 3 Quotation Details Tabs */}
              <div>
                <div style={sectionTitle}>Quotation Details</div>
                <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #e5e7eb', marginBottom: 20, overflowX: 'auto', paddingBottom: '4px' }}>
                  {[
                    ['service_details', 'Service Details'],
                    ['terms', 'Commercial Terms and Conditions'],
                    ['files', 'Files'],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setActiveTab(key)}
                      style={{
                        padding: '10px 18px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontFamily: FONT,
                        fontSize: '13px',
                        fontWeight: activeTab === key ? 700 : 500,
                        color: activeTab === key ? PRIMARY : '#6b7280',
                        borderBottom: `2px solid ${activeTab === key ? PRIMARY : 'transparent'}`,
                        marginBottom: -1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* ── TAB 1: Service Details ── */}
                {activeTab === 'service_details' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                      <div style={{ width: 140 }}>
                        <FL label="Currency">
                          <select style={selectStyle} value={currency} onChange={e => setCurrency(e.target.value)}>
                            <option value="INR">INR (₹)</option>
                            <option value="USD">USD ($)</option>
                            <option value="EUR">EUR (€)</option>
                            <option value="GBP">GBP (£)</option>
                          </select>
                        </FL>
                      </div>
                      <div style={{ width: 180 }}>
                        <FL label="Total Value" gray>
                          <input style={readonlyStyle} readOnly value={grandTotal ? `${currency} ${formatINR(grandTotal)}` : `${currency} 0`} />
                        </FL>
                      </div>
                      <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                        <button onClick={() => handleOpenAddModal('SERVICE')} style={primaryBtn}>
                          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                          + Add Service Line
                        </button>
                        <button onClick={() => handleOpenAddModal('PRODUCT_SPARE')} style={outlineBtn}>
                          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                          + Add Spare / Part
                        </button>
                      </div>
                    </div>

                    {lineItems.length === 0 ? (
                      <div style={{ border: '2px dashed #e5e7eb', borderRadius: 8, padding: '36px', textAlign: 'center', color: '#9ca3af', fontSize: '13px', fontFamily: FONT }}>
                        No service or spare items added yet. Click "+ Add Service Line" or "+ Add Spare / Part" to populate the quotation.
                      </div>
                    ) : (
                      <>
                        <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 780, fontSize: '12.5px' }}>
                            <thead>
                              <tr style={{ background: PRIMARY }}>
                                {['Type', 'Item & Description', 'SAC / HSN', 'Qty', 'Unit', 'Unit Price', 'Tax %', 'Total', ''].map(h => (
                                  <th key={h} style={{ padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#fff', textAlign: 'left', whiteSpace: 'nowrap', fontFamily: FONT }}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {lineItems.map((item, i) => {
                                const isService = item.line_type === 'SERVICE'
                                const lineSubtotal = (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0)
                                const lineTax = (lineSubtotal * (parseFloat(item.tax_percent) || 0)) / 100
                                const lineTotal = lineSubtotal + lineTax

                                return (
                                  <tr key={i} style={{ borderBottom: '1px solid #f0f0f0', background: i % 2 === 0 ? '#fafafa' : '#fff' }}>
                                    <td style={{ padding: '9px 12px' }}>
                                      <span style={{
                                        background: isService ? '#eff6ff' : '#fef3c7',
                                        color: isService ? '#1d4ed8' : '#b45309',
                                        padding: '2px 8px',
                                        borderRadius: 8,
                                        fontSize: 10,
                                        fontWeight: 700,
                                      }}>
                                        {isService ? 'SERVICE' : 'SPARE'}
                                      </span>
                                    </td>
                                    <td style={{ padding: '9px 12px', maxWidth: 220 }}>
                                      <div style={{ fontWeight: 600, color: PRIMARY }}>{item.item_name}</div>
                                      {item.description && <span style={{ fontSize: 11, color: '#64748b' }}>{item.description}</span>}
                                    </td>
                                    <td style={{ padding: '9px 12px', color: '#64748b' }}>
                                      {isService ? item.sac_code || '998719' : item.hsn_code || '—'}
                                    </td>
                                    <td style={{ padding: '9px 12px', fontWeight: 600 }}>{item.quantity}</td>
                                    <td style={{ padding: '9px 12px', color: '#64748b' }}>{item.unit}</td>
                                    <td style={{ padding: '9px 12px' }}>{currency === 'INR' ? '₹' : `${currency} `}{formatINR(item.unit_price)}</td>
                                    <td style={{ padding: '9px 12px', color: '#64748b' }}>{item.tax_percent}%</td>
                                    <td style={{ padding: '9px 12px', fontWeight: 700, color: PRIMARY }}>{currency === 'INR' ? '₹' : `${currency} `}{formatINR(lineTotal)}</td>
                                    <td style={{ padding: '9px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                      <button
                                        onClick={() => handleOpenEditModal(i)}
                                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: PRIMARY, marginRight: 8, padding: 3 }}
                                        title="Edit item"
                                      >
                                        <Icon d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" size={14} />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteItem(i)}
                                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: 3 }}
                                        title="Delete item"
                                      >
                                        <Icon d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" size={14} />
                                      </button>
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* Order Value summary banner */}
                        <div style={{ textAlign: 'center', padding: '11px 16px', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>
                            Total Order Value — {currency} {formatINR(grandTotal)} : {numToWords(grandTotal)}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* ── TAB 2: Commercial Terms and Conditions ── */}
                {activeTab === 'terms' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                    {/* 1–2: Price Basis & Packing */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>1) Price Basis</p>
                        <ClauseDropdown
                          options={CLAUSE_OPTIONS.price_basis}
                          value={terms.price_basis}
                          onChange={v => setTerms(p => ({ ...p, price_basis: v }))}
                        />
                      </div>

                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>2) Packing & Forwarding</p>
                        <ClauseDropdown
                          options={CLAUSE_OPTIONS.packing_forwarding}
                          value={terms.packing_forwarding}
                          onChange={v => setTerms(p => ({ ...p, packing_forwarding: v }))}
                        />
                        {terms.packing_forwarding === 'Extra' && (
                          <div style={{ marginTop: 8 }}>
                            <FL label="Packing Extra %">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                style={inputStyle}
                                value={terms.packing_extra_percentage}
                                onChange={e => setTerms(p => ({ ...p, packing_extra_percentage: e.target.value }))}
                              />
                            </FL>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 3–4: Freight & Insurance */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>3) Freight</p>
                        <ClauseDropdown
                          options={CLAUSE_OPTIONS.freight}
                          value={terms.freight}
                          onChange={v => setTerms(p => ({ ...p, freight: v }))}
                        />
                      </div>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>4) Insurance</p>
                        <ClauseDropdown
                          options={CLAUSE_OPTIONS.insurance}
                          value={terms.insurance}
                          onChange={v => setTerms(p => ({ ...p, insurance: v }))}
                        />
                      </div>
                    </div>

                    {/* 5–6: GST & Drawing Approval */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>5) GST</p>
                        <ClauseDropdown
                          options={CLAUSE_OPTIONS.gst_terms}
                          value={terms.gst_terms}
                          onChange={v => setTerms(p => ({ ...p, gst_terms: v }))}
                        />
                      </div>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>6) Drawing Approval / Clearance</p>
                        <ClauseDropdown
                          options={CLAUSE_OPTIONS.drawing_approval}
                          value={terms.drawing_approval}
                          onChange={v => setTerms(p => ({ ...p, drawing_approval: v }))}
                        />
                      </div>
                    </div>

                    {/* 7: Delivery */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>7) Delivery</p>
                      <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 14 }}>
                        <FL label="Weeks">
                          <input
                            type="number"
                            min="0"
                            style={inputStyle}
                            value={terms.delivery_period_weeks}
                            onChange={e => setTerms(p => ({ ...p, delivery_period_weeks: e.target.value }))}
                          />
                        </FL>
                        <ClauseDropdown
                          options={CLAUSE_OPTIONS.delivery_basis}
                          value={terms.delivery_basis}
                          onChange={v => setTerms(p => ({ ...p, delivery_basis: v }))}
                        />
                      </div>
                    </div>

                    {/* 8: Inspection & Dispatch Clearance */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>8) Inspection & Dispatch Clearance</p>
                      <ClauseDropdown
                        options={CLAUSE_OPTIONS.inspection}
                        value={terms.inspection}
                        onChange={v => setTerms(p => ({ ...p, inspection: v }))}
                      />
                    </div>

                    {/* 9: Warranty */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>9) Warranty</p>
                      <textarea
                        style={{ ...inputStyle, resize: 'vertical', minHeight: 80 }}
                        value={terms.warranty}
                        onChange={e => setTerms(p => ({ ...p, warranty: e.target.value }))}
                      />
                    </div>

                    {/* 10: Terms of Payment */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>
                          10) Terms of Payment
                        </span>
                        <span style={{
                          fontSize: '11px', fontFamily: FONT,
                          color: paymentTotal === 100 || paymentTotal === 0 ? '#6b7280' : '#ef4444',
                        }}>
                          Total: {paymentTotal}%
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {(terms.payment_milestones || []).map((m, i) => (
                          <div key={i} style={{ display: 'grid', gridTemplateColumns: '90px 1.5fr auto', gap: 10, alignItems: 'start' }}>
                            <FL label="%">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                style={inputStyle}
                                value={m.percentage}
                                onChange={e => updateMilestone(i, { percentage: e.target.value })}
                              />
                            </FL>
                            <MilestoneDropdown value={m} onChange={patch => updateMilestone(i, patch)} />
                            <button
                              onClick={() => removeMilestone(i)}
                              title="Remove milestone"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex', marginTop: 12 }}
                            >
                              <Icon d="M18 6L6 18M6 6l12 12" size={14} />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={addMilestone}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            background: 'none', border: `1px dashed ${PRIMARY}`,
                            borderRadius: 8, padding: '8px 16px', cursor: 'pointer',
                            color: PRIMARY, fontSize: '12.5px', fontWeight: 500, fontFamily: FONT, width: 'fit-content',
                          }}
                        >
                          <Icon d="M12 5v14M5 12h14" size={12} /> Add Payment Milestone
                        </button>
                      </div>
                    </div>

                    {/* 11: Special Notes */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>11) Special Notes</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {(terms.special_notes || []).map((m, i) => (
                          <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'start' }}>
                            <SpecialNoteDropdown value={m} onChange={patch => updateSpecialNote(i, patch)} />
                            <button
                              onClick={() => removeSpecialNote(i)}
                              title="Remove special note"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex', marginTop: 12 }}
                            >
                              <Icon d="M18 6L6 18M6 6l12 12" size={14} />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={addSpecialNote}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            background: 'none', border: `1px dashed ${PRIMARY}`,
                            borderRadius: 8, padding: '8px 16px', cursor: 'pointer',
                            color: PRIMARY, fontSize: '12.5px', fontWeight: 500, fontFamily: FONT, width: 'fit-content',
                          }}
                        >
                          <Icon d="M12 5v14M5 12h14" size={12} /> Add Special Note
                        </button>
                      </div>
                    </div>

                    {/* 12–13: Erection & Commissioning */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>12) Erection Guidelines</p>
                        <ClauseDropdown
                          options={CLAUSE_OPTIONS.erection_guidelines}
                          value={terms.erection_guidelines}
                          onChange={v => setTerms(p => ({ ...p, erection_guidelines: v }))}
                        />
                      </div>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>13) Commissioning Assistance</p>
                        <ClauseDropdown
                          options={CLAUSE_OPTIONS.commissioning_support}
                          value={terms.commissioning_support}
                          onChange={v => setTerms(p => ({ ...p, commissioning_support: v }))}
                        />
                      </div>
                    </div>

                    {/* 14: Technical Spec Note */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>14) Technical Specifications & Scope Note</p>
                      <textarea
                        style={{ ...inputStyle, resize: 'vertical', minHeight: 56 }}
                        value={terms.technical_spec_note}
                        onChange={e => setTerms(p => ({ ...p, technical_spec_note: e.target.value }))}
                      />
                    </div>

                    {/* 15: Price Validity */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>15) Price Validity</p>
                      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 14 }}>
                        <FL label="Validity Text">
                          <input
                            style={inputStyle}
                            value={terms.price_validity}
                            onChange={e => setTerms(p => ({ ...p, price_validity: e.target.value }))}
                          />
                        </FL>
                        <FL label="Select Date">
                          <input
                            type="date"
                            style={inputStyle}
                            value={terms.price_validity_date || ''}
                            onChange={e => {
                              const d = e.target.value
                              setTerms(p => ({ ...p, price_validity_date: d, price_validity: formatValidityDate(d) }))
                            }}
                          />
                        </FL>
                      </div>
                    </div>

                    {/* 16: PO Cancellation */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>16) PO Cancellation</p>
                      <textarea
                        style={{ ...inputStyle, resize: 'vertical', minHeight: 40 }}
                        value={terms.po_cancellation}
                        onChange={e => setTerms(p => ({ ...p, po_cancellation: e.target.value }))}
                      />
                    </div>

                    {/* 17: Ordering Information */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>17) Ordering Information</p>
                      <textarea
                        style={{ ...inputStyle, resize: 'vertical', minHeight: 45 }}
                        value={terms.ordering_info}
                        onChange={e => setTerms(p => ({ ...p, ordering_info: e.target.value }))}
                      />
                    </div>

                    {/* 18: Force Majeure */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>18) Force Majeure</p>
                      <textarea
                        style={{ ...inputStyle, resize: 'vertical', minHeight: 70 }}
                        value={terms.force_majeure}
                        onChange={e => setTerms(p => ({ ...p, force_majeure: e.target.value }))}
                      />
                    </div>

                    {/* 19: Cost Over Run */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>19) Cost Over Run</p>
                      <textarea
                        style={{ ...inputStyle, resize: 'vertical', minHeight: 40 }}
                        value={terms.cost_over_run}
                        onChange={e => setTerms(p => ({ ...p, cost_over_run: e.target.value }))}
                      />
                    </div>

                    {/* 20: Country of Origin */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>20) Country of Origin / Material Certificates</p>
                      <ClauseDropdown
                        options={['Shall be charged extra if required.', 'Standard Manufacturer Certificates included']}
                        value={terms.country_origin_material_certs}
                        onChange={v => setTerms(p => ({ ...p, country_origin_material_certs: v }))}
                      />
                    </div>

                    {/* 21: Escalation Matrix */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>21) Escalation Matrix</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {(terms.escalation_metrics || []).map((row, idx) => (
                          <div key={idx} style={{ display: 'grid', gridTemplateColumns: '24px 1fr 1fr', gap: 10, alignItems: 'center' }}>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>{idx + 1}.</div>
                            <FL label="Name">
                              <input
                                style={inputStyle}
                                value={row.name || ''}
                                onChange={e => {
                                  const val = e.target.value
                                  setTerms(p => {
                                    const next = [...(p.escalation_metrics || [])]
                                    next[idx] = { ...next[idx], name: val }
                                    return { ...p, escalation_metrics: next }
                                  })
                                }}
                              />
                            </FL>
                            <FL label="Phone Number">
                              <input
                                style={inputStyle}
                                value={row.phone || ''}
                                onChange={e => {
                                  const val = e.target.value
                                  setTerms(p => {
                                    const next = [...(p.escalation_metrics || [])]
                                    next[idx] = { ...next[idx], phone: val }
                                    return { ...p, escalation_metrics: next }
                                  })
                                }}
                              />
                            </FL>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* General Remarks */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <FL label="Validity">
                        <input style={inputStyle} value={terms.validity} onChange={e => setTerms(p => ({ ...p, validity: e.target.value }))} />
                      </FL>
                      <FL label="Decision Expected">
                        <input style={inputStyle} value={terms.decision_expected} onChange={e => setTerms(p => ({ ...p, decision_expected: e.target.value }))} />
                      </FL>
                    </div>
                    <FL label="Remarks / Comments">
                      <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 60 }} value={terms.remarks} onChange={e => setTerms(p => ({ ...p, remarks: e.target.value }))} />
                    </FL>
                  </div>
                )}

                {/* ── TAB 3: Files ── */}
                {activeTab === 'files' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>
                        Attached Files ({files.length})
                      </span>
                      <button onClick={() => fileRef.current?.click()} style={outlineBtn}>
                        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66L9.41 17.41a2 2 0 0 1-2.83-2.83l8.49-8.49" strokeLinecap="round" />
                        </svg>
                        Attach Files
                      </button>
                      <input ref={fileRef} type="file" multiple style={{ display: 'none' }} onChange={handleFileAdd} />
                    </div>

                    {files.length === 0 ? (
                      <div style={{ border: '2px dashed #e5e7eb', borderRadius: 8, padding: '36px', textAlign: 'center', color: '#9ca3af', fontSize: '13px', fontFamily: FONT }}>
                        No files attached yet. Click "Attach Files" to include drawings, datasheets, or service agreements.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
                        {files.map((f, i) => {
                          const ext = f.name.split('.').pop()?.toUpperCase() || 'FILE'
                          return (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 13px', background: '#fafafa' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke={PRIMARY} strokeWidth={2}>
                                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                  <polyline points="14 2 14 8 20 8" />
                                </svg>
                                <div>
                                  <div style={{ fontSize: '12px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>
                                    {f.name.length > 22 ? f.name.slice(0, 22) + '…' : f.name}
                                  </div>
                                  <div style={{ fontSize: '11px', color: '#9ca3af', fontFamily: FONT }}>
                                    {(f.size / (1024 * 1024)).toFixed(1)} MB — {ext}
                                  </div>
                                </div>
                              </div>
                              <button
                                onClick={() => removeFile(i)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex', padding: 2 }}
                              >
                                <Icon d="M18 6L6 18M6 6l12 12" size={13} />
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 28px', borderTop: '1px solid #f0f0f0', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff' }}>
          <div>
            {step === 2 && grandTotal > 0 && (
              <>
                <div style={{ fontSize: '11.5px', color: '#6b7280', fontFamily: FONT }}>Quotation Amount :</div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: PRIMARY, fontFamily: FONT }}>
                  {currency} {formatINR(grandTotal)}/-
                </div>
                <div style={{ fontSize: '11px', color: '#6b7280', fontFamily: FONT }}>{numToWords(grandTotal)}</div>
              </>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={step === 1 ? onClose : () => setStep(1)} style={outlineBtn}>
              {step === 1 ? 'Cancel' : 'Back'}
            </button>
            {step === 1 ? (
              <button onClick={() => setStep(2)} style={primaryBtn}>
                Next →
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                style={{
                  ...primaryBtn,
                  background: submitting ? '#94a3b8' : PRIMARY,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                }}
              >
                {submitting ? 'Creating...' : 'Create Quotation'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Sub-Modal: Add / Edit Line Item ── */}
      {showItemModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, width: 540, maxWidth: '94%', boxShadow: '0 20px 50px rgba(0,0,0,0.25)', fontFamily: FONT }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: PRIMARY }}>
                {editingItemIndex !== null ? 'Edit Line Item' : 'Add Line Item'}
              </h3>
              <button onClick={() => setShowItemModal(false)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#64748b' }}>
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveItem}>
              {/* Type Toggle */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: PRIMARY, display: 'block', marginBottom: 6 }}>Line Item Type *</label>
                <div style={{ display: 'flex', gap: 14 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="modal_line_type"
                      checked={itemForm.line_type === 'SERVICE'}
                      onChange={() => setItemForm({ ...itemForm, line_type: 'SERVICE', sac_code: '998719', unit: 'MANDAY' })}
                    />
                    <span><strong>Service / Maintenance</strong> (SAC 998719)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="modal_line_type"
                      checked={itemForm.line_type === 'PRODUCT_SPARE'}
                      onChange={() => setItemForm({ ...itemForm, line_type: 'PRODUCT_SPARE', hsn_code: '90279090', unit: 'NOS' })}
                    />
                    <span><strong>Spare Part / Product</strong> (HSN)</span>
                  </label>
                </div>
              </div>

              {itemForm.line_type === 'SERVICE' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Service Type</label>
                    <select
                      value={itemForm.service_type}
                      onChange={e => setItemForm({ ...itemForm, service_type: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, background: '#fff' }}
                    >
                      {Object.entries(SERVICE_TYPES).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Man-Days Included</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={itemForm.man_days}
                      onChange={e => setItemForm({ ...itemForm, man_days: parseFloat(e.target.value) || 0 })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Part Number</label>
                    <input
                      type="text"
                      placeholder="e.g. SE-FL-001"
                      value={itemForm.part_no}
                      onChange={e => setItemForm({ ...itemForm, part_no: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>HSN Code</label>
                    <input
                      type="text"
                      placeholder="90279090"
                      value={itemForm.hsn_code}
                      onChange={e => setItemForm({ ...itemForm, hsn_code: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              )}

              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Item / Scope Title *</label>
                <input
                  type="text"
                  placeholder={itemForm.line_type === 'SERVICE' ? 'Annual Maintenance Routine visits' : 'Electrode / Sensor Replacement'}
                  value={itemForm.item_name}
                  onChange={e => setItemForm({ ...itemForm, item_name: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr 1fr', gap: 10, marginBottom: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Qty</label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={itemForm.quantity}
                    onChange={e => setItemForm({ ...itemForm, quantity: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Unit</label>
                  <input
                    type="text"
                    value={itemForm.unit}
                    onChange={e => setItemForm({ ...itemForm, unit: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Unit Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={itemForm.unit_price}
                    onChange={e => setItemForm({ ...itemForm, unit_price: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Tax (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={itemForm.tax_percent}
                    onChange={e => setItemForm({ ...itemForm, tax_percent: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Description / Scope Notes</label>
                <textarea
                  rows={2}
                  placeholder="Detailed specifications, instrument models, or visit criteria..."
                  value={itemForm.description}
                  onChange={e => setItemForm({ ...itemForm, description: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 6, border: `1px solid ${BORDER}`, fontSize: 13, boxSizing: 'border-box', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowItemModal(false)}
                  style={outlineBtn}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={primaryBtn}
                >
                  {editingItemIndex !== null ? 'Update Item' : 'Add to Quotation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
