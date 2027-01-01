import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { unzipSync } from 'fflate'
import { buildPreview } from './preview.mts'

const root = resolve(import.meta.dirname, '..')
const shell = process.platform === 'win32' ? 'pwsh' : 'bash'
let stage = 'Gere o ZIP desta revisão com npm run preview.'

function check(temp, archive, version) {
  stage = 'Não foi possível extrair a prévia portátil.'
  const install = join(temp, 'Prévia portátil')
  for (const [name, bytes] of Object.entries(unzipSync(archive))) {
    const file = join(install, name)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, bytes, { flag: 'wx' })
  }
  stage = 'A versão do motor extraído difere de package.json.'
  assert.equal(JSON.parse(readFileSync(join(install, 'motor/package.json'), 'utf8')).version, version)

  const env = {
    PATH: process.env.PATH,
    PATHEXT: process.env.PATHEXT,
    SystemRoot: process.env.SystemRoot,
    HOME: temp,
    USERPROFILE: temp,
    APPDATA: temp,
    LOCALAPPDATA: temp,
    TEMP: temp,
    TMP: temp,
    TMPDIR: temp,
    GIT_CONFIG_GLOBAL: join(temp, 'empty-config'),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_TERMINAL_PROMPT: '0',
    POWERSHELL_TELEMETRY_OPTOUT: '1',
    POWERSHELL_UPDATECHECK: 'Off',
    FACTORY_LANG: 'en',
    FACTORY_MOTION: '0',
    FACTORY_SOUND: '0',
  }
  function run(entry, ...args) {
    const result = spawnSync(process.execPath, [join(install, entry), ...args], {
      cwd: temp,
      env,
      encoding: 'utf8',
      windowsHide: true,
      timeout: 120000,
    })
    assert.equal(result.status, 0)
    return result.stdout.trim()
  }

  stage = 'Confira a versão da CLI extraída.'
  assert.equal(run('factory.mjs', '--version'), version)
  stage = `Confira o lançador portátil em ${shell}.`
  assert.equal(run('factory.mjs', '--shell', shell, '--version'), version)
  console.log(`✓ ZIP portátil ${version} · ${process.platform} · Node ${process.version} · ${shell}`)

  stage = 'Falha no diagnóstico do projeto temporário.'
  const report = run('verificar.mts')
  assert.match(report, /Cancelamento confirmado/)
  assert.match(report, /Exclusão local confirmada/)
  assert.match(report, /Pausa manual preservada/)
  if (process.platform === 'win32') assert.match(report, /Lançador do Windows confirmado/)
  console.log('✓ Cancelamento, preparo e pausa manual com projeto fictício.')

  stage = 'Falha na demonstração offline da CLI extraída.'
  assert.match(run('factory.mjs', '--shell', shell, '--demo'), /Demo complete\./)
  console.log('✓ Demonstração offline concluída com Git e testes locais.')
}

try {
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const archive = readFileSync(join(root, 'dist', 'Agentic-Software-Factory-Preview.zip'))
  // Verify the deterministic allowlisted build before extracting the actual artifact from dist.
  assert.ok(archive.equals(buildPreview(root)))
  stage = 'Confira se é possível criar uma pasta temporária.'
  const temp = mkdtempSync(join(realpathSync.native(tmpdir()), 'factory-'))
  try {
    check(temp, archive, version)
    stage = 'Não foi possível remover a pasta temporária.'
  } finally {
    rmSync(temp, { recursive: true, force: true, maxRetries: 3 })
  }
} catch {
  console.error('Verificação portátil interrompida. ' + stage)
  process.exitCode = 1
}
