import { useState } from 'react'
import * as api from '../api'

export default function LoginPage({ onLogin }) {
  const [email, setEmail]     = useState('')
  const [senha, setSenha]     = useState('')
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !senha) { setError('Preencha e-mail e senha.'); return }
    setLoading(true)
    setError('')
    try {
      const data = await api.login(email, senha)
      onLogin(data)
    } catch {
      setError('E-mail ou senha incorretos.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">Open Roberta</div>
        <div className="login-sub">Gestão de Cabelos</div>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">E-mail</label>
            <input
              className="form-input"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Senha</label>
            <input
              className="form-input"
              type="password"
              placeholder="••••••••"
              value={senha}
              onChange={e => setSenha(e.target.value)}
            />
          </div>

          <button
            className="btn btn-primary"
            type="submit"
            disabled={loading}
            style={{ marginTop: '0.5rem', justifyContent: 'center', padding: '0.75rem' }}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '0.68rem', color: 'var(--text-3)', marginTop: '1.5rem' }}>
          admin@openroberta.com · admin123
        </p>
      </div>
    </div>
  )
}
