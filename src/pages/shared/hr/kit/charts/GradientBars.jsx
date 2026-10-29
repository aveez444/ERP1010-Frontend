// components/charts/GradientBars.jsx
// Bars with the same gradient shading as the area charts: full colour at the value end, fading toward the
// baseline, 4px rounded value ends, 2px gaps. Columns (default) or horizontal bars (horizontal).
import { useId } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltip } from './GradientArea'
import { AXIS, FONT, GRID, MUTED, count, seriesColor } from './theme'

export function GradientBars({
  data, xKey, series, height = 260, horizontal = false, stack = false, valueFormat = count, axisFormat, xFormat,
  colorBy, onBarClick, categoryWidth = 110, tooltipLabel,
}) {
  const uid = useId().replace(/:/g, '')
  const fmt = axisFormat || valueFormat
  // colorBy="category": one series, each bar its own colour (e.g. statuses)
  const perBar = colorBy === 'category' && series.length === 1
  const colors = perBar ? data.map((d, i) => d.color || seriesColor(i)) : series.map((s, i) => s.color || seriesColor(i))
  const grad = (c, i) => (
    <linearGradient key={i} id={`${uid}-b${i}`} x1={horizontal ? '1' : '0'} y1="0" x2="0" y2={horizontal ? '0' : '1'}>
      <stop offset="0%" stopColor={c} stopOpacity={0.95} />
      <stop offset="100%" stopColor={c} stopOpacity={0.35} />
    </linearGradient>
  )
  const radius = stack ? [0, 0, 0, 0] : horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} barCategoryGap="22%" barGap={2}
        margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
        <defs>{colors.map(grad)}</defs>
        <CartesianGrid stroke={GRID} vertical={horizontal} horizontal={!horizontal} />
        {horizontal ? (
          <>
            <XAxis type="number" tickFormatter={fmt} allowDecimals={fmt !== count} tick={{ fontSize: 10.5, fill: MUTED, fontFamily: FONT }} axisLine={{ stroke: AXIS }} tickLine={{ stroke: AXIS }} />
            <YAxis type="category" dataKey={xKey} width={categoryWidth} tickFormatter={xFormat}
              tick={{ fontSize: 12, fill: '#374151', fontFamily: FONT }} axisLine={{ stroke: AXIS }} tickLine={false} />
          </>
        ) : (
          <>
            <XAxis dataKey={xKey} tickFormatter={xFormat} interval={0} tick={{ fontSize: 11, fill: MUTED, fontFamily: FONT }} axisLine={{ stroke: AXIS }} tickLine={{ stroke: AXIS }} dy={4} />
            <YAxis tickFormatter={fmt} allowDecimals={fmt !== count} width={50} tick={{ fontSize: 10.5, fill: MUTED, fontFamily: FONT }} axisLine={{ stroke: AXIS }} tickLine={{ stroke: AXIS }} />
          </>
        )}
        <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} content={<ChartTooltip valueFormat={valueFormat} labelFormat={tooltipLabel || xFormat} colors={perBar ? undefined : Object.fromEntries(series.map((s, i) => [s.key, colors[i]]))} />} />
        {series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} stackId={stack ? 'a' : undefined} radius={radius} maxBarSize={horizontal ? 26 : 42}
            fill={perBar ? colors[0] : `url(#${uid}-b${i})`} stroke="#fff" strokeWidth={stack ? 1 : 0} isAnimationActive={false}
            onClick={onBarClick} style={onBarClick ? { cursor: 'pointer' } : undefined}>
            {perBar && data.map((d, k) => <Cell key={k} fill={`url(#${uid}-b${k})`} />)}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}
