type Entry = {
  id: string
  spec: string
  existente: boolean
  origem: { digest: string; branch: string; head: string; tipo: string }
}
type Card = { id: string; titulo: string; depende: string[] }
type SetupActions = {
  ask: (prompt: string) => Promise<string>
  notify: (stage: string, message: string) => void
  inspect: (spec: string) => string
  attach: () => Promise<Entry | undefined>
  plan: (input: Entry) => Promise<{ tarefas: Card[] }>
  implement: (input: Entry) => Promise<void>
}
export async function guideSetup(actions: SetupActions, input?: Entry) {
  const { ask, notify, inspect } = actions
  notify('MAPA', '1/4 · ' + inspect(input?.spec ?? ''))
  if (!input) {
    if ((await ask('  C seleciona uma SPEC local · Enter volta ao menu > ')) !== 'C') return
    input = await actions.attach()
    if (!input) return
  }
  notify('FONTE', '2/4 · ' + input.origem.tipo + ' · ' + inspect(input.spec))
  notify(
    'PRIVACIDADE',
    'O Codex pode enviar o documento, contexto e trechos do projeto ao provedor associado ao seu login. Use dados fictícios e um projeto de confiança. Sem publicação no GitHub.',
  )
  if (!input.existente && (await ask('  G autoriza o planejamento com Codex · Enter volta > ')) !== 'G')
    return
  const { tarefas } = await actions.plan(input)
  notify(
    'PLANO',
    '3/4 · ' +
      tarefas.length +
      ' cartões no Kanban. Veja dependências e provas antes de autorizar a execução.',
  )
  for (const card of tarefas)
    notify(
      card.id,
      card.titulo + (card.depende.length ? ' · após ' + card.depende.join(', ') : ' · sem dependências'),
    )
  if (
    (await ask('  A autoriza Codex, escrita em branches locais e testes · Enter mantém o plano > ')) !==
    'A'
  )
    return
  notify('INICIAR', '4/4 · Revalidando o plano, a base e as reservas.')
  await actions.implement(input)
}
