// Gerado por TypeScript 7. Edite src/lib/project-context.mts.
import { lstatSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
function inspectLinks(root, file, text) {
    const counts = { links: 0, verified: 0, missing: 0, unchecked: 0 };
    let fence = '';
    for (const line of text.split(/\r?\n/)) {
        const delimiter = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
        if (delimiter) {
            if (!fence)
                fence = delimiter;
            else if (delimiter.startsWith(fence))
                fence = '';
            continue;
        }
        if (fence)
            continue;
        const visible = line.replace(/`[^`]*`/g, '');
        for (const match of visible.matchAll(/\]\(([^()\s#?]+\.md)(?:#[^)]*)?\)/gi)) {
            const path = match[1];
            if (/^[a-z]+:\/\//i.test(path))
                continue;
            counts.links++;
            const parts = path.replace(/^\.\//, '').split('/');
            if (counts.links > 64 ||
                parts.length > 10 ||
                parts.some((p) => !p || p.startsWith('.') || !/^[-\p{L}\p{N}_.]+$/u.test(p))) {
                counts.unchecked++;
                continue;
            }
            // Check each component before descending. Do not open linked documents.
            let cursor = dirname(join(root, file));
            try {
                for (const [i, part] of parts.entries()) {
                    cursor = join(cursor, part);
                    const stat = lstatSync(cursor, { throwIfNoEntry: false });
                    if (!stat) {
                        counts.missing++;
                        break;
                    }
                    if (stat.isSymbolicLink()) {
                        counts.unchecked++;
                        break;
                    }
                    if (i === parts.length - 1) {
                        if (stat.isFile())
                            counts.verified++;
                        else
                            counts.missing++;
                    }
                    else if (!stat.isDirectory()) {
                        counts.missing++;
                        break;
                    }
                }
            }
            catch {
                counts.unchecked++;
            }
        }
    }
    return counts;
}
function linkSummary(guide) {
    return [
        guide.verified === 1 ? '1 link confirmado' : guide.verified + ' links confirmados',
        guide.missing ? guide.missing + (guide.missing === 1 ? ' ausente' : ' ausentes') : '',
        guide.unchecked
            ? guide.unchecked + (guide.unchecked === 1 ? ' não verificado' : ' não verificados')
            : '',
    ]
        .filter(Boolean)
        .join(', ');
}
export function inspectProject(root, sources, input = '') {
    const kind = (name) => lstatSync(join(root, name), { throwIfNoEntry: false });
    const directory = (name) => kind(name)?.isDirectory() === true;
    const file = (name) => kind(name)?.isFile() === true;
    const stacks = [...new Set(sources.map((source) => source.stack))];
    const guides = [
        'AGENTS.md',
        'RULES.md',
        'rules.md',
        ...(directory('docs') ? ['docs/AGENTS.md', 'docs/rules.md'] : []),
    ];
    const seen = new Set();
    const guias = guides.flatMap((name) => {
        const meta = kind(name);
        if (!meta?.isFile() || seen.has(name.toLowerCase()))
            return [];
        seen.add(name.toLowerCase());
        if (meta.size > 65536)
            return [{ arquivo: name, links: 0, verified: 0, missing: 0, unchecked: 0, extenso: true }];
        const text = readFileSync(join(root, name), 'utf8');
        return [
            {
                arquivo: name,
                ...inspectLinks(root, name, text),
                extenso: text.split(/\r?\n/).length > 150,
            },
        ];
    });
    const indicios = ['MCP', 'RAG'].filter((pattern) => new RegExp('\\b' + pattern + '\\b', 'i').test(input));
    const ci = (directory('.github') && directory('.github/workflows')) ||
        file('.gitlab-ci.yml') ||
        file('azure-pipelines.yml');
    const tests = ['tests', 'test', '__tests__', 'spec'].some(directory);
    return { stacks, guias, indicios, ci, tests };
}
export function describeContext(report) {
    return [
        report.stacks.join(', ') || 'Stack a confirmar',
        report.guias.length + (report.guias.length === 1 ? ' guia' : ' guias'),
        report.ci ? 'CI detectado' : 'CI a confirmar',
        report.tests ? 'pasta de testes detectada' : 'testes a localizar',
        ...report.indicios,
    ].join(' · ');
}
export function planningNotes(report, tasks) {
    const context = [
        '# Contexto do projeto',
        '',
        describeContext(report),
        '',
        'Leia as instruções da raiz primeiro. Consulte guias específicos apenas no escopo do cartão.',
        ...report.guias.map((g) => '- ' + g.arquivo + ' · ' + linkSummary(g) + (g.extenso ? ' · revisar extensão' : '')),
        report.guias.length
            ? ''
            : 'Sem guia na raiz. Documente comandos, limites e links curtos em AGENTS.md.',
        'A detecção usa nomes de arquivos e contagens. Confirme aplicabilidade, permissões e comandos.',
        'Confira to-tickets na fase de planejamento e tdd na implementação. Nenhuma instalação automática.',
        '',
    ];
    const harness = [
        '# Roteiro de verificação',
        '',
        'Os indicadores de testes e CI são pistas locais. Nenhum resultado é presumido.',
        'Antes de implementar, defina a prova pública, o comportamento que falha e um caso de interrupção.',
        ...(report.indicios.includes('RAG')
            ? ['- RAG · corpus fictício, fonte esperada, ausência de evidência e isolamento entre usuários.']
            : []),
        ...(report.indicios.includes('MCP')
            ? [
                '- MCP · contrato de entrada, efeito permitido, recusa e repetição segura com servidor simulado.',
            ]
            : []),
        '',
        ...tasks.map((t) => '- ' +
            t.id +
            ' · conferir tickets/' +
            t.id +
            '.md, teste vermelho, verde, regressão e pareceres no mesmo SHA.'),
        'Registre provas externas como pendentes até confirmação. Proteja a conta, os dados de teste e o destino.',
        '',
    ];
    return { 'operacao/contexto.md': context.join('\n'), 'operacao/harness.md': harness.join('\n') };
}
// Only known names and counts leave the inspection. Files on disk are not proof of use.
function skillSummary(inventory) {
    const locations = inventory.filter((item) => ['Usuário', 'Codex local', 'Raiz'].includes(item.local));
    const present = [];
    const ambiguous = [];
    for (const name of [
        'write-a-prd',
        'to-prd',
        'to-spec',
        'to-tickets',
        'tdd',
        'handoff',
        'code-review',
        'code-review-and-quality',
        'clean-code',
        'ponytail',
        'ponytail-review',
    ]) {
        const matches = locations.flatMap((x) => x.nomes.filter((n) => n === name || n === name + ' (repetida)'));
        if (matches.length > 1 || matches[0]?.endsWith(' (repetida)'))
            ambiguous.push(name);
        else if (matches.length === 1)
            present.push(name);
    }
    const notes = [
        present.length
            ? 'Encontradas em disco · ' + present.join(', ') + '.'
            : 'Nenhuma correspondência identificada em disco.',
        ambiguous.length ? 'Duplicadas · ' + ambiguous.join(', ') + '.' : '',
        !locations.length || locations.some((s) => s.parcial) ? 'Consulta parcial.' : '',
        'A disponibilidade depende do Codex. Se não houver uma única to-tickets habilitada, a Factory usa instruções internas.',
    ];
    return notes.filter(Boolean).join(' ');
}
export function preparationReport(report, inventory) {
    const root = report.guias.find((g) => g.arquivo === 'AGENTS.md');
    const guides = !root
        ? 'Sem AGENTS.md na raiz. Registre os comandos e limites do projeto em um guia curto.'
        : root.extenso
            ? 'AGENTS.md extenso. Mantenha regras gerais na raiz e vincule guias específicos.'
            : root.links
                ? 'AGENTS.md · ' +
                    linkSummary(root) +
                    '. ' +
                    (root.missing
                        ? 'Revise os destinos ausentes.'
                        : 'Consulte apenas os guias relevantes para a tarefa.')
                : 'AGENTS.md detectado. Considere links para as regras específicas de cada área.';
    const checks = [
        report.tests
            ? 'Verifique o comportamento esperado em cada tarefa.'
            : 'Localize o comando de teste de cada tarefa.',
        report.ci ? 'Valide os checks obrigatórios.' : 'Confirme como validar a integração.',
        report.indicios.includes('RAG')
            ? 'RAG · teste as fontes, a ausência de evidência e o isolamento entre usuários.'
            : '',
        report.indicios.includes('MCP') ? 'MCP · teste o contrato, as permissões e a repetição segura.' : '',
    ]
        .filter(Boolean)
        .join(' ');
    return { context: describeContext(report), guides, checks, skills: skillSummary(inventory) };
}
