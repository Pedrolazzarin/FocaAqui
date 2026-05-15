import { useState, useEffect, useRef } from 'react'
import { useAppStore, type Tela } from '@/store/appStore'

const PAGE_TITLES: Record<Tela, string> = {
  dashboard: '🏠 Dashboard',
  questoes: '📝 Questões',
  flashcards: '🎴 Flashcards',
  pomodoro: '⏱️ Pomodoro',
  foco: '🎯 Modo Foco',
  progresso: '📊 Progresso',
  simulado: '📋 Simulado',
  gamificacao: '🏆 Gamificação',
  coach: '💬 Chat Coach',
  material: '📚 Material',
  edital: '📄 Edital',
  configuracoes: '⚙️ Configurações',
}

function MiniPomodoro() {
  const { pomodoroMiniMinutos, pomodoroMiniSegundos, pomodoroMiniFase,
          setPomodoroMini, setPomodoroMiniSegundos, setPomodoroMiniFase, addPomodoro } = useAppStore()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [rodando, setRodando] = useState(pomodoroMiniFase === 'trabalhando')

  // Retoma o timer do ponto onde parou (vindos do store)
  useEffect(() => {
    if (pomodoroMiniFase !== 'trabalhando' && pomodoroMiniFase !== 'em_pausa') return
    if (!rodando) return
    intervalRef.current = setInterval(() => {
      const next = useAppStore.getState().pomodoroMiniSegundos - 1
      setPomodoroMiniSegundos(Math.max(0, next))
      if (next <= 0) {
        clearInterval(intervalRef.current!)
        if (useAppStore.getState().pomodoroMiniFase === 'trabalhando') {
          setPomodoroMiniFase('disponivel_pausa')
          addPomodoro()
          try {
            const ctx = new AudioContext()
            const osc = ctx.createOscillator(); const gain = ctx.createGain()
            osc.connect(gain); gain.connect(ctx.destination)
            osc.frequency.setValueAtTime(440, ctx.currentTime)
            osc.frequency.setValueAtTime(554, ctx.currentTime + 0.15)
            osc.frequency.setValueAtTime(659, ctx.currentTime + 0.3)
            gain.gain.setValueAtTime(0.3, ctx.currentTime)
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8)
            osc.start(); osc.stop(ctx.currentTime + 0.8)
          } catch {}
        }
      }
    }, 1000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [rodando, pomodoroMiniFase])

  const segundos = pomodoroMiniSegundos
  const min = Math.floor(segundos / 60).toString().padStart(2, '0')
  const sec = (segundos % 60).toString().padStart(2, '0')
  const concluido = pomodoroMiniFase === 'disponivel_pausa' || pomodoroMiniFase === 'alerta_retorno'

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: concluido ? 'rgba(34,197,94,0.15)' : 'rgba(37,99,235,0.15)', border: `1px solid ${concluido ? 'rgba(34,197,94,0.4)' : 'rgba(37,99,235,0.4)'}`, borderRadius: 8, padding: '4px 10px', fontSize: 13, fontWeight: 700 }}>
      <span>🍅</span>
      <span style={{ fontVariantNumeric: 'tabular-nums', color: concluido ? 'var(--success)' : 'inherit' }}>
        {concluido ? 'Pausa!' : `${min}:${sec}`}
      </span>
      {!concluido && (
        <button
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 2px', fontSize: 12, opacity: 0.7 }}
          onClick={() => setRodando((r) => !r)}
          title={rodando ? 'Pausar' : 'Continuar'}
        >
          {rodando ? '⏸' : '▶'}
        </button>
      )}
      <button
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 2px', fontSize: 12, opacity: 0.6 }}
        onClick={() => setPomodoroMini(false)}
        title="Encerrar"
      >
        ✕
      </button>
    </div>
  )
}

export function TopBar() {
  const { tela, xp, nivel, streak, nome, pomodoroCount, pomodoroMiniAtivo, focoLeveAtivo, setFocoLeve } = useAppStore()

  return (
    <div className="topbar">
      <div className="topbar-left">{PAGE_TITLES[tela]}</div>
      <div className="topbar-right">
        {focoLeveAtivo && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 8, padding: '4px 10px', fontSize: 13, fontWeight: 700 }}>
            <span>🎯</span>
            <span style={{ color: 'var(--danger)' }}>Foco Ativo</span>
            <button
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 2px', fontSize: 12, opacity: 0.6 }}
              onClick={() => setFocoLeve(false)}
              title="Encerrar foco"
            >
              ✕
            </button>
          </div>
        )}
        {pomodoroMiniAtivo && <MiniPomodoro />}
        <div className="stat-chip">🔥 {streak}</div>
        <div className="stat-chip">⚡ {xp.toLocaleString()} XP</div>
        <div className="stat-chip">🍅 {pomodoroCount}</div>
        <div className="stat-chip">Nv.{nivel} {nome}</div>
      </div>
    </div>
  )
}
