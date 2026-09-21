// pages/shared/finance/ChartOfAccounts.jsx
// Groups on the left, ledgers with live balances on the right.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { financeApi } from './financeApi'
import LedgerForm from './LedgerForm'
import { groupOptions } from './financeCore'
import {
  BORDER, MUTED, PRIMARY, apiError, bannerBtn, bannerBtnGhost, exportExcel, financeBase, ic, useFinanceSetup, useHotkeys, useToast,
} from './financeCore'
import {
  Alert, Amount, Card, EmptyState, Field, Icon, Modal, Page, PageBanner, SetupRequired, Spinner,
} from './financeUI'

const KIND_LABEL = { BANK: 'Bank', CASH: 'Cash', CUSTOMER: 'Customer', VENDOR: 'Supplier', TAX: 'Tax', GENERAL: 'General' }
const NATURE_LABEL = { ASSET: 'Assets', LIABILITY: 'Liabilities', INCOME: 'Income', EXPENSE: 'Expenses' }

function GroupForm({ open, onClose, onSaved, groups }) {
  const [name, setName] = useState('')
  const [parent, setParent] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  useEffect(() => { if (open) { setName(''); setParent(''); setError(null) } }, [open])
  const save = async () => {
    setSaving(true)
    try { onSaved(await financeApi.createGroup({ name, parent })); onClose() }
    catch (e) { setError(apiError(e).message) }
    finally { setSaving(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title="Create group" subtitle="Groups organise ledgers, e.g. 'Factory Expenses' under Indirect Expenses." width={480}
      footer={<><button className="fin-btn fin-btn-outline" onClick={onClose}>Cancel</button><button className="fin-btn fin-btn-primary" disabled={saving || !name.trim() || !parent} onClick={save}>Create group</button></>}>
      <div style={{ display: 'grid', gap: 14 }}>
        {error && <Alert>{error}</Alert>}
        <Field label="Group name" required><input id="group-name" autoFocus className="fin-input" value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label="Under" required hint="The new group takes its nature (asset, expense…) from here">
          <select id="group-parent" className="fin-input" value={parent} onChange={e => setParent(e.target.value)}>
            <option value="">Select parent group…</option>
            {groupOptions(groups).map(g => <option key={g.id} value={g.id}>{'   '.repeat(g.depth)}{g.name}</option>)}
          </select>
        </Field>
      </div>
    </Modal>
  )
}

export default function ChartOfAccounts({ role = 'employee' }) {
  const navigate = useNavigate()
  const base = financeBase(role)
  const { settings, loading: setupLoading } = useFinanceSetup()
  const [toastNode, toast] = useToast()
  const [groups, setGroups] = useState([])
  const [ledgers, setLedgers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedGroup, setSelectedGroup] = useState('')
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [ledgerModal, setLedgerModal] = useState(null)
  const [groupModal, setGroupModal] = useState(false)
  const [pageSize, setPageSize] = useState(25)
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [g, l] = await Promise.all([financeApi.groups(), financeApi.ledgerLookup({ include_inactive: 1 })])
      setGroups(g)
      setLedgers(l)
      setError(null)
    } catch (e) {
      setError(apiError(e, 'Could not load the chart of accounts.').message)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { if (settings?.is_initialized) load() }, [settings, load])
  useHotkeys({ 'Alt+C': () => setLedgerModal({}) }, !ledgerModal && !groupModal)

  // Reset to page 1 whenever filter criteria change
  useEffect(() => {
    setPage(1)
  }, [selectedGroup, search, kind, showInactive, pageSize])

  const tree = useMemo(() => groupOptions(groups), [groups])
  const descendants = useMemo(() => {
    if (!selectedGroup) return null
    const set = new Set([selectedGroup])
    let grew = true
    while (grew) {
      grew = false
      groups.forEach(g => { if (g.parent && set.has(g.parent) && !set.has(g.id)) { set.add(g.id); grew = true } })
    }
    return set
  }, [selectedGroup, groups])

  const groupTotals = useMemo(() => {
    const direct = {}
    ledgers.forEach(l => { direct[l.group] = (direct[l.group] || 0) + Number(l.balance || 0) })
    const totals = {}
    const sum = id => {
      if (totals[id] !== undefined) return totals[id]
      totals[id] = (direct[id] || 0) + groups.filter(g => g.parent === id).reduce((a, g) => a + sum(g.id), 0)
      return totals[id]
    }
    groups.forEach(g => sum(g.id))
    return totals
  }, [ledgers, groups])

  const visible = ledgers.filter(l => (!descendants || descendants.has(l.group))
    && (!kind || l.kind === kind)
    && (showInactive || l.is_active)
    && (!search || `${l.name} ${l.alias} ${l.code} ${l.gstin}`.toLowerCase().includes(search.toLowerCase())))

  const totalPages = Math.ceil(visible.length / pageSize) || 1
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = Math.min(startIndex + pageSize, visible.length)
  const paginated = visible.slice(startIndex, endIndex)

  const remove = async l => {
    if (!window.confirm(`Delete ledger "${l.name}"?`)) return
    try { await financeApi.deleteLedger(l.id); toast('Ledger deleted'); load() }
    catch (e) { toast(apiError(e).message, 'error') }
  }

  if (setupLoading) return <Page><Spinner /></Page>
  if (settings && !settings.is_initialized) return <Page><PageBanner title="Chart of Accounts" /><SetupRequired role={role} navigate={navigate} /></Page>

  let lastNature = null
  return (
    <Page>
      {toastNode}
      <PageBanner title="Chart of Accounts" subtitle="Groups and ledgers — every account your vouchers post to"
        actions={<>
          <button style={bannerBtnGhost} onClick={() => setGroupModal(true)}><Icon d={ic.folder} size={15} color="#fff" /> New group</button>
          <button style={bannerBtn} onClick={() => setLedgerModal({})}><Icon d={ic.plus} size={15} color={PRIMARY} /> New ledger <span className="fin-kbd">Alt+C</span></button>
        </>} />
      {error && <div style={{ marginBottom: 14 }}><Alert>{error}</Alert></div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 320px) minmax(0, 1fr)', gap: 16, alignItems: 'start' }} className="fin-coa-grid">
        <style>{`@media (max-width: 900px) { .fin-coa-grid { grid-template-columns: minmax(0, 1fr) !important; } }`}</style>
        <Card title="Groups" padded={false} bodyStyle={{ maxHeight: '72vh', overflowY: 'auto' }}>
          <button onClick={() => setSelectedGroup('')} className="fin-row"
            style={{ width: '100%', textAlign: 'left', border: 'none', background: !selectedGroup ? '#eff6ff' : 'transparent', padding: '9px 16px', fontSize: 13, fontWeight: 700, color: PRIMARY, cursor: 'pointer' }}>
            All ledgers <span style={{ color: MUTED, fontWeight: 500 }}>({ledgers.length})</span>
          </button>
          {tree.map(g => {
            const header = g.depth === 0 && g.nature !== lastNature
            lastNature = g.depth === 0 ? g.nature : lastNature
            return (
              <div key={g.id}>
                {header && <p style={{ margin: 0, padding: '10px 16px 4px', fontSize: 10.5, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.08em', borderTop: `1px solid ${BORDER}` }}>{NATURE_LABEL[g.nature]}</p>}
                <button onClick={() => setSelectedGroup(g.id)} className="fin-row"
                  style={{ width: '100%', display: 'flex', justifyContent: 'space-between', gap: 8, textAlign: 'left', border: 'none', background: selectedGroup === g.id ? '#eff6ff' : 'transparent', padding: `6px 16px 6px ${16 + g.depth * 16}px`, fontSize: 13, fontWeight: g.depth === 0 ? 600 : 400, color: '#334155', cursor: 'pointer' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</span>
                  <Amount value={groupTotals[g.id] || 0} drcr blankZero style={{ fontSize: 11.5 }} />
                </button>
              </div>
            )
          })}
        </Card>

        <Card padded={false}
          title={selectedGroup ? groups.find(g => g.id === selectedGroup)?.name : 'All ledgers'}
          subtitle={`${visible.length} ledger${visible.length === 1 ? '' : 's'} · balances as on today`}
          actions={<button className="fin-btn fin-btn-outline fin-btn-sm" disabled={!visible.length} onClick={() => exportExcel('Ledger List', '', [
            { key: 'code', label: 'Code' }, { key: 'name', label: 'Ledger' }, { key: 'group_name', label: 'Group' }, { key: 'gstin', label: 'GSTIN' }, { key: 'balance', label: 'Balance (Dr +, Cr −)', type: 'amount' },
          ], visible).catch(e => toast(apiError(e).message, 'error'))}><Icon d={ic.download} size={13} /> Excel</button>}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', padding: '12px 16px', borderBottom: `1px solid ${BORDER}`, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <span style={{ position: 'absolute', left: 11, top: 11, color: '#94a3b8' }}><Icon d={ic.search} size={15} /></span>
              <input id="coa-search" className="fin-input" style={{ paddingLeft: 34 }} placeholder="Search name, code, GSTIN" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select id="coa-kind" className="fin-input" style={{ width: 160 }} value={kind} onChange={e => setKind(e.target.value)}>
              <option value="">All types</option>
              {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center', color: MUTED }}>
              <input id="coa-inactive" type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} /> Show inactive
            </label>
          </div>
          {loading ? <Spinner label="Loading ledgers…" /> : visible.length === 0 ? (
            <EmptyState title="No ledgers here yet" message="Create a ledger for each bank, customer, supplier, expense or income head."
              action={<button className="fin-btn fin-btn-primary" onClick={() => setLedgerModal({ groupId: selectedGroup })}><Icon d={ic.plus} size={14} /> New ledger</button>} />
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table className="fin-table">
                  <thead><tr><th>Ledger</th><th>Group</th><th>Type</th><th style={{ textAlign: 'right' }}>Balance</th><th /></tr></thead>
                  <tbody>
                    {paginated.map(l => (
                      <tr key={l.id} className="fin-row fin-row-click" onClick={() => navigate(`${base}/ledgers/${l.id}`)} style={{ opacity: l.is_active ? 1 : 0.55 }}>
                        <td>
                          <div style={{ fontWeight: 600, color: '#0f172a' }}>{l.name}{l.is_system && <span title="System ledger" style={{ marginLeft: 6, color: '#94a3b8' }}><Icon d={ic.lock} size={12} /></span>}</div>
                          <div style={{ fontSize: 11.5, color: MUTED }}>{l.code}{l.gstin ? ` · ${l.gstin}` : ''}{!l.is_active ? ' · inactive' : ''}</div>
                        </td>
                        <td style={{ color: MUTED }}>{l.group_name}</td>
                        <td><span style={{ fontSize: 12, color: '#475569', background: '#f1f5f9', padding: '2px 8px', borderRadius: 6 }}>{KIND_LABEL[l.kind]}</span></td>
                        <td style={{ textAlign: 'right' }}><Amount value={l.balance} drcr strong /></td>
                        <td onClick={e => e.stopPropagation()} style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                          <button className="fin-btn fin-btn-ghost" title="Edit" aria-label={`Edit ${l.name}`} onClick={() => financeApi.ledger(l.id).then(full => setLedgerModal({ ledger: full })).catch(e => toast(apiError(e).message, 'error'))}><Icon d={ic.edit} size={14} /></button>
                          {!l.is_system && <button className="fin-btn fin-btn-ghost" title="Delete" aria-label={`Delete ${l.name}`} onClick={() => remove(l)}><Icon d={ic.trash} size={14} /></button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div style={{
                display: 'flex',
                justify: 'space-between',
                alignItems: 'center',
                padding: '12px 16px',
                borderTop: `1px solid ${BORDER}`,
                backgroundColor: '#fafbfc',
                fontSize: 13,
                color: MUTED,
                flexWrap: 'wrap',
                gap: 12
              }}>
                <div>
                  Showing {visible.length ? startIndex + 1 : 0}–{endIndex} of {visible.length} ledgers
                  {visible.length !== ledgers.length && ` (filtered from ${ledgers.length} total)`}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>Per page:</span>
                    <select
                      className="fin-input"
                      style={{ width: 70, height: 32, padding: '2px 6px', fontSize: 12 }}
                      value={pageSize}
                      onChange={e => setPageSize(Number(e.target.value))}
                    >
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                      <option value={250}>250</option>
                      <option value={500}>500</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      className="fin-btn fin-btn-outline fin-btn-sm"
                      disabled={currentPage <= 1}
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      style={{ padding: '4px 10px' }}
                    >
                      ‹ Prev
                    </button>
                    <span style={{ padding: '0 8px', fontWeight: 600, color: '#334155' }}>
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      className="fin-btn fin-btn-outline fin-btn-sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      style={{ padding: '4px 10px' }}
                    >
                      Next ›
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <LedgerForm open={!!ledgerModal} onClose={() => setLedgerModal(null)} ledger={ledgerModal?.ledger} groups={groups}
        initialGroupId={ledgerModal?.groupId || selectedGroup || ''}
        onSaved={l => { toast(ledgerModal?.ledger ? 'Ledger updated' : `Ledger "${l.name}" created`); load() }} />
      <GroupForm open={groupModal} onClose={() => setGroupModal(false)} groups={groups} onSaved={g => { toast(`Group "${g.name}" created`); load() }} />
    </Page>
  )
}

