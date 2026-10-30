import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import api from '../../api/axios'
import AddProductsModal from '../../components/modals/AddProductsModal'
import { printOADetail } from '../../components/PrintOADetail'
import OAPDFPanel from '../../components/OAPDFPanel'

const PRIMARY = '#122C41'
const ACCENT  = '#1e88e5'
const FONT    = "'Inter', 'Segoe UI', sans-serif"

const Icon = ({ d, size = 16, color = 'currentColor', fill = 'none' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  print:     'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  check:     'M20 6L9 17l-5-5',
  plus:      'M12 5v14M5 12h14',
  x:         'M18 6L6 18M6 6l12 12',
  user:      'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  arrow:     'M5 12h14M12 5l7 7-7 7',
  building:  'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10',
  tag:       'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z',
  pencil:    'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  eye:       'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  calendar:  'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM8 8h8M3 10h18',
  file:      'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6',
  download:  'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
  trash:     'M3 6h18 M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
}

const DEFAULT_WARRANTY = `The material shall be warranted for a period of 18 months from the date of invoice or 12 months from the date of Commissioning of our equipment/instrument whichever is earlier; against manufacturing defects.
Consumable items ( including chemicals, gases),Glass sensors, Damage resulting from mishandling, improper storage, negligence, unauthorized modifications or repairs, misuse, abuse, accident, or operation of the equipment/instrument in a manner not in accordance with our installation, operating, or maintenance instructions or by personnel not authorized by us ,Defects or deterioration caused by corrosion, erosion, scaling, chemical attack, environmental conditions, power supply abnormalities etc. are Not covered under Warranty`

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

const DEFAULT_TECHNICAL_SPEC = `The Material shall be supplied exactly as per our offer and Approved Drawings (Where ever applicable).Our scope of supply and Battery limits will be limited to the Bill of material mentioned in our offer and Approved Drawings (wherever applicable)`

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const round2 = n => {
  if (n === null || n === undefined || isNaN(n)) return 0;
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function numToWords(n) {
  if (!n || isNaN(n)) return ''
  const num = Math.round(Number(n))
  if (num === 0) return 'Zero'
  const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine',
    'Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen']
  const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety']
  function convert(n) {
    if (n < 20) return ones[n]
    if (n < 100) return tens[Math.floor(n/10)] + (n%10 ? ' '+ones[n%10] : '')
    if (n < 1000) return ones[Math.floor(n/100)] + ' Hundred' + (n%100 ? ' '+convert(n%100) : '')
    if (n < 100000) return convert(Math.floor(n/1000)) + ' Thousand' + (n%1000 ? ' '+convert(n%1000) : '')
    if (n < 10000000) return convert(Math.floor(n/100000)) + ' Lakh' + (n%100000 ? ' '+convert(n%100000) : '')
    return convert(Math.floor(n/10000000)) + ' Crore' + (n%10000000 ? ' '+convert(n%10000000) : '')
  }
  return convert(num) + ' Only'
}

// Compute totals directly from items array
function computeTotals(items) {
  let subTotal = 0
  let totalTax = 0
  const enriched = items.map(item => {
    const qty = Number(item.quantity) || 0
    const price = Number(item.unit_price) || 0
    const taxPct = Number(item.tax_percent) || 0
    const lineExcl = qty * price
    const lineTax = lineExcl * (taxPct / 100)
    subTotal += lineExcl
    totalTax += lineTax
    return { ...item, tax_amount: lineTax, total: lineExcl + lineTax }
  })
  return { enriched, subTotal, totalTax, grandTotal: subTotal + totalTax }
}

function getTaxSummary(items, totalTax) {
  if (!items.length) return { type: 'None', igst: 0, cgst: 0, sgst: 0, taxPercent: 0, halfTaxPercent: 0 }
  const firstTaxPct = Number(items[0]?.tax_percent) || 0
  const codes = items.map(i => i.tax_group_code || '')
  const hasIGST = codes.some(t => t.startsWith('IGST'))
  const hasGST = codes.some(t => t.startsWith('GST'))
  if (hasIGST && !hasGST)
    return { type: 'IGST', igst: totalTax, cgst: 0, sgst: 0, taxPercent: firstTaxPct, halfTaxPercent: 0 }
  if (hasGST && !hasIGST)
    return { type: 'CGST+SGST', igst: 0, cgst: totalTax/2, sgst: totalTax/2, taxPercent: firstTaxPct, halfTaxPercent: firstTaxPct/2 }
  return { type: 'Mixed/IGST', igst: totalTax, cgst: 0, sgst: 0, taxPercent: firstTaxPct, halfTaxPercent: 0 }
}

// Styled input components
const inputBase = {
  width:'100%', padding:'9px 13px', border:'1px solid #dde3ea',
  borderRadius:7, fontSize:13, fontFamily:FONT, color:'#1a2332',
  background:'#fff', transition:'border .15s, box-shadow .15s', boxSizing:'border-box'
}
const selBase = {
  ...inputBase, appearance:'none',
  backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat:'no-repeat', backgroundPosition:'right 12px center', paddingRight:36,
}

function FInput({ label, value, onChange, placeholder, type='text', readOnly=false }) {
  return (
    <div style={{ position:'relative' }}>
      {label && <span style={{ position:'absolute', top:-8, left:10, background:readOnly?'#f9fafb':'#fff', padding:'0 4px', fontSize:10.5, fontWeight:600, color:'#7a8899', fontFamily:FONT, zIndex:1, whiteSpace:'nowrap', letterSpacing:'0.03em' }}>{label}</span>}
      <input type={type} value={value??''} onChange={onChange} placeholder={placeholder} readOnly={readOnly}
        style={{ ...inputBase, background:readOnly?'#f8f9fb':'#fff', cursor:readOnly?'default':'text', color:readOnly?'#64748b':'#1a2332' }} />
    </div>
  )
}
function FSelect({ label, value, onChange, children }) {
  return (
    <div style={{ position:'relative' }}>
      {label && <span style={{ position:'absolute', top:-8, left:10, background:'#fff', padding:'0 4px', fontSize:10.5, fontWeight:600, color:'#7a8899', fontFamily:FONT, zIndex:1, whiteSpace:'nowrap', letterSpacing:'0.03em' }}>{label}</span>}
      <select value={value??''} onChange={onChange} style={selBase}>{children}</select>
    </div>
  )
}
function FTextarea({ label, value, onChange, placeholder, rows=3 }) {
  return (
    <div style={{ position:'relative' }}>
      {label && <span style={{ position:'absolute', top:-8, left:10, background:'#fff', padding:'0 4px', fontSize:10.5, fontWeight:600, color:'#7a8899', fontFamily:FONT, zIndex:1, letterSpacing:'0.03em' }}>{label}</span>}
      <textarea value={value??''} onChange={onChange} placeholder={placeholder} rows={rows}
        style={{ ...inputBase, resize:'vertical', height:'auto' }} />
    </div>
  )
}
function Checkbox({ checked, onChange, label }) {
  return (
    <label style={{ display:'flex', alignItems:'center', gap:7, cursor:'pointer', userSelect:'none' }}>
      <div onClick={onChange} style={{ width:18, height:18, borderRadius:4, border:`2px solid ${checked?ACCENT:'#d1d5db'}`, background:checked?ACCENT:'#fff', display:'flex', alignItems:'center', justifyContent:'center', transition:'all .15s', flexShrink:0 }}>
        {checked && <Icon d={ic.check} size={10} color="#fff" />}
      </div>
      {label && <span style={{ fontSize:13.5, color:'#374151', fontWeight:500 }}>{label}</span>}
    </label>
  )
}
function SectionTitle({ title, action }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:18, paddingBottom:10, borderBottom:'1.5px solid #f1f5f9' }}>
      <h2 style={{ margin:0, fontSize:14, fontWeight:700, color:PRIMARY, textTransform:'uppercase', letterSpacing:'0.04em' }}>{title}</h2>
      {action}
    </div>
  )
}
function Tabs({ tabs, active, onChange }) {
  return (
    <div style={{ display:'flex', gap:0, borderBottom:'1.5px solid #e8edf2', marginBottom:20, flexWrap:'wrap' }}>
      {tabs.map(t => (
        <button key={t} onClick={() => onChange(t)} style={{ padding:'9px 16px', fontFamily:FONT, fontSize:12.5, fontWeight:600, border:'none', background:'none', cursor:'pointer', color:active===t?PRIMARY:'#94a3b8', borderBottom:`2px solid ${active===t?PRIMARY:'transparent'}`, marginBottom:-2, transition:'all .15s', whiteSpace:'nowrap', letterSpacing:'0.01em' }}>
          {t}
        </button>
      ))}
    </div>
  )
}

function AddressCard({ title, icon, borderColor, data, onChange, sameCheck, onSameChange, sameLabel, entityOptions, onEntitySelect }) {
  return (
    <div style={{ border:`1px solid ${borderColor}`, borderRadius:10, padding:18, flex:1, background:'#fff', minWidth:260, borderTop:`3px solid ${borderColor}` }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span>{icon}</span>
          <span style={{ fontSize:13.5, fontWeight:700, color:PRIMARY }}>{title}</span>
        </div>
        {sameCheck !== undefined && <Checkbox checked={sameCheck} onChange={onSameChange} label={sameLabel} />}
      </div>
      <div style={{ display:'flex', flexDirection:'column', gap:13 }}>
        <div style={{ position:'relative' }}>
          <span style={{ position:'absolute', top:-9, left:10, background:'#fff', padding:'0 4px', fontSize:11, fontWeight:600, color:'#9ca3af', fontFamily:FONT, zIndex:1, letterSpacing:'.04em', textTransform:'uppercase' }}>Entity Name</span>
          <select value={data.entity_name??''} onChange={e => {
            const sel = entityOptions?.find(o => o.entity_name === e.target.value)
            if (sel && onEntitySelect) onEntitySelect(sel)
            else onChange('entity_name', e.target.value)
          }} style={selBase}>
            <option value="">Select Entity</option>
            {(entityOptions||[]).map(o => <option key={o.id||o.entity_name} value={o.entity_name}>{o.entity_name}</option>)}
          </select>
        </div>
        <FTextarea label="Address" value={data.address_line} onChange={e => onChange('address_line', e.target.value)} rows={3} />
        <FInput label="Contact Person" value={data.contact_person} onChange={e => onChange('contact_person', e.target.value)} />
        <FInput label="E-mail ID" value={data.contact_email} onChange={e => onChange('contact_email', e.target.value)} type="email" />
        <FInput label="Contact Number" value={data.contact_number} onChange={e => onChange('contact_number', e.target.value)} />
      </div>
    </div>
  )
}

// ── Commercial Terms clause options (mirrors the printed T&C form — same
//    source list used in CreateQuoteModal / OADetail, kept in sync for OA) ──
const CLAUSE_OPTIONS = {
  price_basis: ['Ex Works Pune', 'FOR Site', "FOR Customer's Works/Godown", 'FOB Mumbai Port'],
  packing_forwarding: ['Extra', 'Standard Packing included in above price.', 'Fumigation & Seaworthy packing Included'],
  freight_charges: [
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
  drawing_approval: ['As this is Standard Product –Drawing Approval /Manufacturing Clearance Not Applicable.', 'Applicable.'],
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

const PAYMENT_MILESTONE_OPTIONS = [
  { value: 'with_po', label: 'Payment along with Purchase Order' },
  { value: 'drawing_approval', label: 'Along with Drawing Approval & Manufacturing Clearance' },
  { value: 'proforma_invoice', label: 'Payment with Applicable Taxes and duties against proforma invoice (Prior to dispatch)' },
  { value: 'credit_days', label: 'Payment with Applicable Taxes and duties within _______ Days from Invoice date.' },
  { value: 'letter_of_credit', label: 'Payment with Applicable Taxes and Duties through unconditional and irrevocable Letter of Credit for _____ days issuance period.' },
  { value: 'custom', label: 'Editable' },
]

// Dropdown of canned clause options + "Other (type your own)" which reveals a
// free-text input. `value` is always the literal text sent to the backend —
// either the canned option string or whatever the user typed.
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
    <div ref={containerRef} style={{ position: 'relative' }}>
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

function parseSpecialNotes(notes) {
  const list = Array.isArray(notes) ? notes : []
  const special_notes = list.map(n => {
    const indemnityMatch = /Directors Indemnity Bond for ([\d.]+)%/.exec(n)
    const pbgMatch = /Performance Bank Guarantee\s+for\s+([\d.]+)%/.exec(n)
    
    if (n === 'Nil') {
      return { option: 'nil', percentage: '', label: '' }
    }
    if (n === 'We shall submit Advance Bank Guarantee.') {
      return { option: 'abg', percentage: '', label: '' }
    }
    if (indemnityMatch) {
      return { option: 'indemnity', percentage: indemnityMatch[1], label: '' }
    }
    if (pbgMatch) {
      return { option: 'pbg', percentage: pbgMatch[1], label: '' }
    }
    return { option: 'custom', percentage: '', label: n }
  })
  
  return { special_notes: special_notes.length > 0 ? special_notes : [] }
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

// Converts the `commTerms` UI state into the exact shape
// apps.orders.serializers.OACommercialTermsSerializer expects — strips
// UI-only fields (checkboxes, custom_notes), coerces numeric strings, and
// derives the free-text summary / quick-access fields the backend also
// keeps for anything still reading them.
function buildCommercialTermsPayload(t, totals) {
  const milestones = (t.payment_milestones || [])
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
  const { totalOrderValue, totalTax, grandTotal, taxSummary } = totals

  return {
    price_basis: t.price_basis || '',
    packing_forwarding: t.packing_forwarding || '',
    packing_extra_percentage: t.packing_extra_percentage === '' ? null : Number(t.packing_extra_percentage),
    freight_charges: t.freight_charges || '',
    insurance: t.insurance || '',
    gst_terms: t.gst_terms || '',
    drawing_approval: t.drawing_approval || '',
    delivery_period_weeks: t.delivery_period_weeks === '' ? null : Number(t.delivery_period_weeks),
    delivery_basis: t.delivery_basis || '',
    inspection: t.inspection || '',
    dispatch_clearance: t.dispatch_clearance || t.inspection || '',
    warranty: t.warranty || '',
    payment_terms: (() => {
      const mainTerms = milestones.map(milestoneLabel).join('; ')
      const hasLC = milestones.some(m => m.option === 'letter_of_credit')
      return hasLC ? `${mainTerms}\n\n${LC_EXTRA_TEXT}` : mainTerms
    })(),
    payment_milestones: milestones,
    advance_percentage: withPo ? withPo.percentage : 0,
    days_after_invoicing: creditDays ? creditDays.days_after_invoice : 0,
    technical_spec_note: t.technical_spec_note || '',
    erection_guidelines: t.erection_guidelines || '',
    commissioning_support: (() => {
      if (t.commissioning_support && t.commissioning_support.includes('Shall be provided to your Site team')) {
        const visits = t.commissioning_visits || '0'
        const days = t.commissioning_days || '0'
        return `Shall be provided to your Site team- ${visits} Visits for Total ${days} Days.

For Additional visit/days price Adder of INR 25000/- per day shall be    
Applicable in addition to the To & Fro Air Flight charges (Pune-Site),
Lodging boarding, local conveyance charges-which will be charged extra at  
Actuals to the Customer.`
      }
      return t.commissioning_support || ''
    })(),
    commissioning_visits: t.commissioning_visits === '' ? null : Number(t.commissioning_visits),
    commissioning_days: t.commissioning_days === '' ? null : Number(t.commissioning_days),
    special_notes: buildSpecialNotes(t),
    directors_indemnity_percentage: (() => {
      const ind = (t.special_notes || []).find(n => n.option === 'indemnity')
      return ind ? Number(ind.percentage) || 0 : null
    })(),
    pbg_percentage: (() => {
      const pbg = (t.special_notes || []).find(n => n.option === 'pbg')
      return pbg ? Number(pbg.percentage) || 0 : null
    })(),
    // ── Existing document/format fields (unchanged by the T&C form) ──
    ld_clause: t.ld_clause || '',
    test_certificate: t.test_certificate || '',
    abg_format: t.abg_format || '',
    pbg_format: t.pbg_format || '',
    sd_format: t.sd_format || '',
    schedule_dispatch_date: t.schedule_dispatch_date || null,

    // 15–21 Extra Commercial Terms
    price_validity: t.price_validity || '',
    po_cancellation: t.po_cancellation || '',
    ordering_info: t.ordering_info || '',
    force_majeure: t.force_majeure || '',
    cost_over_run: t.cost_over_run || '',
    country_origin_material_certs: t.country_origin_material_certs || '',
    escalation_metrics: t.escalation_metrics || [],
    // ── Financial totals (auto-calculated from line items) ──
    net_amount: round2(totalOrderValue),
    igst: round2(taxSummary.type.includes('IGST') ? totalTax : 0),
    cgst: round2(taxSummary.type.includes('CGST') ? totalTax / 2 : 0),
    sgst: round2(taxSummary.type.includes('SGST') ? totalTax / 2 : 0),
    total_amount: round2(grandTotal),
    // ── Channel / consultant ──
    channel_partner_name: t.channel_partner || '',
    consultant_name: t.consultant_name || '',
    commission_percentage: round2(t.commission),
    commission_amount: round2(t.commission_amount),
    consultant_charges: round2(t.consultant_charges),
  }
}

const checkboxRow = { display:'flex', alignItems:'center', gap:8, fontSize:13.5, color:'#374151', cursor:'pointer' }

const dashedAddBtn = { display:'flex', alignItems:'center', gap:6, background:'none', border:`1px dashed ${PRIMARY}`, borderRadius:8, padding:'8px 16px', cursor:'pointer', color:PRIMARY, fontSize:12.5, fontWeight:500, fontFamily:FONT, width:'fit-content' }

const tdS = { padding:'10px 12px', color:'#374151', borderRight:'1px solid #f3f4f6', whiteSpace:'nowrap', verticalAlign:'middle', fontSize:13 }

function LineItemsTable({ items, onRemove, onEdit }) {
  const cols = ['Job Code','Cust. Part No','Part No.','Name / Description','HSN Code','Qty','Unit','Unit Price','Tax %','Tax Amt','Total (incl. tax)','Actions']
  return (
    <div style={{ overflowX:'auto', borderRadius:10, border:'1px solid #e2e8f0', boxShadow:'0 1px 3px rgba(0,0,0,0.04)' }}>
      <table style={{ width:'100%', borderCollapse:'collapse', minWidth:1100, fontSize:13 }}>
        <thead>
          <tr style={{ background:PRIMARY }}>
            {cols.map(c => <th key={c} style={{ padding:'12px 14px', color:'#e2e8f0', fontWeight:600, textAlign:'left', whiteSpace:'nowrap', fontSize:11.5, borderRight:'1px solid rgba(255,255,255,.07)', textTransform:'uppercase', letterSpacing:'0.04em' }}>{c}</th>)}
           </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr><td colSpan={12} style={{ padding:28, textAlign:'center', color:'#9ca3af', fontSize:13 }}>No line items. Click "+ Add Products" to add.</td></tr>
          )}
          {items.map((item, i) => {
            const qty = Number(item.quantity) || 0
            const price = Number(item.unit_price) || 0
            const taxPct = Number(item.tax_percent) || 0
            const lineExcl = qty * price
            const lineTax = lineExcl * (taxPct / 100)
            const lineTotal = lineExcl + lineTax
            return (
              <tr key={i} style={{ background:i%2===0?'#fafafa':'#fff', borderBottom:'1px solid #f3f4f6' }}>
                <td style={tdS}>{item.job_code||'—'}</td>
                <td style={tdS}>{item.customer_part_no||'—'}</td>
                <td style={tdS}>{item.part_no||'—'}</td>
                <td style={{ ...tdS, maxWidth:160, whiteSpace:'normal' }}>{item.product_name_snapshot||item.description||'—'}</td>
                <td style={tdS}>{item.hsn_code||'—'}</td>
                <td style={tdS}>{qty}</td>
                <td style={tdS}>{item.unit||'NOS'}</td>
                <td style={tdS}>₹{fmt(price)}</td>
                <td style={tdS}>{item.tax_group_code || (taxPct ? `${taxPct}%` : '—')}</td>
                <td style={tdS}>₹{fmt(lineTax)}</td>
                <td style={{ ...tdS, fontWeight:600, color:PRIMARY }}>₹{fmt(lineTotal)}</td>
                <td style={{ padding:'6px 8px', textAlign:'center', whiteSpace:'nowrap' }}>
                  <button onClick={() => onEdit(i)} style={{ width:26, height:26, borderRadius:6, border:'none', background:'#e0f2fe', cursor:'pointer', display:'inline-flex', alignItems:'center', justifyContent:'center', marginRight:4 }}>
                    <Icon d={ic.pencil} size={12} color="#0284c7" />
                  </button>
                  <button onClick={() => onRemove(i)} style={{ width:26, height:26, borderRadius:6, border:'none', background:'#fee2e2', cursor:'pointer', display:'inline-flex', alignItems:'center', justifyContent:'center' }}>
                    <Icon d={ic.x} size={12} color="#dc2626" />
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

const COMMERCIAL_TABS = ['Commercial Terms', 'Terms + Conditions', 'Factory Details', 'Channel Partner', 'Order Cancellation', 'Short Supply']

// ── MANAGER SIDEBAR (only shown for manager role) ──
const PRIORITY_ORDER = ['LOW', 'MEDIUM', 'HIGH']
const PRIORITY_COLORS = { LOW: '#22c55e', MEDIUM: '#f59e0b', HIGH: '#ef4444' }
const PRIORITY_LABELS = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High' }

function FlagIcon({ active, color, size = 20 }) {
  const c = active ? color : '#D1D5DB'
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <line x1="4" y1="2" x2="4" y2="18" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M4 3.5 L15.5 3.5 Q16.5 3.5 16 4.5 L13.5 8.5 L16 12.5 Q16.5 13.5 15.5 13.5 L4 13.5 Z" fill={c} />
    </svg>
  )
}

function ManagerSidebar({ enquiryId }) {
  const [enquiry, setEnquiry] = useState(null)
  const [employees, setEmployees] = useState([])
  const [assignTo, setAssignTo] = useState('')
  const [savingP, setSavingP] = useState(false)
  const [savingA, setSavingA] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (!enquiryId) return
    Promise.all([
      api.get(`/enquiries/${enquiryId}/`),
      api.get('/accounts/tenant/employees/').catch(() => ({ data: [] })),
    ]).then(([enqRes, empRes]) => {
      setEnquiry(enqRes.data)
      setAssignTo(String(enqRes.data.assigned_to || ''))
      const empList = empRes.data?.results || empRes.data || []
      setEmployees(empList)
    }).catch(console.error)
  }, [enquiryId])

  const resolveEmpId = emp => emp?.user?.id ?? emp?.id ?? null
  const resolveEmpName = emp => {
    if (!emp) return null
    const u = emp.user || emp
    return [u.first_name, u.last_name].filter(Boolean).join(' ').trim() || u.username || null
  }

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(null), 2500) }

  const handleSetPriority = async (priority) => {
    if (!enquiryId) return
    setSavingP(true)
    try {
      const res = await api.patch(`/enquiries/${enquiryId}/`, { priority })
      setEnquiry(res.data)
      showToast(`Priority set to ${PRIORITY_LABELS[priority]}`)
    } catch { alert('Failed to set priority.') }
    finally { setSavingP(false) }
  }

  const handleAssign = async () => {
    if (!assignTo || !enquiryId) return
    setSavingA(true)
    try {
      await api.post(`/enquiries/${enquiryId}/assign/`, { assigned_to: assignTo })
      const res = await api.get(`/enquiries/${enquiryId}/`)
      setEnquiry(res.data)
      showToast('Assigned successfully!')
    } catch (err) {
      alert(err?.response?.data ? JSON.stringify(err.response.data) : 'Assign failed.')
    } finally { setSavingA(false) }
  }

  if (!enquiryId) return (
    <div style={{ background:'#F9FAFB', borderRadius:10, border:'1px solid #e5e7eb', padding:'18px 20px' }}>
      <div style={{ fontSize:13, color:'#9CA3AF' }}>No linked enquiry found.</div>
    </div>
  )

  if (!enquiry) return (
    <div style={{ background:'#fff', borderRadius:10, border:'1px solid #e5e7eb', padding:'18px 20px', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ width:18, height:18, border:'2px solid #E5E7EB', borderTopColor:PRIMARY, borderRadius:'50%', animation:'spin .8s linear infinite' }} />
    </div>
  )

  const daysSince = enquiry.last_activity_at
    ? Math.floor((Date.now() - new Date(enquiry.last_activity_at)) / 86400000)
    : null

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      {toast && (
        <div style={{ background:PRIMARY, color:'#fff', borderRadius:8, padding:'10px 16px', fontSize:13.5, textAlign:'center' }}>{toast}</div>
      )}

      {/* Activity Days */}
      <div style={{ background:'#fff', borderRadius:10, border:'1px solid #e5e7eb', padding:'18px 20px' }}>
        <div style={{ fontSize:11.5, fontWeight:700, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:10 }}>Activity</div>
        <div style={{ fontSize:36, fontWeight:700, lineHeight:1, color:daysSince > 7 ? '#ef4444' : daysSince > 3 ? '#f59e0b' : PRIMARY }}>
          {daysSince !== null ? daysSince : '—'}
          <span style={{ fontSize:15, fontWeight:400, color:'#9CA3AF', marginLeft:5 }}>Days</span>
        </div>
        {enquiry.last_activity_at && (
          <div style={{ fontSize:12, color:'#9CA3AF', marginTop:7 }}>
            Last: {new Date(enquiry.last_activity_at).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })}
          </div>
        )}
      </div>

      {/* Set Priority */}
      <div style={{ background:'#fff', borderRadius:10, border:'1px solid #e5e7eb', padding:'18px 20px' }}>
        <div style={{ fontSize:11.5, fontWeight:700, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:14 }}>Set Priority</div>
        <div style={{ display:'flex', gap:14, alignItems:'center' }}>
          {PRIORITY_ORDER.map(p => {
            const isActive = enquiry.priority === p
            return (
              <button key={p} onClick={() => !savingP && handleSetPriority(p)} disabled={savingP} title={PRIORITY_LABELS[p]}
                style={{ background:'none', border:'none', cursor:savingP?'wait':'pointer', padding:3, borderRadius:5, opacity:isActive?1:0.3, transform:isActive?'scale(1.25)':'scale(1)', transition:'all .15s' }}>
                <FlagIcon active color={PRIORITY_COLORS[p]} size={22} />
              </button>
            )
          })}
        </div>
        <div style={{ marginTop:10, fontSize:13.5, color:'#4B5563' }}>
          Current: <span style={{ fontWeight:700, color:PRIORITY_COLORS[enquiry.priority]||'#6B7280' }}>{PRIORITY_LABELS[enquiry.priority]||'—'}</span>
        </div>
      </div>

      {/* Assigned To */}
      <div style={{ background:'#fff', borderRadius:10, border:'1px solid #e5e7eb', padding:'18px 20px' }}>
        <div style={{ fontSize:11.5, fontWeight:700, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:14 }}>Assigned To</div>
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          <select value={assignTo} onChange={e => setAssignTo(e.target.value)}
            style={{ width:'100%', padding:'10px 12px', border:'1.5px solid #e5e7eb', borderRadius:8, fontSize:14, fontFamily:FONT, color:'#374151', outline:'none', background:'#fff', cursor:'pointer' }}>
            <option value="">— Unassigned —</option>
            {employees.map(emp => {
              const eid = String(resolveEmpId(emp))
              const name = resolveEmpName(emp) || eid
              return <option key={eid} value={eid}>{name}</option>
            })}
          </select>
          <button onClick={handleAssign}
            disabled={savingA || !assignTo || assignTo === String(enquiry.assigned_to || '')}
            style={{ padding:'10px', border:'none', borderRadius:8, fontSize:14, fontWeight:600, cursor:'pointer', transition:'all .15s',
              background:(savingA || !assignTo || assignTo === String(enquiry.assigned_to || '')) ? '#F3F4F6' : PRIMARY,
              color:(savingA || !assignTo || assignTo === String(enquiry.assigned_to || '')) ? '#9CA3AF' : '#fff',
            }}>
            {savingA ? 'Assigning...' : 'Confirm Assignment'}
          </button>
        </div>
      </div>

      {/* Quick Info */}
      <div style={{ background:'#F3F4F6', borderRadius:10, border:'1px solid #e5e7eb', padding:'16px 18px' }}>
        <div style={{ fontSize:11.5, fontWeight:700, color:'#4B5563', marginBottom:12, textTransform:'uppercase', letterSpacing:'0.5px' }}>Quick Info</div>
        <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
          {[
            ['Enquiry No', enquiry.enquiry_number],
            ['Status', enquiry.status],
            ['Priority', PRIORITY_LABELS[enquiry.priority]||'—'],
            ['Due Date', enquiry.due_date || '—'],
          ].map(([label, value]) => (
            <div key={label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:8 }}>
              <span style={{ fontSize:13, color:'#6B7280' }}>{label}</span>
              <span style={{ fontSize:13, fontWeight:600, color:PRIMARY }}>{value || '—'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════
   MAIN COMPONENT - Unified for both Employee and Manager
════════════════════════════════════════════════════════════ */
export default function OADetail({ basePath = '/employee/order-acknowledgements', role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  const [oa, setOa] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const [orderDetails, setOrderDetails] = useState({
    order_number:'', order_type:'std.mfg.comp', order_date:'', quote_date:'',
    order_book_number:'', customer_po_number:'NA', po_date:'', delivery_date:'',
    division:'LQP', project_type:'', expected_delivery_date:'',  // ← ADD THIS
  })
  const [transport, setTransport] = useState({
    mode_of_transport:'By Road', preferred_transporter:'Will be intimated later',
    packing_type:'Card Board', ecc_exemption:'Not Applicable',
    road_permit:'Not Required', shipping_gst:'Not Required',
    loi_number:'NA', project_name:'NA',
  })

  const [billing, setBilling] = useState({ entity_name:'', address_line:'', contact_person:'', contact_email:'', contact_number:'' })
  const [shipping, setShipping] = useState({ entity_name:'', address_line:'', contact_person:'', contact_email:'', contact_number:'' })
  const [sameAsBilling, setSame] = useState(false)
  const [billingEntities, setBillingEntities] = useState([])
  const [shippingEntities, setShippingEntities] = useState([])

  const [lineItems, setLineItems] = useState([])
  const [showProductModal, setShowProductModal] = useState(false)

  const [commTab, setCommTab] = useState('Commercial Terms')
  const [commTerms, setCommTerms] = useState({
    currency:'INR',
    // ── 1–6: Price / Packing / Freight / Insurance / GST / Drawing Approval ──
    price_basis:'Ex Works Pune',
    packing_forwarding:'Standard Packing included in above price.', packing_extra_percentage:'',
    freight_charges:"Extra as Applicable to Customer's account",
    insurance:"Extra as Applicable, to Customer's account.",
    gst_terms:'Extra as applicable to Customer account.',
    drawing_approval:'As this is Standard Product –Drawing Approval /Manufacturing Clearance Not Applicable.',
    // ── 7: Delivery ──
    delivery_period_weeks:4,
    delivery_basis:'Receipt of technically and commercially clear Purchase order',
    // ── 8: Inspection & Dispatch Clearance ──
    inspection:'Against submission of Test Certificates (Inspection Visit Not required)',
    dispatch_clearance:'Against submission of Test Certificates (Inspection Visit Not required)',
    // ── 9: Warranty ──
    warranty: DEFAULT_WARRANTY,
    // ── 10: Terms of Payment (structured milestones) ──
    payment_milestones:[],
    // ── 11: Technical Specifications & BOM override ──
    technical_spec_note: DEFAULT_TECHNICAL_SPEC,
    // ── 12–13: Erection / Commissioning ──
    erection_guidelines:'Not Applicable',
    commissioning_support:'Not Applicable', commissioning_visits:'', commissioning_days:'',
    // ── Special Notes ──
    special_notes:[],
    // ── Existing document/format fields (unchanged by the T&C form) ──
    ld_clause:'Not Applicable', test_certificate:'Required',
    abg_format:'Not Applicable', pbg_format:'Required',
    sd_format:'12 months from date of supply against',
    schedule_dispatch_date:'',
    order_processing_name:'', order_processing_email:'', order_processing_phone:'',
    regional_manager_name:'', regional_manager_email:'', regional_manager_phone:'',
    project_exec_name:'', project_exec_email:'', project_exec_phone:'',
    customer_support_1_name:'', customer_support_1_email:'', customer_support_1_phone:'',
    customer_support_2_name:'', customer_support_2_email:'', customer_support_2_phone:'',
    channel_partner:'ZS Associates', commission:'0.00', commission_amount:'0',
    consultant_name:'ZS Associates', consultant_charges:'0',
    order_cancellation:'No', order_cancelled_by:'', cancellation_reason:'NA',
    brief_description:'NA', remark:'NA',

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
  })
  const [shortSupplyItems, setShortSupplyItems] = useState([])
  const [attachments, setAttachments] = useState([])
  const [uploading, setUploading] = useState(false)

  // Compute totals
  const { enriched: enrichedItems, subTotal: totalOrderValue, totalTax, grandTotal } = computeTotals(lineItems)
  const taxSummary = getTaxSummary(lineItems, totalTax)

  // ── Payment milestone helpers (clause 10 — Terms of Payment) ──────────────
  const addMilestone = () => setCommTerms(p => ({ ...p, payment_milestones: [...(p.payment_milestones || []), { option: 'with_po', percentage: '' }] }))
  const updateMilestone = (i, patch) => setCommTerms(p => ({ ...p, payment_milestones: p.payment_milestones.map((m, idx) => idx === i ? { ...m, ...patch } : m) }))
  const removeMilestone = i => setCommTerms(p => ({ ...p, payment_milestones: p.payment_milestones.filter((_, idx) => idx !== i) }))
  const paymentTotal = (commTerms.payment_milestones || []).reduce((s, m) => s + (Number(m.percentage) || 0), 0)

  // ── Special note helpers (clause 11 — Special Notes) ──────────────────────
  const addSpecialNote = () => setCommTerms(p => ({ ...p, special_notes: [...(p.special_notes || []), { option: 'nil', percentage: '', label: '' }] }))
  const updateSpecialNote = (i, patch) => setCommTerms(p => ({ ...p, special_notes: p.special_notes.map((m, idx) => idx === i ? { ...m, ...patch } : m) }))
  const removeSpecialNote = i => setCommTerms(p => ({ ...p, special_notes: p.special_notes.filter((_, idx) => idx !== i) }))

  // Populate address entity dropdown options
  const populateEntityOptions = (customerData) => {
    if (!customerData?.addresses) return
    const bill = customerData.addresses.filter(a => a.address_type === 'BILLING')
    const ship = customerData.addresses.filter(a => a.address_type === 'SHIPPING')
    setBillingEntities(bill.length ? bill : customerData.addresses)
    setShippingEntities(ship.length ? ship : customerData.addresses)
  }

  useEffect(() => {
      if (!id) { setError('No OA ID provided.'); setLoading(false); return }
      setLoading(true)
      api.get(`/orders/oa/${id}/`)
        .then(r => {
          const data = r.data
          setOa(data)
          setAttachments(data.attachments || [])

          const tr = data.transport_details || {}
          
          // 🔥 CRITICAL: If po_date is empty in transport_details but exists in quotation, use it
          let poDateValue = tr.po_date || ''
          if (!poDateValue && data.quotation?.po_date) {
            poDateValue = data.quotation.po_date
          }

          const enquiryDivision = data.enquiry_division || data.quotation?.enquiry?.division || tr.division || 'LQP'
          const enquiryOrderType = data.enquiry_order_type || data.quotation?.enquiry?.order_type || tr.order_type_display || ''

          setTransport(p => ({ ...p, ...tr }))

          setOrderDetails({
            order_number: data.oa_number || tr.order_number || '',
            order_type: tr.order_type || 'std.mfg.comp',
            order_date: tr.order_date || '',
            quote_date: tr.quote_date || '',
            order_book_number: data.oa_number || tr.order_book_number || '',
            customer_po_number: tr.customer_po_number || 'NA',
            po_date: poDateValue,
            delivery_date: tr.delivery_date || '',
            expected_delivery_date: tr.expected_delivery_date || '',  // ← ADD THIS
            division: enquiryDivision,
            order_type_display: enquiryOrderType,
            project_type: tr.project_type || '',
          })
          setBilling(data.billing_snapshot || {})
          setShipping(data.shipping_snapshot || {})

        const items = (data.line_items || []).map(li => ({
          id: li.id,
          job_code: li.job_code || '',
          customer_part_no: li.customer_part_no || '',
          part_no: li.part_no || '',
          product_name_snapshot: li.product_name_snapshot || li.description || '',
          description: li.description || '',
          hsn_code: li.hsn_code || '',
          quantity: li.quantity || 0,
          unit: li.unit || 'NOS',
          unit_price: li.unit_price || 0,
          tax_group_code: li.tax_group_code || 'GST 18%',
          tax_percent: Number(li.tax_percent) || 0,
          tax_amount: Number(li.tax_amount) || 0,
          total: Number(li.total) || 0,
        }))
        setLineItems(items)

        if (data.commercial_terms) {
          const ct = data.commercial_terms
          const isCommProvide = ct.commissioning_support && ct.commissioning_support.includes('Shall be provided to your Site team')
          const commMatch = isCommProvide ? /Shall be provided to your Site team-\s*(\d+)\s*Visits for Total\s*(\d+)\s*Days/i.exec(ct.commissioning_support) : null

          setCommTerms(p => ({
            ...p,
            ...ct,
            warranty: ct.warranty || DEFAULT_WARRANTY,
            technical_spec_note: ct.technical_spec_note || DEFAULT_TECHNICAL_SPEC,
            commissioning_support: isCommProvide 
              ? 'Shall be provided to your Site team- __ Visits for Total ___   Days.' 
              : (ct.commissioning_support || 'Not Applicable'),
            commissioning_visits: commMatch ? commMatch[1] : (ct.commissioning_visits || ''),
            commissioning_days: commMatch ? commMatch[2] : (ct.commissioning_days || ''),
            payment_milestones: Array.isArray(ct.payment_milestones) ? ct.payment_milestones : [],
            ...parseSpecialNotes(ct.special_notes),

            // 15–21 Extra Commercial Terms
            price_validity: ct.price_validity || '',
            price_validity_date: parseValidityDate(ct.price_validity),
            po_cancellation_days: parseDays(ct.po_cancellation, /within\s+(\d+)\s+days/) || 30,
            po_cancellation: ct.po_cancellation || 'For PO cancellation the purchaser shall be liable to pay 10% of the total PO value within 30 days from the date of Cancellation.',
            ordering_info: ct.ordering_info || 'Steam Equipments Limited, No-44, Tiny Industrial Estate, Kondhwa Budruk, Pune-411048 India',
            force_majeure: ct.force_majeure || `The delivery schedule shall be suitably extended if the following FORCE MAJEURE conditions affect the VENDOR/MAJOR SUBCONTRACTORS.\nAct of God.\nFires, Epidemics, Floods, Riots, Wars\nChanges in the government’s Import Policy relevant to vendor’s imported inputs.\nAny Act of Govt’s Bodies/Institutions/Law Enforcing Agencies.\nAny situation beyond the reasonable control of the vendor.`,
            cost_over_run_days: parseDays(ct.cost_over_run, /within\s+(\d+)\s+days/) || 30,
            cost_over_run: ct.cost_over_run || 'If the client is not able to receive the system within 30 days from the delivery date agreed upon in the PO, then prices would stand revised as per RBI guidelines on cost escalation.',
            country_origin_material_certs: ct.country_origin_material_certs || 'Shall be charges extra if required.',
            escalation_metrics: (() => {
              const list = Array.isArray(ct.escalation_metrics) ? ct.escalation_metrics : [];
              return [0,1,2,3].map(i => ({
                name: (list[i] && list[i].name) || '',
                phone: (list[i] && list[i].phone) || '',
              }));
            })(),
          }))
        }

        if (data.customer_detail) {
          populateEntityOptions(data.customer_detail)
        }
      })
      .catch(err => {
        console.error(err)
        setError('Failed to load OA. Please go back and try again.')
      })
      .finally(() => setLoading(false))
  }, [id])

  // Address helpers
  const updateBilling = (k, v) => {
    setBilling(p => ({ ...p, [k]: v }))
    if (sameAsBilling) setShipping(p => ({ ...p, [k]: v }))
  }
  const handleSame = (checked) => {
    setSame(checked)
    if (checked) setShipping({ ...billing })
  }
  const addrToForm = a => ({
    entity_name: a.entity_name || '',
    address_line: a.address_line || '',
    contact_person: a.contact_person || '',
    contact_email: a.contact_email || '',
    contact_number: a.contact_number || '',
  })
  const handleBillingEntitySelect = a => { const f = addrToForm(a); setBilling(f); if (sameAsBilling) setShipping(f) }
  const handleShippingEntitySelect = a => setShipping(addrToForm(a))

  // Line item helpers
  const removeLineItem = i => setLineItems(p => p.filter((_, idx) => idx !== i))
  const openEditItem = i => setShowProductModal(true)

  // Build payload for PATCH
  const buildPayload = (status) => ({
    status,
    billing_snapshot: billing,
    shipping_snapshot: sameAsBilling ? billing : shipping,
    transport_details: { 
        ...transport, 
        ...orderDetails,
        // Ensure po_date is included and preserved
        po_date: orderDetails.po_date || transport.po_date || '',
        // Ensure order_date is also set
        order_date: orderDetails.order_date || orderDetails.po_date || transport.order_date || '',
        // Ensure expected_delivery_date is included
        expected_delivery_date: orderDetails.expected_delivery_date || transport.expected_delivery_date || '',
    },
    line_items: enrichedItems.map(li => ({
        job_code: li.job_code || '',
        customer_part_no: li.customer_part_no || '',
        part_no: li.part_no || '',
        description: li.product_name_snapshot || li.description || '',
        hsn_code: li.hsn_code || '',
        quantity:         round2(li.quantity),
        unit:             li.unit             || 'NOS',
        unit_price:       round2(li.unit_price),
        tax_group_code:   li.tax_group_code   || '',
        tax_percent:      round2(li.tax_percent),
        tax_amount:       round2(li.tax_amount),
        total:            round2(li.total),
    })),
    commercial_terms: buildCommercialTermsPayload(commTerms, { totalOrderValue, totalTax, grandTotal, taxSummary }),
  })

  const validateTerms = () => {
    if (billing.contact_number && String(billing.contact_number).trim().startsWith('-')) {
      alert("Billing Contact Number can't be negative");
      return false;
    }
    if (!sameAsBilling && shipping.contact_number && String(shipping.contact_number).trim().startsWith('-')) {
      alert("Shipping Contact Number can't be negative");
      return false;
    }
    if (transport.loi_number && String(transport.loi_number).trim().startsWith('-')) {
      alert("LOI Number can't be negative");
      return false;
    }

    if (commTerms.delivery_period_weeks && Number(commTerms.delivery_period_weeks) < 0) {
      alert("Delivery Weeks can't be negative");
      return false;
    }
    if (commTerms.payment_milestones && commTerms.payment_milestones.some(m => Number(m.percentage) < 0)) {
      alert("Payment Milestone percentage can't be negative");
      return false;
    }
    if (commTerms.special_notes && commTerms.special_notes.some(n => Number(n.percentage) < 0)) {
      alert("Special Note percentage can't be negative");
      return false;
    }
    if (commTerms.commissioning_support && commTerms.commissioning_support !== 'Not Applicable') {
      if (commTerms.commissioning_visits && Number(commTerms.commissioning_visits) < 0) {
        alert("Commissioning visits can't be negative");
        return false;
      }
      if (commTerms.commissioning_days && Number(commTerms.commissioning_days) < 0) {
        alert("Commissioning total days can't be negative");
        return false;
      }
    }
    if (commTerms.po_cancellation_days && Number(commTerms.po_cancellation_days) < 0) {
      alert("PO Cancellation days can't be negative");
      return false;
    }
    if (commTerms.cost_over_run_days && Number(commTerms.cost_over_run_days) < 0) {
      alert("Cost Over Run days can't be negative");
      return false;
    }

    if (commTerms.commission && Number(commTerms.commission) < 0) {
      alert("Channel Partner Commission (%) can't be negative");
      return false;
    }
    if (commTerms.commission_amount && Number(commTerms.commission_amount) < 0) {
      alert("Channel Partner Commission Amount can't be negative");
      return false;
    }
    if (commTerms.consultant_charges && Number(commTerms.consultant_charges) < 0) {
      alert("Channel Partner Consultant Charges can't be negative");
      return false;
    }

    const factoryPhones = [
      ['order_processing_phone', 'Order Processing Phone'],
      ['regional_manager_phone', 'Regional Manager Phone'],
      ['project_exec_phone', 'Project Exec/Dist Phone'],
      ['customer_support_1_phone', 'Customer Support (1) Phone'],
      ['customer_support_2_phone', 'Customer Support (2) Phone'],
    ];

    for (const [key, label] of factoryPhones) {
      if (commTerms[key] && String(commTerms[key]).trim().startsWith('-')) {
        alert(`${label} can't be negative`);
        return false;
      }
    }

    return true;
  }

  const handleSaveDraft = async () => {
    if (!validateTerms()) return
    setSaving(true)
    try {
      await api.patch(`/orders/oa/${id}/`, buildPayload('DRAFT'))
      navigate(basePath)
    } catch (e) {
      console.error(e)
      alert(e.response?.data ? JSON.stringify(e.response.data, null, 2) : 'Something went wrong')
    } finally { setSaving(false) }
  }

  const handleShareOA = async () => {
    if (!validateTerms()) return
    setSaving(true)
    try {
      await api.patch(`/orders/oa/${id}/`, buildPayload('DRAFT'))
      await api.post(`/orders/oa/${id}/share/`)
      navigate(basePath)
    } catch (e) {
      console.error(e)
      alert(e.response?.data ? JSON.stringify(e.response.data, null, 2) : 'Something went wrong')
    } finally { setSaving(false) }
  }

  const handleFileUpload = async (e) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)

    const uploadPromises = Array.from(files).map(async (file) => {
      const formData = new FormData()
      formData.append('file', file)
      try {
        const res = await api.post(`/orders/oa/${id}/upload_file/`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        })
        return res.data
      } catch (err) {
        console.error('File upload failed:', err)
        return null
      }
    })

    const results = await Promise.all(uploadPromises)
    const successUploads = results.filter(Boolean)
    if (successUploads.length > 0) {
      setAttachments(prev => [...prev, ...successUploads])
    }
    setUploading(false)
  }

  const handleDeleteAttachment = async (attachmentId) => {
    if (!window.confirm('Are you sure you want to remove this attachment?')) return
    try {
      await api.delete(`/orders/oa-attachments/${attachmentId}/`)
      setAttachments(prev => prev.filter(att => att.id !== attachmentId))
    } catch (err) {
      console.error('Failed to delete attachment:', err)
      alert('Failed to delete attachment. Please try again.')
    }
  }

  const handleDownload = async (fileUrl, fileName) => {
    try {
      const response = await fetch(fileUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', fileName)
      document.body.appendChild(link)
      link.click()
      link.parentNode.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Download failed:', err)
      window.open(fileUrl, '_blank')
    }
  }

  // Derived values
  const customerData = oa?.customer_detail || null
  const defaultPOC = customerData?.pocs?.find(p => p.is_primary) || customerData?.pocs?.[0] || null
  const primaryPOC = {
    name: oa?.poc_name || oa?.quotation?.enquiry_poc_name || oa?.quotation?.enquiry?.poc_name || defaultPOC?.name,
    email: oa?.poc_email || oa?.quotation?.enquiry_poc_email || oa?.quotation?.enquiry?.poc_email || defaultPOC?.email,
    phone: oa?.poc_phone || oa?.quotation?.enquiry_poc_phone || oa?.quotation?.enquiry?.poc_phone || defaultPOC?.phone,
    designation: oa?.poc_designation || oa?.quotation?.enquiry_poc_designation || oa?.quotation?.enquiry?.poc_designation || defaultPOC?.designation,
  }
  const quotNum = oa?.quotation_number || ''
  const oaNum = oa?.oa_number || ''
  const oaStatus = oa?.status || ''
  const enquiryId = oa?.enquiry || null

  const isConverted = oaStatus === 'CONVERTED'
  const isManager = role === 'manager'

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:320, fontFamily:FONT, background:'#f8f9fb' }}>
      <div style={{ width:34, height:34, border:`3px solid #e5e7eb`, borderTopColor:PRIMARY, borderRadius:'50%', animation:'spin .8s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  if (error) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:320, fontFamily:FONT, flexDirection:'column', gap:12 }}>
      <div style={{ color:'#dc2626', fontSize:14, fontWeight:600 }}>{error}</div>
      <button onClick={() => navigate(basePath)} style={{ padding:'8px 20px', borderRadius:8, border:'1.5px solid #e2e8f0', background:'#fff', cursor:'pointer', fontSize:13, fontFamily:FONT }}>
        Go Back
      </button>
    </div>
  )

  return (
    <div style={{ fontFamily:FONT, width:'100%', minHeight:'100vh', background:'#f8f9fb', padding:'0 0 48px' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing:border-box; }
        @keyframes spin { to{transform:rotate(360deg)} }
        input:focus,select:focus,textarea:focus { outline:none; border-color:${PRIMARY}!important; box-shadow:0 0 0 3px rgba(18,44,65,0.08)!important; }
        input,select,textarea { font-family:${FONT}!important; }
      `}</style>

      {showProductModal && (
        <AddProductsModal
          open={showProductModal}
          onClose={() => setShowProductModal(false)}
          initialItems={lineItems}
          onSave={items => { setLineItems(items); setShowProductModal(false) }}
          currency={commTerms?.currency || 'INR'}
        />
      )}

      {/* PAGE HEADER */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'18px 28px', borderBottom:'1px solid #e8edf2', background:'#fff', boxShadow:'0 1px 3px rgba(0,0,0,0.05)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <button onClick={() => navigate(-1)} style={{ width:34, height:34, borderRadius:8, border:'1.5px solid #e2e8f0', background:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Icon d={ic.arrowLeft} size={15} color="#64748b" />
          </button>
          <h1 style={{ margin:0, fontSize:18, fontWeight:700, color:PRIMARY, letterSpacing:'-0.2px' }}>Order Acknowledgment</h1>
          {oaStatus && (
            <span style={{
              padding:'3px 10px', borderRadius:99, fontSize:11.5, fontWeight:700,
              color: oaStatus==='CONVERTED'?'#1e88e5': oaStatus==='DRAFT'?'#f59e0b':'#16a34a',
              background: oaStatus==='CONVERTED'?'#e2f1ff': oaStatus==='DRAFT'?'#fffbeb':'#f0fdf4',
            }}>
              {oaStatus==='CONVERTED'?'Sent': oaStatus==='DRAFT'?'Draft':'Pending'}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {oa && (
            <OAPDFPanel
              oaId={oa.id}
              oaNumber={oa.oa_number}
              status={oaStatus}
            />
          )}
        </div>
      </div>

      {/* MAIN CONTENT - Two column layout for manager, single column for employee */}
      <div style={{ padding:'20px 28px' }}>
        <div style={{ display: isManager ? 'grid' : 'block', gridTemplateColumns: isManager ? '1fr 290px' : '1fr', gap: isManager ? 22 : 0, alignItems:'start' }}>
          
          {/* LEFT COLUMN - Main OA Content (same for both roles) */}
          <div>
            {/* SECTION 1: OA INFO */}
            <div style={{ background:'#fff', borderRadius:10, padding:'20px 24px', border:'1px solid #e8edf2', boxShadow:'0 1px 3px rgba(0,0,0,0.04)', marginBottom:16 }}>
              <SectionTitle title="Order Acknowledgment Info" />
              <div style={{ display:'flex', alignItems:'center', gap:16, flexWrap:'wrap' }}>
                <div style={{ flex:1, minWidth:220 }}>
                  <FInput label="Quotation Number" value={quotNum} onChange={() => {}} readOnly />
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:4, color:'#9ca3af' }}>
                  <div style={{ width:80, borderTop:'2px dashed #d1d5db' }} />
                  <Icon d={ic.arrow} size={16} color="#9ca3af" />
                </div>
                <div style={{ flex:1, minWidth:220 }}>
                  <FInput label="OA Number" value={oaNum} onChange={() => {}} readOnly />
                </div>
              </div>
            </div>

            {/* SECTION 2: CUSTOMER DETAILS */}
            {customerData && (
              <div style={{ background:'#fff', borderRadius:10, padding:'20px 24px', border:'1px solid #e8edf2', boxShadow:'0 1px 3px rgba(0,0,0,0.04)', marginBottom:16 }}>
                <SectionTitle title="Customer Details" />
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:14, alignItems:'start' }}>
                  {/* Company info */}
                  <div style={{ border:'1px solid #e8edf2', borderRadius:8, padding:16, background:'#fff', borderTop:`2px solid ${PRIMARY}22` }}>
                    <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:12 }}>
                      <Icon d={ic.building} size={13} color="#6b7280" />
                      <span style={{ fontSize:12.5, fontWeight:700, color:PRIMARY, textTransform:'uppercase', letterSpacing:'0.04em' }}>Customer Details</span>
                    </div>
                    {[
                      ['Entity Name', customerData.company_name],
                      ['Region', customerData.region],
                      ['Country', customerData.country],
                      ['State', customerData.state],
                      ['City', customerData.city],
                    ].map(([label, val]) => (
                      <div key={label} style={{ display:'flex', padding:'6px 0', borderBottom:'1px solid #f4f6f9' }}>
                        <span style={{ minWidth:96, color:'#7a8899', fontSize:12, fontWeight:500 }}>{label} :</span>
                        <span style={{ color:'#1a2332', fontSize:12, fontWeight:500 }}>{val || '—'}</span>
                      </div>
                    ))}
                  </div>
                  {/* POC */}
                  <div style={{ border:'1px solid #e8edf2', borderRadius:8, padding:16, background:'#fff', borderTop:`2px solid ${PRIMARY}22` }}>
                    <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:12 }}>
                      <Icon d={ic.user} size={13} color="#6b7280" />
                      <span style={{ fontSize:12.5, fontWeight:700, color:PRIMARY, textTransform:'uppercase', letterSpacing:'0.04em' }}>Contact Detail (POC)</span>
                    </div>
                    {primaryPOC.name || primaryPOC.email || primaryPOC.phone || primaryPOC.designation
                      ? [['Name', primaryPOC.name], ['Designation', primaryPOC.designation], ['Email', primaryPOC.email], ['Phone', primaryPOC.phone]].filter(([_, v]) => Boolean(v)).map(([l, v]) => (
                          <div key={l} style={{ padding: '6px 0', borderBottom: '1px solid #f4f6f9', display: 'flex' }}>
                            <span style={{ minWidth: 70, color: '#7a8899', fontSize: 12, fontWeight: 500 }}>{l} :</span>
                            <span style={{ fontSize: 12, color: '#1a2332', fontWeight: 500 }}>{v || '—'}</span>
                          </div>
                        ))
                      : <span style={{ color: '#9ca3af', fontSize: 12 }}>No POC on record</span>}
                  </div>
                  {/* OA Value */}
                  <div style={{ border:'1px solid #e8edf2', borderRadius:8, padding:16, background:'#fff', borderTop:`2px solid ${PRIMARY}22` }}>
                    <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:12 }}>
                      <Icon d={ic.tag} size={13} color="#6b7280" />
                      <span style={{ fontSize:12.5, fontWeight:700, color:PRIMARY, textTransform:'uppercase', letterSpacing:'0.04em' }}>Order Acknowledgment Value</span>
                    </div>
                    <div style={{ fontSize:24, fontWeight:700, color:PRIMARY, marginBottom:6, letterSpacing:'-0.5px' }}>₹{fmt(grandTotal || oa?.total_value)}</div>
                    <div style={{ fontSize:12, color:'#94a3b8', fontStyle:'italic', lineHeight:1.6 }}>{numToWords(grandTotal || oa?.total_value)}</div>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 5: BILLING & SHIPPING */}
            <div style={{ background:'#fff', borderRadius:10, padding:'20px 24px', border:'1px solid #e8edf2', boxShadow:'0 1px 3px rgba(0,0,0,0.04)', marginBottom:16 }}>
              <SectionTitle title="Billing & Shipping Details" />
              <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
                <AddressCard title="Bill To :" icon={<Icon d={ic.building} size={14} color="#6b7280" />} borderColor="#c7d9f5"
                  data={billing} onChange={updateBilling}
                  entityOptions={billingEntities} onEntitySelect={handleBillingEntitySelect} />
                <AddressCard title="Ship To :" icon={<Icon d={ic.arrow} size={14} color="#6b7280" />} borderColor="#f5c7a0"
                  data={shipping} onChange={(k,v) => { setSame(false); setShipping(p=>({...p,[k]:v})) }}
                  sameCheck={sameAsBilling} onSameChange={() => handleSame(!sameAsBilling)} sameLabel="Same as billing address"
                  entityOptions={shippingEntities} onEntitySelect={handleShippingEntitySelect} />
              </div>
            </div>

    {/* ── SECTION 3: ORDER DETAILS ── */}
    <div style={card}>  
      <SectionTitle title="Order Details" />
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16 }}>
        <FInput label="Order Number" value={orderDetails.order_number} onChange={() => {}} readOnly />
        <FInput label="Order Book Number" value={orderDetails.order_book_number} onChange={() => {}} readOnly />
        <FInput label="Customer PO Number" value={orderDetails.customer_po_number} onChange={() => {}} readOnly />
        <FInput label="PO Date" value={orderDetails.po_date} onChange={() => {}} readOnly type="date" />
        <FInput label="Quote Date" value={orderDetails.quote_date} onChange={() => {}} readOnly type="date" />
        <FInput 
          label="Expected Delivery Date" 
          value={orderDetails.expected_delivery_date} 
          onChange={e => setOrderDetails(p => ({ ...p, expected_delivery_date: e.target.value }))} 
          type="date" 
          placeholder="Set expected delivery date"
        />
        <FInput label="Division" value={orderDetails.division || '—'} onChange={() => {}} readOnly />
        <FInput label="Order Type" value={orderDetails.order_type_display || oa?.enquiry_order_type || oa?.quotation?.enquiry?.order_type || '—'} onChange={() => {}} readOnly />
        <div style={{ gridColumn: 'span 4' }}>
          <FSelect label="Project Type" value={orderDetails.project_type} onChange={e => setOrderDetails(p => ({ ...p, project_type: e.target.value }))}>
            <option value="">Select Project Type</option>
            <option value="SWAS Projects (LQP)">SWAS Projects (LQP)</option>
            <option value="Gas Projects / Trading (Teledyne) - GQP">Gas Projects / Trading (Teledyne) - GQP</option>
            <option value="Moisture/Humidity Projects/Oxygen-MQP">Moisture/Humidity Projects/Oxygen-MQP</option>
            <option value="Liquid / Gas Analyser Spares - SPR">Liquid / Gas Analyser Spares - SPR</option>
            <option value="Liquid Systems / Trading - LQS">Liquid Systems / Trading - LQS</option>
            <option value="Sample Cooler / VREL / TSV / BRVP / Cation / Valves - MFG">Sample Cooler / VREL / TSV / BRVP / Cation / Valves - MFG</option>
            <option value="Analysers (pH/Cond/BOD/COD/TOC/OIW/Opacity/Others) - ANA">Analysers (pH/Cond/BOD/COD/TOC/OIW/Opacity/Others) - ANA</option>
            <option value="Services / AMC - SQS">Services / AMC - SQS</option>
            <option value="Non-Standard / Misc / Custom Made Systems - NSI">Non-Standard / Misc / Custom Made Systems - NSI</option>
            <option value="Ambient Air Quality Monitoring System(AAQMS)">Ambient Air Quality Monitoring System(AAQMS)</option>
            <option value="Steam Pressure Reducing and Desuperheating System (PRDS)">Steam Pressure Reducing and Desuperheating System (PRDS)</option>
            <option value="Continous Emmission Monitoring System (CEMS)">Continous Emmission Monitoring System (CEMS)</option>
            <option value="Flowmeter (FM)">Flowmeter (FM)</option>
            <option value="Press/Temp Guage RTD">Press/Temp Guage RTD</option>
            <option value="Shelter/HVAC/Container - SHL">Shelter/HVAC/Container - SHL</option>
            <option value="Standard Equipment">Standard Equipment</option>
            <option value="Custom Project">Custom Project</option>
            <option value="Service Contract">Service Contract</option>
          </FSelect>
        </div>

        {/* PO Attachment Display */}
        {(oa?.po_attachment_url || oa?.po_attachment || oa?.quotation?.po_attachment_url) && (
          <div style={{ gridColumn: 'span 4', marginTop: 12, padding: '12px 16px', background: '#f0fdf4', borderRadius: 7, border: '1px solid #86efac' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth={2}>
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
                <span style={{ fontSize: '13px', fontWeight: 500, color: '#14532d' }}>
                  PO Attachment: {(oa.po_attachment_url || oa.po_attachment || oa.quotation?.po_attachment_url)?.split('/').pop() || 'PO File'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <a 
                  href={oa.po_attachment_url || oa.po_attachment || oa.quotation?.po_attachment_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ fontSize: '13px', color: '#16a34a', textDecoration: 'none', fontWeight: 600 }}
                >
                  View
                </a>
                <a 
                  href={oa.po_attachment_url || oa.po_attachment || oa.quotation?.po_attachment_url} 
                  download
                  style={{ fontSize: '13px', color: '#16a34a', textDecoration: 'none', fontWeight: 600 }}
                >
                  Download
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>

            {/* SECTION 6: LINE ITEMS */}
            <div style={{ background:'#fff', borderRadius:10, padding:'20px 24px', border:'1px solid #e8edf2', boxShadow:'0 1px 3px rgba(0,0,0,0.04)', marginBottom:16 }}>
              <SectionTitle title="Order Details (Line Items)"
                action={
                  !isConverted && (
                    <button onClick={() => setShowProductModal(true)}
                      style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 18px', borderRadius:8, border:'1.5px solid #e2e8f0', background:'#fff', color:PRIMARY, fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:FONT, boxShadow:'0 1px 3px rgba(0,0,0,0.06)' }}>
                      <Icon d={ic.plus} size={13} color={PRIMARY} /> Add Products
                    </button>
                  )
                }
              />
              <LineItemsTable items={lineItems} onRemove={removeLineItem} onEdit={openEditItem} />

              {lineItems.length > 0 && (
                <div style={{ marginTop:16, borderTop:'2px solid #f3f4f6', paddingTop:14 }}>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6 }}>
                    <div style={{ display:'flex', gap:48, fontSize:13.5, color:'#374151' }}>
                      <span>Sub Total (excl. tax)</span>
                      <span style={{ fontWeight:600, minWidth:130, textAlign:'right' }}>₹{fmt(totalOrderValue)}</span>
                    </div>
                    <div style={{ display:'flex', gap:48, fontSize:13.5, color:'#374151' }}>
                      <span>Total Tax</span>
                      <span style={{ fontWeight:600, minWidth:130, textAlign:'right' }}>₹{fmt(totalTax)}</span>
                    </div>
                    <div style={{ display:'flex', gap:48, fontSize:15, fontWeight:700, color:PRIMARY, borderTop:'1.5px solid #e5e7eb', paddingTop:8, marginTop:2 }}>
                      <span>Total Order Value (incl. tax)</span>
                      <span style={{ minWidth:130, textAlign:'right' }}>₹{fmt(grandTotal)}</span>
                    </div>
                    <div style={{ fontSize:12.5, color:'#6b7280', fontStyle:'italic' }}>
                      Rupees {numToWords(grandTotal)}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 4: TRANSPORTATION */}
            <div style={{ background:'#fff', borderRadius:10, padding:'20px 24px', border:'1px solid #e8edf2', boxShadow:'0 1px 3px rgba(0,0,0,0.04)', marginBottom:16 }}>
              <SectionTitle title="Transportation Detail" />
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16 }}>
                <FSelect label="Mode of Transport" value={transport.mode_of_transport} onChange={e=>setTransport(p=>({...p,mode_of_transport:e.target.value}))}>
                  {['By Road','By Air','By Sea','By Rail'].map(o=><option key={o}>{o}</option>)}
                </FSelect>
                <FSelect label="Preferred Transporter" value={transport.preferred_transporter} onChange={e=>setTransport(p=>({...p,preferred_transporter:e.target.value}))}>
                  <option>Will be intimated later</option><option>DHL</option><option>FEDEX</option><option>DTDC</option><option>BlUE DART</option> <option>ANJALI TRANSPORT</option> <option>ANJALI COURIER</option> 
                  <option>AREMAX</option> <option>AVINASH CARRIERS</option> <option>CHINTAMANI</option> <option>EXPRESS MAIL</option> <option>FAIRHAL</option> <option>FIRST FLIGHT</option> <option>Gati</option> 
                  <option>GLAZ FLASH</option> <option>JK TRANSPORT</option> <option>MAHAVIR</option> <option>MARUTI</option> <option>NUTRACKONLL</option> <option>OVER NITE</option> <option>PALANDE</option> <option>PERFECT</option>
                  <option>POSTOFFICE</option> <option>PROFESSIONAL</option> <option>PROFESSIOANAL</option> <option>SAFEEXPRESS</option> <option>SANDEEP TRANSPORT</option> <option>SPEED POST</option> <option>TCI FREIGHT</option> <option>TIRUPATI</option>
                  <option>TNT</option> <option>TRACKON</option> <option>UPS JETAIR EXPRESS</option> <option>V TRANSPORT</option> <option>VICHARE</option> <option>XPS</option>
                </FSelect>
                <FSelect label="Packing Type" value={transport.packing_type} onChange={e=>setTransport(p=>({...p,packing_type:e.target.value}))}>
                  {['Card Board','Wooden Crate','Bubble Wrap','Foam','Custom'].map(o=><option key={o}>{o}</option>)}
                </FSelect>
                <FSelect label="ECC Exemption Letter" value={transport.ecc_exemption} onChange={e=>setTransport(p=>({...p,ecc_exemption:e.target.value}))}>
                  {['Not Applicable','Applicable'].map(o=><option key={o}>{o}</option>)}
                </FSelect>
                <FSelect label="Road Permit" value={transport.road_permit} onChange={e=>setTransport(p=>({...p,road_permit:e.target.value}))}>
                  {['Not Required','Required'].map(o=><option key={o}>{o}</option>)}
                </FSelect>
                <FSelect label="Shipping GST Number" value={transport.shipping_gst} onChange={e=>setTransport(p=>({...p,shipping_gst:e.target.value}))}>
                  {['Not Required','Required'].map(o=><option key={o}>{o}</option>)}
                </FSelect>
                <FInput label="LOI Number" value={transport.loi_number} onChange={e=>setTransport(p=>({...p,loi_number:e.target.value}))} />
                <FInput label="Project Name" value={transport.project_name} onChange={e=>setTransport(p=>({...p,project_name:e.target.value}))} />
              </div>
            </div>

            {/* SECTION 7: COMMERCIAL TERMS */}
            <div style={{ background:'#fff', borderRadius:10, padding:'20px 24px', border:'1px solid #e8edf2', boxShadow:'0 1px 3px rgba(0,0,0,0.04)', marginBottom:16 }}>
              <SectionTitle title="Commercial Terms" />
              <Tabs tabs={COMMERCIAL_TABS} active={commTab} onChange={setCommTab} />

              {commTab === 'Commercial Terms' && (
                <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                    <FSelect label="Currency" value={commTerms.currency} onChange={e=>setCommTerms(p=>({...p,currency:e.target.value}))}>
                      {['INR','USD','EUR','GBP','AED'].map(c=><option key={c}>{c}</option>)}
                    </FSelect>
                    <div />
                  </div>

                  <FInput label="Net Amount (excl. tax)" value={fmt(totalOrderValue)} onChange={() => {}} readOnly />

                  {/* Tax Summary */}
                  <div style={{ padding:'12px', background:'#f8fafc', borderRadius:8, border:'1px solid #e2e8f0' }}>
                    <div style={{ marginBottom:12, fontWeight:600, color:PRIMARY, fontSize:13 }}>
                      Tax Summary (auto-calculated from line items)
                    </div>
                    {lineItems.length > 0 ? (
                      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                        {[
                          { label:`IGST ${taxSummary.taxPercent}%`, amount: taxSummary.igst, active: taxSummary.type.includes('IGST') },
                          { label:`CGST ${taxSummary.halfTaxPercent}%`, amount: taxSummary.cgst, active: taxSummary.type.includes('CGST') },
                          { label:`SGST ${taxSummary.halfTaxPercent}%`, amount: taxSummary.sgst, active: taxSummary.type.includes('SGST') },
                        ].map(row => (
                          <div key={row.label} style={{ display:'flex', alignItems:'center', gap:12, padding:'8px 12px', background:'#fff', borderRadius:6 }}>
                            <div style={{ width:18, height:18, borderRadius:4, background:row.active?ACCENT:'#e2e8f0', display:'flex', alignItems:'center', justifyContent:'center' }}>
                              {row.active && <Icon d={ic.check} size={10} color="#fff" />}
                            </div>
                            <span style={{ flex:1, fontWeight:500, fontSize:13 }}>{row.label}</span>
                            <span style={{ fontWeight:600, fontSize:13 }}>₹{fmt(row.amount)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ color:'#94a3b8', textAlign:'center', padding:16, fontSize:13 }}>Add line items to see tax summary</div>
                    )}
                  </div>

                  <FInput label="Total (Net + Tax)" value={fmt(grandTotal)} onChange={() => {}} readOnly />
                  <FInput label="Brief Description" value={commTerms.brief_description} onChange={e=>setCommTerms(p=>({...p,brief_description:e.target.value}))} />
                  <FInput label="Remark / Special Instruction" value={commTerms.remark} onChange={e=>setCommTerms(p=>({...p,remark:e.target.value}))} />
                </div>
              )}

              {commTab === 'Terms + Conditions' && (
                <div style={{ display:'flex', flexDirection:'column', gap:22 }}>

                  {/* 1–4: Price / Packing / Freight / Insurance */}
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                    <div>
                      <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>1) Price Basis</p>
                      <ClauseDropdown options={CLAUSE_OPTIONS.price_basis}
                        value={commTerms.price_basis} onChange={v=>setCommTerms(p=>({...p,price_basis:v}))} />
                    </div>

                    <div>
                      <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>2) Packing & Forwarding</p>
                      <ClauseDropdown options={CLAUSE_OPTIONS.packing_forwarding}
                        value={commTerms.packing_forwarding} onChange={v=>setCommTerms(p=>({...p,packing_forwarding:v}))} />
                      {commTerms.packing_forwarding === 'Extra' && (
                        <div style={{ marginTop:8 }}>
                          <FInput label="Packing Extra %" value={commTerms.packing_extra_percentage}
                            onChange={e=>setCommTerms(p=>({...p,packing_extra_percentage:e.target.value}))} type="number" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                    <div>
                      <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>3) Freight</p>
                      <ClauseDropdown options={CLAUSE_OPTIONS.freight_charges}
                        value={commTerms.freight_charges} onChange={v=>setCommTerms(p=>({...p,freight_charges:v}))} />
                    </div>
                    <div>
                      <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>4) Insurance</p>
                      <ClauseDropdown options={CLAUSE_OPTIONS.insurance}
                        value={commTerms.insurance} onChange={v=>setCommTerms(p=>({...p,insurance:v}))} />
                    </div>
                  </div>

                  {/* 5–6: GST / Drawing Approval */}
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                    <div>
                      <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>5) GST</p>
                      <ClauseDropdown options={CLAUSE_OPTIONS.gst_terms}
                        value={commTerms.gst_terms} onChange={v=>setCommTerms(p=>({...p,gst_terms:v}))} />
                    </div>
                    <div>
                      <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>6) Drawing Approval / Manufacturing Clearance</p>
                      <ClauseDropdown options={CLAUSE_OPTIONS.drawing_approval}
                        value={commTerms.drawing_approval} onChange={v=>setCommTerms(p=>({...p,drawing_approval:v}))} />
                    </div>
                  </div>

                  {/* 7: Delivery */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>7) Delivery</p>
                    <div style={{ display:'grid', gridTemplateColumns:'160px 1fr', gap:16 }}>
                      <FInput label="Weeks" value={commTerms.delivery_period_weeks}
                        onChange={e=>setCommTerms(p=>({...p,delivery_period_weeks:e.target.value}))} type="number" />
                      <ClauseDropdown label="From" options={CLAUSE_OPTIONS.delivery_basis}
                        value={commTerms.delivery_basis} onChange={v=>setCommTerms(p=>({...p,delivery_basis:v}))} />
                    </div>
                  </div>

                  {/* 8: Inspection & Dispatch Clearance */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>8) Inspection & Dispatch Clearance</p>
                    <ClauseDropdown options={CLAUSE_OPTIONS.inspection}
                      value={commTerms.inspection} onChange={v=>setCommTerms(p=>({...p,inspection:v}))} />
                  </div>

                  {/* 9: Warranty */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>9) Warranty</p>
                    <FTextarea value={commTerms.warranty}
                      onChange={e=>setCommTerms(p=>({...p,warranty:e.target.value}))} rows={4} />
                  </div>

                  {/* 10: Terms of Payment — multiple milestones */}
                  <div>
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
                      <span style={{ fontSize:13, fontWeight:600, color:PRIMARY }}>10) Terms of Payment</span>
                      <span style={{ fontSize:11.5, color: paymentTotal === 100 || paymentTotal === 0 ? '#6b7280' : '#dc2626' }}>
                        Total: {paymentTotal}%
                      </span>
                    </div>
                    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                      {(commTerms.payment_milestones || []).map((m, i) => (
                        <div key={i} style={{ display:'grid', gridTemplateColumns:'90px 1.5fr 1fr auto', gap:10, alignItems:'start' }}>
                          <FInput label="%" value={m.percentage} onChange={e=>updateMilestone(i, { percentage:e.target.value })} type="number" />
                          <MilestoneDropdown value={m} onChange={patch=>updateMilestone(i, patch)} />
                          {m.option === 'credit_days' && (
                            <FInput label="Days" value={m.days_after_invoice || ''}
                              onChange={e=>updateMilestone(i, { days_after_invoice:e.target.value })} type="number" />
                          )}
                          {m.option === 'letter_of_credit' && (
                            <FInput label="Days" value={m.lc_usance_days || ''}
                              onChange={e=>updateMilestone(i, { lc_usance_days:e.target.value })} type="number" />
                          )}
                          {m.option !== 'credit_days' && m.option !== 'letter_of_credit' && <div />}
                          <button onClick={() => removeMilestone(i)} title="Remove milestone"
                            style={{ background:'none', border:'none', cursor:'pointer', color:'#dc2626', display:'flex', marginTop:22 }}>
                            <Icon d={ic.x} size={14} />
                          </button>
                        </div>
                      ))}
                      <button onClick={addMilestone} style={dashedAddBtn}>
                        <Icon d={ic.plus} size={12} /> Add Payment Milestone
                      </button>
                      {(commTerms.payment_milestones || []).some(m => m.option === 'letter_of_credit') && (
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
                          overflowY: 'auto'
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
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>11) Special Notes</p>
                    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                      {(commTerms.special_notes || []).map((m, i) => {
                        const hasPct = m.option === 'indemnity' || m.option === 'pbg'
                        return (
                          <div key={i} style={{
                            display: 'grid',
                            gridTemplateColumns: hasPct ? '90px 1fr auto' : '1fr auto',
                            gap: 10,
                            alignItems: 'start'
                          }}>
                            {hasPct && (
                              <FInput label="%" value={m.percentage} onChange={e=>updateSpecialNote(i, { percentage:e.target.value })} type="number" />
                            )}
                            <SpecialNoteDropdown value={m} onChange={patch=>updateSpecialNote(i, patch)} />
                            <button onClick={() => removeSpecialNote(i)} title="Remove special note"
                              style={{ background:'none', border:'none', cursor:'pointer', color:'#dc2626', display:'flex', marginTop:22 }}>
                              <Icon d={ic.x} size={14} />
                            </button>
                          </div>
                        )
                      })}
                      <button onClick={addSpecialNote} style={dashedAddBtn}>
                        <Icon d={ic.plus} size={12} /> Add Special Note
                      </button>
                    </div>
                  </div>

                  {/* 12–13: Erection / Commissioning */}
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                    <div>
                      <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>12) Erection Guidelines</p>
                      <ClauseDropdown options={CLAUSE_OPTIONS.erection_guidelines}
                        value={commTerms.erection_guidelines} onChange={v=>setCommTerms(p=>({...p,erection_guidelines:v}))} />
                    </div>

                    <div>
                      <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>13) Commissioning Assistance</p>
                      <ClauseDropdown options={CLAUSE_OPTIONS.commissioning_support}
                        value={commTerms.commissioning_support} onChange={v=>setCommTerms(p=>({...p,commissioning_support:v}))} />
                      {commTerms.commissioning_support && commTerms.commissioning_support !== 'Not Applicable' && (
                        <>
                          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginTop:8 }}>
                            <FInput label="Visits" value={commTerms.commissioning_visits}
                              onChange={e=>setCommTerms(p=>({...p,commissioning_visits:e.target.value}))} type="number" />
                            <FInput label="Total Days" value={commTerms.commissioning_days}
                              onChange={e=>setCommTerms(p=>({...p,commissioning_days:e.target.value}))} type="number" />
                          </div>
                          {commTerms.commissioning_support.includes('Shall be provided to your Site team') && (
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
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>14) Technical Specifications & BOM — override (optional, standard clause applies if blank)</p>
                    <FTextarea value={commTerms.technical_spec_note} onChange={e=>setCommTerms(p=>({...p,technical_spec_note:e.target.value}))} rows={3} />
                  </div>

                  {/* 15: Price Validity */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>15) Price Validity</p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 16 }}>
                      <FInput label="Validity text" value={commTerms.price_validity}
                        onChange={e => setCommTerms(p => ({ ...p, price_validity: e.target.value }))} />
                      <FInput label="Select Date (Formats to text)" type="date" value={commTerms.price_validity_date || ''}
                        onChange={e => {
                          const d = e.target.value;
                          const formatted = formatValidityDate(d);
                          setCommTerms(p => ({ ...p, price_validity_date: d, price_validity: formatted }));
                        }} />
                    </div>
                  </div>

                  {/* 16: PO cancellation */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>16) PO Cancellation</p>
                    <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr', gap: 16 }}>
                      <FTextarea label="PO Cancellation Clause" value={commTerms.po_cancellation}
                        onChange={e => setCommTerms(p => ({ ...p, po_cancellation: e.target.value }))} rows={2} />
                      <FInput label="Days" type="number" min="0" value={commTerms.po_cancellation_days || ''}
                        onChange={e => {
                          const days = e.target.value;
                          const text = `For PO cancellation the purchaser shall be liable to pay 10% of the total PO value within ${days || '___'} days from the date of Cancellation.`;
                          setCommTerms(p => ({ ...p, po_cancellation_days: days, po_cancellation: text }));
                        }} />
                    </div>
                  </div>

                  {/* 17: Ordering Information */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>17) Ordering Information</p>
                    <FTextarea value={commTerms.ordering_info}
                      onChange={e => setCommTerms(p => ({ ...p, ordering_info: e.target.value }))} rows={3} />
                  </div>

                  {/* 18: Force Majeure */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>18) Force Majeure</p>
                    <FTextarea value={commTerms.force_majeure}
                      onChange={e => setCommTerms(p => ({ ...p, force_majeure: e.target.value }))} rows={5} />
                  </div>

                  {/* 19: Cost Over Run */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>19) Cost Over Run</p>
                    <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr', gap: 16 }}>
                      <FTextarea label="Cost Over Run Clause" value={commTerms.cost_over_run}
                        onChange={e => setCommTerms(p => ({ ...p, cost_over_run: e.target.value }))} rows={2} />
                      <FInput label="Days" type="number" min="0" value={commTerms.cost_over_run_days || ''}
                        onChange={e => {
                          const days = e.target.value;
                          const text = `If the client is not able to receive the system within ${days || '___'} days from the delivery date agreed upon in the PO, then prices would stand revised as per RBI guidelines on cost escalation.`;
                          setCommTerms(p => ({ ...p, cost_over_run_days: days, cost_over_run: text }));
                        }} />
                    </div>
                  </div>

                  {/* 20: Country of Origin / Material certificates */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>20) Country of Origin / Material certificates</p>
                    <ClauseDropdown options={['Shall be charges extra if required.']}
                      value={commTerms.country_origin_material_certs} onChange={v => setCommTerms(p => ({ ...p, country_origin_material_certs: v }))} />
                  </div>

                  {/* 21: Escalation Matrix */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>21) Escalation Matrix</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {(commTerms.escalation_metrics || []).map((row, idx) => (
                        <div key={idx} style={{ display: 'grid', gridTemplateColumns: '24px 1fr 1fr', gap: 12, alignItems: 'center' }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: PRIMARY }}>{idx + 1}.</div>
                          <FInput label="Name" value={row.name || ''}
                            onChange={e => {
                              const val = e.target.value;
                              setCommTerms(p => {
                                const next = [...(p.escalation_metrics || [])];
                                next[idx] = { ...next[idx], name: val };
                                return { ...p, escalation_metrics: next };
                              });
                            }} />
                          <FInput label="Phone Number" value={row.phone || ''}
                            onChange={e => {
                              const val = e.target.value;
                              setCommTerms(p => {
                                const next = [...(p.escalation_metrics || [])];
                                next[idx] = { ...next[idx], phone: val };
                                return { ...p, escalation_metrics: next };
                              });
                            }} />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Existing document/format references — unchanged by the T&C form */}
                  <div>
                    <p style={{ margin:'0 0 8px', fontSize:13, fontWeight:600, color:PRIMARY }}>Additional Formats</p>
                    <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16 }}>
                      <FSelect label="LD Clause" value={commTerms.ld_clause} onChange={e=>setCommTerms(p=>({...p,ld_clause:e.target.value}))}>
                        {['Not Applicable','0.5% per week','1% per week'].map(o=><option key={o}>{o}</option>)}
                      </FSelect>
                      <FSelect label="Test Certificate" value={commTerms.test_certificate} onChange={e=>setCommTerms(p=>({...p,test_certificate:e.target.value}))}>
                        {['Required','Not Required'].map(o=><option key={o}>{o}</option>)}
                      </FSelect>
                      <FSelect label="ABG Format" value={commTerms.abg_format} onChange={e=>setCommTerms(p=>({...p,abg_format:e.target.value}))}>
                        {['Not Applicable','Required'].map(o=><option key={o}>{o}</option>)}
                      </FSelect>
                      <FSelect label="PBG Format" value={commTerms.pbg_format} onChange={e=>setCommTerms(p=>({...p,pbg_format:e.target.value}))}>
                        {['Required','Not Required'].map(o=><option key={o}>{o}</option>)}
                      </FSelect>
                      <FSelect label="SD Format" value={commTerms.sd_format} onChange={e=>setCommTerms(p=>({...p,sd_format:e.target.value}))}>
                        {['12 months from date of supply against','Not Applicable'].map(o=><option key={o}>{o}</option>)}
                      </FSelect>
                      <FInput label="Schedule Dispatch Date" value={commTerms.schedule_dispatch_date}
                        onChange={e=>setCommTerms(p=>({...p,schedule_dispatch_date:e.target.value}))} type="date" />
                    </div>
                  </div>
                </div>
              )}

              {commTab === 'Factory Details' && (
                <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
                  {[
                    ['Order Processing','order_processing'],
                    ['Regional Manager','regional_manager'],
                    ['Project Exec/ Dist','project_exec'],
                    ['Customer Support (1)','customer_support_1'],
                    ['Customer Support (2)','customer_support_2'],
                  ].map(([label, key]) => (
                    <div key={key}>
                      <p style={{ margin:'0 0 10px', fontSize:13.5, fontWeight:600, color:'#374151' }}>{label} :</p>
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:14 }}>
                        <FInput label="Name" value={commTerms[`${key}_name`]} onChange={e=>setCommTerms(p=>({...p,[`${key}_name`]:e.target.value}))} />
                        <FInput label="Email ID" value={commTerms[`${key}_email`]} onChange={e=>setCommTerms(p=>({...p,[`${key}_email`]:e.target.value}))} type="email" />
                        <FInput label="Phone" value={commTerms[`${key}_phone`]} onChange={e=>setCommTerms(p=>({...p,[`${key}_phone`]:e.target.value}))} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {commTab === 'Channel Partner' && (
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16 }}>
                  <FSelect label="Channel Partner" value={commTerms.channel_partner} onChange={e=>setCommTerms(p=>({...p,channel_partner:e.target.value}))}>
                    <option>ZS Associates</option><option>None</option>
                  </FSelect>
                  <FInput label="Commission (%)" value={commTerms.commission} onChange={e=>setCommTerms(p=>({...p,commission:e.target.value}))} placeholder="0.00" />
                  <FInput label="Amount" value={commTerms.commission_amount} onChange={e=>setCommTerms(p=>({...p,commission_amount:e.target.value}))} placeholder="0" />
                  <FSelect label="Consultant Name" value={commTerms.consultant_name} onChange={e=>setCommTerms(p=>({...p,consultant_name:e.target.value}))}>
                    <option>ZS Associates</option><option>None</option>
                  </FSelect>
                  <FInput label="Charges" value={commTerms.consultant_charges} onChange={e=>setCommTerms(p=>({...p,consultant_charges:e.target.value}))} placeholder="0" />
                </div>
              )}

              {commTab === 'Order Cancellation' && (
                <div style={{ display:'flex', flexDirection:'column', gap:16, maxWidth:500 }}>
                  <FSelect label="Order Cancellation" value={commTerms.order_cancellation} onChange={e=>setCommTerms(p=>({...p,order_cancellation:e.target.value}))}>
                    {['No','Yes'].map(o=><option key={o}>{o}</option>)}
                  </FSelect>
                  {commTerms.order_cancellation === 'Yes' && (
                    <>
                      <FSelect label="Order Canceled By" value={commTerms.order_cancelled_by} onChange={e=>setCommTerms(p=>({...p,order_cancelled_by:e.target.value}))}>
                        <option>Customer</option><option>Management</option><option>Other</option>
                      </FSelect>
                      <FTextarea label="Order Cancellation Reason (Mandatory)" value={commTerms.cancellation_reason} onChange={e=>setCommTerms(p=>({...p,cancellation_reason:e.target.value}))} rows={3} />
                    </>
                  )}
                </div>
              )}

              {commTab === 'Short Supply' && (
                <div>
                  <p style={{ margin:'0 0 12px', fontSize:13, color:'#6b7280' }}>Items dispatched short / partially — select from order line items below.</p>
                  <LineItemsTable
                    items={shortSupplyItems.length > 0 ? shortSupplyItems : lineItems}
                    onEdit={() => {}}
                    onRemove={i => setShortSupplyItems(p => {
                      const copy = p.length > 0 ? [...p] : lineItems.map(l => ({...l}))
                      return copy.filter((_, idx) => idx !== i)
                    })}
                  />
                </div>
              )}
            </div>
            <div style={{ background:'#fff', borderRadius:10, padding:'20px 24px', border:'1px solid #e8edf2', boxShadow:'0 1px 3px rgba(0,0,0,0.04)', marginBottom:16 }}>
              <SectionTitle 
                title="Attachments" 
                action={
                  !isConverted && (
                    <label style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 18px', borderRadius:8, border:'1.5px solid #e2e8f0', background:'#fff', color:PRIMARY, fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:FONT, boxShadow:'0 1px 3px rgba(0,0,0,0.06)' }}>
                      <Icon d={ic.plus} size={13} color={PRIMARY} /> Attach File
                      <input type="file" multiple onChange={handleFileUpload} style={{ display: 'none' }} disabled={uploading} />
                    </label>
                  )
                }
              />
              {uploading && (
                <div style={{ fontSize:13, color:PRIMARY, marginBottom:12, fontWeight:500 }}>
                  Uploading files...
                </div>
              )}
              {attachments.length > 0 ? (
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  {attachments.map((att, idx) => {
                    const fileName = att.file.split('/').pop() || 'Attachment'
                    return (
                      <div key={att.id || idx} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 16px', background:'#f8fafc', borderRadius:8, border:'1px solid #e2e8f0', boxShadow:'0 1px 2px rgba(0,0,0,0.02)' }}>
                        <Icon d={ic.file} size={15} color={PRIMARY} />
                        <div style={{ flex:1, minWidth:0 }}>
                          <a href={att.file_url || att.file} target="_blank" rel="noopener noreferrer" style={{ display:'block', fontSize:13, color:PRIMARY, fontWeight:600, textDecoration:'none', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                            {fileName}
                          </a>
                          <span style={{ fontSize:11, color:'#94a3b8' }}>
                            {new Date(att.uploaded_at).toLocaleString()}
                          </span>
                        </div>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <button onClick={() => handleDownload(att.file_url || att.file, fileName)} title="Download File"
                            style={{ display:'flex', alignItems:'center', justifyContent:'center', width:32, height:32, borderRadius:6, border:'1px solid #e2e8f0', background:'#fff', color:'#4b5563', cursor:'pointer', transition:'all .15s' }}>
                            <Icon d={ic.download} size={14} color="currentColor" />
                          </button>
                          {!isConverted && (
                            <button onClick={() => handleDeleteAttachment(att.id)} title="Remove Attachment"
                              style={{ display:'flex', alignItems:'center', justifyContent:'center', width:32, height:32, borderRadius:6, border:'1px solid #fee2e2', background:'#fff', color:'#ef4444', cursor:'pointer', transition:'all .15s' }}>
                              <Icon d={ic.trash} size={14} color="currentColor" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div style={{ color:'#94a3b8', textAlign:'center', padding:16, fontSize:13 }}>
                  No attachments uploaded yet.
                </div>
              )}
            </div>

            {/* BOTTOM ACTIONS */}
            {!isConverted && (
              <div style={{ display:'flex', justifyContent:'flex-end', gap:12, padding:'12px 0 48px' }}>
                <button onClick={handleSaveDraft} disabled={saving}
                  style={{ padding:'11px 28px', borderRadius:9, border:'1.5px solid #e2e8f0', background:'#fff', color:'#374151', fontSize:13.5, fontWeight:600, cursor:saving?'not-allowed':'pointer', fontFamily:FONT, opacity:saving?.7:1, boxShadow:'0 1px 3px rgba(0,0,0,0.06)' }}>
                  {saving ? 'Saving…' : 'Save as Draft'}
                </button>
                <button onClick={handleShareOA} disabled={saving}
                  style={{ padding:'11px 32px', borderRadius:9, border:'none', background:saving?`${PRIMARY}88`:PRIMARY, color:'#fff', fontSize:13.5, fontWeight:700, cursor:saving?'not-allowed':'pointer', fontFamily:FONT, boxShadow:`0 4px 14px ${PRIMARY}40` }}>
                  {saving ? 'Processing…' : 'Share OA'}
                </button>
              </div>
            )}

            {isConverted && (
              <div style={{ padding:'16px 20px', background:'#e2f1ff', borderRadius:10, border:'1px solid #bfdbfe', display:'flex', alignItems:'center', gap:10, marginBottom:48 }}>
                <Icon d={ic.check} size={16} color="#1e88e5" />
                <span style={{ fontSize:13.5, color:'#1e40af', fontWeight:600 }}>This OA has been shared and converted to an Order. It is now read-only.</span>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN - Manager Sidebar (only shown for manager role) */}
          {isManager && (
            <div style={{ position:'sticky', top:24 }}>
              <ManagerSidebar enquiryId={enquiryId} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const card = { background:'#fff', borderRadius:10, padding:'20px 24px', border:'1px solid #e8edf2', boxShadow:'0 1px 3px rgba(0,0,0,0.04)', marginBottom:16 }