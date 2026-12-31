// Gerado por TypeScript 7. Edite src/lib/doctor/afk-view.mts.
import { translate, describe } from './locale.mjs';
import {} from './appearance.mjs';
import { activeTheme, emphasis, fg, bg } from './themes.mjs';
import { afkPixels, compactStrip, stageWidth } from './afk-art.mjs';
import { loadAppearance } from './appearance.mjs';
import { pixelLines } from './companion.mjs';
const stages = {
    ISOLAR: 'isolate',
    RED: 'red',
    CONSTRUIR: 'build',
    PROVAR: 'prove',
    REVISAR: 'review',
    ENTREGAR: 'ship',
    SMOKE: 'smoke',
};
const titles = {
    start: 'Preparando a execução',
    isolate: 'Isolando o cartão',
    red: 'Teste inicial · RED',
    build: 'Implementando',
    repair: 'Correção em andamento',
    save: 'Contexto salvo',
    handoff: 'Passagem de sessão',
    read: 'Lendo a passagem',
    prove: 'Verificando as provas',
    review: 'Revisando o código',
    ship: 'Preparando a entrega',
    wait: 'Aguardando o CI',
    smoke: 'Testando no destino',
    verified: 'Cartão verificado',
    pause: 'Execução pausada',
    stop: 'Bloqueio',
    human: 'Aguardando seu aceite',
};
const cardId = (id) => (id && /^T\d{2,3}$/.test(id) ? id : '');
const verified = (row) => ['INTEGRADA', 'VERIFICADA_LOCAL'].includes(row.estado);
const phase = (s) => (s && Object.hasOwn(stages, s.etapa) ? stages[s.etapa] : 'start');
// Only consume typed facts. Never replay a prompt, diagnostic, file name or log line in the animation.
export function afkScene(run, signal = {}) {
    const { atual, previa, status } = run;
    const stopped = status === 'BLOQUEADA' || status === 'PAUSADA';
    const focus = stopped ? run.cartaoParado : signal.t;
    // A speculative branch reaching PROVAR has to wait for the primary branch.
    const s = previa && focus === previa.id && (stopped || previa.etapa !== 'PROVAR') ? previa : atual;
    const second = s === previa ? atual : previa;
    const id = cardId(s?.id);
    const parallel = second && cardId(second.id) && !stopped
        ? second.id +
            ' · ' +
            (second === previa && second.etapa === 'PROVAR' ? 'aguarda a base' : titles[phase(second)])
        : '';
    const total = run.fila.length;
    const count = run.fila.filter(verified).length;
    const round = s && Number.isSafeInteger(s.rodada) && s.rodada > 0 ? s.rodada : 0;
    const scene = (action, detail = '', title = titles[action]) => ({
        action,
        title,
        detail,
        id,
        parallel,
        count,
        total,
        round,
        demo: !!run.simulacao,
    });
    if (status === 'BLOQUEADA')
        return scene('stop', 'Ação necessária');
    if (status === 'PAUSADA')
        return signal.humanReview
            ? scene('human', 'Execução pausada', 'PR aguarda aprovação')
            : scene('pause', 'Consulte a próxima ação');
    if (status === 'AGUARDA_ACEITE')
        return scene('human', 'Candidata disponível');
    if (!s || status !== 'RODANDO')
        return scene('start');
    const { evento, pct } = signal;
    const usage = typeof pct === 'number' && pct >= 0 && pct <= 100 ? 'Contexto · ' + Math.floor(pct) + '%' : '';
    if (evento === 'entrega' &&
        s.smoke?.resultado === 'PASS' &&
        run.fila.some((r) => r.id === id && verified(r)))
        return scene('verified', 'Teste no destino passou');
    if (evento === 'checkpoint')
        return scene('save', usage);
    if (evento === 'preparar_handoff')
        return scene('handoff', usage, 'Preparando a passagem');
    if (evento === 'corte' || (evento === 'fim' && signal.resultado === 'HANDOFF'))
        return scene('handoff', usage);
    if (evento === 'releitura' || signal.papel === 'passagem')
        return scene('read', 'Conferindo a leitura');
    if (evento === 'evidencia' && s.etapa === 'CONSTRUIR')
        return scene('prove', 'Antes do commit');
    if (s.etapa === 'REVISAR') {
        const reports = Object.values(s.revisoes ?? {});
        const detail = 'Pareceres recebidos · ' + reports.length;
        if (reports.some((r) => r.resultado !== 'APROVADO' || r.nota !== 5 || r.bloqueios?.length))
            return scene('repair', detail, 'Revisão com pendências');
        return scene('review', detail);
    }
    if (s.etapa === 'ENTREGAR') {
        switch (s.operacao) {
            case 'AGUARDAR_CI':
                return scene('wait', 'Verificações do PR');
            case 'AGUARDAR_FILA':
                return scene('wait', '', 'Na fila de merge');
            case 'AGUARDAR_POLITICA':
                return scene('wait', '', 'Aguardando regras do PR');
            case 'AGUARDAR_LIBERADA':
            case 'PEDIR_MERGE':
                return scene('ship', 'Confirmação pendente', 'Solicitando o merge');
            case 'VERIFICAR_PR':
                return scene('ship', '', 'Conferindo o PR');
            case 'ABRIR_PR':
                return scene('ship', '', 'Abrindo o PR');
        }
    }
    if (s.etapa === 'PROVAR')
        return scene('prove', 'Provas registradas · ' + (s.provas?.length ?? 0));
    if (s.etapa === 'CONSTRUIR' && round > 1)
        return scene('repair', 'Ajustando a implementação');
    return scene(phase(s));
}
export function renderAfk(scene, tick, columns, rgb, compact = true, prefs) {
    const { action, id, count, total, round, demo } = scene;
    const lang = prefs?.language ?? 'pt-BR';
    const title = translate(lang, scene.title), detail = describe(lang, scene.detail), parallel = describe(lang, scene.parallel);
    const theme = prefs && activeTheme(prefs, rgb);
    function styleCode(style) {
        const weight = prefs ? emphasis(prefs.emphasis) : '1';
        if (!theme)
            return style.replace(/^1(?=;|$)/, weight);
        const shade = style === '90'
            ? theme.label
            : style.includes('91')
                ? theme.error
                : style.includes('92')
                    ? theme.green
                    : style.includes('93')
                        ? theme.warn
                        : style.includes('96')
                            ? theme.key
                            : theme.fg;
        return (style.startsWith('1') ? weight + ';' : '') + fg(shade) + ';' + bg(theme.bg);
    }
    const short = compact || columns < 68;
    const width = short ? Math.min(35, columns - 17) : columns - stageWidth - 8;
    const color = (style, text) => text
        ? '\x1b[' +
            styleCode(style) +
            'm' +
            (text.length > width ? text.slice(0, width - 1) + '…' : text) +
            '\x1b[0m'
        : '';
    const dim = (text) => color('90', text);
    const accent = action === 'stop'
        ? '1;91'
        : action === 'verified'
            ? '1;92'
            : ['pause', 'human', 'repair'].includes(action)
                ? '1;93'
                : '1;96';
    if (short) {
        const strip = compactStrip(action, tick, columns - width - 5, rgb);
        const info = parallel ||
            detail ||
            (demo ? translate(lang, 'Simulação') : 'AFK') +
                (round ? (lang === 'en' ? ' · round ' : ' · rodada ') + round : '');
        const stats = 'Fábio · ' + count + '/' + total + ' · ' + info;
        const summary = stats.length <= width ? stats : 'Fábio · ' + info;
        const labels = [
            color(accent, ((id ? id + ' · ' : '') + title).padEnd(width)),
            dim(summary.padEnd(width)),
        ];
        return strip.map((line, i) => '  ' + labels[i] + '  ' + line);
    }
    const pixels = pixelLines(afkPixels(action, tick), rgb);
    const labels = [
        '',
        color('1', 'Fábio  /  ' +
            (demo ? translate(lang, 'Simulação').toUpperCase() : 'AFK') +
            (id ? '  ·  ' + id : '')),
        dim(round ? (lang === 'en' ? 'Round ' : 'Rodada ') + round : ''),
        color(accent, title),
        color('39', detail),
        dim(parallel),
        '',
        dim(lang === 'en'
            ? count + ' of ' + total + (total === 1 ? ' card verified' : ' cards verified')
            : count + ' de ' + total + ' ' + (total === 1 ? 'cartão verificado' : 'cartões verificados')),
    ];
    return pixels.map((line, i) => '  ' + line + dim('  │  ') + labels[i]);
}
export function createAfkView(out = process.stdout, env = process.env, prefs = loadAppearance()) {
    const enabled = out.isTTY &&
        prefs.companion &&
        !env.CI &&
        env.TERM !== 'dumb' &&
        env.FACTORY_VIEW !== 'log' &&
        !Object.hasOwn(env, 'NO_COLOR') &&
        env.FORCE_COLOR !== '0';
    const animate = prefs.motion && env.FACTORY_MOTION !== '0';
    const rgb = !!(env.WT_SESSION ||
        /^(truecolor|24bit)$/.test(env.COLORTERM || '') ||
        (enabled && out.getColorDepth?.() === 24));
    let current, timer;
    let closed = !enabled, tick = 0, previous = [];
    const fits = () => out.columns >= 44 && out.rows >= 8;
    const frame = (scene, n) => renderAfk(scene, n, out.columns, rgb, prefs.compact !== false || out.rows < 20, prefs);
    const up = (n) => (n ? '\x1b[' + n + 'A\r' : '\r');
    function freeze() {
        clearInterval(timer);
        timer = undefined;
    }
    function erase() {
        if (!previous.length)
            return;
        const n = Math.min(previous.length, Math.max(1, out.rows)) - 1;
        previous = [];
        out.write('\r\x1b[2K' + '\x1b[1B\x1b[2K'.repeat(n) + up(n));
    }
    function close() {
        if (closed)
            return;
        closed = true;
        freeze();
        out.off('resize', resize);
        try {
            erase();
        }
        catch {
            /* A closed terminal cannot change the result of a card. */
        }
    }
    function draw() {
        if (closed || !current || out.writableNeedDrain || !fits())
            return;
        const lines = frame(current, animate ? tick++ : 0);
        if (previous.length && previous.length !== lines.length)
            erase();
        let chunk = '';
        if (!previous.length)
            chunk = '\r' + lines.join('\r\n') + up(lines.length - 1);
        else {
            let row = 0;
            lines.forEach((line, i) => {
                if (line === previous[i])
                    return;
                if (i !== row)
                    chunk += '\x1b[' + (i - row) + 'B';
                chunk += '\r\x1b[2K' + line;
                row = i;
            });
            if (chunk)
                chunk += up(row);
        }
        previous = lines;
        if (chunk)
            out.write(chunk);
    }
    function paint() {
        try {
            draw();
            if (!timer && animate && fits())
                timer = setInterval(() => {
                    try {
                        draw();
                    }
                    catch {
                        close();
                    }
                }, 115).unref();
        }
        catch {
            close();
        }
    }
    function clear() {
        if (closed)
            return;
        freeze();
        try {
            erase();
        }
        catch {
            close();
        }
    }
    function resize() {
        clear();
        if (current && !closed)
            paint();
    }
    function show(run, signal) {
        if (closed)
            return;
        try {
            const next = afkScene(run, signal);
            if (next.action !== current?.action || next.id !== current?.id)
                tick = 0;
            current = next;
            paint();
        }
        catch {
            close();
        }
    }
    function finish(run, signal) {
        if (closed)
            return;
        clear();
        close();
        try {
            if (fits() && !out.writableNeedDrain)
                out.write(frame(afkScene(run, signal), 0).join('\r\n') + '\r\n');
        }
        catch {
            /* Textual status and exit code are independent of the artwork. */
        }
    }
    if (enabled)
        out.on('resize', resize);
    return { show, clear, finish, close };
}
