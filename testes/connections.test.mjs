import test from 'node:test'
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  readFileSync,
  symlinkSync,
  existsSync,
} from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { tmpdir } from 'node:os'
import {
  projectStore,
  authorize,
  fixedEndpoint,
  configureProvider,
  changeAccess,
  viewPolicy,
  pinCodex,
  authorizeDelivery,
} from '../motor/lib/connections.mjs'

function sandbox(t) {
  const dir = mkdtempSync(join(tmpdir(), 'factory-private-'))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  const home = join(dir, 'home')
  mkdirSync(home)
  const clone = (name) => {
    const r = join(dir, name)
    mkdirSync(join(r, '.git'), { recursive: true })
    return r
  }
  const a = clone('A'),
    b = clone('B')
  return { home, a, b, s: projectStore(a, home) }
}
const api = {
  id: 'private',
  model: 'alpha',
  endpoint: 'https://team.example.org/v1/chat/completions',
  auth: 'none',
}
const codex = { id: 'codex', model: 'model-1', identity: 'a'.repeat(64), scope: 'both' }
test('New clones deny every remote, including GitHub. Revocation invalidates a pending request.', (t) => {
  const { s, home, b } = sandbox(t)
  assert.throws(() => authorize(s.read(), 'plan'))
  assert.throws(() => authorizeDelivery(s.read(), 'org/code', 'pr'))
  assert.equal(existsSync(s.file), false)
  const draft = s.read()
  const p = s.update(draft.revision, (x) => configureProvider(x, api))
  assert.equal(authorize(p, 'plan').id, 'private')
  assert.throws(() => authorize(p, 'afk'))
  assert.equal(projectStore(b, home).read().mode, 'local')
  assert.throws(() => s.update(draft.revision, (x) => changeAccess(x, 'local')))
  const q = s.update(p.revision, (x) => changeAccess(x, 'revoke', 'private'))
  assert.equal(q.providers.length, 0)
  assert.throws(() => authorize(q, 'plan'))
  assert.equal(readFileSync(s.file, 'utf8').includes(home), false)
})
test('No credential fields, alternate API path, redirected store or malformed consent accepted', (t) => {
  const { s, home, b } = sandbox(t)
  for (const endpoint of [
    'http://example.org/v1/chat/completions',
    'https://u:p@example.org/v1/chat/completions',
    'https://example.org/chat?token=a',
    'https://example.org/v1/chat/completions#fragment',
  ])
    assert.throws(() => configureProvider(s.read(), { ...api, endpoint }))
  assert.throws(() => configureProvider(s.read(), { ...api, secret: 'sentinel' }))
  assert.throws(() => configureProvider(s.read(), { ...api, id: 'claude' }))
  assert.equal(fixedEndpoint('claude'), 'https://api.anthropic.com/v1/messages')
  const p = s.update('0', (x) => configureProvider(x, codex))
  assert.doesNotMatch(JSON.stringify(viewPolicy(p)), /aaaaaa/)
  writeFileSync(s.file, '{}')
  assert.throws(() => s.read())
  const other = projectStore(b, home)
  symlinkSync(b, other.dir, process.platform === 'win32' ? 'junction' : 'dir')
  assert.throws(() => other.update('0', (x) => configureProvider(x, codex)))
})
test('Account and model stay bound, activating local blocks cloud independently of GitHub', (t) => {
  const { s } = sandbox(t)
  const account = { type: 'chatgpt', email: 'nobody@example.org' }
  const probe = { model_provider: 'openai', model: 'model-1' }
  const id = pinCodex(account, probe)
  const p = s.update('0', (x) => configureProvider(x, { ...codex, identity: id }))
  assert.equal(authorize(p, 'afk').id, 'codex')
  assert.notEqual(pinCodex({ ...account, email: 'other@example.org' }, probe), id)
  assert.throws(() => pinCodex(account, { ...probe, model_provider: 'other' }))
  const local = changeAccess(
    { ...p, github: { repo: 'org/name', level: 'pr', binding: 'b'.repeat(64) } },
    'local',
  )
  assert.throws(() => authorize(local, 'afk'))
  assert.throws(() => authorize(local, 'plan'))
  assert.throws(() => authorizeDelivery(local, 'org/name', 'merge'))
  assert.throws(() => authorizeDelivery(local, 'other/name', 'pr'))
  assert.equal(authorizeDelivery(local, 'org/name', 'pr').level, 'pr')
})

import { realpathSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { localStamp } from '../motor/lib/connections.mjs'
import { Codex } from '../motor/lib/codex.mjs'
import { servir } from '../motor/lib/dashboard.mjs'
import { connectionMenu } from '../motor/lib/doctor/connections.mjs'
import { planWithProvider, modelRequest, isolatedArgs } from '../motor/lib/provider-access.mjs'

test('Planning fails closed before starting a client. Codex verifies scope and account again before a turn', async (t) => {
  const { s, a } = sandbox(t)
  const client = new Codex(a)
  await assert.rejects(client.conectar(), /No approved provider/)
  assert.equal(client.p, undefined)
  const p = s.update('0', (x) => configureProvider(x, { ...codex, scope: 'plan' }))
  client.store = s
  client.revision = p.revision
  await assert.rejects(client.verify(), /AFK/)
  client.options.purpose = 'plan'
  client.identidade = async () => ({ identity: 'b'.repeat(64) })
  await assert.rejects(client.verify(), /account changed/)
  client.identidade = async () => ({ identity: codex.identity })
  assert.equal((await client.verify()).model, codex.model)
  await assert.rejects(client.nova({ cwd: a, escrita: true }), /No AFK/)
  await assert.rejects(client.nova({ cwd: a, modelo: 'other' }), /Model not authorized/)
  s.update(p.revision, (x) => changeAccess(x, 'local'))
  await assert.rejects(client.verify(), /Authorization changed/)
})

test('Only the approved planning endpoint receives the minimal input. Never retry, redirect or accept a stale result', async (t) => {
  const { s } = sandbox(t)
  let calls = 0
  const send = async (url, init) => {
    calls++
    assert.equal(url, api.endpoint)
    assert.equal(init.redirect, 'error')
    assert.equal(init.cache, 'no-store')
    assert.equal(init.credentials, 'omit')
    assert.equal(init.headers.Authorization, undefined)
    assert.deepEqual(Object.keys(JSON.parse(init.body)), ['model', 'messages'])
    assert.equal(init.body.includes(s.dir), false)
    return Response.json({ choices: [{ message: { content: '{"markdown":"ok"}' } }] })
  }
  const plan = (p, fn = send, prompt = 'Test data') => planWithProvider(s, p.revision, prompt, {}, fn)
  await assert.rejects(plan(s.read()))
  const p = s.update('0', (x) => configureProvider(x, api))
  await assert.rejects(plan(p, send, 'api_key = imaginary_value'))
  assert.equal(calls, 0)
  assert.deepEqual(await plan(p), { markdown: 'ok' })
  assert.equal(s.last().provider, 'private')
  assert.equal(s.last().purpose, 'plan')
  assert.ok(s.last().bytes > 0)
  assert.doesNotMatch(
    readFileSync(join(s.dir, 'last-request.json'), 'utf8'),
    /Test data|example.org|markdown|alpha/,
  )
  assert.equal(calls, 1)
  for (const response of [
    new Response('invalid'),
    Response.redirect('https://example.org'),
    new Response('never print me', { status: 503 }),
    new Response('x'.repeat(1048577)),
  ]) {
    await assert.rejects(
      plan(p, async () => {
        calls++
        return response
      }),
      /No fallback/,
    )
  }
  assert.equal(calls, 5)
  await assert.rejects(
    plan(p, async (...args) => {
      s.update(p.revision, (x) => changeAccess(x, 'local'))
      return send(...args)
    }),
  )
  await assert.rejects(plan(p))
  assert.equal(calls, 6)
})
test('Dedicated API keys are confined to headers. No shared subscription credentials are required', () => {
  for (const id of ['private', 'free', 'claude', 'opencode']) {
    const descriptor = {
      ...api,
      id,
      auth: 'vault',
      ref: randomUUID(),
      endpoint: fixedEndpoint(id) || api.endpoint,
    }
    const req = modelRequest(descriptor, 'sample', 'fictional-value')
    assert.equal(req.body.includes('fictional-value'), false)
    assert.equal(req.headers['x-api-key'], id === 'claude' ? 'fictional-value' : undefined)
    assert.equal(req.headers.Authorization, id === 'claude' ? undefined : 'Bearer fictional-value')
    assert.throws(() => modelRequest(descriptor, 'sample', ''))
  }
  assert.throws(() => modelRequest(api, 'sample', 'unexpected-key'))
})
test('Local inference is pinned to the local Docker engine, immutable image and a single read-only model', (t) => {
  const { home, a } = sandbox(t)
  const path = join(home, 'model.gguf')
  writeFileSync(path, 'fixture')
  const file = realpathSync.native(path)
  const v = {
    id: 'local',
    file,
    stamp: localStamp(file),
    image: 'sha256:' + 'f'.repeat(64),
    model: 'model.gguf',
  }
  const opts = isolatedArgs(v)
  for (const opt of [
    '--pull=never',
    '--network=none',
    '--read-only',
    '--cap-drop=ALL',
    '--security-opt=no-new-privileges',
    v.image,
  ])
    assert.ok(opts.includes(opt))
  assert.equal(opts.filter((x) => x === '--mount').length, 1)
  assert.ok(opts.includes('type=bind,src=' + file + ',dst=/model.gguf,readonly'))
  assert.equal(opts.join(' ').includes(a), false)
  writeFileSync(file, 'a replacement')
  assert.throws(() => isolatedArgs(v))
})
test('CLI consent, cancellation, scoped grants and revocation use the same clone policy in both languages', async (t) => {
  const { s, a } = sandbox(t)
  const lines = []
  const menu = async (language, steps, inputs = []) => {
    await connectionMenu(a, {
      language,
      store: s,
      write: (line) => lines.push(line),
      key: async () => steps.shift() ?? '',
      input: async () => inputs.shift(),
      codex: async () => ({ identity: codex.identity, label: 'n•••@example.org' }),
      github: async () => ({
        repo: 'demo/aurora',
        account: 'nobody',
        visibility: 'private',
        binding: 'c'.repeat(64),
      }),
    })
    assert.deepEqual(steps, [])
  }
  await menu('pt-BR', ['2', 'V', '2', ''], [codex.model])
  assert.equal(existsSync(s.file), false)
  await menu('en', ['2', 'V', '1', 'S', '7', 'V', '1', 'S'], [codex.model])
  assert.equal(authorize(s.read(), 'plan').id, 'codex')
  assert.throws(() => authorize(s.read(), 'afk'))
  assert.equal(s.read().github.level, 'pr')
  await menu('pt-BR', ['5', '2', 'S'], [api.endpoint, api.model])
  assert.equal(s.read().selected, 'private')
  await menu('en', ['8', '2', 'R', 'S', '7', 'R', 'S'])
  assert.equal(s.read().mode, 'local')
  assert.equal(s.read().providers.length, 1)
  assert.equal(s.read().github, null)
  assert.match(lines.join(' '), /Conexões e privacidade/)
  assert.match(lines.join(' '), /Connections & privacy/)
  assert.doesNotMatch(lines.join(' '), /aaaaaaa|ccccccc/)
})
test('Local dashboard requires a live session, same origin and revision. It cannot create grants, collect secrets or widen GitHub access', async (t) => {
  const { s } = sandbox(t)
  const policy = s.update('0', (x) =>
    configureProvider(
      { ...x, github: { repo: 'test/board', level: 'merge', binding: 'c'.repeat(64) } },
      codex,
    ),
  )
  const app = await servir({}, async () => ({}), s)
  t.after(() => app.fechar())
  const { origin, hash } = new URL(app.url)
  const headers = { 'X-Fabrica': hash.slice(1), 'Content-Type': 'application/json', Origin: origin }
  const get = async (h = headers) => fetch(origin + '/connections', { headers: h })
  const post = (data, h = headers, path = '/connections') =>
    fetch(origin + path, { method: 'POST', headers: h, body: JSON.stringify(data) })
  assert.equal((await get({})).status, 403)
  const first = await (await get()).json()
  assert.deepEqual(first, viewPolicy(policy))
  assert.doesNotMatch(JSON.stringify(first), /aaaaaa|cccccc|identity|binding|ref|endpoint/)
  const change = { revision: first.revision, action: 'local' }
  for (const h of [
    { ...headers, Origin: 'https://example.org' },
    { ...headers, Origin: '' },
    { ...headers, 'X-Fabrica': 'other' },
    { ...headers, 'Content-Type': 'text/plain' },
  ])
    assert.equal((await post(change, h)).status, 403)
  assert.equal((await post(change, headers, '/dados')).status, 403)
  assert.equal((await post({ ...change, extra: 'a'.repeat(513) })).status, 413)
  for (const extra of [
    { secret: 'not-allowed' },
    { action: 'grant', id: 'claude' },
    { action: 'select', id: 'claude' },
    { action: 'merge' },
    { action: 'revoke' },
  ])
    assert.equal((await post({ ...change, ...extra })).status, 400)
  assert.equal(s.read().revision, first.revision)
  assert.equal((await post(change)).status, 200)
  assert.equal((await post(change)).status, 409)
  assert.equal(s.read().mode, 'local')
  const allowed = async (action, id) => {
    const res = await post({ action, id, revision: s.read().revision })
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), viewPolicy(s.read()))
  }
  await allowed('select', 'codex')
  await allowed('limit')
  assert.throws(() => authorizeDelivery(s.read(), 'test/board', 'merge'))
  await allowed('disconnect')
  await allowed('revoke', 'codex')
  assert.throws(() => authorize(s.read(), 'plan'))
  app.finalizar()
  assert.equal((await post({ ...change, revision: s.read().revision })).status, 403)
})

import { spawnSync } from 'node:child_process'
import {
  vault,
  removeAccessKey,
  protectWindowsEntry,
  windowsVaultHost,
} from '../motor/lib/provider-access.mjs'
test('A provider grant does not authorize MCP servers enabled in the Codex profile', () => {
  const account = { type: 'chatgpt', email: 'sample@example.org' }
  for (const name of ['mcp_servers', 'mcpServers']) {
    assert.throws(() => pinCodex(account, { [name]: { test: {} } }), { code: 'MCP_ACTIVE' })
    assert.throws(() => pinCodex(account, { [name]: { test: { enabled: true } } }), {
      code: 'MCP_ACTIVE',
    })
    assert.equal(pinCodex(account, { [name]: { test: { enabled: false } } }), pinCodex(account, {}))
  }
})

test('A clone without a model sends zero requests, including after importing checkout files', async (t) => {
  const { s, b, home } = sandbox(t)
  s.update('0', (p) => configureProvider(p, api))
  writeFileSync(join(b, 'policy.json'), readFileSync(s.file))
  const other = projectStore(b, home)
  let sent = 0
  await assert.rejects(
    planWithProvider(other, '0', 'synthetic', {}, async () => {
      sent++
      throw Error()
    }),
  )
  assert.equal(sent, 0)
  assert.equal(existsSync(other.file), false)
})
import { fileURLToPath } from 'node:url'
test('The standalone CLI is read only in a non-interactive session', (t) => {
  const { a, home } = sandbox(t)
  const path = fileURLToPath(new URL('../factory.mjs', import.meta.url))
  const env = { ...process.env, FACTORY_LANG: 'en', HOME: home, USERPROFILE: home }
  assert.equal(spawnSync('git', ['init', '-q', '-b', 'sample'], { cwd: a, env }).status, 0)
  const r = spawnSync(process.execPath, [path, '--connections'], {
    cwd: a,
    input: '2\nV\n',
    encoding: 'utf8',
    env,
  })
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /On device · No model/)
  assert.doesNotMatch(r.stdout, /codex login/)
  assert.equal(existsSync(projectStore(a, home).file), false)
})
if (process.platform === 'win32')
  test('Windows DPAPI round trip with ephemeral synthetic data and key removal', (t) => {
    const { s } = sandbox(t)
    const v = { ...api, auth: 'vault', ref: randomUUID() }
    s.prepare()
    const entry = join(s.dir, v.ref + '.dpapi')
    const synthetic = 'synthetic-windows-vault-example'
    const { program: powershell, env } = windowsVaultHost(entry)
    assert.equal(env.PSModulePath, join(dirname(powershell), 'Modules'))
    const script =
      "$ErrorActionPreference='Stop';try{" +
      "[Console]::Error.WriteLine('starting fixture');" +
      "$v=ConvertTo-SecureString -String 'synthetic-windows-vault-example' -AsPlainText -Force;" +
      "[Console]::Error.WriteLine('protecting fixture');" +
      protectWindowsEntry +
      ";[Console]::Error.WriteLine('fixture protected')" +
      "}catch{[Console]::Error.WriteLine($_.Exception.GetType().Name+' '+$_.FullyQualifiedErrorId);exit 18}"
    const encrypted = spawnSync(
      powershell,
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', script],
      { cwd: s.dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 45000 },
    )
    assert.equal(
      encrypted.status,
      0,
      [basename(powershell), encrypted.error?.code, encrypted.stderr?.slice(0, 512)].join(' '),
    )
    assert.equal(encrypted.stdout, '')
    const ciphertext = readFileSync(entry, 'ascii')
    assert.ok(!ciphertext.includes(synthetic) && ciphertext.length > 64)
    assert.match(ciphertext, /^01000000d08c9ddf/i)
    const p = s.update('0', (x) => configureProvider(x, v))
    assert.equal(vault(s, v, 'read') === synthetic, true)
    assert.equal(readFileSync(s.file, 'utf8').includes(synthetic), false)
    assert.equal(JSON.stringify(viewPolicy(p)).includes(v.ref), false)
    s.update(p.revision, (x) => changeAccess(x, 'revoke', 'private'))
    removeAccessKey(s, v)
    assert.equal(existsSync(entry), false)
    assert.throws(() => vault(s, v, 'read'))
  })
