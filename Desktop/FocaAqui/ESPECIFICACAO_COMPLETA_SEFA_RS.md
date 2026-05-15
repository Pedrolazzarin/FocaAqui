# 🎯 ESPECIFICAÇÃO COMPLETA - SEFA-RS ULTIMATE PREP SYSTEM

## INSTRUÇÕES PARA O DESENVOLVEDOR (IA):

Você deve criar um **SISTEMA COMPLETO** de preparação para concursos fiscais com TODAS as especificações abaixo.

**REQUISITOS CRÍTICOS:**
- Projeto React com Vite (build otimizado, HMR em dev, bundle final estático)
- Estrutura modular por feature (dashboard/, questoes/, flashcards/, etc.)
- Design profissional, moderno, responsivo
- Foco MÁXIMO em forçar o usuário a permanecer focado (bloqueios, alertas, vergonha)
- IndexedDB (via Dexie.js) para questões/flashcards — sem limite de 5MB
- LocalStorage apenas para configurações e estado de sessão
- Funciona 100% offline após build (PWA com Service Worker)
- Dependências mínimas e auditadas

---

## 📋 STACK TÉCNICA OBRIGATÓRIA

```
TOOLING:
- Vite 5+ (bundler, dev server com HMR)
- React 18 + TypeScript (tipagem obrigatória em todas entidades)
- React Router v6 (navegação)

ESTILO:
- CSS Modules ou Tailwind CSS (sem CSS global solto)
- CSS3: variáveis, grid, flexbox, animações

PERSISTÊNCIA:
- Dexie.js (wrapper IndexedDB) → questões, flashcards, histórico
- LocalStorage → config, sessão ativa, streak do dia

BROWSER APIs:
- Web Audio API (sons e alertas — sintetizados inline, sem arquivos externos)
- Notification API (notificações desktop)
- Fullscreen API (modo foco e simulado)
- Page Visibility API (detecção de mudança de aba/perda de foco)
- MediaRecorder API (gravação de explicações em áudio)
- Web Speech API / SpeechRecognition (transcrição de áudio para texto)
- Service Worker + Cache API (PWA offline)

QUALIDADE:
- ESLint + Prettier configurados
- Estrutura de pastas por feature, não por tipo de arquivo
```

### Estrutura de Pastas

```
src/
├── features/
│   ├── dashboard/
│   ├── questoes/
│   ├── flashcards/
│   ├── pomodoro/
│   ├── foco/           ← Modo Foco + Alerta de Perda de Foco
│   ├── progresso/
│   ├── simulado/
│   ├── gamificacao/
│   ├── coach/
│   └── configuracoes/
├── store/              ← Estado global (Zustand ou Context)
├── db/                 ← Schema Dexie + migrations
├── hooks/              ← usePomodoro, useFoco, useXP, etc.
└── shared/             ← Componentes UI reutilizáveis
```

---

## 🎨 DESIGN SYSTEM

### Cores (Dark Theme Profissional)

```css
--primary: #2563eb (azul principal)
--primary-dark: #1e40af
--secondary: #10b981 (verde sucesso)
--danger: #ef4444 (vermelho)
--warning: #f59e0b (amarelo/laranja)
--bg-darker: #020617 (fundo mais escuro)
--bg-dark: #0f172a (fundo escuro)
--bg-light: #1e293b (fundo claro)
--text-primary: #f1f5f9 (texto principal)
--text-secondary: #94a3b8 (texto secundário)
--border: #334155
--success: #22c55e
```

### Tipografia
```
Font: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto
Tamanhos: 0.875rem, 1rem, 1.25rem, 1.5rem, 2rem, 2.5rem
Pesos: 400 (normal), 600 (semibold), 700 (bold)
```

### Espaçamento
```
0.5rem, 1rem, 1.5rem, 2rem, 3rem, 4rem
Border radius: 8px, 12px, 16px
```

---

## 🏗️ ESTRUTURA DO SISTEMA

### Navegação Principal (Sidebar + Top Bar)

**Sidebar (esquerda, sempre visível):**
```
🏠 Dashboard
📝 Questões
🎴 Flashcards
⏱️ Pomodoro
🎯 Modo Foco
📊 Progresso
📚 Material
💬 Chat Coach
🏆 Gamificação
⚙️ Configurações
```

**Top Bar:**
```
[Logo SEFA-RS]  [Streak: 🔥 12 dias]  [XP: 2.847]  [Nível 8]  [👤 Pedro]
```

---

## 📦 FEATURES OBRIGATÓRIAS (TODAS!)

### 1. DASHBOARD (Tela Inicial)

**Elementos:**

```
┌─────────────────────────────────────────────────────┐
│ 👋 Bom dia, Pedro!                                  │
│ Quarta-feira, 15 de Maio de 2026                   │
│ 🔥 Você está em uma sequência de 12 dias          │
└─────────────────────────────────────────────────────┘

┌──────────────┬──────────────┬──────────────┐
│ 📊 PROGRESSO │ 🎯 META HOJE │ ⏱️ TEMPO    │
│   GERAL      │              │              │
│              │ ☐ 3 Pomodoro │ Estudado     │
│     32%      │ ☐ 20 Questões│ hoje:        │
│ ▓▓▓▓░░░░░░  │ ☐ 15 Cards   │ 2h 15min     │
└──────────────┴──────────────┴──────────────┘

📚 ESTUDO DE HOJE:
Contabilidade → Depreciação
[▶️ COMEÇAR AGORA]

┌──────────────┬──────────────┬──────────────┐
│Contabilidade │Dir.Tributário│Dir.Const.    │
│              │              │              │
│    42%       │     28%      │     15%      │
│▓▓▓▓▓░░░░░   │ ▓▓▓░░░░░░   │ ▓░░░░░░░░   │
│847 questões  │412 questões  │178 questões  │
│78% acertos   │65% acertos   │58% acertos   │
└──────────────┴──────────────┴──────────────┘
```

**Funcionalidades:**
- Saudação dinâmica (hora do dia)
- Streak de dias (contador de dias consecutivos estudando)
- Progresso visual por matéria
- Metas do dia (checkboxes interativos)
- Botão "COMEÇAR AGORA" (inicia modo foco + timer)

---

### 2. SISTEMA DE QUESTÕES (Núcleo do Sistema)

**Estrutura de Dados - Questão:**

```javascript
{
  id: "unique-id",
  materia: "Contabilidade Geral",
  topico: "Depreciação",
  banca: "FUNDATEC",
  ano: "2018",
  dificuldade: "Média", // Fácil, Média, Difícil
  enunciado: "Texto da questão...",
  alternativas: [
    "a) Alternativa A",
    "b) Alternativa B",
    "c) Alternativa C",
    "d) Alternativa D",
    "e) Alternativa E"
  ],
  gabarito: "c",
  explicacao: "Explicação detalhada...",
  tags: ["depreciacao", "metodo-linear", "ativo-imobilizado"]
}
```

**Interface de Questão:**

```
╔═══════════════════════════════════════════════════╗
║ QUESTÃO 15/50                    ⏱️ 2:34 restante ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ 📚 Contabilidade Geral | 🏢 FUNDATEC 2018        ║
║ 🎯 Depreciação | Dificuldade: ●●●○○              ║
║                                                   ║
║ Enunciado da questão vai aqui...                 ║
║ Lorem ipsum dolor sit amet...                    ║
║                                                   ║
║ ○ a) Alternativa A                               ║
║ ○ b) Alternativa B                               ║
║ ○ c) Alternativa C                               ║
║ ○ d) Alternativa D                               ║
║ ○ e) Alternativa E                               ║
║                                                   ║
║ [CONFIRMAR RESPOSTA]                             ║
╚═══════════════════════════════════════════════════╝
```

**APÓS RESPONDER (Sistema de Pontuação Inteligente):**

```
╔═══════════════════════════════════════════════════╗
║ ✅ VOCÊ ACERTOU!                                  ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ Sua resposta: C ✓                                ║
║ Gabarito: C                                      ║
║                                                   ║
║ ┌───────────────────────────────────────────────┐║
║ │ 💡 AGORA EXPLIQUE POR QUÊ ACERTOU:           │║
║ │                                               │║
║ │ (Isso vale sua pontuação real!)              │║
║ │                                               │║
║ │ ┌─────────────────────────────────────────┐ │║
║ │ │ Digite aqui sua explicação...           │ │║
║ │ │ Ex: "Porque depreciação é calculada     │ │║
║ │ │ usando a fórmula (Custo - VR) / VU..."  │ │║
║ │ └─────────────────────────────────────────┘ │║
║ │                                               │║
║ │ Ou grave sua explicação: [🎤 GRAVAR]        │║
║ │ (Web SpeechRecognition transcreve em tempo   │║
║ │  real — texto aparece no campo acima)        │║
║ │                                               │║
║ │ [ENVIAR EXPLICAÇÃO]                          │║
║ └───────────────────────────────────────────────┘║
╚═══════════════════════════════════════════════════╝
```

**ANÁLISE DA EXPLICAÇÃO — via Claude API:**

A análise usa `claude-haiku-4-5` para avaliar a explicação do usuário em tempo real, com streaming. Nada de keyword-matching — o modelo entende o raciocínio de verdade.

**Implementação — `src/features/questoes/avaliarExplicacao.ts`:**

```typescript
import Anthropic from '@anthropic-ai/sdk';
import { useSettingsStore } from '@/store/settings';

interface AvaliacaoResult {
  pontuacao: number;         // 0.0 a 1.0
  nivel: 'dominou' | 'parcial' | 'chute';
  conceitosAcertados: string[];
  conceitosFaltantes: string[];
  feedback: string;
  sugestao: string;          // o que estudar para fechar a lacuna
}

export async function* avaliarExplicacaoComClaude(
  questao: Questao,
  explicacaoUsuario: string,
  apiKey: string
): AsyncGenerator<string, AvaliacaoResult> {
  const client = new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true,
  });

  const prompt = `Você é um avaliador pedagógico de concurso fiscal.

QUESTÃO:
${questao.enunciado}

GABARITO: alternativa ${questao.gabarito}

EXPLICAÇÃO OFICIAL:
${questao.explicacao}

EXPLICAÇÃO DO CANDIDATO:
"${explicacaoUsuario}"

Avalie a explicação do candidato e responda APENAS com JSON válido no formato:
{
  "pontuacao": <0.0 a 1.0>,
  "nivel": <"dominou" | "parcial" | "chute">,
  "conceitosAcertados": ["conceito1", "conceito2"],
  "conceitosFaltantes": ["conceito3", "conceito4"],
  "feedback": "<frase curta de feedback em português>",
  "sugestao": "<o que revisar para dominar completamente>"
}

Critérios:
- "dominou" (0.85-1.0): demonstrou raciocínio correto e conceitos centrais
- "parcial" (0.5-0.84): entendeu a ideia mas faltaram detalhes importantes  
- "chute" (0.0-0.49): explicação incorreta, vaga ou demonstra que acertou por sorte

Seja rigoroso: o objetivo é identificar lacunas reais de aprendizado.`;

  let fullText = '';
  const stream = client.messages.stream({
    model: 'claude-haiku-4-5',
    max_tokens: 512,
    messages: [{ role: 'user', content: prompt }],
  });

  for await (const event of stream) {
    if (
      event.type === 'content_block_delta' &&
      event.delta.type === 'text_delta'
    ) {
      fullText += event.delta.text;
      yield event.delta.text; // streama para UI enquanto processa
    }
  }

  // Extrai o JSON da resposta completa
  const jsonMatch = fullText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Resposta inválida do avaliador');

  return JSON.parse(jsonMatch[0]) as AvaliacaoResult;
}
```

**Fallback sem API Key:**

Se o usuário não tiver API key configurada, usa uma versão simplificada local (verifica se mencionou pelo menos o gabarito e algum termo da explicação oficial):

```typescript
function avaliarExplicacaoLocal(questao: Questao, explicacao: string): AvaliacaoResult {
  const textoNormalizado = explicacao.toLowerCase();
  const gabarito = questao.gabarito.toLowerCase();
  const termosExplicacao = questao.explicacao
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 5);

  const termosEncontrados = termosExplicacao.filter(t => textoNormalizado.includes(t));
  const pontuacao = Math.min(termosEncontrados.length / Math.max(termosExplicacao.length * 0.3, 1), 1);

  return {
    pontuacao,
    nivel: pontuacao >= 0.7 ? 'dominou' : pontuacao >= 0.4 ? 'parcial' : 'chute',
    conceitosAcertados: [],
    conceitosFaltantes: [],
    feedback: pontuacao >= 0.7
      ? 'Boa explicação!'
      : 'Explicação incompleta. Configure a API Key para feedback detalhado.',
    sugestao: 'Configure sua API Key Claude nas Configurações para análise precisa.',
  };
}
```

**Resultado da Avaliação:**

```
╔═══════════════════════════════════════════════════╗
║ 📊 AVALIAÇÃO DA SUA EXPLICAÇÃO                    ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ Pontuação: 0.7 / 1.0 ⭐⭐⭐○○                     ║
║                                                   ║
║ ✅ Você mencionou:                                ║
║ • Fórmula de depreciação                         ║
║ • Conceito de valor residual                     ║
║                                                   ║
║ ⚠️ Você NÃO mencionou:                           ║
║ • Método linear vs outros métodos                ║
║ • Vida útil do ativo                             ║
║                                                   ║
║ 💡 FEEDBACK:                                      ║
║ Você entendeu a fórmula básica, mas não          ║
║ diferenciou os métodos de depreciação. Lembre-se ║
║ que existem 3 métodos principais: linear, soma   ║
║ dos dígitos, e unidades produzidas.              ║
║                                                   ║
║ [CRIAR FLASHCARD DISSO] [PRÓXIMA QUESTÃO →]     ║
╚═══════════════════════════════════════════════════╝
```

**Modos de Estudo:**

1. **Modo Normal:**
   - Sem tempo limite
   - Pode pausar
   - Pode consultar material

2. **Modo Simulado:**
   - Tempo cronometrado (4 horas para 60 questões)
   - Não pode pausar
   - Não pode consultar
   - Ambiente de prova real

3. **Modo Speedrun:**
   - Quantas questões em X minutos
   - Ranking pessoal
   - Desafio contra tempo anterior

**Filtros:**
- Por matéria
- Por tópico
- Por banca
- Por dificuldade
- Por status (não feitas, erradas, acertadas)
- Por pontuação (<0.7 = precisa revisar)

---

### 3. MODO FOCO HARDCORE (Funcionalidade Crítica!)

**Objetivo:** FORÇAR o usuário a ficar focado, bloqueando saídas.

**Ativação:**

```
╔═══════════════════════════════════════════════════╗
║ 🎯 MODO FOCO ATIVADO                              ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ Você está prestes a entrar no MODO FOCO.        ║
║ Durante este período:                            ║
║                                                   ║
║ ❌ Você NÃO poderá sair desta tela               ║
║ ❌ Outras abas serão bloqueadas                  ║
║ ❌ Notificações serão desligadas                 ║
║ ❌ Só termina quando completar o Pomodoro        ║
║                                                   ║
║ Quanto tempo você compromete?                    ║
║ [○ 25 min] [○ 50 min] [○ 2 horas]              ║
║                                                   ║
║ ⚠️ Se você sair antes, perderá:                  ║
║ • 50 XP                                          ║
║ • Seu streak de dias                            ║
║ • Ficará registrado como "desistência"          ║
║                                                   ║
║ [CANCELAR] [🔒 ATIVAR MODO FOCO]                ║
╚═══════════════════════════════════════════════════╝
```

**Funcionalidades do Modo Foco:**

1. **Fullscreen Obrigatório:**
```javascript
document.documentElement.requestFullscreen();
```

2. **Bloquear Saída:**
```javascript
window.addEventListener('beforeunload', (e) => {
  if (modoFocoAtivo) {
    e.preventDefault();
    e.returnValue = 'Você tem certeza? Isso encerrará seu progresso!';
  }
});
```

3. **Detectar Mudança de Foco:**
```javascript
document.addEventListener('visibilitychange', () => {
  if (document.hidden && modoFocoAtivo) {
    // Alerta sonoro
    tocarAlerta();
    mostrarAviso("⚠️ VOLTE PARA O ESTUDO! Você saiu do foco!");
    registrarViolacao("mudou_de_aba");
  }
});
```

4. **Interface Durante Foco:**

```
╔═══════════════════════════════════════════════════╗
║ 🔒 MODO FOCO ATIVO                                ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║           ⏱️ TEMPO RESTANTE                       ║
║                                                   ║
║              ⏰ 18:47                             ║
║                                                   ║
║   [████████████████░░░░░░] 75% completo          ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ [Conteúdo do estudo aqui - questões/cards]      ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ ⚠️ Desistir? [Clique aqui] (perderá progresso)  ║
╚═══════════════════════════════════════════════════╝
```

5. **Contador Visual Grande:**
- Timer em formato MM:SS
- Barra de progresso visual
- Cores:
  - Verde: >15 min restantes
  - Amarelo: 5-15 min
  - Vermelho: <5 min

6. **Sons de Alerta:**
```javascript
// Quando tenta sair
const alertaSaida = new Audio('data:audio/wav;base64,...'); // Som de alerta

// Quando completa
const alertaCompleto = new Audio('data:audio/wav;base64,...'); // Som de sucesso

// A cada 5 minutos (motivacional)
const alertaProgresso = new Audio('data:audio/wav;base64,...'); // Notificação suave
```

7. **Registro de Violações:**
```javascript
{
  tentativasSaida: 3,
  mudancasAba: 5,
  tempoForaFoco: "2min 34s",
  completou: false,
  motivoSaida: "usuario_desistiu"
}
```

8. **Tela de Desistência (se tentar sair):**

```
╔═══════════════════════════════════════════════════╗
║ ⚠️ VOCÊ TEM CERTEZA?                              ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ Você está prestes a DESISTIR com:                ║
║ • 18 minutos restantes                           ║
║ • 12 questões feitas (mais 8 planejadas)         ║
║                                                   ║
║ Se sair agora:                                   ║
║ ❌ Perde 50 XP                                    ║
║ ❌ Perde streak de 12 dias                       ║
║ ❌ Progresso NÃO será salvo                      ║
║ ❌ Estatística: "desistiu 4x esta semana"        ║
║                                                   ║
║ 💪 VOCÊ CONSEGUE! Só mais 18 minutos!           ║
║                                                   ║
║ [❌ SIM, DESISTIR] [✅ CONTINUAR ESTUDANDO]      ║
╚═══════════════════════════════════════════════════╝
```

---

### 3.5 ALERTA DE PERDA DE FOCO (A Tela que Dói)

**Objetivo:** Quando o usuário muda de aba, minimiza a janela, ou perde o foco durante o Modo Foco, exibir uma tela de retorno tão desconfortável que ele prefira não sair de novo.

**Gatilhos:**
```javascript
// Detecta perda de foco
document.addEventListener('visibilitychange', () => {
  if (document.hidden && modoFocoAtivo) {
    registrarSaidaFoco(Date.now());
  } else if (!document.hidden && modoFocoAtivo) {
    const tempoFora = Date.now() - ultimaSaida;
    dispararAlertaRetorno(tempoFora);
  }
});

window.addEventListener('blur', () => {
  if (modoFocoAtivo) registrarSaidaFoco(Date.now());
});
```

**Interface do Alerta de Retorno:**

Quando o usuário volta para a aba, a tela inteira é tomada por um overlay que bloqueia tudo por **8 segundos intransponíveis** (sem botão de fechar visível). A UI deve ser desenhada para causar desconforto emocional genuíno — não raiva, mas culpa.

```
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║          📵 VOCÊ SAIU DO FOCO                         ║
║                                                       ║
║          Ficou fora por:  ⏱️ 4 minutos e 12 segundos  ║
║                                                       ║
║  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ║
║                                                       ║
║  O que aconteceu nesses 4 minutos e 12 segundos:     ║
║                                                       ║
║     📝  Você poderia ter feito  8 questões            ║
║     🎴  Você poderia ter revisado  14 flashcards      ║
║     📈  Você perdeu  +42 XP potencial                 ║
║                                                       ║
║  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ║
║                                                       ║
║     Hoje você saiu do foco  3 vezes                   ║
║     Total de tempo perdido hoje:  11 min 47 seg       ║
║     Esta semana:  43 minutos perdidos                 ║
║                                                       ║
║  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ║
║                                                       ║
║  💀  SEUS CONCORRENTES NÃO PARARAM.                   ║
║                                                       ║
║  Enquanto você estava fora, aproximadamente           ║
║                                                       ║
║            👤👤👤👤👤👤👤👤👤👤                       ║
║         👤👤👤👤👤👤👤👤👤👤👤👤                      ║
║                                                       ║
║       ~847 candidatos estavam estudando agora         ║
║                                                       ║
║  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ║
║                                                       ║
║  🏛️  Vagas SEFA-RS 2026:  50 vagas                    ║
║  👥  Candidatos inscritos:  ~12.000                   ║
║  📊  Concorrência:  240 por vaga                      ║
║                                                       ║
║  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ║
║                                                       ║
║  💰  Salário Auditor Fiscal SEFA-RS: R$ 21.500/mês   ║
║      Esse tempo perdido vai custar caro.              ║
║                                                       ║
║  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ║
║                                                       ║
║              Voltando em  6 segundos...               ║
║                                                       ║
║              ██████░░░░░░░░░░░░░░░░                   ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
```

**Detalhes técnicos do Alerta:**

```javascript
// Calcula o que o usuário "perdeu" no tempo fora
function calcularCustoDaDistracao(tempoForaMs) {
  const minutos = tempoForaMs / 60000;
  const questoesPorMinuto = 2;
  const flashcardsPorMinuto = 3.5;
  const xpPorMinuto = 10;

  return {
    questoesPerdidas: Math.round(minutos * questoesPorMinuto),
    flashcardsPerdidos: Math.round(minutos * flashcardsPorMinuto),
    xpPerdido: Math.round(minutos * xpPorMinuto),
    tempoFormatado: formatarTempo(tempoForaMs),
  };
}

// Conta candidatos "estudando agora" — número verossímil baseado em hora do dia
function candidatosEstudandoAgora() {
  const hora = new Date().getHours();
  // Pico às 8h e 20h, vale às 3h
  const base = 400;
  const variacao = Math.sin((hora / 24) * 2 * Math.PI) * 300 + 200;
  // Adiciona ruído para parecer real
  return Math.round(base + variacao + (Math.random() * 80 - 40));
}

// Tela bloqueia por BLOQUEIO_SEGUNDOS antes de liberar o botão
const BLOQUEIO_SEGUNDOS = 8;

// Sons: ao entrar no alerta, toca um som de alerta grave e lento
// Não irritante — perturbador. Como um sino de funeral lento.
function tocarSomAlerta() {
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.setValueAtTime(180, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 1.5);
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2);
  osc.start();
  osc.stop(ctx.currentTime + 2);
}
```

**Estados progressivos (quanto mais vezes sai, pior fica):**

```
1ª saída no dia   → Alerta padrão (acima), 8s de bloqueio
2ª saída no dia   → Alerta + "Segunda vez hoje. Está difícil focar?", 10s de bloqueio
3ª saída no dia   → Alerta + mensagem personalizada de análise de padrão, 15s de bloqueio
4ª+ saída no dia  → Alerta máximo: mostra histórico de distrações da semana + pergunta
                    "Você quer continuar ou reagendar para amanhã?", 20s de bloqueio
```

**Mensagem da 4ª saída (a mais pesada):**

```
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║    🔴  4ª VEZ HOJE QUE VOCÊ SAIU DO FOCO             ║
║                                                       ║
║    Histórico desta semana:                           ║
║    Segunda:   2 saídas  —  8 min perdidos            ║
║    Terça:     1 saída   —  3 min perdidos            ║
║    Quarta:    4 saídas  —  19 min perdidos  ← hoje   ║
║                                                       ║
║    ⚠️  Padrão detectado: você perde foco com         ║
║    mais frequência à tarde (entre 14h e 16h)         ║
║                                                       ║
║    O que você quer fazer?                            ║
║                                                       ║
║    [💪 CONTINUAR — vou me concentrar desta vez]      ║
║    [🌙 ENCERRAR SESSÃO — volto descansado amanhã]    ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
```

**Registro para estatísticas:**

```javascript
// Cada saída de foco é registrada e analisada
{
  data: "2026-05-15",
  hora: "14:37",
  duracaoFoco: "18 minutos", // quanto tempo ficou focado antes de sair
  tempoFora: "4 minutos",
  saidaNumero: 3,           // qual saída do dia
  voltou: true,             // ou false se encerrou a sessão
}
```

---

### 4. TIMER POMODORO (Integrado ao Sistema)

**Interface do Timer:**

```
╔═══════════════════════════════════════════════════╗
║ ⏱️ POMODORO TIMER                                 ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║              🍅 POMODORO 3/8                      ║
║                                                   ║
║                  25:00                           ║
║                                                   ║
║   ████████████████████████████  100%             ║
║                                                   ║
║ Status: ⏸️ Aguardando início                     ║
║                                                   ║
║ [▶️ INICIAR] [⏸️ PAUSAR] [🔄 RESETAR]           ║
║                                                   ║
║ Configuração:                                    ║
║ • Trabalho: [25] min                             ║
║ • Pausa curta: [5] min                           ║
║ • Pausa longa: [15] min (a cada 4 pomodoros)    ║
║                                                   ║
║ 📊 Hoje: 3 pomodoros completos (1h 30min)       ║
╚═══════════════════════════════════════════════════╝
```

**Funcionalidades:**

1. **Estados:**
   - TRABALHO (25 min padrão)
   - PAUSA_CURTA (5 min)
   - PAUSA_LONGA (15 min a cada 4 pomodoros)

2. **Notificações:**
   - Som ao terminar
   - Notificação desktop (se permitido)
   - Alerta visual (flash na tela)

3. **Integração com Modo Foco:**
   - Se modo foco ativo: timer inicia automaticamente
   - Não pode pausar durante foco
   - Só sai quando completar

4. **Tracking:**
```javascript
{
  data: "2026-05-15",
  pomodorosCompletos: 8,
  tempoTotalTrabalho: "3h 20min",
  tempoPausas: "40min",
  pomodorosAbortados: 1,
  mediaFocoPorPomodoro: 92 // % de tempo sem distrações
}
```

---

### 5. FLASHCARDS (Sistema Anki-style)

**Estrutura de Dados:**

```javascript
{
  id: "unique-id",
  deck: "Contabilidade Geral",
  frente: "Como calcular depreciação pelo método linear?",
  verso: "(Custo de Aquisição - Valor Residual) ÷ Vida Útil",
  tags: ["depreciacao", "formula", "ativo-imobilizado"],
  dificuldade: "Médio",
  
  // Sistema de repetição espaçada
  proximaRevisao: "2026-05-16",
  intervalo: 3, // dias até próxima revisão
  facilidade: 2.5, // fator de facilidade (Anki)
  repeticoes: 2, // quantas vezes já revisou
  
  criadoEm: "2026-05-10",
  ultimaRevisao: "2026-05-13"
}
```

**Interface de Revisão:**

```
╔═══════════════════════════════════════════════════╗
║ 🎴 FLASHCARDS - Contabilidade Geral              ║
║ Card 5/23 para revisão hoje                      ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ ┌─────────────────────────────────────────────┐ ║
║ │                                             │ ║
║ │  Como calcular depreciação pelo método     │ ║
║ │  linear?                                    │ ║
║ │                                             │ ║
║ │                                             │ ║
║ │                                             │ ║
║ │          [👁️ REVELAR RESPOSTA]             │ ║
║ │                                             │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ Tags: #depreciacao #formula                      ║
╚═══════════════════════════════════════════════════╝
```

**Após Revelar:**

```
╔═══════════════════════════════════════════════════╗
║ ┌─────────────────────────────────────────────┐ ║
║ │ FRENTE:                                     │ ║
║ │ Como calcular depreciação pelo método      │ ║
║ │ linear?                                     │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ ┌─────────────────────────────────────────────┐ ║
║ │ VERSO:                                      │ ║
║ │                                             │ ║
║ │ (Custo - Valor Residual) ÷ Vida Útil       │ ║
║ │                                             │ ║
║ │ Exemplo:                                    │ ║
║ │ Custo: R$ 100.000                           │ ║
║ │ Valor Residual: R$ 10.000                   │ ║
║ │ Vida Útil: 10 anos                          │ ║
║ │ Depreciação anual: R$ 9.000                 │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ Quão difícil foi lembrar?                        ║
║                                                   ║
║ [❌ ERREI]  [😐 DIFÍCIL]  [😊 BOA]  [✅ FÁCIL]  ║
║ +1 dia      +3 dias       +7 dias   +15 dias    ║
╚═══════════════════════════════════════════════════╝
```

**Algoritmo de Repetição Espaçada (Simplificado do Anki):**

```javascript
function calcularProximaRevisao(dificuldadeEscolhida, card) {
  const intervalos = {
    'errei': 1,      // revisa amanhã
    'dificil': 3,    // revisa em 3 dias
    'boa': 7,        // revisa em 1 semana
    'facil': 15      // revisa em 2 semanas
  };
  
  let novoIntervalo = intervalos[dificuldadeEscolhida];
  
  // Se acertou consecutivamente, aumenta intervalo
  if (dificuldadeEscolhida !== 'errei') {
    novoIntervalo = card.intervalo * card.facilidade;
  }
  
  // Atualiza facilidade (fator Anki)
  if (dificuldadeEscolhida === 'facil') {
    card.facilidade += 0.15;
  } else if (dificuldadeEscolhida === 'errei') {
    card.facilidade = Math.max(1.3, card.facilidade - 0.2);
  }
  
  card.intervalo = Math.round(novoIntervalo);
  card.proximaRevisao = new Date(Date.now() + novoIntervalo * 24 * 60 * 60 * 1000);
  card.repeticoes++;
  
  return card;
}
```

**Dashboard de Flashcards:**

```
╔═══════════════════════════════════════════════════╗
║ 🎴 MEUS FLASHCARDS                                ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ 📅 REVISÕES HOJE: 23 cards                       ║
║ ⏰ Tempo estimado: 15 minutos                    ║
║                                                   ║
║ [🚀 COMEÇAR REVISÃO]                             ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 📚 DECKS:                                         ║
║                                                   ║
║ ┌─────────────────────────────────────────────┐ ║
║ │ Contabilidade Geral          156 cards      │ ║
║ │ • Para revisar hoje: 23                     │ ║
║ │ • Novos: 12                                 │ ║
║ │ • Dominados: 121                            │ ║
║ │ ▓▓▓▓▓▓▓▓░░░░░░░░  77%                     │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ ┌─────────────────────────────────────────────┐ ║
║ │ Direito Tributário           89 cards       │ ║
║ │ • Para revisar hoje: 0                      │ ║
║ │ • Novos: 8                                  │ ║
║ │ • Dominados: 81                             │ ║
║ │ ▓▓▓▓▓▓▓▓▓▓░░░░░░  91%                     │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ [+ CRIAR NOVO DECK] [IMPORTAR DECK]             ║
╚═══════════════════════════════════════════════════╝
```

**Criar Flashcard:**

```
╔═══════════════════════════════════════════════════╗
║ ➕ NOVO FLASHCARD                                 ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ Deck: [Contabilidade Geral ▼]                   ║
║                                                   ║
║ FRENTE (pergunta):                               ║
║ ┌─────────────────────────────────────────────┐ ║
║ │                                             │ ║
║ │ [Digite a pergunta...]                      │ ║
║ │                                             │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ VERSO (resposta):                                ║
║ ┌─────────────────────────────────────────────┐ ║
║ │                                             │ ║
║ │ [Digite a resposta...]                      │ ║
║ │                                             │ ║
║ │ Dica: Use exemplos, fórmulas, diagramas    │ ║
║ │                                             │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ Tags: [#depreciacao] [#formula] [+ Adicionar]   ║
║                                                   ║
║ [CANCELAR] [SALVAR E CRIAR OUTRO] [SALVAR]      ║
╚═══════════════════════════════════════════════════╝
```

---

### 6. PROGRESSO E ESTATÍSTICAS

**Página de Progresso:**

```
╔═══════════════════════════════════════════════════╗
║ 📊 SEU PROGRESSO                                  ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ 🎯 VISÃO GERAL:                                   ║
║                                                   ║
║ ┌──────────────┬──────────────┬──────────────┐  ║
║ │ Dias Estudo  │ Questões     │ Horas Totais │  ║
║ │              │              │              │  ║
║ │     45       │    2.487     │   127h 30m   │  ║
║ │ 🔥 Streak 12 │ 78% acertos  │ ~2.8h/dia    │  ║
║ └──────────────┴──────────────┴──────────────┘  ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 📚 POR MATÉRIA:                                   ║
║                                                   ║
║ Contabilidade Geral:                             ║
║ ▓▓▓▓▓▓▓▓░░░░░░░░  42% [847 questões, 78% ✓]     ║
║ Próximo tópico: Provisões                        ║
║                                                   ║
║ Direito Tributário:                              ║
║ ▓▓▓░░░░░░░░░░░░  28% [412 questões, 65% ✓]      ║
║ Próximo tópico: Competência Tributária          ║
║                                                   ║
║ Direito Constitucional:                          ║
║ ▓░░░░░░░░░░░░░░  15% [178 questões, 58% ✓]      ║
║ Próximo tópico: Direitos Fundamentais           ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 📈 EVOLUÇÃO (últimos 30 dias):                   ║
║                                                   ║
║ Taxa de acerto:                                  ║
║      100% ┤                            ╱─        ║
║       80% ┤                  ╱────────╱          ║
║       60% ┤        ╱────────╱                    ║
║       40% ┤   ╱───╱                              ║
║       20% ┤  ╱                                    ║
║        0% └────────────────────────────────────  ║
║           Abr   Abr   Mai   Mai   Mai           ║
║           15    22    01    08    15            ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 🎯 ANÁLISE DE PADRÕES:                           ║
║                                                   ║
║ ⚠️ Você erra mais:                               ║
║ • Provisões Contábeis (12 erros / 15 tentativas)║
║ • ICMS - Substituição Trib. (8 erros / 10)      ║
║ • Questões FCC (52% vs 78% FUNDATEC)            ║
║                                                   ║
║ ✅ Você domina:                                  ║
║ • Depreciação (95% acertos)                     ║
║ • Princípios Administrativos (91% acertos)      ║
║ • Questões FUNDATEC (78% acertos)               ║
║                                                   ║
║ 💡 RECOMENDAÇÕES:                                ║
║ → Dedique 40% do tempo em Provisões esta semana ║
║ → Foque em questões FCC (sua banca mais fraca)  ║
║ → Continue ritmo em Depreciação (já domina)     ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 🔮 PREDIÇÃO DE APROVAÇÃO:                        ║
║                                                   ║
║ Com seu ritmo atual:                             ║
║ • Nota simulada média: 72/100                   ║
║ • Corte histórico SEFA-RS: ~70 pontos           ║
║ • Margem atual: +2 pontos (zona de risco)       ║
║                                                   ║
║ Para sair da zona de risco (meta: 78+):         ║
║ → Melhore em Provisões (sua maior fraqueza)    ║
║ → Foco em questões FCC (52% vs 78% FUNDATEC)   ║
║ → Mais 12 simulados completos até a prova      ║
║                                                   ║
║ [📄 EXPORTAR RELATÓRIO PDF]                      ║
╚═══════════════════════════════════════════════════╝
```

**Algoritmo de Predição de Nota (base real):**

```javascript
// Não usa "probabilidade" — usa nota esperada comparada ao corte histórico
function calcularNotaEsperada(stats) {
  const materias = [
    { nome: 'Contabilidade',     peso: 20, acerto: stats.contabilidade.percentualAcerto },
    { nome: 'Dir. Tributário',   peso: 15, acerto: stats.tributario.percentualAcerto },
    { nome: 'Dir. Constitucional', peso: 10, acerto: stats.constitucional.percentualAcerto },
    { nome: 'Dir. Administrativo', peso: 10, acerto: stats.administrativo.percentualAcerto },
    { nome: 'Português',         peso: 5,  acerto: stats.portugues.percentualAcerto },
  ];

  // Nota ponderada baseada nos simulados reais feitos
  const notaPonderada = materias.reduce((acc, m) => {
    return acc + (m.acerto / 100) * m.peso;
  }, 0);

  // Fator de confiança: quantos simulados foram feitos (mais simulados = mais confiável)
  const confianca = Math.min(stats.simuladosCompletos / 10, 1); // satura em 10 simulados

  return {
    notaEsperada: Math.round(notaPonderada),
    confiancaEstimativa: confianca, // 0 a 1
    corteHistorico: 70,
    margem: Math.round(notaPonderada) - 70,
    // Só mostra predição se tiver pelo menos 2 simulados feitos
    dadosSuficientes: stats.simuladosCompletos >= 2,
  };
}
```

**Heatmap de Estudo (estilo GitHub):**

```
║ 📅 HEATMAP - Últimos 90 dias:                    ║
║                                                   ║
║     Dom Seg Ter Qua Qui Sex Sáb                  ║
║ S1   ░   ▓   ▓   ▓   ▓   ▓   ░                  ║
║ S2   ░   ▓   ▓   ░   ▓   ▓   ░                  ║
║ S3   ░   ▓   ▓   ▓   ▓   ▓   ▓                  ║
║ S4   ░   ▓   █   ▓   █   ▓   ░                  ║
║                                                   ║
║ ░ = Não estudou  ▓ = 1-2h  █ = 3h+              ║
```

---

### 7. GAMIFICAÇÃO (Sistema XP/Níveis/Badges)

**Sistema de XP:**

```javascript
const ganharXP = {
  questaoAcertada: 10,
  questaoAcertadaPrimeiraVez: 15,
  explicacaoPontuacaoMaxima: 20, // 1.0 na explicação
  pomodoroCompleto: 50,
  diaConsecutivo: 100,
  simuladoCompleto: 500,
  criarFlashcard: 5,
  revisarFlashcard: 3,
  dominarTopico: 200 // 90%+ acertos em um tópico
};
```

**Níveis:**

```javascript
const niveis = [
  { nivel: 1, xpNecessario: 0, titulo: "Iniciante" },
  { nivel: 2, xpNecessario: 500, titulo: "Estudante" },
  { nivel: 3, xpNecessario: 1500, titulo: "Dedicado" },
  { nivel: 4, xpNecessario: 3000, titulo: "Focado" },
  { nivel: 5, xpNecessario: 5000, titulo: "Persistente" },
  { nivel: 10, xpNecessario: 15000, titulo: "Expert" },
  { nivel: 15, xpNecessario: 30000, titulo: "Mestre" },
  { nivel: 20, xpNecessario: 50000, titulo: "Concurseiro Profissional" }
];
```

**Badges (Conquistas):**

```javascript
const badges = [
  {
    id: "primeiro-passo",
    nome: "Primeiro Passo",
    descricao: "Completou primeiro Pomodoro",
    icone: "🎯",
    condicao: (stats) => stats.pomodorosCompletos >= 1
  },
  {
    id: "maratonista",
    nome: "Maratonista",
    descricao: "10 dias consecutivos estudando",
    icone: "🏃",
    condicao: (stats) => stats.streak >= 10
  },
  {
    id: "centuriao",
    nome: "Centurião",
    descricao: "Respondeu 100 questões",
    icone: "💯",
    condicao: (stats) => stats.questoesRespondidas >= 100
  },
  {
    id: "mestre-contabilidade",
    nome: "Mestre da Contabilidade",
    descricao: "90% ou mais em Contabilidade",
    icone: "📊",
    condicao: (stats) => stats.materias.contabilidade.percentualAcerto >= 90
  },
  {
    id: "perfeccionista",
    nome: "Perfeccionista",
    descricao: "10 questões com pontuação 1.0 na explicação",
    icone: "⭐",
    condicao: (stats) => stats.explicacoesPerfect >= 10
  }
  // ... mais 20+ badges
];
```

**Interface de Gamificação:**

```
╔═══════════════════════════════════════════════════╗
║ 🏆 GAMIFICAÇÃO                                    ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ 👤 PEDRO                  Nível 8 - Expert       ║
║ XP: 8.247 / 10.000                              ║
║ ▓▓▓▓▓▓▓▓▓▓▓▓▓░░░  82%                          ║
║ Faltam 1.753 XP para Nível 9                    ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 🎖️ BADGES CONQUISTADOS (12/45):                 ║
║                                                   ║
║ ┌───┬───┬───┬───┬───┬───┐                       ║
║ │ 🎯│ 🏃│💯│📊│⭐│🔥│                       ║
║ │   │   │   │   │   │   │                       ║
║ └───┴───┴───┴───┴───┴───┘                       ║
║ ┌───┬───┬───┬───┬───┬───┐                       ║
║ │ 💪│🎓│🌟│📚│⏱️│🏅│                       ║
║ │   │   │   │   │   │   │                       ║
║ └───┴───┴───┴───┴───┴───┘                       ║
║                                                   ║
║ Próximo: 🏆 "Incansável" - 30 dias consecutivos ║
║ Progresso: 12/30 dias (40%)                     ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 📊 RANKING PESSOAL:                              ║
║                                                   ║
║ Melhor streak: 🔥 15 dias (atual: 12)          ║
║ Mais XP em um dia: 847 XP (ontem: 523)         ║
║ Melhor matéria: Contabilidade (78% acertos)    ║
║ Pomodoros record: 8 em um dia (hoje: 3)        ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 🎁 RECOMPENSAS DESBLOQUEÁVEIS:                   ║
║                                                   ║
║ 🔒 Nível 10: Tema Premium "Dark Blue"           ║
║ 🔒 Nível 15: Modo Speedrun Extra Time            ║
║ 🔒 Nível 20: Certificado Digital de Conclusão   ║
║                                                   ║
╚═══════════════════════════════════════════════════╝
```

---

### 8. CHAT COACH (Claude API — Real)

**Premissa:** O Chat Coach usa a API do Claude diretamente no frontend. O usuário configura sua própria API key nas Configurações. Sem redirecionamento para claude.ai, sem copy-paste de JSON.

**Interface:**

```
╔═══════════════════════════════════════════════════╗
║ 💬 CHAT COACH                           [✕ Fechar]║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ 🤖 Coach • Agora                                 ║
║ ┌─────────────────────────────────────────────┐ ║
║ │ Olá Pedro! Sou seu coach SEFA-RS.           │ ║
║ │                                             │ ║
║ │ Posso:                                      │ ║
║ │ 📝 Gerar questões e importar direto         │ ║
║ │ 🎴 Criar flashcards automaticamente         │ ║
║ │ 📄 Explicar qualquer conceito               │ ║
║ │ 📊 Analisar seus erros                      │ ║
║ │ 💡 Esclarecer dúvidas na hora               │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ [📝 Gerar Questões] [🎴 Flashcards] [📄 Resumo] ║
║                                                   ║
║ ┌──────────────────────────────────────────────┐║
║ │ Mensagem...                                  │║
║ └──────────────────────────────────────────────┘║
║ [Enviar →]                                       ║
╚═══════════════════════════════════════════════════╝
```

**Implementação — `src/features/coach/useCoach.ts`:**

```typescript
import Anthropic from '@anthropic-ai/sdk';
import { useSettingsStore } from '@/store/settings';
import { db } from '@/db/schema';

// System prompt fixo — cacheado pelo Anthropic (não muda entre turnos)
const SYSTEM_PROMPT = `Você é um coach especializado em preparação para o concurso de 
Auditor Fiscal de Tributos Estaduais da SEFA-RS.

Contexto do cargo:
- Cargo: Auditor Fiscal de Tributos Estaduais
- Bancas recorrentes: FUNDATEC, FCC, CESPE
- Matérias principais: Contabilidade Geral, Direito Tributário, 
  Direito Constitucional, Direito Administrativo, Português

Suas responsabilidades:
1. Gerar questões no formato JSON estruturado quando solicitado
2. Criar flashcards prontos para importação
3. Explicar conceitos com profundidade, usando linguagem técnica correta
4. Analisar padrões de erro do candidato quando fornecidos
5. Dar feedback motivacional baseado no progresso real

Quando gerar QUESTÕES, use exatamente este formato JSON:
{
  "type": "questoes",
  "questoes": [
    {
      "materia": "Contabilidade Geral",
      "topico": "Depreciação",
      "banca": "FUNDATEC",
      "ano": "2018",
      "dificuldade": "Média",
      "enunciado": "...",
      "alternativas": ["a) ...", "b) ...", "c) ...", "d) ...", "e) ..."],
      "gabarito": "c",
      "explicacao": "...",
      "tags": ["depreciacao", "ativo-imobilizado"]
    }
  ]
}

Quando gerar FLASHCARDS, use exatamente este formato JSON:
{
  "type": "flashcards",
  "flashcards": [
    {
      "deck": "Contabilidade Geral",
      "frente": "Como calcular depreciação linear?",
      "verso": "(Custo - Valor Residual) ÷ Vida Útil. Ex: ...",
      "tags": ["depreciacao", "formula"]
    }
  ]
}

Quando a resposta contiver JSON importável, inclua o bloco JSON puro no início 
da resposta (antes de qualquer explicação), delimitado por \`\`\`json e \`\`\`.`;

export function useCoach() {
  const { apiKey } = useSettingsStore();

  async function* sendMessage(
    userMessage: string,
    conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>
  ): AsyncGenerator<string> {
    if (!apiKey) throw new Error('API Key não configurada. Vá em Configurações.');

    const client = new Anthropic({
      apiKey,
      dangerouslyAllowBrowser: true, // app desktop local, sem risco de exposição
    });

    const stream = client.messages.stream({
      model: 'claude-haiku-4-5',   // rápido e barato para o coach
      max_tokens: 4096,
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' }, // cacheia — não muda entre turnos
        },
      ],
      messages: [
        ...conversationHistory.map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: userMessage },
      ],
    });

    for await (const event of stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        yield event.delta.text;
      }
    }
  }

  return { sendMessage };
}
```

**Detecção e importação automática de JSON na resposta:**

```typescript
// src/features/coach/parseCoachResponse.ts

export function extractImportableJSON(text: string): CoachImport | null {
  const match = text.match(/```json\n([\s\S]*?)\n```/);
  if (!match) return null;

  try {
    const parsed = JSON.parse(match[1]);

    if (parsed.type === 'questoes' && Array.isArray(parsed.questoes)) {
      return { type: 'questoes', data: parsed.questoes };
    }
    if (parsed.type === 'flashcards' && Array.isArray(parsed.flashcards)) {
      return { type: 'flashcards', data: parsed.flashcards };
    }
  } catch {
    return null;
  }
  return null;
}
```

**UI após receber resposta com JSON:**

```
╔═══════════════════════════════════════════════════╗
║ 🤖 Coach                                          ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ Aqui estão 10 questões de Depreciação nível       ║
║ difícil conforme solicitado:                      ║
║                                                   ║
║ ┌─────────────────────────────────────────────┐ ║
║ │ ✅ 10 questões prontas para importar        │ ║
║ │ Contabilidade Geral • Depreciação • Difícil │ ║
║ │                                             │ ║
║ │ [⬇️ IMPORTAR AGORA] [👁️ VISUALIZAR]        │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ A questão 3 sobre "soma dos dígitos" costuma      ║
║ aparecer bastante na FUNDATEC. Atenção especial   ║
║ para os cálculos de VR ≠ 0...                    ║
╚═══════════════════════════════════════════════════╝
```

**Templates de ação rápida (botões no topo do chat):**

```typescript
const QUICK_ACTIONS = [
  {
    label: '📝 Gerar Questões',
    prompt: (stats: UserStats) =>
      `Gere 10 questões de concurso para Auditor Fiscal SEFA-RS.
      Foco em: ${stats.materiasMaisErradas[0] ?? 'Contabilidade Geral'}.
      Nível: Difícil. Bancas: FUNDATEC, FCC, CESPE.`,
  },
  {
    label: '🎴 Criar Flashcards',
    prompt: (stats: UserStats) =>
      `Crie 15 flashcards sobre ${stats.topicoAtual ?? 'Depreciação'}.
      Inclua fórmulas, exemplos e pegadinhas de prova.`,
  },
  {
    label: '📄 Resumo Rápido',
    prompt: (stats: UserStats) =>
      `Faça um resumo direto de ${stats.topicoAtual ?? 'Competência Tributária'}.
      Formato: conceito principal, regras, exceções, pegadinhas de prova.`,
  },
  {
    label: '📊 Analisar Meus Erros',
    prompt: (stats: UserStats) =>
      `Analise meu desempenho: errei ${stats.errosRecentes} questões esta semana.
      Minha taxa de acerto por matéria: ${JSON.stringify(stats.acertosPorMateria)}.
      O que devo priorizar nos próximos 7 dias?`,
  },
];

---

### 9. MATERIAL DE ESTUDO

**Estrutura:**

```
📚 Material de Estudo
├── 📊 Contabilidade Geral
│   ├── 📄 Resumo Completo
│   ├── 🗺️ Mapa Mental - Demonstrações Contábeis
│   ├── 📋 Tabela - Métodos de Depreciação
│   ├── 💡 Macetes - Contas do Balanço
│   └── 🎥 Vídeos Recomendados
│
├── ⚖️ Direito Tributário
│   ├── 📄 Resumo - Princípios Tributários
│   ├── 🗺️ Mapa Mental - Competência Tributária
│   ├── 📋 Tabela Comparativa - Tributos
│   └── 🎥 Vídeos Recomendados
```

**Interface de Material:**

```
╔═══════════════════════════════════════════════════╗
║ 📚 MATERIAL DE ESTUDO                             ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ 🔍 Buscar: [________________] [🔍]               ║
║                                                   ║
║ Filtros: [Todos ▼] [Resumos] [Mapas] [Tabelas]  ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 📊 CONTABILIDADE GERAL:                           ║
║                                                   ║
║ ┌─────────────────────────────────────────────┐ ║
║ │ 📄 Depreciação - Guia Completo              │ ║
║ │ Atualizado em: 10/05/2026                   │ ║
║ │ Contém: conceitos, fórmulas, exemplos       │ ║
║ │ [📖 LER] [📥 DOWNLOAD] [⭐ FAVORITO]        │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ ┌─────────────────────────────────────────────┐ ║
║ │ 🗺️ Mapa Mental - Balanço Patrimonial       │ ║
║ │ Visualização completa da estrutura          │ ║
║ │ [👁️ VISUALIZAR] [📥 DOWNLOAD PNG]          │ ║
║ └─────────────────────────────────────────────┘ ║
║                                                   ║
║ [+ ADICIONAR MATERIAL] [IMPORTAR]                ║
╚═══════════════════════════════════════════════════╝
```

---

### 10. CONFIGURAÇÕES E BACKUP

**Página de Configurações:**

```
╔═══════════════════════════════════════════════════╗
║ ⚙️ CONFIGURAÇÕES                                  ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ 🤖 INTELIGÊNCIA ARTIFICIAL:                       ║
║ • Claude API Key:                                ║
║   [sk-ant-api••••••••••••••••••] [👁️] [Testar]  ║
║ • Status: ✅ Conectado (claude-haiku-4-5)        ║
║ • Usado para: análise de explicações, Chat Coach ║
║ • Sem API Key: funcionalidades básicas apenas    ║
║ ⚠️ Sua key fica salva LOCALMENTE (localStorage)  ║
║    Nunca é enviada para nossos servidores.       ║
║                                                   ║
║ [Obter API Key →] (platform.anthropic.com)       ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 🎨 APARÊNCIA:                                     ║
║ • Tema: [● Dark] [○ Light]                       ║
║ • Cor primária: [🔵 Azul] [🟢 Verde] [🟣 Roxo]  ║
║                                                   ║
║ ⏱️ POMODORO:                                      ║
║ • Trabalho: [25] minutos                         ║
║ • Pausa curta: [5] minutos                       ║
║ • Pausa longa: [15] minutos                      ║
║ • Som de alerta: [● Ligado] [○ Desligado]       ║
║                                                   ║
║ 🔔 NOTIFICAÇÕES:                                  ║
║ • Notificações desktop: [● Ligado]              ║
║ • Lembrete de estudo: [● Ligado] às [8:00]      ║
║ • Lembrete de revisão: [● Ligado]               ║
║                                                   ║
║ 🎯 MODO FOCO:                                     ║
║ • Forçar fullscreen: [● Sim]                    ║
║ • Bloquear saída: [● Sim]                       ║
║ • Alerta ao mudar aba: [● Ligado]               ║
║                                                   ║
║ 💾 BACKUP:                                        ║
║ • Backup automático: [● Ligado] [Diário às 23h] ║
║ • Último backup: 14/05/2026 23:00               ║
║ • Tamanho dos dados: 4.2 MB                     ║
║                                                   ║
║ [📥 EXPORTAR TUDO] [📤 IMPORTAR BACKUP]          ║
║ [🗑️ LIMPAR DADOS] [⚠️ RESETAR SISTEMA]         ║
╚═══════════════════════════════════════════════════╝
```

**Sistema de Backup:**

```javascript
// Estrutura completa de dados
const backup = {
  versao: "1.0.0",
  dataBackup: "2026-05-15T23:00:00",
  usuario: {
    nome: "Pedro",
    nivel: 8,
    xp: 8247,
    streak: 12,
    dataInicio: "2026-03-01"
  },
  questoes: [...], // array de todas questões
  flashcards: [...], // array de todos flashcards
  progresso: {
    materias: {...},
    topicos: {...},
    historico: [...]
  },
  estatisticas: {
    questoesRespondidas: 2487,
    horasTotais: 127.5,
    pomodorosCompletos: 234,
    badges: [...],
    // ... todas stats
  },
  configuracoes: {...}
};

// Export como JSON
function exportarBackup() {
  const dados = JSON.stringify(backup, null, 2);
  const blob = new Blob([dados], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `sefa-rs-backup-${new Date().toISOString().split('T')[0]}.json`;
  link.click();
}

// Import de backup
function importarBackup(arquivo) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const dados = JSON.parse(e.target.result);
      // Valida estrutura
      if (validarBackup(dados)) {
        localStorage.setItem('sefaRS_backup', JSON.stringify(dados));
        location.reload(); // Recarrega com novos dados
      }
    } catch (erro) {
      alert('Erro ao importar backup: arquivo inválido');
    }
  };
  reader.readAsText(arquivo);
}
```

---

### 11. MODO SIMULADO (Prova Real)

**Iniciar Simulado:**

```
╔═══════════════════════════════════════════════════╗
║ 📝 MODO SIMULADO                                  ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ Simule uma prova real de concurso!               ║
║                                                   ║
║ Configuração:                                    ║
║ • 60 questões (misto de todas matérias)          ║
║ • 4 horas de prova                               ║
║ • Sem pausas                                     ║
║ • Sem consulta ao material                       ║
║                                                   ║
║ ⚠️ ATENÇÃO:                                       ║
║ • O cronômetro não para                          ║
║ • Você não poderá sair do simulado               ║
║ • Ambiente fullscreen obrigatório                ║
║                                                   ║
║ Distribuição de questões:                        ║
║ • Contabilidade: 20 questões                     ║
║ • Dir. Tributário: 15 questões                   ║
║ • Dir. Constitucional: 10 questões               ║
║ • Dir. Administrativo: 10 questões               ║
║ • Português: 5 questões                          ║
║                                                   ║
║ Você está pronto?                                ║
║                                                   ║
║ [CANCELAR] [🎯 COMEÇAR SIMULADO]                 ║
╚═══════════════════════════════════════════════════╝
```

**Durante o Simulado:**

```
╔═══════════════════════════════════════════════════╗
║ ⏱️ SIMULADO EM ANDAMENTO    ⏰ 3:42:15 restantes ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ Questão 23/60                                    ║
║ ▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░  38%                   ║
║                                                   ║
║ [Enunciado e alternativas aqui]                  ║
║                                                   ║
║ [MARCAR] [LIMPAR] [PRÓXIMA →]                    ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ NAVEGAÇÃO RÁPIDA:                                ║
║ [1✓][2✓][3✓][4⭐][5✓][6✓][7✓][8✓][9○][10○]     ║
║ ✓ = Respondida | ⭐ = Marcada | ○ = Não vista   ║
║                                                   ║
║ [⚠️ FINALIZAR SIMULADO]                          ║
╚═══════════════════════════════════════════════════╝
```

**Resultado do Simulado:**

```
╔═══════════════════════════════════════════════════╗
║ 📊 RESULTADO DO SIMULADO                          ║
╠═══════════════════════════════════════════════════╣
║                                                   ║
║ 🎯 SUA NOTA: 73/100                              ║
║                                                   ║
║ Acertos: 44/60 (73%)                             ║
║ Tempo total: 3h 28min (sobrou 32min)            ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 🎓 VOCÊ PASSARIA?                                 ║
║ ✅ SIM! Nota de corte histórica: 70 pontos      ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ POR MATÉRIA:                                     ║
║                                                   ║
║ Contabilidade:     16/20 (80%) ✅                ║
║ Dir. Tributário:   10/15 (67%) ⚠️                ║
║ Dir. Constitucional: 8/10 (80%) ✅               ║
║ Dir. Administrativo: 7/10 (70%) ⚠️               ║
║ Português:          3/5  (60%) ❌                ║
║                                                   ║
║ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ║
║                                                   ║
║ 💡 ANÁLISE:                                       ║
║                                                   ║
║ Pontos fortes:                                   ║
║ • Contabilidade e Constitucional (80%)           ║
║ • Boa gestão de tempo (sobrou 32min)            ║
║                                                   ║
║ Pontos fracos:                                   ║
║ • Português está abaixo do esperado (60%)        ║
║ • Dir. Tributário precisa melhorar (67%)         ║
║                                                   ║
║ Recomendações:                                   ║
║ → Foque 30% do tempo em Português próxima semana║
║ → Revise Competência Tributária (errou 3/5)     ║
║ → Continue ritmo em Contabilidade (já domina)   ║
║                                                   ║
║ [VER GABARITO] [REVER ERROS] [SALVAR RELATÓRIO] ║
╚═══════════════════════════════════════════════════╝
```

---

## 🎯 INSTRUÇÕES FINAIS PARA O DESENVOLVEDOR (IA)

### ARQUITETURA DO CÓDIGO:

```typescript
// src/App.tsx — roteamento e provider global
const App = () => {
  const { modoFocoAtivo } = useFoco();

  return (
    <AppProviders> {/* DB, Store, Theme */}
      <AlertaRetornoFoco /> {/* overlay global, renderiza sobre tudo */}
      {modoFocoAtivo ? (
        <ModoFoco />
      ) : (
        <Layout>
          <Sidebar />
          <Routes>
            <Route path="/"            element={<Dashboard />} />
            <Route path="/questoes"    element={<Questoes />} />
            <Route path="/flashcards"  element={<Flashcards />} />
            <Route path="/pomodoro"    element={<Pomodoro />} />
            <Route path="/progresso"   element={<Progresso />} />
            <Route path="/simulado"    element={<Simulado />} />
            <Route path="/gamificacao" element={<Gamificacao />} />
            <Route path="/coach"       element={<Coach />} />
            <Route path="/material"    element={<Material />} />
            <Route path="/config"      element={<Configuracoes />} />
          </Routes>
        </Layout>
      )}
    </AppProviders>
  );
};
```

### PERSISTÊNCIA (IndexedDB via Dexie):

```typescript
// src/db/schema.ts
import Dexie, { Table } from 'dexie';

export class SefaDB extends Dexie {
  questoes!: Table<Questao>;
  flashcards!: Table<Flashcard>;
  historico!: Table<HistoricoSessao>;
  estatisticas!: Table<EstatisticaDia>;

  constructor() {
    super('SefaRS');
    this.version(1).stores({
      questoes:    '++id, materia, topico, banca, dificuldade',
      flashcards:  '++id, deck, proximaRevisao',
      historico:   '++id, data, tipo',
      estatisticas:'data', // chave primária = data ISO
    });
  }
}

export const db = new SefaDB();
// Sem limite de 5MB — IndexedDB suporta GBs
```

```typescript
// LocalStorage: APENAS para estado volátil de sessão
const sessionStore = {
  get: (key: string) => JSON.parse(localStorage.getItem(key) ?? 'null'),
  set: (key: string, val: unknown) => localStorage.setItem(key, JSON.stringify(val)),
};

// Configurações do usuário (tamanho mínimo, ~2KB)
// Streak do dia (número + última data)
// Estado da sessão de foco ativa (para restaurar se fechar aba acidentalmente)
```

```typescript
// Backup automático registrado via Service Worker (não setInterval)
// sw.ts — executa em background thread
self.addEventListener('periodicsync', (event: any) => {
  if (event.tag === 'backup-noturno') {
    event.waitUntil(exportarBackupAutomatico());
  }
});
```

### RESPONSIVO:

```css
/* Desktop first, mobile friendly */
@media (max-width: 768px) {
  .sidebar {
    position: fixed;
    transform: translateX(-100%);
    transition: transform 0.3s;
  }
  
  .sidebar.active {
    transform: translateX(0);
  }
}
```

### PERFORMANCE:

- Use React.memo para componentes pesados
- Lazy loading para imagens
- Debounce em inputs de busca
- Virtualization para listas longas de questões

---

## 📋 CHECKLIST DE ENTREGA

O sistema DEVE ter TODAS essas funcionalidades:

**Core:**
- [ ] Dashboard completo com estatísticas reais
- [ ] Sistema de questões com pontuação inteligente (exige explicação)
- [ ] Análise de explicação via Claude API (`claude-haiku-4-5`, streaming)
- [ ] Fallback de análise local quando sem API key
- [ ] Chat Coach real com Claude API (`claude-haiku-4-5`, multi-turno, streaming)
- [ ] Importação automática de questões/flashcards gerados pelo coach
- [ ] Modo Foco HARDCORE (fullscreen + bloqueio + alerta de retorno)
- [ ] Alerta de Perda de Foco (seção 3.5) — overlay com vergonha progressiva
- [ ] Timer Pomodoro integrado ao Modo Foco
- [ ] Flashcards com repetição espaçada (algoritmo Anki simplificado)
- [ ] Modo Simulado completo (60 questões, 4h, sem pausas)
- [ ] Modo Speedrun

**Analytics:**
- [ ] Progresso por matéria/tópico com barra visual
- [ ] Heatmap de estudo (estilo GitHub, 90 dias)
- [ ] Análise de padrões de erro (matérias, bancas, horários)
- [ ] Predição de nota baseada em simulados reais (não % fictício)
- [ ] Registro de saídas de foco com histórico semanal

**Engajamento:**
- [ ] Gamificação completa (XP, níveis, 25+ badges)
- [ ] Streak de dias consecutivos
- [ ] Chat Coach com templates de prompt + importação de JSON

**Infraestrutura:**
- [ ] IndexedDB (Dexie) para questões e flashcards
- [ ] Export/import de backup (.json)
- [ ] PWA com Service Worker (offline após primeira carga)
- [ ] Backup automático via Periodic Background Sync

**UI/UX:**
- [ ] Design dark profissional (design system completo)
- [ ] Modo dark/light configurável
- [ ] Responsivo (desktop-first, funcional em tablet)
- [ ] Sons via Web Audio API (sintetizados inline, sem arquivos externos)
- [ ] Notificações desktop (Notification API)
- [ ] Gravação + transcrição de áudio (MediaRecorder + SpeechRecognition)
- [ ] Material de estudo organizado por matéria
- [ ] Configurações completas com preferências persistidas

---

## 🎨 OBSERVAÇÕES IMPORTANTES:

1. **Design PROFISSIONAL:** Não economize no CSS. Use gradientes, sombras, transições suaves.

2. **UX IMPECÁVEL:** Cada interação deve ser fluida. Feedbacks visuais claros.

3. **BLOQUEIO REAL:** O modo foco DEVE realmente bloquear. Use todas as APIs disponíveis.

4. **DADOS SEGUROS:** Backup automático obrigatório. Nunca perca dados do usuário.

5. **PERFORMANCE:** Mesmo com 10.000 questões, deve ser rápido.

6. **MOBILE-FRIENDLY:** Funciona em desktop, mas deve ser responsivo.

7. **OFFLINE-FIRST:** Após carregar, funciona sem internet.

---

## 🚀 COMEÇE AGORA!

### Setup inicial:

```bash
npm create vite@latest sefa-rs -- --template react-ts
cd sefa-rs
npm install dexie react-router-dom zustand @anthropic-ai/sdk
npm install -D @types/node
npm run dev
```

### Ordem de implementação recomendada:

```
1. DB schema (Dexie) + tipos TypeScript das entidades
2. Store global (Zustand) — estado de sessão, modo foco, XP
3. Layout (Sidebar + TopBar) + roteamento básico
4. Modo Foco + Alerta de Retorno ao Foco (seção 3.5) ← crítico, implementar cedo
5. Timer Pomodoro
6. Sistema de Questões (fluxo completo: responde → explica → avalia)
7. Flashcards + algoritmo de repetição espaçada
8. Dashboard com dados reais do DB
9. Progresso, Heatmap, Análise de erros
10. Gamificação (XP/badges disparam eventos já capturados nos passos acima)
11. Simulado
12. Chat Coach
13. Material de estudo
14. Configurações + export/import de backup
15. PWA (manifest.json + Service Worker)
```

### Observação de escopo:

O Alerta de Retorno ao Foco (seção 3.5) é **a feature de maior impacto emocional do sistema**.
Priorize a qualidade dela: o copy das mensagens, o timing do bloqueio, os sons graves.
É o que vai fazer o usuário não sair da tela de novo.

---

**BOA SORTE, DESENVOLVEDOR. FAÇA O SISTEMA QUE O PEDRO MERECE. 🔥**
