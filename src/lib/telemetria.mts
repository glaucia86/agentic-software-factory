type SessionEvent = {
  thread?: string
  evento: string
  em?: string
  pct?: number | null
  tokens?: number
  janela?: number
  cache?: number
  entrada?: number
  primeiroTextoMs?: number
  duracaoMs?: number
}
type Participant = { fimEm?: string; quando?: string; estado?: string; pct?: number }
const percent = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 160
const timestamp = (value?: string) =>
  typeof value === 'string' && Number.isFinite(Date.parse(value)) ? Date.parse(value) : 0
const count = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null

export function cachedInput(input: unknown, cached: unknown, total: unknown) {
  const size = count(input),
    hits = count(cached),
    tokens = count(total)
  return size && hits !== null && tokens !== null && size <= tokens && hits <= size ? hits : null
}

// Newest first. A session can have many turns. Cache counts belong only to
// the latest usage report of the current turn, even if two percentages match.
function turnMetrics(events: SessionEvent[]) {
  let usage: SessionEvent | undefined, end: SessionEvent | undefined
  for (const event of events) {
    if (event.evento === 'inicio' || event.evento === 'nova_sessao') break
    if (event.evento === 'fim') {
      if (end) break
      end = event
    }
    if (event.evento === 'uso') {
      usage = event
      break
    }
  }
  const first = count(end?.primeiroTextoMs)
  const elapsed = count(end?.duracaoMs)
  return {
    primeiroTextoMs: first !== null && elapsed !== null && first <= elapsed ? first : null,
    entrada: count(usage?.entrada),
    cache: cachedInput(usage?.entrada, usage?.cache, usage?.tokens),
    duracaoMs: elapsed,
  }
}

// Public adapter names and the serialized fields are shared by both readers.
export function medirSessao(
  role: string,
  events: SessionEvent[],
  participant: Participant | null | undefined,
  running: boolean,
) {
  const session = events.find(
    (e) =>
      e.thread &&
      ['nova_sessao', 'inicio', 'uso', 'fim', 'checkpoint', 'corte', 'preparar_handoff'].includes(
        e.evento,
      ),
  )
  if (!participant && !session) return null
  const id = session?.thread
  const windowEvents: SessionEvent[] = []
  for (const event of events) {
    if (event.evento === 'nova_sessao' && id && event.thread !== id) break
    if (!event.thread || event.thread === id) windowEvents.push(event)
    if (event.evento === 'nova_sessao') break
  }
  const start = windowEvents.find((e) => e.evento === 'nova_sessao')
  const turn = windowEvents.find((e) =>
    ['inicio', 'fim', 'corte', 'uso', 'checkpoint', 'preparar_handoff', 'nova_sessao'].includes(
      e.evento,
    ),
  )
  const sample = windowEvents.find(
    (e) => percent(e.pct) && (e.evento !== 'handoff' || (id && e.thread === id)),
  )
  const receipt = windowEvents.find((e) => e.evento === 'handoff_lido' && id && e.thread === id)
  const milestone = windowEvents.find((e) =>
    ['corte', 'preparar_handoff', 'checkpoint'].includes(e.evento),
  )?.evento
  const time = timestamp(participant?.quando)
  const current = !start || time >= timestamp(start.em)
  const preferred = percent(participant?.pct) && current && (!sample || time > timestamp(sample.em))
  const pct = preferred ? participant.pct : (sample?.pct ?? null)
  const measuredAt = preferred ? (time ? new Date(time).toISOString() : null) : sample?.em || null
  const usage = windowEvents.find((e) => e.evento === 'uso' && e.pct === pct)
  const finished = turn?.evento === 'fim' || turn?.evento === 'corte' || participant?.fimEm
  const open = participant
    ? participant.estado === 'EM_ANALISE'
    : !!turn && turn.evento !== 'nova_sessao'
  return {
    papel: role,
    id: id?.slice(-8) || '—',
    pct,
    medidaEm: measuredAt,
    leituraEm: receipt?.em || null,
    marco: milestone || null,
    ativo: !!(running && open && !finished),
    em: windowEvents[0]?.em || measuredAt,
    evento: turn?.evento || '',
    tokens: count(usage?.tokens),
    janela: count(usage?.janela),
    ...turnMetrics(windowEvents),
  }
}

type Delivery = {
  pr?: number
  operacao?: string
  remoto?: string
  mergePedido?: boolean
  esperaExterna?: boolean
  aberturaIncerta?: boolean
}
export function observarEntrega(
  state: Delivery | null | undefined,
  remote: boolean,
  merged: unknown,
  stage?: string,
) {
  const pr = count(state?.pr) || null
  const operation = typeof state?.operacao === 'string' ? state.operacao : ''
  const watching = [
    'PUBLICAR',
    'ACOMPANHAR',
    'RETORNO',
    'ENTREGAR',
    'SMOKE',
    'POS_MERGE',
    'QUALIFICAR',
    'FECHAR',
  ].includes(stage ?? '')
  const status = state?.remoto || operation.replace(/^AGUARDAR_/, '').toLowerCase()
  return {
    remota: !!remote,
    pr,
    remoto:
      watching &&
      pr &&
      ['ci', 'fila', 'humana', 'politica', 'liberada', 'corrigir', 'falha', 'discussao'].includes(status)
        ? status
        : null,
    pedido: !!(watching && pr && (state?.mergePedido === true || operation === 'PEDIR_MERGE')),
    integrada: typeof merged === 'string' && /^[0-9a-f]{40}$/.test(merged) ? merged.slice(0, 12) : null,
    humana: !!(watching && pr && state?.esperaExterna),
    incerta: state?.aberturaIncerta === true,
  }
}
