import { useState } from 'react'
import Dashboard from './components/Dashboard'
import Transactions from './components/Transactions'
import Budgets from './components/Budgets'
import Accounts from './components/Accounts'
import ImportModal from './components/ImportModal'

type Page = 'dashboard' | 'transactions' | 'budgets' | 'accounts'

const NAV: { page: Page; label: string; icon: string }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: '📊' },
  { page: 'transactions', label: 'Transactions', icon: '🧾' },
  { page: 'budgets', label: 'Budgets', icon: '🎯' },
  { page: 'accounts', label: 'Accounts', icon: '🏦' },
]

export default function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [showImport, setShowImport] = useState(false)

  return (
    <>
      <nav className="sidebar">
        <div className="logo">🪙 Ledgerly</div>
        {NAV.map((item) => (
          <button key={item.page} className={page === item.page ? 'active' : ''} onClick={() => setPage(item.page)}>
            <span>{item.icon}</span> {item.label}
          </button>
        ))}
        <div className="spacer" />
        <div className="local-note">All data stays on this device. Nothing is uploaded anywhere.</div>
      </nav>

      <main className="main">
        {page === 'dashboard' && <Dashboard onImport={() => setShowImport(true)} />}
        {page === 'transactions' && <Transactions onImport={() => setShowImport(true)} />}
        {page === 'budgets' && <Budgets />}
        {page === 'accounts' && <Accounts />}
      </main>

      {showImport && <ImportModal onClose={() => setShowImport(false)} />}
    </>
  )
}
