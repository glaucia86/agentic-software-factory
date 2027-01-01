// Gerado por TypeScript 7. Edite src/lib/doctor/guide-view.mts.
import { translate, describe } from './locale.mjs';
import { activeTheme, emphasis, fg, bg, surface } from './themes.mjs';
import { stripVTControlCharacters as plain } from 'node:util';
import { basename } from 'node:path';
import { texto as clean } from '../base.mjs';
import { configure, defaults } from './appearance.mjs';
import { spriteWidth, spritePosition, mascotFrame, suggestion, suggestedTab } from './companion.mjs';
import { compactStrip } from './afk-art.mjs';
import { createTerminalView } from './terminal-view.mjs';
import metadata from '../../package.json' with { type: 'json' };
const actions = {
    C: [
        'Escolher uma especificação?',
        'Escolher SPEC',
        'volta ao menu',
        'A Factory copia o Markdown para .factory/spec.md. O original fica intacto.',
    ],
    G: [
        'Gerar o plano com o Codex?',
        'Gerar plano',
        'volta',
        'O Codex pode enviar o documento, contexto e trechos do projeto ao provedor do seu login. Use dados fictícios em um projeto de confiança. Sem publicação no GitHub.',
    ],
    A: [
        'Iniciar a implementação?',
        'Implementar',
        'mantém o plano',
        'O Codex pode enviar contexto ao provedor do seu login, escrever em branches locais e executar testes. Sem publicação no GitHub.',
    ],
};
const safe = (text) => clean(text, 1024).replace(/https?:\/\/(?:127\.0\.0\.1|localhost):\d+\/#\S+/gi, '[painel local]');
const len = (s) => plain(s).length;
const pad = (s, n) => s + ' '.repeat(Math.max(0, n - len(s)));
const clip = (s, n) => s.length <= n ? s : s.slice(0, Math.max(0, n - 1)).replace(/[\ud800-\udbff]$/, '') + '…';
// Recompute geometry on each key and resize. No state is inferred from formatted log messages.
export function renderChoice(choice, project, events, tab = 1, page = 0, output = process.stdout, env = process.env, settings = defaults) {
    const { color, rgb, wrap, logo } = createTerminalView(output, env);
    const tr = (s) => translate(settings.language, s);
    const info = (s) => describe(settings.language, s);
    const { key, summary, readiness, titles, groups } = choice;
    const [titleText, accept, back, warningText] = actions[key].map(tr);
    const question = key === 'G' && choice.destination ? tr('Gerar o plano com o destino abaixo?') : titleText;
    const permission = key === 'G' && choice.destination && !choice.codex
        ? tr('Entrada, documentos derivados e resumo do projeto. Sem publicação no GitHub.')
        : warningText;
    const review = key === 'A';
    const cols = Math.min(118, Math.max(19, (output.columns || 80) - 1));
    const margin = cols >= 71 ? 3 : 1;
    const w = cols - 2 * margin;
    const roomy = w >= 78 && output.rows >= 29;
    const split = w >= 79;
    const frame = color && output.rows >= 21 && w >= 58;
    const theme = activeTheme(settings, Boolean(rgb));
    const weight = emphasis(settings.emphasis);
    const ink = (style, basic) => (s) => color ? '\x1b[' + (rgb ? style : basic).replace(/^1(?=;|$)/, weight) + 'm' + s + '\x1b[0m' : s;
    const light = /(?:^|;)(?:7|15)$/.test(env.COLORFGBG || '');
    const strong = ink('1', '1');
    const faded = ink(theme ? fg(theme.label) : light ? '38;2;79;92;109' : '38;2;159;174;192', '90');
    const rule = ink(theme ? fg(theme.line) : light ? '38;2;163;178;193' : '38;2;63;77;94', '90');
    const mint = ink(theme ? '1;' + fg(theme.green) : light ? '1;38;2;0;103;89' : '1;38;2;97;225;188', '1;32');
    const accent = ink(theme ? '1;' + fg(theme.warn) : light ? '1;38;2;133;86;0' : '1;38;2;255;224;67', '1;33');
    const selected = ink(theme ? '1;' + fg(theme.onAccent) + ';' + bg(theme.accent) : '1;38;2;19;22;27;48;2;255;224;56', '1;30;43');
    const badge = ink(theme ? '1;' + fg(theme.fg) + ';' + bg(theme.soft) : '1;38;2;217;228;242;48;2;40;51;68', '7');
    const head = [], bottom = [], content = [];
    const pair = (left, right) => len(left) + len(right) + 2 <= w ? pad(left, w - len(right)) + right : left;
    const title = strong('Agentic Software Factory');
    const name = safe(project), branch = safe(choice.branch || '');
    const location = strong(clip(name, Math.floor(w / 3))) +
        (branch ? faded('  /  ' + clip(branch, Math.floor(w / 5))) : '');
    const step = key === 'C' ? 1 : review ? 3 : 2;
    const steps = ['Contexto', 'Plano', 'Revisão', 'Execução'].map(tr).map((label, i) => {
        const text = i + 1 + '/4 ' + label;
        if (i + 1 === step)
            return selected(color ? ' ' + text + ' ' : '[' + text + ']');
        return i + 1 < step ? mint('✓ ' + text) : faded(text);
    });
    const banner = color && w >= 68 && output.rows >= 24;
    const space = w - Math.max(len(location), 16) - 51;
    const stacked = !roomy || space < spriteWidth;
    if (banner && stacked) {
        head.push(logo[0], logo[1] + '   ' + title, logo[2] + '   ' + strong(clip(name, 25)), logo[3] + '   ' + faded(clip(branch, 25)), logo[4], '');
    }
    else if (banner) {
        head.push(logo[0], pair(logo[1] + '   ' + title + faded('   v' + metadata.version), location), pair(logo[2] + '   ' + faded(tr('Preparação guiada')), accent('● ') + faded(tr('Aguarda decisão'))), logo[3], logo[4], '');
    }
    else if (w >= 58)
        head.push(pair(title, location), '');
    else
        head.push(strong(clip(name, w)));
    const compact = banner && settings.companion && settings.compact !== false;
    const fullSprite = !compact && banner && settings.companion && output.rows >= 31;
    if (compact)
        head.push('', '');
    else if (fullSprite) {
        head.unshift('');
        head.push('', '');
    }
    else if (banner && settings.companion)
        head.push('');
    if (w >= 58) {
        const room = w - steps.reduce((n, s) => n + len(s), 0);
        head.push(steps
            .map((s, i) => {
            const gap = Math.floor(room / 3) + (i < room % 3 ? 1 : 0);
            return i === 3
                ? s
                : s + ' ' + (i + 1 < step ? mint : rule)('─'.repeat(Math.max(0, gap - 2))) + ' ';
        })
            .join(''));
    }
    else
        head.push(...wrap(steps.map(plain).join(' · '), w));
    const tabs = [review ? 'Cartões' : 'Resumo', 'Provas', 'Skills', 'Eventos'].map(tr);
    const labels = tabs.map((s, i) => i + 1 + ' ' + s);
    const current = tab === 5 ? tr('AJUDA') : tabs[tab - 1];
    const nav = labels
        .map((s, i) => i + 1 === tab ? selected(color ? ' ' + s + ' ' : '[' + s + ']') : faded(' ' + s + ' '))
        .join(w > 76 ? '   ' : ' ');
    head.push('', ...wrap(question, w).map(strong));
    const hint = tr(suggestion(choice, tab));
    const tip = settings.hints && w >= 60 ? mint(settings.companion ? 'Fábio  ' : tr('Dica  ')) + faded(hint) : '';
    const hasTip = tip && len(tip) <= w && output.rows >= 24;
    const destination = suggestedTab(choice, tab);
    if (hasTip)
        head.push(pair(tip, mint('E ' + (tabs[destination - 1] || tr('Ajuda')))));
    if (w >= 58) {
        if (!hasTip || roomy)
            head.push('');
        const help = tab === 5 ? selected(' ? ' + tr('AJUDA') + ' ') : faded('? ' + tr('Ajuda'));
        head.push(pair(nav, w >= 68 ? faded(tr('O Ajustes')) + '   ' + help : help));
    }
    else {
        const rows = [labels.slice(0, 2), labels.slice(2)];
        if (w >= 23) {
            for (const list of rows)
                head.push(list
                    .map((label) => Number(label[0]) === tab
                    ? selected(color ? ' ' + label + ' ' : '[' + label + ']')
                    : faded(' ' + label + ' '))
                    .join(' '));
            head.push(tab === 5 ? selected(' ? ' + tr('AJUDA') + ' ') : faded('? ' + tr('Ajuda')));
        }
        else
            head.push(...wrap(labels.join(' · ') + ' · ? ' + tr('Ajuda'), w), strong(current));
    }
    head.push(rule('─'.repeat(w)));
    if (roomy)
        head.push('');
    const field = (label, value, n = w) => {
        label = tr(label);
        const prefix = faded(label.padEnd(12));
        if (n < 30)
            return [strong(label), ...wrap(safe(value), n)];
        return wrap(safe(value), n - 12).map((line, i) => (i === 0 ? prefix : ' '.repeat(12)) + line);
    };
    if (tab === 5) {
        content.push(strong(tr('AJUDA')), ...wrap(tr(choice.help), w), ...wrap(tr('Use 1 a 4 para trocar de aba. Use as setas para navegar. Nenhuma dessas teclas autoriza uma ação.'), w));
    }
    else if (tab === 4) {
        for (const { time, stage, message } of events) {
            const prefix = w >= 55 ? faded(time) + '  ' + mint(clip(info(stage), 15).padEnd(16)) : '';
            const lines = wrap(safe(prefix ? info(message) : info(stage) + ' · ' + info(message)), w - len(prefix));
            content.push(...lines.map((l, i) => (i ? ' '.repeat(len(prefix)) : prefix) + l));
        }
    }
    else if (tab === 3) {
        const inv = summary.inventory;
        if (readiness) {
            content.push(...wrap(tr(readiness.planning), w), ...wrap(tr(readiness.usage), w), '');
            for (const item of readiness.availability)
                content.push(...wrap(item.name + ' · ' + tr(item.state), w));
        }
        else {
            content.push(...field('Em disco', inv.present.join(' · ') || tr('Nenhuma correspondência')));
            if (inv.ambiguous.length)
                content.push(...field('Duplicadas', inv.ambiguous.join(' · ')));
            if (inv.partial)
                content.push(accent(tr('Consulta parcial.')));
            content.push('', ...wrap(tr('A disponibilidade depende do Codex. Se não houver uma única to-tickets habilitada, a Factory usa instruções internas.'), w));
        }
    }
    else if (review && readiness) {
        const waves = groups?.map((group) => group.join(' + ')).join('  →  ');
        if (waves && tab === 1)
            content.push(...wrap(safe(waves), w).map(mint), '');
        for (const [i, card] of readiness.cards.entries()) {
            const name = safe(card.id) + '  ' + safe(titles?.[i] || '');
            content.push(...wrap(name, w).map(strong));
            const text = tab === 2
                ? info(card.check) + ' ' + tr('Foco sugerido') + ' · ' + card.focus
                : info(card.context);
            content.push(...wrap(safe(text), w - 3).map((s) => '   ' + faded(s)));
        }
    }
    else if (tab === 2) {
        content.push(mint(tr('A verificar')));
        for (const check of summary.detected.checks) {
            content.push(...wrap(info(check), w - 3).map((s, i) => (i ? '   ' : faded('○  ')) + s));
        }
        content.push('', ...wrap(info(summary.guides), w).map(faded));
    }
    else {
        const data = summary.detected;
        const n = split ? Math.floor(w * 0.56) : w;
        const facts = [
            ...field('Tecnologia', [
                data.stack
                    .split(', ')
                    .map((name) => tr(name))
                    .join(', '),
                ...data.signals,
            ].join(' · '), n),
            ...field('Documento', choice.source || choice.kind || tr('Escolha um arquivo .md'), n),
            ...field('Guias', info(data.guide), n),
            ...field('Testes', data.scriptOnly
                ? tr('Script declarado')
                : data.tests
                    ? tr('Pasta detectada')
                    : tr('A localizar'), n),
            ...field('Integração', data.ci ? tr('CI detectado') : tr('CI a confirmar'), n).map((s) => s.replace(tr('CI a confirmar'), accent(tr('CI a confirmar')))),
        ];
        const path = key === 'C'
            ? ['Selecionar um Markdown', 'Copiar para .factory', 'Revisar o contexto']
            : [
                choice.kind === 'ENTREVISTA'
                    ? 'Entrevista → PRD → SPEC'
                    : choice.kind === 'PRD'
                        ? 'PRD → SPEC'
                        : 'Ler a SPEC',
                'Definir cartões e provas',
                'Pedir sua revisão',
            ];
        for (const [i, s] of path.entries())
            path[i] = tr(s);
        if (split) {
            const next = [
                mint('●') + '  ' + path[0],
                rule('│'),
                mint('●') + '  ' + path[1],
                rule('│'),
                accent('◇') + '  ' + path[2],
            ];
            content.push(pad(faded(tr('NO PROJETO')), n) + rule('│') + '   ' + faded(tr('AO PRESSIONAR ') + key));
            if (roomy)
                content.push(' '.repeat(n) + rule('│'));
            facts.forEach((l, i) => content.push(pad(l, n) + rule('│') + '   ' + (next[i] || '')));
        }
        else {
            content.push(...facts, ...wrap(path.join(' → '), w).map(mint));
        }
    }
    if (roomy)
        bottom.push('');
    bottom.push(rule('─'.repeat(w)));
    const note = key === 'G' ? tr('Somente planejamento') : review ? tr('Escrita local e testes') : tr('Cópia local');
    const risks = choice.highRisk || [];
    const warning = risks.length
        ? '   ·   ' +
            tr('Risco alto em') +
            ' ' +
            (risks.length <= 3
                ? risks.map(safe).join(', ')
                : risks.length + (settings.language === 'en' ? ' cards' : ' cartões'))
        : '';
    bottom.push(...wrap(note + warning, w).map(accent));
    if (key !== 'C' && choice.destination)
        bottom.push(...wrap(safe(choice.destination), w).map(strong));
    bottom.push(...wrap(permission, w).map(faded), '');
    const confirm = selected(color ? ' ' + key + ' ' : '[' + key + ']') + ' ' + strong(accept);
    const goBack = (color ? badge(' Enter ') : 'Enter') + ' ' + back;
    const footer = confirm + '     ' + goBack;
    if (len(footer) + 3 <= w)
        bottom.push(footer + ' > ');
    else if (len(confirm) <= w && len(goBack) <= w)
        bottom.push(confirm, goBack, ' > ');
    else
        bottom.push(...wrap(plain(confirm), w).map(strong), ...wrap('Enter ' + back, w - 3), ' > ');
    // Give up optional whitespace before sending an important last item to another page.
    const room = () => output.rows - head.length - bottom.length - 1;
    if (content.length > room() && head.at(-1) === '')
        head.pop();
    if (content.length > room() && bottom[0] === '')
        bottom.shift();
    const available = room();
    const fixed = frame && available >= 2;
    const size = fixed ? available : Math.max(1, content.length);
    const pages = Math.max(1, Math.ceil(content.length / size));
    const index = Math.max(0, Math.min(page, pages - 1));
    if (pages > 1) {
        const paging = ' ↑ ↓  ' + (index + 1) + '/' + pages;
        bottom[bottom[0] === '' ? 1 : 0] = rule('─'.repeat(w - paging.length)) + faded(paging);
    }
    const lines = content.slice(index * size, (index + 1) * size);
    if (fixed)
        while (lines.length < Math.min(size, roomy ? 12 : 8))
            lines.push('');
    const text = [...head, ...lines, ...bottom]
        .map((s) => surface(s ? ' '.repeat(margin) + s : '', theme, fixed))
        .join('\n');
    const slot = banner && fixed && settings.companion
        ? {
            x: margin + (compact ? 1 : stacked ? 44 : 51),
            y: compact ? 6 : 1,
            width: compact ? w : Math.min(stacked ? w - 44 : space, 36),
            rgb: Boolean(rgb),
            compact,
            fullSprite,
        }
        : undefined;
    return { text, pages, page: index, fixed, slot };
}
export function createGuide(root, send, read, settings = { ...defaults }, output = process.stdout, env = process.env) {
    if (!output.isTTY || env.TERM === 'dumb' || env.FACTORY_VIEW === 'log')
        return;
    const events = [];
    const report = (stage, message, details) => {
        events.push({
            time: new Date().toTimeString().slice(0, 8),
            stage: safe(stage),
            message: safe(message),
        });
        send(stage, message, details, false);
    };
    const ask = async (_prompt, choice) => {
        let tab = 1, page = 0, pages = 1, active = false;
        let slot;
        let tick = 0;
        let timer;
        const freeze = () => {
            clearInterval(timer);
            timer = undefined;
        };
        const move = () => {
            if (!slot || !active || !settings.companion)
                return '';
            const offset = slot.compact ? 0 : spritePosition(tick, slot.width);
            const sprite = slot.compact
                ? compactStrip(tab === 2 ? 'prove' : tab === 3 ? 'review' : tab === 5 ? 'human' : 'build', tick++, slot.width, slot.rgb)
                : mascotFrame(tick++, tab, slot.rgb, choice.key === 'C' ? 1 : choice.key === 'G' ? 2 : 3, slot.fullSprite);
            const x = slot.x, y = slot.y, width = slot.width;
            const used = slot.compact ? width : spriteWidth;
            return ('\x1b7' +
                sprite
                    .map((line, i) => '\x1b[' +
                    (i + y) +
                    ';' +
                    x +
                    'H' +
                    ' '.repeat(offset) +
                    line +
                    ' '.repeat(width - used - offset))
                    .join('') +
                '\x1b8');
        };
        const leave = () => {
            if (!active)
                return '';
            active = false;
            return '\x1b[?1049l';
        };
        const draw = () => {
            const view = renderChoice(choice, basename(root), events, tab, page, output, env, settings);
            slot = view.slot;
            freeze();
            page = view.page;
            pages = view.pages;
            if (!view.fixed)
                return leave() + '\n' + view.text;
            const prefix = active ? '' : '\x1b[?1049h';
            active = true;
            if (slot && settings.companion && settings.motion && env.FACTORY_MOTION !== '0' && !env.CI)
                timer = setInterval(() => {
                    if (!output.writableNeedDrain)
                        output.write(move());
                }, 115);
            else
                tick = 0;
            return prefix + '\x1b[H\x1b[2J' + view.text + move();
        };
        try {
            for (;;) {
                const k = await read(draw, true);
                freeze();
                if (k === 'O') {
                    output.write(leave() + '\n');
                    await configure(settings, read);
                    continue;
                }
                if (k === '' || k === choice.key)
                    return k;
                if (k === '\x1b[A' || k === '\x1b[B') {
                    page = Math.max(0, Math.min(pages - 1, page + (k === '\x1b[A' ? -1 : 1)));
                    continue;
                }
                page = 0;
                if (k === 'E')
                    tab = suggestedTab(choice, tab);
                else if (/^[1-4]$/.test(k))
                    tab = Number(k);
                else if (k === '\t' || k === '\x1b[C')
                    tab = tab >= 4 ? 1 : tab + 1;
                else if (k === '\x1b[D')
                    tab = tab === 1 ? 4 : tab - 1;
                else
                    tab = 5;
            }
        }
        finally {
            freeze();
            output.write(leave() + '\n');
        }
    };
    return { ask, report };
}
