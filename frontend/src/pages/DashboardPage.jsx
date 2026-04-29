import { useState, useEffect } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import * as api from '../api'

const fmtBRL = v =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v ?? 0)

const LINE_COLORS = [
  '#1A1814', '#C3852A', '#B83228', '#2D7A4F',
  '#5B4E8C', '#1B6B8A', '#8A3A6B', '#7A5A2D',
]

function buildChartData(rawData, days = 30) {
  const dates = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    dates.push(d.toISOString().split('T')[0])
  }

  const products = [...new Set((rawData ?? []).map(r => r.produto))].sort()

  // { "2026-04-22": { "Mega Liso": 50.0, ... } }
  const map = {}
  for (const row of rawData ?? []) {
    if (!map[row.dia]) map[row.dia] = {}
    map[row.dia][row.produto] = (map[row.dia][row.produto] ?? 0) + row.gramas
  }

  const chartData = dates.map(iso => {
    const [, m, d] = iso.split('-')
    const entry = { dia: `${d}/${m}` }
    for (const p of products) entry[p] = map[iso]?.[p] ?? 0
    return entry
  })

  return { chartData, products }
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  const items = payload.filter(p => p.value > 0)
  if (!items.length) return null
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
      padding: '0.65rem 0.9rem',
      fontSize: '0.75rem',
      boxShadow: 'var(--shadow)',
      minWidth: 160,
    }}>
      <div style={{ color: 'var(--text-3)', marginBottom: '0.4rem', fontWeight: 700, letterSpacing: '0.05em' }}>
        {label}
      </div>
      {items.map(p => (
        <div key={p.dataKey} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.2rem' }}>
          <span style={{ color: p.color, fontWeight: 600 }}>
            {p.dataKey.length > 22 ? p.dataKey.slice(0, 22) + '…' : p.dataKey}
          </span>
          <span style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text)' }}>
            {p.value.toFixed(1)}g
          </span>
        </div>
      ))}
    </div>
  )
}

function StatCard({ label, value, sub, warning }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value${warning ? ' warning' : ''}`}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

export default function DashboardPage({ toast }) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [hidden, setHidden]   = useState({})

  useEffect(() => {
    api.getDashboard()
      .then(setData)
      .catch(() => toast('Erro ao carregar dashboard', 'error'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading">Carregando...</div>
  if (!data)   return null

  const { chartData, products } = buildChartData(data.vendasPorProduto, 30)
  const hasVendas = products.length > 0

  const toggleProduct = (produtoName) => {
    setHidden(prev => ({ ...prev, [produtoName]: !prev[produtoName] }))
  }

  const isolateProduct = (produtoName) => {
    // Se só esse está visível, mostra todos. Senão, isola ele.
    const otherHidden = products.filter(p => p !== produtoName).every(p => hidden[p])
    if (otherHidden) {
      setHidden({})
    } else {
      const newHidden = {}
      for (const p of products) newHidden[p] = p !== produtoName
      setHidden(newHidden)
    }
  }

  return (
    <>
      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-count">Visão geral · últimos 30 dias</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Produtos cadastrados" value={data.totalProdutos} />
        <StatCard
          label="Valor em estoque"
          value={fmtBRL(data.valorEstoque)}
          sub="peso × preço/g"
        />
        <StatCard label="Total de vendas" value={data.totalVendas} />
        <StatCard label="Faturamento total" value={fmtBRL(data.faturamento)} />
      </div>

      {data.baixoEstoque > 0 && (
        <div style={{
          background: 'var(--danger-bg)',
          border: '1px solid rgba(184,50,40,.2)',
          borderRadius: 'var(--radius)',
          padding: '0.7rem 1.1rem',
          fontSize: '0.78rem',
          color: 'var(--danger)',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}>
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width={15} height={15} strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
          <strong>{data.baixoEstoque} produto{data.baixoEstoque > 1 ? 's' : ''}</strong>
          &nbsp;com menos de 50g em estoque
        </div>
      )}

      <div className="chart-card">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div>
            <div className="chart-title">Gramas vendidas por produto — últimos 30 dias</div>
            {hasVendas && (
              <div style={{ fontSize: '0.65rem', color: 'var(--text-3)', marginTop: '0.2rem' }}>
                Clique para isolar · duplo clique para mostrar todos
              </div>
            )}
          </div>
          {hasVendas && Object.values(hidden).some(Boolean) && (
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setHidden({})}
            >
              Mostrar todos
            </button>
          )}
        </div>

        {!hasVendas ? (
          <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-3)', fontSize: '0.8rem' }}>
            Nenhuma venda registrada no período
          </div>
        ) : (
          <>
            {/* Legenda customizada com toggle */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
              {products.map((p, i) => {
                const color = LINE_COLORS[i % LINE_COLORS.length]
                const isHidden = !!hidden[p]
                return (
                  <button
                    key={p}
                    onClick={() => isolateProduct(p)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.28rem 0.65rem',
                      border: `1px solid ${isHidden ? 'var(--border)' : color}`,
                      borderRadius: '3px',
                      background: isHidden ? 'transparent' : `${color}12`,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      fontSize: '0.7rem',
                      fontFamily: 'Syne, sans-serif',
                      fontWeight: 600,
                      color: isHidden ? 'var(--text-3)' : color,
                      letterSpacing: '0.03em',
                    }}
                  >
                    <span style={{
                      width: 8, height: 8,
                      borderRadius: '50%',
                      background: isHidden ? 'var(--border-strong)' : color,
                      flexShrink: 0,
                    }} />
                    {p.length > 25 ? p.slice(0, 25) + '…' : p}
                  </button>
                )
              })}
            </div>

            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="dia"
                  tick={{ fontSize: 10, fill: 'var(--text-3)', fontFamily: 'Syne' }}
                  axisLine={false}
                  tickLine={false}
                  interval={4}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: 'var(--text-3)', fontFamily: 'Syne' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={v => `${v}g`}
                  width={40}
                />
                <Tooltip content={<CustomTooltip />} />
                {products.map((p, i) => (
                  <Line
                    key={p}
                    type="monotone"
                    dataKey={p}
                    stroke={LINE_COLORS[i % LINE_COLORS.length]}
                    strokeWidth={hidden[p] ? 0 : 2}
                    dot={false}
                    hide={!!hidden[p]}
                    activeDot={hidden[p] ? false : { r: 4 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </>
        )}
      </div>
    </>
  )
}
