// pages/shared/jobwork/ChallanView.jsx — one challan: printable delivery challan (GST Rule 55) + what came back.
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { BORDER, PRIMARY, card, dateIN, errorText, money, qty, td, th, Pill, Page, PageBanner, Btn, ic, Card, Loading } from '../erpUI'
import { LevelPill } from './jwUI'

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #jw-challan-print, #jw-challan-print * { visibility: visible !important; }
  #jw-challan-print { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; margin: 0 !important; }
  @page { size: A4; margin: 12mm; }
}`

const cell = { border: '1px solid #94a3b8', padding: '5px 7px', fontSize: 11.5, verticalAlign: 'top' }

export default function ChallanView({ role = 'employee' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [toast, setToast] = useState(null)
  const load = () => api.get(`/jobwork/challans/${id}/print/`).then(r => setD(r.data)).catch(e => setToast(errorText(e)))
  useEffect(() => { load() }, [id])

  const cancel = async () => {
    if (!window.confirm('Cancel this challan? The goods are moved back to where they were sent from.')) return
    try { await api.post(`/jobwork/challans/${id}/cancel/`); load() } catch (e) { setToast(errorText(e)) }
  }

  if (!d) return toast ? <Page><Card><div style={{ color: '#dc2626', fontSize: 13 }}>{toast}</div></Card></Page> : <Loading />
  const c = d.challan
  const totalQty = d.lines.reduce((s, l) => s + Number(l.quantity), 0)
  const totalVal = d.lines.reduce((s, l) => s + Number(l.value), 0)
  const returned = c.lines.some(l => Number(l.returned_good) + Number(l.returned_rejected) + Number(l.returned_unprocessed) + Number(l.lost) > 0)

  return (
    <Page>
      <style>{PRINT_CSS}</style>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Job Work · Delivery challan"
        title={<>{c.challan_number}{c.status === 'CANCELLED' ? <Pill value="CANCELLED" /> : <LevelPill level={c.level} days={c.status === 'CLOSED' ? undefined : c.days_out} />}</>}
        subtitle={`${c.vendor_name} · ${c.jwo_number}`}
        actions={<>
          <Btn variant="glass" icon={ic.back} onClick={() => navigate(-1)}>Back</Btn>
          <Btn variant="glass" icon={ic.file} onClick={() => navigate(`/${role}/jobwork/orders/${c.order}`)}>Open order</Btn>
          {role === 'manager' && c.status === 'OPEN' && !returned && <Btn variant="glass-danger" icon={ic.x} onClick={cancel}>Cancel challan</Btn>}
          <Btn variant="white" icon={ic.file} onClick={() => window.print()} disabled={c.status === 'CANCELLED'}>Print challan</Btn>
        </>}
      />

      <div id="jw-challan-print" style={{ ...card, padding: 28, maxWidth: 900, color: '#111' }}>
        <div style={{ textAlign: 'center', borderBottom: '2px solid #111', paddingBottom: 8, marginBottom: 10 }}>
          <div style={{ fontSize: 18, fontWeight: 800 }}>{d.consignor.name}</div>
          <div style={{ fontSize: 11.5 }}>{d.consignor.address}</div>
          <div style={{ fontSize: 11.5 }}>GSTIN: <b>{d.consignor.gstin || '—'}</b>{d.consignor.state_code ? ` · State code ${d.consignor.state_code}` : ''}</div>
          <div style={{ fontSize: 15, fontWeight: 800, marginTop: 8, letterSpacing: '.04em' }}>DELIVERY CHALLAN — FOR JOB WORK</div>
          <div style={{ fontSize: 10.5 }}>(Goods sent under section 143 of the CGST Act, rule 45 / rule 55 of the CGST Rules — not a sale)</div>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10 }}><tbody>
          <tr>
            <td style={{ ...cell, width: '50%' }}>
              <b>Consignee (job worker)</b><br />{d.consignee.name}<br />{d.consignee.address}<br />
              GSTIN: <b>{d.consignee.gstin || 'Unregistered'}</b>{d.consignee.state_code ? ` · State code ${d.consignee.state_code}` : ''}
            </td>
            <td style={cell}>
              Challan no.: <b>{c.challan_number}</b><br />Date: <b>{dateIN(c.challan_date)}</b><br />
              Our order: {d.order.jwo_number}<br />Place of supply: {c.place_of_supply || d.consignee.state || '—'}<br />
              Goods: {c.goods_kind === 'CAPITAL' ? 'Capital goods (return within 3 years)' : 'Inputs (return within 1 year)'}
            </td>
          </tr>
        </tbody></table>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['#', 'Description of goods', 'HSN', 'Batch / heat', 'UQC', 'Qty', 'Rate (₹)', 'Value (₹)'].map(h => <th key={h} style={{ ...cell, background: '#f1f5f9', textAlign: 'left' }}>{h}</th>)}</tr></thead>
          <tbody>
            {d.lines.map((l, i) => (
              <tr key={i}>
                <td style={cell}>{i + 1}</td><td style={cell}><b>{l.part_no}</b><br />{l.name}</td><td style={cell}>{l.hsn || '—'}</td>
                <td style={cell}>{l.batch_no || '—'}{l.heat_no && l.heat_no !== l.batch_no ? ` / ${l.heat_no}` : ''}</td><td style={cell}>{l.uqc}</td>
                <td style={{ ...cell, textAlign: 'right' }}>{qty(l.quantity)}</td><td style={{ ...cell, textAlign: 'right' }}>{Number(l.rate).toFixed(2)}</td>
                <td style={{ ...cell, textAlign: 'right' }}>{Number(l.value).toFixed(2)}</td>
              </tr>
            ))}
            <tr><td style={cell} colSpan={5}><b>Total</b> (value for GST / e-way bill purposes only)</td><td style={{ ...cell, textAlign: 'right' }}><b>{qty(totalQty)}</b></td><td style={cell} /><td style={{ ...cell, textAlign: 'right' }}><b>{totalVal.toFixed(2)}</b></td></tr>
          </tbody>
        </table>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}><tbody>
          <tr>
            <td style={{ ...cell, width: '50%' }}>
              <b>Purpose:</b> {d.order.process || 'Job work'} — to be returned as <b>{d.order.output_part_no}</b> ({d.order.output_name})
              {d.order.instructions && <><br /><b>Instructions:</b> {d.order.instructions}</>}
              {c.remarks && <><br /><b>Remarks:</b> {c.remarks}</>}
            </td>
            <td style={cell}>
              Vehicle no.: {c.vehicle_number || '—'}<br />Transporter: {c.transporter || '—'}<br />
              E-way bill: {c.eway_bill_number || '—'}{c.eway_bill_date ? ` dt. ${dateIN(c.eway_bill_date)}` : ''}<br />
              {d.interstate ? 'Inter-state movement' : 'Intra-state movement'}
            </td>
          </tr>
        </tbody></table>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 40, fontSize: 11.5 }}>
          <div>Received the above goods in good condition<br /><br /><br />Job worker's signature &amp; stamp</div>
          <div style={{ textAlign: 'right' }}>For {d.consignor.name}<br /><br /><br />Authorised signatory</div>
        </div>
      </div>

      <div style={{ ...card, overflow: 'auto' }}>
        <div style={{ padding: '14px 20px', fontSize: 15, fontWeight: 700, color: PRIMARY, borderBottom: `1px solid ${BORDER}` }}>What has come back</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Item</th><th style={th}>Batch</th><th style={{ ...th, textAlign: 'right' }}>Sent</th><th style={{ ...th, textAlign: 'right' }}>Good</th>
            <th style={{ ...th, textAlign: 'right' }}>Rejected</th><th style={{ ...th, textAlign: 'right' }}>Loss</th><th style={{ ...th, textAlign: 'right' }}>Unprocessed</th>
            <th style={{ ...th, textAlign: 'right' }}>Pending</th><th style={{ ...th, textAlign: 'right' }}>Value pending</th></tr></thead>
          <tbody>
            {c.lines.map(l => (
              <tr key={l.id}>
                <td style={td}><span style={{ fontFamily: 'monospace' }}>{l.part_no}</span></td><td style={td}>{l.batch_no || '—'}</td>
                <td style={{ ...td, textAlign: 'right' }}>{qty(l.quantity)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(l.returned_good)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{qty(l.returned_rejected)}</td><td style={{ ...td, textAlign: 'right' }}>{qty(l.lost)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{qty(l.returned_unprocessed)}</td>
                <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: Number(l.pending) ? '#c2410c' : '#15803d' }}>{qty(l.pending)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{money(Number(l.pending) * Number(l.rate))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  )
}
