import { useState, useEffect } from 'react'
import Modal from '../components/Modal'
import * as api from '../api'

const EMPTY = { nome: '', cor: '', tamanhoCm: '', pesoAtual: '', valor: '', tag: '' }

const COLOR_MAP = {
  loiro: '#D4AA70', castanho: '#6B4226', preto: '#2C2020',
  ruivo: '#A0522D', cinza: '#888888', grisalho: '#999999',
}

function colorFromName(cor) {
  if (!cor) return '#8A7060'
  const lower = cor.toLowerCase()
  for (const [key, val] of Object.entries(COLOR_MAP)) {
    if (lower.includes(key)) return val
  }
  return '#8A7060'
}

const fmtBRL = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
const fmtDate = iso => new Date(iso).toLocaleString('pt-BR', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

function ProductCard({ produto, isAdmin, onEdit, onDelete, onHistory, onVender }) {
  const pct   = Math.min((produto.pesoAtual || 0) / 300 * 100, 100)
  const isLow = (produto.pesoAtual || 0) < 50

  return (
    <div className="product-card">
      <div className="product-card-top">
        <div className="product-name">{produto.nome}</div>
        {isAdmin && (
          <div className="product-actions">
            <button className="btn btn-outline btn-icon btn-sm" title="Editar"
              onClick={() => onEdit(produto)}>
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width={12} height={12} strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
              </svg>
            </button>
            <button className="btn btn-danger btn-icon btn-sm" title="Deletar"
              onClick={() => onDelete(produto)}>
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width={12} height={12} strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <div className="product-meta">
        {produto.cor && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <span className="color-dot" style={{ background: colorFromName(produto.cor) }} />
            {produto.cor}
          </span>
        )}
        {produto.tamanhoCm && <span>{produto.tamanhoCm}cm</span>}
      </div>

      {produto.pesoAtual != null && (
        <div className="weight-section">
          <div className="weight-label">
            <span className={`weight-value${isLow ? ' low' : ''}`}>
              {produto.pesoAtual.toFixed(1)}g
            </span>
            <span className="weight-unit">disponível</span>
          </div>
          <div className="weight-track">
            <div className={`weight-fill${isLow ? ' low' : ''}`} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      <div className="product-footer">
        <div className="product-price">
          <strong>{fmtBRL(produto.valor)}</strong>
          <span style={{ color: 'var(--text-3)' }}>/g</span>
        </div>
        {produto.tag && <span className="tag-badge">{produto.tag}</span>}
      </div>

      <div className="product-card-actions-row">
        <button
          className="btn btn-primary btn-sm"
          style={{ flex: 1, justifyContent: 'center' }}
          disabled={!produto.pesoAtual || produto.pesoAtual <= 0}
          onClick={() => onVender(produto)}
        >
          Registrar venda
        </button>
        <button
          className="btn btn-outline btn-sm"
          onClick={() => onHistory(produto)}
        >
          Histórico
        </button>
      </div>
    </div>
  )
}

export default function ProdutosPage({ role, toast }) {
  const isAdmin = role === 'ADMIN'

  const [produtos, setProdutos]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [modal, setModal]         = useState(null)
  const [selected, setSelected]   = useState(null)
  const [form, setForm]           = useState(EMPTY)
  const [historico, setHistorico] = useState([])
  const [histLoading, setHistLoading] = useState(false)
  const [search, setSearch]       = useState('')

  // State for quick-sell modal (opened from card)
  const [vendaModal, setVendaModal]   = useState(false)
  const [vendaProduto, setVendaProduto] = useState(null)
  const [vendaForm, setVendaForm]     = useState({ gramas: '', nomeCliente: '' })
  const [vendaSaving, setVendaSaving] = useState(false)

  const load = () =>
    api.getProdutos()
      .then(setProdutos)
      .catch(() => toast('Erro ao carregar produtos', 'error'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const handleSearch = e => {
    const v = e.target.value
    setSearch(v)
    if (!v.trim()) { load(); return }
    api.buscarPorTag(v).then(setProdutos).catch(() => {})
  }

  const openAdd  = () => { setSelected(null); setForm(EMPTY); setModal('form') }
  const openEdit = p => {
    setSelected(p)
    setForm({
      nome: p.nome || '', cor: p.cor || '',
      tamanhoCm: p.tamanhoCm ?? '', pesoAtual: p.pesoAtual ?? '',
      valor: p.valor || '', tag: p.tag || '',
    })
    setModal('form')
  }

  const openHistory = p => {
    setSelected(p); setHistorico([]); setHistLoading(true); setModal('history')
    api.getHistorico(p.id)
      .then(setHistorico)
      .catch(() => toast('Erro ao carregar histórico', 'error'))
      .finally(() => setHistLoading(false))
  }

  const openVender = p => {
    setVendaProduto(p)
    setVendaForm({ gramas: '', nomeCliente: '' })
    setVendaModal(true)
  }

  const handleDelete = async p => {
    if (!confirm(`Remover "${p.nome}"?`)) return
    api.deleteProduto(p.id)
      .then(() => { toast('Produto removido'); load() })
      .catch(() => toast('Erro ao remover produto', 'error'))
  }

  const handleSubmit = async () => {
    if (!form.nome || !form.valor) return toast('Nome e valor são obrigatórios', 'error')
    const data = {
      nome: form.nome, cor: form.cor || null,
      tamanhoCm: form.tamanhoCm !== '' ? Number(form.tamanhoCm) : null,
      pesoAtual:  form.pesoAtual !== '' ? Number(form.pesoAtual) : null,
      valor: Number(form.valor), tag: form.tag || null,
    }
    try {
      selected ? await api.updateProduto(selected.id, data) : await api.createProduto(data)
      toast(selected ? 'Produto atualizado' : 'Produto criado')
      setModal(null); load()
    } catch (err) {
      toast(err.message || 'Erro ao salvar', 'error')
    }
  }

  const handleVendaRapida = async () => {
    if (!vendaForm.gramas) return toast('Informe as gramas', 'error')
    const gramas = Number(vendaForm.gramas)
    if (gramas > vendaProduto.pesoAtual) return toast('Gramas excedem o estoque', 'error')
    setVendaSaving(true)
    try {
      await api.realizarVenda(vendaProduto.id, gramas, vendaForm.nomeCliente || null)
      toast('Venda registrada')
      setVendaModal(false); load()
    } catch (err) {
      toast(err.message || 'Erro ao registrar venda', 'error')
    } finally {
      setVendaSaving(false)
    }
  }

  const fmtBRLlocal = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
  const totalVenda = vendaProduto && vendaForm.gramas
    ? Number(vendaForm.gramas) * Number(vendaProduto.valor)
    : null

  const f = key => e => setForm(p => ({ ...p, [key]: e.target.value }))
  const fv = key => e => setVendaForm(p => ({ ...p, [key]: e.target.value }))

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Produtos <em>Capilares</em></h1>
          <p className="page-count">{produtos.length} itens cadastrados</p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={openAdd}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width={13} height={13} strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Novo Produto
          </button>
        )}
      </div>

      <div className="search-bar">
        <div className="search-wrap">
          <svg className="search-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" width={13} height={13} strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input className="search-input" placeholder="Filtrar por tag..." value={search} onChange={handleSearch} />
        </div>
      </div>

      {loading ? (
        <div className="loading">Carregando...</div>
      ) : produtos.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">Nenhum produto</p>
          <p className="empty-sub">Adicione o primeiro produto para começar</p>
        </div>
      ) : (
        <div className="products-grid">
          {produtos.map(p => (
            <ProductCard key={p.id} produto={p} isAdmin={isAdmin}
              onEdit={openEdit} onDelete={handleDelete}
              onHistory={openHistory} onVender={openVender}
            />
          ))}
        </div>
      )}

      {/* Form modal (admin only) */}
      {modal === 'form' && (
        <Modal
          title={selected ? 'Editar Produto' : 'Novo Produto'}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setModal(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleSubmit}>
                {selected ? 'Salvar' : 'Criar Produto'}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Nome *</label>
            <input className="form-input" value={form.nome} onChange={f('nome')} placeholder="Ex: Mega Liso Loiro Platinado" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Cor</label>
              <input className="form-input" value={form.cor} onChange={f('cor')} placeholder="Ex: Loiro Mel" />
            </div>
            <div className="form-group">
              <label className="form-label">Tamanho (cm)</label>
              <input className="form-input mono" type="number" value={form.tamanhoCm} onChange={f('tamanhoCm')} placeholder="60" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Peso inicial (g)</label>
              <input className="form-input mono" type="number" step="0.1" value={form.pesoAtual} onChange={f('pesoAtual')} placeholder="100.0" />
            </div>
            <div className="form-group">
              <label className="form-label">Valor (R$/g) *</label>
              <input className="form-input mono" type="number" step="0.01" value={form.valor} onChange={f('valor')} placeholder="4.50" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Tag</label>
            <input className="form-input" value={form.tag} onChange={f('tag')} placeholder="Ex: liso, ondulado, cacheado" />
          </div>
        </Modal>
      )}

      {/* History modal */}
      {modal === 'history' && selected && (
        <Modal title={`Histórico — ${selected.nome}`} onClose={() => setModal(null)}>
          {histLoading ? (
            <div className="loading" style={{ padding: '2rem 0' }}>Carregando...</div>
          ) : historico.length === 0 ? (
            <p className="history-empty">Nenhuma alteração de peso registrada.</p>
          ) : historico.map(h => {
            const delta = ((h.pesoNovo ?? 0) - (h.pesoAnterior ?? 0)).toFixed(1)
            return (
              <div key={h.id} className="history-item">
                <div className="history-flow">
                  <span className="hist-from">{h.pesoAnterior?.toFixed(1) ?? '—'}g</span>
                  <span className="hist-arrow">→</span>
                  <span className="hist-to">{h.pesoNovo?.toFixed(1) ?? '—'}g</span>
                </div>
                <span className={`history-delta ${Number(delta) >= 0 ? 'delta-pos' : 'delta-neg'}`}>
                  {Number(delta) >= 0 ? '+' : ''}{delta}g
                </span>
                <span className="history-date">{fmtDate(h.dataAlteracao)}</span>
              </div>
            )
          })}
        </Modal>
      )}

      {/* Quick-sell modal */}
      {vendaModal && vendaProduto && (
        <Modal
          title={`Vender — ${vendaProduto.nome}`}
          onClose={() => setVendaModal(false)}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setVendaModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleVendaRapida} disabled={vendaSaving}>
                {vendaSaving ? 'Salvando...' : 'Confirmar Venda'}
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">
              Gramas *
              <span className="optional">máx {vendaProduto.pesoAtual?.toFixed(1)}g</span>
            </label>
            <input
              className="form-input mono"
              type="number" step="0.1" min="0.1"
              max={vendaProduto.pesoAtual}
              placeholder="50.0"
              value={vendaForm.gramas}
              onChange={fv('gramas')}
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              Nome do Cliente <span className="optional">(opcional)</span>
            </label>
            <input className="form-input" placeholder="Ex: Maria Oliveira"
              value={vendaForm.nomeCliente} onChange={fv('nomeCliente')} />
          </div>
          {totalVenda != null && (
            <div className="venda-preview">
              <span className="venda-preview-label">Total</span>
              <span className="venda-preview-total">{fmtBRLlocal(totalVenda)}</span>
            </div>
          )}
        </Modal>
      )}
    </>
  )
}
