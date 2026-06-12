import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { CATEGORIES, categoryColor } from '../lib/categories'
import { categorize } from '../lib/categorize'
import { fmtCents, today } from '../lib/money'

export default function Transactions({ onImport }: { onImport: () => void }) {
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const transactions = useLiveQuery(() => db.transactions.toArray())
  const rules = useLiveQuery(() => db.rules.toArray())

  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterAccount, setFilterAccount] = useState<number | ''>('')
  const [showAdd, setShowAdd] = useState(false)
  const [showRules, setShowRules] = useState(false)

  // add form state
  const [newDate, setNewDate] = useState(today())
  const [newDesc, setNewDesc] = useState('')
  const [newAmount, setNewAmount] = useState('')
  const [newCategory, setNewCategory] = useState('Other')
  const [newAccount, setNewAccount] = useState<number | ''>('')

  // rule form state
  const [ruleMatch, setRuleMatch] = useState('')
  const [ruleCategory, setRuleCategory] = useState('Other')

  if (!accounts || !transactions || !rules) return null
  const accountName = new Map(accounts.map((a) => [a.id!, a.name]))

  const filtered = transactions
    .filter((t) => (search ? t.description.toLowerCase().includes(search.toLowerCase()) : true))
    .filter((t) => (filterCategory ? t.category === filterCategory : true))
    .filter((t) => (filterAccount !== '' ? t.accountId === filterAccount : true))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0))
    .slice(0, 500)

  const addTransaction = async () => {
    const amount = parseFloat(newAmount)
    if (!newDesc || isNaN(amount) || newAccount === '') return
    await db.transactions.add({
      accountId: newAccount as number,
      date: newDate,
      description: newDesc,
      amount,
      category: newCategory,
    })
    setNewDesc('')
    setNewAmount('')
  }

  const addRule = async () => {
    if (!ruleMatch.trim()) return
    await db.rules.add({ match: ruleMatch.trim(), category: ruleCategory })
    setRuleMatch('')
  }

  const rerunRules = async () => {
    const others = await db.transactions.where('category').equals('Other').toArray()
    const allRules = await db.rules.toArray()
    for (const t of others) {
      const cat = categorize(t.description, t.amount, allRules)
      if (cat !== t.category) await db.transactions.update(t.id!, { category: cat })
    }
  }

  return (
    <>
      <div className="page-header">
        <h1>Transactions</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn" onClick={() => setShowRules(!showRules)}>
            Rules ({rules.length})
          </button>
          <button className="btn" onClick={() => setShowAdd(!showAdd)}>
            + Add
          </button>
          <button className="btn btn-primary" onClick={onImport}>
            Import CSV
          </button>
        </div>
      </div>

      {showRules && (
        <div className="card section-gap">
          <h2>Auto-categorization rules</h2>
          <p className="muted" style={{ marginBottom: 10, fontSize: 13 }}>
            When a description contains the match text, the rule's category is applied on import.
          </p>
          {rules.map((r) => (
            <div key={r.id} className="form-row" style={{ marginBottom: 6 }}>
              <code style={{ background: 'var(--bg)', padding: '2px 8px', borderRadius: 6 }}>{r.match}</code>
              <span className="muted">→</span>
              <span>{r.category}</span>
              <button className="btn-ghost" onClick={() => db.rules.delete(r.id!)}>
                ✕
              </button>
            </div>
          ))}
          <div className="form-row" style={{ marginTop: 10 }}>
            <input placeholder="Match text, e.g. STARBUCKS" value={ruleMatch} onChange={(e) => setRuleMatch(e.target.value)} />
            <select value={ruleCategory} onChange={(e) => setRuleCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
            <button className="btn btn-sm" onClick={addRule}>
              Add rule
            </button>
            <button className="btn btn-sm" onClick={rerunRules} title="Re-categorize transactions currently marked Other">
              Apply to “Other”
            </button>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="card section-gap">
          <h2>Add transaction</h2>
          <div className="form-row">
            <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            <input
              placeholder="Description"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              style={{ flex: 1, minWidth: 140 }}
            />
            <input
              placeholder="Amount (- for spend)"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              style={{ width: 140 }}
            />
            <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
            <select value={newAccount} onChange={(e) => setNewAccount(e.target.value ? Number(e.target.value) : '')}>
              <option value="">Account…</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <button className="btn btn-primary btn-sm" onClick={addTransaction}>
              Save
            </button>
          </div>
        </div>
      )}

      <div className="toolbar">
        <input type="search" placeholder="Search descriptions…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
        <select value={filterAccount} onChange={(e) => setFilterAccount(e.target.value ? Number(e.target.value) : '')}>
          <option value="">All accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      <div className="card" style={{ padding: '6px 12px' }}>
        {filtered.length === 0 ? (
          <p className="muted" style={{ padding: 20, textAlign: 'center' }}>
            No transactions yet. Import a CSV or add one manually.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Account</th>
                <th>Category</th>
                <th className="num">Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td className="muted" style={{ whiteSpace: 'nowrap' }}>
                    {t.date}
                  </td>
                  <td>{t.description}</td>
                  <td className="muted">{accountName.get(t.accountId) ?? '?'}</td>
                  <td>
                    <select
                      className="category-select"
                      style={{ color: categoryColor(t.category) }}
                      value={t.category}
                      onChange={(e) => db.transactions.update(t.id!, { category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </td>
                  <td className={`num ${t.amount > 0 ? 'amount-pos' : 'amount-neg'}`}>{fmtCents(t.amount)}</td>
                  <td>
                    <button className="btn-ghost" title="Delete" onClick={() => db.transactions.delete(t.id!)}>
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
