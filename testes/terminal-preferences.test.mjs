import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import {
  mkdtempSync,
  rmSync,
  writeFileSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  readdirSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { stripVTControlCharacters as plain } from 'node:util'
import { configure, defaults, loadAppearance } from '../motor/lib/doctor/appearance.mjs'
import { renderChoice } from '../motor/lib/doctor/guide-view.mjs'
import { createTerminalView } from '../motor/lib/doctor/terminal-view.mjs'
import { preparationReport } from '../motor/lib/project-context.mjs'
import { themes } from '../motor/lib/doctor/themes.mjs'
import { extractPreview } from '../tools/preview.mts'
import { dashboardLabel } from '../src/ui/language.mts'

const root = resolve(import.meta.dirname, '..')
const work = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'Factory & ação '))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
test('New installs start in English. Switching language and theme only takes effect on save', async (t) => {
  const dir = work(t),
    prefs = loadAppearance(dir)
  assert.equal(prefs.language, 'en')
  const change = async (...keys) =>
    configure(
      prefs,
      async () => keys.shift() ?? assert.fail('Unexpected prompt'),
      dir,
      () => {},
    )
  await change('6', '6', '7', '8', '8', '9', '')
  assert.deepEqual(prefs, defaults)
  await change('6', '6', '7', '8', '8', '9', 'S')
  assert.deepEqual(loadAppearance(dir), {
    ...defaults,
    theme: 'dracula',
    emphasis: 'italic',
    shell: 'bash',
    language: 'pt-BR',
  })
  await change('R', 'S')
  assert.deepEqual(loadAppearance(dir), defaults)
})
test('Previous preferences preserve Portuguese. Invalid shell, theme and text styles cannot be executed', (t) => {
  const dir = work(t)
  mkdirSync(join(dir, '.agentic-factory'))
  writeFileSync(
    join(dir, '.agentic-factory', 'cli-visual.json'),
    JSON.stringify({
      version: 1,
      motion: false,
      theme: '__proto__',
      emphasis: 'invalid',
      shell: 'invalid',
    }),
  )
  assert.deepEqual(loadAppearance(dir), { ...defaults, language: 'pt-BR', motion: false })
})
test('Each theme respects the terminal width, permissions, user text and NO_COLOR', () => {
  const summary = preparationReport(
    { guias: [], indicios: [], stacks: ['TypeScript'], tests: true, ci: true },
    [],
  )
  const card = { key: 'G', source: 'Arquivo do usuário.md', kind: 'SPEC', summary, help: '?' }
  const tty = { columns: 104, rows: 34, isTTY: true },
    env = { COLORTERM: 'truecolor' }
  for (const theme of Object.keys(themes))
    for (const language of ['en', 'pt-BR']) {
      const prefs = { ...defaults, theme, language }
      const screen = renderChoice(card, 'Meu projeto', [], 1, 0, tty, env, prefs).text
      assert.match(plain(screen), /Meu projeto/)
      assert.match(plain(screen), /Arquivo do usuário.md/)
      assert.match(
        plain(screen),
        language === 'en' ? /Generate the plan with Codex\?/ : /Gerar o plano com o Codex\?/,
      )
      assert.deepEqual(
        plain(screen),
        plain(renderChoice(card, 'Meu projeto', [], 1, 0, tty, env, { ...prefs, theme: 'auto' }).text),
      )
      assert.ok(
        plain(screen)
          .split('\n')
          .every((row) => row.length < tty.columns),
      )
      const mono = renderChoice(card, 'Meu projeto', [], 1, 0, tty, { ...env, NO_COLOR: '1' }, prefs)
      assert.equal(mono.text, plain(mono.text))
      const view = createTerminalView(tty, env, prefs)
      assert.match(view.key('G'), /38;2;/)
      assert.equal(plain(view.key('G')), 'G')
    }
})
test('Dashboard translates interface text and keeps demo content separate from live records', () => {
  assert.equal(dashboardLabel('Em revisão', false), 'In review')
  assert.equal(dashboardLabel('Rascunhos de pedidos', false), 'Rascunhos de pedidos')
  assert.equal(dashboardLabel('Rascunhos de pedidos', true), 'Order drafts')
  assert.equal(dashboardLabel('Minha tarefa · T01', false), 'Minha tarefa · T01')
  assert.equal(dashboardLabel('Rodada 2', false), 'Round 2')
})
test('Portable shell entry points work from a different working directory and reject extra arguments', (t) => {
  const home = work(t),
    folder = join(home, 'Prévia & Shell')
  extractPreview(root, folder)
  const options = {
    cwd: home,
    env: { ...process.env, HOME: home, USERPROFILE: home, POWERSHELL_TELEMETRY_OPTOUT: '1' },
    encoding: 'utf8',
    timeout: 16000,
  }
  const file = join(folder, 'factory.mjs')
  const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
  for (const shell of ['current', 'bash', 'pwsh']) {
    if (shell === 'bash' && process.platform === 'win32') continue
    if (
      shell !== 'current' &&
      spawnSync(shell, [shell === 'pwsh' ? '-Version' : '--version'], options).status !== 0
    )
      continue
    const invoke = (arg) => execFileSync(process.execPath, [file, '--shell', shell, arg], options)
    assert.equal(invoke('--version').trim(), version)
    assert.match(invoke('--help'), /Open guided setup/)
  }
  for (const args of [
    ['--shell', 'not-a-shell'],
    ['--version', 'ignored'],
  ]) {
    assert.equal(spawnSync(process.execPath, [file, ...args], options).status, 2)
  }
})

test('Project onboarding, local checks and manual pause follow the selected language', (t) => {
  const home = work(t)
  const project = join(home, 'Projeto em português')
  mkdirSync(project)
  const env = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    FACTORY_MOTION: '0',
    GIT_CONFIG_NOSYSTEM: '1',
  }
  const run = (lang, ...args) =>
    execFileSync(process.execPath, [join(root, 'motor/fabrica.mjs'), ...args], {
      cwd: project,
      env: { ...env, FACTORY_LANG: lang },
      input: '\n',
      encoding: 'utf8',
      timeout: 12000,
    })
  const git = (...args) => execFileSync('git', args, { cwd: project, env })
  git('init', '-q', '-b', 'sample')
  for (const lang of ['en', 'pt-BR']) {
    const menu = run(lang, 'assistente', project)
    assert.match(menu, lang === 'en' ? /A creates only the local/ : /A cria apenas a pasta/)
    assert.match(menu, /Projeto em português/)
    assert.match(run(lang, 'skills'), lang === 'en' ? /File inventory/ : /Inventário de arquivos/)
    assert.match(
      run(lang, 'doctor', '--estrutura'),
      lang === 'en' ? /local inspection/ : /consulta local/,
    )
  }
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    '-c',
    'commit.gpgSign=false',
    'commit',
    '--allow-empty',
    '-qm',
    'Sample',
  )
  assert.match(run('en', 'assistente', project), /No cache repair needed/)
  mkdirSync(join(project, '.factory'))
  writeFileSync(join(project, '.factory', 'PAUSAR'), 'Keep paused.')
  for (const lang of ['en', 'pt-BR']) {
    const menu = run(lang, 'assistente', project)
    assert.match(menu, /PAUSA_MANUAL/)
    assert.match(menu, lang === 'en' ? /Manual pause in effect/ : /Pausa manual presente/)
    assert.equal(readFileSync(join(project, '.factory', 'PAUSAR'), 'utf8'), 'Keep paused.')
  }
})

test('Doctor accepts an alias for the profile root but still rejects redirected project storage', (t) => {
  const temp = work(t)
  const dir = join(temp, 'User profile')
  // Avoid NTFS generating our junction name as the automatic 8.3 alias of User profile.
  const alias = join(temp, 'Profile alias')
  const project = join(temp, 'Project')
  const target = join(temp, 'Other folder')
  for (const item of [dir, project, target]) mkdirSync(item)
  const link = process.platform === 'win32' ? 'junction' : 'dir'
  symlinkSync(dir, alias, link)
  const options = {
    cwd: project,
    encoding: 'utf8',
    timeout: 15000,
    env: {
      ...process.env,
      HOME: alias,
      USERPROFILE: alias,
      GIT_CONFIG_NOSYSTEM: '1',
      FACTORY_LANG: 'en',
      FACTORY_MOTION: '0',
    },
  }
  execFileSync('git', ['init', '-q', '-b', 'sample'], options)
  execFileSync(
    'git',
    [
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.invalid',
      '-c',
      'commit.gpgSign=false',
      'commit',
      '--allow-empty',
      '-qm',
      'Sample',
    ],
    options,
  )
  // Only the interactive menu reads Enter. Git can exit before Node writes to its stdin.
  const inspect = () =>
    execFileSync(process.execPath, [join(root, 'motor/fabrica.mjs'), 'assistente', project], {
      ...options,
      input: '\n',
    })
  assert.match(inspect(), /No cache repair needed/)
  mkdirSync(join(dir, '.agentic-factory'), { recursive: true })
  symlinkSync(target, join(dir, '.agentic-factory', 'projects'), link)
  const menu = inspect()
  assert.match(menu, /BLOCKED/)
  assert.doesNotMatch(menu, /No cache repair needed/)
  assert.deepEqual(readdirSync(target), [])
})

test('Read-only viewer accepts the same keys in both languages without exposing the address', async () => {
  const { aguardarPainel } = await import('../motor/lib/doctor/terminal.mjs')
  for (const language of ['en', 'pt-BR']) {
    const keys = ['A', 'S'],
      output = []
    await aguardarPainel({
      language,
      fonte: 'git',
      url: 'http://127.0.0.1:5555/#' + 'b'.repeat(56),
      ler: async (prompt) => {
        output.push(plain(prompt))
        return keys.shift()
      },
      escrever: (line) => output.push(line),
    })
    assert.match(output[0], language === 'en' ? /Dashboard open/ : /Painel aberto/)
    assert.match(output[1], language === 'en' ? /Read only/ : /Somente leitura/)
    assert.doesNotMatch(output.join(''), /127\.0\.0\.1/)
    assert.equal(keys.length, 0)
  }
})

test('Language follows the current selection for new documents, plans, implementation and reviews while literal values stay intact', async (t) => {
  const { Codex } = await import('../motor/lib/codex.mjs')
  const { appearance } = await import('../motor/lib/doctor/visual.mjs')
  const { redigir } = await import('../motor/lib/produto.mjs')
  const { planejar, construir, revisar, parecer } = await import('../motor/lib/pedidos.mjs')
  const previous = appearance.language
  t.after(() => {
    appearance.language = previous
  })
  const prompts = []
  for (const name of ['conectar', 'nova', 'listarSkills', 'fechar'])
    t.mock.method(Codex.prototype, name, async () => [])
  t.mock.method(Codex.prototype, 'turno', async (_, request) => {
    prompts.push(request.prompt)
    const markdown =
      prompts.length === 1
        ? '# PRD\n@AC-001\nScenario: Cart\nGiven “duas canecas”\nWhen I check the cart\nThen both are visible'
        : [
            '---\ntitle: Cart\ndate_created: 2026-01-01\n---\n# SPEC\nConfirmar “duas canecas” no carrinho.',
            ...Array.from(
              { length: 11 },
              (_, i) => '## ' + (i + 1) + '. Contract\nAC-001 → REQ-001 → TEST-001',
            ),
          ].join('\n\n')
    return { saida: { markdown, pendencias: [] } }
  })
  const literal = 'duas canecas'
  const task = { id: 'T01', titulo: literal, redGreen: ['node', '--test', 'carrinho.test.mjs'] }
  const state = { base: 'abc', sha: 'def', rodada: 1 }
  for (const lang of ['en', 'pt-BR']) {
    appearance.language = lang
    prompts.length = 0
    const source = '# Interview\nTestar “duas canecas” no carrinho.'
    const context = { r: root }
    const prd = await redigir(context, 'PRD', source, [])
    const spec = await redigir(context, 'SPEC', prd.markdown, [])
    assert.ok(prompts[0].includes(JSON.stringify(source)))
    assert.ok(prompts[1].includes(JSON.stringify(prd.markdown)))
    assert.ok(spec.markdown.includes(literal))
    assert.equal(prompts.length, 2)
    prompts.push(
      planejar(source, 'feature'),
      construir(task, state, 'RED'),
      revisar('codigo', task, state),
    )
    for (const prompt of prompts) {
      assert.match(prompt, lang === 'en' ? /in English/ : /em português do Brasil/)
      assert.doesNotMatch(prompt, lang === 'en' ? /em português do Brasil/ : /in English/)
      assert.match(prompt, /duas canecas/)
    }
    assert.match(prompts.at(-1), /carrinho\.test\.mjs/)
    assert.deepEqual(parecer.properties.resultado.enum, [
      'APROVADO',
      'REPROVADO',
      'HANDOFF',
      'BLOQUEADA',
    ])
  }
})
