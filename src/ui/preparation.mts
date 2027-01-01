import type { Preparation } from '../lib/doctor/setup.mjs'

type Action = { index: number; title: string; detail: string; choice?: [string, string, string] }
type MonitorState = { desatualizado?: boolean; instavel?: boolean; pedido?: string }
const guidance: Record<Preparation['step'], Action> = {
  source: {
    index: 1,
    title: 'Escolha sua especificação',
    choice: ['C', 'Escolher arquivo', 'Voltar ao menu'],
    detail:
      'Selecione um arquivo Markdown. A cópia fica em .factory e o documento original permanece no lugar.',
  },
  plan: {
    index: 2,
    title: 'Confira o projeto antes de planejar',
    choice: ['G', 'Planejar com Codex', 'Voltar ao menu'],
    detail:
      'O provedor pode receber documentos, respostas e contexto. Aprove o PRD, responda à entrevista técnica e aprove a SPEC no terminal antes de gerar as fatias.',
  },
  generating: {
    index: 3,
    title: 'Preparando o plano',
    detail: 'Acompanhe a etapa no terminal. A implementação aguarda sua decisão.',
  },
  review: {
    index: 3,
    title: 'Revise os cartões e as provas',
    choice: ['A', 'Autorizar implementação', 'Manter o plano'],
    detail:
      'A implementação permite ao Codex escrever em branches locais e executar testes. Se preferir decidir depois, retome com N sem gerar outro plano.',
  },
  paused: {
    index: 3,
    title: 'Confirmação suspensa',
    detail:
      'Pausa manual preservada. Se o terminal ainda aguarda uma resposta, Enter volta ao menu. Quando a pausa terminar, use D e depois N para conferir o projeto.',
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

export function renderPreparation(
  data: Preparation | undefined,
  escapeText: (value: string) => string,
  monitor?: MonitorState,
) {
  if (!data || !Object.hasOwn(guidance, data.step)) return ''
  const { index, title, detail, choice } = guidance[data.step]
  const uncertain = Boolean(monitor?.desatualizado || monitor?.instavel || monitor?.pedido)
  const steps = ['Projeto', 'Documento', 'Plano', 'Implementação']
  const rail = steps
    .map((label, i) => {
      const state = i + 1 === index ? ' aria-current="step"' : i + 1 < index ? ' class="checked"' : ''
      return '<li' + state + '><b>' + (i + 1 < index ? '✓' : i + 1) + '</b>' + label + '</li>'
    })
    .join('')
  const facts = [
    ...(data.destination ? [['Processamento', data.destination]] : []),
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
  const commands =
    choice && !uncertain
      ? '<div class="prep-keys" aria-label="Teclas no terminal">' +
        '<span><kbd>' +
        choice[0] +
        '</kbd>' +
        (data.destination && choice[0] === 'G' ? 'Gerar plano' : choice[1]) +
        '</span>' +
        '<span><kbd>Enter</kbd>' +
        choice[2] +
        '</span>' +
        '<span><kbd>?</kbd>Ajuda</span></div>'
      : ''
  const waiting = uncertain || ['manual', 'paused', 'error'].includes(data.step)
  const status = uncertain ? 'Confira o terminal' : title
  const message = uncertain
    ? 'Aguarde uma leitura atualizada antes de decidir. O painel continua em modo de leitura.'
    : detail
  const label = commands ? 'No terminal' : waiting ? 'Atenção' : 'Só leitura'
  return (
    '<section class="card preparation" aria-label="Preparação guiada">' +
    '<ol class="prep-rail">' +
    rail +
    '</ol>' +
    '<div class="prep-action' +
    (waiting ? ' prep-wait' : '') +
    '" role="status">' +
    '<div><div class="prep-label">' +
    label +
    '</div><h2>' +
    status +
    '</h2><p>' +
    message +
    '</p></div>' +
    commands +
    '</div>' +
    (waves
      ? '<div class="prep-groups"><h3>Ordem planejada</h3><ol>' +
        waves +
        '</ol><p>Cartões na mesma onda podem avançar em paralelo. A integração segue a ordem do plano.</p></div>'
      : '<dl>' + details + '</dl>') +
    renderReadiness(data.readiness, escapeText) +
    '</section>'
  )
}
