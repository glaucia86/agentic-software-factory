export type PlanningMethod = 'requested' | 'internal' | 'unknown'
type PlanningRecord = { solicitadas?: unknown; orientacaoInterna?: unknown }
export function planningMethodOf(record?: PlanningRecord): PlanningMethod {
  const names = record?.solicitadas
  if (!Array.isArray(names)) return 'unknown'
  if (names.length === 1 && names[0] === 'to-tickets' && record?.orientacaoInterna === false)
    return 'requested'
  return names.length === 0 && record?.orientacaoInterna === true ? 'internal' : 'unknown'
}

export type TaskScope = {
  id: string
  titulo?: string
  depois?: string
  referencia?: string
  falha?: string
  risco?: string
  depende?: string[]
  arquivos?: string[]
  teste?: string
  provas?: { criterio: string }[]
}

export const reviewSkills = {
  codigo: ['code-review', 'code-review-and-quality'],
  limpeza: ['clean-code', 'ponytail'],
  verificacao: [],
  seguranca: [],
} as const

type Inventory = { present: string[]; ambiguous: string[]; partial: boolean }

// Inspect only the card's intended behavior and acceptance criteria. Neither a project
// keyword nor an out-of-scope item is evidence that this card exercises a capability.
export function taskCheck(card: TaskScope) {
  const goal = [
    card.titulo,
    card.depois,
    card.referencia,
    card.falha,
    ...(card.provas ?? []).map((proof) => proof.criterio),
  ].join(' ')
  const checks = []
  if (/\bRAG\b/i.test(goal))
    checks.push('RAG · teste fontes, ausência de evidência e isolamento com dados fictícios.')
  if (/\bMCP\b/i.test(goal))
    checks.push('MCP · simule o servidor e teste permissão, recusa e repetição.')
  if (/\b(salvar|gravar|persistir|persistência|reabrir|save|persist|reopen|reload)\b/i.test(goal))
    checks.push('Ao reabrir pela entrada pública, confira o estado salvo e as permissões.')
  if (!checks.length) checks.push('Defina a prova pública de sucesso e a de falha antes da mudança.')
  if (card.risco === 'alto') checks.push('Teste também a reversão.')
  return checks.join(' ')
}

function summarizeCard(card: TaskScope, guide?: string) {
  const dependencies = (card.depende ?? []).filter((id) => /^T\d{2,3}$/.test(id))
  const files = new Set(card.arquivos).size
  const evidence = card.provas?.length ?? 0
  const context = [
    dependencies.length > 3
      ? 'Após ' + dependencies.length + ' cartões'
      : dependencies.length
        ? 'Após ' + dependencies.join(', ')
        : 'Sem dependências declaradas',
    guide,
    files ? files + (files === 1 ? ' arquivo' : ' arquivos') : 'escopo a conferir',
    evidence
      ? evidence + (evidence === 1 ? ' prova prevista' : ' provas previstas')
      : 'provas a definir',
    card.risco === 'alto' ? 'risco alto' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const focus = ['tdd']
  if (dependencies.length || files > 1) focus.push('handoff')
  if (card.risco === 'alto') focus.push(...reviewSkills.codigo)
  return { id: card.id, context, check: taskCheck(card), focus: focus.join(' + ') }
}

export function taskReadiness(
  tasks: TaskScope[],
  method?: PlanningMethod,
  inventory?: Inventory,
  guides?: Record<string, string>,
) {
  const planning =
    method === 'requested'
      ? 'Plano · to-tickets solicitada ao Codex.'
      : method === 'internal'
        ? 'Orientação interna no planejamento.'
        : 'Método de planejamento sem registro.'
  const skillNames = ['tdd', 'handoff', ...Object.values(reviewSkills).flat()]
  const availability = skillNames.map((name) => {
    const state = inventory?.ambiguous.includes(name)
      ? 'duplicada'
      : inventory?.present.includes(name)
        ? 'em disco'
        : !inventory || inventory.partial
          ? 'a confirmar'
          : 'não localizada'
    return { name, state }
  })
  return {
    planning,
    availability,
    skills: availability.map((item) => item.name + ' · ' + item.state).join('  /  '),
    usage: 'Uso efetivo não comprovado. Confira a habilitação no Codex. Nenhuma instalação automática.',
    cards: tasks.map((card) => summarizeCard(card, guides?.[card.id])),
  }
}
