// Gerado por TypeScript 7. Edite src/lib/project-context.mts.
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, readSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { taskCheck } from './task-readiness.mjs';
// Bounded, shared by the stack and test probes. Never enumerate the checkout.
const components = [
    'mobile',
    'web',
    'backend',
    'frontend',
    'android',
    'ios',
    'api',
    'server',
    'desktop',
    'motor',
];
const testNames = ['tests', 'test', '__tests__', 'spec', 'testes'];
export function projectFolders(root) {
    if (!lstatSync(root, { throwIfNoEntry: false })?.isDirectory())
        return [];
    return [
        '',
        ...components.filter((name) => lstatSync(join(root, name), { throwIfNoEntry: false })?.isDirectory()),
    ];
}
// Only expose the presence of scripts.test. Do not retain command strings or
// invoke package managers. Limit the actual read, even if the file grows.
function declaresTest(path) {
    const limit = 65536;
    try {
        const meta = lstatSync(path, { throwIfNoEntry: false });
        if (!meta?.isFile() || meta.nlink !== 1 || meta.size > limit)
            return false;
        const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
        try {
            const opened = fstatSync(fd);
            if (!opened.isFile() ||
                opened.dev !== meta.dev ||
                opened.ino !== meta.ino ||
                opened.size !== meta.size)
                return false;
            const bytes = Buffer.alloc(meta.size);
            if (readSync(fd, bytes, 0, meta.size, 0) !== meta.size)
                return false;
            const script = JSON.parse(bytes.toString('utf8'))?.scripts?.test;
            return typeof script === 'string' && script.trim().length > 0;
        }
        finally {
            closeSync(fd);
        }
    }
    catch {
        return false;
    }
}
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
    const folders = projectFolders(root);
    const kind = (name) => folders.length ? lstatSync(join(root, name), { throwIfNoEntry: false }) : undefined;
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
    const testFolders = [];
    const testScripts = [];
    for (const folder of folders) {
        const prefix = folder ? folder + '/' : '';
        for (const name of testNames) {
            if (directory(prefix + name))
                testFolders.push(prefix + name);
        }
        const manifest = prefix + 'package.json';
        if (declaresTest(join(root, manifest)))
            testScripts.push(manifest);
    }
    const tests = testFolders.length > 0 || testScripts.length > 0;
    const manifests = sources.flatMap((source) => (source.arquivo ? [source.arquivo] : []));
    return { stacks, guias, indicios, ci, tests, testFolders, testScripts, manifests };
}
function onlyTestScript(report) {
    return !report.testFolders?.length && Boolean(report.testScripts?.length);
}
export function describeContext(report) {
    return [
        report.stacks.join(' · ') || 'Stack a confirmar',
        report.guias.length + (report.guias.length === 1 ? ' guia' : ' guias'),
        report.ci ? 'CI detectado' : 'CI a confirmar',
        !report.tests
            ? 'testes a localizar'
            : onlyTestScript(report)
                ? 'script de teste declarado'
                : 'pasta de testes detectada',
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
        'Busca limitada à raiz e a um nível de componentes conhecidos. Confirme outros caminhos, permissões e comandos.',
        'Pastas de testes · ' + (report.testFolders?.join(', ') || 'a confirmar'),
        'Manifestos · ' + (report.manifests?.join(', ') || 'a confirmar'),
        'scripts.test · ' + (report.testScripts?.join(', ') || 'a confirmar'),
        'Para identificar scripts, o Doctor consulta apenas package.json regular de até 64 KiB. Nenhum script foi executado.',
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
            '.md, teste vermelho, verde, regressão e pareceres no mesmo SHA. ' +
            taskCheck(t)),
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
        'grill-me',
        'to-prd',
        'create-specification',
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
    const partial = !locations.length || locations.some((s) => s.parcial);
    const notes = [
        present.length
            ? 'Encontradas em disco · ' + present.join(', ') + '.'
            : 'Nenhuma correspondência identificada em disco.',
        ambiguous.length ? 'Duplicadas · ' + ambiguous.join(', ') + '.' : '',
        partial ? 'Consulta parcial.' : '',
        'A disponibilidade depende do Codex. Se não houver uma única to-tickets habilitada, a Factory usa instruções internas.',
    ];
    return { skills: notes.filter(Boolean).join(' '), inventory: { present, ambiguous, partial } };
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
        report.testScripts?.length ? 'Confira o script de teste declarado antes de executá-lo.' : '',
        report.ci ? 'Valide os checks obrigatórios.' : 'Confirme como validar a integração.',
        report.indicios.includes('RAG')
            ? 'RAG · teste as fontes, a ausência de evidência e o isolamento entre usuários.'
            : '',
        report.indicios.includes('MCP') ? 'MCP · teste o contrato, as permissões e a repetição segura.' : '',
    ].filter(Boolean);
    return {
        context: describeContext(report),
        guides,
        checks: checks.join(' '),
        ...skillSummary(inventory),
        detected: {
            checks,
            stack: report.stacks.join(', ') || 'A confirmar',
            signals: report.indicios,
            ci: report.ci,
            tests: report.tests,
            scriptOnly: onlyTestScript(report),
            guide: !root
                ? 'Sem AGENTS.md na raiz'
                : root.extenso
                    ? 'AGENTS.md extenso'
                    : root.links
                        ? 'AGENTS.md · ' + linkSummary(root)
                        : 'AGENTS.md',
        },
    };
}
// Called only after validation of the local plan. Inspect metadata from the
// checkout down to each file's parent, never the file contents or sibling trees.
export function inspectTaskGuides(root, cards) {
    const cache = new Map();
    const inspect = (directory) => {
        const known = cache.get(directory);
        if (known)
            return known;
        if (cache.size >= 256)
            return { found: 0, partial: true, stop: true };
        const result = { found: 0 };
        cache.set(directory, result);
        try {
            const folder = lstatSync(directory, { throwIfNoEntry: false });
            if (!folder)
                return Object.assign(result, { stop: true });
            if (!folder.isDirectory() || folder.isSymbolicLink())
                return Object.assign(result, { stop: true, partial: true });
            for (const name of ['AGENTS.md', 'AGENTS.override.md']) {
                const guide = lstatSync(join(directory, name), { throwIfNoEntry: false });
                if (guide?.isFile())
                    result.found++;
                else if (guide)
                    result.partial = true;
            }
        }
        catch {
            result.partial = result.stop = true;
        }
        return result;
    };
    const counts = {};
    for (const card of cards) {
        const files = card.arquivos ?? [];
        const visited = new Set();
        let partial = files.length > 64, found = 0;
        for (const file of [card.teste, ...files.slice(0, 64)]) {
            if (!file)
                continue;
            const dirs = file.split('/').slice(0, -1);
            let directory = root;
            if (dirs.length > 12 || dirs.some((p) => !p || p.startsWith('.') || /[\\:]/.test(p))) {
                partial = true;
                continue;
            }
            for (let i = 0; i <= dirs.length; i++) {
                const result = inspect(directory);
                if (!visited.has(directory))
                    found += result.found;
                visited.add(directory);
                if (result.partial)
                    partial = true;
                if (result.stop || i === dirs.length)
                    break;
                directory = join(directory, dirs[i]);
            }
        }
        counts[card.id] = partial
            ? 'guias a confirmar'
            : found === 0
                ? 'sem guia AGENTS no escopo'
                : found === 1
                    ? '1 guia no escopo'
                    : found + ' guias no escopo';
    }
    return counts;
}
