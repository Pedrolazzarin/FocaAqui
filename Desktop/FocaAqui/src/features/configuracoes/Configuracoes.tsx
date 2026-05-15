import { useState } from 'react'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { useAppStore } from '@/store/appStore'
import { db } from '@/db/schema'

// Modelos candidatos em ordem de preferência
const MODELOS_CANDIDATOS = [
  { model: 'gemini-1.5-flash',        apiVersion: 'v1beta' as const },
  { model: 'gemini-1.5-flash-latest', apiVersion: 'v1beta' as const },
  { model: 'gemini-1.5-flash-8b',     apiVersion: 'v1beta' as const },
  { model: 'gemini-1.5-pro',          apiVersion: 'v1beta' as const },
  { model: 'gemini-1.0-pro',          apiVersion: 'v1'     as const },
  { model: 'gemini-pro',              apiVersion: 'v1'     as const },
]

async function detectarModelo(key: string): Promise<string> {
  // 1. Busca lista real de modelos disponíveis na conta
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`
  )
  if (!res.ok) throw new Error(`Erro ao listar modelos: ${res.status}`)
  const data = await res.json()

  const disponíveis: string[] = (data.models ?? [])
    .filter((m: any) =>
      (m.supportedGenerationMethods ?? []).includes('generateContent')
    )
    .map((m: any) => m.name.replace('models/', ''))

  // 2. Escolhe o melhor da lista de preferências
  for (const candidato of MODELOS_CANDIDATOS) {
    if (disponíveis.includes(candidato.model)) return candidato.model
  }

  // 3. Fallback: usa o primeiro disponível que suporte generateContent
  if (disponíveis.length > 0) return disponíveis[0]

  throw new Error(`Nenhum modelo disponível. Modelos encontrados: ${disponíveis.join(', ') || 'nenhum'}`)
}

export function Configuracoes() {
  const { apiKey, setApiKey, geminiModel, setGeminiModel, nome, setNome } = useAppStore()
  const [keyInput, setKeyInput] = useState(apiKey)
  const [mostrarKey, setMostrarKey] = useState(false)
  const [testando, setTestando] = useState(false)
  const [statusKey, setStatusKey] = useState<'idle' | 'ok' | 'erro'>('idle')
  const [erroMsg, setErroMsg] = useState('')
  const [modeloDetectado, setModeloDetectado] = useState(geminiModel)

  async function testarKey() {
    if (!keyInput.trim()) return
    setTestando(true)
    setStatusKey('idle')
    setErroMsg('')
    try {
      const modelo = await detectarModelo(keyInput.trim())
      setModeloDetectado(modelo)

      // Confirma que o modelo funciona de verdade
      const genAI = new GoogleGenerativeAI(keyInput.trim())
      const m = genAI.getGenerativeModel({ model: modelo }, { apiVersion: 'v1beta' })
      await m.generateContent('ok')

      setStatusKey('ok')
      setApiKey(keyInput.trim())
      setGeminiModel(modelo)
    } catch (e: unknown) {
      setStatusKey('erro')
      setErroMsg(e instanceof Error ? e.message : String(e))
    }
    setTestando(false)
  }

  async function exportarDados() {
    const questoes = await db.questoes.toArray()
    const flashcards = await db.flashcards.toArray()
    const estatisticas = await db.estatisticas.toArray()
    const backup = { versao: '1.0.0', dataBackup: new Date().toISOString(), questoes, flashcards, estatisticas }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `foca-aqui-backup-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function importarDados(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const dados = JSON.parse(text)
      if (dados.questoes) await db.questoes.bulkPut(dados.questoes)
      if (dados.flashcards) await db.flashcards.bulkPut(dados.flashcards)
      if (dados.estatisticas) await db.estatisticas.bulkPut(dados.estatisticas)
      alert('Backup importado com sucesso!')
      window.location.reload()
    } catch {
      alert('Erro ao importar. Verifique o arquivo.')
    }
  }

  async function limparDados() {
    if (!confirm('Apaga TODOS os dados de questões e flashcards. Tem certeza?')) return
    await Promise.all([db.questoes.clear(), db.flashcards.clear(), db.estatisticas.clear()])
    alert('Dados limpos.')
    window.location.reload()
  }

  return (
    <div className="page fade-in">
      {/* API Key */}
      <div className="card mb-4">
        <div className="card-title mb-3">🤖 Google Gemini API Key (Grátis)</div>
        <p className="text-secondary text-sm mb-3">
          Para análise de explicações e Chat Coach. <strong>Grátis</strong> — 1 milhão de tokens/dia, sem cartão. Salva localmente.
        </p>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <input
            className="input"
            type={mostrarKey ? 'text' : 'password'}
            placeholder="AIza..."
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
          />
          <button className="btn btn-secondary btn-sm" onClick={() => setMostrarKey((v) => !v)}>
            {mostrarKey ? '🙈' : '👁️'}
          </button>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={testarKey} disabled={testando || !keyInput.trim()}>
            {testando ? 'Testando...' : '🔌 Testar Conexão'}
          </button>
          <button className="btn btn-primary" onClick={() => { setApiKey(keyInput.trim()); alert('Salvo!') }} disabled={!keyInput.trim()}>
            Salvar
          </button>
          {statusKey === 'ok' && <span className="text-success text-sm">✅ Conectado! Modelo: {modeloDetectado}</span>}
          {statusKey === 'erro' && <span className="text-danger text-sm">❌ Erro</span>}
        </div>
        {statusKey === 'erro' && erroMsg && (
          <div style={{ marginTop: 8, padding: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 6 }}>
            <p className="text-sm text-danger" style={{ wordBreak: 'break-all' }}>{erroMsg}</p>
          </div>
        )}
        <div style={{ marginTop: 12, padding: 10, background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 6 }}>
          <p className="text-sm" style={{ color: 'var(--warning)' }}>
            ⚠️ Sem API Key: análise usa modo simplificado local. Chat Coach fica desabilitado.
          </p>
        </div>
        <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ marginTop: 12, display: 'inline-flex' }}>
          🔗 Obter API Key grátis (aistudio.google.com)
        </a>
      </div>

      {/* Perfil */}
      <div className="card mb-4">
        <div className="card-title mb-3">👤 Perfil</div>
        <label className="text-sm text-muted mb-1" style={{ display: 'block' }}>Seu nome</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Seu nome" style={{ maxWidth: 240 }} />
        </div>
      </div>

      {/* Backup */}
      <div className="card">
        <div className="card-title mb-3">💾 Backup & Dados</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={exportarDados}>📥 Exportar Backup</button>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            📤 Importar Backup
            <input type="file" accept=".json" style={{ display: 'none' }} onChange={importarDados} />
          </label>
          <button className="btn btn-danger" onClick={limparDados}>🗑️ Limpar Tudo</button>
        </div>
        <p className="text-muted text-sm mt-3">
          Dados ficam no IndexedDB local. Faça backup regularmente para não perder progresso.
        </p>
      </div>
    </div>
  )
}
