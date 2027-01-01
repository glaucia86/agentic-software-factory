import { taskReadiness, type TaskScope, type PlanningMethod } from '../task-readiness.mjs'
import type { preparationReport } from '../project-context.mjs'

type Entry = {
  id: string
  spec: string
  existente: boolean
  planVersion?: string
  origem: { digest: string; branch: string; head: string; tipo: string; fonte?: string }
}
type Card = TaskScope & { titulo: string; depende: string[] }
type Summary = ReturnType<typeof preparationReport>
type Phase =
  | 'source'
  | 'plan'
  | 'generating'
  | 'review'
  | 'manual'
  | 'paused'
  | 'start'
  | 'saved'
  | 'idle'
  | 'error'
export type Preparation = Omit<Summary, 'inventory' | 'detected'> & {
  destination?: string
  step: Phase
  groups?: string[][]
  readiness?: ReturnType<typeof taskReadiness>
}
// Only display metadata reaches the terminal. Never pass the source document or commands.
export type SetupChoice = {
  destination?: string
  codex?: boolean
  key: 'C' | 'G' | 'A'
  help: string
  summary: Summary
  source?: string
  branch?: string
  kind?: string
  readiness?: Preparation['readiness']
  groups?: string[][]
  titles?: string[]
  highRisk?: string[]
}
type Notify = (stage: string, message: string, details?: { preparation: Preparation }) => void
type SetupActions = {
  destination?: string
  canRun?: boolean
  codex?: boolean
  ask: (prompt: string, choice: SetupChoice) => Promise<string>
  notify: Notify
  report?: Notify
  inspect: (spec: string) => Summary
  attach: () => Promise<Entry | undefined>
  plan: (input: Entry) => Promise<{
    tarefas: Card[]
    planningMethod?: PlanningMethod
    scopedGuides?: Record<string, string>
    ondas?: string[][]
    planVersion: string
    manualReview: boolean
  }>
  implement: (input: Entry) => Promise<void>
}

export async function guideSetup(actions: SetupActions, input?: Entry) {
  const { ask, notify, inspect, report = notify } = actions
  let summary = inspect(input?.spec ?? '')
  let readiness: Preparation['readiness']
  const update = (step: Phase, stage: string, message: string, groups?: string[][]) => {
    const { context, guides, checks, skills } = summary
    const visible = step === 'review' || step === 'manual' || step === 'saved'
    const send = step === 'source' || step === 'plan' || step === 'review' ? report : notify
    send(stage, message, {
      preparation: {
        ...(actions.destination ? { destination: actions.destination } : {}),
        context,
        guides,
        checks,
        skills,
        step,
        groups,
        readiness: visible ? readiness : undefined,
      },
    })
  }
  const help = {
    C: 'C seleciona um arquivo Markdown e copia o conteúdo para .factory. Enter volta sem anexar.',
    G: 'G permite ao Codex planejar os cartões com o documento e o contexto. A implementação aguarda outra decisão. Enter volta sem planejar.',
    A: 'A autoriza o Codex, a escrita local e os testes após nova conferência. Enter guarda o plano. Use N para rever os cartões sem planejar de novo.',
  }
  const choose = async (
    key: keyof typeof help,
    prompt: string,
    review?: Pick<SetupChoice, 'titles' | 'groups' | 'highRisk'>,
  ) => {
    for (;;) {
      const answer = await ask(prompt, {
        key,
        destination: actions.destination,
        codex: actions.codex,
        help: key === 'G' && actions.destination ? actions.destination : help[key],
        summary,
        readiness,
        source: input?.origem.fonte,
        branch: input?.origem.branch,
        kind: input?.origem.tipo,
        ...review,
      })
      if (answer === key) return true
      if (!answer) return false
      if (answer === '?') notify('AJUDA', help[key])
      else notify('OPÇÃO', 'Use ' + key + ' para continuar, ? para ajuda ou Enter para voltar ao menu.')
    }
  }
  const paused = (error: unknown) => {
    if (!(error instanceof Error && 'codigo' in error && error.codigo === 'PAUSA_MANUAL')) return false
    update(
      'paused',
      'PAUSA',
      'Confirmação suspensa. A pausa manual foi preservada. Quando a pausa terminar, use D e depois N para rever o plano.',
    )
    return true
  }
  const stop = () => update('idle', 'MENU', 'Preparação interrompida. Nenhum executor iniciado.')
  update('source', 'MAPA', '1/4 · ' + summary.context)
  const hasInput = Boolean(input)
  if (!input) {
    if (!(await choose('C', '  C seleciona uma SPEC local · Enter volta ao menu > '))) return stop()
    try {
      input = await actions.attach()
      if (!input) return stop()
      summary = inspect(input.spec)
    } catch (error) {
      update('error', 'ATENÇÃO', 'Confira o documento selecionado no terminal.')
      throw error
    }
  }
  const source = input.origem.tipo
  const path =
    source === 'ENTREVISTA' ? 'Entrevista → PRD → SPEC' : source === 'PRD' ? 'PRD → SPEC' : 'SPEC'
  update(
    input.existente ? 'generating' : 'plan',
    'FONTE',
    '2/4 · ' + path + ' → cartões' + (hasInput ? '' : ' · ' + summary.context),
  )
  report('GUIAS', summary.guides)
  report('PROVAS', summary.checks)
  report('SKILLS', summary.skills)
  report(
    'PRIVACIDADE',
    input.existente
      ? 'A consulta ao plano salvo é local. Só a implementação autorizada envia contexto ao Codex e executa testes.'
      : actions.destination ||
          'O Codex pode enviar o documento, contexto e trechos do projeto ao provedor associado ao seu login. Use dados fictícios e um projeto de confiança. Sem publicação no GitHub.',
  )
  if (
    !input.existente &&
    !(await choose(
      'G',
      actions.destination
        ? '  G autoriza o planejamento com o destino exibido · Enter volta > '
        : '  G autoriza o planejamento com Codex · Enter volta > ',
    ))
  )
    return stop()
  update(
    'generating',
    'PLANEJAR',
    input.existente ? 'Conferindo o plano salvo.' : 'Preparando os cartões em leitura.',
  )
  let plan
  try {
    plan = await actions.plan(input)
  } catch (error) {
    if (paused(error)) return
    update(
      'error',
      'ATENÇÃO',
      'Não foi possível concluir a preparação. Consulte o motivo no terminal. Nenhum executor iniciado.',
    )
    throw error
  }
  const { tarefas, ondas } = plan
  const describe = plan.manualReview ? notify : report
  describe(
    'PLANO',
    '3/4 · ' +
      tarefas.length +
      (tarefas.length === 1 ? ' cartão' : ' cartões') +
      ' no Kanban. Confira as provas e dependências.',
  )
  readiness = taskReadiness(tarefas, plan.planningMethod, summary.inventory, plan.scopedGuides)
  describe('MÉTODO', readiness.planning + ' ' + readiness.usage)
  describe('SKILLS', readiness.skills)
  for (const [index, card] of tarefas.entries()) {
    const row = readiness.cards[index]
    describe(card.id, card.titulo + ' · ' + row.context)
    describe('PROVA ' + card.id, row.check + ' Foco sugerido · ' + row.focus)
  }
  if (plan.manualReview) {
    update(
      'manual',
      'CONFERÊNCIA',
      'Plano salvo. Confira os comandos e o escopo em plano.json e implementation-slices.md. Execução automática indisponível.',
      ondas,
    )
    return
  }
  if (actions.canRun === false) {
    update('saved', 'MENU', 'Plano salvo. Use K para autorizar o Codex para AFK.', ondas)
    return
  }
  const parallel = ondas?.filter((group) => group.length > 1) ?? []
  update(
    'review',
    'REVISAR_PLANO',
    parallel.length
      ? 'Paralelismo possível · ' + parallel.map((group) => group.join(' + ')).join('  /  ')
      : 'Execução prevista em série.',
    ondas,
  )
  if (
    !(await choose(
      'A',
      '  A autoriza Codex, escrita em branches locais e testes · Enter mantém o plano > ',
      {
        titles: tarefas.map((card) => card.titulo),
        groups: ondas,
        highRisk: tarefas.filter((card) => card.risco === 'alto').map((card) => card.id),
      },
    ))
  ) {
    update('saved', 'MENU', 'Plano preservado. Nenhuma implementação iniciada.', ondas)
    return
  }
  update('start', 'INICIAR', '4/4 · Revalidando o plano, a base e as reservas.')
  try {
    if (!plan.planVersion) throw Error('Falta a versão do plano. Confira os cartões novamente.')
    await actions.implement({ ...input, existente: true, planVersion: plan.planVersion })
  } catch (error) {
    if (paused(error)) return
    update(
      'error',
      'ATENÇÃO',
      'Confirmação encerrada. Volte ao menu e confira o estado do projeto antes de continuar.',
    )
    throw error
  }
}
