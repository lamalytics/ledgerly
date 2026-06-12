export type AccountType = 'checking' | 'savings' | 'credit' | 'investment' | 'cash' | 'loan'

export interface Account {
  id?: number
  name: string
  type: AccountType
  startingBalance: number
}

export interface Transaction {
  id?: number
  accountId: number
  date: string // YYYY-MM-DD
  description: string
  amount: number // positive = inflow, negative = outflow
  category: string
}

export interface Budget {
  id?: number
  category: string
  monthly: number
}

export interface Rule {
  id?: number
  match: string // case-insensitive substring of description
  category: string
}
