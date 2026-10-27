import { useState, useRef, useEffect } from 'react'
import api from '../../api/axios'
import AddProductsModal from "../../components/modals/AddProductsModal"
import LiveExchangeRateWidget from '../LiveExchangeRateWidget'

const FONT = "'Inter', 'Segoe UI', sans-serif"
const PRIMARY = '#122C41'

// ── Shared styles ──────────────────────────────────────────────────────────────
const inputStyle = {
  border: '1px solid #d1d5db', borderRadius: 6,
  padding: '11px 14px', fontSize: '13px',
  fontFamily: FONT, color: '#232323',
  outline: 'none', background: '#fff',
  width: '100%', boxSizing: 'border-box',
}

const readonlyStyle = {
  ...inputStyle,
  background: '#f9fafb', color: '#6b7280',
  cursor: 'default',
}

const selectStyle = {
  ...inputStyle,
  appearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
  paddingRight: 32, cursor: 'pointer',
}

// Floating label wrapper — white bg for editable, gray bg for readonly
function FL({ label, children, gray }) {
  return (
    <div style={{ position: 'relative' }}>
      <span style={{
        position: 'absolute', top: -9, left: 10,
        background: gray ? '#f9fafb' : '#fff',
        padding: '0 4px', fontSize: '11px', color: '#6b7280',
        fontFamily: FONT, zIndex: 1, pointerEvents: 'none',
      }}>
        {label}
      </span>
      {children}
    </div>
  )
}

// ── Commercial Terms clause options (mirrors the printed T&C form) ─────────────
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
    'As this is Standard Product –Drawing Approval /Manufacturing Clearance Not Applicable.',
    'Applicable'
  ],
  delivery_basis: [
    'Receipt of technically and commercially clear Purchase order',
    'Receipt of Advance',
    'Receipt of Advance, Drawing Approval in CAT-1 and Manufacturing clearance',
  ],
  inspection: [
    'Not Applicable',
    'Against submission of Test Certificates (Inspection Visit Not required)',
    'Against sharing of Photographs (Inspection Visit not required)',
    "Inspection will be offered as per Steam Equipment Ltd.'s Standard QAP/ITP",
    'Inspection will be offered as per Approved QAP/ITP',
  ],
  erection_guidelines: ['Not Applicable', '1 visit for 2 days is included in above price.'],
  commissioning_support: [
    'Not Applicable',
    'Shall be provided to your Site team- __ Visits for Total ___   Days.'
  ],
}

const DEFAULT_WARRANTY = `The material shall be warranted for a period of 18 months from the date of invoice or 12 months from the date of Commissioning of our equipment/instrument whichever is earlier; against manufacturing defects.
Consumable items ( including chemicals, gases),Glass sensors, Damage resulting from mishandling, improper storage, negligence, unauthorized modifications or repairs, misuse, abuse, accident, or operation of the equipment/instrument in a manner not in accordance with our installation, operating, or maintenance instructions or by personnel not authorized by us ,Defects or deterioration caused by corrosion, erosion, scaling, chemical attack, environmental conditions, power supply abnormalities etc. are Not covered under Warranty`

const DEFAULT_TECHNICAL_SPEC = `The Material shall be supplied exactly as per our offer and Approved Drawings (Where ever applicable).Our scope of supply and Battery limits will be limited to the Bill of material mentioned in our offer and Approved Drawings (wherever applicable)`

const LC_EXTRA_TEXT = `All Bank Charges to Mutual Accounts.
Transporter-Shall be Steam Equipment Ltd’s Bank Approved Transporter.
Delivery –Shall Strictly be Door Delivery against Consignee copy ONLY.
Original LR (Consignee Copy) shall be routed ONLY thru Bank with Original dispatch documents.
L.C to be opened against receipt of Inspection call ,4 weeks prior to Inspection date (with minimum 6 weeks validity).
We Shall furnish following documents through bank.    
•	Original LR Copy(Consignee Copy)
•	Invoice
•	Packing List
•	Warranty Certificate
•	Test Certificate / test reports/Calibration certificate`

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

function Icon({ d, size = 16, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
      <path d={d} />
    </svg>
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
          position: 'absolute',
          top: -8,
          left: 10,
          background: '#fff',
          padding: '0 4px',
          fontSize: 10.5,
          fontWeight: 600,
          color: '#7a8899',
          fontFamily: FONT,
          zIndex: 10,
          whiteSpace: 'nowrap',
          letterSpacing: '0.03em'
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
            flex: 1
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
            transition: 'background .15s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#1e3e5c'}
          onMouseLeave={e => e.currentTarget.style.background = PRIMARY}
        >
          <Icon d={isOpen ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'} size={14} color="#fff" />
        </button>
      </div>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          marginTop: 4,
          background: '#fff',
          border: '1px solid #dde3ea',
          borderRadius: 7,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 100,
          maxHeight: 200,
          overflowY: 'auto'
        }}>
          {options.map((option) => (
            <div
              key={option}
              onClick={() => {
                onChange(option)
                setIsOpen(false)
              }}
              style={{
                padding: '9px 13px',
                fontSize: 13,
                fontFamily: FONT,
                color: '#1a2332',
                cursor: 'pointer',
                transition: 'background .1s',
                background: value === option ? '#f1f5f9' : '#fff'
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = value === option ? '#f1f5f9' : '#fff'}
            >
              {option}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const PAYMENT_MILESTONE_OPTIONS = [
  { value: 'with_po', label: 'Payment along with Purchase Order' },
  { value: 'drawing_approval', label: 'Along with Drawing Approval & Manufacturing Clearance' },
  { value: 'proforma_invoice', label: 'Payment with Applicable Taxes and duties against proforma invoice (Prior to dispatch)' },
  { value: 'credit_days', label: 'Payment with Applicable Taxes and duties within _______ Days from Invoice date.' },
  { value: 'letter_of_credit', label: 'Payment with Applicable Taxes and Duties through unconditional and irrevocable Letter of Credit for _____ days issuance period.' },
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
        position: 'absolute',
        top: -8,
        left: 10,
        background: '#fff',
        padding: '0 4px',
        fontSize: 10.5,
        fontWeight: 600,
        color: '#7a8899',
        fontFamily: FONT,
        zIndex: 10,
        whiteSpace: 'nowrap',
        letterSpacing: '0.03em'
      }}>
        Milestone
      </span>
      <div style={{ display: 'flex', width: '100%', alignItems: 'stretch' }}>
        <input
          type="text"
          value={displayText}
          onChange={e => {
            onChange({ option: 'custom', label: e.target.value })
          }}
          placeholder="Select or type milestone..."
          style={{
            ...inputBase,
            borderTopRightRadius: 0,
            borderBottomRightRadius: 0,
            borderRight: 'none',
            flex: 1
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
            transition: 'background .15s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#1e3e5c'}
          onMouseLeave={e => e.currentTarget.style.background = PRIMARY}
        >
          <Icon d={isOpen ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'} size={14} color="#fff" />
        </button>
      </div>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          marginTop: 4,
          background: '#fff',
          border: '1px solid #dde3ea',
          borderRadius: 7,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 100,
          maxHeight: 200,
          overflowY: 'auto'
        }}>
          {PAYMENT_MILESTONE_OPTIONS.map((o) => (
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
                padding: '9px 13px',
                fontSize: 13,
                fontFamily: FONT,
                color: '#1a2332',
                cursor: 'pointer',
                transition: 'background .1s',
                background: value.option === o.value ? '#f1f5f9' : '#fff'
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = value.option === o.value ? '#f1f5f9' : '#fff'}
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
        position: 'absolute',
        top: -8,
        left: 10,
        background: '#fff',
        padding: '0 4px',
        fontSize: 10.5,
        fontWeight: 600,
        color: '#7a8899',
        fontFamily: FONT,
        zIndex: 10,
        whiteSpace: 'nowrap',
        letterSpacing: '0.03em'
      }}>
        Special Note
      </span>
      <div style={{ display: 'flex', width: '100%', alignItems: 'stretch' }}>
        <input
          type="text"
          value={displayText}
          onChange={e => {
            onChange({ option: 'custom', label: e.target.value })
          }}
          placeholder="Select or type special note..."
          style={{
            ...inputBase,
            borderTopRightRadius: 0,
            borderBottomRightRadius: 0,
            borderRight: 'none',
            flex: 1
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
            transition: 'background .15s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#1e3e5c'}
          onMouseLeave={e => e.currentTarget.style.background = PRIMARY}
        >
          <Icon d={isOpen ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'} size={14} color="#fff" />
        </button>
      </div>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          marginTop: 4,
          background: '#fff',
          border: '1px solid #dde3ea',
          borderRadius: 7,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 100,
          maxHeight: 200,
          overflowY: 'auto'
        }}>
          {SPECIAL_NOTE_OPTIONS.map((o) => (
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
                padding: '9px 13px',
                fontSize: 13,
                fontFamily: FONT,
                color: '#1a2332',
                cursor: 'pointer',
                transition: 'background .1s',
                background: value.option === o.value ? '#f1f5f9' : '#fff'
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = value.option === o.value ? '#f1f5f9' : '#fff'}
            >
              {o.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Indian number-to-words ────────────────────────────────────────────────────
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

// ── Step Indicator ─────────────────────────────────────────────────────────────

function StepIndicator({ step, onStepChange }) {
  const steps = [
    { n: 1, label: ['Customer', 'Details'] },
    { n: 2, label: ['Quotation', 'Details'] },
  ]
  
  const handleStepClick = (clickedStep) => {
    // Allow clicking on step 1 always
    // Allow clicking on step 2 only if we have a customer? You can add validation here
    if (clickedStep === 1) {
      onStepChange(1)
    } else if (clickedStep === 2) {
      // Optional: Add validation before moving to step 2
      onStepChange(2)
    }
  }
  
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'center', marginBottom: 24, gap: 0 }}>
      {steps.map((s, i) => {
        const done = step > s.n
        const active = step === s.n
        return (
          <div key={s.n} style={{ display: 'flex', alignItems: 'flex-start' }}>
            <div 
              onClick={() => handleStepClick(s.n)}
              style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                gap: 6,
                cursor: 'pointer',
              }}
            >
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: done ? '#fff' : active ? PRIMARY : '#fff',
                border: `2px solid ${done || active ? PRIMARY : '#d1d5db'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: active ? '#fff' : done ? PRIMARY : '#9ca3af',
                fontWeight: 700, fontSize: '14px', fontFamily: FONT,
                flexShrink: 0,
                transition: 'all 0.2s ease',
              }}>
                {done
                  ? <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  : s.n}
              </div>
              <div style={{ textAlign: 'center' }}>
                {s.label.map(l => (
                  <div key={l} style={{ fontSize: '10px', fontWeight: active ? 700 : 500, color: active ? PRIMARY : '#9ca3af', fontFamily: FONT, lineHeight: 1.4 }}>{l}</div>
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

const defaultCoveringLetterBody = (preparedByName) => `Dear Sir/Madam,

Greetings from Steam Equipments Limited.

We are pleased to introduce Steam Equipments Limited as a leading engineering company specializing in steam systems, process engineering solutions, water and steam analysis systems, process instrumentation, heat transfer equipment, pressure reducing stations, condensate recovery systems, and customized engineered packages for power, process, oil & gas, steel, pharmaceutical, food, chemical, paper, sugar, textile, infrastructure, and other industrial sectors.

With over two decades of engineering excellence, we have established ourselves as a trusted partner by delivering reliable, energy-efficient, and innovative solutions that enhance plant performance, improve process reliability, and reduce operating costs.

Our capabilities include:
• Engineering, design, manufacturing, supply, installation, commissioning, and after-sales support.
• Steam and condensate system solutions.
• Water & steam quality monitoring systems (SWAS).
• Process instrumentation and analyzers.
• Pressure reducing and desuperheating stations.
• Heat exchangers, pressure vessels, and fabricated process equipment.
• Chemical dosing and injection systems.
• Customized skid-mounted process packages.
• Energy audits and steam system optimization.
• Comprehensive AMC, maintenance, and field service support.

Our manufacturing facility, experienced engineering team, and stringent quality systems enable us to execute projects from concept to commissioning while meeting international quality and safety standards.

Enclosed for your kind reference are our company profile, product portfolio, technical credentials, and relevant documents. We would be honored to be considered for your current and future projects and look forward to the opportunity of becoming an approved supplier and long-term engineering partner.

We assure you of our commitment to delivering quality products, competitive pricing, timely deliveries, and responsive customer support.

Should you require any additional information or wish to discuss your project requirements, our team will be pleased to assist you.

Thank you for your valuable time and consideration. We look forward to establishing a mutually beneficial business relationship.

Yours faithfully,
For Steam Equipments Limited

Authorized Signatory

Name: ${preparedByName || 'Sales Representative'}
Designation: Sales Representative
Mobile: _________
Email: _________
Website: www.steamequipments.com`;

// ── MAIN MODAL ────────────────────────────────────────────────────────────────
export default function CreateQuoteModal({ open, onClose, enquiry, onSuccess }) {
  const fileRef = useRef()
  const [step, setStep] = useState(1)
  const [activeTab, setActiveTab] = useState('documents')
  const [showProductModal, setShowProductModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [coveringLetterTo, setCoveringLetterTo] = useState('')
  const [coveringLetterSubject, setCoveringLetterSubject] = useState('Introduction of Steam Equipments Limited and Submission of Company Credentials')
  const [coveringLetterBody, setCoveringLetterBody] = useState('')
  

  // Customer snapshot — read from enquiry.customer_snapshot JSON field
  const [cust, setCust] = useState({})

  // Step 2
  const [currency, setCurrency] = useState('INR')
  const [exchangeRate, setExchangeRate] = useState(1)
  const [quotationType, setQuotationType] = useState('Projects')
  const [lineItems, setLineItems] = useState([])
  const [terms, setTerms] = useState(defaultTerms())
  const [followUps, setFollowUps] = useState([])
  const [files, setFiles] = useState([])
  const [quoteDocs, setQuoteDocs] = useState([
    { id: 'profile', name: 'Company Profile', file: null, isEdit: false },
    { id: 'capability', name: 'Manufacturing Capability and Quality Assurance', file: null, isEdit: false },
    { id: 'references', name: 'Customer & Project References', file: null, isEdit: false }
  ])
  const [scopeOfSupply, setScopeOfSupply] = useState([])
  const [scopeBoundary, setScopeBoundary] = useState({
    'Design & Engineering': false,
    'Manufacturing': false,
    'Factory Acceptance Test (FAT)': false,
    'Documentation': false,
    'Comissioning suppport': false,
    'Civil Work & foundation': false,
    'Electrical cabling & power supply': false,
    'Instrument air': false,
    'Water supply': false,
    'Plant Operator': false
  })
  const [techCompliance, setTechCompliance] = useState([])
  const [exclusionsDeliverables, setExclusionsDeliverables] = useState({
    'GA Drawings, P&ID, Hook-up Drawings': false,
    'Foundation Drawings & Wiring Diagram': false,
    'Datasheets & O&M Manual': false,
    'Calibration & Test Certificates': false,
    'Packing List': false,
    'Commissioning Report': false,
    'Civil Work & Foundation': false,
    'Cable laying & power supply': false,
    'Compressed air & water supply': false,
    'Building modification': false,
    'Third-party inspection charges': false,
    'Custom duties & local taxes': false
  })
  const [warrantyMatrix, setWarrantyMatrix] = useState({
    'Mechanical components': '18 months from invoice / 12 months from commissioning, whichever earlier',
    'Electrical components': '18 months from invoice / 12 months from commissioning, whichever earlier',
    'Software': '12 months',
    'Consumables (chemicals, gases)': 'Excluded',
    'Glass sensors': 'Excluded'
  })
  const [recommendedSpares, setRecommendedSpares] = useState([])
  const [afterSalesSupport, setAfterSalesSupport] = useState({
    '24×7 Support': false,
    'Remote Support': false,
    'Annual Maintenance Contract': false,
    'Calibration': false,
    'Operator Training': false,
    'Site Visits': false,
    'Emergency Breakdown': false
  })
  const [proposalIndex, setProposalIndex] = useState({
    'Company Profile & Steam Equipments': true,
    'Manufacturing Capability & Quality Assurance': true,
    'Customer & Project References': true,
    'Covering Letter': true,
    'Scope of Supply & Scope Matrix': true,
    'Technical Compliance Matrix': true,
    'Product Description': true,
    'Price Schedule': true,
    'Commercial Terms & Conditions': true,
    'Exclusions & List of Deliverables': true,
    'Warranty Spares & After Sales Support': true,
    'Escalation Matrix': true
  })

  // Reset when modal opens — read from customer_snapshot
  useEffect(() => {
    if (!open || !enquiry) return

    const fetchCustomerDetails = async () => {
      try {
        // Fetch customer details using the customer ID from enquiry
        const response = await api.get(`/customers/${enquiry.customer}/`)
        const customerData = response.data
        
        // Find billing/shipping addresses if they exist
        const billingAddress = customerData.addresses?.find(addr => addr.address_type === 'BILLING') || {}
        const shippingAddress = customerData.addresses?.find(addr => addr.address_type === 'SHIPPING') || {}
        
        const pocName = enquiry.poc_name || enquiry.poc_detail?.name || customerData.pocs?.find(poc => poc.is_primary)?.name || customerData.pocs?.[0]?.name || ''
        const pocEmail = enquiry.poc_email || enquiry.poc_detail?.email || customerData.email || ''
        const pocPhone = enquiry.poc_phone || enquiry.poc_detail?.phone || customerData.telephone_primary || ''
        const pocDesignation = enquiry.poc_designation || enquiry.poc_detail?.designation || ''

        setCust({
          entity_name: customerData.company_name || '',
          contact_person: pocName,
          poc_designation: pocDesignation,
          email: pocEmail,
          phone_landline: customerData.telephone_secondary || '',
          phone_mobile: pocPhone,
          country: billingAddress.country || shippingAddress.country || customerData.country || '',
          city: billingAddress.city || shippingAddress.city || customerData.city || '',
          state: billingAddress.state || shippingAddress.state || customerData.state || '',
          address: billingAddress.address_line || shippingAddress.address_line || '',
        })
        const toText = `To,
${pocName}
${customerData.company_name || ''}
${billingAddress.address_line || shippingAddress.address_line || ''}
${billingAddress.city || shippingAddress.city || customerData.city || ''}${billingAddress.state || shippingAddress.state || customerData.state ? ', ' + (billingAddress.state || shippingAddress.state || customerData.state) : ''}${billingAddress.country || shippingAddress.country || customerData.country ? ' — ' + (billingAddress.country || shippingAddress.country || customerData.country) : ''}`
        setCoveringLetterTo(toText)
      } catch (error) {
        console.error('Failed to fetch customer details:', error)
        // Fallback to empty customer data
        setCust({
          entity_name: '', contact_person: '', email: '',
          phone_landline: '', phone_mobile: '',
          country: '', city: '', state: '', address: ''
        })
      }
    }
  
    fetchCustomerDetails()
    
    // Reset other states
    setStep(1)
    setActiveTab('documents')
    setLineItems([])
    setFollowUps([])
    setFiles([])
    setCurrency(enquiry.currency || 'INR')
    setTerms(defaultTerms())
    setCoveringLetterTo('')
    setCoveringLetterSubject('Introduction of Steam Equipments Limited and Submission of Company Credentials')
    setCoveringLetterBody(defaultCoveringLetterBody(enquiry?.assigned_to_name))
    setQuotationType('Projects')
    setScopeOfSupply([])
    setScopeBoundary({
      'Design & Engineering': false,
      'Manufacturing': false,
      'Factory Acceptance Test (FAT)': false,
      'Documentation': false,
      'Comissioning suppport': false,
      'Civil Work & foundation': false,
      'Electrical cabling & power supply': false,
      'Instrument air': false,
      'Water supply': false,
      'Plant Operator': false
    })
    setTechCompliance([])
    setExclusionsDeliverables({
      'GA Drawings, P&ID, Hook-up Drawings': false,
      'Foundation Drawings & Wiring Diagram': false,
      'Datasheets & O&M Manual': false,
      'Calibration & Test Certificates': false,
      'Packing List': false,
      'Commissioning Report': false,
      'Civil Work & Foundation': false,
      'Cable laying & power supply': false,
      'Compressed air & water supply': false,
      'Building modification': false,
      'Third-party inspection charges': false,
      'Custom duties & local taxes': false
    })
    setWarrantyMatrix({
      'Mechanical components': '18 months from invoice / 12 months from commissioning, whichever earlier',
      'Electrical components': '18 months from invoice / 12 months from commissioning, whichever earlier',
      'Software': '12 months',
      'Consumables (chemicals, gases)': 'Excluded',
      'Glass sensors': 'Excluded'
    })
    setRecommendedSpares([])
    setAfterSalesSupport({
      '24×7 Support': false,
      'Remote Support': false,
      'Annual Maintenance Contract': false,
      'Calibration': false,
      'Operator Training': false,
      'Site Visits': false,
      'Emergency Breakdown': false
    })
    setProposalIndex({
      'Company Profile & Steam Equipments': true,
      'Manufacturing Capability & Quality Assurance': true,
      'Customer & Project References': true,
      'Covering Letter': true,
      'Scope of Supply & Scope Matrix': true,
      'Technical Compliance Matrix': true,
      'Product Description': true,
      'Price Schedule': true,
      'Commercial Terms & Conditions': true,
      'Exclusions & List of Deliverables': true,
      'Warranty Spares & After Sales Support': true,
      'Escalation Matrix': true
    })
    setQuoteDocs([
      { id: 'profile', name: 'Company Profile', file: null, isEdit: false },
      { id: 'capability', name: 'Manufacturing Capability and Quality Assurance', file: null, isEdit: false },
      { id: 'references', name: 'Customer & Project References', file: null, isEdit: false }
    ])

    const fetchDefaultDocuments = async () => {
      try {
        const res = await api.get('/documents/letterhead/')
        const lh = res.data
        if (lh.configured) {
          setQuoteDocs(prev => prev.map(doc => {
            let defaultUrl = null
            if (doc.id === 'profile') defaultUrl = lh.default_company_profile_url
            if (doc.id === 'capability') defaultUrl = lh.default_manufacturing_capability_url
            if (doc.id === 'references') defaultUrl = lh.default_customer_references_url
            
            if (defaultUrl) {
              const filename = defaultUrl.split('/').pop()
              return {
                ...doc,
                existing: {
                  id: 'default',
                  name: decodeURIComponent(filename),
                  url: defaultUrl
                }
              }
            }
            return doc
          }))
        }
      } catch (err) {
        console.error('Failed to fetch default documents:', err)
      }
    }

    fetchDefaultDocuments()

    const cs = enquiry.customer_snapshot || {}
    setCust({
      entity_name:    cs.company_name || '',
      contact_person: cs.poc_name || cs.contact_person || '',
      email:          cs.email || '',
      phone_landline: cs.landline || cs.phone_landline || '',
      phone_mobile:   cs.phone || cs.phone_mobile || '',
      country:        cs.country || '',
      city:           cs.city || '',
      state:          cs.state || '',
      address:        cs.address || cs.detailed_address || '',
    })
  }, [open, enquiry])

  if (!open || !enquiry) return null

  const totalOrderValue = lineItems.reduce((s, i) => s + (Number(i.line_total) || 0), 0)
  const totalTax = lineItems.reduce((s, i) => s + (Number(i.tax_amount) || 0), 0)
  const grandTotal = totalOrderValue + totalTax

  // Follow-up helpers
  const addFollowUp = () => setFollowUps(p => [...p, { follow_up_date: '', contact_person: '', contact_phone: '', contact_email: '', remarks: '' }])
  const setFU = (i, k, v) => setFollowUps(p => p.map((fu, idx) => idx === i ? { ...fu, [k]: v } : fu))
  const removeFU = i => setFollowUps(p => p.filter((_, idx) => idx !== i))

  // Payment milestone helpers (clause 10 — Terms of Payment)
  const addMilestone = () => setTerms(p => ({ ...p, payment_milestones: [...(p.payment_milestones || []), { option: 'with_po', percentage: '' }] }))
  const updateMilestone = (i, patch) => setTerms(p => ({ ...p, payment_milestones: p.payment_milestones.map((m, idx) => idx === i ? { ...m, ...patch } : m) }))
  const removeMilestone = i => setTerms(p => ({ ...p, payment_milestones: p.payment_milestones.filter((_, idx) => idx !== i) }))
  const paymentTotal = (terms.payment_milestones || []).reduce((s, m) => s + (Number(m.percentage) || 0), 0)

  const renderPlaceholderTab = (title, description) => (
    <div style={{
      border: '1px solid #e5e7eb',
      borderRadius: 8,
      padding: 24,
      background: '#f9fafb',
      fontFamily: FONT,
      color: '#374151',
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
      marginBottom: 16
    }}>
      <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: PRIMARY }}>{title}</h3>
      <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5, color: '#4b5563' }}>
        {description}
      </p>
      <div style={{
        marginTop: 8,
        padding: '10px 14px',
        borderLeft: `3px solid ${PRIMARY}`,
        background: '#fff',
        borderRadius: '0 6px 6px 0',
        fontSize: '12px',
        color: '#6b7280',
        fontWeight: 500
      }}>
        Note: This section is automatically appended and formatted in the generated PDF proposal using the default template.
      </div>
    </div>
  )

  // Special note helpers (clause 11 — Special Notes)
  const addSpecialNote = () => setTerms(p => ({ ...p, special_notes: [...(p.special_notes || []), { option: 'nil', percentage: '', label: '' }] }))
  const updateSpecialNote = (i, patch) => setTerms(p => ({ ...p, special_notes: p.special_notes.map((m, idx) => idx === i ? { ...m, ...patch } : m) }))
  const removeSpecialNote = i => setTerms(p => ({ ...p, special_notes: p.special_notes.filter((_, idx) => idx !== i) }))

  const handleStepChange = (newStep) => {setStep(newStep) }

  const handleFileAdd = e => { 
  const newFiles = Array.from(e.target.files)
  console.log('Adding files:', newFiles) // Debug log
  setFiles(prev => [...prev, ...newFiles])
  e.target.value = '' // Reset input
}

  // Add this removeFile function
  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, idx) => idx !== index))
  }

  const handleSubmit = async () => {
    if (lineItems.length === 0) { alert('Please add at least one product'); return }

    // Validate commercial terms
    if (terms.delivery_period_weeks && Number(terms.delivery_period_weeks) < 0) {
      alert("Delivery Weeks can't be negative");
      return;
    }
    if (terms.payment_milestones && terms.payment_milestones.some(m => Number(m.percentage) < 0)) {
      alert("Payment Milestone percentage can't be negative");
      return;
    }
    if (terms.special_notes && terms.special_notes.some(n => Number(n.percentage) < 0)) {
      alert("Special Note percentage can't be negative");
      return;
    }
    if (terms.commissioning_support && terms.commissioning_support !== 'Not Applicable') {
      if (terms.commissioning_visits && Number(terms.commissioning_visits) < 0) {
        alert("Commissioning visits can't be negative");
        return;
      }
      if (terms.commissioning_days && Number(terms.commissioning_days) < 0) {
        alert("Commissioning total days can't be negative");
        return;
      }
    }
    if (terms.po_cancellation_days && Number(terms.po_cancellation_days) < 0) {
      alert("PO Cancellation days can't be negative");
      return;
    }
    if (terms.cost_over_run_days && Number(terms.cost_over_run_days) < 0) {
      alert("Cost Over Run days can't be negative");
      return;
    }

    if (recommendedSpares && recommendedSpares.some(s => s.recommended_qty && String(s.recommended_qty).trim().startsWith('-'))) {
      alert("Recommended Qty can't be negative");
      return;
    }
    if (recommendedSpares && recommendedSpares.some(s => s.lead_time && String(s.lead_time).trim().startsWith('-'))) {
      alert("Lead Time can't be negative");
      return;
    }

    if (submitting) return
    setSubmitting(true)
    try {
    const payload = {
      enquiry: enquiry.id,
      customer: enquiry.customer,
      currency,
      exchange_rate: exchangeRate || 1,
      quotation_type: quotationType,
      line_items: lineItems.map(item => ({
        job_code: item.job_code || '',
        customer_part_no: item.customer_part_no || '',
        part_no: item.part_no || '',
        product_name_snapshot: item.product_name_snapshot,
        description_snapshot: item.description_snapshot || '',
        hsn_snapshot: item.hsn_snapshot || '',
        unit_snapshot: item.unit_snapshot || 'NOS',
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        tax_percent: Number(item.tax_percent) || 0,
        tax_group_code: item.tax_group_code || '',
      })),
      terms: buildTermsPayload(terms),
      follow_ups: followUps
        .filter(fu => fu.follow_up_date?.trim())
        .map(fu => ({
          follow_up_date: fu.follow_up_date,
          contact_person: fu.contact_person || '',
          contact_phone: fu.contact_phone || '',
          contact_email: fu.contact_email || '',
          remarks: fu.remarks || '',
        })),
      default_docs_to_copy: quoteDocs
        .filter(doc => doc.existing && doc.existing.id === 'default')
        .map(doc => doc.id),
      scope_of_supply: scopeOfSupply.filter(x => x.item && x.item.trim()),
      scope_boundary_matrix: scopeBoundary,
      technical_compliance: techCompliance.filter(x => x.customer_specification && x.customer_specification.trim()),
      exclusions_deliverables: exclusionsDeliverables,
      warranty_matrix: warrantyMatrix,
      recommended_spares: recommendedSpares.filter(x => x.spare && x.spare.trim()),
      after_sales_support: afterSalesSupport,
      proposal_index: proposalIndex,
      covering_letter_to: coveringLetterTo,
      covering_letter_subject: coveringLetterSubject,
      covering_letter_body: coveringLetterBody,
    }

    // Create quotation first
    const createRes = await api.post('/quotations/', payload)
    const quotationData = createRes.data
    const quotationId = quotationData.id || quotationData.uuid || quotationData.quotation_id

    if (!quotationId) throw new Error('No id found in create response')

    // Rename category files to keep type association and upload them
    const docFilesToUpload = quoteDocs
      .filter(d => d.file)
      .map(d => {
        const orig = d.file
        return new File([orig], `${d.name} - ${orig.name}`, { type: orig.type })
      })

    const allFilesToUpload = [...files, ...docFilesToUpload]

    // Upload files using the upload_file endpoint
    if (allFilesToUpload.length > 0) {
      for (const file of allFilesToUpload) {
        try {
          const fd = new FormData()
          fd.append('file', file)
          await api.post(`/quotations/${quotationId}/upload_file/`, fd, { 
            headers: { 'Content-Type': 'multipart/form-data' } 
          })
        } catch (uploadErr) {
          console.error(`Upload failed for ${file.name}:`, uploadErr?.response?.data || uploadErr)
        }
      }
    }

    onSuccess?.({ 
      quotationNumber: quotationData.quotation_number, 
      enquiryNumber: enquiry.enquiry_number, 
      quotationId 
    })
    onClose()
  } catch (err) {
    const data = err?.response?.data
    let msg = 'Failed to create quotation'
    if (data) {
      if (typeof data === 'string') {
        msg = data
      } else if (data.detail) {
        msg = data.detail
      } else if (Array.isArray(data.non_field_errors) && data.non_field_errors.length) {
        msg = data.non_field_errors[0]
      } else if (typeof data === 'object') {
        const parts = Object.entries(data).map(([k, v]) => {
          const val = Array.isArray(v) ? v.join(', ') : (typeof v === 'string' ? v : JSON.stringify(v))
          return `${k}: ${val}`
        })
        if (parts.length) msg = parts.join('\n')
      }
    } else if (err.message) {
      msg = err.message
    }
    console.error('Create quotation failed:', data || err)
    alert(msg)
  } finally {
    setSubmitting(false)
  }
}

  // Delete a single line item
  const handleDeleteItem = (index) => {
    setLineItems(prev => prev.filter((_, i) => i !== index))
  }

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(10,20,35,0.45)', zIndex: 1000 }} />

      {/* Add Products Modal */}
      {showProductModal && (
        <AddProductsModal
          open={showProductModal}
          onClose={() => setShowProductModal(false)}
          initialItems={lineItems}
          onSave={items => {
            setLineItems(items)
            setShowProductModal(false)
          }}
          currency={currency}
        />
      )}

      {/* Main modal */}
      <div style={{
        position: 'fixed', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        background: '#fff', borderRadius: 14,
        width: '92%', maxWidth: 920,
        maxHeight: '92vh',
        display: 'flex', flexDirection: 'column',
        zIndex: 1001, fontFamily: FONT,
        boxShadow: '0 24px 80px rgba(0,0,0,0.22)',
      }}>
        {/* Header */}
        <div style={{ padding: '20px 28px 16px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <span style={{ fontWeight: 700, fontSize: '18px', color: PRIMARY, fontFamily: FONT }}>Create Internal Quote</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', display: 'flex' }}>
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" /></svg>
          </button>
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
           <StepIndicator step={step} onStepChange={handleStepChange} />

          {/* ── STEP 1: Customer Details ── */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

              {/* Enquiry # ↔ Quotation # */}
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

              {/* Customer Details — all read-only, pre-filled from snapshot */}
              <div>
                <div style={sectionTitle}>Customer Details</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <FL label="Entity Name" gray>
                      <input style={readonlyStyle} value={cust.entity_name} readOnly />
                    </FL>
                    <FL label="Contact Person" gray>
                      <input style={readonlyStyle} value={cust.contact_person} readOnly />
                    </FL>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                    <FL label="Email ID" gray>
                      <input style={readonlyStyle} value={cust.email} readOnly />
                    </FL>
                    <FL label="Phone (Landline)" gray>
                      <input style={readonlyStyle} value={cust.phone_landline} readOnly />
                    </FL>
                    <FL label="Phone (Mobile)" gray>
                      <input style={readonlyStyle} value={cust.phone_mobile} readOnly />
                    </FL>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                    <FL label="Country" gray>
                      <input style={readonlyStyle} value={cust.country} readOnly />
                    </FL>
                    <FL label="City" gray>
                      <input style={readonlyStyle} value={cust.city} readOnly />
                    </FL>
                    <FL label="State" gray>
                      <input style={readonlyStyle} value={cust.state} readOnly />
                    </FL>
                  </div>
                  <FL label="Detailed Address" gray>
                    <textarea style={{ ...readonlyStyle, resize: 'none', minHeight: 72 }} value={cust.address} readOnly />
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
                  <FL label="Enquiry Number" gray><input style={readonlyStyle} value={enquiry.enquiry_number} readOnly /></FL>
                  <div style={{ display: 'flex', alignItems: 'center', paddingBottom: 2 }}>
                    <svg width="60" height="12" viewBox="0 0 60 12">
                      <line x1="0" y1="6" x2="54" y2="6" stroke={PRIMARY} strokeWidth="1.5" strokeDasharray="5,3" />
                      <path d="M54 2L60 6L54 10" fill="none" stroke={PRIMARY} strokeWidth="1.5" />
                    </svg>
                  </div>
                  <FL label="Quotation Number" gray><input style={readonlyStyle} value="Auto-generated" readOnly /></FL>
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
                    </select>
                  </FL>
                  <div></div>
                </div>
              </div>

              {/* Tabs */}
              <div>
                <div style={sectionTitle}>Quotation Details</div>
                <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #e5e7eb', marginBottom: 20, overflowX: 'auto', paddingBottom: '4px' }}>
                  {[
                    ['documents', 'Quotation Documents'],
                    ['covering_letter', 'Covering Letter'],
                    ['scope_matrix', 'Scope of Supply and Scope Matrix'],
                    ['technical_compliance', 'Technical Compliance Matrix'],
                    ['products', 'Product Details'],
                    ['terms', 'Commercial Terms and Conditions'],
                    ['exclusions', 'Exclusions & List of Deliverables'],
                    ['warranty_support', 'Warranty, Spares & After Sales Support'],
                    ['followup', 'Follow Up'],
                    ['files', 'Files'],
                    ['proposal_index', 'Proposal Index'],
                  ].map(([key, label]) => (
                    <button key={key} onClick={() => setActiveTab(key)} style={{
                      padding: '10px 16px', background: 'none', border: 'none',
                      cursor: 'pointer', fontFamily: FONT, fontSize: '13px',
                      fontWeight: activeTab === key ? 700 : 400,
                      color: activeTab === key ? PRIMARY : '#6b7280',
                      borderBottom: `2px solid ${activeTab === key ? PRIMARY : 'transparent'}`,
                      marginBottom: -1, whiteSpace: 'nowrap',
                    }}>
                      {label}
                    </button>
                  ))}
                </div>

                {/* ── Quotation Documents tab ── */}
                {activeTab === 'documents' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>Quotation Documents List</span>
                      <button
                        onClick={() => {
                          setQuoteDocs(prev => [...prev, { name: '', file: null, isEdit: true, tempName: '' }])
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 12px',
                          border: 'none',
                          borderRadius: 6,
                          background: PRIMARY,
                          color: '#fff',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          fontFamily: FONT
                        }}
                      >
                        <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                        Add Document
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {quoteDocs.map((doc, idx) => (
                        <div key={idx} style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 16px',
                          border: '1px solid #e5e7eb',
                          borderRadius: 8,
                          background: '#f9fafb',
                          fontFamily: FONT
                        }}>
                          {doc.isEdit ? (
                            <div style={{ display: 'flex', gap: 10, flex: 1, alignItems: 'center' }}>
                              <input
                                type="text"
                                style={{ ...inputStyle, padding: '8px 12px' }}
                                placeholder="Enter Document Name"
                                value={doc.tempName || ''}
                                onChange={e => {
                                  setQuoteDocs(prev => prev.map((d, i) => i === idx ? { ...d, tempName: e.target.value } : d))
                                }}
                                onKeyDown={e => {
                                  if (e.key === 'Enter') {
                                    if (!doc.tempName?.trim()) { alert('Document name cannot be empty'); return }
                                    setQuoteDocs(prev => prev.map((d, i) => i === idx ? { ...d, name: d.tempName, isEdit: false } : d))
                                  }
                                }}
                              />
                              <button
                                onClick={() => {
                                  if (!doc.tempName?.trim()) { alert('Document name cannot be empty'); return }
                                  setQuoteDocs(prev => prev.map((d, i) => i === idx ? { ...d, name: d.tempName, isEdit: false } : d))
                                }}
                                style={{
                                  padding: '8px 16px',
                                  background: PRIMARY,
                                  color: '#fff',
                                  border: 'none',
                                  borderRadius: 6,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  fontFamily: FONT,
                                  fontSize: '12.5px'
                                }}
                              >
                                Save
                              </button>
                              <button
                                onClick={() => {
                                  setQuoteDocs(prev => prev.filter((_, i) => i !== idx))
                                }}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: '#ef4444',
                                  cursor: 'pointer',
                                  padding: 4,
                                  fontFamily: FONT,
                                  fontSize: '12.5px'
                                }}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#374151' }}>{doc.name}</span>
                                {doc.file && (
                                  <span style={{ fontSize: '11.5px', color: '#10b981', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><polyline points="20 6 9 17 4 12"/></svg>
                                    {doc.file.name}
                                  </span>
                                )}
                                {doc.existing && (
                                  <span style={{ fontSize: '11.5px', color: '#122C41', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                                    {doc.existing.id === 'default' ? 'Default Document' : doc.existing.name} (Attached)
                                  </span>
                                )}
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                {doc.file ? (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <button
                                      onClick={() => {
                                        const url = URL.createObjectURL(doc.file)
                                        window.open(url, '_blank')
                                      }}
                                      style={{
                                        background: 'none',
                                        border: 'none',
                                        color: '#4b5563',
                                        cursor: 'pointer',
                                        fontSize: '12.5px',
                                        fontFamily: FONT,
                                        fontWeight: 500,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 4
                                      }}
                                    >
                                      <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                      Preview
                                    </button>
                                    <button
                                      onClick={() => {
                                        setQuoteDocs(prev => prev.map((d, i) => i === idx ? { ...d, file: null } : d))
                                      }}
                                      style={{
                                        background: 'none',
                                        border: 'none',
                                        color: '#ef4444',
                                        cursor: 'pointer',
                                        fontSize: '12.5px',
                                        fontFamily: FONT,
                                        fontWeight: 500
                                      }}
                                    >
                                      Remove File
                                    </button>
                                  </div>
                                ) : doc.existing ? (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <a
                                      href={doc.existing.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        color: '#6b7280',
                                        fontSize: '12.5px',
                                        fontFamily: FONT,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 4
                                      }}
                                    >
                                      <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                      Preview
                                    </a>
                                    <button
                                      onClick={() => {
                                        setQuoteDocs(prev => prev.map((d, i) => i === idx ? { ...d, existing: null } : d))
                                      }}
                                      style={{
                                        background: 'none',
                                        border: 'none',
                                        color: '#ef4444',
                                        cursor: 'pointer',
                                        fontSize: '12.5px',
                                        fontFamily: FONT,
                                        fontWeight: 500
                                      }}
                                    >
                                      Remove
                                    </button>
                                  </div>
                                ) : (
                                  <label style={{
                                    padding: '6px 12px',
                                    border: `1px solid ${PRIMARY}`,
                                    borderRadius: 6,
                                    color: PRIMARY,
                                    background: '#fff',
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    fontFamily: FONT
                                  }}>
                                    Attach File
                                    <input
                                      type="file"
                                      style={{ display: 'none' }}
                                      onChange={e => {
                                        const f = e.target.files[0]
                                        if (f) {
                                          setQuoteDocs(prev => prev.map((d, i) => i === idx ? { ...d, file: f } : d))
                                        }
                                      }}
                                    />
                                  </label>
                                )}
                                
                                  <button
                                    onClick={() => {
                                      setQuoteDocs(prev => prev.filter((_, i) => i !== idx))
                                    }}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#ef4444',
                                      cursor: 'pointer',
                                      padding: 4
                                    }}
                                    title="Delete Document"
                                  >
                                    <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                  </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'covering_letter' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div>
                      <h4 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>Covering Letter Fields</h4>
                      <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#6b7280', fontFamily: FONT }}>
                        Fill in or customize the covering letter fields below. If left blank, they will automatically fall back to the default company credentials.
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, color: '#374151', fontFamily: FONT }}>To / Recipient Field</label>
                        <textarea
                          rows={4}
                          value={coveringLetterTo}
                          onChange={(e) => setCoveringLetterTo(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 14px',
                            border: '1px solid #d1d5db',
                            borderRadius: '6px',
                            fontFamily: FONT,
                            fontSize: '13px',
                            color: '#232323',
                            outline: 'none',
                            resize: 'vertical',
                          }}
                          placeholder="e.g. To,\nName\nCompany Name\nAddress..."
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, color: '#374151', fontFamily: FONT }}>Subject Field</label>
                        <input
                          type="text"
                          value={coveringLetterSubject}
                          onChange={(e) => setCoveringLetterSubject(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 14px',
                            border: '1px solid #d1d5db',
                            borderRadius: '6px',
                            fontFamily: FONT,
                            fontSize: '13px',
                            color: '#232323',
                            outline: 'none',
                          }}
                          placeholder="Subject line..."
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, color: '#374151', fontFamily: FONT }}>Letter Body Field</label>
                        <textarea
                          rows={12}
                          value={coveringLetterBody}
                          onChange={(e) => setCoveringLetterBody(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 14px',
                            border: '1px solid #d1d5db',
                            borderRadius: '6px',
                            fontFamily: FONT,
                            fontSize: '13px',
                            color: '#232323',
                            outline: 'none',
                            resize: 'vertical',
                            lineHeight: '1.5',
                          }}
                          placeholder="Dear Sir/Madam, ..."
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'scope_matrix' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    {/* Scope of Supply Section */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>Scope of Supply</h4>
                        <button
                          onClick={() => setScopeOfSupply(prev => [...prev, { item: '', qty: '' }])}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '6px 14px',
                            border: `1px solid ${PRIMARY}`,
                            borderRadius: 6,
                            background: '#fff',
                            color: PRIMARY,
                            fontSize: '12.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            fontFamily: FONT
                          }}
                        >
                          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 5v14M5 12h14"/></svg>
                          Add Supply Item
                        </button>
                      </div>

                      {scopeOfSupply.length === 0 ? (
                        <div style={{ border: '1px dashed #e2e8f0', borderRadius: 8, padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px', fontFamily: FONT }}>
                          No supply items added. Click "Add Supply Item" to populate the scope of supply.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {scopeOfSupply.map((row, idx) => (
                            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <div style={{ flex: 3 }}>
                                <input
                                  type="text"
                                  placeholder="Item description (e.g. Steam Pressure Reducing Station)"
                                  value={row.item}
                                  onChange={e => {
                                    const val = e.target.value
                                    setScopeOfSupply(prev => prev.map((r, i) => i === idx ? { ...r, item: val } : r))
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: 6,
                                    fontSize: '13px',
                                    fontFamily: FONT,
                                    color: '#334155'
                                  }}
                                />
                              </div>
                              <div style={{ flex: 1 }}>
                                <input
                                  type="text"
                                  placeholder="Qty (e.g. 1 Set)"
                                  value={row.qty}
                                  onChange={e => {
                                    const val = e.target.value
                                    setScopeOfSupply(prev => prev.map((r, i) => i === idx ? { ...r, qty: val } : r))
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: 6,
                                    fontSize: '13px',
                                    fontFamily: FONT,
                                    color: '#334155'
                                  }}
                                />
                              </div>
                              <button
                                onClick={() => setScopeOfSupply(prev => prev.filter((_, i) => i !== idx))}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  color: '#ef4444',
                                  padding: 4,
                                  display: 'flex',
                                  alignItems: 'center'
                                }}
                              >
                                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <hr style={{ border: 0, borderTop: '1px solid #f1f5f9', margin: 0 }} />

                    {/* Scope Boundary Matrix Section */}
                    <div>
                      <h4 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>Scope Boundary Matrix</h4>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                        {/* Interactive Selector */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, fontFamily: FONT }}>Select items included in your scope:</span>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '280px', overflowY: 'auto', paddingRight: 6 }}>
                            {Object.keys(scopeBoundary).map((key) => (
                              <label key={key} style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                                padding: '8px 12px',
                                background: scopeBoundary[key] ? '#eff6ff' : '#f8fafc',
                                border: `1px solid ${scopeBoundary[key] ? '#bfdbfe' : '#e2e8f0'}`,
                                borderRadius: 6,
                                cursor: 'pointer',
                                fontSize: '13px',
                                fontFamily: FONT,
                                color: scopeBoundary[key] ? '#1e40af' : '#475569',
                                fontWeight: scopeBoundary[key] ? 600 : 500,
                                transition: 'all 0.15s ease'
                              }}>
                                <input
                                  type="checkbox"
                                  checked={scopeBoundary[key]}
                                  onChange={e => {
                                    const checked = e.target.checked
                                    setScopeBoundary(prev => ({ ...prev, [key]: checked }))
                                  }}
                                  style={{
                                    width: '16px',
                                    height: '16px',
                                    accentColor: PRIMARY,
                                    cursor: 'pointer'
                                  }}
                                />
                                {key}
                              </label>
                            ))}
                          </div>
                        </div>

                        {/* Real-time Preview Table */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, fontFamily: FONT }}>Boundary Matrix Preview:</span>
                          <div style={{
                            border: '1px solid #e2e8f0',
                            borderRadius: 8,
                            overflow: 'hidden',
                            fontFamily: FONT
                          }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: '#f1f5f9', borderBottom: '1px solid #e2e8f0', padding: '10px 14px' }}>
                              <span style={{ fontWeight: 700, fontSize: '12.5px', color: '#334155' }}>Included</span>
                              <span style={{ fontWeight: 700, fontSize: '12.5px', color: '#334155' }}>Not Included</span>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', minHeight: '180px' }}>
                              {/* Included list */}
                              <div style={{ borderRight: '1px solid #e2e8f0', padding: '12px 14px', background: '#fff' }}>
                                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '12.5px', color: '#16a34a', lineHeight: '1.7', listStyleType: 'disc' }}>
                                  {Object.keys(scopeBoundary).filter(k => scopeBoundary[k]).map(k => (
                                    <li key={k} style={{ fontWeight: 500 }}>{k}</li>
                                  ))}
                                  {Object.keys(scopeBoundary).filter(k => scopeBoundary[k]).length === 0 && (
                                    <span style={{ color: '#94a3b8', fontSize: '12px', fontStyle: 'italic' }}>None selected</span>
                                  )}
                                </ul>
                              </div>
                              {/* Not Included list */}
                              <div style={{ padding: '12px 14px', background: '#fff' }}>
                                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '12.5px', color: '#dc2626', lineHeight: '1.7', listStyleType: 'disc' }}>
                                  {Object.keys(scopeBoundary).filter(k => !scopeBoundary[k]).map(k => (
                                    <li key={k} style={{ opacity: 0.8 }}>{k}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {activeTab === 'technical_compliance' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>Technical Compliance Matrix</h4>
                      <button
                        onClick={() => setTechCompliance(prev => [...prev, { customer_specification: '', compliance: 'Complied', remarks: '' }])}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 14px',
                          border: `1px solid ${PRIMARY}`,
                          borderRadius: 6,
                          background: '#fff',
                          color: PRIMARY,
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          fontFamily: FONT
                        }}
                      >
                        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 5v14M5 12h14"/></svg>
                        Add Specification Row
                      </button>
                    </div>

                    {techCompliance.length === 0 ? (
                      <div style={{ border: '1px dashed #e2e8f0', borderRadius: 8, padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px', fontFamily: FONT }}>
                        No compliance rows added. Click "Add Specification Row" to populate the technical compliance matrix.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'flex', gap: 12, padding: '0 4px', fontWeight: 600, fontSize: '12px', color: '#64748b', fontFamily: FONT }}>
                          <span style={{ flex: 2.5 }}>Customer Specification</span>
                          <span style={{ flex: 1 }}>Compliance</span>
                          <span style={{ flex: 2.5 }}>Remarks / Reference</span>
                          <span style={{ width: 24 }}></span>
                        </div>
                        {techCompliance.map((row, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ flex: 2.5 }}>
                              <input
                                type="text"
                                placeholder="Customer Specification (e.g. MOC of tubes: SS316L)"
                                value={row.customer_specification}
                                onChange={e => {
                                  const val = e.target.value
                                  setTechCompliance(prev => prev.map((r, i) => i === idx ? { ...r, customer_specification: val } : r))
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: 6,
                                  fontSize: '13px',
                                  fontFamily: FONT,
                                  color: '#334155'
                                }}
                              />
                            </div>
                            <div style={{ flex: 1 }}>
                              <select
                                value={row.compliance}
                                onChange={e => {
                                  const val = e.target.value
                                  setTechCompliance(prev => prev.map((r, i) => i === idx ? { ...r, compliance: val } : r))
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: 6,
                                  fontSize: '13px',
                                  fontFamily: FONT,
                                  color: '#334155',
                                  background: '#fff',
                                  cursor: 'pointer'
                                }}
                              >
                                <option value="Complied">Complied</option>
                                <option value="Deviation">Deviation</option>
                              </select>
                            </div>
                            <div style={{ flex: 2.5 }}>
                              <input
                                type="text"
                                placeholder="Remarks / Reference"
                                value={row.remarks}
                                onChange={e => {
                                  const val = e.target.value
                                  setTechCompliance(prev => prev.map((r, i) => i === idx ? { ...r, remarks: val } : r))
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: 6,
                                  fontSize: '13px',
                                  fontFamily: FONT,
                                  color: '#334155'
                                }}
                              />
                            </div>
                            <button
                              onClick={() => setTechCompliance(prev => prev.filter((_, i) => i !== idx))}
                              style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: '#ef4444',
                                padding: 4,
                                display: 'flex',
                                alignItems: 'center'
                              }}
                            >
                              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {activeTab === 'exclusions' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>Exclusions & List of Deliverables</h4>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                      {/* Interactive Selector */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, fontFamily: FONT }}>Select items included in Deliverables:</span>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '350px', overflowY: 'auto', paddingRight: 6 }}>
                          {Object.keys(exclusionsDeliverables).map((key) => (
                            <label key={key} style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              padding: '8px 12px',
                              background: exclusionsDeliverables[key] ? '#eff6ff' : '#f8fafc',
                              border: `1px solid ${exclusionsDeliverables[key] ? '#bfdbfe' : '#e2e8f0'}`,
                              borderRadius: 6,
                              cursor: 'pointer',
                              fontSize: '13px',
                              fontFamily: FONT,
                              color: exclusionsDeliverables[key] ? '#1e40af' : '#475569',
                              fontWeight: exclusionsDeliverables[key] ? 600 : 500,
                              transition: 'all 0.15s ease'
                            }}>
                              <input
                                type="checkbox"
                                checked={exclusionsDeliverables[key]}
                                onChange={e => {
                                  const checked = e.target.checked
                                  setExclusionsDeliverables(prev => ({ ...prev, [key]: checked }))
                                }}
                                style={{
                                  width: '16px',
                                  height: '16px',
                                  accentColor: PRIMARY,
                                  cursor: 'pointer'
                                }}
                              />
                              {key}
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Real-time Preview */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {/* Deliverables List */}
                        <div>
                          <span style={{ fontSize: '12.5px', color: '#334155', fontWeight: 700, fontFamily: FONT, display: 'block', marginBottom: 6 }}>LIST OF DELIVERABLES (Included)</span>
                          <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 14px', background: '#fff', minHeight: '100px' }}>
                            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '12.5px', color: '#16a34a', lineHeight: '1.7', listStyleType: 'disc' }}>
                              {Object.keys(exclusionsDeliverables).filter(k => exclusionsDeliverables[k]).map(k => (
                                <li key={k} style={{ fontWeight: 500 }}>{k}</li>
                              ))}
                              {Object.keys(exclusionsDeliverables).filter(k => exclusionsDeliverables[k]).length === 0 && (
                                <span style={{ color: '#94a3b8', fontSize: '12px', fontStyle: 'italic' }}>None selected</span>
                              )}
                            </ul>
                          </div>
                        </div>

                        {/* Exclusions List */}
                        <div>
                          <span style={{ fontSize: '12.5px', color: '#334155', fontWeight: 700, fontFamily: FONT, display: 'block', marginBottom: 6 }}>EXCLUSIONS (Not Included)</span>
                          <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 14px', background: '#fff', minHeight: '100px' }}>
                            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '12.5px', color: '#dc2626', lineHeight: '1.7', listStyleType: 'disc' }}>
                              {Object.keys(exclusionsDeliverables).filter(k => !exclusionsDeliverables[k]).map(k => (
                                <li key={k} style={{ opacity: 0.8 }}>{k}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {activeTab === 'warranty_support' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    {/* Warranty Matrix Section */}
                    <div>
                      <h4 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>WARRANTY MATRIX</h4>
                      <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', fontFamily: FONT, marginBottom: 12 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: '#f1f5f9', borderBottom: '1px solid #e2e8f0', padding: '10px 14px', fontWeight: 700, fontSize: '12.5px', color: '#334155' }}>
                          <span>ITEM</span>
                          <span>WARRANTY</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          {Object.keys(warrantyMatrix).map((key, idx) => (
                            <div key={key} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: idx < 4 ? '1px solid #e2e8f0' : 'none', padding: '10px 14px', alignItems: 'center', background: '#fff' }}>
                              <span style={{ fontSize: '13px', fontWeight: 500, color: '#334155' }}>{key}</span>
                              <select
                                value={warrantyMatrix[key]}
                                onChange={e => {
                                  const val = e.target.value
                                  setWarrantyMatrix(prev => ({ ...prev, [key]: val }))
                                }}
                                style={{
                                  width: '100%',
                                  padding: '6px 10px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: 6,
                                  fontSize: '13px',
                                  fontFamily: FONT,
                                  color: '#334155',
                                  background: '#fff',
                                  cursor: 'pointer'
                                }}
                              >
                                <option value="18 months from invoice / 12 months from commissioning, whichever earlier">18 months from invoice / 12 months from commissioning, whichever earlier</option>
                                <option value="12 months">12 months</option>
                                <option value="Excluded">Excluded</option>
                              </select>
                            </div>
                          ))}
                        </div>
                      </div>
                      <p style={{ margin: 0, fontSize: '11.5px', lineHeight: 1.5, color: '#64748b', fontStyle: 'italic' }}>
                        Warranty excludes damage resulting from mishandling, improper storage, negligence, unauthorized modifications or repairs,
                        misuse, abuse, accident, or operation not in accordance with our installation, operating, or maintenance instructions or by
                        personnel not authorized by us; defects or deterioration caused by corrosion, erosion, scaling, chemical attack. Warranty
                        extension and AMC options available on request.
                      </p>
                    </div>

                    <hr style={{ border: 0, borderTop: '1px solid #f1f5f9', margin: 0 }} />

                    {/* Recommended Spares Section */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>RECOMMENDED SPARES (2-YEAR OPERATION)</h4>
                        <button
                          onClick={() => setRecommendedSpares(prev => [...prev, { spare: '', type: 'Critical', recommended_qty: '', lead_time: '' }])}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '6px 14px',
                            border: `1px solid ${PRIMARY}`,
                            borderRadius: 6,
                            background: '#fff',
                            color: PRIMARY,
                            fontSize: '12.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            fontFamily: FONT
                          }}
                        >
                          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 5v14M5 12h14"/></svg>
                          Add Spare Item
                        </button>
                      </div>

                      {recommendedSpares.length === 0 ? (
                        <div style={{ border: '1px dashed #e2e8f0', borderRadius: 8, padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px', fontFamily: FONT }}>
                          No recommended spares added. Click "Add Spare Item" to list operational/commissioning spares.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <div style={{ display: 'flex', gap: 12, padding: '0 4px', fontWeight: 600, fontSize: '12px', color: '#64748b', fontFamily: FONT }}>
                            <span style={{ flex: 2 }}>SPARE</span>
                            <span style={{ flex: 1 }}>TYPE</span>
                            <span style={{ flex: 1.5 }}>RECOMMENDED QTY</span>
                            <span style={{ flex: 1 }}>LEAD TIME</span>
                            <span style={{ width: 24 }}></span>
                          </div>
                          {recommendedSpares.map((row, idx) => (
                            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <div style={{ flex: 2 }}>
                                <input
                                  type="text"
                                  placeholder="Spare element name"
                                  value={row.spare}
                                  onChange={e => {
                                    const val = e.target.value
                                    setRecommendedSpares(prev => prev.map((r, i) => i === idx ? { ...r, spare: val } : r))
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: 6,
                                    fontSize: '13px',
                                    fontFamily: FONT,
                                    color: '#334155'
                                  }}
                                />
                              </div>
                              <div style={{ flex: 1 }}>
                                <select
                                  value={row.type}
                                  onChange={e => {
                                    const val = e.target.value
                                    setRecommendedSpares(prev => prev.map((r, i) => i === idx ? { ...r, type: val } : r))
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: 6,
                                    fontSize: '13px',
                                    fontFamily: FONT,
                                    color: '#334155',
                                    background: '#fff',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <option value="Critical">Critical</option>
                                  <option value="Consumable">Consumable</option>
                                </select>
                              </div>
                              <div style={{ flex: 1.5 }}>
                                <input
                                  type="text"
                                  placeholder="e.g. 1 No. or 2 Sets"
                                  value={row.recommended_qty}
                                  onChange={e => {
                                    const val = e.target.value
                                    setRecommendedSpares(prev => prev.map((r, i) => i === idx ? { ...r, recommended_qty: val } : r))
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: 6,
                                    fontSize: '13px',
                                    fontFamily: FONT,
                                    color: '#334155'
                                  }}
                                />
                              </div>
                              <div style={{ flex: 1 }}>
                                <input
                                  type="text"
                                  placeholder="e.g. 4 weeks"
                                  value={row.lead_time}
                                  onChange={e => {
                                    const val = e.target.value
                                    setRecommendedSpares(prev => prev.map((r, i) => i === idx ? { ...r, lead_time: val } : r))
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: 6,
                                    fontSize: '13px',
                                    fontFamily: FONT,
                                    color: '#334155'
                                  }}
                                />
                              </div>
                              <button
                                onClick={() => setRecommendedSpares(prev => prev.filter((_, i) => i !== idx))}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  color: '#ef4444',
                                  padding: 4,
                                  display: 'flex',
                                  alignItems: 'center'
                                }}
                              >
                                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <hr style={{ border: 0, borderTop: '1px solid #f1f5f9', margin: 0 }} />

                    {/* After-Sales Support Section */}
                    <div>
                      <h4 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>AFTER-SALES SUPPORT</h4>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                        {Object.keys(afterSalesSupport).map(key => (
                          <div
                            key={key}
                            onClick={() => setAfterSalesSupport(prev => ({ ...prev, [key]: !prev[key] }))}
                            style={{
                              padding: '8px 16px',
                              background: afterSalesSupport[key] ? '#eff6ff' : '#f8fafc',
                              border: `1px solid ${afterSalesSupport[key] ? '#3b82f6' : '#cbd5e1'}`,
                              borderRadius: 20,
                              fontSize: '12.5px',
                              fontWeight: 600,
                              color: afterSalesSupport[key] ? '#1d4ed8' : '#475569',
                              cursor: 'pointer',
                              fontFamily: FONT,
                              userSelect: 'none',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {key}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {activeTab === 'proposal_index' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>PROPOSAL INDEX CONFIGURATION</h4>
                      <span style={{ fontSize: '12px', color: '#64748b', fontFamily: FONT, fontStyle: 'italic' }}>
                        Toggle sections to include/exclude them from the generated PDF report.
                      </span>
                    </div>

                    <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', fontFamily: FONT }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', fontSize: '13px' }}>
                        <thead>
                          <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0', color: '#475569', fontWeight: 700, textAlign: 'left' }}>
                            <th style={{ padding: '10px 14px', width: '80px' }}>SR.</th>
                            <th style={{ padding: '10px 14px' }}>SECTION NAME</th>
                            <th style={{ padding: '10px 14px', width: '100px', textAlign: 'center' }}>INCLUDE</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.keys(proposalIndex).map((key, index) => (
                            <tr key={key} style={{ borderBottom: index < Object.keys(proposalIndex).length - 1 ? '1px solid #e2e8f0' : 'none', color: '#334155' }}>
                              <td style={{ padding: '10px 14px', fontWeight: 600, color: '#64748b' }}>{index + 1}</td>
                              <td style={{ padding: '10px 14px', fontWeight: 500 }}>{key}</td>
                              <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={proposalIndex[key]}
                                  onChange={() => {
                                    setProposalIndex(prev => {
                                      const newVal = !prev[key]
                                      if (key === 'Product Description' || key === 'Price Schedule') {
                                        return {
                                          ...prev,
                                          'Product Description': newVal,
                                          'Price Schedule': newVal
                                        }
                                      }
                                      return {
                                        ...prev,
                                        [key]: newVal
                                      }
                                    })
                                  }}
                                  style={{
                                    width: '18px',
                                    height: '18px',
                                    cursor: 'pointer',
                                    accentColor: PRIMARY
                                  }}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ── Product Details tab ── */}
                {activeTab === 'products' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                      <div style={{ width: 150 }}>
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
                        <FL label="Value" gray>
                          <input style={readonlyStyle} readOnly value={grandTotal ? `${currency} ${formatINR(grandTotal)}` : `${currency} 0`} />
                        </FL>
                      </div>
                      <div style={{ flex: 1, minWidth: 280 }}>
                        <LiveExchangeRateWidget
                          currency={currency}
                          onSelectCurrency={setCurrency}
                          grandTotal={grandTotal}
                          onExchangeRateChange={setExchangeRate}
                        />
                      </div>
                      <div style={{ marginLeft: 'auto' }}>
                        <button onClick={() => setShowProductModal(true)} style={primaryBtn}>
                          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                          Manage Products
                        </button>
                      </div>
                    </div>

                    {lineItems.length === 0 ? (
                      <div style={{ border: '2px dashed #e5e7eb', borderRadius: 8, padding: '36px', textAlign: 'center', color: '#9ca3af', fontSize: '13px', fontFamily: FONT }}>
                        No products added yet. Click "Manage Products" to get started.
                      </div>
                    ) : (
                      <>
                        <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
                            <thead>
                              <tr style={{ background: PRIMARY }}>
                                {['Job Code', 'Cust. Part No', 'Part No.', 'Description', 'HSN Code', 'Quantity', 'Unit', 'Unit Price', 'Total', 'Tax Group Code', ''].map(h => (
                                  <th key={h} style={{ padding: '10px 10px', fontSize: '11px', fontWeight: 600, color: '#fff', textAlign: 'left', whiteSpace: 'nowrap', fontFamily: FONT }}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {lineItems.map((item, i) => (
                                <tr key={i} style={{ borderBottom: '1px solid #f0f0f0', background: i % 2 === 0 ? '#fafafa' : '#fff' }}>
                                  <td style={tdS}>{item.job_code || '—'}</td>
                                  <td style={tdS}>{item.customer_part_no || '—'}</td>
                                  <td style={tdS}>{item.part_no || '—'}</td>
                                  <td style={{ ...tdS, maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.product_name_snapshot}</td>
                                  <td style={tdS}>{item.hsn_snapshot || '—'}</td>
                                  <td style={tdS}>{item.quantity}</td>
                                  <td style={tdS}>{item.unit_snapshot}</td>
                                  <td style={tdS}>{currency === 'INR' ? '₹' : `${currency} `}{formatINR(item.unit_price)}</td>
                                  <td style={tdS}>{currency === 'INR' ? '₹' : `${currency} `}{formatINR(item.line_total)}</td>
                                  <td style={tdS}>{item.tax_group_code}</td>
                                  <td style={{ padding: '8px 10px' }}>
                                    <button 
                                      onClick={() => handleDeleteItem(i)} 
                                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex' }}
                                      title="Delete item"
                                    >
                                      <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                        <path d="M10 11v6M14 11v6" />
                                      </svg>
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div style={{ textAlign: 'center', padding: '11px 16px', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>
                            Total Order Value — {currency} {formatINR(totalOrderValue)} : {numToWords(totalOrderValue)}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* ── Commercial Terms tab ── */}
                {activeTab === 'terms' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>

                    {/* 1–4: Price / Packing / Freight / Insurance */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>1) Price Basis</p>
                        <ClauseDropdown options={CLAUSE_OPTIONS.price_basis}
                          value={terms.price_basis} onChange={v => setTerms(p => ({ ...p, price_basis: v }))} />
                      </div>

                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>2) Packing & Forwarding</p>
                        <ClauseDropdown options={CLAUSE_OPTIONS.packing_forwarding}
                          value={terms.packing_forwarding} onChange={v => setTerms(p => ({ ...p, packing_forwarding: v }))} />
                        {terms.packing_forwarding === 'Extra' && (
                          <div style={{ marginTop: 8 }}>
                            <FL label="Packing Extra %">
                              <input type="number" min="0" max="100" style={inputStyle}
                                value={terms.packing_extra_percentage}
                                onChange={e => setTerms(p => ({ ...p, packing_extra_percentage: e.target.value }))} />
                            </FL>
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>3) Freight</p>
                        <ClauseDropdown options={CLAUSE_OPTIONS.freight}
                          value={terms.freight} onChange={v => setTerms(p => ({ ...p, freight: v }))} />
                      </div>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>4) Insurance</p>
                        <ClauseDropdown options={CLAUSE_OPTIONS.insurance}
                          value={terms.insurance} onChange={v => setTerms(p => ({ ...p, insurance: v }))} />
                      </div>
                    </div>

                    {/* 5–6: GST / Drawing Approval */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>5) GST</p>
                        <ClauseDropdown options={CLAUSE_OPTIONS.gst_terms}
                          value={terms.gst_terms} onChange={v => setTerms(p => ({ ...p, gst_terms: v }))} />
                      </div>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>6) Drawing Approval / Manufacturing Clearance</p>
                        <ClauseDropdown options={CLAUSE_OPTIONS.drawing_approval}
                          value={terms.drawing_approval} onChange={v => setTerms(p => ({ ...p, drawing_approval: v }))} />
                      </div>
                    </div>

                    {/* 7: Delivery */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>7) Delivery</p>
                      <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 14 }}>
                        <FL label="Weeks">
                          <input type="number" min="0" style={inputStyle}
                            value={terms.delivery_period_weeks}
                            onChange={e => setTerms(p => ({ ...p, delivery_period_weeks: e.target.value }))} />
                        </FL>
                        <ClauseDropdown options={CLAUSE_OPTIONS.delivery_basis}
                          value={terms.delivery_basis} onChange={v => setTerms(p => ({ ...p, delivery_basis: v }))} />
                      </div>
                    </div>

                    {/* 8: Inspection & Dispatch Clearance */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>8) Inspection & Dispatch Clearance</p>
                      <ClauseDropdown options={CLAUSE_OPTIONS.inspection}
                        value={terms.inspection} onChange={v => setTerms(p => ({ ...p, inspection: v }))} />
                    </div>

                    {/* 9: Warranty */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>9) Warranty</p>
                      <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 90 }}
                        value={terms.warranty} onChange={e => setTerms(p => ({ ...p, warranty: e.target.value }))} />
                    </div>

                    {/* 10: Terms of Payment — multiple milestones */}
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
                          <div key={i} style={{ display: 'grid', gridTemplateColumns: '90px 1.5fr 1fr auto', gap: 10, alignItems: 'start' }}>
                            <FL label="%">
                              <input type="number" min="0" max="100" style={inputStyle}
                                value={m.percentage} onChange={e => updateMilestone(i, { percentage: e.target.value })} />
                            </FL>
                            <MilestoneDropdown value={m} onChange={patch => updateMilestone(i, patch)} />
                            {m.option === 'credit_days' && (
                              <FL label="Days">
                                <input type="number" min="0" style={inputStyle}
                                  value={m.days_after_invoice || ''}
                                  onChange={e => updateMilestone(i, { days_after_invoice: e.target.value })} />
                              </FL>
                            )}
                            {m.option === 'letter_of_credit' && (
                              <FL label="Days">
                                <input type="number" min="0" style={inputStyle}
                                  value={m.lc_usance_days || ''}
                                  onChange={e => updateMilestone(i, { lc_usance_days: e.target.value })} />
                              </FL>
                            )}
                            {m.option !== 'credit_days' && m.option !== 'letter_of_credit' && <div />}
                            <button onClick={() => removeMilestone(i)} title="Remove milestone"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex', marginTop: 22 }}>
                              <Icon d="M18 6L6 18M6 6l12 12" size={14} />
                            </button>
                          </div>
                        ))}
                        <button onClick={addMilestone} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: `1px dashed ${PRIMARY}`, borderRadius: 8, padding: '8px 16px', cursor: 'pointer', color: PRIMARY, fontSize: '12.5px', fontWeight: 500, fontFamily: FONT, width: 'fit-content' }}>
                          <Icon d="M12 5v14M5 12h14" size={12} />
                          Add Payment Milestone
                        </button>
                        {(terms.payment_milestones || []).some(m => m.option === 'letter_of_credit') && (
                          <div style={{
                            marginTop: 12,
                            padding: 16,
                            background: '#fff5f5',
                            border: '1px solid #feb2b2',
                            borderRadius: 8,
                            color: '#c53030',
                            fontSize: 12.5,
                            fontFamily: FONT,
                            lineHeight: '1.65',
                            whiteSpace: 'pre-wrap',
                            maxHeight: 300,
                            overflowY: 'auto',
                            textAlign: 'left'
                          }}>
                            <div style={{ fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.03em', fontSize: 11.5 }}>
                              Letter of Credit Clauses (will be appended to payment terms):
                            </div>
                            {LC_EXTRA_TEXT}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 11: Special Notes */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>11) Special Notes</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {(terms.special_notes || []).map((m, i) => {
                          const hasPct = m.option === 'indemnity' || m.option === 'pbg'
                          return (
                            <div key={i} style={{
                              display: 'grid',
                              gridTemplateColumns: hasPct ? '90px 1fr auto' : '1fr auto',
                              gap: 10,
                              alignItems: 'start'
                            }}>
                              {hasPct && (
                                <FL label="%">
                                  <input type="number" min="0" max="100" style={inputStyle}
                                    value={m.percentage} onChange={e => updateSpecialNote(i, { percentage: e.target.value })} />
                                </FL>
                              )}
                              <SpecialNoteDropdown value={m} onChange={patch => updateSpecialNote(i, patch)} />
                              <button onClick={() => removeSpecialNote(i)} title="Remove special note"
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex', marginTop: 22 }}>
                                <Icon d="M18 6L6 18M6 6l12 12" size={14} />
                              </button>
                            </div>
                          )
                        })}
                        <button onClick={addSpecialNote} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: `1px dashed ${PRIMARY}`, borderRadius: 8, padding: '8px 16px', cursor: 'pointer', color: PRIMARY, fontSize: '12.5px', fontWeight: 500, fontFamily: FONT, width: 'fit-content' }}>
                          <Icon d="M12 5v14M5 12h14" size={12} /> Add Special Note
                        </button>
                      </div>
                    </div>

                    {/* 12–13: Erection / Commissioning */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>12) Erection Guidelines</p>
                        <ClauseDropdown options={CLAUSE_OPTIONS.erection_guidelines}
                          value={terms.erection_guidelines} onChange={v => setTerms(p => ({ ...p, erection_guidelines: v }))} />
                      </div>

                      <div>
                        <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>13) Commissioning Assistance</p>
                        <ClauseDropdown options={CLAUSE_OPTIONS.commissioning_support}
                          value={terms.commissioning_support} onChange={v => setTerms(p => ({ ...p, commissioning_support: v }))} />
                        {terms.commissioning_support && terms.commissioning_support !== 'Not Applicable' && (
                          <>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 8 }}>
                              <FL label="Visits">
                                <input type="number" min="0" style={inputStyle}
                                  value={terms.commissioning_visits}
                                  onChange={e => setTerms(p => ({ ...p, commissioning_visits: e.target.value }))} />
                              </FL>
                              <FL label="Total Days">
                                <input type="number" min="0" style={inputStyle}
                                  value={terms.commissioning_days}
                                  onChange={e => setTerms(p => ({ ...p, commissioning_days: e.target.value }))} />
                              </FL>
                            </div>
                            {terms.commissioning_support.includes('Shall be provided to your Site team') && (
                              <div style={{
                                marginTop: 10,
                                padding: '10px 14px',
                                background: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                borderRadius: 6,
                                fontSize: 12,
                                color: '#475569',
                                fontFamily: FONT,
                                lineHeight: '1.5',
                                whiteSpace: 'pre-wrap'
                              }}>
                                For Additional visit/days price Adder of INR 25000/- per day shall be    
Applicable in addition to the To & Fro Air Flight charges (Pune-Site),
Lodging boarding, local conveyance charges-which will be charged extra at  
Actuals to the Customer.
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* 14: Technical Spec / BOM override */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>14) Technical Specifications & BOM — override (optional, standard clause applies if blank)</p>
                      <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 56 }}
                        value={terms.technical_spec_note}
                        onChange={e => setTerms(p => ({ ...p, technical_spec_note: e.target.value }))} />
                    </div>

                    {/* 15: Price Validity */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>15) Price Validity</p>
                      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 14 }}>
                        <FL label="Validity text">
                          <input style={inputStyle} value={terms.price_validity}
                            onChange={e => setTerms(p => ({ ...p, price_validity: e.target.value }))} />
                        </FL>
                        <FL label="Select Date (Formats to text)">
                          <input type="date" style={inputStyle}
                            value={terms.price_validity_date || ''}
                            onChange={e => {
                              const d = e.target.value;
                              const formatted = formatValidityDate(d);
                              setTerms(p => ({ ...p, price_validity_date: d, price_validity: formatted }));
                            }} />
                        </FL>
                      </div>
                    </div>

                    {/* 16: PO cancellation */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>16) PO Cancellation</p>
                      <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr', gap: 14 }}>
                        <FL label="PO Cancellation Clause">
                          <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 40 }} value={terms.po_cancellation}
                            onChange={e => setTerms(p => ({ ...p, po_cancellation: e.target.value }))} />
                        </FL>
                        <FL label="Days">
                          <input type="number" min="0" style={inputStyle}
                            value={terms.po_cancellation_days || ''}
                            onChange={e => {
                              const days = e.target.value;
                              const text = `For PO cancellation the purchaser shall be liable to pay 10% of the total PO value within ${days || '___'} days from the date of Cancellation.`;
                              setTerms(p => ({ ...p, po_cancellation_days: days, po_cancellation: text }));
                            }} />
                        </FL>
                      </div>
                    </div>

                    {/* 17: Ordering Information */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>17) Ordering Information</p>
                      <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 45 }} value={terms.ordering_info}
                        onChange={e => setTerms(p => ({ ...p, ordering_info: e.target.value }))} />
                    </div>

                    {/* 18: Force Majeure */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>18) Force Majeure</p>
                      <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 90 }} value={terms.force_majeure}
                        onChange={e => setTerms(p => ({ ...p, force_majeure: e.target.value }))} />
                    </div>

                    {/* 19: Cost Over Run */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>19) Cost Over Run</p>
                      <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr', gap: 14 }}>
                        <FL label="Cost Over Run Clause">
                          <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 40 }} value={terms.cost_over_run}
                            onChange={e => setTerms(p => ({ ...p, cost_over_run: e.target.value }))} />
                        </FL>
                        <FL label="Days">
                          <input type="number" min="0" style={inputStyle}
                            value={terms.cost_over_run_days || ''}
                            onChange={e => {
                              const days = e.target.value;
                              const text = `If the client is not able to receive the system within ${days || '___'} days from the delivery date agreed upon in the PO, then prices would stand revised as per RBI guidelines on cost escalation.`;
                              setTerms(p => ({ ...p, cost_over_run_days: days, cost_over_run: text }));
                            }} />
                        </FL>
                      </div>
                    </div>

                    {/* 20: Country of Origin / Material certificates */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>20) Country of Origin / Material certificates</p>
                      <ClauseDropdown options={['Shall be charges extra if required.']}
                        value={terms.country_origin_material_certs} onChange={v => setTerms(p => ({ ...p, country_origin_material_certs: v }))} />
                    </div>

                    {/* 21: Escalation Matrix */}
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>21) Escalation Matrix</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {(terms.escalation_metrics || []).map((row, idx) => (
                          <div key={idx} style={{ display: 'grid', gridTemplateColumns: '24px 1fr 1fr', gap: 10, alignItems: 'center' }}>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>{idx + 1}.</div>
                            <FL label="Name">
                              <input style={inputStyle} value={row.name || ''}
                                onChange={e => {
                                  const val = e.target.value;
                                  setTerms(p => {
                                    const next = [...(p.escalation_metrics || [])];
                                    next[idx] = { ...next[idx], name: val };
                                    return { ...p, escalation_metrics: next };
                                  });
                                }} />
                            </FL>
                            <FL label="Phone Number">
                              <input style={inputStyle} value={row.phone || ''}
                                onChange={e => {
                                  const val = e.target.value;
                                  setTerms(p => {
                                    const next = [...(p.escalation_metrics || [])];
                                    next[idx] = { ...next[idx], phone: val };
                                    return { ...p, escalation_metrics: next };
                                  });
                                }} />
                            </FL>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Quotation-stage-only fields */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <FL label="Validity"><input style={inputStyle} value={terms.validity} onChange={e => setTerms(p => ({ ...p, validity: e.target.value }))} /></FL>
                      <FL label="Decision Expected"><input style={inputStyle} value={terms.decision_expected} onChange={e => setTerms(p => ({ ...p, decision_expected: e.target.value }))} /></FL>
                    </div>
                    <FL label="Remark / Comments">
                      <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 64 }} value={terms.remarks} onChange={e => setTerms(p => ({ ...p, remarks: e.target.value }))} />
                    </FL>
                  </div>
                )}

                {/* ── Follow Up tab ── */}
                {activeTab === 'followup' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {followUps.length === 0 && (
                      <div style={{ color: '#9ca3af', fontSize: '13px', textAlign: 'center', padding: '24px', fontFamily: FONT }}>
                        No follow-ups added yet.
                      </div>
                    )}
                    {followUps.map((fu, i) => (
                      <div key={i} style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>
                            {i + 1}{i === 0 ? 'st' : i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'} Follow Up
                          </span>
                          <button onClick={() => removeFU(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', fontSize: '12px', fontWeight: 500, fontFamily: FONT }}>
                            Remove
                          </button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 13 }}>
                            <FL label="Follow Up Date"><input type="date" style={inputStyle} value={fu.follow_up_date} onChange={e => setFU(i, 'follow_up_date', e.target.value)} /></FL>
                            <FL label="Contact Person"><input style={inputStyle} value={fu.contact_person} onChange={e => setFU(i, 'contact_person', e.target.value)} placeholder="Name" /></FL>
                            <FL label="Contact Phone"><input style={inputStyle} value={fu.contact_phone} onChange={e => setFU(i, 'contact_phone', e.target.value)} /></FL>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 13 }}>
                            <FL label="Contact Email"><input style={inputStyle} value={fu.contact_email} onChange={e => setFU(i, 'contact_email', e.target.value)} /></FL>
                            <FL label="Remarks"><input style={inputStyle} value={fu.remarks} onChange={e => setFU(i, 'remarks', e.target.value)} /></FL>
                          </div>
                        </div>
                      </div>
                    ))}
                    <button onClick={addFollowUp} style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 auto', background: 'none', border: `1px dashed ${PRIMARY}`, borderRadius: 8, padding: '9px 22px', cursor: 'pointer', color: PRIMARY, fontSize: '13px', fontWeight: 500, fontFamily: FONT }}>
                      <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                      Add Follow-Up
                    </button>
                  </div>
                )}

                {/* ── Files tab ── */}
                {activeTab === 'files' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: PRIMARY, fontFamily: FONT }}>Files ({files.length})</span>
                      <button onClick={() => fileRef.current?.click()} style={outlineBtn}>
                        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66L9.41 17.41a2 2 0 0 1-2.83-2.83l8.49-8.49" strokeLinecap="round" /></svg>
                        Attach Files
                      </button>
                      <input ref={fileRef} type="file" multiple style={{ display: 'none' }} onChange={handleFileAdd} />
                    </div>
          {files.length === 0 ? (
            <div style={{ border: '2px dashed #e5e7eb', borderRadius: 8, padding: '36px', textAlign: 'center', color: '#9ca3af', fontSize: '13px', fontFamily: FONT }}>
              No files attached yet.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
              {files.map((f, i) => {
                const ext = f.name.split('.').pop()?.toUpperCase() || 'FILE'
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 13px', background: i === 0 ? '#EEF3FF' : '#fafafa' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke={PRIMARY} strokeWidth={2}>
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: i === 0 ? PRIMARY : '#374151', fontFamily: FONT }}>
                          {f.name.length > 22 ? f.name.slice(0, 22) + '…' : f.name}
                        </div>
                        <div style={{ fontSize: '11px', color: '#9ca3af', fontFamily: FONT }}>
                          {(f.size / (1024 * 1024)).toFixed(1)} MB — {ext}
                        </div>
                      </div>
                    </div>
                    <button onClick={() => removeFile(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex' }}>
                      <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                      </svg>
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
              <button onClick={() => setStep(2)} style={primaryBtn}>Next</button>
            ) : (
              <button onClick={handleSubmit} disabled={submitting}
                style={{ ...primaryBtn, background: submitting ? '#94a3b8' : PRIMARY, cursor: submitting ? 'not-allowed' : 'pointer' }}>
                {submitting ? 'Creating...' : 'Create Quotation'}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function formatValidityDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const day = date.getDate();
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  let suffix = 'th';
  if (day === 1 || day === 21 || day === 31) suffix = 'st';
  else if (day === 2 || day === 22) suffix = 'nd';
  else if (day === 3 || day === 23) suffix = 'rd';
  return `Until ${day}${suffix} ${month}, ${year}`;
}

function parseValidityDate(text) {
  if (!text) return '';
  const cleaned = text.replace(/^Untill?\s+/, '').trim();
  const withoutSuffix = cleaned.replace(/(\d+)(st|nd|rd|th)/, '$1');
  const parsed = Date.parse(withoutSuffix);
  if (!isNaN(parsed)) {
    const date = new Date(parsed);
    return date.toISOString().split('T')[0];
  }
  return '';
}

function parseDays(text, pattern) {
  if (!text) return '';
  const match = text.match(pattern);
  return match ? match[1] : '';
}

function defaultTerms() {
  return {
    // 1–6
    price_basis: 'Ex Works Pune',
    packing_forwarding: 'Standard Packing included in above price.',
    packing_extra_percentage: '',
    freight: "Extra as Applicable to Customer's account",
    insurance: "Extra as Applicable, to Customer's account.",
    gst_terms: 'Extra as applicable to Customer account.',
    drawing_approval: 'As this is Standard Product –Drawing Approval /Manufacturing Clearance Not Applicable.',
    // 7 — Delivery
    delivery_period_weeks: 4,
    delivery_basis: 'Receipt of technically and commercially clear Purchase order',
    // 8 — Inspection & Dispatch Clearance
    inspection: 'Against submission of Test Certificates (Inspection Visit Not required)',
    dispatch_clearance: 'Against submission of Test Certificates (Inspection Visit Not required)',
    // 9 — Warranty
    warranty: DEFAULT_WARRANTY,
    // 10 — Terms of Payment
    payment_milestones: [],
    // 12–13
    erection_guidelines: 'Not Applicable',
    commissioning_support: 'Not Applicable',
    commissioning_visits: '',
    commissioning_days: '',
    // 11
    technical_spec_note: DEFAULT_TECHNICAL_SPEC,
    // Special Notes
    special_notes: [],
    // Quotation-stage-only
    validity: 'Valid upto 30 days from the date of this offer',
    decision_expected: 'Yet to Know',
    remarks: '',

    // 15–21 Extra Commercial Terms
    price_validity: '',
    price_validity_date: '',
    po_cancellation_days: 30,
    po_cancellation: 'For PO cancellation the purchaser shall be liable to pay 10% of the total PO value within 30 days from the date of Cancellation.',
    ordering_info: 'Steam Equipments Limited, No-44, Tiny Industrial Estate, Kondhwa Budruk, Pune-411048 India',
    force_majeure: `The delivery schedule shall be suitably extended if the following FORCE MAJEURE conditions affect the VENDOR/MAJOR SUBCONTRACTORS.\nAct of God.\nFires, Epidemics, Floods, Riots, Wars\nChanges in the government’s Import Policy relevant to vendor’s imported inputs.\nAny Act of Govt’s Bodies/Institutions/Law Enforcing Agencies.\nAny situation beyond the reasonable control of the vendor.`,
    cost_over_run_days: 30,
    cost_over_run: 'If the client is not able to receive the system within 30 days from the delivery date agreed upon in the PO, then prices would stand revised as per RBI guidelines on cost escalation.',
    country_origin_material_certs: 'Shall be charges extra if required.',
    escalation_metrics: [
      { name: '', phone: '' },
      { name: '', phone: '' },
      { name: '', phone: '' },
      { name: '', phone: '' },
    ],
  }
}

// Builds the special_notes string list the backend expects, from the
// checkbox + percentage UI state kept on `terms`.
function buildSpecialNotes(t) {
  const notes = (t.special_notes || [])
    .map(m => {
      if (m.option === 'nil') return 'Nil'
      if (m.option === 'abg') return 'We shall submit Advance Bank Guarantee.'
      if (m.option === 'indemnity') {
        return `We shall submit Directors Indemnity Bond for ${m.percentage || 0}% Basic PO Value.`
      }
      if (m.option === 'pbg') {
        return `We shall submit Performance Bank Guarantee for ${m.percentage || 0}% Basic PO Value.`
      }
      if (m.option === 'custom') return m.label || ''
      return ''
    })
    .filter(n => n && n.trim() !== '')

  return notes
}

// Readable label for a payment milestone, used to build the payment_terms
// free-text summary sent alongside the structured payment_milestones list.
function milestoneLabel(m) {
  const pct = m.percentage ? `${m.percentage}%` : ''
  switch (m.option) {
    case 'with_po': return `${pct} Payment along with Purchase Order`
    case 'drawing_approval': return `${pct} Along with Drawing Approval & Manufacturing Clearance`
    case 'proforma_invoice': return `${pct} Payment with Applicable Taxes and duties against proforma invoice (Prior to dispatch)`
    case 'credit_days': return `${pct} Payment with Applicable Taxes and duties within ${m.days_after_invoice || '_______'} Days from Invoice date.`
    case 'letter_of_credit': return `${pct} Payment with Applicable Taxes and Duties through unconditional and irrevocable Letter of Credit for ${m.lc_usance_days || '_____'} days issuance period.`
    case 'custom': return m.label || pct
    default: return pct
  }
}

// Converts the `terms` UI state into the exact shape
// apps.quotations.serializers.QuotationTermsSerializer expects — strips
// UI-only fields (checkboxes, custom_notes), coerces numeric strings, and
// derives the free-text summary / quick-access fields the backend also
// keeps for anything still reading them.
function buildTermsPayload(terms) {
  const milestones = (terms.payment_milestones || [])
    .filter(m => m.option)
    .map(m => {
      const out = { option: m.option, percentage: Number(m.percentage) || 0 }
      if (m.option === 'credit_days') out.days_after_invoice = Number(m.days_after_invoice) || 0
      if (m.option === 'letter_of_credit') out.lc_usance_days = Number(m.lc_usance_days) || 0
      if (m.option === 'custom') out.label = m.label || ''
      return out
    })

  const withPo = milestones.find(m => m.option === 'with_po')
  const creditDays = milestones.find(m => m.option === 'credit_days')

  return {
    price_basis: terms.price_basis || '',
    packing_forwarding: terms.packing_forwarding || '',
    packing_extra_percentage: terms.packing_extra_percentage === '' ? null : Number(terms.packing_extra_percentage),
    freight: terms.freight || '',
    insurance: terms.insurance || '',
    gst_terms: terms.gst_terms || '',
    drawing_approval: terms.drawing_approval || '',
    delivery: terms.delivery_period_weeks
      ? `Material shall be made ready within ${terms.delivery_period_weeks} weeks from ${terms.delivery_basis || ''}`
      : '',
    delivery_period_weeks: terms.delivery_period_weeks === '' ? null : Number(terms.delivery_period_weeks),
    delivery_basis: terms.delivery_basis || '',
    inspection: terms.inspection || '',
    dispatch_clearance: terms.dispatch_clearance || terms.inspection || '',
    warranty: terms.warranty || '',
    payment_terms: milestones.map(milestoneLabel).join('; '),
    payment_milestones: milestones,
    advance_percentage: withPo ? withPo.percentage : 0,
    days_after_invoicing: creditDays ? creditDays.days_after_invoice : 0,
    technical_spec_note: terms.technical_spec_note || '',
    erection_guidelines: terms.erection_guidelines || '',
    commissioning_support: (() => {
      if (terms.commissioning_support && terms.commissioning_support.includes('Shall be provided to your Site team')) {
        const visits = terms.commissioning_visits || '0'
        const days = terms.commissioning_days || '0'
        return `Shall be provided to your Site team- ${visits} Visits for Total ${days} Days.

For Additional visit/days price Adder of INR 25000/- per day shall be    
Applicable in addition to the To & Fro Air Flight charges (Pune-Site),
Lodging boarding, local conveyance charges-which will be charged extra at  
Actuals to the Customer.`
      }
      return terms.commissioning_support || ''
    })(),
    commissioning_visits: terms.commissioning_visits === '' ? null : Number(terms.commissioning_visits),
    commissioning_days: terms.commissioning_days === '' ? null : Number(terms.commissioning_days),
    special_notes: buildSpecialNotes(terms),
    directors_indemnity_percentage: (() => {
      const ind = (terms.special_notes || []).find(n => n.option === 'indemnity')
      return ind ? Number(ind.percentage) || 0 : null
    })(),
    pbg_percentage: (() => {
      const pbg = (terms.special_notes || []).find(n => n.option === 'pbg')
      return pbg ? Number(pbg.percentage) || 0 : null
    })(),
    validity: terms.validity || '',
    decision_expected: terms.decision_expected || '',
    remarks: terms.remarks || '',

    // 15–21 Extra Commercial Terms
    price_validity: terms.price_validity || '',
    po_cancellation: terms.po_cancellation || '',
    ordering_info: terms.ordering_info || '',
    force_majeure: terms.force_majeure || '',
    cost_over_run: terms.cost_over_run || '',
    country_origin_material_certs: terms.country_origin_material_certs || '',
    escalation_metrics: terms.escalation_metrics || [],
  }
}

const sectionTitle = { fontSize: '14px', fontWeight: 700, color: PRIMARY, fontFamily: FONT, marginBottom: 14 }

const checkboxRow = { display: 'flex', alignItems: 'center', gap: 8, fontSize: '13px', color: '#374151', fontFamily: FONT, cursor: 'pointer' }

const outlineBtn = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '9px 20px', border: '1px solid #d1d5db',
  borderRadius: 7, background: '#fff',
  fontSize: '13px', fontWeight: 500, cursor: 'pointer',
  color: '#374151', fontFamily: FONT,
}

const primaryBtn = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '9px 20px', border: 'none',
  borderRadius: 7, background: PRIMARY,
  fontSize: '13px', fontWeight: 600, cursor: 'pointer',
  color: '#fff', fontFamily: FONT,
}

const tdS = { padding: '9px 10px', fontSize: '12px', fontFamily: FONT, color: '#374151', whiteSpace: 'nowrap' }