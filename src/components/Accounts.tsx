import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, exportData, importData, clearAllData } from '../db'
import { loadDemoData } from '../lib/demo'
import { fmtCents } from '../lib/money'
import type { AccountType } from '../types'

const TYPE_LABELS: Record<AccountType, string> = {
  checking: 'Checking',
  savings: 'Savings',
  credit: 'Credit card',
  investment: 'Investment',
  cash: 'Cash',
  loan: 'Loan',
}

export default function Accounts() {
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const transactions = useLiveQuery(() => db.transactions.toArray())
  const fileRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState('')
  const [type, setType] = useState<AccountType>('checking')
  const [balance, setBalance] = useState('')

  if (!accounts || !transactions) return null

  const balances = new Map<number, number>()
  const txCounts = new Map<number, number>()
  for (const a of accounts) balances.set(a.id!, a.startingBalance)
  for (const t of transactions) {
    balances.set(t.accountId, (balances.get(t.accountId) ?? 0) + t.amount)
    txCounts.set(t.accountId, (txCounts.get(t.accountId) ?? 0) + 1)
  }

  const addAccount = async () => {
    const start = parseFloat(balance || '0')
    if (!name.trim() || isNaN(start)) return
    await db.accounts.add({ name: name.trim(), type, startingBalance: start })
    setName('')
    setBalance('')
  }

  const deleteAccount = async (id: number, accountName: string) => {
    const count = txCounts.get(id) ?? 0
    if (!confirm(`Delete "${accountName}" and its ${count} transactions?`)) return
    await db.transaction('rw', [db.accounts, db.transactions], async () => {
      await db.transactions.where('accountId').equals(id).delete()
      await db.accounts.delete(id)
    })
  }

  const handleExport = async () => {
    const json = await exportData()
    const blob = new Blob([json], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `finance-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return
    if (!confirm('Restoring a backup replaces all current data. Continue?')) return
    await importData(await file.text())
  }

  return (
    <>
      <div className="page-header">
        <h1>Accounts</h1>
      </div>

      <div className="card section-gap" style={{ padding: '6px 12px' }}>
        {accounts.length === 0 ? (
          <p className="muted" style={{ padding: 20, textAlign: 'center' }}>
            No accounts yet. Add your checking, savings, and cards below.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th className="num">Transactions</th>
                <th className="num">Balance</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 600 }}>{a.name}</td>
                  <td className="muted">{TYPE_LABELS[a.type]}</td>
                  <td className="num muted">{txCounts.get(a.id!) ?? 0}</td>
                  <td className={`num ${(balances.get(a.id!) ?? 0) >= 0 ? '' : 'amount-neg'}`} style={{ fontWeight: 600 }}>
                    {fmtCents(balances.get(a.id!) ?? 0)}
                  </td>
                  <td className="num">
                    <button className="btn-ghost" onClick={() => deleteAccount(a.id!, a.name)}>
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card section-gap">
        <h2>Add account</h2>
        <div className="form-row">
          <input placeholder="Name, e.g. Chase Checking" value={name} onChange={(e) => setName(e.target.value)} style={{ flex: 1, minWidth: 160 }} />
          <select value={type} onChange={(e) => setType(e.target.value as AccountType)}>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <input placeholder="Current balance" value={balance} onChange={(e) => setBalance(e.target.value)} style={{ width: 140 }} />
          <button className="btn btn-primary btn-sm" onClick={addAccount}>
            Add
          </button>
        </div>
        <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>
          Enter today's balance — imported transactions adjust from there. For credit cards, use a negative balance if you carry one.
        </p>
      </div>

      <div className="card">
        <h2>Data</h2>
        <div className="form-row">
          <button className="btn" onClick={handleExport}>
            Export backup (JSON)
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            Restore backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={(e) => handleImportBackup(e.target.files?.[0])}
          />
          <button className="btn" onClick={() => loadDemoData()}>
            Load demo data
          </button>
          <button
            className="btn btn-danger"
            onClick={() => confirm('Delete ALL data? Export a backup first if you want to keep it.') && clearAllData()}
          >
            Clear all data
          </button>
        </div>
        <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>
          Data lives in this browser's IndexedDB. Export a backup before clearing your browser storage.
        </p>
      </div>
    </>
  )
}
