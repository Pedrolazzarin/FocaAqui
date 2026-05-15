import { useState, useEffect, useRef } from 'react'
import { useAppStore } from '@/store/appStore'
import { AlertaRetorno } from './AlertaRetorno'

type FasesFoco = 'configurando' | 'ativo' | 'desistindo'

export function ModoFoco() {
  const { setModoFoco, addXP, setTela, registrarSaidaFoco } = useAppStore()
  const [fase, setFase] = useState<FasesFoco>('configurando')
  const [duracaoMin, setDuracaoMin] = useState(25)
  const [segundosRestantes, setSegundosRestantes] = useState(0)
  const [mostrarAlerta, setMostrarAlerta] = useState(false)
  const [tempoSaida, setTempoSaida] = useState(0)
  const saidaTimestamp = useRef<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  useEffect(() => {
    if (fase !== 'ativo') return

    const saiu = () => {
      if (!saidaTimestamp.current) {
        saidaTimestamp.current = Date.now()
        // Som imediato + notificação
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
        if (Notification.permission === 'granted') {
          new Notification('🔒 Você saiu do Modo Foco!', {
            body: 'Volte agora — você está perdendo XP!',
            silent: true,
          })
        }
      }
    }
    const voltou = () => {
      if (saidaTimestamp.current) {
        const ms = Date.now() - saidaTimestamp.current
        saidaTimestamp.current = null
        const segundos = Math.max(1, Math.round(ms / 1000))
        registrarSaidaFoco(segundos)
        setTempoSaida(ms)
        setMostrarAlerta(true)
      }
    }
    const handleVisibility = () => { document.hidden ? saiu() : voltou() }
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = 'Você tem certeza? O modo foco será encerrado!'
    }

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('blur', saiu)
    window.addEventListener('focus', voltou)
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('blur', saiu)
      window.removeEventListener('focus', voltou)
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [fase])

  function ativar() {
    setSegundosRestantes(duracaoMin * 60)
    setFase('ativo')
    setModoFoco(true)

    document.documentElement.requestFullscreen?.().catch(() => {})

    intervalRef.current = setInterval(() => {
      setSegundosRestantes((s) => {
        if (s <= 1) {
          clearInterval(intervalRef.current!)
          completar()
          return 0
        }
        return s - 1
      })
    }, 1000)
  }

  function completar() {
    addXP(duracaoMin * 2)
    setFase('configurando')
    setModoFoco(false)
    document.exitFullscreen?.().catch(() => {})
    if (intervalRef.current) clearInterval(intervalRef.current)
    alert('🎉 Modo Foco concluído! Você ganhou ' + (duracaoMin * 2) + ' XP!')
  }

  function desistir() {
    setFase('configurando')
    setModoFoco(false)
    document.exitFullscreen?.().catch(() => {})
    if (intervalRef.current) clearInterval(intervalRef.current)
    setTela('dashboard')
  }

  const minutos = Math.floor(segundosRestantes / 60)
  const segundos = segundosRestantes % 60
  const totalSeg = duracaoMin * 60
  const pct = totalSeg > 0 ? ((totalSeg - segundosRestantes) / totalSeg) * 100 : 0
  const corTimer = segundosRestantes > 15 * 60 ? 'verde'
    : segundosRestantes > 5 * 60 ? 'amarelo' : 'vermelho'

  if (fase === 'configurando') {
    return (
      <div className="page fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 40 }}>
        <div className="card" style={{ maxWidth: 480, width: '100%', padding: 36, textAlign: 'center', position: 'relative' }}>
          <button
            onClick={() => setTela('dashboard')}
            style={{ position: 'absolute', top: 12, right: 12, background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 20, cursor: 'pointer', lineHeight: 1 }}
            title="Voltar"
          >✕</button>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🎯</div>
          <h2 style={{ marginBottom: 8 }}>Modo Foco</h2>
          <p className="text-secondary text-sm mb-4">
            Enquanto ativo: detecção de saída de tela, alertas sonoros, registro de distrações.
          </p>

          <div className="mb-4">
            <div className="card-title mb-3">Quanto tempo você compromete?</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              {[25, 50, 90, 120].map((min) => (
                <button
                  key={min}
                  className={`btn ${duracaoMin === min ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setDuracaoMin(min)}
                >
                  {min}min
                </button>
              ))}
            </div>
          </div>

          <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: 14, marginBottom: 20, textAlign: 'left' }}>
            <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 13 }}>⚠️ Se você sair antes, vai:</div>
            <div className="text-sm text-danger">• Perder {duracaoMin * 2} XP potencial</div>
            <div className="text-sm text-danger">• Ficar registrado como "desistência"</div>
            <div className="text-sm text-danger">• Alimentar minha memória de quantas vezes você desistiu</div>
          </div>

          <button className="btn btn-primary btn-lg w-full" onClick={ativar}>
            🔒 Ativar Modo Foco
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      {mostrarAlerta && (
        <AlertaRetorno
          tempoForaMs={tempoSaida}
          onFechar={() => setMostrarAlerta(false)}
        />
      )}

      <div style={{
        position: 'fixed', inset: 0,
        background: 'var(--bg-darker)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        zIndex: 500,
      }}>
        <button
          onClick={() => setFase('desistindo')}
          style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 18, cursor: 'pointer', borderRadius: 6, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          title="Sair do modo foco"
        >✕</button>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--danger)', letterSpacing: 2, marginBottom: 8 }}>
            🔒 MODO FOCO ATIVO
          </div>
          <div className={`timer-display ${corTimer}`}>
            {String(minutos).padStart(2, '0')}:{String(segundos).padStart(2, '0')}
          </div>
          <div className="text-secondary mt-2">{pct.toFixed(0)}% concluído</div>
        </div>

        <div style={{ width: 320 }}>
          <div className="progress-bar" style={{ height: 6 }}>
            <div
              className={`progress-fill ${corTimer === 'vermelho' ? 'red' : corTimer === 'amarelo' ? 'yellow' : 'green'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div style={{ marginTop: 48 }}>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => setFase('desistindo')}
          >
            ⚠️ Desistir (perderá progresso)
          </button>
        </div>

        {fase === 'desistindo' && (
          <div className="overlay">
            <div className="modal" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>⚠️</div>
              <h3 style={{ marginBottom: 8 }}>Você tem certeza?</h3>
              <p className="text-secondary text-sm mb-4">
                Ainda restam {minutos}min. Desistir vai registrar isso e você perderá {duracaoMin * 2} XP.
              </p>
              <div style={{ fontWeight: 700, color: '#f59e0b', marginBottom: 20 }}>
                💪 Você consegue! Só mais {minutos} minutos!
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                <button className="btn btn-danger" onClick={desistir}>Sim, desistir</button>
                <button className="btn btn-primary" onClick={() => setFase('ativo')}>✅ Continuar!</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
