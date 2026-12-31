type BoardItem = {
  id: string
  titulo: string
  estado: string
  etapa?: string | null
  depende?: string[]
  entrega?: {
    pr?: number | null
    pedido?: boolean
    remoto?: string | null
    incerta?: boolean
    humana?: boolean
  }
}
type BoardData = {
  itens: BoardItem[]
  atual: string
  foco: string
  status: string
  doctor?: { pedido?: boolean | string }
  perfil?: boolean
}
// Keep the original lane identifiers independent of the display order.
const boardStages = ['Na fila', 'Construção', 'Validação', 'Em pausa', 'Concluídos', 'Entrega']
const displayOrder = [0, 1, 2, 5, 3, 4]
const deliveryStages = [
  'PUBLICAR',
  'ACOMPANHAR',
  'ENTREGAR',
  'PR',
  'CI',
  'MERGE',
  'SMOKE',
  'POS_MERGE',
  'FECHAR',
]
const stageText: Record<string, string> = {
  ISOLAR: 'Preparação',
  RED: 'Teste inicial',
  CONSTRUIR: 'Implementação',
  PROVAR: 'Provas',
  REVISAR: 'Revisão',
  CONSOLIDAR: 'Consolidação',
  ENTREGAR: 'Integração',
  SMOKE: 'Teste pós-merge',
  POS_MERGE: 'Pós-merge',
  RETORNO: 'Retorno do PR',
  LIMITE: 'Limite de rodadas',
  QUALIFICAR: 'Qualificação',
  ACEITE: 'Aceite humano',
  FECHAR: 'Fechamento',
  PUBLICAR: 'Abrindo PR',
  ACOMPANHAR: 'Acompanhando PR',
}
function progressLabel(item: BoardItem) {
  const stage = item.etapa
  if (!stage) return 'Sem dependências pendentes'
  const delivery = item.entrega
  if (delivery && ['PUBLICAR', 'ACOMPANHAR', 'ENTREGAR'].includes(stage)) {
    if (delivery.incerta) return 'Abertura do PR a confirmar'
    if (delivery.pr) {
      const pr = 'PR #' + delivery.pr
      if (delivery.humana || delivery.remoto === 'humana') return pr + ' · Revisão humana'
      if (delivery.pedido) return pr + ' · Merge solicitado'
      if (delivery.remoto === 'ci') return pr + ' · CI'
      if (delivery.remoto === 'fila') return pr + ' · Na fila de merge'
      return pr
    }
  }
  return Object.hasOwn(stageText, stage) ? stageText[stage] : stage.replaceAll('_', ' ')
}
export function boardLane(item: BoardItem, data: BoardData): number {
  if (['INTEGRADA', 'VERIFICADA_LOCAL'].includes(item.estado)) return 4
  if (
    item.etapa === 'LIMITE' ||
    ['BLOQUEADA', 'PAUSADA', 'BLOQUEADO', 'PAUSADO'].includes(item.estado) ||
    (data.foco === item.id &&
      (data.doctor?.pedido ||
        ['BLOQUEADA', 'PAUSA', 'PAUSADA', 'AGUARDA_RESPOSTA', 'INTERVENCAO', 'BLOQUEADO'].includes(
          data.status,
        )))
  )
    return 3
  if (deliveryStages.includes(item.etapa ?? '')) return 5
  if (['PROVAR', 'REVISAR', 'CONSOLIDAR', 'QUALIFICAR', 'ACEITE', 'RETORNO'].includes(item.etapa ?? ''))
    return 2
  return item.etapa || ['EM_EXECUCAO', 'RODANDO'].includes(item.estado) ? 1 : 0
}
export function renderBoard(
  data: BoardData,
  expanded: boolean,
  escapeText: (text: string) => string,
): string {
  if (data.perfil) return ''
  const items = boardStages.map(() => [] as BoardItem[])
  const completed = new Set(data.itens.filter((t) => boardLane(t, data) === 4).map((t) => t.id))
  for (const item of data.itens) items[boardLane(item, data)].push(item)
  function renderCard(item: BoardItem) {
    const missing = item.depende?.filter((id) => !completed.has(id)) ?? []
    const caption = missing.length
      ? 'Após ' + missing.join(', ')
      : item.estado === 'VERIFICADA_LOCAL'
        ? 'Validado localmente'
        : item.estado === 'INTEGRADA'
          ? 'Integrado'
          : progressLabel(item)
    return (
      '<button data-card="' +
      escapeText(item.id) +
      '" aria-pressed="' +
      (data.atual === item.id) +
      '"><b>' +
      escapeText(item.id) +
      '</b><span>' +
      escapeText(item.titulo) +
      '</span><small>' +
      escapeText(caption) +
      '</small></button>'
    )
  }
  const label = displayOrder.map(
    (index) =>
      '<section aria-label="' +
      boardStages[index] +
      '"><h3>' +
      boardStages[index] +
      ' <em>' +
      items[index].length +
      '</em></h3>' +
      items[index].map(renderCard).join('') +
      (items[index].length ? '' : '<small>Sem cartões</small>') +
      '</section>',
  )
  return (
    '<section class="card kanban"><button class="board-switch" data-board="toggle" aria-expanded="' +
    expanded +
    '" aria-controls="board"><strong>Kanban</strong><span>' +
    completed.size +
    ' de ' +
    data.itens.length +
    ' concluídos</span><b>' +
    (expanded ? 'Recolher ↑' : 'Ver cartões ↓') +
    '</b></button><div id="board"' +
    (expanded ? '' : ' hidden') +
    '>' +
    (expanded ? label.join('') : '') +
    '</div></section>'
  )
}
// Move only this scroll container, and only on selection or lane changes.
export function followCard(
  board: HTMLElement | null,
  item: BoardItem,
  data: BoardData,
  previous: string,
): string {
  const current = item.id + '/' + boardLane(item, data)
  if (!board || current === previous) return current
  const card = board.querySelector?.<HTMLElement>('[data-card][aria-pressed="true"]')
  if (!card) return ''
  const area = board.getBoundingClientRect()
  const box = card.getBoundingClientRect()
  const clippedX = box.left < area.left || box.right > area.right
  const clippedY = box.top < area.top || box.bottom > area.bottom
  if (clippedX || clippedY) {
    board.scrollTo(
      clippedX ? board.scrollLeft + box.left - area.left - 14 : board.scrollLeft,
      clippedY ? Math.max(0, board.scrollTop + box.top - area.top - 40) : board.scrollTop,
    )
  }
  return current
}
