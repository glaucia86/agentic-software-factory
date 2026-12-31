type RoundInfo = {
  rodada?: number | null
  limiteRodadas?: number
  excepcional?: boolean
}

export function roundLabel(item: RoundInfo): string {
  const { rodada: value, limiteRodadas: limit } = item
  if (!value || !Number.isSafeInteger(value) || value < 1) return ''
  const name = 'Rodada ' + value
  if (item.excepcional === true) return name + ' · excepcional'
  return limit && Number.isSafeInteger(limit) && value <= limit ? name + '/' + limit : name
}

type ReviewSnapshot = {
  id: string
  etapa?: string | null
  recebidos?: number
  revisoes: { recebida?: boolean; resultado: string }[]
}

type Monitor = {
  legado?: boolean
  status: string
  foco: string
  atual: string
  itens: ReviewSnapshot[]
  proxima?: string
  doctor?: {
    codigo?: string
    fase?: string
    pedido?: string
    desatualizado?: boolean
    instavel?: boolean
  }
}

export function stoppedCard(state: Monitor): ReviewSnapshot | undefined {
  if (
    !state.legado ||
    state.status !== 'PAUSADA' ||
    state.doctor?.desatualizado ||
    state.doctor?.instavel
  )
    return
  return state.itens.find((item) => item.id === state.foco && item.etapa === 'LIMITE')
}

export function limitNotification(state: Monitor): string {
  const request = state.doctor
  if (request?.pedido && request.codigo !== 'LIMITE_V5' && request.fase !== 'OBSERVAR') return ''
  return stoppedCard(state) ? 'Limite de rodadas atingido' : ''
}

export function limitNotice(state: Monitor, escape: (value: string) => string): string {
  const item = stoppedCard(state)
  const title = limitNotification(state)
  if (!item || !title) return ''
  const action =
    item.id !== state.atual
      ? '<button class="btn" data-id="' + escape(item.id) + '">Ver cartão pausado</button>'
      : item.recebidos
        ? '<button class="btn" data-tab="review">Ler pareceres</button>'
        : '<button class="btn" data-tab="pass">Ver passagens</button>'
  return (
    '<strong>' +
    title +
    ' · ' +
    escape(item.id) +
    '</strong><p>' +
    escape(state.proxima || 'Fila pausada. Preserve as evidências.') +
    '</p>' +
    action
  )
}

export function reviewOrder(item: ReviewSnapshot) {
  return item.revisoes
    .slice()
    .sort((a, b) => Number(b.resultado === 'CORRIGIR') - Number(a.resultado === 'CORRIGIR'))
}

export function turnSummary(record: {
  entrada?: number | null
  cache?: number | null
  primeiroTextoMs?: number | null
  duracaoMs?: number | null
}) {
  const { entrada: input, cache: cached, duracaoMs: duration } = record
  const parts = []
  if (
    input != null &&
    cached != null &&
    Number.isSafeInteger(input) &&
    input > 0 &&
    Number.isSafeInteger(cached) &&
    cached >= 0 &&
    cached <= input
  ) {
    const fraction = (cached / input).toLocaleString('pt-BR', {
      style: 'percent',
      maximumFractionDigits: 1,
    })
    parts.push(
      cached.toLocaleString('pt-BR') +
        ' de ' +
        input.toLocaleString('pt-BR') +
        ' tokens de entrada em cache (' +
        fraction +
        ')',
    )
  }
  if (duration != null && Number.isSafeInteger(duration) && duration >= 0) {
    if (!parts.length) parts.push('Leitura de cache sem medição')
    // The Codex usage report distinguishes cache hits, not cache writes.
    parts.push('Gravação de cache sem medição')
    const first = record.primeiroTextoMs
    if (first != null && Number.isSafeInteger(first) && first >= 0 && first <= duration)
      parts.push('Primeiro texto · ' + first + ' ms')
    parts.push(
      'Duração do turno · ' +
        (duration < 1000
          ? duration + ' ms'
          : (duration / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' s'),
    )
  }
  return parts.join(' · ')
}
