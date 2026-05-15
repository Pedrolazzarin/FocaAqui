import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Tela =
  | 'dashboard'
  | 'questoes'
  | 'flashcards'
  | 'pomodoro'
  | 'foco'
  | 'progresso'
  | 'simulado'
  | 'gamificacao'
  | 'coach'
  | 'material'
  | 'edital'
  | 'configuracoes'

export interface EditalMateria {
  nome: string
  peso: number
  topicos: string[]
}

export interface EditalSemana {
  semana: number
  foco: string
  materias: string[]
  metaQuestoes: number
}

export interface EditalInfo {
  cargo: string
  banca: string
  dataProva: string
  vagas: number
  salario: string
  materias: EditalMateria[]
  plano: EditalSemana[]
  observacoes: string
  nomeArquivo: string
}

export interface CoachMsg { role: 'user' | 'assistant'; content: string }

export interface PlanoDia {
  data: string // YYYY-MM-DD
  resumo: string
  materias: string[]
  topicos: string[]
  teoria: string
}

const COACH_INITIAL: CoachMsg[] = [
  { role: 'assistant', content: 'Olá! Sou seu coach para o SEFA-RS. Posso gerar questões, flashcards, resumos e te ajudar a focar no que mais cai na prova. O que precisa hoje?' },
]

interface AppState {
  tela: Tela
  setTela: (t: Tela) => void

  modoFocoAtivo: boolean
  setModoFoco: (v: boolean) => void

  // sessão de foco atual
  focoSaidasHoje: number
  focoTotalPerdidoHoje: number // segundos
  registrarSaidaFoco: (segundos: number) => void

  // gamificação em memória
  xp: number
  nivel: number
  streak: number
  addXP: (v: number) => void

  // coach
  coachMsgs: CoachMsg[]
  setCoachMsgs: (msgs: CoachMsg[]) => void

  // plano do dia
  planoDia: PlanoDia | null
  setPlanoDia: (p: PlanoDia | null) => void
  sessaoGuiadaAtiva: boolean
  setSessaoGuiada: (v: boolean) => void
  filtroSessao: string | null
  setFiltroSessao: (f: string | null) => void

  // mini pomodoro (roda no TopBar, persiste entre telas)
  pomodoroMiniAtivo: boolean
  pomodoroMiniMinutos: number
  pomodoroMiniSegundos: number
  pomodoroMiniFase: 'trabalhando' | 'disponivel_pausa' | 'em_pausa' | 'alerta_retorno'
  setPomodoroMini: (ativo: boolean, minutos?: number) => void
  setPomodoroMiniSegundos: (s: number) => void
  setPomodoroMiniFase: (f: 'trabalhando' | 'disponivel_pausa' | 'em_pausa' | 'alerta_retorno') => void

  // foco leve (detecta troca de aba sem tomar tela cheia)
  focoLeveAtivo: boolean
  setFocoLeve: (v: boolean) => void

  // edital
  edital: EditalInfo | null
  setEdital: (e: EditalInfo | null) => void

  // perfil
  nome: string
  apiKey: string
  geminiModel: string
  setApiKey: (k: string) => void
  setGeminiModel: (m: string) => void
  setNome: (n: string) => void

  // pomodoro
  pomodoroCount: number
  addPomodoro: () => void
}

function calcNivel(xp: number) {
  const niveis = [0, 500, 1500, 3000, 5000, 8000, 12000, 18000, 25000, 35000, 50000]
  let n = 1
  for (let i = 0; i < niveis.length; i++) {
    if (xp >= niveis[i]) n = i + 1
  }
  return Math.min(n, 20)
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      tela: 'dashboard',
      setTela: (t) => set({ tela: t }),

      modoFocoAtivo: false,
      setModoFoco: (v) => set({ modoFocoAtivo: v }),

      focoSaidasHoje: 0,
      focoTotalPerdidoHoje: 0,
      registrarSaidaFoco: (segundos) =>
        set((s) => ({
          focoSaidasHoje: s.focoSaidasHoje + 1,
          focoTotalPerdidoHoje: s.focoTotalPerdidoHoje + segundos,
        })),

      xp: 0,
      nivel: 1,
      streak: 0,
      addXP: (v) =>
        set((s) => {
          const novoXP = s.xp + v
          return { xp: novoXP, nivel: calcNivel(novoXP) }
        }),

      coachMsgs: COACH_INITIAL,
      setCoachMsgs: (msgs) => set({ coachMsgs: msgs }),

      planoDia: null,
      setPlanoDia: (p) => set({ planoDia: p }),
      sessaoGuiadaAtiva: false,
      setSessaoGuiada: (v) => set({ sessaoGuiadaAtiva: v }),
      filtroSessao: null,
      setFiltroSessao: (f) => set({ filtroSessao: f }),

      pomodoroMiniAtivo: false,
      pomodoroMiniMinutos: 25,
      pomodoroMiniSegundos: 25 * 60,
      pomodoroMiniFase: 'trabalhando',
      setPomodoroMini: (ativo, minutos) =>
        set((s) => ({
          pomodoroMiniAtivo: ativo,
          pomodoroMiniMinutos: minutos ?? s.pomodoroMiniMinutos,
          pomodoroMiniSegundos: (minutos ?? s.pomodoroMiniMinutos) * 60,
          pomodoroMiniFase: 'trabalhando',
        })),
      setPomodoroMiniSegundos: (s) => set({ pomodoroMiniSegundos: s }),
      setPomodoroMiniFase: (f) => set({ pomodoroMiniFase: f }),

      focoLeveAtivo: false,
      setFocoLeve: (v) => set({ focoLeveAtivo: v }),

      edital: null,
      setEdital: (e) => set({ edital: e }),

      nome: 'Pedro',
      apiKey: '',
      geminiModel: 'gemini-1.5-flash',
      setApiKey: (k) => set({ apiKey: k }),
      setGeminiModel: (m) => set({ geminiModel: m }),
      setNome: (n) => set({ nome: n }),

      pomodoroCount: 0,
      addPomodoro: () =>
        set((s) => {
          get().addXP(50)
          return { pomodoroCount: s.pomodoroCount + 1 }
        }),
    }),
    {
      name: 'foca-aqui-store',
      partialize: (s) => ({
        tela: s.tela,
        xp: s.xp,
        nivel: s.nivel,
        streak: s.streak,
        nome: s.nome,
        apiKey: s.apiKey,
        geminiModel: s.geminiModel,
        pomodoroCount: s.pomodoroCount,
        focoSaidasHoje: s.focoSaidasHoje,
        focoTotalPerdidoHoje: s.focoTotalPerdidoHoje,
        coachMsgs: s.coachMsgs,
        planoDia: s.planoDia,
        edital: s.edital,
        // estados transientes NÃO persistem:
        // sessaoGuiadaAtiva, modoFocoAtivo, pomodoroMiniAtivo,
        // pomodoroMiniMinutos, focoLeveAtivo, filtroSessao
      }),
    }
  )
)
