import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { extractPreview } from '../tools/preview.mts'
import { contexto, git, ler, obj, salvarNovo } from '../motor/lib/base.mjs'
import { prova } from '../motor/lib/provas.mjs'
import { checkTree, environment } from '../motor/lib/perfil-io.mjs'

function temp(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'factory-evidence-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  return cwd
}

function preflight(t) {
  const parent = temp(t)
  const home = join(parent, 'home')
  const cwd = join(parent, 'project')
  mkdirSync(home)
  mkdirSync(cwd)
  git(cwd, 'init', '-q', '-b', 'rehearsal')
  git(
    cwd,
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '--allow-empty',
    '-qm',
    'base',
  )
  const cli = fileURLToPath(new URL('../motor/fabrica.mjs', import.meta.url))
  const check = (language, ...args) =>
    spawnSync(process.execPath, [cli, 'doctor', ...args], {
      cwd,
      encoding: 'utf8',
      timeout: 10000,
      env: { ...process.env, HOME: home, USERPROFILE: home, NO_COLOR: '1', FACTORY_LANG: language },
    })
  return { cwd, check }
}

test('Doctor · fresh interview prompts review without disclosing contents, repairing files or authorizing execution', (t) => {
  const { cwd, check } = preflight(t)
  const name = 'respostas-grill-me.md'
  const original = '# Interview\nLocal product decision to keep private.'
  writeFileSync(join(cwd, name), original)
  const before = git(cwd, 'status', '--porcelain')
  for (const lang of ['en', 'pt-BR']) {
    const result = check(lang, '--json')
    const report = JSON.parse(result.stdout)
    assert.equal(report.codigo, 'DOCUMENTO_LOCAL')
    assert.equal(result.status, 0)
    assert.equal(report.status, 'AGUARDANDO')
    assert.equal(report.tipo, 'git')
    assert.equal(report.retomavel, false)
    assert.equal(report.snapshot, undefined)
    assert.deepEqual(report.decisao.causas, [])
    assert.notEqual(report.decisao.modo, 'AUTOMATICA')
    assert.match(report.proxima, /\bN\b/)
    assert.match(report.motivo, /respostas-grill-me\.md/)
    assert.doesNotMatch(result.stdout, /Local product decision/)
    const text = check(lang)
    assert.equal(text.status, 0)
    assert.match(text.stdout, lang === 'en' ? /WAITING/ : /AGUARDANDO/)
    assert.match(text.stdout, /DOCUMENTO_LOCAL/)
    assert.match(text.stdout, lang === 'en' ? /press N/ : /pressione N/)
    assert.doesNotMatch(text.stdout, /TRABALHO_LOCAL|Local product decision/)
  }
  const repair = check('pt-BR', '--json', '--fix')
  assert.equal(repair.status, 2)
  assert.equal(JSON.parse(repair.stdout).codigo, 'TRABALHO_LOCAL')
  assert.equal(ler(join(cwd, name)), original)
  assert.equal(git(cwd, 'status', '--porcelain'), before)
  assert.ok(!existsSync(join(cwd, '.factory')))
})

test('Doctor · only new planning documents qualify, with local changes, pauses and prior sprints protected', (t) => {
  const { cwd, check } = preflight(t)
  const report = () => JSON.parse(check('pt-BR', '--json').stdout)
  const doc = '# Approved scope\nHide completed tasks in the local project.'
  mkdirSync(join(cwd, 'docs'))
  writeFileSync(join(cwd, 'docs', 'PRD.md'), doc)
  writeFileSync(join(cwd, 'spec.md'), doc)
  assert.equal(report().codigo, 'DOCUMENTO_LOCAL')
  const work = join(cwd, 'project.mjs')
  writeFileSync(work, 'export const count = 2\n')
  assert.equal(report().codigo, 'TRABALHO_LOCAL')
  rmSync(work)
  writeFileSync(join(cwd, '.git', 'info', 'exclude'), '/.factory/\n')
  const execution = join(cwd, '.factory', 'sprint-01', 'execucao')
  mkdirSync(execution, { recursive: true })
  assert.equal(report().codigo, 'TRABALHO_LOCAL')
  writeFileSync(join(execution, 'PAUSAR'), 'manual pause')
  assert.equal(report().codigo, 'PAUSA_MANUAL')
  writeFileSync(join(cwd, '.git', 'fabrica-afk.lock'), 'held')
  assert.equal(report().codigo, 'OCUPADO')
})

test('P04 · successful smoke records the observed check instead of the Node runner footer', (t) => {
  const cwd = temp(t)
  writeFileSync(
    join(cwd, 'list.test.mjs'),
    `import test from 'node:test'
import assert from 'node:assert/strict'
test.skip('Unverified acceptance', () => {})
test('AC-001 fake=synthetic token=dummy-value', () => {})
test('AC-002 restores both task IDs', () => {
  assert.deepEqual(['A', 'B'].slice(), ['A', 'B'])
})
`,
  )
  for (const reporter of ['spec', 'tap']) {
    const command = ['node', '--test', '--test-reporter', reporter, 'list.test.mjs']
    const smoke = prova(cwd, 'smoke', command)
    assert.equal(smoke.resultado, 'PASS')
    assert.match(smoke.observado, /AC-002 restores both task IDs/)
    assert.doesNotMatch(smoke.observado, /Unverified acceptance|duration_ms|todo 0|skipped|dummy-value/i)
    assert.equal(smoke.codigo, 0)
    assert.match(smoke.digest, /^[a-f0-9]{64}$/)
  }
})

test('P04 · file-only success does not invent a behavior. Explicit evidence keeps priority', (t) => {
  const cwd = temp(t)
  writeFileSync(join(cwd, 'list.test.mjs'), "console.log('AC-002 restored A and B')\n")
  const command = ['node', '--test', 'list.test.mjs']
  const smoke = prova(cwd, 'smoke', command)
  assert.doesNotMatch(smoke.observado, /duration_ms|skipped|todo 0/i)
  assert.match(smoke.observado, /unnamed|sem descri|not reported|não informad/i)
  assert.match(
    prova(cwd, 'smoke', command, 'AC-002 restored A and B').observado,
    /AC-002 restored A and B/,
  )
  assert.throws(() => prova(cwd, 'smoke', command, 'AC-003'), /contrato/)
})

test('P09 · flag a missing local interview without reading or copying private material', (t) => {
  const cwd = temp(t)
  git(cwd, 'init', '-q', '-b', 'rehearsal')
  const source = join(cwd, 'respostas-grill-me.md')
  const privateNote = 'A private interview that must stay outside this sprint.'
  writeFileSync(source, privateNote)
  const plan = obj(new URL('../motor/exemplo/plano.json', import.meta.url))
  plan.base = 'rehearsal'
  const link = '[Product decisions](./respostas-grill-me.md#decisions)'
  for (const [id, prd, spec] of [
    ['product', link, 'Approved specification'],
    ['technical', 'Approved product', '[Source](respostas-grill-me.md)'],
    ['external', '[Source](https://example.org/respostas-grill-me.md)', 'Approved specification'],
  ]) {
    const c = contexto(cwd, id)
    salvarNovo(c, plan, spec, undefined, { 'PRD.md': prd })
    const readme = ler(join(c.dir, 'LEIA-ME.md'))
    if (id === 'external') assert.doesNotMatch(readme, /respostas-grill-me\.md/)
    else {
      assert.match(readme, /respostas-grill-me\.md/)
      assert.match(readme, /permission|authorization/i)
      assert.match(readme, /permissão|autorização/i)
    }
    assert.ok(!readme.includes(privateNote))
    assert.equal(ler(join(c.dir, 'PRD.md')), prd)
    assert.equal(ler(c.spec), spec)
    assert.equal(ler(source), privateNote)
    assert.equal(existsSync(join(c.dir, 'respostas-grill-me.md')), false)
  }
  const c = contexto(cwd, 'interview')
  salvarNovo(c, plan, 'Approved specification', undefined, {
    'PRD.md': link,
    'respostas-grill-me.md': 'Selected interview',
  })
  assert.doesNotMatch(ler(join(c.dir, 'LEIA-ME.md')), /respostas-grill-me\.md/)
  assert.equal(ler(join(c.dir, 'respostas-grill-me.md')), 'Selected interview')
})

test('Git path queries preserve repository identity, branch and per-worktree locks', (t) => {
  const { cwd } = preflight(t)
  const ctx = environment(cwd)
  const mainTree = checkTree(ctx, cwd, 'rehearsal')
  const { cwd: foreign } = preflight(t)
  assert.throws(() => checkTree(ctx, foreign, 'rehearsal'), /Worktree divergente/)
  const names = ['Cópia local', ...(process.platform === 'win32' ? [] : ['Line\nbreak'])]
  for (const [i, name] of names.entries()) {
    const copy = join(cwd, '..', name)
    const branch = 'verify-' + i
    git(cwd, 'worktree', 'add', '-q', '-b', branch, copy)
    assert.equal(checkTree(ctx, copy, branch).head, mainTree.head)
    assert.throws(() => checkTree(ctx, copy, 'rehearsal'), /Branch diferente/)
    writeFileSync(join(git(copy, 'rev-parse', '--absolute-git-dir'), 'index.lock'), '')
    assert.throws(() => checkTree(ctx, copy, branch), /index.lock/)
    assert.equal(checkTree(ctx, cwd, 'rehearsal').head, mainTree.head)
  }
})

test('A first-time user can start from an interview in the extracted kit without signing in', async (t) => {
  const { cwd } = preflight(t)
  const kit = join(temp(t), 'Factory portátil')
  extractPreview(join(import.meta.dirname, '..'), kit)
  const { entrada } = await import(pathToFileURL(join(kit, 'motor/lib/doctor/entrada.mjs')).href)
  const interview = '# First use\nKeep the selected filter after reloading the project.'
  writeFileSync(join(cwd, 'respostas-grill-me.md'), interview)
  const start = entrada(cwd)
  assert.equal(start.origem.tipo, 'ENTREVISTA')
  assert.equal(start.spec, interview)
  assert.equal(existsSync(join(cwd, '.factory')), false)
  const folder = join(cwd, '.factory/sprint-06/execucao')
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, 's06-auto.jsonl'), '{}\n')
  assert.equal(entrada(cwd), undefined)
})

for (const reporter of ['spec', 'tap']) {
  test('Node ' + reporter + ' · a skipped or pending criterion cannot approve a delivery', (t) => {
    const cwd = temp(t)
    const command = ['node', '--test', '--test-reporter', reporter, 'lume.mjs']
    writeFileSync(join(cwd, 'lume.mjs'), `import test from 'node:test'
test('PROVA-LISTAR', () => {})
test.skip('PROVA-CANCELAR', () => {})
test.todo('PROVA-RESERVAR', () => {})
`)
    for (const pending of ['PROVA-CANCELAR', 'PROVA-RESERVAR']) {
      assert.throws(() => prova(cwd, 'criterio-1', command, pending),
        (error) => error.prova?.codigo === 0 && error.prova.resultado === 'FAIL' && /SKIP|TODO/.test(error.message))
    }
    assert.equal(prova(cwd, 'criterio-1', command, 'PROVA-LISTAR').resultado, 'PASS')
    assert.equal(prova(cwd, 'suite', command).resultado, 'PASS')
  })

  test('Node ' + reporter + ' · zero passing tests cannot stand in for GREEN or smoke', (t) => {
    const cwd = temp(t)
    const command = ['node', '--test', '--test-reporter', reporter, 'lume.mjs']
    writeFileSync(join(cwd, 'lume.mjs'), `import test from 'node:test'
test.skip('cancelamento', () => {})
test.todo('reserva', () => {})
`)
    for (const phase of ['GREEN', 'smoke']) {
      assert.throws(() => prova(cwd, phase, command),
        (error) => error.prova?.codigo === 0 && error.prova.resultado === 'FAIL')
    }
  })
}

for (const reporter of ['spec', 'tap']) {
  test('Node ' + reporter + ' · require the matching test in a mixed run, including reasons and nested suites', (t) => {
    const cwd = temp(t)
    const command = ['node', '--test', '--test-reporter', reporter, 'lume.mjs']
    writeFileSync(join(cwd, 'lume.mjs'), `import {test,describe} from 'node:test'
describe('AC-AGENDA', () => test.skip('sem dados', () => {}))
test('AC-CANCELAR', t => t.skip('sem serviço'))
test('AC-RESERVAR', t => t.todo('pendente'))
test('AC-1', () => console.log('# pass 0'))
test.skip('AC-10', () => {})
test('AC-20 exibe # TODO no título', () => {})
`)
    for (const name of ['AC-AGENDA', 'AC-CANCELAR', 'AC-RESERVAR', 'AC-10', 'AC-2']) {
      assert.throws(() => prova(cwd, 'criterio-1', command, name),
        (error) => error.prova?.codigo === 0 && error.prova.resultado === 'FAIL')
    }
    for (const name of ['AC-1', 'AC-20']) {
      assert.equal(prova(cwd, 'criterio-1', command, name).resultado, 'PASS')
    }
    const summary = prova(cwd, 'smoke', command).observado
    assert.match(summary, /AC-20/)
    assert.doesNotMatch(summary, /AC-AGENDA|AC-CANCELAR|AC-RESERVAR|AC-10/)
  })
}
