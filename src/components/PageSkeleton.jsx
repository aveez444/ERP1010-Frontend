// PageSkeleton.jsx — grey placeholder shapes shown while a page or a table is loading,
// so the screen keeps its layout instead of flashing a blank area or a spinner.

const shimmerCss = `
@keyframes apo-shimmer { 0% { background-position: -400px 0 } 100% { background-position: 400px 0 } }
.apo-skel {
  background: linear-gradient(90deg, #eef1f6 0px, #f7f9fc 160px, #eef1f6 320px);
  background-size: 800px 100%;
  animation: apo-shimmer 1.2s linear infinite;
  border-radius: 8px;
}
@media (prefers-reduced-motion: reduce) { .apo-skel { animation: none } }
`

function Bar({ w = '100%', h = 14, r, style }) {
  return <div className="apo-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

// Table body rows for list screens: <tbody><SkeletonRows cols={8} /></tbody>
export function SkeletonRows({ rows = 8, cols = 6 }) {
  return (
    <>
      <style>{shimmerCss}</style>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} aria-hidden="true">
          {Array.from({ length: cols }, (_, c) => (
            <td key={c} style={{ padding: '14px 16px' }}>
              <Bar w={`${55 + ((r * 7 + c * 13) % 40)}%`} h={12} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

// Whole-page placeholder: title, a row of stat cards and a table
export default function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading page" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{shimmerCss}</style>
      <Bar w={220} h={26} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
        {[0, 1, 2, 3].map(i => <Bar key={i} h={86} r={12} />)}
      </div>
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Bar w="40%" h={16} />
        {Array.from({ length: 8 }, (_, i) => <Bar key={i} h={12} w={`${70 + (i * 11) % 30}%`} />)}
      </div>
    </div>
  )
}
