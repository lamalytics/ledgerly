import { db } from '../db'
import { categorize } from './categorize'
import { isoDate, today } from './money'

// Seeds ~6 months of plausible activity so the app has something to show
export async function loadDemoData(): Promise<void> {
  const checkingId = (await db.accounts.add({ name: 'Everyday Checking', type: 'checking', startingBalance: 4200 })) as number
  const savingsId = (await db.accounts.add({ name: 'High-Yield Savings', type: 'savings', startingBalance: 18500 })) as number
  const creditId = (await db.accounts.add({ name: 'Sapphire Card', type: 'credit', startingBalance: -640 })) as number
  await db.accounts.add({ name: 'Brokerage', type: 'investment', startingBalance: 32750 })

  const txs: { accountId: number; date: string; description: string; amount: number }[] = []
  const now = new Date()

  const day = (monthsAgo: number, d: number) => isoDate(new Date(now.getFullYear(), now.getMonth() - monthsAgo, d))
  const jitter = (base: number, pct = 0.25) => Math.round(base * (1 + (Math.random() - 0.5) * 2 * pct) * 100) / 100

  for (let m = 5; m >= 0; m--) {
    // income & fixed bills on checking
    txs.push({ accountId: checkingId, date: day(m, 1), description: 'ACME CORP PAYROLL DIRECT DEP', amount: 3450 })
    txs.push({ accountId: checkingId, date: day(m, 15), description: 'ACME CORP PAYROLL DIRECT DEP', amount: 3450 })
    txs.push({ accountId: checkingId, date: day(m, 2), description: 'RENT PAYMENT - OAKWOOD APTS', amount: -2150 })
    txs.push({ accountId: checkingId, date: day(m, 5), description: 'PG&E ELECTRIC', amount: -jitter(95) })
    txs.push({ accountId: checkingId, date: day(m, 8), description: 'XFINITY INTERNET', amount: -75 })
    txs.push({ accountId: checkingId, date: day(m, 12), description: 'T-MOBILE WIRELESS', amount: -68 })
    txs.push({ accountId: checkingId, date: day(m, 16), description: 'TRANSFER TO SAVINGS', amount: -800 })
    txs.push({ accountId: savingsId, date: day(m, 16), description: 'TRANSFER FROM CHECKING', amount: 800 })
    txs.push({ accountId: savingsId, date: day(m, 28), description: 'INTEREST PAYMENT', amount: jitter(62, 0.1) })

    // card payment
    txs.push({ accountId: checkingId, date: day(m, 20), description: 'CHASE CREDIT CRD EPAY', amount: -jitter(1400, 0.2) })
    txs.push({ accountId: creditId, date: day(m, 20), description: 'PAYMENT THANK YOU', amount: jitter(1400, 0.2) })

    // variable spending on the card
    txs.push({ accountId: creditId, date: day(m, 3), description: 'TRADER JOES #112', amount: -jitter(120) })
    txs.push({ accountId: creditId, date: day(m, 10), description: 'WHOLE FOODS MKT', amount: -jitter(95) })
    txs.push({ accountId: creditId, date: day(m, 17), description: 'COSTCO WHOLESALE', amount: -jitter(180) })
    txs.push({ accountId: creditId, date: day(m, 24), description: 'SAFEWAY STORE 1442', amount: -jitter(85) })
    txs.push({ accountId: creditId, date: day(m, 4), description: 'CHIPOTLE ONLINE', amount: -jitter(16) })
    txs.push({ accountId: creditId, date: day(m, 7), description: 'STARBUCKS', amount: -jitter(7) })
    txs.push({ accountId: creditId, date: day(m, 11), description: 'DOORDASH*THAI PALACE', amount: -jitter(38) })
    txs.push({ accountId: creditId, date: day(m, 19), description: 'RAMEN NAGI', amount: -jitter(45) })
    txs.push({ accountId: creditId, date: day(m, 26), description: 'DOORDASH*BURMA LOVE', amount: -jitter(42) })
    txs.push({ accountId: creditId, date: day(m, 6), description: 'UBER TRIP', amount: -jitter(22) })
    txs.push({ accountId: creditId, date: day(m, 14), description: 'SHELL OIL 5742', amount: -jitter(52) })
    txs.push({ accountId: creditId, date: day(m, 22), description: 'LYFT RIDE', amount: -jitter(18) })
    txs.push({ accountId: creditId, date: day(m, 9), description: 'NETFLIX.COM', amount: -15.49 })
    txs.push({ accountId: creditId, date: day(m, 9), description: 'SPOTIFY USA', amount: -11.99 })
    txs.push({ accountId: creditId, date: day(m, 13), description: 'AMAZON.COM*ORDER', amount: -jitter(65, 0.6) })
    txs.push({ accountId: creditId, date: day(m, 21), description: 'TARGET STORE T-2105', amount: -jitter(54) })
    txs.push({ accountId: creditId, date: day(m, 18), description: 'CVS/PHARMACY', amount: -jitter(28) })
    txs.push({ accountId: creditId, date: day(m, 25), description: '24HR FITNESS GYM', amount: -49 })
    if (m % 2 === 0) txs.push({ accountId: creditId, date: day(m, 27), description: 'AMC THEATRES', amount: -jitter(34) })
    if (m === 3) {
      txs.push({ accountId: creditId, date: day(m, 12), description: 'UNITED AIRLINES TKT', amount: -486 })
      txs.push({ accountId: creditId, date: day(m, 13), description: 'AIRBNB HMRSQX', amount: -524 })
    }
  }

  const cutoff = today()
  await db.transactions.bulkAdd(
    txs
      .filter((t) => t.date <= cutoff)
      .map((t) => ({ ...t, category: categorize(t.description, t.amount, []) }))
  )

  await db.budgets.bulkAdd([
    { category: 'Groceries', monthly: 550 },
    { category: 'Dining', monthly: 250 },
    { category: 'Transport', monthly: 150 },
    { category: 'Shopping', monthly: 200 },
    { category: 'Subscriptions', monthly: 40 },
    { category: 'Entertainment', monthly: 75 },
  ])
}
