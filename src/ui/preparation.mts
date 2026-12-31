import type { Preparation } from '../lib/doctor/setup.mjs'

type Action = { index: number; title: string; detail: string; key?: string }
const guidance: Record<Preparation['step'], Action> = {
  source: {
    index: 1,
    title: 'Escolha sua especificação',
    key: 'C',
    detail:
      'No terminal, selecione um arquivo Markdown. Uma cópia local fica em .factory. O original permanece no lugar.',
  },
  plan: {
    index: 2,
    title: 'Confira o projeto antes de planejar',
    key: 'G',
    detail:
      'No terminal, autorize o planejamento com Codex. O provedor pode receber o documento e trechos do projeto. Enter volta ao menu.',
  },
  generating: {
    index: 3,
    title: 'Preparando o plano',
    detail: 'Acompanhe a etapa no terminal. A implementação aguarda sua decisão.',
  },
  review: {
    index: 3,
    title: 'Revise os cartões e as provas',
    key: 'A',
    detail:
      'No terminal, autorize o Codex a escrever em branches locais e executar testes. Enter guarda o plano para depois.',
  },
  paused: {
    index: 3,
    title: 'Confirmação suspensa',
    detail:
      'Pausa manual preservada. Quando ela terminar, use D no menu e depois N para rever o plano. A decisão anterior não será repetida.',
  },
  manual: {
    index: 3,
    title: 'Plano salvo para conferência',
    detail:
      'Confira os comandos e o escopo em plano.json e implementation-slices.md. A execução automática está indisponível. Consulte os cartões com G no menu.',
  },
  start: {
    index: 4,
    title: 'Conferindo a autorização',
    detail: 'A Factory vai conferir o plano, a base e as reservas antes de iniciar.',
  },
  idle: {
    index: 0,
    title: 'Preparação interrompida',
    detail: 'Use N no menu do terminal para voltar à preparação. Nenhum executor iniciado.',
  },
  saved: {
    index: 3,
    title: 'Plano salvo',
    detail:
      'O Kanban está disponível em leitura. Volte à preparação com N no terminal quando quiser implementar.',
  },
  error: {
    index: 0,
    title: 'Preparação pendente',
    detail:
      'Confira o motivo no terminal antes de continuar. Volte ao menu e confira o estado do projeto.',
  },
}

function renderReadiness(report: Preparation['readiness'], escapeText: (text: string) => string) {
  if (!report || !report.cards.length) return ''
  const skills = report.availability
    .map(({ name, state }) => '<li><b>' + escapeText(name) + '</b> ' + escapeText(state) + '</li>')
    .join('')
  const checks = report.cards
    .map(
      ({ id, context, check, focus }) =>
        '<li><div class="prep-id">' +
        escapeText(id) +
        '</div><div><strong>' +
        escapeText(context) +
        '</strong><p>' +
        escapeText(check) +
        '</p><p class="prep-focus">Foco sugerido · ' +
        escapeText(focus) +
        '</p></div></li>',
    )
    .join('')
  return (
    '<section class="readiness" aria-labelledby="before-start"><h3 id="before-start">Antes de implementar</h3>' +
    '<p>' +
    escapeText(report.planning) +
    ' ' +
    escapeText(report.usage) +
    '</p>' +
    '<ul aria-label="Inventário local de skills">' +
    skills +
    '</ul>' +
    '<ol id="task-checks" aria-label="Provas sugeridas por cartão" tabindex="0">' +
    checks +
    '</ol></section>'
  )
}

export function renderPreparation(data: Preparation | undefined, escapeText: (value: string) => string) {
  if (!data || !Object.hasOwn(guidance, data.step)) return ''
  const { index, title, detail, key } = guidance[data.step]
  const steps = ['Projeto', 'Documento', 'Plano', 'Implementação']
  const rail = steps
    .map((label, i) => {
      const state = i + 1 === index ? ' aria-current="step"' : i + 1 < index ? ' class="checked"' : ''
      return '<li' + state + '><b>' + (i + 1 < index ? '✓' : i + 1) + '</b>' + label + '</li>'
    })
    .join('')
  const facts = [
    ['Projeto', data.context],
    ['Guias para a IA', data.guides],
    ['Verificação', data.checks],
    ['Skills locais', data.skills],
  ]
  const details = facts
    .map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + escapeText(value) + '</dd></div>')
    .join('')
  const waves =
    (data.step === 'review' || data.step === 'saved' || data.step === 'manual' ? data.groups : undefined)
      ?.map(
        (group, i) => '<li><span>Onda ' + (i + 1) + '</span> ' + escapeText(group.join(' + ')) + '</li>',
      )
      .join('') ?? ''
  const command = key ? '<kbd>' + key + '</kbd>' : ''
  return (
    '<section class="card preparation" aria-label="Preparação guiada">' +
    '<ol class="prep-rail">' +
    rail +
    '</ol>' +
    '<div class="prep-action" role="status">' +
    command +
    '<div><h2>' +
    title +
    '</h2><p>' +
    detail +
    '</p></div></div>' +
    (waves
      ? '<div class="prep-groups"><h3>Ordem planejada</h3><ol>' +
        waves +
        '</ol><p>Cartões na mesma onda podem avançar em paralelo. A integração segue a ordem do plano.</p></div>'
      : '<dl>' + details + '</dl>') +
    renderReadiness(data.readiness, escapeText) +
    '</section>'
  )
}
