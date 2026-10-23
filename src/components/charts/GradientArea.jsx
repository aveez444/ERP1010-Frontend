// components/charts/GradientArea.jsx
// Trend over time in the reference style: thin line + round markers, colour fading to transparent below it,
// faint vertical grid, navy axes, optional flat lines (target / average) in each series' own colour.
//
// <GradientArea data={rows} xKey="month" series={[{ key: 'ahmed', label: 'Ahmed', line: 2500000, lineLabel: 'avg' }]} />
import { useId } from 'react'
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS, FONT, GRID, INK, MUTED, count, inrShort, seriesColor } from './theme'

export function ChartTooltip({ active, payload, label, labelFormat, valueFormat, extra, colors }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: '9px 12px', fontFamily: FONT,
      boxShadow: '0 8px 20px rgba(15,23,42,0.12)', fontSize: 12.5, minWidth: 150 }}>
      <div style={{ fontWeight: 600, color: INK, marginBottom: 6 }}>{labelFormat ? labelFormat(label, payload) : label}</div>
      {payload.filter(p => p.value !== null && p.value !== undefined).map(p => (
        <div key={p.dataKey} style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between', padding: '2px 0' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: '#374151' }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: colors?.[p.dataKey] || p.payload?.color || (String(p.color || '').startsWith('url') ? '#9CA3AF' : p.color) || p.stroke }} />{p.name}
          </span>
          <span style={{ fontWeight: 600, color: INK, fontVariantNumeric: 'tabular-nums' }}>{valueFormat ? valueFormat(p.value, p) : p.value}</span>
        </div>
      ))}
      {extra && extra(payload)}
    </div>
  )
}

export function GradientArea({
  data, xKey, series, height = 300, yFormat = inrShort, valueFormat, xFormat, labelFormat, yLabel,
  curve = 'linear', dots = true, stack = false, tooltipExtra, yDomain,
}) {
  const uid = useId().replace(/:/g, '')
  const many = data.length > 24
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 12, right: 14, left: yLabel ? 8 : 0, bottom: 4 }}>
        <defs>
          {series.map((s, i) => {
            const c = s.color || seriesColor(i)
            return (
              <linearGradient key={s.key} id={`${uid}-g${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c} stopOpacity={0.42} />
                <stop offset="55%" stopColor={c} stopOpacity={0.16} />
                <stop offset="100%" stopColor={c} stopOpacity={0.02} />
              </linearGradient>
            )
          })}
        </defs>
        <CartesianGrid vertical horizontal={false} stroke={GRID} />
        <XAxis dataKey={xKey} tickFormatter={xFormat} interval={many ? 'preserveStartEnd' : 0} minTickGap={8}
          tick={{ fontSize: 11, fill: MUTED, fontFamily: FONT }} tickLine={{ stroke: AXIS }} axisLine={{ stroke: AXIS, strokeWidth: 1.2 }} dy={6} />
        <YAxis tickFormatter={yFormat} allowDecimals={yFormat !== count} width={yLabel ? 64 : 50} domain={yDomain || [0, 'auto']}
          tick={{ fontSize: 10.5, fill: MUTED, fontFamily: FONT }} tickLine={{ stroke: AXIS }} axisLine={{ stroke: AXIS, strokeWidth: 1.2 }}
          label={yLabel ? { value: yLabel, angle: -90, position: 'insideLeft', offset: 2, style: { fontSize: 11, fill: AXIS, fontFamily: FONT, textAnchor: 'middle' } } : undefined} />
        <Tooltip cursor={{ stroke: '#9CA3AF', strokeDasharray: '3 3' }}
          content={<ChartTooltip labelFormat={labelFormat || (xFormat ? l => xFormat(l) : undefined)} valueFormat={valueFormat || yFormat} extra={tooltipExtra} />} />
        {series.map((s, i) => s.line ? (
          <ReferenceLine key={`ref-${s.key}`} y={Number(s.line)} stroke={s.color || seriesColor(i)} strokeWidth={1} ifOverflow="extendDomain"
            label={s.lineLabel ? { value: s.lineLabel, position: 'insideTopRight', fill: s.color || seriesColor(i), fontSize: 10, fontFamily: FONT } : undefined} />
        ) : null)}
        {series.map((s, i) => {
          const c = s.color || seriesColor(i)
          return (
            <Area key={s.key} type={curve} dataKey={s.key} name={s.label} stroke={c} strokeWidth={2} fill={`url(#${uid}-g${i})`}
              stackId={stack ? 'a' : undefined} connectNulls isAnimationActive={false}
              dot={dots && !many ? { r: 4, fill: c, stroke: '#fff', strokeWidth: 2 } : false}
              activeDot={{ r: 6, fill: c, stroke: '#fff', strokeWidth: 2 }} />
          )
        })}
      </AreaChart>
    </ResponsiveContainer>
  )
}
