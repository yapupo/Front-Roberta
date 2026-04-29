import { useState, useEffect } from 'react'
import Modal from '../components/Modal'
import * as api from '../api'

export default function EstoquePage({ toast }) {
  const [estoques, setEstoques] = useState([])
  const [produtos, setProdutos] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ produtoId: '', quantidade: '', local: '' })

  const load = () =>
    Promise.all([api.getEstoques(), api.getProdutos()])
      .then(([e, p]) => { setEstoques(e); setProdutos(p) })
      .catch(() => toast('Erro ao carregar estoque', 'error'))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const handleCreate = async () => {
    if (!form.produtoId || !form.quantidade) return toast('Produto e quantidade são obrigatórios', 'error')
    try {
      await api.createEstoque({
        produto: { id: Number(form.produtoId) },
        quantidade: Number(form.quantidade),
        local: form.local || null,
      })
      toast('Entrada criada')
      setShowModal(false)
      setForm({ produtoId: '', quantidade: '', local: '' })
      load()
    } catch {
      toast('Erro ao criar entrada', 'error')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Remover esta entrada de estoque?')) return
    api.deleteEstoque(id)
      .then(() => { toast('Entrada removida'); load() })
      .catch(() => toast('Erro ao remover', 'error'))
  }

  const f = key => e => setForm(prev => ({ ...prev, [key]: e.target.value }))

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Estoque <span>Local</span></h1>
          <p className="page-count">{estoques.length} entradas cadastradas</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width={13} height={13} strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nova Entrada
        </button>
      </div>

      {loading ? (
        <div className="loading">Carregando...</div>
      ) : estoques.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">Estoque vazio</p>
          <p className="empty-sub">Adicione entradas para controle por localização</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Quantidade</th>
                <th>Local</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {estoques.map(e => (
                <tr key={e.id}>
                  <td className="primary">{e.produto?.nome || '—'}</td>
                  <td className="gold">{e.quantidade?.toFixed(1)}g</td>
                  <td>{e.local || <span style={{ color: 'var(--text-3)', fontStyle: 'italic' }}>—</span>}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(e.id)}>
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <Modal
          title="Nova Entrada de Estoque"
          onClose={() => setShowModal(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleCreate}>Criar Entrada</button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Produto *</label>
            <select className="form-select" value={form.produtoId} onChange={f('produtoId')}>
              <option value="">Selecione...</option>
              {produtos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Quantidade (g) *</label>
              <input className="form-input mono" type="number" step="0.1" placeholder="100.0"
                value={form.quantidade} onChange={f('quantidade')} />
            </div>
            <div className="form-group">
              <label className="form-label">Local <span className="optional">(opcional)</span></label>
              <input className="form-input" placeholder="Ex: Armário A"
                value={form.local} onChange={f('local')} />
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
