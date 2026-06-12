import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { CATEGORIES, categoryColor, categoryEmoji, isSpending } from '../lib/categories'
import { fmt, monthKey, currentMonth } from '../lib/money'

export default function Budgets() {
  const budgets = useLiveQuery(() => db.budgets.toArray())
  const transactions = useLiveQuery(() => db.transactions.toArray())
  const [newCategory, setNewCategory] = useState('')
  const [newAmount, setNewAmount] = useState('')

  if (!budgets || !transactions) return null

  const month = currentMonth()
  const spentByCategory = new Map<string, number>()
  for (const t of transactions) {
    if (monthKey(t.date) === month && t.amount < 0 && isSpending(t.category)) {
      spentByCategory.set(t.category, (spentByCategory.get(t.category) ?? 0) - t.amount)
    }
  }

  const budgeted = new Set(budgets.map((b) => b.category))
  const available = CATEGORIES.filter((c) => isSpending(c.name) && !budgeted.has(c.name))

  const totalBudget = budgets.reduce((s, b) => s + b.monthly, 0)
  const totalSpent = budgets.reduce((s, b) => s + (spentByCategory.get(b.category) ?? 0), 0)

  const addBudget = async () => {
    const amount = parseFloat(newAmount)
    if (!newCategory || isNaN(amount) || amount <= 0) return
    await db.budgets.add({ category: newCategory, monthly: amount })
    setNewCategory('')
    setNewAmount('')
  }

  const untracked = [...spentByCategory.entries()].filter(([c]) => !budgeted.has(c)).sort((a, b) => b[1] - a[1])

  return (
    <>
      <div className="page-header">
        <h1>Budgets</h1>
        <span className="muted">
          {fmt(totalSpent)} of {fmt(totalBudget)} this month
        </span>
      </div>

      <div className="card section-gap">
        {budgets.length === 0 && <p className="muted">No budgets yet. Pick a category below to start.</p>}
        {budgets
          .slice()
          .sort((a, b) => b.monthly - a.monthly)
          .map((b) => {
            const spent = spentByCategory.get(b.category) ?? 0
            const pct = Math.min(100, (spent / b.monthly) * 100)
            const over = spent > b.monthly
            return (
              <div className="budget-row" key={b.id}>
                <div className="top">
                  <span style={{ fontWeight: 600 }}>
                    {categoryEmoji(b.category)} {b.category}
                  </span>
                  <span className={over ? 'amount-neg' : 'muted'} style={over ? { color: 'var(--red)', fontWeight: 600 } : {}}>
                    {fmt(spent)} / {fmt(b.monthly)}
                    {over && ' · over!'}
                    <button className="btn-ghost" style={{ marginLeft: 6 }} onClick={() => db.budgets.delete(b.id!)}>
                      ✕
                    </button>
                  </span>
                </div>
                <div className="budget-bar">
                  <div
                    className="fill"
                    style={{ width: `${pct}%`, background: over ? 'var(--red)' : categoryColor(b.category) }}
                  />
                </div>
              </div>
            )
          })}

        <div className="form-row" style={{ marginTop: 18 }}>
          <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
            <option value="">Add a budget…</option>
            {available.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
          <input
            placeholder="Monthly amount"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            style={{ width: 130 }}
          />
          <button className="btn btn-sm" onClick={addBudget}>
            Add
          </button>
        </div>
      </div>

      {untracked.length > 0 && (
        <div className="card">
          <h2>Spending without a budget · this month</h2>
          <table>
            <tbody>
              {untracked.map(([category, spent]) => (
                <tr key={category}>
                  <td>
                    {categoryEmoji(category)} {category}
                  </td>
                  <td className="num">{fmt(spent)}</td>
                  <td className="num">
                    <button
                      className="btn btn-sm"
                      onClick={() => db.budgets.add({ category, monthly: Math.ceil(spent / 25) * 25 })}
                    >
                      Budget it
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
