type BoardItem = {
  id: string
  titulo: string
  estado: string
  etapa?: string | null
  depende?: string[]
  rodada?: number
  previa?: boolean
  revisoes?: { resultado: string; recebida?: boolean }[]
  sha?: string | null
  pr?: number | null
  destino?: { situacao: string }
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
  doctor?: { pedido?: boolean | string; pedidoDestino?: boolean }
  perfil?: boolean
  demo?: boolean
}
// Keep the original lane identifiers independent of the display order.
const boardStages = [
  'A fazer',
  'Em andamento',
  'Validação',
  'Em pausa',
  'Concluídos',
  'Entrega',
  'Backlog',
]
const displayOrder = [6, 0, 1, 2, 5, 3, 4]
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
const deliveryLabels: Record<string, string> = {
  PENDENTE: 'Prova pendente',
  DIVERGENTE: 'Divergência no destino',
  VERIFICADA: 'Aguarda aceite humano',
  RECUSADA: 'Entrega recusada',
  ACEITA: 'Entrega aceita',
}
export function destinationLabel(target: { situacao: string }) {
  return Object.hasOwn(deliveryLabels, target.situacao)
    ? deliveryLabels[target.situacao]
    : 'Prova inválida'
}
export function finishedCard(item: BoardItem) {
  return (
    ['INTEGRADA', 'VERIFICADA_LOCAL'].includes(item.estado) &&
    (!item.destino || item.destino.situacao === 'ACEITA')
  )
}
// Target checks need attention without pausing the executor. Preserve explicit interventions.
export function doctorRequestsPause(item: BoardItem, data: BoardData) {
  const doctor = data.doctor
  return !!doctor?.pedido && !(doctor.pedidoDestino && item.destino && data.status === 'AGUARDA_ACEITE')
}
export function boardLane(item: BoardItem, data: BoardData, completed?: Set<string>): number {
  if (finishedCard(item)) return 4
  if (
    item.etapa === 'LIMITE' ||
    ['BLOQUEADA', 'PAUSADA', 'BLOQUEADO', 'PAUSADO'].includes(item.estado) ||
    (data.foco === item.id &&
      (doctorRequestsPause(item, data) ||
        ['BLOQUEADA', 'PAUSA', 'PAUSADA', 'AGUARDA_RESPOSTA', 'INTERVENCAO', 'BLOQUEADO'].includes(
          data.status,
        )))
  )
    return 3
  if (item.destino || deliveryStages.includes(item.etapa ?? '')) return 5
  if (['PROVAR', 'REVISAR', 'CONSOLIDAR', 'QUALIFICAR', 'ACEITE', 'RETORNO'].includes(item.etapa ?? ''))
    return 2
  if ((item.etapa && item.etapa !== 'PRONTA') || ['EM_EXECUCAO', 'RODANDO'].includes(item.estado))
    return 1
  const ready = completed ?? new Set(data.itens.filter(finishedCard).map((t) => t.id))
  return item.estado === 'BACKLOG' || item.depende?.some((id) => !ready.has(id)) ? 6 : 0
}
const laneIcons = [
  'M12 3a9 9 0 1 0 .01 0',
  'M12 3a9 9 0 1 0 .01 0M12 6a6 6 0 0 1 0 12Z',
  'M2 12Q12-2 22 12 12 26 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  'M12 3a9 9 0 1 0 .01 0M9 9v6m6-6v6',
  'M12 3a9 9 0 1 0 .01 0M8 12l3 3 5-6',
  'M4 5h16v14H4zM4 10h16M10 14h4',
  'm3 8 9-5 9 5-9 5ZM3 12l9 5 9-5M3 16l9 5 9-5',
]
function laneGlyph(n: number) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${laneIcons[n]}"/></svg>`
}
export function renderBoard(data: BoardData, expanded: boolean, escapeText: (text: string) => string) {
  if (data.perfil) return ''
  const items = boardStages.map(() => [] as BoardItem[])
  const completed = new Set(data.itens.filter(finishedCard).map((t) => t.id))
  for (const item of data.itens) items[boardLane(item, data, completed)].push(item)
  function renderCard(item: BoardItem, lane: number) {
    const missing = item.depende?.filter((id) => !completed.has(id)) ?? []
    const caption =
      lane === 4
        ? item.estado === 'VERIFICADA_LOCAL'
          ? 'Validado localmente'
          : 'Integrado'
        : lane === 3
          ? item.etapa === 'LIMITE'
            ? 'Limite de rodadas'
            : 'Em pausa'
          : lane === 6
            ? missing.length
              ? 'Após ' + missing.join(', ')
              : 'Backlog'
            : lane === 0
              ? 'Pronto para iniciar'
              : item.previa && item.etapa === 'PROVAR'
                ? 'Aguarda a base'
                : progressLabel(item)
    const id = escapeText(item.id)
    const title = escapeText(item.titulo)
    const round = item.rodada && lane !== 4 ? 'Rodada ' + item.rodada : ''
    const reports = item.revisoes ?? []
    const dots = reports
      .slice(0, 4)
      .map((x) => {
        const state =
          x.resultado === 'APROVADO'
            ? 'pass'
            : ['CORRIGIR', 'REPROVADO'].includes(x.resultado)
              ? 'fix'
              : x.resultado === 'EM_ANALISE'
                ? 'working'
                : 'wait'
        return `<i class="${state}"></i>`
      })
      .join('')
    const reportCount = reports.filter((x) => x.recebida ?? true).length
    const tag =
      lane === 2 && reports.length
        ? `<span class="verdicts"><span aria-hidden="true">${dots}</span>${reportCount}/4</span>`
        : item.sha && lane !== 4 && !item.destino
          ? `<code>${escapeText(item.sha.slice(0, 7))}</code>`
          : ''
    return `<button data-card="${id}" class="ticket column-${lane}" aria-pressed="${data.atual === item.id}" data-current="${data.foco === item.id}">
     <span class="ticket-ref"><b>${id}</b>${round ? '<span>' + escapeText(round) + '</span>' : ''}${item.previa ? '<span>Prévia</span>' : ''}</span>
     <span class="ticket-title"${data.demo ? '' : ' translate="no"'}>${title}</span>
     <small>${laneGlyph(lane)}<span>${escapeText(item.destino && lane !== 3 ? destinationLabel(item.destino) : caption)}</span></small>
     ${tag ? '<span class="ticket-extra">' + tag + '</span>' : ''}</button>`
  }
  const columns = displayOrder.filter((i) => i !== 3 || items[i].length > 0)
  const html = expanded
    ? columns
        .map((i) => {
          const name = boardStages[i]
          const rows = items[i]
          if (i === 4) rows.reverse()
          if (i === 3) rows.sort((a, b) => Number(b.id === data.foco) - Number(a.id === data.foco))
          return `<section data-lane="${i}" class="column-${i}" aria-label="${name}"><h3>${laneGlyph(i)}<span>${name}</span><em>${rows.length}</em></h3>
       <div id="lane-${i}" class="lane-stack">${rows.map((item) => renderCard(item, i)).join('') || '<div class="no-tickets">Sem cartões</div>'}</div></section>`
        })
        .join('')
    : ''
  return `<section class="card kanban" aria-label="Kanban"><div id="board" class="lanes-${columns.length}"${expanded ? '' : ' hidden'}>${html}</div></section>`
}

// Snapshot positions immediately before replacing the DOM. Only checkpoint changes move cards.
type TicketRect = { box: DOMRect; lane: string; visible: boolean }
export function boardRects(board?: HTMLElement | null) {
  const positions = new Map<string, TicketRect>()
  if (!board?.querySelectorAll || board.hidden) return positions
  const frame = board.getBoundingClientRect()
  for (const card of board.querySelectorAll<HTMLElement>('[data-card]')) {
    const box = card.getBoundingClientRect()
    const stack = card.parentElement!.getBoundingClientRect()
    positions.set(card.dataset.card!, {
      box,
      lane: card.closest<HTMLElement>('[data-lane]')!.dataset.lane!,
      visible:
        box.bottom > Math.max(stack.top, 0) &&
        box.top < Math.min(stack.bottom, innerHeight) &&
        box.right > frame.left &&
        box.left < frame.right,
    })
  }
  return positions
}

export function animateBoard(
  board: HTMLElement | null,
  old: Map<string, TicketRect>,
  tr: (s: string) => string,
) {
  if (!board?.querySelectorAll || board.hidden || !old.size) return
  const positions = boardRects(board)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const changes: string[] = []
  for (const card of board.querySelectorAll<HTMLElement>('[data-card]')) {
    const id = card.dataset.card!,
      from = old.get(id),
      to = positions.get(id)!
    if (!from || from.lane === to.lane) continue
    changes.push(
      id + ' · ' + tr(boardStages[Number(from.lane)]) + ' → ' + tr(boardStages[Number(to.lane)]),
    )
    if (reduce || !to.visible || typeof card.animate !== 'function') continue
    const dx = from.box.left - to.box.left,
      dy = from.box.top - to.box.top
    if (from.visible && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      // A detached copy can cross scrollable lanes without moving the reader's focus.
      const ghost = card.cloneNode(true) as HTMLButtonElement
      ghost.removeAttribute('data-card')
      ghost.removeAttribute('aria-pressed')
      ghost.setAttribute('aria-hidden', 'true')
      ghost.tabIndex = -1
      ghost.classList.add('in-flight')
      ghost.inert = true
      Object.assign(ghost.style, {
        left: to.box.left + 'px',
        top: to.box.top + 'px',
        width: to.box.width + 'px',
      })
      document.body.append(ghost)
      const flight = ghost.animate(
        [
          { transform: `translate(${dx}px,${dy}px) scale(.98)` },
          {
            transform: `translate(${dx * 0.44}px,${dy * 0.44 - 18}px) scale(1.035) rotate(1.5deg)`,
            offset: 0.48,
          },
          { transform: 'translate(0,0)' },
        ],
        { duration: 620, easing: 'cubic-bezier(.25,.7,.32,1)' },
      )
      const reveal = card.animate([{ opacity: 0 }, { opacity: 0, offset: 0.91 }, { opacity: 1 }], 620)
      const cleanup = () => {
        ghost.remove()
        reveal.cancel()
      }
      flight.oncancel = cleanup
      flight.onfinish = cleanup
    } else
      card.animate(
        [
          { opacity: 0.35, transform: 'translateY(-8px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        360,
      )
  }
  const notice = document.getElementById('moves')
  if (changes.length && notice) {
    notice.textContent = changes.join('   ·   ')
    notice.hidden = false
  }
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
  const lane = card.closest?.<HTMLElement>('.lane-stack')
  if (lane) {
    const row = card.getBoundingClientRect(),
      frame = lane.getBoundingClientRect()
    if (row.top < frame.top || row.bottom > frame.bottom) lane.scrollTop += row.top - frame.top
  }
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
