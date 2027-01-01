import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { validar } from '../motor/lib/base.mjs'
import { entrada, produzir } from '../motor/lib/doctor/entrada.mjs'
import { doctor } from '../motor/lib/doctor/index.mjs'
import { planejar } from '../motor/lib/pedidos.mjs'

const cli = fileURLToPath(new URL('../motor/fabrica.mjs', import.meta.url))
const prd = '# Loja de teste\nPermita buscar itens pelo nome.\n'
const branch = 'feat/doctor-windows-041'
function project(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'factory-base-')))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const home = join(dir, 'home'),
    cwd = join(dir, 'loja')
  mkdirSync(home)
  mkdirSync(cwd)
  const env = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: join(home, 'empty'),
    GIT_OPTIONAL_LOCKS: '0',
    NO_COLOR: '1',
  }
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trimEnd()
  git('init', '-q', '-b', branch)
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    'commit',
    '--allow-empty',
    '-qm',
    'base',
  )
  const run = (lang, ...args) =>
    spawnSync(process.execPath, [cli, ...args], {
      cwd,
      env: { ...env, FACTORY_LANG: lang },
      encoding: 'utf8',
      timeout: 10000,
      input: '\n',
    })
  const exclude = join(cwd, '.git', 'info', 'exclude')
  const state = () => [
    git('rev-parse', 'HEAD'),
    git('branch', '--list'),
    git('worktree', 'list', '--porcelain'),
    git('status', '--porcelain'),
    existsSync(join(cwd, '.factory')),
    existsSync(exclude) ? readFileSync(exclude, 'utf8') : undefined,
  ]
  return { cwd, git, run, state }
}

test('Doctor identifies a reserved base before attaching a document or planning an untracked PRD', (t) => {
  const { cwd, run, state } = project(t)
  for (const source of [false, true]) {
    if (source) writeFileSync(join(cwd, 'PRD.md'), prd)
    const before = state()
    const result = run('pt-BR', 'doctor', '--json')
    const r = JSON.parse(result.stdout)
    assert.equal(r.codigo, 'BASE_INCOMPATIVEL')
    assert.equal(result.status, 2)
    assert.equal(r.status, 'BLOQUEADO')
    assert.ok(r.motivo.includes(branch))
    assert.match(r.proxima, /clone isolado.*ensaio-local.*mesmo commit/i)
    assert.equal(r.branch, branch)
    if (source) assert.throws(() => entrada(cwd), { codigo: 'BASE_INCOMPATIVEL' })
    else assert.equal(entrada(cwd), undefined)
    assert.deepEqual(state(), before)
  }
})
test('English diagnosis names the branch, preserves the PRD and proposes an isolated clone', (t) => {
  const { cwd, run, state } = project(t)
  writeFileSync(join(cwd, 'PRD.md'), prd)
  const before = state()
  const result = run('en', 'doctor')
  assert.equal(result.status, 2)
  assert.ok(result.stdout.includes(branch))
  assert.match(result.stdout.replace(/\s+/g, ' '), /isolated clone.*ensaio-local.*same commit/i)
  assert.deepEqual(state(), before)
  assert.equal(readFileSync(join(cwd, 'PRD.md'), 'utf8'), prd)
})
test('A tracked PRD is blocked in the project menu without enabling the planner', (t) => {
  const { cwd, git, state, run } = project(t)
  writeFileSync(join(cwd, 'PRD.md'), prd)
  git('add', 'PRD.md')
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'PRD')
  const before = state()
  const result = run('pt-BR', 'assistente', cwd)
  assert.ok(result.stdout.includes(branch), result.stderr)
  assert.match(result.stdout, /clone isolado/i)
  assert.doesNotMatch(
    result.stdout,
    /Gerar apenas o plano|Abrir painel e implementar|Carregar uma especificação/,
  )
  assert.deepEqual(state(), before)
})
test('A branch conflict takes precedence over choosing a product acceptance rule', (t) => {
  const { cwd, git, run, state } = project(t)
  mkdirSync(join(cwd, 'docs'))
  writeFileSync(join(cwd, 'PRD.md'), '# Entrega\nA entrega exige aceite humano.\n')
  writeFileSync(join(cwd, 'docs', 'spec.md'), '# Entrega\nA entrega permite aceite automático.\n')
  const before = state()
  assert.equal(JSON.parse(run('pt-BR', 'doctor', '--json').stdout).codigo, 'BASE_INCOMPATIVEL')
  assert.throws(() => entrada(cwd), { codigo: 'BASE_INCOMPATIVEL' })
  const menu = run('pt-BR', 'assistente', cwd)
  assert.ok(menu.stdout.includes(branch))
  assert.match(menu.stdout, /clone isolado/i)
  assert.doesNotMatch(menu.stdout, /Aceite do produto|Gerar apenas o plano|Abrir painel e implementar/)
  assert.deepEqual(state(), before)

  git('switch', '-qc', 'ensaio-local')
  const input = entrada(cwd)
  assert.equal(input.origem.aceite.PRD.modo, 'humano')
  assert.equal(input.origem.aceite.SPEC.modo, 'automatico')
  assert.equal(input.escolhaAceite, undefined)
  assert.equal(existsSync(join(cwd, '.factory')), false)
})
test('An operator-selected compatible branch on the same commit can plan the PRD', (t) => {
  const { cwd, git, run, state } = project(t)
  const head = git('rev-parse', 'HEAD')
  git('switch', '-qc', 'ensaio-local')
  writeFileSync(join(cwd, 'PRD.md'), prd)
  const before = state()
  const input = entrada(cwd)
  assert.equal(input.origem.head, head)
  assert.equal(input.origem.branch, 'ensaio-local')
  assert.equal(input.origem.tipo, 'PRD')
  assert.notEqual(JSON.parse(run('pt-BR', 'doctor', '--json').stdout).codigo, 'BASE_INCOMPATIVEL')
  assert.deepEqual(state(), before)
})
test('Planning prompts accept exactly the base names allowed by the plan validator', () => {
  const plan = JSON.parse(readFileSync(new URL('../motor/exemplo/plano.json', import.meta.url), 'utf8'))
  for (const base of [
    branch,
    'FACTORY-local/01',
    'Sprint/03',
    'topic+bad',
    'bad..name',
    'bad//name',
    'bad/',
  ]) {
    assert.throws(() => validar({ ...plan, base }), /base de origem/)
    assert.throws(() => planejar(prd, base), { codigo: 'BASE_INCOMPATIVEL' })
  }
  for (const base of ['ensaio-local', 'feature/work', 'fix/feat/task', 'sprint-01']) {
    assert.doesNotThrow(() => validar({ ...plan, base }))
    assert.doesNotThrow(() => planejar(prd, base))
  }
})
test('Work, active locks and manual pauses retain priority over branch guidance', (t) => {
  const { cwd, run, state } = project(t)
  const check = (code) => {
    const before = state()
    assert.equal(JSON.parse(run('pt-BR', 'doctor', '--json').stdout).codigo, code)
    assert.deepEqual(state(), before)
  }
  writeFileSync(join(cwd, 'PRD.md'), prd)
  writeFileSync(join(cwd, 'app.js'), '// local edit')
  check('TRABALHO_LOCAL')
  assert.throws(() => entrada(cwd), /trabalho fora da documentação/)
  mkdirSync(join(cwd, '.factory'))
  writeFileSync(join(cwd, '.factory', 'PAUSAR'), 'pause')
  check('PAUSA_MANUAL')
  writeFileSync(join(cwd, '.git', 'fabrica-afk.lock'), 'held')
  check('OCUPADO')
})

for (const [source, stage] of [
  ['spec.md', 'PRD'],
  ['spec.md', 'GRILL'],
  ['spec.md', 'PLANEJAR'],
  ['prd.md', 'SPEC'],
  ['respostas-grill-me.md', 'PRD'],
]) {
  test(`A manual pause at ${stage} blocks that request when starting from ${source}`, async (t) => {
    const { cwd, git } = project(t)
    git('switch', '-qc', 'ensaio')
    writeFileSync(join(cwd, source), prd)
    const pause = join(cwd, '.factory', 'PAUSAR')
    const onStage = (current) => {
      if (current === stage) writeFileSync(pause, 'manual')
    }
    const unexpected = () => assert.fail('A paused stage must not contact the provider')
    await assert.rejects(
      produzir(entrada(cwd), onStage, {
        cwd,
        soPlano: true,
        planejador: unexpected,
        documento: () => {
          if (existsSync(pause)) unexpected()
          return { markdown: prd, pendencias: [] }
        },
        pergunta: () => {
          if (existsSync(pause)) unexpected()
          return { pergunta: '', recomendacao: '', motivo: '' }
        },
        aprovar: () => true,
        entrevistar: unexpected,
        iniciar: unexpected,
      }),
      { codigo: 'PAUSA_MANUAL' },
    )
    assert.equal(readFileSync(pause, 'utf8'), 'manual')
    assert.equal(existsSync(join(cwd, '.factory', 'sprint-01', 'plano.json')), false)
  })
}

test('A paused saved plan takes priority over an incompatible branch before the first run', async (t) => {
  const { cwd, git, run, state } = project(t)
  git('switch', '-qc', 'ensaio')
  writeFileSync(join(cwd, 'spec.md'), prd)
  const plan = JSON.parse(readFileSync(new URL('../motor/exemplo/plano.json', import.meta.url), 'utf8'))
  await produzir(entrada(cwd), () => {}, {
    cwd,
    soPlano: true,
    planejador: () => ({ ...plan, base: 'ensaio' }),
    documento: () => ({ markdown: prd, pendencias: [] }),
    pergunta: () => ({ pergunta: '', recomendacao: '', motivo: '' }),
    aprovar: () => true,
    entrevistar: assert.fail,
    iniciar: assert.fail,
  })
  const execution = join(cwd, '.factory', 'sprint-01', 'execucao')
  const pause = join(execution, 'PAUSAR')
  writeFileSync(pause, 'manual')
  git('switch', '-qc', 'feat/ensaio')
  const before = state()
  assert.throws(() => entrada(cwd), { codigo: 'PAUSA_MANUAL' })
  const report = await doctor({ cwd })
  assert.equal(report.codigo, 'PAUSA_MANUAL')
  assert.equal(report.status, 'BLOQUEADO')
  assert.equal(report.decisao.modo, 'PAUSADA')
  const menu = run('en', 'assistente', cwd)
  assert.match(menu.stdout, /Manual pause in effect/)
  assert.doesNotMatch(menu.stdout, /isolated clone/)
  assert.deepEqual(state(), before)
  assert.equal(readFileSync(pause, 'utf8'), 'manual')
  assert.equal(existsSync(join(execution, 'estado.json')), false)
})
