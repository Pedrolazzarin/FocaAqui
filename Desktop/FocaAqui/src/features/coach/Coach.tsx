import { useState, useRef, useEffect } from 'react'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { db } from '@/db/schema'
import { useAppStore, type CoachMsg as Msg } from '@/store/appStore'

const SYSTEM = `Você é um coach especializado na preparação para o concurso de Auditor Fiscal de Tributos Estaduais da SEFA-RS.

Cargo: Auditor Fiscal de Tributos Estaduais
Bancas: FUNDATEC, FCC, CESPE
Matérias: Contabilidade Geral, Direito Tributário, Direito Constitucional, Direito Administrativo, Português

Suas responsabilidades:
1. Gerar questões prontas para importar no formato JSON
2. Criar flashcards em formato JSON
3. Explicar conceitos com profundidade e linguagem técnica
4. Analisar padrões de erro do candidato
5. Motivar e orientar o plano de estudos

Quando gerar QUESTÕES, use EXATAMENTE este formato (bloco json primeiro, depois explicação):
\`\`\`json
{"type":"questoes","questoes":[{"materia":"...","topico":"...","banca":"...","ano":"...","dificuldade":"Média","enunciado":"...","alternativas":["a) ...","b) ...","c) ...","d) ...","e) ..."],"gabarito":"a","explicacao":"...","tags":[]}]}
\`\`\`

Quando gerar FLASHCARDS, use EXATAMENTE este formato:
\`\`\`json
{"type":"flashcards","flashcards":[{"deck":"...","frente":"...","verso":"...","tags":[]}]}
\`\`\`

Seja direto, técnico e motivador. Use português do Brasil.`

function extrairJSON(texto: string) {
  const match = texto.match(/```json\n([\s\S]*?)\n```/)
  if (!match) return null
  try { return JSON.parse(match[1]) } catch { return null }
}

const QUICK_ACTIONS = [
  { label: '📝 Gerar Questões', prompt: 'Gere 5 questões de Contabilidade Geral sobre Depreciação, nível difícil, bancas FUNDATEC e FCC.' },
  { label: '🎴 Criar Flashcards', prompt: 'Crie 5 flashcards sobre Competência Tributária no Direito Tributário, com fórmulas e exemplos.' },
  { label: '📄 Resumo Rápido', prompt: 'Faça um resumo direto sobre Provisões Contábeis: conceito, quando constituir, exemplos e pegadinhas de prova.' },
  { label: '📊 Plano de Estudos', prompt: 'Quais são os tópicos mais cobrados pela FUNDATEC no SEFA-RS? Dê um plano de 4 semanas.' },
]

export function Coach() {
  const { apiKey, geminiModel, addXP, coachMsgs: msgs, setCoachMsgs: setMsgs } = useAppStore()
  const [input, setInput] = useState('')
  const [rodando, setRodando] = useState(false)
  const [importavel, setImportavel] = useState<{ type: string; data: unknown[] } | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const streamRef = useRef(true)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs])

  async function enviar(texto?: string) {
    const msg = texto ?? input.trim()
    if (!msg || rodando) return
    setInput('')
    setImportavel(null)

    const novaMsgs: Msg[] = [...msgs, { role: 'user', content: msg }]
    setMsgs(novaMsgs)
    setRodando(true)
    streamRef.current = true

    if (!apiKey) {
      setMsgs([...novaMsgs, { role: 'assistant', content: '⚠️ Configure sua **Gemini API Key** nas Configurações para usar o Chat Coach.\n\n🔗 Acesse: aistudio.google.com → Get API Key (gratuito, sem cartão)' }])
      setRodando(false)
      return
    }

    let fullText = ''
    setMsgs([...novaMsgs, { role: 'assistant', content: '' }])

    try {
      const genAI = new GoogleGenerativeAI(apiKey)
      const model = genAI.getGenerativeModel(
        { model: geminiModel, systemInstruction: SYSTEM },
        { apiVersion: 'v1beta' }
      )

      // Gemini exige que o histórico comece com 'user' — remove saudação inicial do assistente
      const prevMsgs = novaMsgs.slice(0, -1)
      const firstUserIdx = prevMsgs.findIndex((m) => m.role === 'user')
      const validHistory = firstUserIdx >= 0 ? prevMsgs.slice(firstUserIdx) : []

      const history = validHistory.map((m) => ({
        role: m.role === 'user' ? 'user' as const : 'model' as const,
        parts: [{ text: m.content }],
      }))

      const chat = model.startChat({ history })
      const result = await chat.sendMessageStream(msg)

      for await (const chunk of result.stream) {
        if (!streamRef.current) break
        const text = chunk.text()
        fullText += text
        const current = useAppStore.getState().coachMsgs
        const updated = [...current]
        updated[updated.length - 1] = { role: 'assistant', content: fullText }
        setMsgs(updated)
      }

      // Detecta JSON importável
      const parsed = extrairJSON(fullText)
      if (parsed?.type === 'questoes' && parsed.questoes?.length) {
        setImportavel({ type: 'questoes', data: parsed.questoes })
      } else if (parsed?.type === 'flashcards' && parsed.flashcards?.length) {
        setImportavel({ type: 'flashcards', data: parsed.flashcards })
      }

      addXP(5)
    } catch (e: unknown) {
      const err = e instanceof Error ? e.message : 'Erro desconhecido'
      const current = useAppStore.getState().coachMsgs
      const updated = [...current]
      updated[updated.length - 1] = { role: 'assistant', content: `❌ Erro: ${err}\n\nVerifique sua API Key nas Configurações.` }
      setMsgs(updated)
    }

    setRodando(false)
  }

  async function importar() {
    if (!importavel) return
    if (importavel.type === 'questoes') {
      const questoes = importavel.data as any[]
      await db.questoes.bulkPut(questoes.map((q, i) => ({
        id: `coach_${Date.now()}_${i}`,
        materia: q.materia ?? 'Geral',
        topico: q.topico ?? 'Geral',
        banca: q.banca ?? 'Gemini AI',
        ano: q.ano ?? new Date().getFullYear().toString(),
        dificuldade: q.dificuldade ?? 'Média',
        enunciado: q.enunciado ?? '',
        alternativas: q.alternativas ?? [],
        gabarito: q.gabarito ?? 'a',
        explicacao: q.explicacao ?? '',
        tags: q.tags ?? [],
        tentativas: 0, acertos: 0, pontuacaoMedia: 0,
      })))
      alert(`✅ ${questoes.length} questões importadas!`)
    } else {
      const cards = importavel.data as any[]
      await db.flashcards.bulkPut(cards.map((c, i) => ({
        id: `coach_fc_${Date.now()}_${i}`,
        deck: c.deck ?? 'Coach',
        frente: c.frente ?? '',
        verso: c.verso ?? '',
        tags: c.tags ?? [],
        proximaRevisao: Date.now(),
        intervalo: 1, facilidade: 2.5, repeticoes: 0, criadoEm: Date.now(),
      })))
      alert(`✅ ${cards.length} flashcards importados!`)
    }
    addXP(20)
    setImportavel(null)
  }

  const semKey = !apiKey

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - var(--topbar-h))', overflow: 'hidden' }}>
      {/* Ações rápidas */}
      <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 6, flexWrap: 'wrap', background: 'var(--bg-dark)' }}>
        {QUICK_ACTIONS.map((a) => (
          <button key={a.label} className="btn btn-secondary btn-sm" onClick={() => enviar(a.prompt)} disabled={rodando || semKey}>
            {a.label}
          </button>
        ))}
      </div>

      {/* Aviso sem key */}
      {semKey && (
        <div style={{ padding: '10px 16px', background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 13, color: 'var(--warning)' }}>
            ⚠️ Configure a <strong>Gemini API Key</strong> nas Configurações para usar o coach (grátis).
          </span>
        </div>
      )}

      {/* Mensagens */}
      <div className="chat-messages" style={{ flex: 1, overflow: 'auto' }}>
        {msgs.map((msg, i) => (
          <div key={i} className={`msg msg-${msg.role}`}>
            <div className="msg-bubble">
              {msg.content === '' && msg.role === 'assistant' ? (
                <div className="dot-loading"><span /><span /><span /></div>
              ) : (
                <span style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</span>
              )}
            </div>
          </div>
        ))}

        {importavel && (
          <div style={{ alignSelf: 'flex-start', maxWidth: '80%' }}>
            <div style={{ background: 'rgba(37,99,235,0.15)', border: '1px solid var(--primary)', borderRadius: 10, padding: '12px 14px' }}>
              <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 13 }}>
                ✅ {importavel.data.length} {importavel.type === 'questoes' ? 'questões' : 'flashcards'} prontos para importar
              </div>
              <button className="btn btn-primary btn-sm" onClick={importar}>⬇️ Importar Agora</button>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', background: 'var(--bg-dark)', display: 'flex', gap: 8 }}>
        <input
          className="input"
          placeholder={semKey ? 'Configure a Gemini API Key nas Configurações...' : 'Mensagem para o coach... (Enter para enviar)'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() } }}
          disabled={rodando || semKey}
        />
        <button className="btn btn-primary" onClick={() => enviar()} disabled={rodando || !input.trim() || semKey}>
          {rodando ? '...' : '→'}
        </button>
      </div>
    </div>
  )
}
