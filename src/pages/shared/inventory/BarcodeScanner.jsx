// pages/shared/inventory/BarcodeScanner.jsx
import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import banner from '../../../assets/dashboard-banner.png'

const PRIMARY = '#122C41'
const ACCENT = '#1e88e5'
const BORDER = '#e2e8f0'
const FONT = "'Inter', 'Segoe UI', -apple-system, sans-serif"

const fmt = n => new Intl.NumberFormat('en-IN').format(n ?? 0)
const fmtDate = d => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

const Icon = ({ d, size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const ic = {
  scan: 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 9h10M7 12h10M7 15h10',
  barcode: 'M3 5v14M7 5v14M11 5v14M15 5v14M17 5v14M21 5v14',
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  plus: 'M12 5v14M5 12h14',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  check: 'M20 6L9 17l-5-5',
  alertCircle: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  print: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  box: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  warehouse: 'M3 21h18M9 8h1M12 8h1M15 8h1M9 12h1M12 12h1M15 12h1M9 16h1M12 16h1M15 16h1',
  copy: 'M8 17.929H6c-1.105 0-2-.912-2-2.036V5.036C4 3.91 4.895 3 6 3h8c1.105 0 2 .911 2 2.036v1.893m-6 4.035h8c1.105 0 2 .912 2 2.036v10.929A2.019 2.019 0 0 1 16 26H8c-1.105 0-2-.912-2-2.036V13c0-1.124.895-2.036 2-2.036z',
}

const cardStyle = {
  background: '#fff',
  border: `1px solid ${BORDER}`,
  borderRadius: 14,
  padding: '24px',
  boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
  marginBottom: 20,
}

const inputStyle = {
  width: '100%',
  padding: '10px 14px',
  border: `1.5px solid ${BORDER}`,
  borderRadius: 8,
  fontSize: 13.5,
  fontFamily: FONT,
  color: '#111827',
  background: '#fff',
  boxSizing: 'border-box',
  outline: 'none',
  transition: 'border-color 0.15s, box-shadow 0.15s',
}

const labelStyle = {
  fontSize: 11,
  fontWeight: 600,
  color: '#64748b',
  letterSpacing: '.05em',
  textTransform: 'uppercase',
  display: 'block',
  marginBottom: 6,
}

function QCBadge({ status }) {
  const map = {
    PASSED: { bg: '#e6fff5', color: '#0a9e6e', label: 'QC Passed' },
    PENDING: { bg: '#fffbe6', color: '#c8860a', label: 'Pending QC' },
    FAILED: { bg: '#fef2f2', color: '#dc2626', label: 'QC Failed' },
    ON_HOLD: { bg: '#f1f5f9', color: '#475569', label: 'On Hold' },
  }
  const s = map[status] || { bg: '#f1f5f9', color: '#475569', label: status || '—' }
  return (
    <span style={{
      background: s.bg, color: s.color, padding: '3px 10px', borderRadius: 12,
      fontSize: 11.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5,
    }}>
      {s.label}
    </span>
  )
}

// Simulated Visual Barcode Strip for printing/rendering
function VisualBarcode({ code, itemCode, batchNumber }) {
  // Generate faux barcode pattern lines based on string hash
  const hash = code ? code.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) : 42
  const bars = []
  for (let i = 0; i < 36; i++) {
    const isThick = ((hash * (i + 1) * 7) % 5) === 0
    const isGap = ((hash * (i + 3) * 11) % 7) === 0
    bars.push({ isThick, isGap })
  }

  return (
    <div style={{
      border: `1.5px dashed ${BORDER}`, borderRadius: 10, padding: '16px 20px',
      background: '#fff', textAlign: 'center', width: 280, boxSizing: 'border-box',
      display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 8,
    }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', color: '#64748b', textTransform: 'uppercase' }}>
        APOCORP INVENTORY
      </div>
      <div style={{ display: 'flex', alignItems: 'center', height: 46, gap: 2, padding: '0 8px' }}>
        {bars.map((b, i) => (
          b.isGap ? (
            <div key={i} style={{ width: 3, height: 46, background: 'transparent' }} />
          ) : (
            <div
              key={i}
              style={{
                width: b.isThick ? 4 : 2,
                height: 46,
                background: '#111827',
                borderRadius: 1,
              }}
            />
          )
        ))}
      </div>
      <div style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: '#111827', letterSpacing: '.12em' }}>
        {code}
      </div>
      {(itemCode || batchNumber) && (
        <div style={{ fontSize: 11, color: '#64748b', display: 'flex', gap: 10, justifyContent: 'center' }}>
          {itemCode && <span>Item: <strong>{itemCode}</strong></span>}
          {batchNumber && <span>Lot: <strong>{batchNumber}</strong></span>}
        </div>
      )}
    </div>
  )
}

export default function BarcodeScanner({ role = 'employee' }) {
  const navigate = useNavigate()
  const scanInputRef = useRef(null)

  const [activeTab, setActiveTab] = useState('scan') // 'scan' | 'generate' | 'history'

  // Scan state
  const [scanCode, setScanCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const [scanError, setScanError] = useState(null)

  // Generate state
  const [items, setItems] = useState([])
  const [loadingItems, setLoadingItems] = useState(false)
  const [genForm, setGenForm] = useState({
    item_id: '',
    batch_id: '',
    label_type: 'GRN',
    count: 1,
  })
  const [generating, setGenerating] = useState(false)
  const [genResult, setGenResult] = useState(null)
  const [genError, setGenError] = useState(null)

  // History state
  const [history, setHistory] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [copiedCode, setCopiedCode] = useState(null)

  // Focus scan input on tab switch
  useEffect(() => {
    if (activeTab === 'scan') {
      setTimeout(() => scanInputRef.current?.focus(), 100)
    }
  }, [activeTab])

  // Fetch items for generator
  useEffect(() => {
    if (activeTab === 'generate' && items.length === 0) {
      setLoadingItems(true)
      api.get('/inventory/items/')
        .then(r => {
          const list = r.data?.results || r.data || []
          setItems(list)
          if (list.length > 0 && !genForm.item_id) {
            setGenForm(prev => ({ ...prev, item_id: list[0].id }))
          }
        })
        .catch(err => console.error('Failed to load items:', err))
        .finally(() => setLoadingItems(false))
    }
  }, [activeTab, items.length, genForm.item_id])

  // Fetch label history
  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true)
    try {
      const res = await api.get('/inventory/labels/')
      const list = res.data?.results || res.data || []
      setHistory(list)
    } catch (err) {
      console.error('Failed to load barcode labels history:', err)
    } finally {
      setLoadingHistory(false)
    }
  }, [])

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory()
    }
  }, [activeTab, fetchHistory])

  // Lookup barcode
  const handleScan = async (e) => {
    if (e) e.preventDefault()
    const code = scanCode.trim()
    if (!code) return

    setScanning(true)
    setScanError(null)
    setScanResult(null)

    try {
      const res = await api.get('/inventory/barcode/scan/', { params: { code } })
      setScanResult(res.data)
    } catch (err) {
      console.error('Scan lookup failed:', err)
      setScanError(err.response?.data?.error || err.response?.data?.detail || `No stock or label found for code: "${code}"`)
    } finally {
      setScanning(false)
    }
  }

  // Generate labels
  const handleGenerate = async (e) => {
    e.preventDefault()
    if (!genForm.item_id) {
      alert('Please select an item.')
      return
    }

    setGenerating(true)
    setGenError(null)
    setGenResult(null)

    const payload = {
      item_id: genForm.item_id,
      label_type: genForm.label_type,
      count: parseInt(genForm.count, 10) || 1,
    }
    if (genForm.batch_id) payload.batch_id = genForm.batch_id

    try {
      const res = await api.post('/inventory/labels/generate/', payload)
      setGenResult(res.data)
    } catch (err) {
      console.error('Failed to generate labels:', err)
      const data = err.response?.data
      setGenError(data?.detail || (typeof data === 'object' ? JSON.stringify(data) : 'Failed to generate barcode labels.'))
    } finally {
      setGenerating(false)
    }
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    setCopiedCode(text)
    setTimeout(() => setCopiedCode(null), 2000)
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div style={{ fontFamily: FONT, background: '#f8fafc', minHeight: '100vh' }}>
      <style>{`
        input:focus, select:focus {
          border-color: ${PRIMARY} !important;
          box-shadow: 0 0 0 3px rgba(18,44,65,0.08) !important;
        }
        @media print {
          body * { visibility: hidden; }
          .printable-sheet, .printable-sheet * { visibility: visible; }
          .printable-sheet { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px 80px' }}>
        {/* ── BANNER ── */}
        <div style={{
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.86), rgba(11,30,45,0.55)), url(${banner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: 16,
          padding: '28px 32px',
          position: 'relative',
          marginBottom: 24,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: 1, color: 'rgba(255,255,255,.65)', margin: '0 0 6px', textTransform: 'uppercase' }}>
                Warehouse Operations
              </p>
              <h1 style={{ color: '#fff', fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: '-0.3px' }}>
                Barcode Scanner & Labels
              </h1>
              <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 14, margin: '6px 0 0' }}>
                Scan barcodes to locate items & bins, generate printable thermal labels, and track inventory audits
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {activeTab === 'generate' && genResult && (
                <button
                  onClick={handlePrint}
                  style={{
                    background: '#fff',
                    border: 'none',
                    padding: '10px 22px',
                    borderRadius: 9,
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: 'pointer',
                    color: PRIMARY,
                    fontFamily: FONT,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Icon d={ic.print} size={15} color={PRIMARY} /> Print Labels
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: 8, borderBottom: `1.5px solid ${BORDER}`, marginBottom: 24 }}>
          {[
            { id: 'scan', label: 'Scan & Lookup', icon: ic.scan },
            { id: 'generate', label: 'Generate Labels', icon: ic.barcode },
            { id: 'history', label: 'Label History', icon: ic.print },
          ].map(tab => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: isActive ? `3px solid ${PRIMARY}` : '3px solid transparent',
                  padding: '10px 18px',
                  fontSize: 13.5,
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? PRIMARY : '#64748b',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: -2,
                  transition: 'all 0.15s',
                }}
              >
                <Icon d={tab.icon} size={16} color={isActive ? PRIMARY : '#64748b'} />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* ── TAB 1: SCAN & LOOKUP ── */}
        {activeTab === 'scan' && (
          <div>
            <div style={cardStyle}>
              <h2 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
                Scan or Enter Barcode String
              </h2>
              <p style={{ margin: '0 0 20px', fontSize: 13, color: '#64748b' }}>
                Use a physical handheld USB/Bluetooth barcode scanner or enter the barcode data string manually.
              </p>

              <form onSubmit={handleScan} style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1, position: 'relative' }}>
                  <input
                    ref={scanInputRef}
                    style={{
                      ...inputStyle,
                      paddingLeft: 38,
                      fontSize: 15,
                      fontWeight: 600,
                      letterSpacing: '.04em',
                    }}
                    placeholder="Scan barcode or type code (e.g. TENANT-ITM00001-GRN)..."
                    value={scanCode}
                    onChange={e => setScanCode(e.target.value)}
                  />
                  <span style={{ position: 'absolute', left: 12, top: 12, pointerEvents: 'none' }}>
                    <Icon d={ic.scan} size={18} color="#94a3b8" />
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={scanning || !scanCode.trim()}
                  style={{
                    background: PRIMARY, color: '#fff', border: 'none', padding: '10px 24px',
                    borderRadius: 8, fontSize: 13.5, fontWeight: 600,
                    cursor: scanning || !scanCode.trim() ? 'not-allowed' : 'pointer',
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    opacity: scanning || !scanCode.trim() ? 0.65 : 1,
                  }}
                >
                  <Icon d={ic.search} size={16} color="#fff" />
                  {scanning ? 'Searching...' : 'Scan / Lookup'}
                </button>
              </form>
            </div>

            {scanError && (
              <div style={{
                background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10,
                padding: '16px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12,
                color: '#991b1b', fontSize: 13.5,
              }}>
                <Icon d={ic.alertCircle} size={20} color="#dc2626" />
                <div>{scanError}</div>
              </div>
            )}

            {scanResult && (
              <div style={{ ...cardStyle, borderLeft: `5px solid #0a9e6e` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                      <span style={{
                        background: '#e6fff5', color: '#0a9e6e', padding: '3px 10px',
                        borderRadius: 20, fontSize: 11, fontWeight: 700, letterSpacing: '.05em',
                      }}>
                        RESOLVED BARCODE
                      </span>
                      <span style={{
                        background: '#eff6ff', color: '#2563eb', padding: '3px 10px',
                        borderRadius: 20, fontSize: 11, fontWeight: 700,
                      }}>
                        {scanResult.label_type || 'STANDARD'}
                      </span>
                    </div>
                    <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: PRIMARY }}>
                      {scanResult.item?.name}
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
                      Code: <strong>{scanResult.item?.item_code}</strong> • UOM: <strong>{scanResult.item?.uom}</strong>
                    </p>
                  </div>

                  <button
                    onClick={() => navigate(`/${role}/inventory/items/${scanResult.item?.id}`)}
                    style={{
                      border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151',
                      padding: '7px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    View Item Master →
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
                  {/* Batch Details */}
                  <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: 10, border: `1px solid ${BORDER}` }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', marginBottom: 6 }}>
                      Batch / Lot Details
                    </div>
                    {scanResult.batch ? (
                      <>
                        <div style={{ fontSize: 15, fontWeight: 700, color: '#111827', marginBottom: 6 }}>
                          {scanResult.batch.batch_number}
                        </div>
                        <div style={{ marginBottom: 6 }}>
                          <QCBadge status={scanResult.batch.qc_status} />
                        </div>
                        <div style={{ fontSize: 12.5, color: '#475569' }}>
                          On Hand: <strong>{fmt(scanResult.batch.quantity_on_hand)}</strong> {scanResult.item?.uom}
                        </div>
                        <div style={{ fontSize: 12.5, color: '#475569' }}>
                          Available: <strong>{fmt(scanResult.batch.quantity_available)}</strong> {scanResult.item?.uom}
                        </div>
                      </>
                    ) : (
                      <span style={{ fontSize: 13, color: '#94a3b8' }}>No batch assigned to label</span>
                    )}
                  </div>

                  {/* Storage Bin Location */}
                  <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: 10, border: `1px solid ${BORDER}` }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', marginBottom: 6 }}>
                      Physical Location
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: PRIMARY, marginBottom: 6 }}>
                      Warehouse: {scanResult.storage_location?.warehouse || '—'}
                    </div>
                    <div style={{ fontSize: 13, color: '#334155', marginBottom: 4 }}>
                      Storage Bin / Rack:
                    </div>
                    <div style={{
                      display: 'inline-block', background: '#fff', border: `1.5px solid ${BORDER}`,
                      padding: '4px 12px', borderRadius: 6, fontSize: 13, fontWeight: 700, color: '#111827',
                    }}>
                      {scanResult.storage_location?.bin_code || 'Unassigned Bin'}
                    </div>
                  </div>

                  {/* Visual Barcode Display */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <VisualBarcode
                      code={scanResult.barcode_data}
                      itemCode={scanResult.item?.item_code}
                      batchNumber={scanResult.batch?.batch_number}
                    />
                  </div>
                </div>

                <div style={{ fontSize: 12, color: '#94a3b8', textAlign: 'right' }}>
                  Generated on: {fmtDate(scanResult.generated_at)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: GENERATE LABELS ── */}
        {activeTab === 'generate' && (
          <div>
            <div style={cardStyle}>
              <h2 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: PRIMARY }}>
                Generate Barcode Labels
              </h2>
              <p style={{ margin: '0 0 20px', fontSize: 13, color: '#64748b' }}>
                Create printable barcode labels for incoming goods, production issue slips, or warehouse transfers.
              </p>

              {genError && (
                <div style={{
                  background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10,
                  padding: '12px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10,
                  color: '#991b1b', fontSize: 13,
                }}>
                  <Icon d={ic.alertCircle} size={18} color="#dc2626" />
                  <div>{genError}</div>
                </div>
              )}

              <form onSubmit={handleGenerate}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
                  <div>
                    <label style={labelStyle}>Select Item Master *</label>
                    <select
                      style={inputStyle}
                      value={genForm.item_id}
                      onChange={e => setGenForm({ ...genForm, item_id: e.target.value })}
                      disabled={loadingItems}
                    >
                      {loadingItems ? (
                        <option>Loading items...</option>
                      ) : (
                        items.map(item => (
                          <option key={item.id} value={item.id}>
                            {item.item_code} — {item.name} ({item.uom})
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>Label Type</label>
                    <select
                      style={inputStyle}
                      value={genForm.label_type}
                      onChange={e => setGenForm({ ...genForm, label_type: e.target.value })}
                    >
                      <option value="GRN">GRN Receipt Label</option>
                      <option value="ISSUE">Issue Slip Label</option>
                      <option value="TRANSFER">Transfer Label</option>
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>Quantity of Labels</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      style={inputStyle}
                      value={genForm.count}
                      onChange={e => setGenForm({ ...genForm, count: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                  <button
                    type="submit"
                    disabled={generating || loadingItems}
                    style={{
                      background: PRIMARY, color: '#fff', border: 'none', padding: '10px 24px',
                      borderRadius: 8, fontSize: 13.5, fontWeight: 600,
                      cursor: generating ? 'not-allowed' : 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: 7,
                      opacity: generating ? 0.7 : 1,
                    }}
                  >
                    <Icon d={ic.barcode} size={16} color="#fff" />
                    {generating ? 'Generating...' : `Generate ${genForm.count || 1} Label(s)`}
                  </button>
                </div>
              </form>
            </div>

            {/* Generated Labels Preview & Print View */}
            {genResult && Array.isArray(genResult) && genResult.length > 0 && (
              <div style={cardStyle} className="printable-sheet">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: PRIMARY }}>
                      Generated Labels ({genResult.length})
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
                      Ready for thermal label printing or affixing to physical stock bins
                    </p>
                  </div>
                  <button
                    onClick={handlePrint}
                    style={{
                      background: PRIMARY, color: '#fff', border: 'none', padding: '8px 18px',
                      borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: 7,
                    }}
                  >
                    <Icon d={ic.print} size={15} color="#fff" /> Print Sheet
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'center' }}>
                  {genResult.map((label, idx) => (
                    <div key={label.id || idx} style={{ position: 'relative' }}>
                      <VisualBarcode
                        code={label.barcode_data}
                        itemCode={label.item_code}
                        batchNumber={label.batch_number}
                      />
                      <button
                        onClick={() => copyToClipboard(label.barcode_data)}
                        title="Copy barcode string"
                        style={{
                          position: 'absolute', top: 8, right: 8, background: '#f1f5f9',
                          border: `1px solid ${BORDER}`, borderRadius: 6, padding: '4px 8px',
                          fontSize: 11, cursor: 'pointer', color: '#475569',
                        }}
                      >
                        {copiedCode === label.barcode_data ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: LABEL HISTORY ── */}
        {activeTab === 'history' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: PRIMARY }}>
                  Recently Generated Labels
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
                  Audit log of all barcode labels issued across the system
                </p>
              </div>
              <button
                onClick={fetchHistory}
                disabled={loadingHistory}
                style={{
                  border: `1.5px solid ${BORDER}`, background: '#fff', color: '#374151',
                  padding: '7px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 600,
                  cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6,
                }}
              >
                <Icon d={ic.refresh} size={14} color="#374151" /> Refresh
              </button>
            </div>

            {loadingHistory ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                Loading label history...
              </div>
            ) : history.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                No labels generated yet.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: PRIMARY, color: '#e2e8f0', textAlign: 'left' }}>
                      <th style={{ padding: '10px 14px', borderRadius: '8px 0 0 0' }}>Barcode Data</th>
                      <th style={{ padding: '10px 14px' }}>Item Code</th>
                      <th style={{ padding: '10px 14px' }}>Batch / Lot</th>
                      <th style={{ padding: '10px 14px' }}>Type</th>
                      <th style={{ padding: '10px 14px' }}>Generated At</th>
                      <th style={{ padding: '10px 14px', textAlign: 'right', borderRadius: '0 8px 0 0' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map(row => (
                      <tr key={row.id} style={{ borderBottom: `1px solid ${BORDER}` }}>
                        <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontWeight: 600, color: '#111827' }}>
                          {row.barcode_data}
                        </td>
                        <td style={{ padding: '10px 14px', color: '#334155' }}>
                          {row.item_code || '—'}
                        </td>
                        <td style={{ padding: '10px 14px', color: '#334155' }}>
                          {row.batch_number || '—'}
                        </td>
                        <td style={{ padding: '10px 14px' }}>
                          <span style={{
                            background: '#eff6ff', color: '#2563eb', padding: '2px 8px',
                            borderRadius: 12, fontSize: 11, fontWeight: 600,
                          }}>
                            {row.label_type}
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px', color: '#64748b' }}>
                          {fmtDate(row.generated_at)}
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                          <button
                            onClick={() => copyToClipboard(row.barcode_data)}
                            style={{
                              border: `1px solid ${BORDER}`, background: '#fff', color: '#374151',
                              padding: '5px 10px', borderRadius: 6, fontSize: 11.5, fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {copiedCode === row.barcode_data ? 'Copied' : 'Copy'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
