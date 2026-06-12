import type { Rule } from '../types'

// Built-in fallback keywords, checked after the user's own rules
const DEFAULT_KEYWORDS: [string, string][] = [
  ['payroll', 'Income'],
  ['direct dep', 'Income'],
  ['salary', 'Income'],
  ['interest', 'Income'],
  ['rent', 'Housing'],
  ['mortgage', 'Housing'],
  ['whole foods', 'Groceries'],
  ['trader joe', 'Groceries'],
  ['safeway', 'Groceries'],
  ['kroger', 'Groceries'],
  ['costco', 'Groceries'],
  ['grocery', 'Groceries'],
  ['doordash', 'Dining'],
  ['ubereats', 'Dining'],
  ['grubhub', 'Dining'],
  ['restaurant', 'Dining'],
  ['ramen', 'Dining'],
  ['sushi', 'Dining'],
  ['taqueria', 'Dining'],
  ['pizza', 'Dining'],
  ['cafe', 'Dining'],
  ['coffee', 'Dining'],
  ['starbucks', 'Dining'],
  ['chipotle', 'Dining'],
  ['uber', 'Transport'],
  ['lyft', 'Transport'],
  ['shell', 'Transport'],
  ['chevron', 'Transport'],
  ['gas station', 'Transport'],
  ['parking', 'Transport'],
  ['pg&e', 'Utilities'],
  ['electric', 'Utilities'],
  ['water bill', 'Utilities'],
  ['comcast', 'Utilities'],
  ['xfinity', 'Utilities'],
  ['verizon', 'Utilities'],
  ['t-mobile', 'Utilities'],
  ['netflix', 'Subscriptions'],
  ['spotify', 'Subscriptions'],
  ['hulu', 'Subscriptions'],
  ['youtube premium', 'Subscriptions'],
  ['icloud', 'Subscriptions'],
  ['amazon prime', 'Subscriptions'],
  ['amazon', 'Shopping'],
  ['target', 'Shopping'],
  ['walmart', 'Shopping'],
  ['best buy', 'Shopping'],
  ['pharmacy', 'Health'],
  ['cvs', 'Health'],
  ['walgreens', 'Health'],
  ['dental', 'Health'],
  ['gym', 'Health'],
  ['cinema', 'Entertainment'],
  ['amc', 'Entertainment'],
  ['steam', 'Entertainment'],
  ['ticketmaster', 'Entertainment'],
  ['airline', 'Travel'],
  ['united air', 'Travel'],
  ['delta air', 'Travel'],
  ['airbnb', 'Travel'],
  ['hotel', 'Travel'],
  ['transfer', 'Transfer'],
  ['epay', 'Transfer'],
  ['autopay', 'Transfer'],
  ['card payment', 'Transfer'],
  ['thank you', 'Transfer'], // card payment confirmations
  ['payment received', 'Transfer'],
  ['venmo', 'Transfer'],
  ['zelle', 'Transfer'],
]

export function categorize(description: string, amount: number, rules: Rule[]): string {
  const desc = description.toLowerCase()
  for (const rule of rules) {
    if (rule.match && desc.includes(rule.match.toLowerCase())) return rule.category
  }
  for (const [keyword, category] of DEFAULT_KEYWORDS) {
    if (desc.includes(keyword)) return category
  }
  return amount > 0 ? 'Income' : 'Other'
}
