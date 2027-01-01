import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { unzipSync } from 'fflate'
import { buildPreview, extractPreview } from '../tools/preview.mts'
import { createSession } from '../motor/lib/doctor/session.mjs'
import channel from '../canal/github.cjs'

const root = resolve(import.meta.dirname, '..')
const launcher = 'Agentic Software Factory.cmd'

test('the preview launcher accepts one quoted project directory and preserves the CLI exit status', () => {
  const script = Buffer.from(unzipSync(buildPreview(root))[launcher]).toString('utf8')
  assert.ok(script.includes('node.exe "%~dp0factory.mjs" "%~1"\r\nset "rc=%errorlevel%"'))
  assert.ok(script.endsWith('exit /b %rc%\r\n'))
  assert.doesNotMatch(script, /%\*|\b(?:instalar|github|afk)\b/i)
})

test('the dashboard probe reads the portable monitor with and without a live Git diff', async () => {
  const { runSoak } = await import('../tools/soak.mts')
  const report = await runSoak(4, 0)
  assert.equal(report.idle.samples, 2)
  assert.equal(report.active.samples, 2)
  for (const phase of [report.idle, report.active]) {
    assert.ok(phase.medianMs > 0 && phase.p95Ms >= phase.medianMs && phase.maxMs >= phase.p95Ms)
  }
  assert.ok(report.rssMiB.firstMedian > 0 && report.rssMiB.lastMedian <= report.rssMiB.max)
  assert.ok(report.heapMiB.lastMedian > 0)
  assert.doesNotMatch(JSON.stringify(report), /127\.0\.0\.1|X-Fabrica|\.factory|[a-f0-9]{56}/i)
})

test('a canceled measurement creates no project and an invalid duration cannot start the monitor', async () => {
  const { runSoak } = await import('../tools/soak.mts')
  await assert.rejects(runSoak(4, 0, AbortSignal.abort()), { name: 'AbortError' })
  for (const [count, interval] of [
    [3, 1],
    [48001, 1],
    [4, -1],
    [4, NaN],
  ]) {
    await assert.rejects(runSoak(count, interval), /Parâmetros/)
  }
})

test('private preview uses an explicit allowlist and starts without the original account or private adapter', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'factory preview '))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  const zip = buildPreview(root)
  assert.deepEqual(
    createHash('sha256').update(zip).digest('hex'),
    createHash('sha256').update(buildPreview(root)).digest('hex'),
  )
  const content = unzipSync(zip)
  const updater = readFileSync(join(root, 'canal/github.cjs'), 'utf8')
  const ids = [
    channel.inicio,
    channel.repo.split('/')[0],
    updater.match(/owner\?\.id === (\d+)/)[1],
    ...[...updater.matchAll(/const (?:repo|id|dona|owner) = '?([^'\n]+)/g)].map((m) => m[1]),
  ]
  const required = [
    'factory.sh',
    'factory.mjs',
    'factory.ps1',
    'motor/lib/doctor/themes.mjs',
    'motor/lib/doctor/locale.mjs',
    'motor/fabrica.mjs',
    'motor/lib/destino.mjs',
    'motor/lib/doctor/assistente.mjs',
    'motor/lib/doctor/guide-view.mjs',
    'motor/lib/doctor/companion.mjs',
    'motor/lib/doctor/appearance.mjs',
    'motor/ui/painel.html',
    launcher,
    'Verificar Windows.cmd',
    'verificar.mts',
  ]
  for (const name of required) assert.ok(content[name], name)
  for (const [path, bytes] of Object.entries(content)) {
    assert.doesNotMatch(
      path,
      /(?:^|\/)(?:\.\.?|\.git|\.factory|projects|canal|distribuicao|node_modules|runs|tests)(?:\/|$)|\.cjs$|pedido-|handoff-session|\.jsonl$|\\|:/i,
    )
    const text = Buffer.from(bytes).toString('utf8')
    for (const id of ids) assert.equal(text.includes(id), false, 'Private channel metadata in ' + path)
    const file = join(temp, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, bytes)
  }
  const app = join(temp, 'motor')
  const env = {
    HOME: temp,
    USERPROFILE: temp,
    Path: process.env.Path,
    PATH: process.env.PATH,
    SYSTEMROOT: process.env.SYSTEMROOT,
  }
  const invoke = (args) => execFileSync(process.execPath, args, { cwd: app, encoding: 'utf8', env })
  assert.equal(
    invoke(['fabrica.mjs', '--version']).trim(),
    JSON.parse(readFileSync(join(root, 'package.json'))).version,
  )
  assert.equal(
    invoke([
      '--input-type=module',
      '-e',
      `
    import {assistente} from './lib/doctor/assistente.mjs'
    import {getLauncher} from './lib/doctor/installation.mjs'
    import {vincularV5} from './compat/v5.mjs'
    import assert from 'node:assert/strict'
    assert.equal(await getLauncher(),undefined)
    assert.equal(typeof assistente,'function')
    assert.throws(()=>vincularV5(),/controlador privado/)
  `,
    ]),
    '',
  )
})
test('the extracted diagnostic checks cancellation, preparation and manual pause in isolation', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'Factory & Ação '))
  t.after(() => rmSync(temp, { force: true, recursive: true, maxRetries: 3 }))
  const bin = join(temp, 'Prévia portátil')
  extractPreview(root, bin)
  const windows = process.platform === 'win32'
  const command = windows ? join(process.env.SystemRoot, 'System32', 'cmd.exe') : process.execPath
  const args = windows
    ? ['/d', '/v:off', '/s', '/c', '""%FACTORY_CHECK%""']
    : [join(bin, 'verificar.mts')]
  const output = execFileSync(command, args, {
    windowsVerbatimArguments: windows,
    cwd: temp,
    env: {
      ...process.env,
      FACTORY_CHECK: join(bin, 'Verificar Windows.cmd'),
      GIT_DIR: join(temp, 'unrelated'),
      HOME: temp,
      USERPROFILE: temp,
      TEMP: temp,
      TMP: temp,
      TMPDIR: temp,
    },
    encoding: 'utf8',
    input: '\r\n',
    timeout: 60000,
  })
  assert.match(output, /Cancelamento confirmado/)
  assert.match(output, /Exclusão local confirmada/)
  assert.match(output, /Pausa manual preservada/)
  assert.match(output, windows ? /Lançador do Windows confirmado/ : /Lançador do Windows pendente/)
  assert.doesNotMatch(output, /127\.0\.0\.1|X-Fabrica|unrelated|Factory & Ação|[a-f0-9]{56}/i)
  assert.deepEqual(readdirSync(temp), ['Prévia portátil'])
})

test('a temporary path alias does not make the diagnostic look like a redirected profile', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'Factory alias '))
  t.after(() => rmSync(temp, { force: true, recursive: true, maxRetries: 3 }))
  const bin = join(temp, 'prévia')
  const target = join(temp, 'Pasta temporária')
  const alias = join(temp, 'TEMP~1')
  mkdirSync(target)
  symlinkSync(target, alias, process.platform === 'win32' ? 'junction' : 'dir')
  extractPreview(root, bin)
  const output = execFileSync(process.execPath, [join(bin, 'verificar.mts')], {
    cwd: temp,
    env: { ...process.env, USERPROFILE: temp, HOME: temp, TEMP: alias, TMP: alias, TMPDIR: alias },
    encoding: 'utf8',
    timeout: 60000,
  })
  assert.match(output, /Pausa manual preservada/)
  assert.deepEqual(readdirSync(target), [])
})

test('missing Git fails the diagnostic privately and removes only the synthetic folder', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'Factory sem Git '))
  t.after(() => rmSync(temp, { force: true, recursive: true, maxRetries: 3 }))
  const bin = join(temp, 'prévia')
  extractPreview(root, bin)
  const result = spawnSync(process.execPath, [join(bin, 'verificar.mts')], {
    cwd: temp,
    encoding: 'utf8',
    timeout: 15000,
    env: {
      PATH: temp,
      SystemRoot: process.env.SystemRoot,
      TMP: temp,
      TEMP: temp,
      TMPDIR: temp,
      HOME: temp,
      USERPROFILE: temp,
    },
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Confira se o Git/)
  assert.doesNotMatch(result.stderr + result.stdout, /Factory sem Git|Lançador do Windows confirmado/)
  assert.deepEqual(readdirSync(temp), ['prévia'])
})

test('the interactive wizard, planning and local execution reuse the viewer until explicit exit', async () => {
  let opens = 0,
    closes = 0,
    waits = 0
  const session = createSession(
    async () => {
      opens++
      return {
        url: 'local',
        conectado: () => true,
        fechar: async () => {
          closes++
        },
      }
    },
    async () => {
      waits++
    },
  )
  for (const mode of ['wizard', 'planning', 'execution']) {
    const view = await session.abrir({ id: '01', fonte: 'nativa', web: true, som: true })
    await view.fechar(mode === 'execution')
  }
  assert.deepEqual([opens, closes, waits], [1, 0, 1])
  await session.fechar()
  assert.equal(closes, 1)
})
