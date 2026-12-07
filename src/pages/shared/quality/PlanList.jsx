// pages/shared/quality/PlanList.jsx — inspection plans per item and stage.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../../api/axios'
import Toast from '../../../components/Toast'
import { FONT, PRIMARY, card, errorText, input, primaryBtn, td, th, PageHeader, Pager, Row } from '../engineering/engUI'
import { QPill } from './qcUI'
import { STAGES, STAGE_LABEL, samplingText } from './qc'

export default function PlanList({ role = 'employee' }) {
  const navigate = useNavigate()
  const [stage, setStage] = useState('')
  const [active, setActive] = useState('true')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ results: [], count: 0 })
  const [toast, setToast] = useState(null)
  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/quality/plans/', { params: { stage: stage || undefined, active: active || undefined, search: search || undefined, page } })
        .then(r => setData(r.data?.results ? r.data : { results: r.data || [], count: (r.data || []).length }))
        .catch(e => setToast(errorText(e)))
    }, 250)
    return () => clearTimeout(t)
  }, [stage, active, search, page])
  return (
    <div style={{ fontFamily: FONT }}>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <PageHeader title="Inspection Plans" subtitle="What to check on each item at receipt, during machining and at final inspection. Every new lot copies the active plan's checks.">
        {role === 'manager' && <button style={primaryBtn} onClick={() => navigate(`/${role}/quality/plans/new`)}>+ New plan</button>}
      </PageHeader>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <select style={{ ...input, maxWidth: 180 }} value={stage} onChange={e => { setStage(e.target.value); setPage(1) }}>
          <option value="">All stages</option>{STAGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select style={{ ...input, maxWidth: 160 }} value={active} onChange={e => { setActive(e.target.value); setPage(1) }}>
          <option value="true">Active</option><option value="false">Inactive</option><option value="">All</option>
        </select>
        <input style={{ ...input, maxWidth: 300 }} placeholder="Part no. or name…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
      </div>
      <div style={{ ...card, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={th}>Item</th><th style={th}>Stage</th><th style={th}>Rev</th><th style={th}>Sampling</th><th style={th}>Checks</th><th style={th}>Standard</th><th style={th}>Lots</th><th style={th}></th></tr></thead>
          <tbody>
            {data.results.length === 0 ? <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No inspection plans.</td></tr>
              : data.results.map(p => (
                <Row key={p.id} onClick={() => navigate(`/${role}/quality/plans/${p.id}`)}>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700, color: PRIMARY }}>{p.part_no}</span><div style={{ fontSize: 11.5, color: '#64748b' }}>{p.item_name}</div></td>
                  <td style={td}>{STAGE_LABEL[p.stage]}</td>
                  <td style={td}>{p.revision}</td>
                  <td style={td}>{samplingText(p)}</td>
                  <td style={td}>{p.characteristics?.length || 0}{p.characteristics?.some(c => c.is_critical) && <span style={{ fontSize: 11, color: '#b91c1c' }}> · {p.characteristics.filter(c => c.is_critical).length} critical</span>}</td>
                  <td style={{ ...td, fontSize: 12 }}>{p.standard_ref || '—'}</td>
                  <td style={td}>{p.lot_count}</td>
                  <td style={td}>{!p.is_active && <QPill value="CANCELLED" label="Inactive" />}</td>
                </Row>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} count={data.count} onChange={setPage} />
    </div>
  )
}
