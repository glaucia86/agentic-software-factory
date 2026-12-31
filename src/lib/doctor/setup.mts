import type { preparationReport } from '../project-context.mjs'

type Entry = {
  id: string
  spec: string
  existente: boolean
  origem: { digest: string; branch: string; head: string; tipo: string }
}
type Card = { id: string; titulo: string; depende: string[] }
type Summary = ReturnType<typeof preparationReport>
type Phase = 'source' | 'plan' | 'generating' | 'review' | 'start' | 'saved' | 'idle' | 'error'
export type Preparation = Summary & { step: Phase; groups?: string[][] }
type SetupActions = {
  ask: (prompt: string) => Promise<string>
  notify: (stage: string, message: string, details?: { preparation: Preparation }) => void
  inspect: (spec: string) => Summary
  attach: () => Promise<Entry | undefined>
  plan: (input: Entry) => Promise<{ tarefas: Card[]; ondas?: string[][] }>
  implement: (input: Entry) => Promise<void>
}

export async function guideSetup(actions: SetupActions, input?: Entry) {
  const { ask, notify, inspect } = actions
  let summary = inspect(input?.spec ?? '')
  const update = (step: Phase, stage: string, message: string, groups?: string[][]) =>
    notify(stage, message, { preparation: { ...summary, step, groups } })
  const choose = async (key: string, prompt: string) => {
    for (;;) {
      const answer = await ask(prompt)
      if (answer === key) return true
      if (!answer) return false
      notify('OPÇÃO', 'Use ' + key + ' para continuar ou Enter para voltar ao menu.')
    }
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
  notify('GUIAS', summary.guides)
  notify('PROVAS', summary.checks)
  notify('SKILLS', summary.skills)
  notify(
    'PRIVACIDADE',
    'O Codex pode enviar o documento, contexto e trechos do projeto ao provedor associado ao seu login. Use dados fictícios e um projeto de confiança. Sem publicação no GitHub.',
  )
  if (!input.existente && !(await choose('G', '  G autoriza o planejamento com Codex · Enter volta > ')))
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
    update(
      'error',
      'ATENÇÃO',
      'Não foi possível concluir a preparação. Consulte o motivo no terminal. Nenhum executor iniciado.',
    )
    throw error
  }
  const { tarefas, ondas } = plan
  notify(
    'PLANO',
    '3/4 · ' +
      tarefas.length +
      (tarefas.length === 1 ? ' cartão' : ' cartões') +
      ' no Kanban. Confira as provas e dependências.',
  )
  for (const card of tarefas)
    notify(
      card.id,
      card.titulo + (card.depende.length ? ' · após ' + card.depende.join(', ') : ' · sem dependências'),
    )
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
    ))
  ) {
    update('saved', 'MENU', 'Plano preservado. Nenhuma implementação iniciada.', ondas)
    return
  }
  update('start', 'INICIAR', '4/4 · Revalidando o plano, a base e as reservas.')
  await actions.implement(input)
}
