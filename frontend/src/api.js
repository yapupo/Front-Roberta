const BASE = 'http://localhost:8080'

function getToken() {
  const stored = localStorage.getItem('auth')
  return stored ? JSON.parse(stored).token : null
}

function authHeaders(extra = {}) {
  const token = getToken()
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  }
}

async function handle(res) {
  if (res.status === 401) {
    localStorage.removeItem('auth')
    window.location.reload()
    throw new Error('Sessão expirada')
  }
  if (res.status === 204) return null
  const text = await res.text()
  if (!res.ok) throw new Error(text || `HTTP ${res.status}`)
  return text ? JSON.parse(text) : null
}

const get  = url => fetch(`${BASE}${url}`, { headers: authHeaders() }).then(handle)
const post = (url, data) => fetch(`${BASE}${url}`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(data) }).then(handle)
const put  = (url, data) => fetch(`${BASE}${url}`, { method: 'PUT',  headers: authHeaders(), body: JSON.stringify(data) }).then(handle)
const del  = url => fetch(`${BASE}${url}`, { method: 'DELETE', headers: authHeaders() }).then(handle)

// Auth
export const login  = (email, senha) => post('/auth/login', { email, senha })
export const logout = () => fetch(`${BASE}/auth/logout`, { method: 'POST', headers: authHeaders() }).then(handle)
export const me     = () => get('/auth/me')

// Dashboard
export const getDashboard = () => get('/dashboard')

// Produtos
export const getProdutos    = ()         => get('/produtos')
export const createProduto  = data       => post('/produtos', data)
export const updateProduto  = (id, data) => put(`/produtos/${id}`, data)
export const deleteProduto  = id         => del(`/produtos/${id}`)
export const buscarPorTag   = tag        => get(`/produtos/busca?tag=${encodeURIComponent(tag)}`)

// Vendas
export const getVendas     = () => get('/vendas')
export const realizarVenda = (produtoId, gramas, nomeCliente) => {
  const p = new URLSearchParams({ produtoId, gramas })
  if (nomeCliente) p.append('nomeCliente', nomeCliente)
  return fetch(`${BASE}/vendas?${p}`, { method: 'POST', headers: authHeaders({ 'Content-Type': undefined }) }).then(handle)
}

// Estoque
export const getEstoques   = ()     => get('/estoques')
export const createEstoque = data   => post('/estoques', data)
export const deleteEstoque = id     => del(`/estoques/${id}`)

// Histórico
export const getHistorico  = pid   => get(`/historicos/produto/${pid}`)
