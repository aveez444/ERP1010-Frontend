// pages/shared/jobwork/ITC04.jsx — ITC-04 working file for a return period.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { dateIN, errorText, input, money, qty, Page, PageBanner, Card, Toolbar, Btn, ic, Table, Row, EmptyRow, Stat, StatGrid, Notice, Loading, Tabs } from '../erpUI'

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

  if (!d) return toast ? <Page><Card><div style={{ color: '#dc2626', fontSize: 13 }}>{toast}</div></Card></Page> : <Loading />
  return (
    <Page>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageBanner
        eyebrow="Job Work · GST return"
        title="ITC-04 — goods sent for job work"
        subtitle={`Filed ${d.frequency === 'HALF_YEARLY' ? 'half-yearly' : 'yearly'} (change in Job Work → Settings). Due ${dateIN(d.period.due)} for this period.`}
        actions={<Btn variant="white" icon={ic.file} disabled={busy} onClick={download}>{busy ? 'Preparing…' : 'Download Excel'}</Btn>}
      />
      <Card>
        <Toolbar>
          <select style={{ ...input, width: 160 }} value={fy} onChange={e => { setFy(e.target.value); setPeriod('') }}>
            {d.fy_options.map(y => <option key={y} value={y}>FY {y}-{String(y + 1).slice(2)}</option>)}
          </select>
          <select style={{ ...input, width: 240 }} value={period} onChange={e => setPeriod(e.target.value)}>
            {d.periods.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </Toolbar>
        <StatGrid min={200}>
          <Stat label="Lines sent (Table 4)" value={d.sent_lines} sub={`${qty(d.sent_qty)} pcs · ${money(d.sent_value)}`} />
          <Stat label="Lines received back (Table 5A)" value={d.received_lines} sub={`${qty(d.received_qty)} pcs`} />
          <Stat label="Lost in process" value={qty(d.loss_qty)} tone={Number(d.loss_qty) ? 'amber' : undefined} />
        </StatGrid>
        {(d.vendors_missing_gst.length > 0 || d.items_missing_hsn.length > 0) && (
          <Notice>
            {d.vendors_missing_gst.length > 0 && <div>Job workers without GSTIN or state — fill them in the vendor master: <b>{d.vendors_missing_gst.join(', ')}</b></div>}
            {d.items_missing_hsn.length > 0 && <div>Items without HSN code: <b>{d.items_missing_hsn.slice(0, 10).join(', ')}{d.items_missing_hsn.length > 10 ? '…' : ''}</b></div>}
          </Notice>
        )}
        <div style={{ fontSize: 12, color: '#94a3b8' }}>The Excel follows the form's tables; check it against the current GST offline tool template before uploading.</div>
      </Card>
      <Card>
        <Tabs value={tab} onChange={setTab} tabs={[['sent', 'Table 4 — sent'], ['received', 'Table 5A — received back']]} />
        {tab === 'sent' ? (
          <Table head={['GSTIN', 'State', 'Job worker', 'Challan', 'Date', 'Goods', 'HSN', 'Description', 'UQC', 'Qty', 'Taxable value'].map(h => <th key={h} style={['Qty', 'Taxable value'].includes(h) ? { textAlign: 'right' } : undefined}>{h}</th>)}>
            {d.sent.length === 0 ? <EmptyRow cols={11} text="Nothing sent in this period." />
              : d.sent.map((r, i) => (
                <Row key={i}><td>{r.gstin || '—'}</td><td>{r.state_code || '—'}</td><td>{r.vendor}</td><td style={{ fontWeight: 600 }}>{r.challan_no}</td>
                  <td>{dateIN(r.challan_date)}</td><td>{r.goods_kind}</td><td>{r.hsn || '—'}</td><td style={{ fontSize: 12 }}>{r.description}</td>
                  <td>{r.uqc}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.qty)}</td><td className="erp-num" style={{ textAlign: 'right' }}>{money(r.value)}</td></Row>
              ))}
          </Table>
        ) : (
          <Table head={['GSTIN', 'State', 'Job worker', 'Our challan', 'Date', 'Their challan', 'Date', 'Job work done', 'Description', 'UQC', 'Qty back', 'Loss'].map((h, i) => <th key={i} style={i >= 10 ? { textAlign: 'right' } : undefined}>{h}</th>)}>
            {d.received.length === 0 ? <EmptyRow cols={12} text="Nothing received in this period." />
              : d.received.map((r, i) => (
                <Row key={i}><td>{r.gstin || '—'}</td><td>{r.state_code || '—'}</td><td>{r.vendor}</td><td style={{ fontWeight: 600 }}>{r.orig_challan_no}</td>
                  <td>{dateIN(r.orig_challan_date)}</td><td>{r.jw_challan_no}</td><td>{dateIN(r.jw_challan_date)}</td><td>{r.nature}</td>
                  <td style={{ fontSize: 12 }}>{r.description}</td><td>{r.uqc}</td><td className="erp-num" style={{ textAlign: 'right' }}>{qty(r.qty)}</td>
                  <td className="erp-num" style={{ textAlign: 'right' }}>{Number(r.loss_qty) ? qty(r.loss_qty) : '—'}</td></Row>
              ))}
          </Table>
        )}
      </Card>
    </Page>
  )
}
