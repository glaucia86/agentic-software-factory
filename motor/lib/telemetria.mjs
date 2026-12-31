// Gerado por TypeScript 7. Edite src/lib/telemetria.mts.
const percent = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 160;
const timestamp = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? Date.parse(value) : 0;
const count = (value) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
export function cachedInput(input, cached, total) {
    const size = count(input), hits = count(cached), tokens = count(total);
    return size && hits !== null && tokens !== null && size <= tokens && hits <= size ? hits : null;
}
// Newest first. A session can have many turns. Cache counts belong only to
// the latest usage report of the current turn, even if two percentages match.
function turnMetrics(events) {
    let usage, end;
    for (const event of events) {
        if (event.evento === 'inicio' || event.evento === 'nova_sessao')
            break;
        if (event.evento === 'fim') {
            if (end)
                break;
            end = event;
        }
        if (event.evento === 'uso') {
            usage = event;
            break;
        }
    }
    const first = count(end?.primeiroTextoMs);
    const elapsed = count(end?.duracaoMs);
    return {
        primeiroTextoMs: first !== null && elapsed !== null && first <= elapsed ? first : null,
        entrada: count(usage?.entrada),
        cache: cachedInput(usage?.entrada, usage?.cache, usage?.tokens),
        duracaoMs: elapsed,
    };
}
// Public adapter names and the serialized fields are shared by both readers.
export function medirSessao(role, events, participant, running) {
    const session = events.find((e) => e.thread &&
        ['nova_sessao', 'inicio', 'uso', 'fim', 'checkpoint', 'corte', 'preparar_handoff'].includes(e.evento));
    if (!participant && !session)
        return null;
    const id = session?.thread;
    const windowEvents = [];
    for (const event of events) {
        if (event.evento === 'nova_sessao' && id && event.thread !== id)
            break;
        if (!event.thread || event.thread === id)
            windowEvents.push(event);
        if (event.evento === 'nova_sessao')
            break;
    }
    const start = windowEvents.find((e) => e.evento === 'nova_sessao');
    const turn = windowEvents.find((e) => ['inicio', 'fim', 'corte', 'uso', 'checkpoint', 'preparar_handoff', 'nova_sessao'].includes(e.evento));
    const sample = windowEvents.find((e) => percent(e.pct) && (e.evento !== 'handoff' || (id && e.thread === id)));
    const receipt = windowEvents.find((e) => e.evento === 'handoff_lido' && id && e.thread === id);
    const milestone = windowEvents.find((e) => ['corte', 'preparar_handoff', 'checkpoint'].includes(e.evento))?.evento;
    const time = timestamp(participant?.quando);
    const current = !start || time >= timestamp(start.em);
    const preferred = percent(participant?.pct) && current && (!sample || time > timestamp(sample.em));
    const pct = preferred ? participant.pct : (sample?.pct ?? null);
    const measuredAt = preferred ? (time ? new Date(time).toISOString() : null) : sample?.em || null;
    const usage = windowEvents.find((e) => e.evento === 'uso' && e.pct === pct);
    const finished = turn?.evento === 'fim' || turn?.evento === 'corte' || participant?.fimEm;
    const open = participant
        ? participant.estado === 'EM_ANALISE'
        : !!turn && turn.evento !== 'nova_sessao';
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
    };
}
export function observarEntrega(state, remote, merged, stage) {
    const pr = count(state?.pr) || null;
    const operation = typeof state?.operacao === 'string' ? state.operacao : '';
    const watching = [
        'PUBLICAR',
        'ACOMPANHAR',
        'RETORNO',
        'ENTREGAR',
        'SMOKE',
        'POS_MERGE',
        'QUALIFICAR',
        'FECHAR',
    ].includes(stage ?? '');
    const status = state?.remoto || operation.replace(/^AGUARDAR_/, '').toLowerCase();
    return {
        remota: !!remote,
        pr,
        remoto: watching &&
            pr &&
            ['ci', 'fila', 'humana', 'politica', 'liberada', 'corrigir', 'falha', 'discussao'].includes(status)
            ? status
            : null,
        pedido: !!(watching && pr && (state?.mergePedido === true || operation === 'PEDIR_MERGE')),
        integrada: typeof merged === 'string' && /^[0-9a-f]{40}$/.test(merged) ? merged.slice(0, 12) : null,
        humana: !!(watching && pr && state?.esperaExterna),
        incerta: state?.aberturaIncerta === true,
    };
}
