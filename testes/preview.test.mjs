import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { unzipSync } from 'fflate'
import { buildPreview } from '../tools/preview.mts'
import { createSession } from '../motor/lib/doctor/session.mjs'
import channel from '../canal/github.cjs'

const root = resolve(import.meta.dirname, '..')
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
    'motor/fabrica.mjs',
    'motor/lib/doctor/assistente.mjs',
    'motor/ui/painel.html',
    'Agentic Software Factory.cmd',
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
