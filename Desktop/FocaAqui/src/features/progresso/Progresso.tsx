import { useEffect, useState } from 'react'
import { db, type EstatisticaDia } from '@/db/schema'
import { useAppStore } from '@/store/appStore'

function getLast90Days() {
  const days: string[] = []
  for (let i = 89; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d.toISOString().split('T')[0])
  }
  return days
}

const hoje = new Date().toISOString().split('T')[0]

export function Progresso() {
  const { planoDia, setSessaoGuiada } = useAppStore()
  const planoDeHoje = planoDia?.data === hoje ? planoDia : null
  const [estatisticas, setEstatisticas] = useState<EstatisticaDia[]>([])
  const [questoes, setQuestoes] = useState<{ materia: string; acertos: number; total: number }[]>([])
  const [totalHoras, setTotalHoras] = useState(0)
  const [totalQuestoes, setTotalQuestoes] = useState(0)
  const [taxaGeral, setTaxaGeral] = useState(0)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const stats = await db.estatisticas.toArray()
    setEstatisticas(stats)
    setTotalHoras(Math.round(stats.reduce((a, s) => a + s.minutos, 0) / 60))

    const qs = await db.questoes.toArray()
    const totalQ = qs.reduce((a, q) => a + q.tentativas, 0)
    const totalA = qs.reduce((a, q) => a + q.acertos, 0)
    setTotalQuestoes(totalQ)
    setTaxaGeral(totalQ > 0 ? Math.round((totalA / totalQ) * 100) : 0)

    const materiasMap = new Map<string, { acertos: number; total: number }>()
    qs.forEach((q) => {
      const m = materiasMap.get(q.materia) ?? { acertos: 0, total: 0 }
      m.total += q.tentativas
      m.acertos += q.acertos
      materiasMap.set(q.materia, m)
    })
    setQuestoes(Array.from(materiasMap.entries()).map(([materia, v]) => ({ materia, ...v })))
  }

  const days = getLast90Days()
  const statsMap = new Map(estatisticas.map((s) => [s.data, s]))
  const semanas: string[][] = []
  for (let i = 0; i < days.length; i += 7) semanas.push(days.slice(i, i + 7))

  function getCor(data: string) {
    const s = statsMap.get(data)
    if (!s || s.minutos === 0) return ''
    if (s.minutos >= 180) return 'intenso'
    if (s.minutos >= 60) return 'medio'
    return 'leve'
  }

  const errosFrequentes = questoes
    .filter((q) => q.total > 0 && q.acertos / q.total < 0.6)
    .sort((a, b) => a.acertos / a.total - b.acertos / b.total)
    .slice(0, 3)

  const fortes = questoes
    .filter((q) => q.total > 0 && q.acertos / q.total >= 0.8)
    .sort((a, b) => b.acertos / b.total - a.acertos / a.total)
    .slice(0, 3)

  return (
    <div className="page fade-in">
      {/* Plano do Dia */}
      {planoDeHoje && (
        <div className="card mb-4" style={{ borderColor: 'rgba(37,99,235,0.4)', background: 'rgba(37,99,235,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>📋 Plano de Hoje</div>
            <button className="btn btn-sm btn-primary" onClick={() => setSessaoGuiada(true)}>▶️ Retomar Sessão</button>
          </div>
          <div className="text-secondary text-sm mb-3">{planoDeHoje.resumo}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {planoDeHoje.materias.map((m) => <span key={m} className="badge badge-blue">{m}</span>)}
            {planoDeHoje.topicos.map((t) => <span key={t} className="badge badge-yellow">{t}</span>)}
          </div>
        </div>
      )}

      <div className="grid-3 mb-4">
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--primary)' }}>{totalHoras}h</div>
          <div className="text-muted text-sm mt-1">Horas estudadas</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--success)' }}>{totalQuestoes}</div>
          <div className="text-muted text-sm mt-1">Questões respondidas</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: taxaGeral >= 70 ? 'var(--success)' : taxaGeral >= 50 ? 'var(--warning)' : 'var(--danger)' }}>
            {taxaGeral}%
          </div>
          <div className="text-muted text-sm mt-1">Taxa de acertos</div>
        </div>
      </div>

      {questoes.length > 0 && (
        <div className="card mb-4">
          <div className="card-title mb-3">📚 Por Matéria</div>
          {questoes.map((q) => {
            const pct = q.total > 0 ? Math.round((q.acertos / q.total) * 100) : 0
            return (
              <div key={q.materia} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{q.materia}</span>
                  <span className="text-secondary text-sm">{q.acertos}/{q.total} ({pct}%)</span>
                </div>
                <div className="progress-bar">
                  <div className={`progress-fill ${pct >= 70 ? 'green' : pct >= 50 ? 'yellow' : 'red'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {(errosFrequentes.length > 0 || fortes.length > 0) && (
        <div className="grid-2 mb-4">
          {errosFrequentes.length > 0 && (
            <div className="card">
              <div className="card-title mb-3" style={{ color: 'var(--danger)' }}>⚠️ Pontos Fracos</div>
              {errosFrequentes.map((q) => (
                <div key={q.materia} style={{ marginBottom: 8 }}>
                  <div className="text-sm font-semibold">{q.materia}</div>
                  <div className="text-sm text-danger">{Math.round((q.acertos / q.total) * 100)}% de acertos</div>
                </div>
              ))}
            </div>
          )}
          {fortes.length > 0 && (
            <div className="card">
              <div className="card-title mb-3" style={{ color: 'var(--success)' }}>✅ Pontos Fortes</div>
              {fortes.map((q) => (
                <div key={q.materia} style={{ marginBottom: 8 }}>
                  <div className="text-sm font-semibold">{q.materia}</div>
                  <div className="text-sm text-success">{Math.round((q.acertos / q.total) * 100)}% de acertos</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="card">
        <div className="card-title mb-3">📅 Heatmap — Últimos 90 dias</div>
        <div style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 8 }}>
          {semanas.map((semana, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {semana.map((dia) => (
                <div key={dia} className={`heatmap-cell ${getCor(dia)}`} title={`${dia}: ${statsMap.get(dia)?.minutos ?? 0}min`} />
              ))}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
          <span>░ Não estudou</span>
          <span style={{ color: 'rgba(37,99,235,0.5)' }}>▓ 1h+</span>
          <span style={{ color: 'var(--primary)' }}>█ 3h+</span>
        </div>
      </div>
    </div>
  )
}
