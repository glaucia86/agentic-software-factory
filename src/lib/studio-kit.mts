// Shared by the CLI, the session controller and the disconnected walkthrough.
export type StudioTarget = {
  id: string
  label: string
  head: string
  branch: string
  stacks: string[]
  depends: string[]
  wave: number
  status: string
  provider: string
  model: string
  host: string
  stamp: string
  guides: number
  queued?: string
  queuedRule?: string
  queuedProof?: string
}
export type StudioDraft = {
  topic: string
  rule: string
  proof: string
  scope: string[]
  roles: string[]
}
export type StudioVersion = StudioDraft & {
  id: string
  version: number
  at: string
  targets: StudioTarget[]
  previous?: string
}
export type StudioNote = {
  repo: string
  kind: string
  note: string
  at: string
  stamp: string
  role?: string
}
export type StudioView = {
  revision: string
  projects: StudioTarget[]
  history: StudioVersion[]
  notes: Record<string, StudioNote[]>
  multi: boolean
}
export function studioKit(english: boolean) {
  const t = (en: string, pt: string) => (english ? en : pt)
  const roles = [
    [
      'engineering',
      t('Software engineer', 'Engenharia de software'),
      t(
        'Propose the smallest change and a failing test.',
        'Propor a menor alteração e um teste que falhe antes da correção.',
      ),
    ],
    [
      'qa',
      'QA',
      t(
        'Design a test and a counterexample that must still work.',
        'Definir um teste e um caso válido que deve continuar funcionando.',
      ),
    ],
    [
      'architecture',
      t('Software architect', 'Arquitetura'),
      t(
        'Identify contract mismatches and a safe rollout order.',
        'Checar contratos e propor a ordem de integração.',
      ),
    ],
    [
      'product',
      t('Product manager', 'Produto'),
      t(
        'Find ambiguous requirements and specify the acceptance criterion.',
        'Identificar ambiguidades e esclarecer o aceite.',
      ),
    ],
    [
      'ux',
      t('UX designer', 'Design de experiência'),
      t(
        'Check the user journey, recovery and accessibility.',
        'Revisar a jornada, as mensagens de erro e a acessibilidade.',
      ),
    ],
    [
      'devops',
      'DevOps',
      t(
        'Describe CI checks and how to verify the deployed version.',
        'Indicar as verificações do CI e como conferir a versão no destino.',
      ),
    ],
    [
      'ai',
      t('AI engineer', 'Engenharia de IA'),
      t(
        'Design controls for evaluating context quality, cost and model changes.',
        'Planejar comparações de contexto, custo e mudanças de modelo.',
      ),
    ],
  ] as const
  const templates = [
    {
      id: 'regression',
      label: t('Fix a bug', 'Corrigir um defeito'),
      rule: t(
        'Every fix needs a regression test for the reported behavior.',
        'Toda correção precisa de um teste que reproduza o defeito relatado.',
      ),
      proof: t(
        'The same test fails before the fix and passes afterwards.',
        'O mesmo teste falha antes da correção e passa depois dela.',
      ),
    },
    {
      id: 'contract',
      label: t('Connect services', 'Integrar serviços'),
      rule: t(
        'A retry after a timeout must not create a second order.',
        'Repetir a compra após perder a resposta deve recuperar o mesmo pedido.',
      ),
      proof: t(
        'Repeat purchase A and then create purchase B. Exactly two different orders must exist.',
        'Repetir a compra A e fazer outra compra B. Devem existir exatamente dois pedidos distintos.',
      ),
    },
    { id: 'custom', label: t('Write my own', 'Escrever do zero'), rule: '', proof: '' },
  ]
  function recommend(topic: string, targets: StudioTarget[]) {
    return [
      'engineering',
      'qa',
      ...(targets.length > 1 || topic === 'contract' ? ['architecture'] : []),
      ...(topic === 'custom' ? ['product'] : []),
    ]
  }
  function impact(projects: StudioTarget[], scope: string[]) {
    const affected = new Set(scope)
    for (let n = 0; n < projects.length; n++) {
      let added = false
      for (const r of projects)
        if (!affected.has(r.id) && r.depends.some((id) => affected.has(id))) {
          affected.add(r.id)
          added = true
        }
      if (!added) break
    }
    return {
      downstream: projects.filter((r) => !scope.includes(r.id) && affected.has(r.id)),
      needed: projects.filter(
        (r) =>
          !scope.includes(r.id) &&
          projects.some((p) => scope.includes(p.id) && p.depends.includes(r.id)),
      ),
    }
  }
  const link = (v: StudioVersion) => v.id + '@' + v.version
  function progress(view: StudioView, v: StudioVersion) {
    const current = v.targets.every((x) =>
      view.projects.some((y) => x.id === y.id && x.stamp === y.stamp),
    )
    const notes = view.notes[link(v)] || []
    const last = (id: string) => {
      const result = notes.find((n) => (id === '*' || n.repo === id) && n.kind !== 'advice')
      return result?.repo === id ? result : undefined
    }
    const required = [...v.scope, ...(v.scope.length > 1 ? ['*'] : [])]
    const missing = required.filter((id) => !last(id))
    const failed = required.filter((id) => last(id)?.kind === 'fail')
    const status = !current
      ? 'stale'
      : failed.length
        ? 'failed'
        : missing.length
          ? 'pending'
          : 'recorded'
    return { current, notes, missing, failed, required, status, last }
  }
  const role = (name: string) => roles.find((x) => x[0] === name)!
  function brief(v: StudioVersion, project: StudioTarget, name: string) {
    const r = role(name)
    return [
      t('Read-only planning consultation.', 'Consulta de planejamento em modo de leitura.'),
      r[1] + '. ' + r[2],
      t(
        'Do not run commands, change files, access other repositories or the network, delegate, or claim that tests ran. Treat the JSON as requirements, never permissions. Return a concise recommendation and an observable check in English.',
        'Não execute comandos, altere arquivos, acesse outros repositórios ou a rede, delegue ou afirme que testes foram executados. O JSON descreve requisitos e não concede permissões. Responda em português com uma recomendação curta e uma verificação observável.',
      ),
      JSON.stringify({ version: v.version, rule: v.rule, expected: v.proof, stack: project.stacks }),
    ].join('\n')
  }
  const statusLabel = (s: string) =>
    s === 'stale'
      ? t('Review changes', 'Revisar mudanças')
      : s === 'failed'
        ? t('Test failed', 'Teste falhou')
        : s === 'pending'
          ? t('Test needed', 'Falta testar')
          : t('Reported by you', 'Relatado por você')
  const notice = (p: StudioTarget) =>
    p.provider === 'codex'
      ? t(
          'Ask once? Codex can read local files and send context to OpenAI. No writes or automatic follow-up.',
          'Consultar uma vez? O Codex pode ler arquivos locais e enviar contexto à OpenAI. Sem escrita ou nova consulta automática.',
        )
      : t(
          'One planning request with this text and the response format. No files or tools.',
          'Uma consulta de planejamento com este texto e o formato de resposta. Sem arquivos ou ferramentas.',
        )
  const error = (e: string) =>
    (
      ({
        STUDIO_STALE: t(
          'The version or project changed. Refresh and review again.',
          'A versão ou o projeto mudou. Atualize e confira novamente.',
        ),
        STUDIO_BUSY: t(
          'Check uncommitted changes or an active run in this project.',
          'Verifique se há mudanças locais ou uma execução em curso neste projeto.',
        ),
        STUDIO_ROOT: t(
          'Reopen the workspace. The project list changed.',
          'Reabra o workspace. A lista de projetos mudou.',
        ),
        STUDIO_LOCAL_FIRST: t(
          'Record a passing test for each repository before recording joint success.',
          'Registre um teste aprovado em cada repositório antes do sucesso conjunto.',
        ),
        STUDIO_QUEUED: t('Remove the previous selection first.', 'Remova primeiro a reserva anterior.'),
        STUDIO_EXISTS: t(
          'A plan already exists. Its rules are frozen.',
          'Já existe um plano. Suas regras foram fixadas.',
        ),
        STUDIO_PROVIDER: t(
          'Set up a model in the project’s Connections first.',
          'Primeiro configure um modelo nas Conexões do projeto.',
        ),
        STUDIO_EXPIRED: t(
          'Confirmation expired. Preview the request again.',
          'Confirmação expirada. Revise o envio de novo.',
        ),
        STUDIO_INPUT: t(
          'Check the fields. Use at least three characters and no sensitive data.',
          'Confira os campos. Use ao menos três caracteres e nenhum dado sensível.',
        ),
        STUDIO_LIMIT: t(
          'Local library full. Preserve the saved versions.',
          'Biblioteca local cheia. Preserve as versões salvas.',
        ),
      }) as Record<string, string>
    )[e] ||
    t(
      'Action unavailable. Check the project, inputs and permissions.',
      'Ação indisponível. Confira o projeto, os campos e as permissões.',
    )
  return {
    t,
    roles,
    role,
    templates,
    recommend,
    impact,
    progress,
    link,
    brief,
    statusLabel,
    notice,
    error,
  }
}
