import Dexie, { type EntityTable } from 'dexie'

export interface Questao {
  id: string
  materia: string
  topico: string
  banca: string
  ano: string
  dificuldade: 'Fácil' | 'Média' | 'Difícil'
  enunciado: string
  alternativas: string[]
  gabarito: string
  explicacao: string
  tags: string[]
  // progresso do usuário
  tentativas: number
  acertos: number
  ultimaTentativa?: number
  pontuacaoMedia: number // 0 a 1
}

export interface Flashcard {
  id: string
  deck: string
  frente: string
  verso: string
  tags: string[]
  proximaRevisao: number // timestamp
  intervalo: number // dias
  facilidade: number // fator Anki
  repeticoes: number
  criadoEm: number
  ultimaRevisao?: number
}

export interface SessaoEstudo {
  id: string
  data: number // timestamp início
  duracao: number // minutos
  tipo: 'pomodoro' | 'questoes' | 'flashcards' | 'simulado' | 'foco'
  questoesRespondidas: number
  acertos: number
  pomodorosCompletos: number
  saidasFoco: number
  xpGanho: number
}

export interface EstatisticaDia {
  data: string // ISO 'YYYY-MM-DD'
  minutos: number
  questoes: number
  acertos: number
  flashcards: number
  pomodoros: number
  xp: number
}

export interface UserProfile {
  id: 1
  nome: string
  nivel: number
  xp: number
  streak: number
  ultimoEstudo?: string // ISO date
  badges: string[]
  apiKey: string
  configuracoes: {
    pomodoroTempo: number
    pausaCurta: number
    pausaLonga: number
    som: boolean
    notificacoes: boolean
    tema: 'dark' | 'light'
  }
}

export class FocaDB extends Dexie {
  questoes!: EntityTable<Questao, 'id'>
  flashcards!: EntityTable<Flashcard, 'id'>
  sessoes!: EntityTable<SessaoEstudo, 'id'>
  estatisticas!: EntityTable<EstatisticaDia, 'data'>
  perfil!: EntityTable<UserProfile, 'id'>

  constructor() {
    super('FocaAqui')
    this.version(1).stores({
      questoes: 'id, materia, topico, banca, dificuldade',
      flashcards: 'id, deck, proximaRevisao',
      sessoes: 'id, data, tipo',
      estatisticas: 'data',
      perfil: 'id',
    })
  }
}

export const db = new FocaDB()

// Seed: cria perfil padrão se não existir
export async function initDB() {
  const perfil = await db.perfil.get(1)
  if (!perfil) {
    await db.perfil.add({
      id: 1,
      nome: 'Pedro',
      nivel: 1,
      xp: 0,
      streak: 0,
      badges: [],
      apiKey: '',
      configuracoes: {
        pomodoroTempo: 25,
        pausaCurta: 5,
        pausaLonga: 15,
        som: true,
        notificacoes: true,
        tema: 'dark',
      },
    })
  }

  // Seed com questões de exemplo se banco vazio
  const count = await db.questoes.count()
  if (count === 0) {
    await db.questoes.bulkAdd(QUESTOES_SEED)
  }
}

const QUESTOES_SEED: Questao[] = [
  {
    id: 'q1',
    materia: 'Contabilidade Geral',
    topico: 'Depreciação',
    banca: 'FUNDATEC',
    ano: '2018',
    dificuldade: 'Média',
    enunciado:
      'Uma empresa adquiriu um equipamento por R$ 100.000, com valor residual de R$ 10.000 e vida útil de 10 anos. Pelo método linear, qual o valor da depreciação anual?',
    alternativas: [
      'a) R$ 10.000',
      'b) R$ 9.000',
      'c) R$ 11.000',
      'd) R$ 8.000',
      'e) R$ 12.000',
    ],
    gabarito: 'b',
    explicacao:
      'Pelo método linear: (Custo - Valor Residual) / Vida Útil = (100.000 - 10.000) / 10 = R$ 9.000 por ano. O valor residual é subtraído antes de dividir pela vida útil.',
    tags: ['depreciacao', 'metodo-linear', 'ativo-imobilizado'],
    tentativas: 0,
    acertos: 0,
    pontuacaoMedia: 0,
  },
  {
    id: 'q2',
    materia: 'Contabilidade Geral',
    topico: 'Depreciação',
    banca: 'FCC',
    ano: '2019',
    dificuldade: 'Difícil',
    enunciado:
      'Pelo método da soma dos dígitos dos anos, um bem com vida útil de 4 anos tem seu segundo ano de depreciação calculado com a fração:',
    alternativas: [
      'a) 4/10',
      'b) 3/10',
      'c) 2/10',
      'd) 1/10',
      'e) 5/10',
    ],
    gabarito: 'b',
    explicacao:
      'Soma dos dígitos = 1+2+3+4 = 10. Os anos são distribuídos de forma decrescente: 1º ano = 4/10, 2º ano = 3/10, 3º ano = 2/10, 4º ano = 1/10.',
    tags: ['depreciacao', 'soma-digitos', 'ativo-imobilizado'],
    tentativas: 0,
    acertos: 0,
    pontuacaoMedia: 0,
  },
  {
    id: 'q3',
    materia: 'Direito Tributário',
    topico: 'Competência Tributária',
    banca: 'FUNDATEC',
    ano: '2021',
    dificuldade: 'Média',
    enunciado:
      'Segundo a Constituição Federal, o imposto sobre transmissão "causa mortis" e doação de quaisquer bens ou direitos é de competência:',
    alternativas: [
      'a) Federal',
      'b) Estadual',
      'c) Municipal',
      'd) Distrital, quando se tratar de bens imóveis',
      'e) Estadual e Municipal, conforme o tipo de bem',
    ],
    gabarito: 'b',
    explicacao:
      'O ITCMD (Imposto sobre Transmissão Causa Mortis e Doação) é de competência dos Estados e do Distrito Federal, conforme art. 155, I da CF/88.',
    tags: ['itcmd', 'competencia-tributaria', 'estados'],
    tentativas: 0,
    acertos: 0,
    pontuacaoMedia: 0,
  },
  {
    id: 'q4',
    materia: 'Contabilidade Geral',
    topico: 'Provisões',
    banca: 'FUNDATEC',
    ano: '2020',
    dificuldade: 'Difícil',
    enunciado:
      'A empresa XYZ possui um processo judicial com probabilidade provável de perda estimada em R$ 50.000. Como deve ser contabilizado?',
    alternativas: [
      'a) Não é necessário contabilizar, apenas divulgar em nota',
      'b) Débito em Despesa com Provisão / Crédito em Provisão para Contingências',
      'c) Débito em Provisão para Contingências / Crédito em Receita',
      'd) Apenas menção em nota explicativa',
      'e) Débito em Ativo / Crédito em Passivo Contingente',
    ],
    gabarito: 'b',
    explicacao:
      'Quando a perda é PROVÁVEL e mensurável, deve-se constituir provisão: Débito em Despesa com Provisão para Contingências (resultado) e Crédito em Provisão para Contingências (passivo). Perdas possíveis apenas exigem divulgação em nota.',
    tags: ['provisoes', 'contingencias', 'passivo'],
    tentativas: 0,
    acertos: 0,
    pontuacaoMedia: 0,
  },
  {
    id: 'q5',
    materia: 'Direito Constitucional',
    topico: 'Direitos Fundamentais',
    banca: 'CESPE',
    ano: '2022',
    dificuldade: 'Fácil',
    enunciado:
      'Os direitos e garantias fundamentais expressos na Constituição Federal não excluem outros decorrentes do regime e dos princípios por ela adotados, ou dos tratados internacionais em que o Brasil seja parte.',
    alternativas: [
      'a) Certo',
      'b) Errado',
    ],
    gabarito: 'a',
    explicacao:
      'Art. 5º, § 2º da CF/88: "Os direitos e garantias expressos nesta Constituição não excluem outros decorrentes do regime e dos princípios por ela adotados, ou dos tratados internacionais em que a República Federativa do Brasil seja parte."',
    tags: ['direitos-fundamentais', 'constituicao', 'tratados'],
    tentativas: 0,
    acertos: 0,
    pontuacaoMedia: 0,
  },
]
