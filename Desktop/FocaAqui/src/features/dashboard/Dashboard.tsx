import { useEffect, useState } from 'react'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { db } from '@/db/schema'
import { useAppStore, type PlanoDia } from '@/store/appStore'

interface Stats {
  totalQuestoes: number
  totalAcertos: number
  totalFlashcards: number
  hojeMinutos: number
  hojeQuestoes: number
  hojePomodoros: number
  materias: { nome: string; total: number; acertos: number; percentual: number }[]
}

const hoje = new Date().toISOString().split('T')[0]

function saudacao() {
  const h = new Date().getHours()
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function Dashboard() {
  const { nome, xp, nivel, streak, setTela, addXP, apiKey, geminiModel, planoDia, setPlanoDia, setSessaoGuiada, setPomodoroMini, setFocoLeve } = useAppStore()
  const [gerandoPlano, setGerandoPlano] = useState(false)
  const [erroPlano, setErroPlano] = useState('')
  const [configurandoSessao, setConfigurandoSessao] = useState(false)
  const [comPomodoro, setComPomodoro] = useState(false)
  const [pomodoroMin, setPomodoroMin] = useState(25)
  const [comFoco, setComFoco] = useState(false)
  const [stats, setStats] = useState<Stats>({
    totalQuestoes: 0,
    totalAcertos: 0,
    totalFlashcards: 0,
    hojeMinutos: 0,
    hojeQuestoes: 0,
    hojePomodoros: 0,
    materias: [],
  })

  useEffect(() => {
    async function load() {
      const questoes = await db.questoes.toArray()
      const flashcards = await db.flashcards.count()
      const diaHoje = await db.estatisticas.get(hoje)

      const totalQ = questoes.reduce((a, q) => a + q.tentativas, 0)
      const totalA = questoes.reduce((a, q) => a + q.acertos, 0)

      const materiasMap = new Map<string, { total: number; acertos: number }>()
      questoes.forEach((q) => {
        const m = materiasMap.get(q.materia) ?? { total: 0, acertos: 0 }
        m.total += q.tentativas
        m.acertos += q.acertos
        materiasMap.set(q.materia, m)
      })

      const materias = Array.from(materiasMap.entries()).map(([nome, v]) => ({
        nome,
        total: v.total,
        acertos: v.acertos,
        percentual: v.total > 0 ? Math.round((v.acertos / v.total) * 100) : 0,
      }))

      setStats({
        totalQuestoes: totalQ,
        totalAcertos: totalA,
        totalFlashcards: flashcards,
        hojeMinutos: diaHoje?.minutos ?? 0,
        hojeQuestoes: diaHoje?.questoes ?? 0,
        hojePomodoros: diaHoje?.pomodoros ?? 0,
        materias,
      })
    }
    load()
  }, [])

  const taxaGeral = stats.totalQuestoes > 0
    ? Math.round((stats.totalAcertos / stats.totalQuestoes) * 100)
    : 0

  const dataFormatada = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  const planoDeHoje = planoDia?.data === hoje ? planoDia : null

  async function gerarPlano() {
    if (!apiKey) { setErroPlano('Configure a Gemini API Key nas Configurações.'); return }
    setGerandoPlano(true)
    setErroPlano('')
    try {
      const questoes = await db.questoes.toArray()
      const materiasMap = new Map<string, { acertos: number; total: number }>()
      questoes.forEach((q) => {
        const m = materiasMap.get(q.materia) ?? { acertos: 0, total: 0 }
        m.total += q.tentativas
        m.acertos += q.acertos
        materiasMap.set(q.materia, m)
      })
      const materiaStats = Array.from(materiasMap.entries())
        .filter(([, v]) => v.total > 0)
        .map(([nome, v]) => ({ nome, pct: Math.round((v.acertos / v.total) * 100), total: v.total }))
        .sort((a, b) => a.pct - b.pct)

      const historico = materiaStats.length > 0
        ? materiaStats.map((m) => `- ${m.nome}: ${m.pct}% de acertos (${m.total} questões)`).join('\n')
        : '- Sem histórico ainda (banco zerado)'

      const prompt = `Hoje é ${dataFormatada}.

Performance atual do candidato (SEFA-RS):
${historico}

Gere um plano de estudo para HOJE com teoria detalhada. Priorize os pontos mais fracos.
Responda APENAS com JSON válido (sem markdown externo, sem texto antes ou depois):
{"materias":["até 2 matérias foco"],"topicos":["3-5 tópicos específicos"],"resumo":"frase curta e animadora sobre o plano de hoje","teoria":"conteúdo teórico em markdown (use ## para seções, **negrito**, listas com -, seja técnico e completo — mínimo 600 palavras)"}`

      const genAI = new GoogleGenerativeAI(apiKey)
      const model = genAI.getGenerativeModel({ model: geminiModel }, { apiVersion: 'v1beta' })
      const result = await model.generateContent(prompt)
      const text = result.response.text()
      const match = text.match(/\{[\s\S]*\}/)
      if (!match) throw new Error('Resposta inválida da IA')
      const parsed = JSON.parse(match[0]) as PlanoDia
      parsed.data = hoje
      setPlanoDia(parsed)
    } catch (e) {
      setErroPlano(e instanceof Error ? e.message : 'Erro ao gerar plano')
    }
    setGerandoPlano(false)
  }

  return (
    <div className="page fade-in">
      {/* Header */}
      <div className="card mb-4" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #162032 100%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
              {saudacao()}, {nome}! 👋
            </h2>
            <p className="text-secondary" style={{ textTransform: 'capitalize' }}>{dataFormatada}</p>
            {streak > 0 && (
              <p style={{ marginTop: 8, color: '#f59e0b', fontWeight: 600 }}>
                🔥 Você está em uma sequência de {streak} {streak === 1 ? 'dia' : 'dias'}!
              </p>
            )}
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => setTela('foco')}>
            ▶️ Começar Agora
          </button>
        </div>
      </div>

      {/* Plano do Dia */}
      {planoDeHoje ? (
        <div className="card mb-4" style={{ borderColor: 'rgba(37,99,235,0.4)', background: 'rgba(37,99,235,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>📋 Plano de Hoje</div>
              <div className="text-secondary text-sm">{planoDeHoje.resumo}</div>
            </div>
            <button className="btn btn-sm btn-secondary" onClick={gerarPlano} disabled={gerandoPlano}>
              {gerandoPlano ? '...' : '↺ Regenerar'}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
            {planoDeHoje.materias.map((m) => <span key={m} className="badge badge-blue">{m}</span>)}
            {planoDeHoje.topicos.map((t) => <span key={t} className="badge badge-yellow">{t}</span>)}
          </div>

          {!configurandoSessao ? (
            <button className="btn btn-primary" onClick={() => setConfigurandoSessao(true)}>
              ▶️ Começar Sessão de Hoje
            </button>
          ) : (
            <div style={{ marginTop: 4, padding: '14px 16px', background: 'var(--bg-dark)', borderRadius: 10, border: '1px solid var(--border)' }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Configurar sessão</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', userSelect: 'none' }}>
                  <input type="checkbox" checked={comPomodoro} onChange={(e) => setComPomodoro(e.target.checked)} style={{ width: 15, height: 15, cursor: 'pointer' }} />
                  <span style={{ fontSize: 13 }}>🍅 Ativar Pomodoro</span>
                  {comPomodoro && (
                    <select className="input" style={{ width: 'auto', padding: '2px 8px', height: 26, fontSize: 12 }} value={pomodoroMin} onChange={(e) => setPomodoroMin(Number(e.target.value))}>
                      {[15, 20, 25, 30, 45, 50].map((m) => <option key={m} value={m}>{m} min</option>)}
                    </select>
                  )}
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', userSelect: 'none' }}>
                  <input type="checkbox" checked={comFoco} onChange={(e) => setComFoco(e.target.checked)} style={{ width: 15, height: 15, cursor: 'pointer' }} />
                  <span style={{ fontSize: 13 }}>🎯 Ativar Modo Foco</span>
                </label>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setConfigurandoSessao(false)}>Cancelar</button>
                <button className="btn btn-primary btn-sm" onClick={() => {
                  if (comPomodoro) setPomodoroMini(true, pomodoroMin)
                  if (comFoco) { setFocoLeve(true); document.documentElement.requestFullscreen?.().catch(() => {}) }
                  setConfigurandoSessao(false)
                  setSessaoGuiada(true)
                }}>
                  Começar →
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card mb-4" style={{ textAlign: 'center', padding: '20px 16px' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>🎯</div>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>O que estudar hoje?</div>
          <div className="text-secondary text-sm mb-3">
            O Coach analisa seus pontos fracos e monta um plano com teoria + questões.
          </div>
          {erroPlano && <div style={{ color: 'var(--danger)', fontSize: 12, marginBottom: 10 }}>{erroPlano}</div>}
          <button className="btn btn-primary" onClick={gerarPlano} disabled={gerandoPlano || !apiKey}>
            {gerandoPlano ? '⏳ Gerando plano...' : '✨ Gerar Plano de Hoje'}
          </button>
          {!apiKey && <div className="text-muted text-sm mt-2">Configure a Gemini API Key nas Configurações.</div>}
        </div>
      )}

      {/* Stats rápidos */}
      <div className="grid-3 mb-4">
        <div className="card">
          <div className="card-title">📊 Progresso Geral</div>
          <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--primary)', margin: '8px 0' }}>
            {taxaGeral}%
          </div>
          <div className="progress-bar mt-2">
            <div className="progress-fill" style={{ width: `${taxaGeral}%` }} />
          </div>
          <div className="text-sm text-muted mt-2">{stats.totalQuestoes} questões respondidas</div>
        </div>

        <div className="card">
          <div className="card-title">🎯 Meta de Hoje</div>
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <MetaItem done={stats.hojePomodoros >= 3} label={`${stats.hojePomodoros}/3 Pomodoros`} />
            <MetaItem done={stats.hojeQuestoes >= 20} label={`${stats.hojeQuestoes}/20 Questões`} />
            <MetaItem done={stats.hojeMinutos >= 90} label={`${stats.hojeMinutos}/90 min estudo`} />
          </div>
        </div>

        <div className="card">
          <div className="card-title">⏱️ Hoje</div>
          <div style={{ fontSize: 28, fontWeight: 700, margin: '8px 0' }}>
            {Math.floor(stats.hojeMinutos / 60)}h {stats.hojeMinutos % 60}min
          </div>
          <div className="text-sm text-muted">
            🎴 {stats.totalFlashcards} flashcards criados
          </div>
          <div className="text-sm text-muted mt-1">
            🏆 Nível {nivel} • {xp.toLocaleString()} XP
          </div>
        </div>
      </div>

      {/* Progresso por matéria */}
      {stats.materias.length > 0 && (
        <div className="card mb-4">
          <div className="card-header">
            <div className="card-title">📚 Progresso por Matéria</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {stats.materias.map((m) => (
              <div key={m.nome}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{m.nome}</span>
                  <span className="text-secondary text-sm">
                    {m.acertos}/{m.total} ({m.percentual}% acertos)
                  </span>
                </div>
                <div className="progress-bar">
                  <div
                    className={`progress-fill ${m.percentual >= 70 ? 'green' : m.percentual >= 50 ? 'yellow' : 'red'}`}
                    style={{ width: `${m.percentual}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ações rápidas */}
      <div className="grid-2">
        <div className="card" style={{ cursor: 'pointer' }} onClick={() => setTela('questoes')}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>📝</div>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Responder Questões</div>
          <div className="text-secondary text-sm">Pratique com questões de concurso reais</div>
        </div>
        <div className="card" style={{ cursor: 'pointer' }} onClick={() => setTela('flashcards')}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>🎴</div>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Revisar Flashcards</div>
          <div className="text-secondary text-sm">Repetição espaçada para memorização</div>
        </div>
      </div>
    </div>
  )
}

function MetaItem({ done, label }: { done: boolean; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontSize: 16 }}>{done ? '✅' : '⬜'}</span>
      <span className={`text-sm ${done ? 'text-success' : 'text-secondary'}`}>{label}</span>
    </div>
  )
}
