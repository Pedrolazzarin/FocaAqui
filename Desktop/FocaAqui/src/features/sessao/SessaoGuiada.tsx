import { useEffect, useRef, useState } from 'react'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { db } from '@/db/schema'
import { useAppStore } from '@/store/appStore'

interface QGerada {
  enunciado: string
  alternativas: string[]
  gabarito: string
  explicacao: string
}

function renderInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{part}</strong> : part
  )
}

function renderTeoria(text: string) {
  return text.split('\n').map((line, i) => {
    if (line.startsWith('## '))
      return <h3 key={i} style={{ fontSize: 15, fontWeight: 700, color: 'var(--primary)', margin: '20px 0 6px' }}>{line.slice(3)}</h3>
    if (line.startsWith('# '))
      return <h2 key={i} style={{ fontSize: 18, fontWeight: 700, margin: '24px 0 8px' }}>{line.slice(2)}</h2>
    if (line.startsWith('- ') || line.startsWith('* '))
      return <div key={i} style={{ paddingLeft: 16, marginBottom: 4, fontSize: 13 }}>• {renderInline(line.slice(2))}</div>
    if (line.trim() === '')
      return <div key={i} style={{ height: 6 }} />
    return <p key={i} style={{ fontSize: 13, lineHeight: 1.75, marginBottom: 2 }}>{renderInline(line)}</p>
  })
}

function tocarSom(tipo: 'trabalho_fim' | 'pausa_fim') {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    if (tipo === 'trabalho_fim') {
      osc.frequency.setValueAtTime(523, ctx.currentTime)
      osc.frequency.setValueAtTime(659, ctx.currentTime + 0.2)
      osc.frequency.setValueAtTime(784, ctx.currentTime + 0.4)
      gain.gain.setValueAtTime(0.3, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1)
      osc.start(); osc.stop(ctx.currentTime + 1)
    } else {
      // som urgente repetido
      for (let i = 0; i < 3; i++) {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.connect(g); g.connect(ctx.destination)
        o.frequency.setValueAtTime(880, ctx.currentTime + i * 0.5)
        g.gain.setValueAtTime(0.4, ctx.currentTime + i * 0.5)
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.5 + 0.4)
        o.start(ctx.currentTime + i * 0.5)
        o.stop(ctx.currentTime + i * 0.5 + 0.4)
      }
    }
  } catch {}
}

function PomodoroSessao({ minutos }: { minutos: number }) {
  const { pomodoroMiniSegundos, pomodoroMiniFase,
          setPomodoroMiniSegundos, setPomodoroMiniFase, addPomodoro } = useAppStore()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  function iniciarTimer(seg: number, aoFinalizar: () => void) {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setPomodoroMiniSegundos(seg)
    intervalRef.current = setInterval(() => {
      const next = useAppStore.getState().pomodoroMiniSegundos - 1
      setPomodoroMiniSegundos(Math.max(0, next))
      if (next <= 0) { clearInterval(intervalRef.current!); aoFinalizar() }
    }, 1000)
  }

  useEffect(() => {
    // Retoma do ponto atual (pode vir do store se já estava rodando)
    const s = useAppStore.getState().pomodoroMiniSegundos
    const f = useAppStore.getState().pomodoroMiniFase
    if (f === 'trabalhando' && s > 0) {
      iniciarTimer(s, () => { tocarSom('trabalho_fim'); setPomodoroMiniFase('disponivel_pausa') })
    } else if (f === 'em_pausa' && s > 0) {
      iniciarTimer(s, () => { tocarSom('pausa_fim'); setPomodoroMiniFase('alerta_retorno') })
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [])

  function fazerPausa() {
    setPomodoroMiniFase('em_pausa')
    iniciarTimer(5 * 60, () => { tocarSom('pausa_fim'); setPomodoroMiniFase('alerta_retorno') })
  }

  function voltarAoFoco() {
    setPomodoroMiniFase('trabalhando')
    iniciarTimer(minutos * 60, () => { tocarSom('trabalho_fim'); setPomodoroMiniFase('disponivel_pausa') })
  }

  const fase = pomodoroMiniFase
  const segundos = pomodoroMiniSegundos
  const min = Math.floor(segundos / 60).toString().padStart(2, '0')
  const sec = (segundos % 60).toString().padStart(2, '0')

  return (
    <>
      {/* Alerta de fim de pausa */}
      {fase === 'alerta_retorno' && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.93)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ textAlign: 'center', maxWidth: 460, padding: '0 24px' }}>
            <div style={{ fontSize: 72, marginBottom: 16 }}>⏰</div>
            <h1 style={{ fontSize: 38, fontWeight: 900, color: '#60a5fa', marginBottom: 12, letterSpacing: -1 }}>
              PAUSA ENCERRADA
            </h1>
            <p style={{ fontSize: 20, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Seus 5 minutos acabaram.
            </p>
            <p style={{ fontSize: 24, fontWeight: 700, color: 'white', marginBottom: 28 }}>
              🎯 Volte ao foco — você estava indo bem!
            </p>
            <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 12, padding: '14px 20px', marginBottom: 32, fontSize: 13, color: '#94a3b8', lineHeight: 1.6 }}>
              Seus concorrentes não pausaram mais que isso.<br />
              <strong style={{ color: 'white' }}>50 vagas · 240 candidatos por vaga.</strong>
            </div>
            <button
              className="btn btn-primary"
              style={{ width: '100%', fontSize: 18, padding: '16px 24px', fontWeight: 700 }}
              onClick={voltarAoFoco}
            >
              💪 Voltar ao Foco
            </button>
          </div>
        </div>
      )}

      {/* Timer no rodapé */}
      {fase === 'trabalhando' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(37,99,235,0.12)', border: '1px solid rgba(37,99,235,0.3)', borderRadius: 8, padding: '6px 14px' }}>
          <span>🍅</span>
          <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700, fontSize: 16 }}>{min}:{sec}</span>
        </div>
      )}

      {fase === 'disponivel_pausa' && (
        <button
          onClick={fazerPausa}
          style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.4)', borderRadius: 8, padding: '6px 16px', color: 'var(--success)', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}
        >
          ☕ Fazer Pausa
        </button>
      )}

      {fase === 'em_pausa' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 8, padding: '6px 14px' }}>
          <span>☕</span>
          <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700, fontSize: 16, color: 'var(--success)' }}>{min}:{sec}</span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>pausa</span>
        </div>
      )}
    </>
  )
}

// ─── Normalização ───────────────────────────────────────────────────────────
function norm(w: string): string {
  return w.toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]/g, '')
}

// Array plano de palavras normalizadas em ordem — base do rastreamento posicional
function extrairPalavras(teoria: string): string[] {
  return teoria.split('\n').flatMap(line =>
    line.replace(/^#+\s+/, '').replace(/^[-*]\s+/, '').replace(/\*\*/g, '')
      .split(/\s+/).map(norm).filter(w => w.length > 2)
  )
}

// Avança a posição de leitura palavra a palavra.
// Janela pequena (6) para não saltar — como interim é cumulativo,
// palavras já passadas simplesmente não são encontradas na janela e são ignoradas.
function avançar(spoken: string, palavras: string[], pos: number): number {
  const ditas = spoken.split(/\s+/).map(norm).filter(w => w.length > 2)
  let cur = pos
  for (const d of ditas) {
    for (let i = cur; i < Math.min(cur + 6, palavras.length); i++) {
      if (palavras[i] === d) { cur = i + 1; break }
    }
  }
  return cur
}

// Renderiza a teoria grifando as palavras até readPos
// Usa contador local — determinístico, alinhado com extrairPalavras
function renderComPosicao(teoria: string, readPos: number): React.ReactNode {
  let idx = 0
  const renderSeg = (text: string): React.ReactNode => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g)
    return parts.map((part, pi) => {
      const bold = part.startsWith('**') && part.endsWith('**')
      const inner = bold ? part.slice(2, -2) : part
      const tokens = inner.split(/(\s+)/g)
      const nodes = tokens.map((tok, ti) => {
        if (/^\s+$/.test(tok)) return tok
        const n = norm(tok)
        if (n.length <= 2) return bold ? <b key={ti}>{tok}</b> : tok
        const grifado = idx < readPos
        idx++
        const el = grifado
          ? <mark key={ti} style={{ background: 'rgba(34,197,94,0.32)', borderRadius: 3, padding: '0 2px', color: 'inherit' }}>{tok}</mark>
          : tok
        return bold ? <b key={ti}>{el}</b> : el
      })
      return <span key={pi}>{nodes}</span>
    })
  }

  return teoria.split('\n').map((line, li) => {
    if (line.trim() === '') return <div key={li} style={{ height: 6 }} />
    if (line.startsWith('## ')) return <h3 key={li} style={{ fontSize: 15, fontWeight: 700, color: 'var(--primary)', margin: '20px 0 6px' }}>{renderSeg(line.slice(3))}</h3>
    if (line.startsWith('# '))  return <h2 key={li} style={{ fontSize: 18, fontWeight: 700, margin: '24px 0 8px' }}>{renderSeg(line.slice(2))}</h2>
    if (line.startsWith('- ') || line.startsWith('* '))
      return <div key={li} style={{ paddingLeft: 16, marginBottom: 4, fontSize: 13 }}>• {renderSeg(line.slice(2))}</div>
    return <p key={li} style={{ fontSize: 13, lineHeight: 1.75, marginBottom: 2 }}>{renderSeg(line)}</p>
  })
}

// ─── Componente de leitura com mic ──────────────────────────────────────────
function MicVerificacao({ teoria }: { teoria: string }) {
  const [readPos, setReadPos] = useState(0)   // posição de leitura — só avança, nunca regride
  const [ativo, setAtivo] = useState(false)
  const [interim, setInterim] = useState('')
  const ativoRef = useRef(false)
  const recRef = useRef<any>(null)
  const palavrasRef = useRef(extrairPalavras(teoria))

  const total = palavrasRef.current.length
  const cobertura = total > 0 ? Math.min(Math.round((readPos / total) * 100), 100) : 0
  const suportado = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

  function processar(spoken: string) {
    // update funcional garante que sempre parte do readPos mais recente
    setReadPos(cur => avançar(spoken, palavrasRef.current, cur))
  }

  function iniciar() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    const rec = new SR()
    rec.lang = 'pt-BR'
    rec.continuous = true
    rec.interimResults = true

    rec.onresult = (e: any) => {
      let final = '', inter = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += e.results[i][0].transcript + ' '
        else inter += e.results[i][0].transcript
      }
      // Processa interim E final — interim é cumulativo mas avançar ignora
      // palavras já passadas, então não causa regressão nem saltos
      const spoken = final || inter
      if (spoken) processar(spoken)
      setInterim(inter)
    }
    rec.onend = () => { if (ativoRef.current) rec.start() }
    rec.onerror = () => { if (ativoRef.current) setTimeout(() => rec.start(), 500) }

    ativoRef.current = true
    recRef.current = rec
    rec.start()
    setAtivo(true)
  }

  function parar() {
    ativoRef.current = false
    recRef.current?.stop()
    recRef.current = null
    setAtivo(false)
    setInterim('')
  }

  useEffect(() => () => { ativoRef.current = false; recRef.current?.stop() }, [])

  const cor = cobertura >= 60 ? 'var(--success)' : cobertura >= 30 ? '#f59e0b' : 'var(--primary)'

  return (
    <>
      {/* Barra sticky do mic */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--bg-dark)', borderBottom: '1px solid var(--border)', padding: '8px 0', marginBottom: 16 }}>
        {!ativo ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {suportado && (
              <button
                onClick={iniciar}
                style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.3)', borderRadius: 8, padding: '5px 13px', cursor: 'pointer', fontSize: 12, color: 'var(--primary)', fontWeight: 600 }}
              >
                🎤 Leitura em Voz Alta
              </button>
            )}
            {cobertura > 0 && <span style={{ fontSize: 12, color: cor, fontWeight: 700 }}>{cobertura}% lido</span>}
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {suportado ? 'Leia em voz alta — o grifo acompanha sua leitura' : 'Disponível apenas no Chrome/Edge'}
            </span>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block', flexShrink: 0 }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#ef4444', letterSpacing: 1, flexShrink: 0 }}>OUVINDO</span>
            <div style={{ flex: 1 }}>
              <div style={{ background: 'var(--bg-card)', borderRadius: 4, height: 5, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${cobertura}%`, background: cor, transition: 'width 0.4s' }} />
              </div>
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color: cor, flexShrink: 0 }}>{cobertura}%</span>
            {interim && <span style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic', maxWidth: 180, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', flexShrink: 0 }}>{interim}</span>}
            <button
              onClick={parar}
              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 6, padding: '3px 10px', cursor: 'pointer', fontSize: 12, color: '#ef4444', flexShrink: 0 }}
            >■ Parar</button>
          </div>
        )}
      </div>

      {/* Teoria com grifo posicional */}
      {renderComPosicao(teoria, readPos)}
    </>
  )
}

// ─── Quiz gerado da teoria ──────────────────────────────────────────────────
function QuizTeoria({ questoes, materia, onFim }: { questoes: QGerada[]; materia: string; onFim: () => void }) {
  const { addXP } = useAppStore()
  const [idx, setIdx] = useState(0)
  const [selecionada, setSelecionada] = useState<string | null>(null)
  const [confirmada, setConfirmada] = useState(false)
  const [acertos, setAcertos] = useState(0)
  const [importado, setImportado] = useState(false)

  const q = questoes[idx]
  const fim = idx >= questoes.length

  async function importar() {
    await db.questoes.bulkPut(questoes.map((q, i) => ({
      id: `quiz_sessao_${Date.now()}_${i}`,
      materia, topico: 'Sessão de Hoje', banca: 'IA Coach', ano: new Date().getFullYear().toString(),
      dificuldade: 'Média' as const, enunciado: q.enunciado, alternativas: q.alternativas,
      gabarito: q.gabarito, explicacao: q.explicacao, tags: ['sessao'],
      tentativas: 0, acertos: 0, pontuacaoMedia: 0,
    })))
    setImportado(true)
    addXP(20)
  }

  if (fim) return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, textAlign: 'center' }}>
      <div style={{ fontSize: 56, marginBottom: 16 }}>{acertos >= questoes.length * 0.7 ? '🎉' : '📚'}</div>
      <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>
        {acertos}/{questoes.length} corretas
      </h2>
      <p className="text-secondary mb-4">
        {acertos === questoes.length ? 'Perfeito! Você dominou o conteúdo.' :
         acertos >= questoes.length * 0.7 ? 'Bom resultado! Reforce os erros.' :
         'Revise o material e tente novamente.'}
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        {!importado && (
          <button className="btn btn-secondary" onClick={importar}>
            💾 Salvar questões no banco
          </button>
        )}
        {importado && <span style={{ fontSize: 13, color: 'var(--success)' }}>✅ Questões salvas!</span>}
        <button className="btn btn-primary" onClick={onFim}>
          Ir para Questões do Banco →
        </button>
      </div>
    </div>
  )

  const acertou = selecionada === q.gabarito

  return (
    <div style={{ flex: 1, overflow: 'auto', padding: '24px', maxWidth: 720, width: '100%', margin: '0 auto' }}>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
        Questão {idx + 1} de {questoes.length} · Quiz da Teoria
      </div>

      <div className="card mb-4">
        <p style={{ lineHeight: 1.7, fontSize: 14 }}>{q.enunciado}</p>
      </div>

      <div className="mb-4">
        {q.alternativas.map((alt) => {
          const letra = alt.charAt(0)
          let cls = 'alternativa'
          if (confirmada) {
            if (letra === q.gabarito) cls += ' correta'
            else if (letra === selecionada) cls += ' errada'
          } else if (selecionada === letra) cls += ' selecionada'
          return (
            <div key={letra} className={cls} onClick={() => !confirmada && setSelecionada(letra)}>
              <span className="alternativa-letra">{letra.toUpperCase()}</span>
              <span>{alt.slice(3)}</span>
              {confirmada && letra === q.gabarito && <span style={{ marginLeft: 'auto', color: 'var(--success)' }}>✓</span>}
            </div>
          )
        })}
      </div>

      {confirmada && (
        <div className="card mb-4 fade-in" style={{ borderColor: acertou ? 'var(--success)' : 'var(--danger)', background: acertou ? 'rgba(34,197,94,0.06)' : 'rgba(239,68,68,0.06)' }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>{acertou ? '✅ Correto!' : '❌ Errado!'}</div>
          <p className="text-sm" style={{ lineHeight: 1.6 }}>{q.explicacao}</p>
        </div>
      )}

      {!confirmada ? (
        <button className="btn btn-primary" disabled={!selecionada} onClick={() => {
          setConfirmada(true)
          if (selecionada === q.gabarito) { setAcertos(a => a + 1); addXP(10) }
        }}>
          Confirmar
        </button>
      ) : (
        <button className="btn btn-primary" onClick={() => {
          setIdx(i => i + 1)
          setSelecionada(null)
          setConfirmada(false)
        }}>
          {idx < questoes.length - 1 ? 'Próxima →' : 'Ver Resultado →'}
        </button>
      )}
    </div>
  )
}

export function SessaoGuiada() {
  const { planoDia, setSessaoGuiada, setTela, setFiltroSessao,
          pomodoroMiniAtivo, pomodoroMiniMinutos, apiKey, geminiModel } = useAppStore()
  const [fase, setFase] = useState<'teoria' | 'gerando' | 'quiz'>('teoria')
  const [questoesGeradas, setQuestoesGeradas] = useState<QGerada[]>([])
  const [erroQuiz, setErroQuiz] = useState('')

  useEffect(() => {
    if (!planoDia) setSessaoGuiada(false)
  }, [planoDia])

  if (!planoDia) return null

  function irParaBanco() {
    if (planoDia!.materias.length === 1) setFiltroSessao(planoDia!.materias[0])
    setSessaoGuiada(false)
    setTela('questoes')
  }

  async function gerarQuiz() {
    if (!apiKey) { setErroQuiz('Configure a Gemini API Key nas Configurações.'); return }
    setFase('gerando')
    setErroQuiz('')
    try {
      const genAI = new GoogleGenerativeAI(apiKey)
      const model = genAI.getGenerativeModel({ model: geminiModel }, { apiVersion: 'v1beta' })

      const prompt = `Com base neste conteúdo teórico, crie 5 questões de múltipla escolha (5 alternativas) estilo concurso SEFA-RS.

CONTEÚDO:
${planoDia!.teoria?.slice(0, 6000)}

Responda APENAS com JSON válido:
{"questoes":[{"enunciado":"...","alternativas":["a) ...","b) ...","c) ...","d) ...","e) ..."],"gabarito":"a","explicacao":"..."}]}

Regras:
- Questões de nível intermediário-avançado
- Baseadas ESTRITAMENTE no conteúdo acima
- Gabarito deve ser a letra correta (a/b/c/d/e)
- Explicação detalhada com fundamentação`

      const result = await model.generateContent(prompt)
      const text = result.response.text()
      const match = text.match(/\{[\s\S]*\}/)
      if (!match) throw new Error('Resposta inválida')
      const parsed = JSON.parse(match[0])
      if (!parsed.questoes?.length) throw new Error('Nenhuma questão gerada')
      setQuestoesGeradas(parsed.questoes)
      setFase('quiz')
    } catch (e) {
      setErroQuiz(e instanceof Error ? e.message : 'Erro ao gerar quiz')
      setFase('teoria')
    }
  }

  const materia = planoDia.materias[0] ?? 'Geral'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-dark)', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', background: 'var(--bg-card)', display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => fase === 'quiz' ? setFase('teoria') : setSessaoGuiada(false)}>
          ← {fase === 'quiz' ? 'Teoria' : 'Voltar'}
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>
            {fase === 'quiz' ? 'Quiz da Teoria' : 'Sessão de Hoje'}
          </div>
          <div className="text-secondary text-sm">{planoDia.resumo}</div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {planoDia.materias.map((m) => <span key={m} className="badge badge-blue">{m}</span>)}
        </div>
      </div>

      {/* Tópicos (só na teoria) */}
      {fase === 'teoria' && (
        <div style={{ padding: '12px 24px', borderBottom: '1px solid var(--border)', background: 'var(--bg-dark)', display: 'flex', gap: 8, flexWrap: 'wrap', flexShrink: 0 }}>
          <span className="text-secondary text-sm" style={{ alignSelf: 'center' }}>Tópicos:</span>
          {planoDia.topicos.map((t) => <span key={t} className="badge badge-yellow">{t}</span>)}
        </div>
      )}

      {/* Conteúdo principal */}
      {fase === 'teoria' && (
        <div style={{ flex: 1, overflow: 'auto', padding: '24px', maxWidth: 780, width: '100%', margin: '0 auto' }}>
          <MicVerificacao teoria={planoDia.teoria ?? ''} />
        </div>
      )}

      {fase === 'gerando' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
          <div className="dot-loading"><span /><span /><span /></div>
          <p className="text-secondary">Gerando questões sobre o conteúdo lido...</p>
        </div>
      )}

      {fase === 'quiz' && (
        <QuizTeoria questoes={questoesGeradas} materia={materia} onFim={irParaBanco} />
      )}

      {/* Footer (só na teoria) */}
      {fase === 'teoria' && (
        <div style={{ borderTop: '1px solid var(--border)', background: 'var(--bg-card)', flexShrink: 0, padding: '14px 24px', display: 'flex', alignItems: 'center', gap: 12 }}>
          {pomodoroMiniAtivo && <PomodoroSessao minutos={pomodoroMiniMinutos} />}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
            {erroQuiz && <span style={{ fontSize: 12, color: 'var(--danger)' }}>{erroQuiz}</span>}
            <button className="btn btn-secondary" onClick={irParaBanco}>
              Pular → Banco
            </button>
            <button className="btn btn-primary btn-lg" onClick={gerarQuiz} disabled={!apiKey}>
              📝 Fazer Quiz da Teoria
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
