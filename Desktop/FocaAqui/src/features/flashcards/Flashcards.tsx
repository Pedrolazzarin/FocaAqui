import { useState, useEffect } from 'react'
import { db, type Flashcard } from '@/db/schema'
import { useAppStore } from '@/store/appStore'

type Avaliacao = 'errei' | 'dificil' | 'boa' | 'facil'
type Vista = 'dashboard' | 'revisao' | 'criar'

const hoje = new Date().toISOString().split('T')[0]
const hojeTs = new Date().setHours(0, 0, 0, 0)

function calcularProximaRevisao(av: Avaliacao, card: Flashcard): Partial<Flashcard> {
  const intervalos: Record<Avaliacao, number> = { errei: 1, dificil: 3, boa: 7, facil: 15 }
  let novoIntervalo: number
  let novaFacilidade = card.facilidade

  if (av === 'errei') {
    novoIntervalo = 1
    novaFacilidade = Math.max(1.3, card.facilidade - 0.2)
  } else if (av === 'facil') {
    novoIntervalo = Math.round(card.intervalo * card.facilidade)
    novaFacilidade = card.facilidade + 0.15
  } else {
    novoIntervalo = intervalos[av]
  }

  return {
    intervalo: novoIntervalo,
    facilidade: novaFacilidade,
    repeticoes: card.repeticoes + 1,
    ultimaRevisao: Date.now(),
    proximaRevisao: Date.now() + novoIntervalo * 24 * 60 * 60 * 1000,
  }
}

export function Flashcards() {
  const { addXP } = useAppStore()
  const [vista, setVista] = useState<Vista>('dashboard')
  const [decks, setDecks] = useState<{ nome: string; total: number; paraHoje: number; dominados: number }[]>([])
  const [cardsHoje, setCardsHoje] = useState<Flashcard[]>([])
  const [cardIdx, setCardIdx] = useState(0)
  const [virado, setVirado] = useState(false)
  const [novoFrente, setNovoFrente] = useState('')
  const [novoVerso, setNovoVerso] = useState('')
  const [novoDeck, setNovoDeck] = useState('Contabilidade Geral')
  const [totalParaHoje, setTotalParaHoje] = useState(0)

  useEffect(() => { loadDecks() }, [])

  async function loadDecks() {
    const todos = await db.flashcards.toArray()
    const para = todos.filter((c) => c.proximaRevisao <= Date.now())
    setTotalParaHoje(para.length)
    setCardsHoje(para)

    const map = new Map<string, { total: number; paraHoje: number; dominados: number }>()
    todos.forEach((c) => {
      const d = map.get(c.deck) ?? { total: 0, paraHoje: 0, dominados: 0 }
      d.total++
      if (c.proximaRevisao <= Date.now()) d.paraHoje++
      if (c.repeticoes >= 5 && c.facilidade > 2.5) d.dominados++
      map.set(c.deck, d)
    })

    setDecks(Array.from(map.entries()).map(([nome, v]) => ({ nome, ...v })))
  }

  async function avaliar(av: Avaliacao) {
    const card = cardsHoje[cardIdx]
    await db.flashcards.update(card.id, calcularProximaRevisao(av, card))

    const dia = await db.estatisticas.get(hoje)
    if (dia) {
      await db.estatisticas.update(hoje, { flashcards: dia.flashcards + 1, xp: dia.xp + 3 })
    } else {
      await db.estatisticas.add({ data: hoje, minutos: 0, questoes: 0, acertos: 0, flashcards: 1, pomodoros: 0, xp: 3 })
    }
    addXP(3)

    if (cardIdx < cardsHoje.length - 1) {
      setCardIdx((i) => i + 1)
      setVirado(false)
    } else {
      alert('🎉 Revisão concluída! Todos os cards de hoje foram revisados.')
      setVista('dashboard')
      loadDecks()
    }
  }

  async function criarFlashcard() {
    if (!novoFrente.trim() || !novoVerso.trim()) return
    await db.flashcards.add({
      id: `fc_${Date.now()}`,
      deck: novoDeck,
      frente: novoFrente,
      verso: novoVerso,
      tags: [],
      proximaRevisao: Date.now(),
      intervalo: 1,
      facilidade: 2.5,
      repeticoes: 0,
      criadoEm: Date.now(),
    })
    addXP(5)
    setNovoFrente('')
    setNovoVerso('')
    loadDecks()
    alert('Flashcard criado!')
  }

  if (vista === 'revisao') {
    if (cardsHoje.length === 0) {
      return (
        <div className="page fade-in" style={{ textAlign: 'center', paddingTop: 80 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
          <h2>Nenhum card para revisar hoje!</h2>
          <button className="btn btn-primary mt-4" onClick={() => setVista('dashboard')}>Voltar</button>
        </div>
      )
    }

    const card = cardsHoje[cardIdx]
    return (
      <div className="page fade-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setVista('dashboard')}>← Voltar</button>
          <span className="text-secondary text-sm">{cardIdx + 1}/{cardsHoje.length}</span>
        </div>

        <div className="card-flip" onClick={() => setVirado((v) => !v)} style={{ cursor: 'pointer', marginBottom: 20 }}>
          <div className={`card-inner ${virado ? 'flipped' : ''}`}>
            <div className="card-face">
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>FRENTE — {card.deck}</div>
              <p style={{ fontSize: 15, lineHeight: 1.6 }}>{card.frente}</p>
              {!virado && <div className="text-muted text-sm mt-4">Clique para revelar</div>}
            </div>
            <div className="card-face card-back">
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>RESPOSTA</div>
              <p style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{card.verso}</p>
            </div>
          </div>
        </div>

        {virado && (
          <div className="fade-in">
            <div className="text-secondary text-sm" style={{ textAlign: 'center', marginBottom: 12 }}>
              Quão difícil foi lembrar?
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              <BtnAvaliacao label="❌ Errei" sub="+1 dia" onClick={() => avaliar('errei')} cor="#ef4444" />
              <BtnAvaliacao label="😐 Difícil" sub="+3 dias" onClick={() => avaliar('dificil')} cor="#f59e0b" />
              <BtnAvaliacao label="😊 Boa" sub="+7 dias" onClick={() => avaliar('boa')} cor="#60a5fa" />
              <BtnAvaliacao label="✅ Fácil" sub="+15 dias" onClick={() => avaliar('facil')} cor="#4ade80" />
            </div>
          </div>
        )}
      </div>
    )
  }

  if (vista === 'criar') {
    return (
      <div className="page fade-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 className="section-title" style={{ marginBottom: 0 }}>➕ Novo Flashcard</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => setVista('dashboard')}>Cancelar</button>
        </div>
        <div className="card" style={{ maxWidth: 560 }}>
          <div className="mb-3">
            <label className="text-sm text-muted mb-1" style={{ display: 'block' }}>Deck</label>
            <input className="input" value={novoDeck} onChange={(e) => setNovoDeck(e.target.value)} placeholder="Nome do deck" />
          </div>
          <div className="mb-3">
            <label className="text-sm text-muted mb-1" style={{ display: 'block' }}>FRENTE (pergunta)</label>
            <textarea className="input textarea" value={novoFrente} onChange={(e) => setNovoFrente(e.target.value)} placeholder="Digite a pergunta..." />
          </div>
          <div className="mb-4">
            <label className="text-sm text-muted mb-1" style={{ display: 'block' }}>VERSO (resposta)</label>
            <textarea className="input textarea" style={{ minHeight: 120 }} value={novoVerso} onChange={(e) => setNovoVerso(e.target.value)} placeholder="Digite a resposta, fórmulas, exemplos..." />
          </div>
          <button className="btn btn-primary w-full" onClick={criarFlashcard} disabled={!novoFrente.trim() || !novoVerso.trim()}>
            Salvar Flashcard
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="page fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 className="section-title" style={{ marginBottom: 0 }}>🎴 Flashcards</h2>
        <button className="btn btn-secondary btn-sm" onClick={() => setVista('criar')}>+ Criar</button>
      </div>

      {totalParaHoje > 0 && (
        <div className="card mb-4" style={{ borderColor: 'var(--primary)', background: 'rgba(37,99,235,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>📅 {totalParaHoje} cards para revisar hoje</div>
              <div className="text-secondary text-sm mt-1">~{Math.ceil(totalParaHoje * 0.6)} minutos estimados</div>
            </div>
            <button className="btn btn-primary" onClick={() => setVista('revisao')}>🚀 Revisar Agora</button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {decks.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🎴</div>
            <p className="text-secondary">Nenhum flashcard criado ainda.</p>
            <button className="btn btn-primary mt-3" onClick={() => setVista('criar')}>Criar primeiro flashcard</button>
          </div>
        )}
        {decks.map((deck) => (
          <div key={deck.nome} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontWeight: 600 }}>{deck.nome}</span>
              <span className="text-muted text-sm">{deck.total} cards</span>
            </div>
            <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-secondary)' }}>
              <span>📅 Para revisar: <strong style={{ color: deck.paraHoje > 0 ? 'var(--warning)' : 'var(--text-primary)' }}>{deck.paraHoje}</strong></span>
              <span>✅ Dominados: {deck.dominados}</span>
            </div>
            <div className="progress-bar mt-2">
              <div className="progress-fill green" style={{ width: `${deck.total > 0 ? (deck.dominados / deck.total) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function BtnAvaliacao({ label, sub, onClick, cor }: { label: string; sub: string; onClick: () => void; cor: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: 'var(--bg-card)', border: `1px solid ${cor}33`,
        borderRadius: 8, padding: '10px 4px', cursor: 'pointer',
        textAlign: 'center', transition: 'all 0.15s',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = `${cor}15`)}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--bg-card)')}
    >
      <div style={{ fontWeight: 600, fontSize: 13, color: cor }}>{label}</div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>
    </button>
  )
}
