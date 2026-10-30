// pages/shared/logistics/CreateDispatch.jsx
import { useEffect, useState, useCallback } from "react"
import { useNavigate, useParams } from "react-router-dom"
import api from "../../../api/axios"

const PRIMARY = "#122C41"
const BORDER = "#e2e8f0"
const FONT = "'Inter', 'Segoe UI', sans-serif"

const fmtAmt = n => `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n ?? 0)}`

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

  // Fetch order with dispatch summary and pending short supplies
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
      
      // Auto-populate site details from shipping snapshot and customer info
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
    const updated = dispatchItems.map(item => ({
      ...item,
      quantity_dispatching: item.remaining_quantity
    }))
    setDispatchItems(updated)
  }

  const handleClearAll = () => {
    const updated = dispatchItems.map(item => ({
      ...item,
      quantity_dispatching: 0
    }))
    setDispatchItems(updated)
  }

  // ── Short Supply Helpers ──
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

    // Validate short supply entries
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

    // Validate open site details if enabled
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
      if (shortSupplies.length > 0) {
        msg += `\n• ${shortSupplies.length} Short supply item(s) logged.`
      }
      if (requiresSiteVisit) {
        msg += `\n• Open Site recorded for Field Installation & Commissioning.`
      }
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
      <div style={{ fontFamily: FONT, display: "flex", justifyContent: "center", padding: 60 }}>
        Loading order details...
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
            marginTop: 20,
            background: PRIMARY,
            color: "#fff",
            border: "none",
            padding: "10px 24px",
            borderRadius: 8,
            cursor: "pointer"
          }}
        >
          Go Back to Pending Invoices
        </button>
      </div>
    )
  }

  const hasSelections = getTotalQuantity() > 0

  return (
    <div style={{ fontFamily: FONT, background: "#f8fafc", minHeight: "100vh", paddingBottom: 48 }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "32px" }}>
        
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <button
            onClick={() => navigate(-1)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", marginBottom: 16, display: "flex", alignItems: "center", gap: 6 }}
          >
            ← Back to Pending Invoices
          </button>
          <h1 style={{ margin: 0, fontSize: 24, color: PRIMARY }}>Create New Dispatch</h1>
          <p style={{ color: "#64748b", marginTop: 8 }}>
            Order: {order?.order_number} • {order?.order_category}
          </p>
          <p style={{ color: "#0a9e6e", marginTop: 4, fontSize: 13 }}>
            Completion: {order?.completion_percentage}% • Shipped: {order?.shipped_quantity} / {order?.total_quantity}
          </p>
        </div>

        {/* Dispatch Form Card */}
        <div style={{
          background: "#fff",
          border: `1px solid ${BORDER}`,
          borderRadius: 16,
          padding: "24px",
          marginBottom: 24,
        }}>
          
          {/* Dispatch Info */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 6 }}>
                Reason for Dispatch
              </label>
              <input
                type="text"
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="e.g., Partial shipment, Urgent requirement"
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  border: `1.5px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: FONT,
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 6 }}>
                Expected Dispatch Date
              </label>
              <input
                type="date"
                value={expectedDispatchDate}
                onChange={e => setExpectedDispatchDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  border: `1.5px solid ${BORDER}`,
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: FONT,
                }}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
            <button
              onClick={handleSelectAll}
              style={{
                background: "#f1f5f9",
                border: "none",
                padding: "8px 16px",
                borderRadius: 6,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Select All Available
            </button>
            <button
              onClick={handleClearAll}
              style={{
                background: "#f1f5f9",
                border: "none",
                padding: "8px 16px",
                borderRadius: 6,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Clear All
            </button>
          </div>

          {/* Line Items Table */}
          <div style={{ overflowX: "auto", borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#f8fafc" }}>
                  <th style={{ padding: "12px 16px", textAlign: "left", fontSize: 12, fontWeight: 600, color: "#475569" }}>Product</th>
                  <th style={{ padding: "12px 16px", textAlign: "left", fontSize: 12, fontWeight: 600, color: "#475569" }}>Part No.</th>
                  <th style={{ padding: "12px 16px", textAlign: "right", fontSize: 12, fontWeight: 600, color: "#475569" }}>Total Qty</th>
                  <th style={{ padding: "12px 16px", textAlign: "right", fontSize: 12, fontWeight: 600, color: "#475569" }}>Already Shipped</th>
                  <th style={{ padding: "12px 16px", textAlign: "right", fontSize: 12, fontWeight: 600, color: "#475569" }}>Remaining</th>
                  <th style={{ padding: "12px 16px", textAlign: "right", fontSize: 12, fontWeight: 600, color: "#475569" }}>Unit Price</th>
                  <th style={{ padding: "12px 16px", textAlign: "right", fontSize: 12, fontWeight: 600, color: "#475569" }}>Qty to Dispatch</th>
                </tr>
              </thead>
              <tbody>
                {dispatchItems.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <td style={{ padding: "12px 16px", fontSize: 13 }}>{item.description || '—'}</td>
                    <td style={{ padding: "12px 16px", fontSize: 13, fontFamily: "monospace" }}>{item.part_no || "—"}</td>
                    <td style={{ padding: "12px 16px", fontSize: 13, textAlign: "right" }}>{item.total_quantity}</td>
                    <td style={{ padding: "12px 16px", fontSize: 13, textAlign: "right", color: "#64748b" }}>{item.shipped_quantity}</td>
                    <td style={{ padding: "12px 16px", fontSize: 13, textAlign: "right", fontWeight: 600, color: PRIMARY }}>{item.remaining_quantity}</td>
                    <td style={{ padding: "12px 16px", fontSize: 13, textAlign: "right", fontWeight: 500 }}>
                      {item.unit_price ? fmtAmt(item.unit_price) : '—'}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <input
                        type="number"
                        min="0"
                        max={item.remaining_quantity}
                        step="1"
                        value={item.quantity_dispatching}
                        onChange={e => handleQuantityChange(idx, e.target.value)}
                        style={{
                          width: 100,
                          padding: "6px 10px",
                          border: `1.5px solid ${BORDER}`,
                          borderRadius: 6,
                          fontSize: 13,
                          textAlign: "right",
                          fontFamily: FONT,
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot style={{ background: "#f8fafc" }}>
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

          {/* ─────────────────────────────────────────────────────────────
              Thread 2: Existing Pending Shortages (Fulfillment Selection)
             ───────────────────────────────────────────────────────────── */}
          {existingPendingShortages.length > 0 && (
            <div style={{
              marginTop: 24,
              padding: "16px 20px",
              background: "#fffbeb",
              border: "1.5px solid #fde68a",
              borderRadius: 12,
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#92400e" }}>
                    Pending Shortages Found for This Order ({existingPendingShortages.length})
                  </div>
                  <div style={{ fontSize: 12, color: "#b45309", marginTop: 2 }}>
                    Check items that this new dispatch is fulfilling. They will automatically be marked as FULFILLED.
                  </div>
                </div>
                <span style={{ fontSize: 11, background: "#fef3c7", color: "#92400e", padding: "4px 8px", borderRadius: 6, fontWeight: 600 }}>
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
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: "10px 14px",
                        background: isChecked ? "#fef3c7" : "#fff",
                        border: `1px solid ${isChecked ? "#d97706" : "#fef08a"}`,
                        borderRadius: 8,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleFulfillShortage(ss.id)}
                        style={{ width: 16, height: 16, accentColor: "#d97706", cursor: "pointer" }}
                      />
                      <div style={{ flex: 1, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontWeight: 700, color: "#92400e", fontFamily: "monospace" }}>
                          {ss.short_supply_number}
                        </span>
                        <span style={{ color: "#334155", fontWeight: 600 }}>
                          {ss.item_name}
                        </span>
                        <span style={{ color: "#64748b" }}>
                          • {ss.short_quantity} {ss.unit}
                        </span>
                        {ss.expected_fulfillment_date && (
                          <span style={{ fontSize: 11, color: "#78350f", background: "#fef9c3", padding: "2px 6px", borderRadius: 4 }}>
                            Expected: {ss.expected_fulfillment_date}
                          </span>
                        )}
                        {ss.notes && (
                          <span style={{ fontSize: 12, color: "#64748b", fontStyle: "italic" }}>
                            ("{ss.notes}")
                          </span>
                        )}
                      </div>
                      <span style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: isChecked ? "#15803d" : "#92400e",
                        background: isChecked ? "#dcfce7" : "#fee2e2",
                        padding: "3px 8px",
                        borderRadius: 99,
                      }}>
                        {isChecked ? "✓ Fulfilling Now" : "Pending"}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              Thread 2: Record New Short Supply / Missing Accessories
             ───────────────────────────────────────────────────────────── */}
          <div style={{
            marginTop: 24,
            padding: "20px",
            background: "#fafafa",
            border: `1.5px solid ${BORDER}`,
            borderRadius: 12,
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: PRIMARY, display: "flex", alignItems: "center", gap: 8 }}>
                  <span>⚠️ Short Supply & Missing Accessories Tracking</span>
                  {shortSupplies.length > 0 && (
                    <span style={{ background: "#fee2e2", color: "#b91c1c", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99 }}>
                      {shortSupplies.length} Shortage{shortSupplies.length > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  Record accessories, transmitters, or components not ready in this dispatch. ApoCorp will track them until fulfilled.
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddShortSupply}
                style={{
                  background: "#fff",
                  border: `1.5px solid ${PRIMARY}`,
                  color: PRIMARY,
                  padding: "6px 14px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                + Add Shortage Item
              </button>
            </div>

            {shortSupplies.length === 0 ? (
              <div style={{
                textAlign: "center",
                padding: "20px",
                background: "#fff",
                border: "1px dashed #cbd5e1",
                borderRadius: 8,
                color: "#64748b",
                fontSize: 13,
              }}>
                No short supplies recorded for this dispatch. Click <strong>+ Add Shortage Item</strong> if any accessories are missing.
              </div>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {shortSupplies.map((ss, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: "#fff",
                      border: `1px solid ${BORDER}`,
                      borderRadius: 8,
                      padding: "14px 16px",
                      display: "grid",
                      gridTemplateColumns: "1.5fr 2fr 100px 90px 140px 2fr 36px",
                      gap: 12,
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 4 }}>
                        Linked OA Item
                      </label>
                      <select
                        value={ss.oa_line_item}
                        onChange={e => handleUpdateShortSupply(idx, "oa_line_item", e.target.value)}
                        style={{
                          width: "100%",
                          padding: "6px 8px",
                          border: `1px solid ${BORDER}`,
                          borderRadius: 6,
                          fontSize: 12,
                          fontFamily: FONT,
                        }}
                      >
                        <option value="">-- General / Accessory --</option>
                        {dispatchItems.map((it, i) => (
                          <option key={i} value={it.oa_line_item_id}>
                            {it.description ? it.description.slice(0, 32) : `Item #${i+1}`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                        Short Supply Item Name *
                      </label>
                      <input
                        type="text"
                        value={ss.item_name}
                        onChange={e => handleUpdateShortSupply(idx, "item_name", e.target.value)}
                        placeholder="e.g. Sampling Probe, Flow Transmitter"
                        style={{
                          width: "100%",
                          padding: "6px 10px",
                          border: `1px solid ${BORDER}`,
                          borderRadius: 6,
                          fontSize: 12,
                          fontFamily: FONT,
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                        Short Qty *
                      </label>
                      <input
                        type="number"
                        min="0.01"
                        step="any"
                        value={ss.short_quantity}
                        onChange={e => handleUpdateShortSupply(idx, "short_quantity", e.target.value)}
                        style={{
                          width: "100%",
                          padding: "6px 8px",
                          border: `1px solid ${BORDER}`,
                          borderRadius: 6,
                          fontSize: 12,
                          fontFamily: FONT,
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 4 }}>
                        Unit
                      </label>
                      <input
                        type="text"
                        value={ss.unit}
                        onChange={e => handleUpdateShortSupply(idx, "unit", e.target.value)}
                        style={{
                          width: "100%",
                          padding: "6px 8px",
                          border: `1px solid ${BORDER}`,
                          borderRadius: 6,
                          fontSize: 12,
                          fontFamily: FONT,
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 4 }}>
                        Expected Date
                      </label>
                      <input
                        type="date"
                        value={ss.expected_fulfillment_date}
                        onChange={e => handleUpdateShortSupply(idx, "expected_fulfillment_date", e.target.value)}
                        style={{
                          width: "100%",
                          padding: "6px 8px",
                          border: `1px solid ${BORDER}`,
                          borderRadius: 6,
                          fontSize: 12,
                          fontFamily: FONT,
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: "#64748b", display: "block", marginBottom: 4 }}>
                        Notes / Reason
                      </label>
                      <input
                        type="text"
                        value={ss.notes}
                        onChange={e => handleUpdateShortSupply(idx, "notes", e.target.value)}
                        placeholder="e.g. In vendor testing"
                        style={{
                          width: "100%",
                          padding: "6px 10px",
                          border: `1px solid ${BORDER}`,
                          borderRadius: 6,
                          fontSize: 12,
                          fontFamily: FONT,
                        }}
                      />
                    </div>

                    <div style={{ textAlign: "center", paddingTop: 18 }}>
                      <button
                        type="button"
                        onClick={() => handleRemoveShortSupply(idx)}
                        title="Remove short supply item"
                        style={{
                          background: "#fee2e2",
                          border: "none",
                          color: "#ef4444",
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          cursor: "pointer",
                          fontWeight: 700,
                          fontSize: 14,
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ─────────────────────────────────────────────────────────────
              Thread 2: Open Site & Commissioning Tracking (Field Service)
             ───────────────────────────────────────────────────────────── */}
          <div style={{
            marginTop: 24,
            padding: "20px",
            background: requiresSiteVisit ? "#f0fdf4" : "#fafafa",
            border: `1.5px solid ${requiresSiteVisit ? "#86efac" : BORDER}`,
            borderRadius: 12,
            transition: "all 0.2s ease",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <input
                  type="checkbox"
                  id="requiresSiteVisit"
                  checked={requiresSiteVisit}
                  onChange={e => setRequiresSiteVisit(e.target.checked)}
                  style={{ width: 18, height: 18, accentColor: "#16a34a", cursor: "pointer" }}
                />
                <div>
                  <label htmlFor="requiresSiteVisit" style={{ fontSize: 14, fontWeight: 700, color: PRIMARY, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    <span>📍 Requires On-Site Installation / Commissioning Visit</span>
                    <span style={{ fontSize: 11, background: requiresSiteVisit ? "#dcfce7" : "#e2e8f0", color: requiresSiteVisit ? "#15803d" : "#475569", padding: "2px 8px", borderRadius: 99, fontWeight: 600 }}>
                      Customer Support Link
                    </span>
                  </label>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                    Rolls this dispatch into an active Open Site record. Multiple partial shipments to this customer site will be merged automatically.
                  </div>
                </div>
              </div>
            </div>

            {requiresSiteVisit && (
              <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px dashed #bbf7d0", display: "grid", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                      Plant / Site Name
                    </label>
                    <input
                      type="text"
                      value={siteDetails.site_name}
                      onChange={e => setSiteDetails(prev => ({ ...prev, site_name: e.target.value }))}
                      placeholder="e.g. NTPC Dadri Stage II"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                      Site City
                    </label>
                    <input
                      type="text"
                      value={siteDetails.site_city}
                      onChange={e => setSiteDetails(prev => ({ ...prev, site_city: e.target.value }))}
                      placeholder="e.g. Raigarh, Dadri, Pune"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                      Region *
                    </label>
                    <select
                      value={siteDetails.region}
                      onChange={e => setSiteDetails(prev => ({ ...prev, region: e.target.value }))}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                        background: "#fff",
                      }}
                    >
                      <option value="NORTH">North</option>
                      <option value="SOUTH">South</option>
                      <option value="EAST">East</option>
                      <option value="WEST">West</option>
                      <option value="CENTRAL">Central</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                    Detailed Delivery / Plant Site Address *
                  </label>
                  <textarea
                    rows={2}
                    value={siteDetails.site_address}
                    onChange={e => setSiteDetails(prev => ({ ...prev, site_address: e.target.value }))}
                    placeholder="Enter complete physical site address where engineers will report"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: `1.5px solid ${BORDER}`,
                      borderRadius: 6,
                      fontSize: 13,
                      fontFamily: FONT,
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                      Site Contact Person
                    </label>
                    <input
                      type="text"
                      value={siteDetails.contact_person}
                      onChange={e => setSiteDetails(prev => ({ ...prev, contact_person: e.target.value }))}
                      placeholder="e.g. Mr. R. K. Sharma"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                      Contact Phone
                    </label>
                    <input
                      type="text"
                      value={siteDetails.contact_phone}
                      onChange={e => setSiteDetails(prev => ({ ...prev, contact_phone: e.target.value }))}
                      placeholder="+91 98765 43210"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                      Contact Email
                    </label>
                    <input
                      type="email"
                      value={siteDetails.contact_email}
                      onChange={e => setSiteDetails(prev => ({ ...prev, contact_email: e.target.value }))}
                      placeholder="site.lead@customer.com"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                      Target Visit Date
                    </label>
                    <input
                      type="date"
                      value={siteDetails.target_visit_date}
                      onChange={e => setSiteDetails(prev => ({ ...prev, target_visit_date: e.target.value }))}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: `1.5px solid ${BORDER}`,
                        borderRadius: 6,
                        fontSize: 13,
                        fontFamily: FONT,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", display: "block", marginBottom: 4 }}>
                    Site Access / Civil Readiness Notes
                  </label>
                  <input
                    type="text"
                    value={siteDetails.notes}
                    onChange={e => setSiteDetails(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="e.g. Civil foundations in progress, gate pass required 2 days in advance"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: `1.5px solid ${BORDER}`,
                      borderRadius: 6,
                      fontSize: 13,
                      fontFamily: FONT,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Submit Buttons */}
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 28 }}>
            <button
              onClick={() => navigate(-1)}
              style={{
                padding: "10px 24px",
                background: "#fff",
                border: `1.5px solid ${BORDER}`,
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving || !hasSelections}
              style={{
                padding: "10px 28px",
                background: hasSelections ? PRIMARY : "#cbd5e1",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: hasSelections ? "pointer" : "not-allowed",
              }}
            >
              {saving ? "Creating Dispatch..." : "Create Dispatch"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}