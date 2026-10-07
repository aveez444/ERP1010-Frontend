// pages/shared/finance/p3UI.jsx
// Small building blocks shared by Phase 3 screens (components only).
import { useEffect, useState } from 'react'
import { financeApi } from './financeApi'
import { Field } from './financeUI'

let branchCache = null

/** Branch filter for reports. Renders nothing for a company without branches. */
export function BranchFilter({ value, onChange, label = 'Branch' }) {
  const [branches, setBranches] = useState(branchCache || [])
  useEffect(() => {
    if (branchCache) return
    financeApi.branches().then(b => { branchCache = b; setBranches(b) }).catch(() => {})
  }, [])
  if (!branches.length) return null
  return (
    <Field label={label} style={{ width: 190 }}>
      <select id="fin-branch" className="fin-input" value={value} onChange={e => onChange(e.target.value)}>
        <option value="">Whole company</option>
        <option value="HO">Head office only</option>
        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
    </Field>
  )
}
