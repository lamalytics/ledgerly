export interface CategoryDef {
  name: string
  color: string
  emoji: string
}

export const CATEGORIES: CategoryDef[] = [
  { name: 'Income', color: '#16a34a', emoji: '💰' },
  { name: 'Housing', color: '#7c3aed', emoji: '🏠' },
  { name: 'Groceries', color: '#0891b2', emoji: '🛒' },
  { name: 'Dining', color: '#ea580c', emoji: '🍜' },
  { name: 'Transport', color: '#2563eb', emoji: '🚗' },
  { name: 'Utilities', color: '#ca8a04', emoji: '💡' },
  { name: 'Subscriptions', color: '#db2777', emoji: '📺' },
  { name: 'Shopping', color: '#9333ea', emoji: '🛍️' },
  { name: 'Health', color: '#dc2626', emoji: '🩺' },
  { name: 'Entertainment', color: '#0d9488', emoji: '🎟️' },
  { name: 'Travel', color: '#4f46e5', emoji: '✈️' },
  { name: 'Transfer', color: '#64748b', emoji: '🔁' },
  { name: 'Other', color: '#94a3b8', emoji: '📦' },
]

const byName = new Map(CATEGORIES.map((c) => [c.name, c]))

export function categoryColor(name: string): string {
  return byName.get(name)?.color ?? '#94a3b8'
}

export function categoryEmoji(name: string): string {
  return byName.get(name)?.emoji ?? '📦'
}

// Categories that count as spending (excludes income and account-to-account moves)
export function isSpending(category: string): boolean {
  return category !== 'Income' && category !== 'Transfer'
}
