type BoardItem = { id: string; titulo: string; estado: string; etapa?: string; depende?: string[] }
type BoardData = {
  itens: BoardItem[]
  atual: string
  foco: string
  status: string
  doctor?: { pedido?: boolean }
  perfil?: boolean
}
const boardStages = ['Na fila', 'Construção', 'Validação', 'Em pausa', 'Concluídos']
export function boardLane(item: BoardItem, data: BoardData): number {
  if (['INTEGRADA', 'VERIFICADA_LOCAL'].includes(item.estado)) return 4
  if (
    ['BLOQUEADA', 'PAUSADA', 'BLOQUEADO', 'PAUSADO'].includes(item.estado) ||
    (data.foco === item.id &&
      (data.doctor?.pedido ||
        ['BLOQUEADA', 'PAUSA', 'PAUSADA', 'INTERVENCAO', 'BLOQUEADO'].includes(data.status)))
  )
    return 3
  if (
    [
      'PROVAR',
      'REVISAR',
      'CONSOLIDAR',
      'ENTREGAR',
      'PR',
      'CI',
      'MERGE',
      'SMOKE',
      'POS_MERGE',
      'QUALIFICAR',
      'ACEITE',
    ].includes(item.etapa ?? '')
  )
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
          : item.etapa?.replaceAll('_', ' ') || 'Sem dependências pendentes'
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
  const label = items.map(
    (cards, index) =>
      '<section aria-label="' +
      boardStages[index] +
      '"><h3>' +
      boardStages[index] +
      ' <em>' +
      cards.length +
      '</em></h3>' +
      cards.map(renderCard).join('') +
      (cards.length ? '' : '<small>Sem cartões</small>') +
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
