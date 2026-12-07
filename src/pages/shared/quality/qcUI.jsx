// pages/shared/quality/qcUI.jsx — small pieces shared by the quality screens.

const COLORS = {
  OPEN: ['#fef9c3', '#a16207'], IN_PROGRESS: ['#dbeafe', '#1d4ed8'], DECIDED: ['#e2e8f0', '#334155'], CANCELLED: ['#fee2e2', '#b91c1c'],
  ACCEPTED: ['#dcfce7', '#15803d'], PARTIAL: ['#ffedd5', '#c2410c'], REJECTED: ['#fee2e2', '#b91c1c'],
  PASS: ['#dcfce7', '#15803d'], FAIL: ['#fee2e2', '#b91c1c'],
  DISPOSITIONED: ['#dbeafe', '#1d4ed8'], CLOSED: ['#e2e8f0', '#334155'],
  DRAFT: ['#f1f5f9', '#475569'], ISSUED: ['#dcfce7', '#15803d'], REVOKED: ['#fee2e2', '#b91c1c'],
  OK: ['#dcfce7', '#15803d'], DUE_SOON: ['#ffedd5', '#c2410c'], OVERDUE: ['#fee2e2', '#b91c1c'], UNKNOWN: ['#f1f5f9', '#64748b'],
}
const LABELS = {
  OPEN: 'Waiting', IN_PROGRESS: 'Recording', DECIDED: 'Decided', DUE_SOON: 'Due soon', UNKNOWN: 'No due date',
  DISPOSITIONED: 'Disposition done', PARTIAL: 'Partly accepted',
}

export function QPill({ value, label }) {
  if (!value) return <span style={{ color: '#94a3b8' }}>—</span>
  const [bg, fg] = COLORS[value] || ['#f1f5f9', '#475569']
  return (
    <span style={{ background: bg, color: fg, padding: '2px 10px', borderRadius: 99, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap' }}>
      {label || LABELS[value] || String(value).replaceAll('_', ' ')}
    </span>
  )
}
