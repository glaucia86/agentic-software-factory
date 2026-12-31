// Gerado por TypeScript 7. Edite src/lib/doctor/appearance.mts.
import { join } from 'node:path';
import { homedir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { lstatSync, readFileSync, writeFileSync, mkdirSync, renameSync, unlinkSync } from 'node:fs';
import { themes, themeIds, textStyles, fg, bg, emphasis } from './themes.mjs';
const toggles = { intro: true, companion: true, motion: true, hints: true, compact: true };
const keys = Object.keys(toggles);
export const shells = ['ask', 'pwsh', 'bash', 'current'];
export const languages = ['en', 'pt-BR'];
export const defaults = {
    ...toggles,
    theme: 'auto',
    emphasis: 'bold',
    shell: 'ask',
    language: 'en',
};
const labels = {
    en: [
        'Opening animation',
        'Show Fábio',
        'Animate Fábio',
        'Navigation tips',
        'Two-line mode',
        'Color theme',
        'Emphasis',
        'Startup shell',
        'Language',
    ],
    'pt-BR': [
        'Abertura animada',
        'Mostrar o Fábio',
        'Animar o Fábio',
        'Dicas de navegação',
        'Fábio em duas linhas',
        'Tema de cores',
        'Destaque',
        'Shell ao iniciar',
        'Idioma',
    ],
};
function paths(home) {
    const dir = join(home, '.agentic-factory');
    return { dir, file: join(dir, 'cli-visual.json') };
}
function normalize(input) {
    const result = { ...defaults };
    for (const k of keys)
        if (typeof input[k] === 'boolean')
            result[k] = input[k];
    if (input.theme && themeIds.includes(input.theme))
        result.theme = input.theme;
    if (input.emphasis && textStyles.includes(input.emphasis))
        result.emphasis = input.emphasis;
    if (input.shell && shells.includes(input.shell))
        result.shell = input.shell;
    if (input.language && languages.includes(input.language))
        result.language = input.language;
    return result;
}
function existing(home) {
    const { dir, file } = paths(home);
    const folder = lstatSync(dir, { throwIfNoEntry: false });
    if (!folder)
        return;
    if (!folder.isDirectory() || folder.isSymbolicLink())
        throw Error('Options folder unavailable.');
    const found = lstatSync(file, { throwIfNoEntry: false });
    if (!found)
        return;
    if (!found.isFile() || found.isSymbolicLink() || found.size > 4096)
        throw Error('Options unavailable.');
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    if (!parsed || parsed.version !== 1)
        throw Error('Incompatible options.');
    // Existing installations were in Brazilian Portuguese before the language selector.
    return normalize({ language: 'pt-BR', ...parsed });
}
export function loadAppearance(home = homedir()) {
    try {
        return existing(home) ?? { ...defaults };
    }
    catch {
        return { ...defaults };
    }
}
export function saveAppearance(settings, home = homedir()) {
    const { dir, file } = paths(home);
    existing(home);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const temp = join(dir, 'cli-visual-' + randomUUID() + '.tmp');
    const data = normalize(settings);
    writeFileSync(temp, JSON.stringify({ version: 1, ...data }) + '\n', { flag: 'wx', mode: 0o600 });
    try {
        renameSync(temp, file);
    }
    catch (e) {
        unlinkSync(temp);
        throw e;
    }
}
const next = (options, value, direction = 1) => options[(options.indexOf(value) + options.length + direction) % options.length];
export async function configure(settings, read, home = homedir(), write = console.log) {
    const draft = { ...settings };
    const color = process.stdout.isTTY &&
        process.env.TERM !== 'dumb' &&
        !Object.hasOwn(process.env, 'NO_COLOR') &&
        process.env.FORCE_COLOR !== '0';
    const rgb = color &&
        (process.env.WT_SESSION ||
            /^(truecolor|24bit)$/.test(process.env.COLORTERM || '') ||
            process.stdout.getColorDepth?.() === 24);
    for (;;) {
        const en = draft.language === 'en';
        const theme = draft.theme === 'auto' ? undefined : themes[draft.theme];
        const style = en ? ['Bold', 'Italic', 'Regular'] : ['Negrito', 'Itálico', 'Normal'];
        const values = [
            ...keys.map((key) => (draft[key] ? (en ? 'on' : 'sim') : en ? 'off' : 'não')),
            theme?.name ?? (en ? 'Automatic' : 'Automático'),
            style[textStyles.indexOf(draft.emphasis)],
            [en ? 'Ask each time' : 'Perguntar', 'PowerShell', 'Bash', en ? 'Current' : 'Atual'][shells.indexOf(draft.shell)],
            en ? 'English' : 'Português (BR)',
        ];
        const items = labels[draft.language].map((label, i) => '  ' + (i + 1) + '   ' + label.padEnd(22) + values[i]);
        const demo = en ? ' Plan  ·  Review  ·  Run ' : ' Plano  ·  Revisão  ·  Execução ';
        const sample = theme && rgb
            ? '\x1b[' +
                fg(theme.onAccent) +
                ';' +
                bg(theme.accent) +
                ';' +
                emphasis(draft.emphasis) +
                'm Fábio \x1b[0m\x1b[' +
                fg(theme.green) +
                ';' +
                bg(theme.bg) +
                'm' +
                demo +
                '\x1b[0m'
            : demo;
        const answer = await read([
            '',
            en ? '  APPEARANCE  /  IDIOMA' : '  OPÇÕES VISUAIS  /  LANGUAGE',
            '',
            ...items,
            '',
            '  ' + sample,
            en ? '  ← → theme · 1–9 change · R reset' : '  ← → tema · 1 a 9 alteram · R restaura',
            en ? '  Font and size follow the terminal app.' : '  Fonte e tamanho vêm do terminal.',
            ...(theme && !rgb
                ? [
                    en
                        ? '  True color unavailable. Using terminal colors.'
                        : '  Sem cor de 24 bits. Usando as cores do terminal.',
                ]
                : []),
            en ? '  S saves · Enter cancels > ' : '  S salva · Enter cancela > ',
        ].join('\n'), true);
        if (!answer)
            return;
        if (answer === 'S') {
            try {
                saveAppearance(draft, home);
                Object.assign(settings, draft);
                write(en ? '  Preferences saved on this computer.' : '  Opções salvas neste computador.');
            }
            catch {
                write(en
                    ? '  Could not save. Previous settings kept.'
                    : '  Não foi possível salvar. As opções anteriores foram mantidas.');
            }
            return;
        }
        if (/^[1-5]$/.test(answer)) {
            const key = keys[Number(answer) - 1];
            draft[key] = !draft[key];
        }
        else if (answer === '6' || answer === '\x1b[C' || answer === '\x1b[D')
            draft.theme = next(themeIds, draft.theme, answer === '\x1b[D' ? -1 : 1);
        else if (answer === '7')
            draft.emphasis = next(textStyles, draft.emphasis);
        else if (answer === '8')
            draft.shell = next(shells, draft.shell);
        else if (answer === '9')
            draft.language = next(languages, draft.language);
        else if (answer === 'R')
            Object.assign(draft, defaults);
    }
}
