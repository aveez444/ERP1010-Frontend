// pages/shared/logistics/CreateDispatch.jsx
import { useEffect, useState, useCallback } from "react"
import { useNavigate, useParams } from "react-router-dom"
import api from "../../../api/axios"
import banner from "../../../assets/dashboard-banner.png"

const PRIMARY = "#122C41"
const BORDER = "#e2e8f0"
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmtAmt = n => `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n ?? 0)}`
const fmt = n => new Intl.NumberFormat("en-IN").format(n ?? 0)

export default function CreateDispatch({ role = "manager" }) {
  const navigate = useNavigate()
  const { orderId } = useParams()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [order, setOrder] = useState(null)
  const [dispatchItems, setDispatchItems] = useState([])
  const [reason, setReason] = useState("")
  const [expectedDispatchDate, setExpectedDispatchDate] = useState("")
  const [error, setError] = useState(null)

  // ── Thread 2: Short Supply Tracking State ──
  const [existingPendingShortages, setExistingPendingShortages] = useState([])
  const [fulfillingShortSupplyIds, setFulfillingShortSupplyIds] = useState(new Set())
  const [shortSupplies, setShortSupplies] = useState([])

  // ── Thread 2: Open Site Tracking State ──
  const [requiresSiteVisit, setRequiresSiteVisit] = useState(false)
  const [siteDetails, setSiteDetails] = useState({
    site_name: "",
    site_address: "",
    site_city: "",
    region: "WEST",
    contact_person: "",
    contact_phone: "",
    contact_email: "",
    target_visit_date: "",
    notes: "",
  })

  const fetchOrder = useCallback(async () => {
    if (!orderId || orderId === "undefined") {
      setError("Invalid order ID. Please go back and try again.")
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const [resSummary, resShortages] = await Promise.all([
        api.get(`/logistics/back-orders/dispatch_summary/?order_id=${orderId}`),
        api.get(`/logistics/short-supplies/?order=${orderId}&status=PENDING`).catch(() => ({ data: [] }))
      ])

      const data = resSummary.data
      setOrder(data)
      setExistingPendingShortages(Array.isArray(resShortages.data) ? resShortages.data : (resShortages.data?.results || []))

      const ship = data.shipping_snapshot || {}
      setSiteDetails(prev => ({
        ...prev,
        site_name: prev.site_name || (data.customer_name ? `${data.customer_name} Plant Site` : ""),
        site_address: prev.site_address || ship.address_line || ship.address || "",
        site_city: prev.site_city || ship.city || data.customer_city || "",
        region: prev.region || data.customer_region || "WEST",
        contact_person: prev.contact_person || ship.contact_name || "",
        contact_phone: prev.contact_phone || ship.contact_number || "",
        contact_email: prev.contact_email || ship.contact_email || "",
      }))

      // Initialize dispatch items with ALL fields from OA line items
      const items = (data.line_items || []).map(item => {
        const rem = parseFloat(item.remaining_quantity) || 0
        return {
          oa_line_item_id: item.oa_line_item_id,
          description: item.description,
          part_no: item.part_no,
          total_quantity: item.total_quantity,
          shipped_quantity: item.shipped_quantity,
          remaining_quantity: item.remaining_quantity,
          quantity_dispatching: rem > 0 ? 1 : 0,
          unit: item.unit || "NOS",
          unit_price: parseFloat(item.unit_price) || 0,
          hsn_code: item.hsn_code,
          tax_percent: item.tax_percent,
          tax_group_code: item.tax_group_code,
          job_code: item.job_code || '',
          customer_part_no: item.customer_part_no || '',
        }
      })
      setDispatchItems(items)
    } catch (err) {
      console.error(err)
      setError(err.response?.data?.message || "Failed to load order details")
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    if (orderId && orderId !== "undefined") {
      fetchOrder()
    } else {
      setError("Invalid order ID")
      setLoading(false)
    }
  }, [fetchOrder, orderId])

  const handleQuantityChange = (index, value) => {
    if (value === "" || value === null) {
      const updated = [...dispatchItems]
      updated[index].quantity_dispatching = ""
      setDispatchItems(updated)
      return
    }
    const qty = parseFloat(value)
    if (isNaN(qty)) return

    const maxQty = parseFloat(dispatchItems[index].remaining_quantity) || 0
    if (qty > maxQty) {
      alert(`Maximum quantity available: ${maxQty}`)
      return
    }
    if (qty < 0) return
    
    const updated = [...dispatchItems]
    updated[index].quantity_dispatching = qty
    setDispatchItems(updated)
  }

  const handleSelectAll = () => {
    setDispatchItems(dispatchItems.map(item => ({ ...item, quantity_dispatching: item.remaining_quantity })))
  }

  const handleClearAll = () => {
    setDispatchItems(dispatchItems.map(item => ({ ...item, quantity_dispatching: 0 })))
  }

  const handleAddShortSupply = () => {
    setShortSupplies(prev => [
      ...prev,
      {
        oa_line_item: dispatchItems[0]?.oa_line_item_id || "",
        item_name: "",
        short_quantity: 1,
        unit: "NOS",
        expected_fulfillment_date: "",
        notes: "",
      }
    ])
  }

  const handleRemoveShortSupply = (idx) => {
    setShortSupplies(prev => prev.filter((_, i) => i !== idx))
  }

  const handleUpdateShortSupply = (idx, field, value) => {
    setShortSupplies(prev => {
      const copy = [...prev]
      copy[idx] = { ...copy[idx], [field]: value }
      if (field === "oa_line_item" && value) {
        const matched = dispatchItems.find(it => String(it.oa_line_item_id) === String(value))
        if (matched) {
          copy[idx].item_name = matched.description || matched.part_no || ""
          copy[idx].unit = matched.unit || "NOS"
        }
      }
      return copy
    })
  }

  const toggleFulfillShortage = (shortageId) => {
    setFulfillingShortSupplyIds(prev => {
      const next = new Set(prev)
      if (next.has(shortageId)) next.delete(shortageId)
      else next.add(shortageId)
      return next
    })
  }

  const getTotalQuantity = () => {
    return dispatchItems.reduce((sum, item) => sum + (parseFloat(item.quantity_dispatching) || 0), 0)
  }

  const getTotalValue = () => {
    return dispatchItems.reduce((sum, item) => {
      const qty = parseFloat(item.quantity_dispatching) || 0
      const price = parseFloat(item.unit_price) || 0
      return sum + (qty * price)
    }, 0)
  }

  const handleSubmit = async () => {
    const selectedItems = dispatchItems.filter(item => (parseFloat(item.quantity_dispatching) || 0) > 0)
    
    if (selectedItems.length === 0) {
      alert("Please select at least one item to dispatch")
      return
    }

    for (let i = 0; i < shortSupplies.length; i++) {
      if (!shortSupplies[i].item_name.trim()) {
        alert(`Please specify the item name for shortage #${i + 1}`)
        return
      }
      if (!shortSupplies[i].short_quantity || shortSupplies[i].short_quantity <= 0) {
        alert(`Please enter a valid shortage quantity for "${shortSupplies[i].item_name}"`)
        return
      }
    }

    if (requiresSiteVisit) {
      if (!siteDetails.site_address.trim()) {
        alert("Please provide the plant/site delivery address for open site tracking.")
        return
      }
    }

    const payload = {
      order: orderId,
      reason: reason || "Partial dispatch",
      expected_dispatch_date: expectedDispatchDate || null,
      line_items: selectedItems.map(item => ({
        oa_line_item: item.oa_line_item_id,
        quantity_dispatching: parseFloat(item.quantity_dispatching) || 0,
        unit_price: parseFloat(item.unit_price) || 0,
        description: item.description || '',
        part_no: item.part_no || '',
        unit: item.unit || '',
        hsn_code: item.hsn_code || '',
        tax_percent: item.tax_percent || 0,
        tax_group_code: item.tax_group_code || '',
        job_code: item.job_code || '',
        customer_part_no: item.customer_part_no || '',
      })),
      short_supplies: shortSupplies.map(ss => ({
        oa_line_item: ss.oa_line_item || null,
        item_name: ss.item_name.trim(),
        short_quantity: Number(ss.short_quantity) || 1,
        unit: ss.unit || "NOS",
        expected_fulfillment_date: ss.expected_fulfillment_date || null,
        notes: ss.notes || "",
      })),
      fulfilling_short_supply_ids: Array.from(fulfillingShortSupplyIds),
      requires_site_visit: requiresSiteVisit,
      site_details: requiresSiteVisit ? siteDetails : {},
    }

    setSaving(true)
    try {
      const res = await api.post("/logistics/back-orders/", payload)
      let msg = `Dispatch created successfully! BackOrder #${res.data.back_order_number}`
      if (shortSupplies.length > 0) msg += `\n• ${shortSupplies.length} Short supply item(s) logged.`
      if (requiresSiteVisit) msg += `\n• Open Site recorded for Field Installation & Commissioning.`
      alert(msg)
      navigate(`/${role}/logistics/back-orders`)
    } catch (err) {
      console.error(err)
      alert(err.response?.data?.message || err.response?.data?.line_items?.[0] || "Failed to create dispatch")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ fontFamily: FONT, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 80, gap: 16 }}>
        <div style={{
          width: 44, height: 44, borderRadius: "50%",
          border: `3px solid ${BORDER}`, borderTopColor: PRIMARY,
          animation: "spin 0.8s linear infinite",
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <span style={{ color: "#64748b", fontSize: 13 }}>Loading order details...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ fontFamily: FONT, padding: 40, textAlign: "center", color: "#dc2626" }}>
        <p>{error}</p>
        <button
          onClick={() => navigate(`/${role}/logistics/pending-invoices`)}
          style={{
            marginTop: 20, background: PRIMARY, color: "#fff", border: "none",
            padding: "10px 24px", borderRadius: 8, cursor: "pointer", fontWeight: 600,
          }}
        >
          Go Back to Pending Invoices
        </button>
      </div>
    )
  }

  const hasSelections = getTotalQuantity() > 0
  const completionPct = Number(order?.completion_percentage) || 0

  return (
    <div style={{ fontFamily: FONT, background: "#f8fafc", minHeight: "100vh", paddingBottom: 48 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        .cd-input {
          width: 100%;
          padding: 10px 14px;
          border: 1.5px solid ${BORDER};
          border-radius: 8px;
          font-size: 13px;
          font-family: ${FONT};
          background: #fff;
          color: #1e293b;
          outline: none;
          transition: border-color .15s, box-shadow .15s;
          box-sizing: border-box;
        }
        .cd-input:focus {
          border-color: ${PRIMARY};
          box-shadow: 0 0 0 3px rgba(18,44,65,.08);
        }
        .cd-input::placeholder { color: #94a3b8; }
        .cd-label {
          font-size: 12px;
          font-weight: 600;
          color: #334155;
          display: block;
          margin-bottom: 6px;
          letter-spacing: .01em;
        }
        .cd-card {
          background: #fff;
          border: 1px solid ${BORDER};
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 1px 6px rgba(0,0,0,.05);
          margin-bottom: 20px;
        }
        .cd-section-title {
          margin: 0;
          font-size: 15px;
          font-weight: 700;
          color: ${PRIMARY};
          letter-spacing: -.01em;
        }
        .cd-line-row:hover { background: #f8fafc; }
        .cd-btn-ghost {
          background: #fff;
          border: 1.5px solid ${BORDER};
          color: #374151;
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          font-family: ${FONT};
          transition: all .15s;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .cd-btn-ghost:hover { background: #f1f5f9; border-color: #cbd5e1; }
        .cd-btn-primary {
          background: ${PRIMARY};
          color: #fff;
          border: none;
          padding: 11px 26px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: ${FONT};
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition: background .15s, transform .1s;
        }
        .cd-btn-primary:hover:not(:disabled) { background: #1a3f5c; }
        .cd-btn-primary:active:not(:disabled) { transform: scale(.98); }
        .cd-btn-primary:disabled { background: #cbd5e1; cursor: not-allowed; }
        .cd-qty-input {
          width: 96px;
          padding: 7px 10px;
          border: 1.5px solid ${BORDER};
          border-radius: 6px;
          font-size: 13px;
          text-align: right;
          font-family: ${FONT};
          outline: none;
          transition: border-color .15s, box-shadow .15s;
        }
        .cd-qty-input:focus {
          border-color: ${PRIMARY};
          box-shadow: 0 0 0 3px rgba(18,44,65,.08);
        }
      `}</style>

      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 32px 32px" }}>

        {/* BANNER */}
        <div style={{
          backgroundImage: `linear-gradient(120deg, rgba(11,30,45,0.88), rgba(11,30,45,0.62)), url(${banner})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          borderRadius: 16,
          padding: "26px 32px",
          marginBottom: 24,
          position: "relative",
          overflow: "hidden",
          boxShadow: "0 8px 32px rgba(11,30,45,0.25)",
        }}>
          <button
            onClick={() => navigate(-1)}
            style={{
              background: "rgba(255,255,255,0.12)",
              border: "1px solid rgba(255,255,255,0.25)",
              color: "#fff",
              padding: "6px 14px",
              borderRadius: 8,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              marginBottom: 14,
              backdropFilter: "blur(4px)",
              fontFamily: FONT,
            }}
          >
            ← Back to Pending Invoices
          </button>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16 }}>
            <div>
              <h1 style={{ color: "#fff", fontSize: 26, margin: 0, fontWeight: 700, letterSpacing: "-0.4px" }}>
                Create New Dispatch
              </h1>
              <p style={{ color: "#cbd5e1", marginTop: 8, fontSize: 13.5, margin: "8px 0 0" }}>
                Order <span style={{ color: "#fff", fontWeight: 600 }}>{order?.order_number}</span>
                {order?.order_category && <> • {order.order_category}</>}
              </p>
            </div>

            {/* Progress pill */}
            <div style={{
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.2)",
              borderRadius: 12,
              padding: "12px 18px",
              backdropFilter: "blur(6px)",
              minWidth: 240,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#cbd5e1", marginBottom: 6, fontWeight: 600 }}>
                <span>Order Completion</span>
                <span style={{ color: "#7dd3fc" }}>{completionPct}%</span>
              </div>
              <div style={{ height: 6, borderRadius: 99, background: "rgba(255,255,255,0.15)", overflow: "hidden" }}>
                <div style={{
                  width: `${Math.min(completionPct, 100)}%`,
                  height: "100%",
                  background: "linear-gradient(90deg, #38bdf8, #7dd3fc)",
                  borderRadius: 99,
                  transition: "width .6s ease",
                }} />
              </div>
              <div style={{ fontSize: 11.5, color: "#cbd5e1", marginTop: 6 }}>
                Shipped <span style={{ color: "#fff", fontWeight: 700 }}>{fmt(order?.shipped_quantity)}</span> / {fmt(order?.total_quantity)}
              </div>
            </div>
          </div>
        </div>

        {/* ── SECTION 1: Dispatch Info ── */}
        <div className="cd-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "#eef2f6", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={PRIMARY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 7h13v10H3zM16 10h4l1 3v4h-5zM6.5 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17.5 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
              </svg>
            </div>
            <h2 className="cd-section-title">Dispatch Information</h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            <div>
              <label className="cd-label">Reason for Dispatch</label>
              <input
                type="text"
                className="cd-input"
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="e.g., Partial shipment, Urgent requirement"
              />
            </div>
            <div>
              <label className="cd-label">Expected Dispatch Date</label>
              <input
                type="date"
                className="cd-input"
                value={expectedDispatchDate}
                onChange={e => setExpectedDispatchDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* ── SECTION 2: Line Items ── */}
        <div className="cd-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "#eef2f6", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={PRIMARY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h2 className="cd-section-title">Line Items to Dispatch</h2>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={handleSelectAll} className="cd-btn-ghost">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Select All
              </button>
              <button onClick={handleClearAll} className="cd-btn-ghost">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="4" y1="4" x2="20" y2="20" /><line x1="4" y1="20" x2="20" y2="4" />
                </svg>
                Clear All
              </button>
            </div>
          </div>

          <div style={{ overflowX: "auto", borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: PRIMARY }}>
                  {["Product", "Part No.", "Total Qty", "Shipped", "Remaining", "Unit Price", "Qty to Dispatch"].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: "13px 16px",
                        textAlign: i >= 2 ? "right" : "left",
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: "#e2e8f0",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        whiteSpace: "nowrap",
                        borderRadius: i === 0 ? "8px 0 0 0" : i === 6 ? "0 8px 0 0" : 0,
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dispatchItems.map((item, idx) => (
                  <tr key={idx} className="cd-line-row" style={{ borderBottom: `1px solid #f1f5f9`, transition: "background .15s" }}>
                    <td style={{ padding: "13px 16px", fontSize: 13, color: "#334155", fontWeight: 500 }}>{item.description || '—'}</td>
                    <td style={{ padding: "13px 16px", fontSize: 12.5, fontFamily: "monospace", color: "#475569" }}>{item.part_no || "—"}</td>
                    <td style={{ padding: "13px 16px", fontSize: 13, textAlign: "right", color: "#475569" }}>{fmt(item.total_quantity)}</td>
                    <td style={{ padding: "13px 16px", fontSize: 13, textAlign: "right", color: "#94a3b8" }}>{fmt(item.shipped_quantity)}</td>
                    <td style={{ padding: "13px 16px", fontSize: 13, textAlign: "right", fontWeight: 700, color: PRIMARY }}>{fmt(item.remaining_quantity)}</td>
                    <td style={{ padding: "13px 16px", fontSize: 13, textAlign: "right", fontWeight: 500, color: "#334155" }}>
                      {item.unit_price ? fmtAmt(item.unit_price) : '—'}
                    </td>
                    <td style={{ padding: "13px 16px", textAlign: "right" }}>
                      <input
                        type="number"
                        min="0"
                        max={item.remaining_quantity}
                        step="1"
                        value={item.quantity_dispatching}
                        onChange={e => handleQuantityChange(idx, e.target.value)}
                        className="cd-qty-input"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot style={{ background: "#f8fafc", borderTop: `2px solid ${BORDER}` }}>
                <tr>
                  <td colSpan={5} style={{ padding: "14px 16px", textAlign: "right", fontWeight: 600, color: "#475569" }}>
                    Total Dispatch:
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 700, color: PRIMARY }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 2 }}>Total Value</div>
                    {fmtAmt(getTotalValue())}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 700, color: PRIMARY }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 2 }}>Total Qty</div>
                    {getTotalQuantity()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* ── SECTION 3: Existing Pending Shortages ── */}
        {existingPendingShortages.length > 0 && (
          <div style={{
            background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
            border: "1.5px solid #fcd34d",
            borderRadius: 16,
            padding: "20px 24px",
            marginBottom: 20,
            boxShadow: "0 2px 12px rgba(217,119,6,0.08)",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: "#fef3c7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#92400e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: "#78350f" }}>
                    Pending Shortages Found ({existingPendingShortages.length})
                  </div>
                  <div style={{ fontSize: 12, color: "#b45309", marginTop: 1 }}>
                    Check items this dispatch fulfills — they'll be auto-marked FULFILLED.
                  </div>
                </div>
              </div>
              <span style={{ fontSize: 11, background: "#fff", color: "#92400e", padding: "4px 10px", borderRadius: 99, fontWeight: 700, border: "1px solid #fcd34d" }}>
                Auto-Fulfillment
              </span>
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              {existingPendingShortages.map(ss => {
                const isChecked = fulfillingShortSupplyIds.has(ss.id)
                return (
                  <label
                    key={ss.id}
                    style={{
                      display: "flex", alignItems: "center", gap: 12,
                      padding: "11px 16px",
                      background: isChecked ? "#fff" : "rgba(255,255,255,0.55)",
                      border: `1.5px solid ${isChecked ? "#d97706" : "#fcd34d"}`,
                      borderRadius: 10,
                      cursor: "pointer",
                      transition: "all .15s ease",
                      boxShadow: isChecked ? "0 2px 8px rgba(217,119,6,.12)" : "none",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleFulfillShortage(ss.id)}
                      style={{ width: 16, height: 16, accentColor: "#d97706", cursor: "pointer" }}
                    />
                    <div style={{ flex: 1, fontSize: 13, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 700, color: "#92400e", fontFamily: "monospace", fontSize: 12 }}>{ss.short_supply_number}</span>
                      <span style={{ color: "#334155", fontWeight: 600 }}>{ss.item_name}</span>
                      <span style={{ color: "#64748b" }}>• {ss.short_quantity} {ss.unit}</span>
                      {ss.expected_fulfillment_date && (
                        <span style={{ fontSize: 11, color: "#78350f", background: "#fef9c3", padding: "2px 7px", borderRadius: 5, border: "1px solid #fde68a" }}>
                          Expected: {ss.expected_fulfillment_date}
                        </span>
                      )}
                      {ss.notes && (
                        <span style={{ fontSize: 12, color: "#92400e", fontStyle: "italic" }}>("{ss.notes}")</span>
                      )}
                    </div>
                    <span style={{
                      fontSize: 11, fontWeight: 700,
                      color: isChecked ? "#15803d" : "#92400e",
                      background: isChecked ? "#dcfce7" : "#fee2e2",
                      padding: "3px 10px", borderRadius: 99,
                    }}>
                      {isChecked ? "✓ Fulfilling Now" : "Pending"}
                    </span>
                  </label>
                )
              })}
            </div>
          </div>
        )}

        {/* ── SECTION 4: New Short Supply ── */}
        <div className="cd-card" style={{ background: "#fafbfc" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "#fef2f2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01" />
                </svg>
              </div>
              <div>
                <h2 className="cd-section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  Short Supply & Missing Accessories
                  {shortSupplies.length > 0 && (
                    <span style={{ background: "#fee2e2", color: "#b91c1c", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99 }}>
                      {shortSupplies.length}
                    </span>
                  )}
                </h2>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 1 }}>
                  Record components not ready in this dispatch — tracked until fulfilled.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAddShortSupply}
              className="cd-btn-primary"
              style={{ padding: "8px 16px", fontSize: 12.5 }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Add Shortage Item
            </button>
          </div>

          {shortSupplies.length === 0 ? (
            <div style={{
              textAlign: "center", padding: "28px 20px",
              background: "#fff", border: "1.5px dashed #cbd5e1",
              borderRadius: 10, color: "#94a3b8", fontSize: 13,
            }}>
              No short supplies recorded. Click <strong style={{ color: PRIMARY }}>+ Add Shortage Item</strong> if accessories are missing.
            </div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {shortSupplies.map((ss, idx) => (
                <div
                  key={idx}
                  style={{
                    background: "#fff",
                    border: `1px solid ${BORDER}`,
                    borderRadius: 10,
                    padding: "16px",
                    display: "grid",
                    gridTemplateColumns: "1.4fr 2fr 100px 80px 140px 2fr 36px",
                    gap: 12,
                    alignItems: "end",
                    boxShadow: "0 1px 4px rgba(0,0,0,.04)",
                  }}
                >
                  <div>
                    <label className="cd-label" style={{ fontSize: 11, color: "#64748b" }}>Linked OA Item</label>
                    <select
                      value={ss.oa_line_item}
                      onChange={e => handleUpdateShortSupply(idx, "oa_line_item", e.target.value)}
                      className="cd-input"
                      style={{ padding: "7px 8px", fontSize: 12 }}
                    >
                      <option value="">— General —</option>
                      {dispatchItems.map((it, i) => (
                        <option key={i} value={it.oa_line_item_id}>
                          {it.description ? it.description.slice(0, 32) : `Item #${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="cd-label" style={{ fontSize: 11 }}>Item Name *</label>
                    <input
                      type="text"
                      value={ss.item_name}
                      onChange={e => handleUpdateShortSupply(idx, "item_name", e.target.value)}
                      placeholder="e.g. Sampling Probe"
                      className="cd-input"
                      style={{ padding: "7px 10px", fontSize: 12 }}
                    />
                  </div>
                  <div>
                    <label className="cd-label" style={{ fontSize: 11 }}>Short Qty *</label>
                    <input
                      type="number" min="0.01" step="any"
                      value={ss.short_quantity}
                      onChange={e => handleUpdateShortSupply(idx, "short_quantity", e.target.value)}
                      className="cd-input"
                      style={{ padding: "7px 8px", fontSize: 12 }}
                    />
                  </div>
                  <div>
                    <label className="cd-label" style={{ fontSize: 11, color: "#64748b" }}>Unit</label>
                    <input
                      type="text"
                      value={ss.unit}
                      onChange={e => handleUpdateShortSupply(idx, "unit", e.target.value)}
                      className="cd-input"
                      style={{ padding: "7px 8px", fontSize: 12 }}
                    />
                  </div>
                  <div>
                    <label className="cd-label" style={{ fontSize: 11, color: "#64748b" }}>Expected Date</label>
                    <input
                      type="date"
                      value={ss.expected_fulfillment_date}
                      onChange={e => handleUpdateShortSupply(idx, "expected_fulfillment_date", e.target.value)}
                      className="cd-input"
                      style={{ padding: "7px 8px", fontSize: 12 }}
                    />
                  </div>
                  <div>
                    <label className="cd-label" style={{ fontSize: 11, color: "#64748b" }}>Notes / Reason</label>
                    <input
                      type="text"
                      value={ss.notes}
                      onChange={e => handleUpdateShortSupply(idx, "notes", e.target.value)}
                      placeholder="e.g. In vendor testing"
                      className="cd-input"
                      style={{ padding: "7px 10px", fontSize: 12 }}
                    />
                  </div>
                  <div style={{ paddingBottom: 2 }}>
                    <button
                      type="button"
                      onClick={() => handleRemoveShortSupply(idx)}
                      title="Remove short supply item"
                      style={{
                        background: "#fee2e2", border: "none", color: "#ef4444",
                        width: 32, height: 32, borderRadius: 8, cursor: "pointer",
                        fontWeight: 700, fontSize: 16, display: "flex",
                        alignItems: "center", justifyContent: "center",
                        transition: "background .15s",
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = "#fecaca"}
                      onMouseLeave={e => e.currentTarget.style.background = "#fee2e2"}
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── SECTION 5: Open Site ── */}
        <div style={{
          background: requiresSiteVisit ? "#f0fdf4" : "#fff",
          border: `1.5px solid ${requiresSiteVisit ? "#86efac" : BORDER}`,
          borderRadius: 16,
          padding: "20px 24px",
          marginBottom: 20,
          transition: "all .2s ease",
          boxShadow: "0 1px 6px rgba(0,0,0,.05)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <input
              type="checkbox"
              id="requiresSiteVisit"
              checked={requiresSiteVisit}
              onChange={e => setRequiresSiteVisit(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: "#16a34a", cursor: "pointer", flexShrink: 0 }}
            />
            <div style={{ flex: 1 }}>
              <label htmlFor="requiresSiteVisit" style={{
                fontSize: 14, fontWeight: 700, color: PRIMARY, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
              }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={requiresSiteVisit ? "#16a34a" : "#64748b"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" />
                  </svg>
                  Requires On-Site Installation / Commissioning
                </span>
                <span style={{
                  fontSize: 11,
                  background: requiresSiteVisit ? "#dcfce7" : "#e2e8f0",
                  color: requiresSiteVisit ? "#15803d" : "#475569",
                  padding: "3px 9px", borderRadius: 99, fontWeight: 600,
                }}>
                  Customer Support Link
                </span>
              </label>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 3 }}>
                Rolls this dispatch into an active Open Site record — multiple partial shipments merge automatically.
              </div>
            </div>
          </div>

          {requiresSiteVisit && (
            <div style={{ marginTop: 20, paddingTop: 18, borderTop: "1px dashed #bbf7d0", display: "grid", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr", gap: 16 }}>
                <div>
                  <label className="cd-label">Plant / Site Name</label>
                  <input type="text" className="cd-input" value={siteDetails.site_name}
                    onChange={e => setSiteDetails(prev => ({ ...prev, site_name: e.target.value }))}
                    placeholder="e.g. NTPC Dadri Stage II" />
                </div>
                <div>
                  <label className="cd-label">Site City</label>
                  <input type="text" className="cd-input" value={siteDetails.site_city}
                    onChange={e => setSiteDetails(prev => ({ ...prev, site_city: e.target.value }))}
                    placeholder="e.g. Raigarh" />
                </div>
                <div>
                  <label className="cd-label">Region *</label>
                  <select className="cd-input" value={siteDetails.region}
                    onChange={e => setSiteDetails(prev => ({ ...prev, region: e.target.value }))}>
                    <option value="NORTH">North</option>
                    <option value="SOUTH">South</option>
                    <option value="EAST">East</option>
                    <option value="WEST">West</option>
                    <option value="CENTRAL">Central</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="cd-label">Detailed Delivery / Plant Site Address *</label>
                <textarea rows={2} className="cd-input" value={siteDetails.site_address}
                  onChange={e => setSiteDetails(prev => ({ ...prev, site_address: e.target.value }))}
                  placeholder="Enter complete physical site address where engineers will report"
                  style={{ resize: "vertical", minHeight: 60 }} />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 16 }}>
                <div>
                  <label className="cd-label">Site Contact Person</label>
                  <input type="text" className="cd-input" value={siteDetails.contact_person}
                    onChange={e => setSiteDetails(prev => ({ ...prev, contact_person: e.target.value }))}
                    placeholder="Mr. R. K. Sharma" />
                </div>
                <div>
                  <label className="cd-label">Contact Phone</label>
                  <input type="text" className="cd-input" value={siteDetails.contact_phone}
                    onChange={e => setSiteDetails(prev => ({ ...prev, contact_phone: e.target.value }))}
                    placeholder="+91 98765 43210" />
                </div>
                <div>
                  <label className="cd-label">Contact Email</label>
                  <input type="email" className="cd-input" value={siteDetails.contact_email}
                    onChange={e => setSiteDetails(prev => ({ ...prev, contact_email: e.target.value }))}
                    placeholder="site.lead@customer.com" />
                </div>
                <div>
                  <label className="cd-label">Target Visit Date</label>
                  <input type="date" className="cd-input" value={siteDetails.target_visit_date}
                    onChange={e => setSiteDetails(prev => ({ ...prev, target_visit_date: e.target.value }))} />
                </div>
              </div>

              <div>
                <label className="cd-label">Site Access / Civil Readiness Notes</label>
                <input type="text" className="cd-input" value={siteDetails.notes}
                  onChange={e => setSiteDetails(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Civil foundations in progress, gate pass required 2 days in advance" />
              </div>
            </div>
          )}
        </div>

        {/* ── Submit Footer ── */}
        <div style={{
          background: "#fff",
          border: `1px solid ${BORDER}`,
          borderRadius: 14,
          padding: "16px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxShadow: "0 1px 6px rgba(0,0,0,.05)",
          flexWrap: "wrap",
          gap: 12,
        }}>
          <div style={{ fontSize: 12.5, color: "#64748b" }}>
            {hasSelections ? (
              <span>
                <strong style={{ color: PRIMARY }}>{dispatchItems.filter(i => i.quantity_dispatching > 0).length}</strong> item(s) selected
                {" · "}
                <strong style={{ color: PRIMARY }}>{fmt(getTotalQuantity())}</strong> units
                {" · "}
                <strong style={{ color: PRIMARY }}>{fmtAmt(getTotalValue())}</strong>
              </span>
            ) : (
              "No items selected yet — enter quantities above to proceed."
            )}
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => navigate(-1)} className="cd-btn-ghost">Cancel</button>
            <button onClick={handleSubmit} disabled={saving || !hasSelections} className="cd-btn-primary">
              {saving ? "Creating Dispatch..." : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  Create Dispatch
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}