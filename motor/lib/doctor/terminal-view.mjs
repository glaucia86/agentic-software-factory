// Gerado por TypeScript 7. Edite src/lib/doctor/terminal-view.mts.
import {} from './appearance.mjs';
import { translate, describe } from './locale.mjs';
import { activeTheme, emphasis, fg, bg, surface } from './themes.mjs';
import { styleText } from 'node:util';
import { texto as cleanText } from '../base.mjs';
import { compactMark } from './splash.mjs';
import metadata from '../../package.json' with { type: 'json' };
export function createTerminalView(output = process.stdout, env = process.env, settings) {
    const color = output.isTTY && env.TERM !== 'dumb' && !Object.hasOwn(env, 'NO_COLOR') && env.FORCE_COLOR !== '0';
    const paint = (style, t) => color ? styleText(style, t, { validateStream: false }) : t;
    const rgb = color &&
        (env.WT_SESSION ||
            /^(truecolor|24bit)$/.test(env.COLORTERM || '') ||
            output.getColorDepth?.() === 24);
    const tr = (s) => translate(settings?.language ?? 'pt-BR', s);
    const summary = (s) => describe(settings?.language ?? 'pt-BR', s);
    const palette = () => settings && activeTheme(settings, Boolean(rgb));
    const tone = (role, t, fallback) => {
        const theme = palette();
        if (!color)
            return t;
        if (theme)
            return ('\x1b[' +
                (role === 'label' ? '22' : emphasis(settings.emphasis)) +
                ';' +
                fg(theme[role]) +
                ';' +
                bg(theme.bg) +
                'm' +
                t +
                '\x1b[0m');
        if (settings && settings.emphasis !== 'bold' && Array.isArray(fallback))
            return paint(settings.emphasis === 'italic' ? ['italic', fallback.at(-1)] : fallback.at(-1), t);
        return paint(fallback, t);
    };
    const headline = (t) => rgb && !palette() && (!settings || settings.emphasis === 'bold')
        ? '\x1b[1m\x1b[38;2;125;183;255m' + t + '\x1b[39m\x1b[22m'
        : tone('accent', t, ['bold', 'blueBright']);
    const key = (t) => tone('key', tr(t), ['bold', 'cyanBright']);
    const muted = (t) => tone('label', t, 'gray');
    const highlight = (t) => tone('warn', t, ['bold', 'yellow']);
    const ok = (t) => tone('green', t, ['bold', 'green']);
    const themed = (s) => palette()
        ? s
            .split('\n')
            .map((row) => surface(row, palette()))
            .join('\n')
        : s;
    const logo = color ? compactMark(Boolean(rgb)) : [];
    const width = () => Math.min(136, Math.max(20, (output.columns || 96) - 1));
    const divider = () => muted('─'.repeat(width()));
    function wrap(s, n = width() - 2) {
        const lines = [];
        let current = '';
        for (let word of cleanText(s, 4096).split(/\s+/u)) {
            if (current && current.length + 1 + word.length > n) {
                lines.push(current);
                current = '';
            }
            while (word.length > n) {
                const i = /[\uD800-\uDBFF]/.test(word[n - 1]) ? n - 1 : n;
                lines.push(word.slice(0, i));
                word = word.slice(i);
            }
            current = current ? current + ' ' + word : word;
        }
        if (current)
            lines.push(current);
        return lines;
    }
    const body = (s) => wrap(tr(s))
        .map((l) => '  ' + l)
        .join('\n');
    const title = () => color && width() >= 58 && output.rows >= 24 && env.FACTORY_VIEW !== 'log'
        ? '\n  ' +
            logo
                .map((line, i) => i === 2
                ? line +
                    '   ' +
                    paint('bold', 'Agentic Software Factory') +
                    muted('   v' + metadata.version)
                : line)
                .join('\n  ') +
            '\n\n' +
            divider()
        : '\n  ' +
            headline(width() >= 36 ? 'Agentic Software Factory' : 'Agentic Factory') +
            (width() >= 27 ? '   ' + muted('v' + metadata.version) : '') +
            '\n' +
            divider();
    const project = (s) => '  ' + key('Projeto') + '  ·  ' + wrap(s, width() - 14).join('\n' + ' '.repeat(14));
    function diagnosis(r) {
        const limit = r.codigo === 'LIMITE_V5';
        const choice = ['RELEITURA_V5', 'RETOMAR_V5'].includes(r.codigo || '');
        const ready = r.status === 'LIMPO' && r.retomavel && r.exclusiva?.leituras?.length;
        const status = r.codigo === 'OCUPADO'
            ? 'RESERVA DETECTADA'
            : limit
                ? r.rodada === 4
                    ? 'LIMITE ATINGIDO'
                    : 'DECISÃO NECESSÁRIA'
                : ready
                    ? 'REVISÃO PRONTA PARA RETOMAR'
                    : choice
                        ? 'AGUARDA SUA ESCOLHA'
                        : r.status;
        const emphasize = r.status === 'BLOQUEADO' || r.status === 'REPARAVEL' ? highlight : ok;
        const code = cleanText(r.codigo ?? '');
        const lines = [
            '',
            '  ' +
                emphasize(tr(cleanText(status))) +
                (code
                    ? (tr(cleanText(status)).length + code.length + 6 > width() ? '\n  ' : '    ') + muted(code)
                    : ''),
        ];
        const data = limit
            ? ['Sprint ' + r.sprint, tr('Fila em pausa')]
            : [r.tipo, r.sprint, r.tarefa, r.etapa, r.branch, r.head?.slice(0, 12)];
        if (r.tipo)
            lines.push(body(data.filter(Boolean).join(' · ')));
        if (r.motivo)
            lines.push(body(summary(r.motivo)));
        if (r.revisao)
            lines.push(body(r.revisao.recebidos +
                ' pareceres preservados' +
                (r.revisao.corrigir?.length ? ' · CORRIGIR ' + r.revisao.corrigir.join(', ') : '') +
                (r.revisao.pendentes?.length
                    ? ' · ' +
                        (r.revisao.pendentes.length === 1 ? 'pendente ' : 'pendentes ') +
                        r.revisao.pendentes.join(', ')
                    : '')));
        for (const g of r.grupos || [])
            lines.push(body(g.regra + ' · ' + g.arquivos + ' arquivo(s) · ' + g.caminho));
        if (r.exclusiva && r.retomavel)
            lines.push(body('RECIBO_REVISAO · Recuperar só ' +
                r.revisao?.pendentes.join(', ') +
                ' · uma tentativa para esta candidata'));
        else if (r.leitura && r.retomavel)
            lines.push(body('O controlador pedirá ao revisor que confirme a leitura.'));
        if (r.incidente && r.decisao?.modo === 'AUTOMATICA')
            lines.push(body('Recuperação automática · ' +
                r.decisao.tentativasRestantes +
                ' tentativa(s) disponível(is) · ' +
                r.decisao.esperaMs / 1000 +
                ' s de espera'));
        if (r.backup)
            lines.push(body(r.preservados + ' arquivo(s) preservados em ' + r.backup));
        if (r.recibo)
            lines.push(body(tr('Recibo') + ' · ' + r.recibo));
        if (r.proxima)
            lines.push('', '  ' + key(tr('Próximo passo')), body(summary(r.proxima)));
        return lines.join('\n');
    }
    function menu(r, { novo, anexo, afk, automatica, recuperar, painel, temPasso, instalado, recibo, som, persistente, link, }) {
        const lines = ['', divider()];
        const option = (k, s) => '  ' + key(k) + '   ' + wrap(tr(s), width() - 5 - k.length).join('\n' + ' '.repeat(k.length + 5));
        const item = (k, s) => lines.push(option(k, s));
        const note = (s) => lines.push(...wrap(tr(s), width() - 6).map((l) => '      ' + l));
        const paused = r.codigo === 'RETOMAR_V5', reread = r.codigo === 'RELEITURA_V5';
        const watchOnly = r.codigo === 'OCUPADO' && Boolean(painel);
        if (watchOnly) {
            item('P', 'Acompanhar em leitura');
            note('Confira o sinal no painel. P não inicia nem retoma a fila. Mantenha o terminal original aberto.');
        }
        if (persistente && (novo || anexo)) {
            if (color && width() >= 70 && env.FACTORY_VIEW !== 'log') {
                const theme = palette();
                const n = theme
                    ? '\x1b[' +
                        emphasis(settings.emphasis) +
                        ';' +
                        fg(theme.onAccent) +
                        ';' +
                        bg(theme.accent) +
                        'm N \x1b[0m'
                    : rgb
                        ? '\x1b[1;38;2;19;22;27;48;2;255;224;56m N \x1b[0m'
                        : paint(['bold', 'inverse'], ' N ');
                lines.push('', '  ' +
                    n +
                    '  ' +
                    paint('bold', tr('Preparação guiada')) +
                    muted(tr('    Contexto → Plano → Revisão → Execução')), '', '  ' + muted(tr('Atalhos diretos')));
            }
            else
                item('N', 'Preparação guiada · contexto, SPEC, Kanban e execução');
        }
        if (temPasso && r.status === 'BLOQUEADO')
            item('H', 'Ler a passagem da coordenação');
        if (automatica)
            item('X', 'Conferir a exceção com confirmação escrita');
        if (paused || reread) {
            item('A', paused
                ? 'Abrir painel e confirmar a retomada da revisão em AFK'
                : 'Abrir painel e autorizar uma releitura nesta candidata');
            note('A V5.2.3 confere a fila antes de guardar caches reconhecidos. Os pareceres, as regras de PR, a integração e o aceite humano ficam preservados.');
        }
        else if (anexo) {
            item('C', 'Carregar uma especificação Markdown');
            note('Copia o arquivo para .factory/spec.md. Você também pode salvá-lo como spec.md na raiz ou em docs/.');
            item('A', 'Preparar .factory e abrir o painel em leitura');
        }
        else if (novo) {
            item('G', novo.existente ? 'Consultar os cartões salvos' : 'Gerar apenas o plano e os cartões');
            if (novo.manualReview) {
                note('Plano salvo. Confira os comandos e o escopo em plano.json e implementation-slices.md. Execução automática indisponível.');
            }
            else {
                item('A', 'Abrir painel e implementar em branches locais');
                note(novo.existente
                    ? 'A confere o plano salvo antes de implementar.'
                    : 'O provedor selecionado planeja as fatias em .factory/sprint-01/.');
                note(novo.existente
                    ? 'G lê os cartões locais. A autoriza envio ao Codex, escrita local e testes. Sem publicação remota.'
                    : 'G e A podem enviar documentos e contexto ao provedor escolhido em K. A também autoriza o Codex para escrita e testes locais. Sem publicação remota.');
            }
        }
        else if (afk) {
            item('A', 'Abrir painel e supervisionar em AFK');
            if (r.tipo === 'v5')
                note('A V5.2.3 orienta as revisões em cópia temporária. PR e integração seguem as regras da sprint. Aceite final humano.');
            else
                note('Recuperação e execução seguem as autorizações do projeto.');
        }
        else if (recuperar && r.tipo === 'git')
            item('A', 'Abrir painel e guardar só caches conhecidos');
        else
            item('A', 'Abrir painel em leitura');
        if (automatica)
            note('A mantém a pausa. Só X permite avaliar a exceção.');
        if ((paused || afk) && r.tipo === 'v5' && !r.vinculado)
            note('A também vincula o controlador verificado neste clone.');
        if ((afk && r.tipo === 'v5' && !r.exclusiva) || paused || reread)
            note('Se a leitura falhar, A permite orientar apenas os revisores pendentes em uma cópia temporária da V5.2.3.');
        if (!novo && r.tipo === 'git' && ['LIMPO', 'REPARAVEL'].includes(r.status))
            note('Em um clone novo, A cria .factory com exclusão local do Git.');
        if (afk || paused || reread)
            note('Recuperações comprovadas seguem nesta sessão. Pausas manuais e decisões humanas continuam valendo.');
        if (!anexo && !novo && r.tipo === 'git' && r.status === 'LIMPO')
            note('Sem executor vinculado. Salve sua SPEC na raiz para iniciar.');
        if (recuperar)
            item('R', 'Guardar caches e conferir o Git sem executar');
        if (recibo)
            item('V', 'Devolver os caches do recibo ' + recibo.id + ' ao worktree');
        if (temPasso && r.status !== 'BLOQUEADO')
            item('H', 'Ler a passagem da coordenação');
        const items = [
            ['D', 'Diagnóstico · Doctor'],
            ['I', 'Histórico de recuperações'],
            ['F', 'Estrutura .factory'],
            ['E', 'Ferramentas e skills'],
        ];
        if (painel && !watchOnly)
            items.push(['P', persistente ? 'Painel em leitura' : 'Painel em leitura (Ctrl+C)']);
        if (link)
            items.push(['L', 'Link privado do painel']);
        items.push(['M', 'Som ' + (som ? 'ligado' : 'desligado') + ' · alternar']);
        if (!temPasso && r.tipo !== 'v5')
            items.push(['K', 'Conexões e privacidade']);
        if (persistente)
            items.push(['O', 'Opções visuais']);
        if (instalado)
            items.push(['U', 'Atualizar ou restaurar']);
        items.push(['Enter', persistente ? 'Voltar ao menu' : 'Sair']);
        if (persistente)
            items.push(['B', 'Trocar projeto'], ['S', 'Sair com confirmação']);
        lines.push('', '  ' + headline(tr('Outras opções')));
        const column = Math.floor(width() / 2);
        for (let i = 0; i < items.length; i++) {
            const [k, value] = items[i];
            const v = tr(value);
            let l = option(k, v);
            if (column >= 35 &&
                items[i + 1] &&
                k.length + v.length + 5 <= column &&
                items[i + 1][0].length + tr(items[i + 1][1]).length + 5 <= column)
                l += ' '.repeat(column - 5 - k.length - v.length) + option(...items[++i]);
            lines.push(l);
        }
        return themed(lines.join('\n')) + '\n';
    }
    function decision(prompt) {
        const parts = prompt.trim().replace(/\s*>$/, '').split(' · Enter ');
        if (parts.length !== 2 || !/^[CGA] /.test(parts[0]))
            return prompt;
        const [action, back] = parts;
        const w = width();
        const help = settings?.language === 'en' ? '?  Help' : '?  Ajuda';
        const title = tr('No terminal');
        const heading = w >= title.length + help.length + 6
            ? '  ' + headline(title) + ' '.repeat(w - title.length - help.length - 2) + muted(help)
            : '  ' + muted(help);
        const line = (button, value) => {
            const prefix = '  ' + key(button) + ' ';
            const margin = button.length + 3;
            return prefix + wrap(tr(value), w - margin).join('\n' + ' '.repeat(margin));
        };
        const secondary = line('Enter', back);
        const cursor = secondary
            .split('\n')
            .at(-1)
            .replace(/\x1b\[[0-9;]*m/g, '').length +
            3 >
            w
            ? '\n  > '
            : ' > ';
        return [
            '',
            '  ' + muted('─'.repeat(w - 2)),
            heading,
            line(action[0], action.slice(2)),
            secondary + cursor,
        ].join('\n');
    }
    const detailColumn = 49;
    const hasColumns = () => width() - detailColumn >= 44;
    function eventHeader() {
        if (!output.isTTY || !hasColumns())
            return '';
        return (muted('  ' +
            tr('Hora').padEnd(10) +
            'ID'.padEnd(6) +
            tr('Agente').padEnd(14) +
            tr('Etapa').padEnd(detailColumn - 32) +
            tr('Descrição')) +
            '\n' +
            divider());
    }
    function formatRow({ em, t, papel = 'Doctor', fase, info }) {
        const names = {
            verificacao: 'Verificação',
            coordenacao: 'Coordenação',
            seguranca: 'Segurança',
            limpeza: 'Clareza',
            codigo: 'Código',
            implementador: 'Engenharia',
            testes: 'Testes',
            fábrica: 'Factory',
            revisores: 'Revisores',
        };
        const time = new Date(em ?? Date.now()).toTimeString().slice(0, 8);
        const id = cleanText(t, 12), actor = cleanText(Object.hasOwn(names, papel) ? tr(names[papel]) : papel, 20);
        const code = cleanText(fase, 32).replaceAll('_', ' ');
        const label = tr(code);
        const value = summary(cleanText(info, 600)).replace(/https?:\/\/(?:127\.0\.0\.1|localhost):\d+\/#\S+/gi, tr('[painel local]'));
        const style = /BLOQUE|REPROV|ERRO|FALH/.test(code)
            ? (v) => tone('error', v, ['bold', 'redBright'])
            : /CORRIGIR|PAUSA|INTERVEN|ESPERA|ATENÇÃO|AÇÃO NECESSÁRIA/.test(code)
                ? highlight
                : /APROVADO|CONCLU|INTEGRAD|REPARADO/.test(code)
                    ? ok
                    : headline;
        const w = width(), column = w >= 66 && actor.length <= 12 && id.length <= 4;
        const rawTask = id && id !== '-' ? id : '';
        const task = column ? rawTask.padEnd(4) : rawTask;
        const base = '  ' + muted(time) + (task ? '  ' + key(task) : '');
        const agent = key(column ? actor.padEnd(12) : actor);
        const size = 10 + (task ? task.length + 2 : 0);
        let l = base + (size + actor.length + 2 > w ? '\n  ' : '  ') + agent;
        const prefix = size + 4 + (column ? 12 : actor.length);
        const n = prefix + label.length;
        if (label)
            l +=
                n > w
                    ? '\n  ' +
                        wrap(label, w - 2)
                            .map(style)
                            .join('\n  ')
                    : '  ' + style(label);
        if (!value)
            return l;
        const available = w - detailColumn;
        // Keep long file names intact if the full width can accommodate them.
        if (hasColumns() &&
            column &&
            n + 2 <= detailColumn &&
            !value.split(/\s+/u).some((word) => word.length > available)) {
            return (l + ' '.repeat(detailColumn - n) + wrap(value, available).join('\n' + ' '.repeat(detailColumn)));
        }
        return l + '\n    ' + wrap(value, w - 4).join('\n    ');
    }
    function event(fase, message, displayed) {
        const attention = fase === 'INTERVENCAO';
        const label = attention && color ? tr('EM PAUSA') : cleanText(fase, 36);
        const msg = displayed && attention ? 'Aguardando a decisão indicada acima.' : cleanText(message, 500);
        if (output.isTTY) {
            const card = /^(PROVA )?(T\d{2,3})$/.exec(label);
            if (card)
                return formatRow({
                    t: card[2],
                    papel: 'Planejamento',
                    fase: card[1] ? 'PROVA' : 'CARTÃO',
                    info: msg,
                });
            return formatRow({ fase: label, info: msg });
        }
        const name = tr(label);
        const messageText = summary(msg);
        const styleStage = attention ? highlight : fase === 'CONCLUIDO' ? ok : key;
        if (width() - name.length < 24)
            return '  ' + styleStage(name) + '\n' + body(messageText);
        const margem = name.length + 5;
        return ('  ' +
            styleStage(name) +
            '   ' +
            wrap(messageText, width() - margem).join('\n' + ' '.repeat(margem)));
    }
    return {
        title,
        project,
        diagnosis,
        menu,
        decision,
        eventHeader,
        formatRow,
        event,
        body,
        key,
        muted,
        wrap,
        color,
        rgb,
        logo,
    };
}
