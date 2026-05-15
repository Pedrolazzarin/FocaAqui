import { useState, useEffect, useRef } from 'react'
import { useAppStore } from '@/store/appStore'

interface Props {
  tempoForaMs: number
  onFechar: () => void
}

function tocarSomAlerta() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.frequency.setValueAtTime(180, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 1.5)
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2)
    osc.start()
    osc.stop(ctx.currentTime + 2)
  } catch {}
}

function candidatosAgora() {
  const hora = new Date().getHours()
  const base = 400
  const variacao = Math.sin((hora / 24) * 2 * Math.PI) * 300 + 200
  return Math.round(base + variacao + (Math.random() * 80 - 40))
}

function formatarTempo(ms: number) {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const seg = s % 60
  if (m > 0) return `${m} minuto${m > 1 ? 's' : ''} e ${seg} segundos`
  return `${seg} segundos`
}

export function AlertaRetorno({ tempoForaMs, onFechar }: Props) {
  const { focoSaidasHoje, focoTotalPerdidoHoje } = useAppStore()
  const candidatos = useRef(candidatosAgora())

  useEffect(() => {
    tocarSomAlerta()
  }, [])

  const questoesPerdidas = Math.round((tempoForaMs / 60000) * 2)
  const flashcardsPerdidos = Math.round((tempoForaMs / 60000) * 3.5)
  const xpPerdido = Math.round((tempoForaMs / 60000) * 10)
  const totalPerdidoHoje = Math.floor(focoTotalPerdidoHoje / 60)

  const mensagem4aSaida = focoSaidasHoje >= 4

  return (
    <div className="alerta-foco-overlay">
      <div className="alerta-foco-modal fade-in">
        {/* Header */}
        <div style={{ fontSize: 32, marginBottom: 8 }}>📵</div>
        <h2 style={{ color: 'var(--danger)', fontSize: 20, fontWeight: 800, marginBottom: 4 }}>
          VOCÊ SAIU DO FOCO
        </h2>
        {focoSaidasHoje >= 2 && (
          <div style={{ fontSize: 12, color: '#ef4444', fontWeight: 600, marginBottom: 8 }}>
            {focoSaidasHoje}ª VEZ HOJE
          </div>
        )}

        <div style={{ fontSize: 28, fontWeight: 700, color: '#f87171', margin: '12px 0' }}>
          ⏱️ {formatarTempo(tempoForaMs)}
        </div>

        <div className="divider" style={{ background: '#1a1a1a' }} />

        {/* Custo da distração */}
        <div style={{ background: '#0a0a0a', borderRadius: 8, padding: '14px', margin: '12px 0' }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>
            O QUE VOCÊ PODERIA TER FEITO:
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-around' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#60a5fa' }}>{questoesPerdidas}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>questões</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#34d399' }}>{flashcardsPerdidos}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>flashcards</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#fbbf24' }}>+{xpPerdido}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>XP potencial</div>
            </div>
          </div>
        </div>

        {totalPerdidoHoje > 0 && (
          <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>
            ⚠️ Hoje você saiu <strong style={{ color: '#f87171' }}>{focoSaidasHoje} {focoSaidasHoje === 1 ? 'vez' : 'vezes'}</strong> — total perdido: <strong style={{ color: '#f87171' }}>{totalPerdidoHoje} min</strong>
          </div>
        )}

        <div className="divider" style={{ background: '#1a1a1a' }} />

        {/* Concorrência */}
        <div style={{ margin: '12px 0' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#f87171', marginBottom: 6 }}>
            💀 SEUS CONCORRENTES NÃO PARARAM.
          </div>
          <div style={{ fontSize: 24, letterSpacing: 1, margin: '6px 0', color: '#475569' }}>
            {'👤'.repeat(Math.min(candidatos.current > 800 ? 14 : 10, 16))}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            ~<strong style={{ color: 'var(--text-primary)' }}>{candidatos.current.toLocaleString()}</strong> candidatos estudando agora
          </div>
        </div>

        <div className="divider" style={{ background: '#1a1a1a' }} />

        {/* Contexto da disputa */}
        <div style={{ display: 'flex', justifyContent: 'space-around', margin: '10px 0', fontSize: 12 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>50</div>
            <div style={{ color: 'var(--text-muted)' }}>vagas SEFA-RS</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 700, color: '#f87171' }}>240:1</div>
            <div style={{ color: 'var(--text-muted)' }}>concorrência</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 700, color: '#4ade80' }}>R$ 21.500</div>
            <div style={{ color: 'var(--text-muted)' }}>salário/mês</div>
          </div>
        </div>

        {mensagem4aSaida && (
          <div style={{ background: '#1a0000', border: '1px solid #7f1d1d', borderRadius: 8, padding: 12, margin: '12px 0', fontSize: 12 }}>
            <strong style={{ color: '#f87171' }}>Padrão detectado:</strong> você saiu {focoSaidasHoje} vezes hoje.
            Quer continuar ou encerrar e voltar descansado?
          </div>
        )}

        <button className="btn btn-primary w-full mt-3" onClick={onFechar} style={{ fontWeight: 700 }}>
          💪 VOLTAR A ESTUDAR
        </button>
      </div>
    </div>
  )
}
