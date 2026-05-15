import { useState, useEffect, useRef } from 'react'
import { db, type Questao } from '@/db/schema'
import { useAppStore } from '@/store/appStore'

type Fase = 'configurando' | 'rodando' | 'resultado'

const DURACAO = 4 * 60 * 60
const TOTAL_Q = 20

export function Simulado() {
  const { addXP, setTela } = useAppStore()
  const [fase, setFase] = useState<Fase>('configurando')
  const [questoes, setQuestoes] = useState<Questao[]>([])
  const [respostas, setRespostas] = useState<Map<string, string>>(new Map())
  const [idx, setIdx] = useState(0)
  const [segs, setSegs] = useState(DURACAO)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current) }, [])

  async function iniciar() {
    const todas = await db.questoes.toArray()
    if (!todas.length) { alert('Nenhuma questão disponível.'); return }
    const sel = todas.sort(() => Math.random() - 0.5).slice(0, Math.min(TOTAL_Q, todas.length))
    setQuestoes(sel)
    setRespostas(new Map())
    setIdx(0)
    setSegs(DURACAO)
    setFase('rodando')
    document.documentElement.requestFullscreen?.().catch(() => {})
    intervalRef.current = setInterval(() => {
      setSegs((s) => { if (s <= 1) { clearInterval(intervalRef.current!); encerrar(); return 0 } return s - 1 })
    }, 1000)
  }

  function encerrar() {
    if (intervalRef.current) clearInterval(intervalRef.current)
    document.exitFullscreen?.().catch(() => {})
    setFase('resultado')
  }

  const h = Math.floor(segs / 3600)
  const m = Math.floor((segs % 3600) / 60)
  const s = segs % 60

  if (fase === 'configurando') {
    return (
      <div className="page fade-in" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 40 }}>
        <div className="card" style={{ maxWidth: 500, width: '100%', padding: 32, textAlign: 'center', position: 'relative' }}>
          <button
            onClick={() => setTela('dashboard')}
            style={{ position: 'absolute', top: 12, right: 12, background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 20, cursor: 'pointer', lineHeight: 1 }}
            title="Voltar"
          >✕</button>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📝</div>
          <h2 style={{ marginBottom: 8 }}>Modo Simulado</h2>
          <p className="text-secondary text-sm mb-4">Simule uma prova real com cronômetro</p>
          <div style={{ background: 'var(--bg-light)', borderRadius: 8, padding: 14, marginBottom: 20, textAlign: 'left' }}>
            <div className="text-sm text-secondary mb-1">• {TOTAL_Q} questões (mix de todas as matérias)</div>
            <div className="text-sm text-secondary mb-1">• 4 horas cronometradas</div>
            <div className="text-sm text-secondary mb-1">• Fullscreen obrigatório</div>
            <div className="text-sm text-secondary">• Sem consulta ao material</div>
          </div>
          <button className="btn btn-primary btn-lg w-full" onClick={iniciar}>🎯 Começar Simulado</button>
        </div>
      </div>
    )
  }

  if (fase === 'resultado') {
    const acertos = questoes.filter((q) => respostas.get(q.id) === q.gabarito).length
    const nota = Math.round((acertos / questoes.length) * 100)
    const passou = nota >= 70
    if (passou) addXP(500)
    const tempoUsado = DURACAO - segs
    const hU = Math.floor(tempoUsado / 3600)
    const mU = Math.floor((tempoUsado % 3600) / 60)

    const porMateria = new Map<string, { a: number; t: number }>()
    questoes.forEach((q) => {
      const m2 = porMateria.get(q.materia) ?? { a: 0, t: 0 }
      m2.t++
      if (respostas.get(q.id) === q.gabarito) m2.a++
      porMateria.set(q.materia, m2)
    })

    return (
      <div className="page fade-in">
        <div className="card mb-4" style={{ textAlign: 'center', padding: 28, position: 'relative' }}>
          <button
            onClick={() => setTela('dashboard')}
            style={{ position: 'absolute', top: 12, right: 12, background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 20, cursor: 'pointer', lineHeight: 1 }}
            title="Voltar ao Dashboard"
          >✕</button>
          <div style={{ fontSize: 40, marginBottom: 8 }}>{passou ? '🎉' : '📊'}</div>
          <div style={{ fontSize: 36, fontWeight: 800, color: passou ? 'var(--success)' : 'var(--warning)' }}>{nota}/100</div>
          <div style={{ fontWeight: 600, marginTop: 4 }}>{acertos}/{questoes.length} questões corretas</div>
          <div className="text-secondary text-sm mt-2">Tempo: {hU}h {mU}min</div>
          <div className={`badge mt-3 ${passou ? 'badge-green' : 'badge-red'}`} style={{ fontSize: 13, padding: '6px 16px' }}>
            {passou ? '✅ PASSARIA! Corte ~70' : '❌ Abaixo da nota de corte'}
          </div>
          {passou && <div className="text-warning text-sm mt-2">+500 XP ganhos!</div>}
        </div>

        <div className="card mb-4">
          <div className="card-title mb-3">Por Matéria</div>
          {Array.from(porMateria.entries()).map(([mat, v]) => {
            const pct = v.t > 0 ? Math.round((v.a / v.t) * 100) : 0
            return (
              <div key={mat} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span className="text-sm font-semibold">{mat}</span>
                  <span className="text-sm text-secondary">{v.a}/{v.t} ({pct}%)</span>
                </div>
                <div className="progress-bar">
                  <div className={`progress-fill ${pct >= 70 ? 'green' : pct >= 50 ? 'yellow' : 'red'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
        <button className="btn btn-primary" onClick={() => setFase('configurando')}>Novo Simulado</button>
      </div>
    )
  }

  const questao = questoes[idx]
  const pct = ((DURACAO - segs) / DURACAO) * 100

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'var(--bg-darker)', zIndex: 500, display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: 'var(--bg-dark)', borderBottom: '1px solid var(--border)', padding: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="text-sm font-semibold">Questão {idx + 1}/{questoes.length}</span>
        <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 20, color: segs < 1800 ? 'var(--danger)' : 'var(--text-primary)' }}>
          ⏱️ {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
        </div>
        <button className="btn btn-danger btn-sm" onClick={() => { if (confirm('Finalizar simulado?')) encerrar() }}>Finalizar</button>
      </div>
      <div className="progress-bar" style={{ height: 3, borderRadius: 0 }}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: 24, maxWidth: 720, margin: '0 auto', width: '100%' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <span className="badge badge-blue">{questao.materia}</span>
          <span className="badge badge-yellow">{questao.banca}</span>
        </div>
        <p style={{ lineHeight: 1.7, marginBottom: 20 }}>{questao.enunciado}</p>
        {questao.alternativas.map((alt) => {
          const letra = alt.charAt(0)
          return (
            <div key={letra} className={`alternativa ${respostas.get(questao.id) === letra ? 'selecionada' : ''}`}
              onClick={() => setRespostas((prev) => { const m2 = new Map(prev); m2.set(questao.id, letra); return m2 })}>
              <span className="alternativa-letra">{letra.toUpperCase()}</span>
              <span>{alt.slice(3)}</span>
            </div>
          )
        })}
      </div>

      <div style={{ background: 'var(--bg-dark)', borderTop: '1px solid var(--border)', padding: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn btn-secondary btn-sm" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)}>← Anterior</button>
        <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', maxWidth: 380 }}>
          {questoes.map((q, i) => (
            <button key={q.id} onClick={() => setIdx(i)} style={{
              width: 26, height: 26, borderRadius: 4, border: '1px solid var(--border)',
              background: i === idx ? 'var(--primary)' : respostas.has(q.id) ? 'rgba(37,99,235,0.3)' : 'var(--bg-light)',
              color: 'var(--text-primary)', fontSize: 10, cursor: 'pointer',
            }}>{i + 1}</button>
          ))}
        </div>
        <button className="btn btn-primary btn-sm" disabled={idx === questoes.length - 1} onClick={() => setIdx((i) => i + 1)}>Próxima →</button>
      </div>
    </div>
  )
}
