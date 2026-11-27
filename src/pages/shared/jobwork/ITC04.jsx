// pages/shared/jobwork/ITC04.jsx — ITC-04 working file for a return period.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, card, dateIN, errorText, input, money, primaryBtn, qty, td, th, PageHeader, Tabs } from '../engineering/engUI'
import { Stat } from './jwUI'

export default function ITC04() {
  const [fy, setFy] = useState('')
  const [period, setPeriod] = useState('')
  const [d, setD] = useState(null)
  const [tab, setTab] = useState('sent')
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/jobwork/itc04/', { params: { fy: fy || undefined, period: period || undefined } })
      .then(r => { setD(r.data); if (!fy) setFy(String(r.data.fy)); if (!period) setPeriod(r.data.period.key) })
      .catch(e => setToast(errorText(e)))
  }, [fy, period])

  const download = async () => {
    setBusy(true)
    try {
      const r = await api.get('/jobwork/itc04/', { params: { fy, period, export: 'xlsx' }, responseType: 'blob' })
      const url = URL.createObjectURL(r.data)
      const a = document.createElement('a')
      a.href = url; a.download = `ITC04_${period}.xlsx`; a.click()
      URL.revokeObjectURL(url)
    } catch (e) { setToast('Could not download the file.') } finally { setBusy(false) }
  }

  if (!d) return <div style={{ fontFamily: FONT, padding: 20, color: '#94a3b8' }}>{toast || 'Loading…'}</div>
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="ITC-04 — goods sent for job work"
        subtitle={`Filed ${d.frequency === 'HALF_YEARLY' ? 'half-yearly' : 'yearly'} (change in Job Work → Settings). Due ${dateIN(d.period.due)} for this period.`}>
        <button style={primaryBtn} disabled={busy} onClick={download}>{busy ? 'Preparing…' : 'Download Excel'}</button>
      </PageHeader>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <select style={{ ...input, maxWidth: 160 }} value={fy} onChange={e => { setFy(e.target.value); setPeriod('') }}>
          {d.fy_options.map(y => <option key={y} value={y}>FY {y}-{String(y + 1).slice(2)}</option>)}
        </select>
        <select style={{ ...input, maxWidth: 240 }} value={period} onChange={e => setPeriod(e.target.value)}>
          {d.periods.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
      </div>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 16 }}>
        <Stat label="Lines sent (Table 4)" value={d.sent_lines} sub={`${qty(d.sent_qty)} pcs · ${money(d.sent_value)}`} />
        <Stat label="Lines received back (Table 5A)" value={d.received_lines} sub={`${qty(d.received_qty)} pcs`} />
        <Stat label="Lost in process" value={qty(d.loss_qty)} />
      </div>
      {(d.vendors_missing_gst.length > 0 || d.items_missing_hsn.length > 0) && (
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#92400e' }}>
          {d.vendors_missing_gst.length > 0 && <div>Job workers without GSTIN or state — fill them in the vendor master: <b>{d.vendors_missing_gst.join(', ')}</b></div>}
          {d.items_missing_hsn.length > 0 && <div>Items without HSN code: <b>{d.items_missing_hsn.slice(0, 10).join(', ')}{d.items_missing_hsn.length > 10 ? '…' : ''}</b></div>}
        </div>
      )}
      <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 10 }}>The Excel follows the form's tables; check it against the current GST offline tool template before uploading.</div>
      <Tabs value={tab} onChange={setTab} tabs={[['sent', 'Table 4 — sent'], ['received', 'Table 5A — received back']]} />
      <div style={{ ...card, overflow: 'auto' }}>
        {tab === 'sent' ? (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['GSTIN', 'State', 'Job worker', 'Challan', 'Date', 'Goods', 'HSN', 'Description', 'UQC', 'Qty', 'Taxable value'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {d.sent.length === 0 ? <tr><td colSpan={11} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>Nothing sent in this period.</td></tr>
                : d.sent.map((r, i) => (
                  <tr key={i}><td style={td}>{r.gstin || '—'}</td><td style={td}>{r.state_code || '—'}</td><td style={td}>{r.vendor}</td><td style={td}>{r.challan_no}</td>
                    <td style={td}>{dateIN(r.challan_date)}</td><td style={td}>{r.goods_kind}</td><td style={td}>{r.hsn || '—'}</td><td style={{ ...td, fontSize: 12 }}>{r.description}</td>
                    <td style={td}>{r.uqc}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.qty)}</td><td style={{ ...td, textAlign: 'right' }}>{money(r.value)}</td></tr>
                ))}
            </tbody>
          </table>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['GSTIN', 'State', 'Job worker', 'Our challan', 'Date', 'Their challan', 'Date', 'Job work done', 'Description', 'UQC', 'Qty back', 'Loss'].map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {d.received.length === 0 ? <tr><td colSpan={12} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 24 }}>Nothing received in this period.</td></tr>
                : d.received.map((r, i) => (
                  <tr key={i}><td style={td}>{r.gstin || '—'}</td><td style={td}>{r.state_code || '—'}</td><td style={td}>{r.vendor}</td><td style={td}>{r.orig_challan_no}</td>
                    <td style={td}>{dateIN(r.orig_challan_date)}</td><td style={td}>{r.jw_challan_no}</td><td style={td}>{dateIN(r.jw_challan_date)}</td><td style={td}>{r.nature}</td>
                    <td style={{ ...td, fontSize: 12 }}>{r.description}</td><td style={td}>{r.uqc}</td><td style={{ ...td, textAlign: 'right' }}>{qty(r.qty)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{Number(r.loss_qty) ? qty(r.loss_qty) : '—'}</td></tr>
                ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
