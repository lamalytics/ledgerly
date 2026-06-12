import { useLiveQuery } from 'dexie-react-hooks'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts'
import { db } from '../db'
import { loadDemoData } from '../lib/demo'
import { categoryColor, categoryEmoji, isSpending } from '../lib/categories'
import { fmt, fmtCents, monthKey, monthLabel, currentMonth, lastNMonths } from '../lib/money'

export default function Dashboard({ onImport }: { onImport: () => void }) {
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const transactions = useLiveQuery(() => db.transactions.toArray())

  if (!accounts || !transactions) return null

  if (accounts.length === 0 && transactions.length === 0) {
    return (
      <div className="empty">
        <h2>Welcome to your money 👋</h2>
        <p>
          Everything lives in your browser. No bank logins, no cloud, no one selling your data.
          <br />
          Add an account and import a CSV from your bank, or poke around with demo data first.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={() => loadDemoData()}>
            Load demo data
          </button>
          <button className="btn" onClick={onImport}>
            Import a CSV
          </button>
        </div>
      </div>
    )
  }

  // current balance per account
  const balances = new Map<number, number>()
  for (const a of accounts) balances.set(a.id!, a.startingBalance)
  for (const t of transactions) {
    balances.set(t.accountId, (balances.get(t.accountId) ?? 0) + t.amount)
  }
  const netWorth = [...balances.values()].reduce((s, v) => s + v, 0)

  const month = currentMonth()
  const thisMonth = transactions.filter((t) => monthKey(t.date) === month)
  const income = thisMonth.filter((t) => t.category === 'Income').reduce((s, t) => s + t.amount, 0)
  const spending = thisMonth
    .filter((t) => t.amount < 0 && isSpending(t.category))
    .reduce((s, t) => s - t.amount, 0)
  const savingsRate = income > 0 ? Math.max(0, Math.round(((income - spending) / income) * 100)) : null

  // net worth trend: walk back from today, removing each month's net flow
  const months = lastNMonths(12)
  const flowByMonth = new Map<string, number>()
  for (const t of transactions) {
    const k = monthKey(t.date)
    flowByMonth.set(k, (flowByMonth.get(k) ?? 0) + t.amount)
  }
  const trend: { month: string; value: number }[] = []
  let running = netWorth
  for (let i = months.length - 1; i >= 0; i--) {
    trend.unshift({ month: monthLabel(months[i]), value: Math.round(running) })
    running -= flowByMonth.get(months[i]) ?? 0
  }

  // income vs spending, last 6 months
  const flow6 = lastNMonths(6).map((k) => {
    const txs = transactions.filter((t) => monthKey(t.date) === k)
    return {
      month: monthLabel(k),
      income: Math.round(txs.filter((t) => t.category === 'Income').reduce((s, t) => s + t.amount, 0)),
      spending: Math.round(
        txs.filter((t) => t.amount < 0 && isSpending(t.category)).reduce((s, t) => s - t.amount, 0)
      ),
    }
  })

  // spending by category this month
  const byCategory = new Map<string, number>()
  for (const t of thisMonth) {
    if (t.amount < 0 && isSpending(t.category)) {
      byCategory.set(t.category, (byCategory.get(t.category) ?? 0) - t.amount)
    }
  }
  const pieData = [...byCategory.entries()]
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value)

  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
  const accountName = new Map(accounts.map((a) => [a.id!, a.name]))

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        <span className="muted">{new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
      </div>

      <div className="stat-grid">
        <div className="card">
          <div className="stat-label">Net worth</div>
          <div className="stat-value">{fmt(netWorth)}</div>
          <div className="stat-sub">{accounts.length} accounts</div>
        </div>
        <div className="card">
          <div className="stat-label">Income · this month</div>
          <div className="stat-value amount-pos">{fmt(income)}</div>
        </div>
        <div className="card">
          <div className="stat-label">Spending · this month</div>
          <div className="stat-value">{fmt(spending)}</div>
        </div>
        <div className="card">
          <div className="stat-label">Savings rate</div>
          <div className="stat-value">{savingsRate == null ? '—' : `${savingsRate}%`}</div>
          <div className="stat-sub">of this month's income</div>
        </div>
      </div>

      <div className="chart-grid">
        <div className="card">
          <h2>Net worth · 12 months</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => fmt(v)}
                width={70}
              />
              <Tooltip formatter={(v) => fmt(Number(v))} />
              <Line type="monotone" dataKey="value" name="Net worth" stroke="#0f766e" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2>Income vs spending · 6 months</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={flow6} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => fmt(v)}
                width={70}
              />
              <Tooltip formatter={(v) => fmt(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="income" name="Income" fill="#16a34a" radius={[4, 4, 0, 0]} />
              <Bar dataKey="spending" name="Spending" fill="#f97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="chart-grid">
        <div className="card">
          <h2>Spending by category · this month</h2>
          {pieData.length === 0 ? (
            <p className="muted">No spending recorded this month yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {pieData.map((d) => (
                    <Cell key={d.name} fill={categoryColor(d.name)} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => fmt(Number(v))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h2>Recent transactions</h2>
          <table>
            <tbody>
              {recent.map((t) => (
                <tr key={t.id}>
                  <td className="muted" style={{ whiteSpace: 'nowrap' }}>
                    {t.date.slice(5)}
                  </td>
                  <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.description}
                    <div className="muted" style={{ fontSize: 11.5 }}>
                      {accountName.get(t.accountId)}
                    </div>
                  </td>
                  <td>
                    <span
                      className="badge"
                      style={{ background: categoryColor(t.category) + '1a', color: categoryColor(t.category) }}
                    >
                      {categoryEmoji(t.category)} {t.category}
                    </span>
                  </td>
                  <td className={`num ${t.amount > 0 ? 'amount-pos' : 'amount-neg'}`}>{fmtCents(t.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
