import { useState, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import ToastContainer from './components/Toast'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import ProdutosPage from './pages/ProdutosPage'
import VendasPage from './pages/VendasPage'
import EstoquePage from './pages/EstoquePage'
import * as api from './api'

function loadAuth() {
  try {
    const s = localStorage.getItem('auth')
    return s ? JSON.parse(s) : null
  } catch {
    return null
  }
}

export default function App() {
  const [auth, setAuth]   = useState(loadAuth)
  const [page, setPage]   = useState('dashboard')
  const [toasts, setToasts] = useState([])

  const toast = useCallback((message, type = 'success') => {
    setToasts(prev => [...prev, { id: Date.now(), message, type }])
  }, [])

  const removeToast = useCallback(id => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const handleLogin = useCallback(data => {
    localStorage.setItem('auth', JSON.stringify(data))
    setAuth(data)
    setPage('dashboard')
  }, [])

  const handleLogout = useCallback(async () => {
    try { await api.logout() } catch {}
    localStorage.removeItem('auth')
    setAuth(null)
    setPage('dashboard')
  }, [])

  if (!auth) return <LoginPage onLogin={handleLogin} />

  return (
    <div className="app">
      <Sidebar active={page} role={auth.role} nome={auth.nome} onNavigate={setPage} onLogout={handleLogout} />
      <main className="main">
        {page === 'dashboard' && <DashboardPage role={auth.role} toast={toast} />}
        {page === 'produtos'  && <ProdutosPage  role={auth.role} toast={toast} />}
        {page === 'vendas'    && <VendasPage    role={auth.role} toast={toast} />}
        {page === 'estoque'   && <EstoquePage   role={auth.role} toast={toast} />}
      </main>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
