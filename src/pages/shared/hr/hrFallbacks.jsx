// pages/shared/hr/hrFallbacks.jsx — what HR shows while a page downloads, and when something in HR goes wrong.
// Tiny on purpose (no other HR code), so the router can use it without pulling HR into the ERP's first download.
// A problem inside HR is shown here, in the page area; the ERP's sidebar, top bar and other modules keep working.
import { Component } from 'react'
import { useRouteError } from 'react-router-dom'

const box = { padding: 28, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, maxWidth: 640 }
const btn = { marginTop: 14, background: '#122C41', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 13,
  fontWeight: 600, cursor: 'pointer' }

export function HrLoading() {
  return <div style={{ padding: 32, color: '#64748b', fontSize: 14 }} role="status">Loading HR…</div>
}

function Problem({ text }) {
  return (
    <div style={box} role="alert">
      <h2 style={{ color: '#122C41', margin: 0, fontSize: 18 }}>This HR page could not open</h2>
      <p style={{ color: '#64748b', margin: '8px 0 0', fontSize: 14 }}>{text}</p>
      <button type="button" style={btn} onClick={() => window.location.reload()}>Reload the page</button>
    </div>
  )
}

/** Router errorElement for the HR routes (e.g. a page file that failed to download after a new release). */
export function HrRouteError() {
  const err = useRouteError()
  const stale = /dynamically imported module|Failed to fetch|Loading chunk/i.test(String(err?.message || err))
  return <Problem text={stale ? 'A newer version of the ERP was released. Reload the page to get it.'
    : 'Something went wrong on this HR page. The rest of the ERP is not affected.'} />
}

/** Catches a crash inside one HR page so it never blanks the ERP. Give it key={pathname} to reset on navigation. */
export class HrErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error('HR page error', error, info?.componentStack)
  }

  render() {
    return this.state.failed ? <Problem text="Something went wrong on this HR page. The rest of the ERP is not affected." /> : this.props.children
  }
}
