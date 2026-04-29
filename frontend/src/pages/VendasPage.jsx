import { useState, useEffect, useMemo } from 'react'
import Modal from '../components/Modal'
import * as api from '../api'

const fmt = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
const fmtDate = iso => new Date(iso).toLocaleString('pt-BR', {
  day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit',
})

/** Extract the set of tags present in a single venda (via its itens → produto.tag) */
function vendaTags(venda) {
  const tags = new Set()
  venda.itens?.forEach(i => {
    if (i.produto?.tag) tags.add(i.produto.tag)
  })
  return tags
}

export default function VendasPage({ toast }) {
  const [vendas, setVendas] = useState([])
  const [produtos, setProdutos] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ produtoId: '', gramas: '', nomeCliente: '' })
  const [saving, setSaving] = useState(false)
  const [activeTag, setActiveTag] = useState(null) // null = show all

  const load = async () => {
    try {
      const [v, p] = await Promise.all([api.getVendas(), api.getProdutos()])
      setVendas(v)
      setProdutos(p)
    } catch {
      toast('Erro ao carregar dados', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  /* ── Derive unique tags & tag counts from vendas ── */
  const { allTags, tagCounts } = useMemo(() => {
    const counts = {}
    vendas.forEach(v => {
      vendaTags(v).forEach(t => { counts[t] = (counts[t] || 0) + 1 })
    })
    return {
      allTags: Object.keys(counts).sort((a, b) => a.localeCompare(b, 'pt-BR')),
      tagCounts: counts,
    }
  }, [vendas])

  /* ── Filtered vendas ── */
  const filteredVendas = useMemo(() => {
    if (!activeTag) return vendas
    return vendas.filter(v => vendaTags(v).has(activeTag))
  }, [vendas, activeTag])

  /* ── Summary of filtered selection ── */
  const filteredTotal = useMemo(
    () => filteredVendas.reduce((sum, v) => sum + Number(v.valorTotal || 0), 0),
    [filteredVendas],
  )

  const selectedProduto = produtos.find(p => p.id === Number(form.produtoId))
  const totalPreview = selectedProduto && form.gramas
    ? Number(form.gramas) * Number(selectedProduto.valor)
    : null

  const gramasValidas = !form.gramas
    || !selectedProduto
    || Number(form.gramas) <= selectedProduto.pesoAtual

  const handleVenda = async () => {
    if (!form.produtoId || !form.gramas) return toast('Selecione produto e informe as gramas', 'error')
    if (!gramasValidas) return toast('Gramas excedem o estoque disponível', 'error')
    setSaving(true)
    try {
      await api.realizarVenda(Number(form.produtoId), Number(form.gramas), form.nomeCliente || null)
      toast('Venda registrada com sucesso')
      setShowModal(false)
      setForm({ produtoId: '', gramas: '', nomeCliente: '' })
      load()
    } catch (err) {
      toast(err.message || 'Erro ao realizar venda', 'error')
    } finally {
      setSaving(false)
    }
  }

  const f = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }))

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Vendas <span>Realizadas</span></h1>
          <p className="page-count">{vendas.length} vendas registradas</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width={13} height={13} strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Registrar Venda
        </button>
      </div>

      {/* ── Tag Filter Bar ── */}
      {!loading && allTags.length > 0 && (
        <div className="tag-filter-bar" id="vendas-tag-filter">
          <div className="tag-filter-header">
            <svg className="tag-filter-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" width={14} height={14} strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            <span className="tag-filter-label">Filtrar por tag</span>
          </div>
          <div className="tag-filter-pills">
            <button
              className={`tag-pill${activeTag === null ? ' tag-pill--active' : ''}`}
              onClick={() => setActiveTag(null)}
            >
              Todas
              <span className="tag-pill-count">{vendas.length}</span>
            </button>
            {allTags.map(tag => (
              <button
                key={tag}
                className={`tag-pill${activeTag === tag ? ' tag-pill--active' : ''}`}
                onClick={() => setActiveTag(prev => prev === tag ? null : tag)}
              >
                {tag}
                <span className="tag-pill-count">{tagCounts[tag]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Filter Summary ── */}
      {activeTag && (
        <div className="filter-summary" id="vendas-filter-summary">
          <div className="filter-summary-left">
            <span className="filter-summary-tag">{activeTag}</span>
            <span className="filter-summary-text">
              {filteredVendas.length} venda{filteredVendas.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="filter-summary-right">
            <span className="filter-summary-total-label">Total</span>
            <span className="filter-summary-total-value">{fmt(filteredTotal)}</span>
          </div>
          <button className="filter-summary-clear" onClick={() => setActiveTag(null)} title="Limpar filtro">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width={12} height={12} strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {loading ? (
        <div className="loading">Carregando...</div>
      ) : filteredVendas.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">{activeTag ? 'Nenhuma venda com essa tag' : 'Nenhuma venda'}</p>
          <p className="empty-sub">
            {activeTag
              ? `Não há vendas associadas à tag "${activeTag}"`
              : 'As vendas realizadas aparecerão aqui'}
          </p>
          {activeTag && (
            <button className="btn btn-outline" style={{ marginTop: '1rem' }} onClick={() => setActiveTag(null)}>
              Limpar filtro
            </button>
          )}
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Cliente</th>
                <th>Produto / Gramas</th>
                <th>Tags</th>
                <th>Data</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {[...filteredVendas].reverse().map(v => {
                const tags = [...vendaTags(v)]
                return (
                  <tr key={v.id}>
                    <td className="mono" style={{ color: 'var(--text-3)' }}>{v.id}</td>
                    <td className="primary">
                      {v.nomeCliente || <span className="muted">—</span>}
                    </td>
                    <td>
                      {v.itens?.length ? (
                        <div className="inline-items">
                          {v.itens.map(i => (
                            <span key={i.id} className="inline-item">
                              {i.produto?.nome} <span style={{ color: 'var(--text-3)' }}>({i.quantidade}g)</span>
                            </span>
                          ))}
                        </div>
                      ) : <span className="muted">—</span>}
                    </td>
                    <td>
                      {tags.length > 0 ? (
                        <div className="cell-tags">
                          {tags.map(t => (
                            <span
                              key={t}
                              className={`tag-badge tag-badge--clickable${activeTag === t ? ' tag-badge--active' : ''}`}
                              onClick={() => setActiveTag(prev => prev === t ? null : t)}
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      ) : <span className="muted">—</span>}
                    </td>
                    <td>{fmtDate(v.data)}</td>
                    <td className="gold">{fmt(v.valorTotal)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <Modal
          title="Registrar Venda"
          onClose={() => setShowModal(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleVenda} disabled={saving}>
                {saving ? 'Salvando...' : 'Confirmar Venda'}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Produto *</label>
            <select className="form-select" value={form.produtoId}
              onChange={e => setForm(p => ({ ...p, produtoId: e.target.value, gramas: '' }))}>
              <option value="">Selecione um produto...</option>
              {produtos.filter(p => (p.pesoAtual ?? 0) > 0).map(p => (
                <option key={p.id} value={p.id}>
                  {p.nome} — {p.pesoAtual?.toFixed(1)}g disponíveis
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              Gramas *
              {selectedProduto && (
                <span className="optional">máx {selectedProduto.pesoAtual?.toFixed(1)}g</span>
              )}
            </label>
            <input
              className={`form-input mono${!gramasValidas ? ' form-input--error' : ''}`}
              type="number" step="0.1" min="0.1"
              max={selectedProduto?.pesoAtual}
              placeholder="50.0"
              value={form.gramas}
              onChange={f('gramas')}
              style={!gramasValidas ? { borderColor: 'var(--danger)' } : {}}
            />
            {!gramasValidas && (
              <span className="form-hint" style={{ color: 'var(--danger)' }}>
                Gramas excedem o estoque disponível ({selectedProduto?.pesoAtual?.toFixed(1)}g)
              </span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">
              Nome do Cliente <span className="optional">(opcional)</span>
            </label>
            <input className="form-input" placeholder="Ex: Maria Oliveira"
              value={form.nomeCliente} onChange={f('nomeCliente')} />
          </div>

          {totalPreview != null && gramasValidas && (
            <div className="venda-preview">
              <span className="venda-preview-label">Total da venda</span>
              <span className="venda-preview-total">{fmt(totalPreview)}</span>
            </div>
          )}
        </Modal>
      )}
    </>
  )
}
