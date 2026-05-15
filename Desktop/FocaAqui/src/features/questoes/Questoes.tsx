import { useEffect, useState, useRef } from 'react'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { db, type Questao } from '@/db/schema'
import { useAppStore } from '@/store/appStore'

type Modo = 'praticar' | 'banco'
type Fase = 'respondendo' | 'explicando' | 'avaliando' | 'resultado'

interface Avaliacao {
  pontuacao: number
  nivel: 'dominou' | 'parcial' | 'chute'
  conceitosAcertados: string[]
  conceitosFaltantes: string[]
  feedback: string
  sugestao: string
}

const hoje = new Date().toISOString().split('T')[0]

export function Questoes() {
  const { apiKey, geminiModel, addXP, filtroSessao, setFiltroSessao } = useAppStore()
  const [modo, setModo] = useState<Modo>('praticar')
  const [questoes, setQuestoes] = useState<Questao[]>([])
  const [todasQuestoes, setTodasQuestoes] = useState<Questao[]>([])
  const [idx, setIdx] = useState(0)
  const [fase, setFase] = useState<Fase>('respondendo')
  const [selecionada, setSelecionada] = useState<string | null>(null)
  const [explicacao, setExplicacao] = useState('')
  const [avaliacao, setAvaliacao] = useState<Avaliacao | null>(null)
  const [avaliacaoTexto, setAvaliacaoTexto] = useState('')
  const [avaliandoStream, setAvaliandoStream] = useState(false)
  const [filtroMateria, setFiltroMateria] = useState(() => filtroSessao ?? 'Todas')
  const [materias, setMaterias] = useState<string[]>([])
  const [bancoBusca, setBancoBusca] = useState('')
  const [bancoFiltroMateria, setBancoFiltroMateria] = useState('Todas')
  const [bancoFiltroDif, setBancoFiltroDif] = useState('Todas')
  const [expandido, setExpandido] = useState<string | null>(null)
  const streamRef = useRef(false)

  useEffect(() => {
    if (filtroSessao) setFiltroSessao(null)
  }, [])

  useEffect(() => {
    loadQuestoes()
  }, [filtroMateria])

  useEffect(() => {
    loadTodasQuestoes()
  }, [modo])

  async function loadQuestoes() {
    let q = await db.questoes.toArray()
    if (filtroMateria !== 'Todas') q = q.filter((x) => x.materia === filtroMateria)
    q.sort(() => Math.random() - 0.5)
    setQuestoes(q)
    setIdx(0)
    resetRodada()
    const ms = [...new Set(q.map((x) => x.materia))]
    setMaterias(ms)
  }

  async function loadTodasQuestoes() {
    const q = await db.questoes.toArray()
    setTodasQuestoes(q)
  }

  async function excluirQuestao(id: string) {
    await db.questoes.delete(id)
    setTodasQuestoes((prev) => prev.filter((q) => q.id !== id))
    setExpandido(null)
  }

  function resetRodada() {
    setFase('respondendo')
    setSelecionada(null)
    setExplicacao('')
    setAvaliacao(null)
    setAvaliacaoTexto('')
  }

  const bancoBuscaLower = bancoBusca.toLowerCase()
  const questoesFiltradas = todasQuestoes.filter((q) => {
    const matchMateria = bancoFiltroMateria === 'Todas' || q.materia === bancoFiltroMateria
    const matchDif = bancoFiltroDif === 'Todas' || q.dificuldade === bancoFiltroDif
    const matchBusca = !bancoBusca || q.enunciado.toLowerCase().includes(bancoBuscaLower) || q.materia.toLowerCase().includes(bancoBuscaLower) || q.topico.toLowerCase().includes(bancoBuscaLower)
    return matchMateria && matchDif && matchBusca
  })

  const materiasbanco = [...new Set(todasQuestoes.map((q) => q.materia))]

  if (modo === 'banco') {
    return (
      <div className="page fade-in">
        {/* Toggle */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setModo('praticar')}>← Praticar</button>
          <span style={{ fontWeight: 700, fontSize: 15, alignSelf: 'center' }}>
            Banco de Questões
            <span className="text-secondary text-sm" style={{ marginLeft: 8 }}>
              {questoesFiltradas.length} de {todasQuestoes.length} questões
            </span>
          </span>
        </div>

        {/* Filtros */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 200, maxWidth: 340 }}
            placeholder="Buscar por enunciado, matéria, tópico..."
            value={bancoBusca}
            onChange={(e) => setBancoBusca(e.target.value)}
          />
          <select
            className="input"
            style={{ width: 'auto' }}
            value={bancoFiltroMateria}
            onChange={(e) => setBancoFiltroMateria(e.target.value)}
          >
            <option>Todas</option>
            {materiasbanco.map((m) => <option key={m}>{m}</option>)}
          </select>
          <select
            className="input"
            style={{ width: 'auto' }}
            value={bancoFiltroDif}
            onChange={(e) => setBancoFiltroDif(e.target.value)}
          >
            <option>Todas</option>
            <option>Fácil</option>
            <option>Média</option>
            <option>Difícil</option>
          </select>
        </div>

        {/* Lista */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {questoesFiltradas.length === 0 && (
            <div style={{ textAlign: 'center', padding: 40, opacity: 0.5 }}>Nenhuma questão encontrada.</div>
          )}
          {questoesFiltradas.map((q) => {
            const taxa = q.tentativas > 0 ? Math.round((q.acertos / q.tentativas) * 100) : null
            const aberta = expandido === q.id
            return (
              <div key={q.id} className="card" style={{ cursor: 'pointer', padding: '12px 14px' }} onClick={() => setExpandido(aberta ? null : q.id)}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, lineHeight: 1.5, marginBottom: 8 }}>
                      {aberta ? q.enunciado : q.enunciado.length > 120 ? q.enunciado.slice(0, 120) + '…' : q.enunciado}
                    </p>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="badge badge-blue">{q.materia}</span>
                      <span className="badge badge-yellow">{q.banca} {q.ano}</span>
                      <span className={`badge ${q.dificuldade === 'Fácil' ? 'badge-green' : q.dificuldade === 'Difícil' ? 'badge-red' : 'badge-yellow'}`}>{q.dificuldade}</span>
                      {taxa !== null && (
                        <span className={`badge ${taxa >= 70 ? 'badge-green' : taxa >= 40 ? 'badge-yellow' : 'badge-red'}`}>
                          {taxa}% ({q.tentativas} tent.)
                        </span>
                      )}
                    </div>
                  </div>
                  <span style={{ fontSize: 18, opacity: 0.4, flexShrink: 0 }}>{aberta ? '▲' : '▼'}</span>
                </div>

                {aberta && (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }} onClick={(e) => e.stopPropagation()}>
                    <div style={{ marginBottom: 8 }}>
                      {q.alternativas.map((alt) => (
                        <div key={alt} style={{ fontSize: 12, padding: '3px 0', color: alt.charAt(0) === q.gabarito ? 'var(--success)' : 'var(--text-secondary)' }}>
                          {alt.charAt(0) === q.gabarito ? '✓ ' : '   '}{alt}
                        </div>
                      ))}
                    </div>
                    <p className="text-sm text-secondary" style={{ lineHeight: 1.5, marginBottom: 12 }}>{q.explicacao}</p>
                    <button
                      className="btn btn-sm"
                      style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.3)' }}
                      onClick={() => { if (confirm('Excluir esta questão?')) excluirQuestao(q.id) }}
                    >
                      🗑 Excluir
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const questao = questoes[idx]
  if (!questao) {
    return (
      <div className="page fade-in" style={{ textAlign: 'center', paddingTop: 80 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>📝</div>
        <h2>Nenhuma questão encontrada</h2>
        <p className="text-secondary mt-2">Adicione questões pelo Chat Coach</p>
      </div>
    )
  }

  async function confirmarResposta() {
    if (!selecionada) return
    const acertou = selecionada === questao.gabarito

    // Atualiza no DB
    await db.questoes.update(questao.id, {
      tentativas: questao.tentativas + 1,
      acertos: acertou ? questao.acertos + 1 : questao.acertos,
      ultimaTentativa: Date.now(),
    })

    // Stats do dia
    const diaAtual = await db.estatisticas.get(hoje)
    if (diaAtual) {
      await db.estatisticas.update(hoje, {
        questoes: diaAtual.questoes + 1,
        acertos: acertou ? diaAtual.acertos + 1 : diaAtual.acertos,
        xp: diaAtual.xp + (acertou ? 10 : 0),
      })
    } else {
      await db.estatisticas.add({
        data: hoje,
        minutos: 0,
        questoes: 1,
        acertos: acertou ? 1 : 0,
        flashcards: 0,
        pomodoros: 0,
        xp: acertou ? 10 : 0,
      })
    }

    if (acertou) {
      addXP(10)
      setFase('explicando')
    } else {
      setFase('resultado') // vai direto pro resultado com explicação oficial
    }
  }

  async function avaliarExplicacao() {
    if (!explicacao.trim()) return
    setAvaliandoStream(true)
    setFase('avaliando')
    setAvaliacaoTexto('')
    streamRef.current = true

    if (!apiKey) {
      // fallback local
      await new Promise((r) => setTimeout(r, 800))
      setAvaliacao({
        pontuacao: 0.6,
        nivel: 'parcial',
        conceitosAcertados: [],
        conceitosFaltantes: [],
        feedback: 'Configure sua API Key Claude nas Configurações para análise detalhada.',
        sugestao: 'Vá em Configurações e insira sua chave da API Anthropic.',
      })
      addXP(15)
      setAvaliandoStream(false)
      setFase('resultado')
      return
    }

    try {
      const genAI = new GoogleGenerativeAI(apiKey)
      const model = genAI.getGenerativeModel(
        { model: geminiModel },
        { apiVersion: 'v1beta' }
      )
      let fullText = ''

      const prompt = `Você é avaliador pedagógico de concurso fiscal SEFA-RS.

QUESTÃO: ${questao.enunciado}
GABARITO: alternativa ${questao.gabarito}
EXPLICAÇÃO OFICIAL: ${questao.explicacao}
EXPLICAÇÃO DO CANDIDATO: "${explicacao}"

Responda APENAS com JSON válido (sem markdown, sem texto antes ou depois):
{"pontuacao":0.0,"nivel":"dominou","conceitosAcertados":[],"conceitosFaltantes":[],"feedback":"frase curta","sugestao":"o que revisar"}

nivel deve ser: "dominou" (pontuacao>=0.85), "parcial" (0.5-0.84) ou "chute" (<0.5)`

      const result = await model.generateContentStream(prompt)

      for await (const chunk of result.stream) {
        if (!streamRef.current) break
        const text = chunk.text()
        fullText += text
        setAvaliacaoTexto(fullText)
      }

      const match = fullText.match(/\{[\s\S]*\}/)
      if (match) {
        const av = JSON.parse(match[0]) as Avaliacao
        setAvaliacao(av)
        const xpBonus = av.nivel === 'dominou' ? 20 : av.nivel === 'parcial' ? 15 : 10
        addXP(xpBonus)

        await db.questoes.update(questao.id, { pontuacaoMedia: av.pontuacao })
      }
    } catch (e) {
      console.error(e)
      setAvaliacao({
        pontuacao: 0.5,
        nivel: 'parcial',
        conceitosAcertados: [],
        conceitosFaltantes: [],
        feedback: 'Não foi possível avaliar. Verifique sua API Key.',
        sugestao: 'Tente novamente ou configure a API Key nas Configurações.',
      })
    }

    setAvaliandoStream(false)
    setFase('resultado')
  }

  function proxima() {
    if (idx < questoes.length - 1) {
      setIdx((i) => i + 1)
    } else {
      loadQuestoes()
    }
    resetRodada()
  }

  async function criarFlashcard() {
    const id = `fc_${Date.now()}`
    await db.flashcards.add({
      id,
      deck: questao.materia,
      frente: questao.enunciado.slice(0, 120) + '...',
      verso: `Gabarito: ${questao.gabarito.toUpperCase()}\n\n${questao.explicacao}`,
      tags: questao.tags,
      proximaRevisao: Date.now(),
      intervalo: 1,
      facilidade: 2.5,
      repeticoes: 0,
      criadoEm: Date.now(),
    })
    addXP(5)
    alert('Flashcard criado!')
  }

  const acertou = selecionada === questao.gabarito

  return (
    <div className="page fade-in">
      {/* Filtros + botão banco */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        {['Todas', ...materias].map((m) => (
          <button
            key={m}
            className={`btn btn-sm ${filtroMateria === m ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFiltroMateria(m)}
          >
            {m}
          </button>
        ))}
        <button
          className="btn btn-sm btn-secondary"
          style={{ marginLeft: 'auto' }}
          onClick={() => { setModo('banco'); loadTodasQuestoes() }}
        >
          📋 Ver Banco ({questoes.length})
        </button>
      </div>

      {/* Contador */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' }}>
        <span className="text-secondary text-sm">
          Questão {idx + 1} de {questoes.length}
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <span className="badge badge-blue">{questao.materia}</span>
          <span className="badge badge-yellow">{questao.banca} {questao.ano}</span>
          <span className={`badge ${questao.dificuldade === 'Fácil' ? 'badge-green' : questao.dificuldade === 'Difícil' ? 'badge-red' : 'badge-yellow'}`}>
            {questao.dificuldade}
          </span>
        </div>
      </div>

      {/* Questão */}
      <div className="card mb-4">
        <p style={{ lineHeight: 1.7, fontSize: 14 }}>{questao.enunciado}</p>
      </div>

      {/* Alternativas */}
      {(fase === 'respondendo') && (
        <div className="mb-4">
          {questao.alternativas.map((alt) => {
            const letra = alt.charAt(0)
            return (
              <div
                key={letra}
                className={`alternativa ${selecionada === letra ? 'selecionada' : ''}`}
                onClick={() => setSelecionada(letra)}
              >
                <span className="alternativa-letra">{letra.toUpperCase()}</span>
                <span>{alt.slice(3)}</span>
              </div>
            )
          })}
          <button
            className="btn btn-primary w-full mt-3"
            disabled={!selecionada}
            onClick={confirmarResposta}
          >
            Confirmar Resposta
          </button>
        </div>
      )}

      {/* Fase: explicar */}
      {fase === 'explicando' && (
        <div className="card mb-4 fade-in">
          <div style={{ color: 'var(--success)', fontWeight: 700, fontSize: 16, marginBottom: 12 }}>
            ✅ Você acertou! Agora explique por quê:
          </div>
          <p className="text-secondary text-sm mb-3">
            (Isso vale sua pontuação real — não adianta ter chutado certo!)
          </p>
          <textarea
            className="input textarea"
            placeholder="Explique o raciocínio que te levou à resposta correta..."
            value={explicacao}
            onChange={(e) => setExplicacao(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button
              className="btn btn-primary"
              disabled={!explicacao.trim()}
              onClick={avaliarExplicacao}
            >
              {apiKey ? '🤖 Analisar com IA' : 'Enviar Explicação'}
            </button>
            <button className="btn btn-secondary" onClick={() => setFase('resultado')}>
              Pular análise
            </button>
          </div>
        </div>
      )}

      {/* Fase: avaliando (stream) */}
      {fase === 'avaliando' && (
        <div className="card mb-4 fade-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div className="dot-loading"><span /><span /><span /></div>
            <span className="text-secondary">Analisando sua explicação...</span>
          </div>
          {avaliacaoTexto && (
            <pre style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'pre-wrap', maxHeight: 100, overflow: 'hidden' }}>
              {avaliacaoTexto}
            </pre>
          )}
        </div>
      )}

      {/* Resultado */}
      {fase === 'resultado' && (
        <div className="fade-in">
          {/* Gabarito */}
          <div className="mb-4">
            {questao.alternativas.map((alt) => {
              const letra = alt.charAt(0)
              const isGabarito = letra === questao.gabarito
              const isSelecionada = letra === selecionada
              return (
                <div
                  key={letra}
                  className={`alternativa ${isGabarito ? 'correta' : isSelecionada && !isGabarito ? 'errada' : ''}`}
                >
                  <span className="alternativa-letra">{letra.toUpperCase()}</span>
                  <span>{alt.slice(3)}</span>
                  {isGabarito && <span style={{ marginLeft: 'auto', color: 'var(--success)' }}>✓</span>}
                </div>
              )
            })}
          </div>

          {/* Resultado acerto/erro */}
          <div className="card mb-4" style={{
            borderColor: acertou ? 'var(--success)' : 'var(--danger)',
            background: acertou ? 'rgba(34,197,94,0.06)' : 'rgba(239,68,68,0.06)',
          }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>
              {acertou ? '✅ Acertou!' : '❌ Errou!'}
            </div>

            {/* Avaliação IA */}
            {avaliacao && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontWeight: 600 }}>Análise da explicação:</span>
                  <span className={`badge ${avaliacao.nivel === 'dominou' ? 'badge-green' : avaliacao.nivel === 'parcial' ? 'badge-yellow' : 'badge-red'}`}>
                    {avaliacao.nivel === 'dominou' ? '🎯 Dominou' : avaliacao.nivel === 'parcial' ? '⚠️ Parcial' : '❌ Chute'}
                  </span>
                  <span className="text-secondary text-sm">({(avaliacao.pontuacao * 100).toFixed(0)}%)</span>
                </div>
                <p className="text-sm" style={{ marginBottom: 6 }}>{avaliacao.feedback}</p>
                {avaliacao.conceitosFaltantes.length > 0 && (
                  <p className="text-sm text-warning">
                    💡 Faltou mencionar: {avaliacao.conceitosFaltantes.join(', ')}
                  </p>
                )}
                {avaliacao.sugestao && (
                  <p className="text-sm text-muted mt-1">→ {avaliacao.sugestao}</p>
                )}
              </div>
            )}

            {/* Explicação oficial */}
            <div className="divider" />
            <div style={{ fontWeight: 600, fontSize: 12, marginBottom: 4, color: 'var(--text-muted)' }}>
              EXPLICAÇÃO OFICIAL
            </div>
            <p className="text-sm" style={{ lineHeight: 1.6 }}>{questao.explicacao}</p>
          </div>

          {/* Ações */}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" onClick={proxima}>
              Próxima →
            </button>
            <button className="btn btn-secondary" onClick={criarFlashcard}>
              🎴 Criar Flashcard
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
