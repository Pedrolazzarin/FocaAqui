import { useState, useEffect, useRef } from 'react'
import { db } from '@/db/schema'
import { useAppStore } from '@/store/appStore'

type Estado = 'trabalho' | 'pausa_curta' | 'pausa_longa' | 'parado'

const hoje = new Date().toISOString().split('T')[0]

function tocarSom(tipo: 'completo' | 'alerta') {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    if (tipo === 'completo') {
      osc.frequency.setValueAtTime(440, ctx.currentTime)
      osc.frequency.setValueAtTime(554, ctx.currentTime + 0.15)
      osc.frequency.setValueAtTime(659, ctx.currentTime + 0.3)
      gain.gain.setValueAtTime(0.3, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8)
      osc.start(); osc.stop(ctx.currentTime + 0.8)
    } else {
      osc.frequency.setValueAtTime(220, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 1.2)
      gain.gain.setValueAtTime(0.25, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2)
      osc.start(); osc.stop(ctx.currentTime + 1.2)
    }
  } catch {}
}

export function Pomodoro() {
  const { addPomodoro, addXP } = useAppStore()
  const [tempoTrabalho, setTempoTrabalho] = useState(25)
  const [tempoPausaCurta, setTempoPausaCurta] = useState(5)
  const [tempoPausaLonga, setTempoPausaLonga] = useState(15)
  const [estado, setEstado] = useState<Estado>('parado')
  const [segundosRestantes, setSegundosRestantes] = useState(25 * 60)
  const [pomodorosHoje, setPomodorosHoje] = useState(0)
  const [totalPomodoros, setTotalPomodoros] = useState(0)
  const [rodando, setRodando] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    loadStats()
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [])

  async function loadStats() {
    const dia = await db.estatisticas.get(hoje)
    setPomodorosHoje(dia?.pomodoros ?? 0)
    const total = await db.sessoes.where('tipo').equals('pomodoro').count()
    setTotalPomodoros(total)
  }

  function iniciar() {
    if (estado === 'parado') {
      setEstado('trabalho')
      setSegundosRestantes(tempoTrabalho * 60)
    }
    setRodando(true)
    intervalRef.current = setInterval(() => {
      setSegundosRestantes((s) => {
        if (s <= 1) {
          clearInterval(intervalRef.current!)
          handleCompleto()
          return 0
        }
        return s - 1
      })
    }, 1000)
  }

  function pausar() {
    setRodando(false)
    if (intervalRef.current) clearInterval(intervalRef.current)
  }

  function resetar() {
    pausar()
    setEstado('parado')
    setSegundosRestantes(tempoTrabalho * 60)
  }

  async function handleCompleto() {
    tocarSom('completo')
    setRodando(false)

    if (estado === 'trabalho') {
      const novoTotal = totalPomodoros + 1
      setTotalPomodoros(novoTotal)
      setPomodorosHoje((p) => p + 1)
      addPomodoro()

      const dia = await db.estatisticas.get(hoje)
      if (dia) {
        await db.estatisticas.update(hoje, {
          pomodoros: dia.pomodoros + 1,
          minutos: dia.minutos + tempoTrabalho,
          xp: dia.xp + 50,
        })
      } else {
        await db.estatisticas.add({
          data: hoje,
          minutos: tempoTrabalho,
          questoes: 0,
          acertos: 0,
          flashcards: 0,
          pomodoros: 1,
          xp: 50,
        })
      }

      const proxEstado: Estado = novoTotal % 4 === 0 ? 'pausa_longa' : 'pausa_curta'
      setEstado(proxEstado)
      setSegundosRestantes((proxEstado === 'pausa_longa' ? tempoPausaLonga : tempoPausaCurta) * 60)
    } else {
      setEstado('trabalho')
      setSegundosRestantes(tempoTrabalho * 60)
    }
  }

  const minutos = Math.floor(segundosRestantes / 60)
  const segundos = segundosRestantes % 60
  const totalSeg = estado === 'trabalho' ? tempoTrabalho * 60
    : estado === 'pausa_longa' ? tempoPausaLonga * 60
    : tempoPausaCurta * 60
  const pct = totalSeg > 0 ? ((totalSeg - segundosRestantes) / totalSeg) * 100 : 0

  const corTimer = segundosRestantes > 15 * 60 ? 'verde'
    : segundosRestantes > 5 * 60 ? 'amarelo' : 'vermelho'

  const labelEstado = estado === 'trabalho' ? '🍅 Foco'
    : estado === 'pausa_curta' ? '☕ Pausa Curta'
    : estado === 'pausa_longa' ? '🌴 Pausa Longa'
    : '⏸️ Aguardando'

  return (
    <div className="page fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div className="card" style={{ maxWidth: 480, width: '100%', textAlign: 'center', padding: 36 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
          {labelEstado}
        </div>

        <div className={`timer-display ${corTimer}`} style={{ margin: '16px 0' }}>
          {String(minutos).padStart(2, '0')}:{String(segundos).padStart(2, '0')}
        </div>

        <div className="progress-bar" style={{ height: 8, marginBottom: 24 }}>
          <div
            className={`progress-fill ${corTimer === 'vermelho' ? 'red' : corTimer === 'amarelo' ? 'yellow' : 'green'}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 24 }}>
          {!rodando ? (
            <button className="btn btn-primary btn-lg" onClick={iniciar}>▶️ Iniciar</button>
          ) : (
            <button className="btn btn-secondary btn-lg" onClick={pausar}>⏸️ Pausar</button>
          )}
          <button className="btn btn-secondary btn-lg" onClick={resetar}>🔄 Resetar</button>
        </div>

        <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
          <div className="stat-chip">🍅 Hoje: {pomodorosHoje}</div>
          <div className="stat-chip">📊 Total: {totalPomodoros}</div>
        </div>
      </div>

      <div className="card mt-4" style={{ maxWidth: 480, width: '100%' }}>
        <div className="card-title mb-3">⚙️ Configurações</div>
        <div className="grid-3" style={{ gap: 12 }}>
          <ConfigItem label="Foco (min)" value={tempoTrabalho} onChange={setTempoTrabalho} min={1} max={90} />
          <ConfigItem label="Pausa curta" value={tempoPausaCurta} onChange={setTempoPausaCurta} min={1} max={30} />
          <ConfigItem label="Pausa longa" value={tempoPausaLonga} onChange={setTempoPausaLonga} min={5} max={60} />
        </div>
      </div>
    </div>
  )
}

function ConfigItem({ label, value, onChange, min, max }: {
  label: string; value: number; onChange: (v: number) => void; min: number; max: number
}) {
  return (
    <div>
      <div className="text-sm text-muted mb-1">{label}</div>
      <input
        type="number"
        className="input"
        style={{ textAlign: 'center' }}
        value={value}
        min={min} max={max}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}
