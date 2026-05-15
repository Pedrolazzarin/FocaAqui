import { useState, useEffect, useRef } from 'react'
import { useAppStore } from '@/store/appStore'
import { Sidebar } from '@/features/layout/Sidebar'
import { TopBar } from '@/features/layout/TopBar'
import { Dashboard } from '@/features/dashboard/Dashboard'
import { Questoes } from '@/features/questoes/Questoes'
import { Flashcards } from '@/features/flashcards/Flashcards'
import { Pomodoro } from '@/features/pomodoro/Pomodoro'
import { ModoFoco } from '@/features/foco/ModoFoco'
import { Progresso } from '@/features/progresso/Progresso'
import { Simulado } from '@/features/simulado/Simulado'
import { Gamificacao } from '@/features/gamificacao/Gamificacao'
import { Coach } from '@/features/coach/Coach'
import { Configuracoes } from '@/features/configuracoes/Configuracoes'
import { SessaoGuiada } from '@/features/sessao/SessaoGuiada'
import { AlertaRetorno } from '@/features/foco/AlertaRetorno'
import { Edital } from '@/features/edital/Edital'

function Placeholder({ label }: { label: string }) {
  return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, opacity: 0.5 }}>
      <div style={{ fontSize: 40 }}>🚧</div>
      <div style={{ fontWeight: 600 }}>{label}</div>
      <div className="text-muted text-sm">Em breve</div>
    </div>
  )
}

function alertarSaida() {
  // Som imediato de alerta
  try {
    const ctx = new AudioContext()
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.frequency.setValueAtTime(220, ctx.currentTime + i * 0.35)
      osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + i * 0.35 + 0.3)
      gain.gain.setValueAtTime(0.35, ctx.currentTime + i * 0.35)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.35 + 0.3)
      osc.start(ctx.currentTime + i * 0.35)
      osc.stop(ctx.currentTime + i * 0.35 + 0.3)
    }
  } catch {}
  // Notificação do sistema (visível mesmo com app minimizado)
  if (Notification.permission === 'granted') {
    new Notification('⚠️ Você saiu do foco!', {
      body: 'Volte agora — cada minuto fora custa XP e questões.',
      silent: true,
    })
  }
}

type FaseAlerta = 'inativo' | 'saindo' | 'voltou'

function FocoLeveWatcher() {
  const { registrarSaidaFoco } = useAppStore()
  const [fase, setFase] = useState<FaseAlerta>('inativo')
  const [segundosFora, setSegundosFora] = useState(0)
  const saidaRef = useRef<number | null>(null)
  const contadorRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (Notification.permission === 'default') Notification.requestPermission()

    const saiuTimerRef: { current: ReturnType<typeof setTimeout> | null } = { current: null }

    const saiu = () => {
      if (saidaRef.current || saiuTimerRef.current) return
      // threshold 2s — ignora diálogos de permissão e cliques rápidos fora
      saiuTimerRef.current = setTimeout(() => {
        saiuTimerRef.current = null
        if (document.hasFocus()) return // voltou antes do threshold
        saidaRef.current = Date.now()
        alertarSaida()
        setFase('saindo')
        setSegundosFora(0)
        if (contadorRef.current) clearInterval(contadorRef.current)
        contadorRef.current = setInterval(() => setSegundosFora((s) => s + 1), 1000)
      }, 2000)
    }

    const voltou = () => {
      if (saiuTimerRef.current) { clearTimeout(saiuTimerRef.current); saiuTimerRef.current = null }
      if (!saidaRef.current) return
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        if (!saidaRef.current) return
        const segundos = Math.max(1, Math.round((Date.now() - saidaRef.current) / 1000))
        saidaRef.current = null
        if (contadorRef.current) { clearInterval(contadorRef.current); contadorRef.current = null }
        registrarSaidaFoco(segundos) // ← aqui: evento, roda exatamente uma vez
        setSegundosFora(segundos)
        setFase('voltou')
      }, 150)
    }

    const handleVisibility = () => { document.hidden ? saiu() : voltou() }
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('blur', saiu)
    window.addEventListener('focus', voltou)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('blur', saiu)
      window.removeEventListener('focus', voltou)
      if (contadorRef.current) clearInterval(contadorRef.current)
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  if (fase === 'inativo') return null

  if (fase === 'saindo') {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.92)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>🚨</div>
          <h2 style={{ color: '#ef4444', fontSize: 30, fontWeight: 900, letterSpacing: -1, marginBottom: 16 }}>
            VOCÊ SAIU DO FOCO
          </h2>
          <div style={{ fontSize: 64, fontWeight: 900, color: '#f87171', fontVariantNumeric: 'tabular-nums', marginBottom: 8 }}>
            -{segundosFora}s
          </div>
          <p style={{ color: '#64748b', fontSize: 13 }}>
            Cada segundo fora custa XP e questões...
          </p>
        </div>
      </div>
    )
  }

  return <AlertaRetorno tempoForaMs={segundosFora * 1000} onFechar={() => setFase('inativo')} />
}

export default function App() {
  const { tela, modoFocoAtivo, sessaoGuiadaAtiva, focoLeveAtivo, pomodoroMiniFase } = useAppStore()

  function renderTela() {
    switch (tela) {
      case 'dashboard':     return <Dashboard />
      case 'questoes':      return <Questoes />
      case 'flashcards':    return <Flashcards />
      case 'pomodoro':      return <Pomodoro />
      case 'progresso':     return <Progresso />
      case 'gamificacao':   return <Gamificacao />
      case 'coach':         return <Coach />
      case 'edital':        return <Edital />
      case 'configuracoes': return <Configuracoes />
      case 'material':      return <Placeholder label="Material de Estudo" />
      default:              return <Dashboard />
    }
  }

  // FocoLeveWatcher ativo em qualquer tela, exceto quando ModoFoco já cuida disso
  const emPausa = pomodoroMiniFase === 'em_pausa'
  const focoWatcher = focoLeveAtivo && !modoFocoAtivo && !emPausa && <FocoLeveWatcher />

  if (tela === 'simulado') return <>{focoWatcher}<Simulado /></>
  if (modoFocoAtivo || tela === 'foco') return <ModoFoco />
  if (sessaoGuiadaAtiva) return <>{focoWatcher}<SessaoGuiada /></>

  return (
    <div className="layout">
      {focoWatcher}
      <Sidebar />
      <div className="main-content">
        <TopBar />
        {renderTela()}
      </div>
    </div>
  )
}
