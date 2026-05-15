import { useAppStore, type Tela } from '@/store/appStore'

const NAV_ITEMS: { tela: Tela; icon: string; label: string }[] = [
  { tela: 'dashboard', icon: '🏠', label: 'Dashboard' },
  { tela: 'questoes', icon: '📝', label: 'Questões' },
  { tela: 'flashcards', icon: '🎴', label: 'Flashcards' },
  { tela: 'pomodoro', icon: '⏱️', label: 'Pomodoro' },
  { tela: 'foco', icon: '🎯', label: 'Modo Foco' },
  { tela: 'progresso', icon: '📊', label: 'Progresso' },
  { tela: 'simulado', icon: '📋', label: 'Simulado' },
  { tela: 'gamificacao', icon: '🏆', label: 'Gamificação' },
  { tela: 'coach', icon: '💬', label: 'Chat Coach' },
  { tela: 'edital', icon: '📄', label: 'Edital' },
  { tela: 'configuracoes', icon: '⚙️', label: 'Configurações' },
]

export function Sidebar() {
  const { tela, setTela, xp, nivel, streak } = useAppStore()

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <h1>FocaAqui</h1>
        <p>SEFA-RS Prep System</p>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.tela}
            className={`nav-item ${tela === item.tela ? 'active' : ''}`}
            onClick={() => setTela(item.tela)}
          >
            <span className="icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="stat-chip" style={{ justifyContent: 'center', marginBottom: 6 }}>
          <span>🔥 {streak} dias</span>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
          Nível {nivel} • {xp.toLocaleString()} XP
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${(xp % 1000) / 10}%` }}
          />
        </div>
      </div>
    </div>
  )
}
