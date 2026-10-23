// pages/shared/finance/AskBooks.jsx
// Ask your books: plain-English questions answered from the live ledger (Claude when AI is on, the offline engine otherwise),
// and "How do I …?" step-by-step guides to every job in Finance, with buttons that open the right page.
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { financeApi } from './financeApi'
import { BORDER, MUTED, PRIMARY, apiError, financeBase, ic } from './financeCore'
import { Alert, Card, Icon, Page, PageBanner } from './financeUI'
import { Markdown, Pill } from './p2UI'

export default function AskBooks({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const [params, setParams] = useSearchParams()
  const [home, setHome] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const asked = useRef(false)

  useEffect(() => { financeApi.assistantHome().then(setHome).catch(() => setHome({ suggestions: [], recent: [], ai: {} })) }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, busy])

  const ask = async (question, guide) => {
    const q = (question ?? text).trim()
    if (!q || busy) return
    setText('')
    const history = messages.slice(-8).map(m => ({ role: m.role, text: m.text }))
    setMessages(m => [...m, { role: 'user', text: q }])
    setBusy(true)
    try {
      const r = await financeApi.ask(q, history, guide)
      setMessages(m => [...m, { role: 'assistant', text: r.answer, engine: r.engine, note: r.note, tools: r.tools_used, links: r.voucher_links, actions: r.actions }])
    } catch (e) {
      setMessages(m => [...m, { role: 'assistant', text: apiError(e).message, error: true }])
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  // Questions handed over from the Ctrl+K palette arrive as ?q=
  useEffect(() => {
    const q = params.get('q')
    if (q && !asked.current) {
      asked.current = true
      setParams({}, { replace: true })
      ask(q)
    }
  }, [params]) // eslint-disable-line react-hooks/exhaustive-deps

  const ai = home?.ai || {}
  return (
    <Page>
      <PageBanner title="Ask your books" compact
        subtitle="Questions in plain English, answered from the live ledger — every figure comes from your vouchers" />
      {home && !ai.ready && (
        <div style={{ marginBottom: 14 }}>
          <Alert tone="info" title="Answering offline">
            The built-in engine answers the common questions (cash, dues, profit, spending, GST, forecast, risks) and every "How do I …?" question.
            {ai.key_present ? ' Switch AI on in Finance Settings → Automation & AI to ask anything in your own words.'
              : ' To ask anything in your own words, add an Anthropic API key (see the Phase 2 guide) and switch AI on in Finance Settings.'}
          </Alert>
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 280px', gap: 16, alignItems: 'start' }} className="ask-grid">
        <style>{'@media (max-width: 900px) { .ask-grid { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
        <Card padded={false} style={{ display: 'flex', flexDirection: 'column', minHeight: 520 }}>
          <div style={{ flex: 1, padding: 20, display: 'grid', gap: 14, alignContent: 'start', maxHeight: '62vh', overflowY: 'auto' }} aria-live="polite">
            {messages.length === 0 && (
              <div style={{ textAlign: 'center', padding: '50px 10px', color: MUTED }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: PRIMARY, marginBottom: 6 }}>What would you like to know?</div>
                <div style={{ fontSize: 13 }}>Ask about your figures, or how to do any job — e.g. "How do I make a payment voucher?" or "How do I create a ledger?"</div>
              </div>
            )}
            {messages.map((m, i) => m.role === 'user' ? (
              <div key={i} style={{ justifySelf: 'end', maxWidth: '80%', background: PRIMARY, color: '#fff', padding: '9px 14px', borderRadius: '14px 14px 4px 14px', fontSize: 13.5 }}>{m.text}</div>
            ) : (
              <div key={i} style={{ justifySelf: 'start', maxWidth: '92%', background: m.error ? '#fef2f2' : '#f8fafc', border: `1px solid ${m.error ? '#fecaca' : BORDER}`, padding: '12px 15px', borderRadius: '14px 14px 14px 4px' }}>
                <Markdown text={m.text} links={m.links} onVoucher={id => navigate(`${base}/vouchers/${id}`)} />
                {m.actions?.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                    {m.actions.map(a => (
                      <button key={a.path} className="fin-btn fin-btn-primary fin-btn-sm" onClick={() => navigate(`${base}/${a.path}`)}>
                        {a.label} <Icon d="M5 12h14M13 6l6 6-6 6" size={13} />
                      </button>
                    ))}
                  </div>
                )}
                {!m.error && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 9, flexWrap: 'wrap', alignItems: 'center' }}>
                    <Pill color={m.engine === 'claude' ? '#6941c6' : m.engine === 'guide' ? '#067647' : '#475569'} bg={m.engine === 'claude' ? '#f4f3ff' : m.engine === 'guide' ? '#ecfdf3' : '#f1f5f9'}>
                      {m.engine === 'claude' ? 'Answered by Claude' : m.engine === 'guide' ? 'Step-by-step guide' : 'Answered offline'}
                    </Pill>
                    {m.tools?.length > 0 && <span style={{ fontSize: 11.5, color: MUTED }}>Looked at: {[...new Set(m.tools)].map(t => t.replace(/_/g, ' ')).join(', ')}</span>}
                    {m.note && <span style={{ fontSize: 11.5, color: '#8a5a00' }}>{m.note}</span>}
                  </div>
                )}
              </div>
            ))}
            {busy && <div style={{ color: MUTED, fontSize: 13 }}>Reading the books…</div>}
            <div ref={endRef} />
          </div>
          <form onSubmit={e => { e.preventDefault(); ask() }} style={{ display: 'flex', gap: 8, padding: 14, borderTop: `1px solid ${BORDER}` }}>
            <input ref={inputRef} autoFocus className="fin-input" aria-label="Your question" placeholder="e.g. How do I create a ledger?  ·  How much did we spend on travel last quarter?" value={text} onChange={e => setText(e.target.value)} maxLength={2000} />
            <button className="fin-btn fin-btn-primary" disabled={busy || !text.trim()}><Icon d={ic.send} size={14} /> Ask</button>
          </form>
        </Card>
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}>
          {home?.howto?.length > 0 && (
            <Card title="How do I …?" subtitle="Step-by-step help for every job">
              <div style={{ display: 'grid', gap: 4 }}>
                {home.howto.map(c => (
                  <details key={c.category} open={c.category === 'Vouchers'} style={{ borderBottom: `1px solid ${BORDER}`, paddingBottom: 6 }}>
                    <summary style={{ cursor: 'pointer', fontSize: 12, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '.04em', padding: '4px 0' }}>
                      {c.category} <span style={{ fontWeight: 500 }}>({c.guides.length})</span>
                    </summary>
                    <div style={{ display: 'grid', gap: 2, paddingTop: 4 }}>
                      {c.guides.map(g => (
                        <button key={g.key} className="fin-link" style={{ fontWeight: 500, fontSize: 12.5, textAlign: 'left' }} onClick={() => ask(g.question, g.key)}>{g.title}</button>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            </Card>
          )}
          <Card title="Try asking">
            <div style={{ display: 'grid', gap: 6 }}>
              {(home?.suggestions || []).map(s => (
                <button key={s} className="fin-chip" style={{ justifyContent: 'flex-start', whiteSpace: 'normal', textAlign: 'left', borderRadius: 10 }} onClick={() => ask(s)}>{s}</button>
              ))}
            </div>
          </Card>
          {home?.recent?.length > 0 && (
            <Card title="Your recent questions">
              <div style={{ display: 'grid', gap: 4 }}>
                {home.recent.slice(0, 8).map((r, i) => <button key={i} className="fin-link" style={{ fontWeight: 500, fontSize: 12.5 }} onClick={() => ask(r.question)}>{r.question}</button>)}
              </div>
            </Card>
          )}
          <p style={{ fontSize: 11.5, color: MUTED, margin: 0 }}>The assistant can only read the books — it never changes anything. Every question is logged.</p>
        </div>
      </div>
    </Page>
  )
}
