import Dexie, { type EntityTable } from 'dexie'
import type { Account, Transaction, Budget, Rule } from './types'

export const db = new Dexie('finance') as Dexie & {
  accounts: EntityTable<Account, 'id'>
  transactions: EntityTable<Transaction, 'id'>
  budgets: EntityTable<Budget, 'id'>
  rules: EntityTable<Rule, 'id'>
}

db.version(1).stores({
  accounts: '++id, name, type',
  transactions: '++id, accountId, date, category',
  budgets: '++id, &category',
  rules: '++id, match',
})

export async function exportData(): Promise<string> {
  const [accounts, transactions, budgets, rules] = await Promise.all([
    db.accounts.toArray(),
    db.transactions.toArray(),
    db.budgets.toArray(),
    db.rules.toArray(),
  ])
  return JSON.stringify({ version: 1, accounts, transactions, budgets, rules }, null, 2)
}

export async function importData(json: string): Promise<void> {
  const data = JSON.parse(json)
  await db.transaction('rw', [db.accounts, db.transactions, db.budgets, db.rules], async () => {
    await Promise.all([db.accounts.clear(), db.transactions.clear(), db.budgets.clear(), db.rules.clear()])
    await db.accounts.bulkAdd(data.accounts ?? [])
    await db.transactions.bulkAdd(data.transactions ?? [])
    await db.budgets.bulkAdd(data.budgets ?? [])
    await db.rules.bulkAdd(data.rules ?? [])
  })
}

export async function clearAllData(): Promise<void> {
  await db.transaction('rw', [db.accounts, db.transactions, db.budgets, db.rules], async () => {
    await Promise.all([db.accounts.clear(), db.transactions.clear(), db.budgets.clear(), db.rules.clear()])
  })
}
