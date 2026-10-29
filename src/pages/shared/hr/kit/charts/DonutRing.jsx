// components/charts/DonutRing.jsx
// Thick ring with the total in the middle (and a second figure under it, e.g. the target), legend on the right.
// Pass `max` to show the part still missing as a grey "remaining" arc, as in the reference.
import { Cell, Pie, PieChart, Tooltip } from 'recharts'
import { ChartTooltip } from './GradientArea'
import { FONT, INK, MUTED, PURPLES, TRACK, count } from './theme'

export function DonutRing({
  items, colors = PURPLES, size = 220, thickness = 34, max, centerValue, centerSub, valueFormat = count,
  legend = true, legendValues = true, remainingLabel = 'Remaining',
}) {
  const total = items.reduce((s, it) => s + Number(it.value || 0), 0)
  const slices = items.filter(it => Number(it.value) > 0).map((it, i) => ({ ...it, value: Number(it.value), color: it.color || colors[i] || colors[colors.length - 1] }))
  if (max && Number(max) > total) slices.push({ label: remainingLabel, value: Number(max) - total, color: TRACK, remaining: true })
  const empty = slices.length === 0
  const r = size / 2
  return (
    <div style={{ display: 'flex', gap: 26, alignItems: 'center', flexWrap: 'wrap', fontFamily: FONT }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <PieChart width={size} height={size}>
          <Pie data={empty ? [{ label: 'none', value: 1, color: TRACK }] : slices} dataKey="value" nameKey="label" cx={r} cy={r}
            innerRadius={r - thickness} outerRadius={r - 2} startAngle={90} endAngle={-270} paddingAngle={empty || slices.length < 2 ? 0 : 1}
            stroke="#fff" strokeWidth={2} isAnimationActive={false}>
            {(empty ? [{ color: TRACK }] : slices).map((s, i) => <Cell key={i} fill={s.color} />)}
          </Pie>
          {!empty && <Tooltip content={<ChartTooltip valueFormat={valueFormat} labelFormat={(_, p) => p?.[0]?.name} />} />}
        </PieChart>
        <div style={{ position: 'absolute', inset: thickness + 4, display: 'grid', placeItems: 'center', textAlign: 'center', pointerEvents: 'none' }}>
          <div>
            <div style={{ fontSize: size > 200 ? 22 : 18, fontWeight: 500, color: INK, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>
              {centerValue ?? valueFormat(total)}
            </div>
            {centerSub && <div style={{ fontSize: 13.5, color: '#4B5563', marginTop: 4 }}>{centerSub}</div>}
          </div>
        </div>
      </div>
      {legend && (
        <div style={{ display: 'grid', gap: 11, minWidth: 0 }}>
          {slices.filter(s => !s.remaining).map(s => (
            <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 12.5, color: '#374151' }}>
              <span style={{ width: 13, height: 13, borderRadius: 3, background: s.color, flexShrink: 0 }} />
              <span style={{ minWidth: 0 }}>{s.label}</span>
              {legendValues && <span style={{ marginLeft: 'auto', paddingLeft: 10, color: MUTED, fontVariantNumeric: 'tabular-nums' }}>
                {valueFormat(s.value)}{total ? ` · ${Math.round((s.value / total) * 100)}%` : ''}</span>}
            </div>
          ))}
          {empty && <div style={{ fontSize: 12.5, color: MUTED }}>Nothing yet for this period</div>}
        </div>
      )}
    </div>
  )
}
