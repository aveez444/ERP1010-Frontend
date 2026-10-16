// pages/shared/finance/WorkingCapital.jsx
// Working-capital optimiser: cash conversion cycle, ranked actions with the cash each frees, and a target simulator.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { inrShort, num } from './dashboardCore'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, financeBase, ic, useToast } from './financeCore'
import { Card, EmptyState, Field, Grid, Icon, Page, PageBanner, Spinner } from './financeUI'
import { Tile } from './p2UI'

const KIND_ICON = { collect: ic.send, dso: ic.clock, pay_on_due: ic.clock, msme: ic.alert, od: ic.refresh, terms: ic.edit, stock: ic.folder, limits: ic.lock }

export default function WorkingCapital({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [toastNode, toast] = useToast()
  const [w, setW] = useState(null)
  const [target, setTarget] = useState(null)
  useEffect(() => {
    financeApi.workingCapital().then(d => { setW(d); setTarget({ dso: d.customer_terms || d.dso || 30, dpo: Math.max(d.dpo || 0, d.supplier_terms || 30), dio: Math.min(d.dio ?? 45, 45) }) })
      .catch(e => toast(apiError(e).message, 'error'))
  }, [toast])
  if (!w) return <Page><Spinner label="Measuring the cash cycle…" /></Page>
  const release = (num(w.dso) - target.dso) * num(w.daily_sales) + (target.dpo - num(w.dpo)) * num(w.daily_purchases) + (num(w.dio) - target.dio) * num(w.daily_cogs)
  const cccTarget = target.dso + target.dio - target.dpo
  const maxDays = Math.max(90, (w.dso || 0) + (w.dio || 0), w.dpo || 0)
  return (
    <Page>
      {toastNode}
      <PageBanner title="Working capital" compact subtitle="How many days your cash is tied up — and the actions that free the most of it" />
      <Grid min={170} style={{ marginBottom: 14 }}>
        <Tile label="Customers pay in (DSO)" value={w.dso === null ? '—' : `${w.dso} days`} sub={`terms ${w.customer_terms} days`} tone={w.dso > w.customer_terms + 5 ? 'bad' : 'good'} />
        <Tile label="Stock lasts (DIO)" value={w.dio === null ? '—' : `${w.dio} days`} sub={`stock ${inrShort(w.stock)}`} />
        <Tile label="We pay in (DPO)" value={w.dpo === null ? '—' : `${w.dpo} days`} sub={`terms ${w.supplier_terms} days`} />
        <Tile label="Cash conversion cycle" value={w.ccc === null ? '—' : `${w.ccc} days`} sub="DSO + DIO − DPO" tone={w.ccc > 60 ? 'bad' : w.ccc > 30 ? 'warn' : 'good'} />
        <Tile label="Cash the top actions free" value={inrShort(w.total_impact)} tone="good" />
      </Grid>
      <Card title="The cycle" subtitle="Green is the credit your suppliers give you; the gap is what your own money funds" style={{ marginBottom: 14 }}>
        {[['Customers take', w.dso || 0, '#2a78d6'], ['Stock sits', w.dio || 0, '#6da7ec'], ['Suppliers give', w.dpo || 0, '#1baf7a']].map(([label, days, color]) => (
          <div key={label} style={{ display: 'grid', gridTemplateColumns: '130px 1fr 70px', gap: 10, alignItems: 'center', fontSize: 13, marginBottom: 6 }}>
            <span>{label}</span>
            <div style={{ height: 14, background: '#f1f5f9', borderRadius: 7 }}><div style={{ width: `${Math.min(100, days / maxDays * 100)}%`, height: '100%', background: color, borderRadius: 7 }} /></div>
            <strong className="fin-num">{days} days</strong>
          </div>
        ))}
      </Card>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 330px', gap: 16, alignItems: 'start' }} className="wc-grid">
        <style>{'@media (max-width: 1000px) { .wc-grid { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
        <Card title="What to do, in order" padded={false}>
          {w.actions.length === 0 ? <EmptyState title="Nothing to improve right now" message="Customers pay on terms and nothing is overdue." /> : w.actions.map((a, i) => (
            <div key={i} style={{ display: 'flex', gap: 12, padding: '13px 16px', borderTop: `1px solid ${BORDER}` }}>
              <span style={{ width: 32, height: 32, borderRadius: 9, background: a.kind === 'msme' ? '#fdf0f0' : '#eef5fd', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Icon d={KIND_ICON[a.kind] || ic.check} size={15} color={a.kind === 'msme' ? '#a51f1f' : '#1c5cab'} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{a.title}</div>
                <div style={{ fontSize: 12.5, color: '#334155', marginTop: 2 }}>{a.detail}</div>
                {a.path && <button className="fin-link" style={{ fontSize: 12.5, marginTop: 4 }} onClick={() => navigate(`${base}/${a.path}`)}>Open →</button>}
              </div>
              {num(a.impact) > 0 && <div style={{ textAlign: 'right', flexShrink: 0 }}><div style={{ fontSize: 11, color: MUTED }}>{['od', 'msme'].includes(a.kind) ? 'saves a year' : 'cash freed'}</div><div style={{ fontWeight: 800, color: '#067647' }}>{inrShort(a.impact)}</div></div>}
            </div>
          ))}
        </Card>
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <Card title="Set targets" subtitle="See how much cash reaching them would free">
            <div style={{ display: 'grid', gap: 10 }}>
              {[['dso', 'Customers pay in', 5, 120], ['dio', 'Stock lasts', 0, 120], ['dpo', 'We pay in', 5, 120]].map(([k, label, min, max]) => (
                <Field key={k} label={`${label}: ${target[k]} days`}>
                  <input type="range" min={min} max={max} value={target[k]} aria-label={label} onChange={e => setTarget({ ...target, [k]: Number(e.target.value) })} style={{ width: '100%' }} />
                </Field>
              ))}
              <div style={{ background: release >= 0 ? '#ecfdf3' : '#fdf0f0', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 12, color: MUTED }}>Cash {release >= 0 ? 'freed' : 'needed'}</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: release >= 0 ? '#067647' : '#b42318' }}>{inrShort(Math.abs(release))}</div>
                <div style={{ fontSize: 12, color: MUTED }}>Cycle {w.ccc ?? '—'} → {cccTarget} days</div>
              </div>
              <p style={{ fontSize: 11.5, color: MUTED, margin: 0 }}>Based on the last 90 days: sales {inrShort(w.daily_sales)} a day, purchases {inrShort(w.daily_purchases)} a day. Never stretch MSME suppliers past 45 days.</p>
            </div>
          </Card>
          <Card title="Collection days — trend">
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 110 }}>
              {w.dso_trend.map(p => {
                const max = Math.max(...w.dso_trend.map(x => x.dso || 0), 1)
                return (
                  <div key={p.month} style={{ flex: 1, textAlign: 'center' }} title={`${p.month}: ${p.dso ?? '—'} days`}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: PRIMARY }}>{p.dso ?? '—'}</div>
                    <div style={{ height: `${((p.dso || 0) / max) * 75}px`, background: '#2a78d6', borderRadius: '4px 4px 0 0', minHeight: 2 }} />
                    <div style={{ fontSize: 10.5, color: MUTED, marginTop: 3 }}>{p.month}</div>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>
      </div>
    </Page>
  )
}
