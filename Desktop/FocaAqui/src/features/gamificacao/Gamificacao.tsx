import { useAppStore } from '@/store/appStore'

const NIVEIS = [
  { nivel: 1, xpNecessario: 0, titulo: 'Iniciante' },
  { nivel: 2, xpNecessario: 500, titulo: 'Estudante' },
  { nivel: 3, xpNecessario: 1500, titulo: 'Dedicado' },
  { nivel: 4, xpNecessario: 3000, titulo: 'Focado' },
  { nivel: 5, xpNecessario: 5000, titulo: 'Persistente' },
  { nivel: 6, xpNecessario: 8000, titulo: 'Disciplinado' },
  { nivel: 7, xpNecessario: 12000, titulo: 'Avançado' },
  { nivel: 8, xpNecessario: 18000, titulo: 'Expert' },
  { nivel: 9, xpNecessario: 25000, titulo: 'Veterano' },
  { nivel: 10, xpNecessario: 35000, titulo: 'Mestre' },
  { nivel: 15, xpNecessario: 50000, titulo: 'Elite' },
  { nivel: 20, xpNecessario: 80000, titulo: 'Concurseiro Profissional' },
]

const BADGES = [
  { id: 'primeiro-passo', nome: 'Primeiro Passo', descricao: 'Completou primeiro Pomodoro', icone: '🎯' },
  { id: 'maratonista', nome: 'Maratonista', descricao: '10 dias consecutivos', icone: '🏃' },
  { id: 'centuriao', nome: 'Centurião', descricao: '100 questões respondidas', icone: '💯' },
  { id: 'focado', nome: 'Focado', descricao: 'Completou modo foco 5 vezes', icone: '🔒' },
  { id: 'perfeccionista', nome: 'Perfeccionista', descricao: '10 explicações com nota máxima', icone: '⭐' },
  { id: 'incansavel', nome: 'Incansável', descricao: '30 dias consecutivos', icone: '🏆' },
  { id: 'mestre-contabilidade', nome: 'Mestre Contabilidade', descricao: '90%+ em Contabilidade', icone: '📊' },
  { id: 'velocista', nome: 'Velocista', descricao: 'Completou modo speedrun', icone: '⚡' },
  { id: 'enciclopedia', nome: 'Enciclopédia', descricao: '50 flashcards criados', icone: '📚' },
  { id: 'aprovado', nome: 'Aprovado Simulado', descricao: 'Passou nota de corte', icone: '🎓' },
]

const XP_ACOES = [
  { acao: 'Questão acertada', xp: 10 },
  { acao: 'Questão acertada (1ª vez)', xp: 15 },
  { acao: 'Explicação com nota máxima', xp: 20 },
  { acao: 'Pomodoro completo', xp: 50 },
  { acao: 'Dia consecutivo', xp: 100 },
  { acao: 'Simulado completo', xp: 500 },
  { acao: 'Criar flashcard', xp: 5 },
  { acao: 'Revisar flashcard', xp: 3 },
  { acao: 'Dominar tópico (90%+)', xp: 200 },
]

export function Gamificacao() {
  const { xp, nivel, streak, nome, pomodoroCount } = useAppStore()
  const badges: string[] = []

  const nivelAtual = NIVEIS.reduce((acc, n) => n.nivel <= nivel ? n : acc, NIVEIS[0])
  const proximoNivel = NIVEIS.find((n) => n.nivel > nivel) ?? NIVEIS[NIVEIS.length - 1]
  const xpParaProximo = proximoNivel.xpNecessario - xp
  const xpDesdeUltimo = xp - nivelAtual.xpNecessario
  const xpNecessarioProximo = proximoNivel.xpNecessario - nivelAtual.xpNecessario
  const pct = xpNecessarioProximo > 0 ? Math.min((xpDesdeUltimo / xpNecessarioProximo) * 100, 100) : 100

  return (
    <div className="page fade-in">
      {/* Perfil */}
      <div className="card mb-4" style={{ textAlign: 'center', padding: 28 }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>👤</div>
        <h2 style={{ fontSize: 20, marginBottom: 4 }}>{nome || 'Pedro'}</h2>
        <div className="badge badge-blue" style={{ fontSize: 14, padding: '4px 12px', marginBottom: 16 }}>
          Nível {nivel} — {nivelAtual.titulo}
        </div>

        <div style={{ maxWidth: 320, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
            <span className="text-muted">{xp.toLocaleString()} XP</span>
            <span className="text-muted">{proximoNivel.xpNecessario.toLocaleString()} XP</span>
          </div>
          <div className="progress-bar" style={{ height: 8 }}>
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          {xpParaProximo > 0 && (
            <div className="text-sm text-muted mt-1">
              Faltam {xpParaProximo.toLocaleString()} XP para Nível {nivel + 1}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 16 }}>
          <div className="stat-chip">🔥 {streak} dias</div>
          <div className="stat-chip">🍅 {pomodoroCount} pomodoros</div>
          <div className="stat-chip">⚡ {xp.toLocaleString()} XP</div>
        </div>
      </div>

      {/* Badges */}
      <div className="card mb-4">
        <div className="card-title mb-3">🎖️ Conquistas ({badges.length}/{BADGES.length})</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
          {BADGES.map((b) => {
            const conquistado = badges.includes(b.id)
            return (
              <div
                key={b.id}
                title={`${b.nome}: ${b.descricao}`}
                style={{
                  textAlign: 'center', padding: '12px 4px', borderRadius: 8,
                  background: conquistado ? 'rgba(37,99,235,0.15)' : 'var(--bg-light)',
                  border: `1px solid ${conquistado ? 'var(--primary)' : 'var(--border)'}`,
                  filter: conquistado ? 'none' : 'grayscale(1)',
                  opacity: conquistado ? 1 : 0.5,
                }}
              >
                <div style={{ fontSize: 24 }}>{b.icone}</div>
                <div style={{ fontSize: 10, marginTop: 4, color: 'var(--text-secondary)' }}>{b.nome}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Tabela XP */}
      <div className="card">
        <div className="card-title mb-3">⚡ Como ganhar XP</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '6px 0', fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Ação</th>
              <th style={{ textAlign: 'right', padding: '6px 0', fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>XP</th>
            </tr>
          </thead>
          <tbody>
            {XP_ACOES.map((a) => (
              <tr key={a.acao} style={{ borderTop: '1px solid var(--border)' }}>
                <td style={{ padding: '8px 0', fontSize: 13 }}>{a.acao}</td>
                <td style={{ padding: '8px 0', textAlign: 'right', fontWeight: 700, color: 'var(--warning)' }}>+{a.xp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
