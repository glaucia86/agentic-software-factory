// Install the original stable tree as data. No network requests or permanent profile.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { unzipSync } from 'fflate'
import { conferirPacote, instalarCanal } from '../canal/instalar.mjs'
import base from '../motor/lib/iniciar.cjs'
import { instalar } from '../motor/lib/instalar.mjs'
import { lerCanal } from '../motor/lib/distribuicao/canal.mjs'

const stable = 'a0a83860ec8519d2cb387dd8852f25b2bc46b931'
const home = mkdtempSync(join(realpathSync.native(tmpdir()), 'factory-upgrade-'))
try {
  const bundle = join(home, 'old')
  const bytes = execFileSync('git', ['archive', '--format=zip', stable, 'motor', 'canal'], {
    maxBuffer: 32 * 1024 * 1024,
  })
  for (const [name, data] of Object.entries(unzipSync(bytes))) {
    if (name.endsWith('/')) continue
    assert.match(name, /^(motor|canal)\/(?:[\w .-]+\/)*[\w .-]+$/)
    assert.ok(!name.split('/').includes('..'))
    mkdirSync(dirname(join(bundle, name)), { recursive: true })
    writeFileSync(join(bundle, name), data, { flag: 'wx' })
  }
  assert.equal(conferirPacote(bundle).versao, '0.4.0')
  const { versao } = conferirPacote()
  const app = join(home, '.agentic-factory', 'app')
  const old = readFileSync(join(bundle, 'canal', 'github.cjs'))
  const current = readFileSync(join(import.meta.dirname, '../canal/github.cjs'))
  instalar(join(bundle, 'motor'), home)
  const previous = base.ponteiro(app).id
  base.gravar(app, 'github.cjs', old)
  const channel = { ...lerCanal(app), ativo: false }
  base.gravar(app, 'canal.json', JSON.stringify(channel))
  assert.equal(instalarCanal(home).github, false)
  assert.equal(base.ponteiro(app).anterior, previous)
  assert.deepEqual(base.ler(app, 'github-040.cjs'), old)
  assert.deepEqual(base.ler(app, 'github.cjs'), current)
  assert.deepEqual(lerCanal(app), channel)
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    HOME: home,
    USERPROFILE: home,
    TEMP: home,
    TMP: home,
    TMPDIR: home,
  }
  const launch = (arg) =>
    execFileSync(process.execPath, [join(app, 'iniciar.cjs'), arg], {
      env,
      cwd: home,
      encoding: 'utf8',
      timeout: 30000,
    }).trim()
  assert.equal(launch('--verificar'), 'Versão conferida · ' + versao)
  launch('--voltar')
  assert.equal(base.ponteiro(app).id, previous)
  assert.equal(launch('--verificar'), 'Versão conferida · 0.4.0')
  assert.deepEqual(lerCanal(app), channel)
  console.log('✓ 0.4.0 → ' + versao + ' → 0.4.0 · canal preservado')
} finally {
  rmSync(home, { recursive: true, force: true, maxRetries: 3 })
}
