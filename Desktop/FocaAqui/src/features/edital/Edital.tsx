import { useRef, useState } from 'react'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { useAppStore, type EditalInfo } from '@/store/appStore'

const PROMPT = `Você é um especialista em concursos públicos brasileiros.
Analise este edital completo e retorne APENAS um JSON válido (sem markdown externo):
{
  "cargo": "nome completo do cargo",
  "banca": "nome da banca organizadora",
  "dataProva": "YYYY-MM-DD (data da prova objetiva, ou '' se não informada)",
  "vagas": 0,
  "salario": "R$ X.XXX,XX (salário inicial)",
  "materias": [
    {
      "nome": "nome da matéria",
      "peso": 10,
      "topicos": ["tópico 1", "tópico 2"]
    }
  ],
  "plano": [
    {
      "semana": 1,
      "foco": "descrição do foco da semana",
      "materias": ["Matéria A"],
      "metaQuestoes": 50
    }
  ],
  "observacoes": "pontos importantes do edital (pré-requisitos, documentos, etc.)"
}

Regras:
- Extraia TODAS as matérias do conteúdo programático
- Gere um plano de estudos semanal até a data da prova (ou 16 semanas se sem data)
- Priorize matérias com maior peso e mais cobradas em concursos similares
- metaQuestoes por semana entre 30 e 100 conforme intensidade
- plano deve ser realista e crescente em intensidade`

function diasAteFim(dataProva: string): number | null {
  if (!dataProva) return null
  const diff = new Date(dataProva).getTime() - Date.now()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

function formatarData(iso: string): string {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export function Edital() {
  const { apiKey, geminiModel, edital, setEdital } = useAppStore()
  const [analisando, setAnalisando] = useState(false)
  const [erro, setErro] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function processarPDF(file: File) {
    if (!apiKey) { setErro('Configure a Gemini API Key nas Configurações.'); return }
    if (file.size > 20 * 1024 * 1024) { setErro('PDF maior que 20MB. Tente um arquivo menor.'); return }

    setAnalisando(true)
    setErro('')

    try {
      const buffer = await file.arrayBuffer()
      const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)))

      const genAI = new GoogleGenerativeAI(apiKey)
      const model = genAI.getGenerativeModel({ model: geminiModel }, { apiVersion: 'v1beta' })

      const result = await model.generateContent([
        { inlineData: { mimeType: 'application/pdf', data: base64 } },
        PROMPT,
      ])

      const text = result.response.text()
      const match = text.match(/\{[\s\S]*\}/)
      if (!match) throw new Error('Resposta inválida da IA — tente novamente.')

      const parsed = JSON.parse(match[0]) as EditalInfo
      parsed.nomeArquivo = file.name
      setEdital(parsed)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao analisar o edital.')
    }

    setAnalisando(false)
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) processarPDF(f)
    e.target.value = ''
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f?.type === 'application/pdf') processarPDF(f)
    else setErro('Apenas arquivos PDF são aceitos.')
  }

  // ─── Sem edital analisado ────────────────────────────────────────────────
  if (!edital) {
    return (
      <div className="page fade-in" style={{ maxWidth: 640, margin: '0 auto' }}>
        <h2 style={{ fontWeight: 700, fontSize: 20, marginBottom: 8 }}>📄 Edital do Concurso</h2>
        <p className="text-secondary text-sm mb-4">
          Faça upload do PDF do edital. A IA extrai matérias, pesos e datas, e gera um plano de estudos personalizado.
        </p>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          style={{
            border: `2px dashed ${dragOver ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: 16,
            padding: '48px 32px',
            textAlign: 'center',
            cursor: 'pointer',
            background: dragOver ? 'rgba(37,99,235,0.05)' : 'transparent',
            transition: 'all 0.2s',
          }}
        >
          <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>
            {analisando ? '⏳ Analisando edital...' : 'Arraste o PDF aqui'}
          </div>
          <div className="text-secondary text-sm mb-4">
            {analisando
              ? 'O Gemini está lendo o edital completo. Pode levar 20-40 segundos.'
              : 'ou clique para selecionar o arquivo (máx. 20MB)'}
          </div>
          {!analisando && (
            <button className="btn btn-primary" onClick={(e) => { e.stopPropagation(); inputRef.current?.click() }}>
              Selecionar PDF
            </button>
          )}
          {analisando && (
            <div className="dot-loading" style={{ justifyContent: 'center' }}>
              <span /><span /><span />
            </div>
          )}
        </div>

        <input ref={inputRef} type="file" accept="application/pdf" style={{ display: 'none' }} onChange={onFileChange} />

        {erro && (
          <div style={{ marginTop: 16, color: 'var(--danger)', fontSize: 13, padding: '10px 14px', background: 'rgba(239,68,68,0.08)', borderRadius: 8, border: '1px solid rgba(239,68,68,0.2)' }}>
            ❌ {erro}
          </div>
        )}

        {!apiKey && (
          <div style={{ marginTop: 16, fontSize: 13, color: 'var(--warning)', padding: '10px 14px', background: 'rgba(245,158,11,0.08)', borderRadius: 8 }}>
            ⚠️ Configure a Gemini API Key nas Configurações para usar esta funcionalidade.
          </div>
        )}
      </div>
    )
  }

  // ─── Edital analisado ────────────────────────────────────────────────────
  const dias = diasAteFim(edital.dataProva)
  const semanas = edital.plano?.length ?? 0

  return (
    <div className="page fade-in">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontWeight: 800, fontSize: 22, marginBottom: 4 }}>{edital.cargo}</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-blue">{edital.banca}</span>
            {edital.vagas > 0 && <span className="badge badge-yellow">{edital.vagas} vagas</span>}
            {edital.salario && <span className="badge badge-green">{edital.salario}</span>}
          </div>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={() => { setEdital(null) }}>
          ↩ Novo Edital
        </button>
      </div>

      {/* Countdown */}
      {edital.dataProva && (
        <div className="card mb-4" style={{
          background: dias !== null && dias < 30
            ? 'rgba(239,68,68,0.08)' : dias !== null && dias < 90
            ? 'rgba(245,158,11,0.08)' : 'rgba(37,99,235,0.08)',
          borderColor: dias !== null && dias < 30
            ? 'rgba(239,68,68,0.3)' : dias !== null && dias < 90
            ? 'rgba(245,158,11,0.3)' : 'rgba(37,99,235,0.3)',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: 36, fontWeight: 900, color: dias !== null && dias < 30 ? 'var(--danger)' : dias !== null && dias < 90 ? 'var(--warning)' : 'var(--primary)' }}>
            {dias !== null ? `${dias} dias` : '—'}
          </div>
          <div className="text-secondary text-sm">para a prova · {formatarData(edital.dataProva)}</div>
        </div>
      )}

      <div className="grid-2 mb-4" style={{ gap: 16 }}>
        {/* Matérias */}
        <div className="card" style={{ gridColumn: edital.plano?.length ? 'auto' : '1 / -1' }}>
          <div className="card-title mb-3">📚 Conteúdo Programático</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {edital.materias.map((m, i) => (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{m.nome}</span>
                  {m.peso > 0 && <span className="badge badge-blue">peso {m.peso}</span>}
                </div>
                {m.topicos.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {m.topicos.map((t, j) => (
                      <span key={j} style={{ fontSize: 11, background: 'var(--bg-dark)', border: '1px solid var(--border)', borderRadius: 4, padding: '2px 6px', color: 'var(--text-secondary)' }}>
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Plano semanal */}
        {edital.plano?.length > 0 && (
          <div className="card" style={{ overflowY: 'auto', maxHeight: 480 }}>
            <div className="card-title mb-3">📅 Plano de Estudos — {semanas} semanas</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {edital.plano.map((s) => (
                <div key={s.semana} style={{ padding: '10px 12px', background: 'var(--bg-dark)', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>Semana {s.semana}</span>
                    <span className="badge badge-yellow">{s.metaQuestoes} questões</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>{s.foco}</div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {s.materias.map((m, i) => (
                      <span key={i} className="badge badge-blue" style={{ fontSize: 10 }}>{m}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Observações */}
      {edital.observacoes && (
        <div className="card mb-4" style={{ background: 'rgba(245,158,11,0.06)', borderColor: 'rgba(245,158,11,0.2)' }}>
          <div className="card-title mb-2" style={{ color: 'var(--warning)' }}>⚠️ Pontos Importantes</div>
          <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--text-secondary)' }}>{edital.observacoes}</p>
        </div>
      )}

      {/* Arquivo */}
      <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
        Analisado a partir de: {edital.nomeArquivo}
        {' · '}
        <button
          onClick={() => inputRef.current?.click()}
          style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: 11 }}
        >
          Atualizar com novo PDF
        </button>
      </div>
      <input ref={inputRef} type="file" accept="application/pdf" style={{ display: 'none' }} onChange={onFileChange} />
    </div>
  )
}
