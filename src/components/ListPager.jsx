// ListPager.jsx — "Showing 1–25 of 340" + page buttons, for server-paged lists
const PRIMARY = '#122C41'
const FONT = "'Inter', 'Segoe UI', sans-serif"

const pageBtn = {
  width: 34, height: 34, borderRadius: 8,
  border: '1.5px solid #e5e7eb', background: '#fff',
  color: PRIMARY, fontSize: 13, fontWeight: 600,
  cursor: 'pointer', fontFamily: FONT,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}

const Chevron = ({ d }) => (
  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={PRIMARY} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

export default function ListPager({ page, pageSize, count, onPage, fetching = false }) {
  const totalPages = Math.max(1, Math.ceil(count / pageSize))
  if (count === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, count)
  const first = Math.max(1, Math.min(page - 2, totalPages - 4))
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => first + i)

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, padding: '14px 24px', borderTop: '1px solid #f1f5f9' }}>
      <span style={{ fontSize: 13, color: '#6b7280', fontFamily: FONT }}>
        Showing {from}–{to} of {count}{fetching ? ' · updating…' : ''}
      </span>
      {totalPages > 1 && (
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={() => onPage(page - 1)} disabled={page === 1} style={{ ...pageBtn, opacity: page === 1 ? 0.4 : 1 }} aria-label="Previous page">
            <Chevron d="M15 18l-6-6 6-6" />
          </button>
          {pages.map(p => (
            <button
              key={p}
              onClick={() => onPage(p)}
              style={{ ...pageBtn, background: p === page ? PRIMARY : '#fff', color: p === page ? '#fff' : PRIMARY, fontWeight: p === page ? 700 : 500 }}
            >
              {p}
            </button>
          ))}
          <button onClick={() => onPage(page + 1)} disabled={page === totalPages} style={{ ...pageBtn, opacity: page === totalPages ? 0.4 : 1 }} aria-label="Next page">
            <Chevron d="M9 18l6-6-6-6" />
          </button>
        </div>
      )}
    </div>
  )
}
