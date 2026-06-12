import Papa from 'papaparse'
import type { Rule, Transaction } from '../types'
import { categorize } from './categorize'

export interface ParseResult {
  transactions: Omit<Transaction, 'id' | 'accountId'>[]
  skipped: number
}

const DATE_HEADERS = ['date', 'transaction date', 'posted date', 'posting date', 'trans date']
const DESC_HEADERS = ['description', 'payee', 'name', 'memo', 'merchant', 'details']
const AMOUNT_HEADERS = ['amount', 'transaction amount']
const DEBIT_HEADERS = ['debit', 'withdrawal', 'withdrawals', 'money out']
const CREDIT_HEADERS = ['credit', 'deposit', 'deposits', 'money in']

function findHeader(headers: string[], candidates: string[]): string | undefined {
  const lower = headers.map((h) => h.toLowerCase().trim())
  for (const c of candidates) {
    const i = lower.indexOf(c)
    if (i !== -1) return headers[i]
  }
  // fall back to partial match
  for (const c of candidates) {
    const i = lower.findIndex((h) => h.includes(c))
    if (i !== -1) return headers[i]
  }
  return undefined
}

function parseDate(raw: string): string | null {
  const s = raw.trim()
  // ISO: 2026-06-10
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  // US: 6/10/2026 or 06-10-26
  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/)
  if (m) {
    const year = m[3].length === 2 ? `20${m[3]}` : m[3]
    return `${year}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`
  }
  const d = new Date(s)
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10)
  return null
}

function parseAmount(raw: string): number | null {
  if (raw == null) return null
  let s = String(raw).trim()
  if (!s) return null
  const negative = /^\(.*\)$/.test(s) || s.startsWith('-')
  s = s.replace(/[()$,\s]/g, '').replace(/^-/, '')
  const n = parseFloat(s)
  if (isNaN(n)) return null
  return negative ? -n : n
}

export function parseCsv(text: string, rules: Rule[], invertSign = false): ParseResult {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
  })
  const headers = parsed.meta.fields ?? []
  const dateCol = findHeader(headers, DATE_HEADERS)
  const descCol = findHeader(headers, DESC_HEADERS)
  const amountCol = findHeader(headers, AMOUNT_HEADERS)
  const debitCol = findHeader(headers, DEBIT_HEADERS)
  const creditCol = findHeader(headers, CREDIT_HEADERS)

  if (!dateCol || !descCol || (!amountCol && !debitCol && !creditCol)) {
    throw new Error(
      `Could not detect columns. Found headers: ${headers.join(', ')}. ` +
        'Need a date, description, and amount (or debit/credit) column.'
    )
  }

  const transactions: ParseResult['transactions'] = []
  let skipped = 0

  for (const row of parsed.data) {
    const date = parseDate(row[dateCol] ?? '')
    const description = (row[descCol] ?? '').trim()
    let amount: number | null = null

    if (amountCol) {
      amount = parseAmount(row[amountCol])
    }
    if (amount == null && (debitCol || creditCol)) {
      const debit = debitCol ? parseAmount(row[debitCol]) : null
      const credit = creditCol ? parseAmount(row[creditCol]) : null
      if (debit != null && debit !== 0) amount = -Math.abs(debit)
      else if (credit != null && credit !== 0) amount = Math.abs(credit)
    }

    if (!date || !description || amount == null) {
      skipped++
      continue
    }
    if (invertSign) amount = -amount
    transactions.push({ date, description, amount, category: categorize(description, amount, rules) })
  }

  return { transactions, skipped }
}
