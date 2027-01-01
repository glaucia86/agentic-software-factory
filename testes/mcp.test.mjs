import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Readable } from 'node:stream'
import { spawn } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { projectStore, configureProvider, changeAccess, viewPolicy } from '../motor/lib/connections.mjs'
import { createMcpManager, offerRead, takeRead } from '../motor/lib/mcp.mjs'
import { checkTarget } from '../motor/lib/mcp-policy.mjs'
import { dockerArgs, httpWire, stdioWire } from '../motor/lib/mcp-transport.mjs'
import { connectionMenu } from '../motor/lib/doctor/connections.mjs'
import { servir } from '../motor/lib/dashboard.mjs'

const local = { kind: 'docker', image: 'sha256:' + 'b'.repeat(64) }
const remote = { kind: 'https', url: 'https://issues.example.org/team/mcp' }
const model = {
  id: 'private',
  model: 'demo',
  endpoint: 'https://models.example.org/v1/chat/completions',
  auth: 'none',
}
const hello = {
  protocolVersion: '2025-06-18',
  capabilities: { tools: {} },
  serverInfo: { name: 'fixture', version: '1' },
}
const schema = {
  type: 'object',
  properties: { ticket: { type: 'string' }, extra: { type: 'object' } },
  required: ['ticket'],
}
const read = { name: 'tickets.get', inputSchema: schema, annotations: { readOnlyHint: true } }
const write = { name: 'tickets.comment', inputSchema: schema }
const args = { ticket: 'sample-27' }
function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'factory-mcp-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const home = join(dir, 'home')
  mkdirSync(home)
  const clone = (name) => {
    const project = join(dir, name)
    mkdirSync(join(project, '.git'), { recursive: true })
    return projectStore(project, home)
  }
  const store = clone('one'),
    other = clone('two')
  const state = {
    tools: [structuredClone(read), structuredClone(write)],
    version: '1',
    time: 1,
    log: [],
    opens: 0,
    closes: 0,
    calls: 0,
    keys: [],
    result: 'Ticket ready',
  }
  const options = {
    now: () => state.time,
    key(s, target, op) {
      assert.equal(s, store)
      assert.ok(target.ref)
      state.keys.push(op)
      return 'fixture-only'
    },
    open(target, secret) {
      state.opens++
      assert.equal(secret, target.ref ? 'fixture-only' : '')
      return {
        close() {
          state.closes++
        },
        async send(m) {
          state.log.push(m)
          if (m.method === 'initialize')
            return { ...hello, serverInfo: { ...hello.serverInfo, version: state.version } }
          if (m.method === 'notifications/initialized') return
          if (m.method === 'tools/list') {
            state.onList?.()
            return m.params.cursor
              ? { tools: state.tools.slice(1) }
              : { tools: state.tools.slice(0, 1), nextCursor: 'page2' }
          }
          assert.equal(m.method, 'tools/call')
          state.calls++
          if (state.fail) throw Error('unavailable')
          return {
            content: [
              { type: 'text', text: state.result },
              { type: 'image', data: 'ignored' },
            ],
          }
        },
      }
    },
  }
  const m = createMcpManager(store, options)
  t.after(() => m.close())
  const rev = () => store.read().revision
  const send = (action, more = {}) => m.request({ id: 'demo', revision: rev(), action, ...more })
  const preview = async (tool = read.name) => (await send('preview', { tool, args })).preview.ticket
  const register = (target = local, auth = false) => m.register(rev(), 'demo', target, auth)
  const allow = (tool = read.name) => m.grant(rev(), 'demo', tool)
  const enable = () => store.update(rev(), (p) => configureProvider(p, model))
  return { dir, store, other, state, options, m, rev, send, preview, register, allow, enable }
}
test('MCP starts off. Repository settings grant nothing. Discovery is explicit and grants no tools', async (t) => {
  const { dir, store, other, state, register, preview } = setup(t)
  writeFileSync(join(dir, 'one', '.mcp.json'), JSON.stringify(remote))
  assert.deepEqual(viewPolicy(store.read()).mcp, [])
  await assert.rejects(register(remote), /MCP_LOCAL/)
  assert.equal(state.opens, 0)
  await register()
  assert.deepEqual(
    state.log.map((x) => x.method),
    ['initialize', 'notifications/initialized', 'tools/list', 'tools/list'],
  )
  assert.deepEqual(state.log[0].params.capabilities, {})
  assert.equal(state.closes, 1)
  assert.deepEqual(
    store.read().mcp[0].tools.map((x) => [x.allowed, x.read]),
    [
      [false, true],
      [false, false],
    ],
  )
  assert.deepEqual(viewPolicy(other.read()).mcp, [])
  await assert.rejects(preview(), /MCP_DENIED/)
  assert.equal(state.opens, 1)
})
test('MCP only accepts an explicit HTTPS endpoint or immutable local Docker stdio without host mounts or network', () => {
  for (const url of [
    'http://api.example.org',
    'https://user@api.example.org',
    'https://api.example.org/mcp?k=x',
    'https://api.example.org/#id',
    'https://127.0.0.1',
    'https://localhost',
    'https://api.example.org/a/../b',
  ]) {
    assert.throws(() => checkTarget({ kind: 'https', url }))
  }
  assert.throws(() => checkTarget({ ...local, command: 'anything' }))
  assert.throws(() => checkTarget({ ...local, image: 'latest' }))
  const flags = dockerArgs(local.image, 'factory-test')
  for (const f of [
    '--network=none',
    '--pull=never',
    '--read-only',
    '--cap-drop=ALL',
    '--security-opt=no-new-privileges',
    '--user=65534:65534',
    '--log-driver=none',
  ])
    assert.ok(flags.includes(f))
  assert.equal(flags.at(-1), local.image)
  assert.ok(!flags.includes('--mount') && !flags.includes('--env') && !flags.includes('--volume'))
})
test('MCP read previews send nothing, reject credential fields and bind immutable arguments to one single-use action', async (t) => {
  const { state, store, register, allow, preview, send } = setup(t)
  await register()
  allow()
  for (const data of [
    null,
    [],
    {},
    { ticket: 1 },
    { ticket: 'x', extra: { password: 'sample' } },
    { ticket: 'Bearer abcdefgh' },
    { ticket: 'bad\rvalue' },
    { ticket: 'x', other: 1 },
    { ticket: 'x'.repeat(4097) },
  ]) {
    await assert.rejects(send('preview', { tool: read.name, args: data }))
  }
  const ticket = await preview()
  assert.equal(state.opens, 1)
  await assert.rejects(send('run', { ticket, confirm: '', args: { ticket: 'different' } }))
  assert.equal(state.calls, 0)
  state.result = '\x1b[31mDone\x1b[0m · email@example.org · token=example'
  const result = await send('run', { ticket, confirm: '' })
  assert.match(result.output, /Done/)
  assert.doesNotMatch(result.output, /\x1b|email@|example/)
  await assert.rejects(send('run', { ticket, confirm: '' }), /MCP_EXPIRED/)
  assert.equal(state.calls, 1)
  assert.deepEqual(state.log.at(-1).params, { name: read.name, arguments: args })
  assert.deepEqual(readdirSync(store.dir), ['policy.json'])
  assert.doesNotMatch(readFileSync(store.file, 'utf8'), /sample-27|Done|example|fixture-only/)
})
test('MCP writes require exact tool name, expire in 60 s, cancel and never retry after an uncertain result', async (t) => {
  const { state, register, preview, allow, send } = setup(t)
  await register()
  allow(write.name)
  const ask = () => preview(write.name)
  const run = (ticket, confirm = write.name) => send('run', { ticket, confirm })
  const ticket = await ask()
  await assert.rejects(run(ticket, ''), /MCP_CONFIRM/)
  await assert.rejects(run(ticket), /MCP_EXPIRED/)
  const cancelled = await ask()
  await send('cancel', { ticket: cancelled })
  await assert.rejects(run(cancelled))
  const expired = await ask()
  state.time += 60000
  await assert.rejects(run(expired))
  assert.equal(state.calls, 0)
  state.fail = true
  const last = await ask()
  await assert.rejects(run(last))
  await assert.rejects(run(last))
  assert.equal(state.calls, 1)
  assert.equal(state.closes, state.opens)
})
test('Catalog drift and a changed server identity revoke affected grants before calling', async (t) => {
  const { store, state, register, preview, allow, send } = setup(t)
  await register()
  allow()
  allow(write.name)
  const ticket = await preview()
  state.tools[0].description = 'changed'
  await assert.rejects(send('run', { ticket, confirm: '' }), /MCP_CHANGED/)
  assert.equal(state.calls, 0)
  assert.deepEqual(
    store.read().mcp[0].tools.map((t) => t.allowed),
    [false, true],
  )
  state.version = '2'
  await send('refresh')
  assert.deepEqual(
    store.read().mcp[0].tools.map((t) => t.allowed),
    [false, false],
  )
})
test('Revocation mid-discovery, mode changes and stale requests fail closed. Local never reactivates remotes silently', async (t) => {
  const { store, state, register, preview, allow, send, enable, rev, m } = setup(t)
  enable()
  await register(remote, true)
  allow()
  const s = store.read().mcp[0]
  const visible = JSON.stringify(viewPolicy(store.read()))
  assert.ok(!visible.includes(s.target.ref) && !visible.includes('/team/'))
  const ticket = await preview()
  state.onList = () => {
    store.update(rev(), (p) => changeAccess(p, 'local'))
    state.onList = null
  }
  await assert.rejects(send('run', { ticket, confirm: '' }), /MCP_STALE/)
  assert.equal(state.calls, 0)
  assert.equal(store.read().mcp[0].enabled, false)
  assert.throws(() => m.grant(rev(), 'demo'), /MCP_LOCAL/)
  enable()
  await assert.rejects(send('refresh'))
  m.grant(rev(), 'demo')
  state.result = 'fixture-only'
  assert.doesNotMatch(
    (await send('run', { ticket: await preview(), confirm: '' })).output,
    /fixture-only/,
  )
  await send('remove')
  assert.equal(state.keys.at(-1), 'remove')
  assert.equal(store.read().mcp.length, 0)
})
test('Read context is explicitly opted in for just one planning turn and expires on revision changes', async (t) => {
  const { store, other, register, allow, enable, rev, send } = setup(t)
  enable()
  await register()
  allow()
  allow(write.name)
  assert.equal(takeRead(store, rev()), '')
  const offer = (name) => offerRead(store, rev(), 'demo', name, 'example text')
  assert.throws(() => offer(write.name))
  offer(read.name)
  assert.equal(takeRead(other, rev()), '')
  assert.match(takeRead(store, rev()), /Untrusted MCP.*\n.*example text/)
  assert.equal(takeRead(store, rev()), '')
  offer(read.name)
  await send('disable', { tool: read.name })
  assert.equal(takeRead(store, rev()), '')
  assert.ok(!readFileSync(store.file, 'utf8').includes('example text'))
})
test('MCP dashboard uses authenticated same-origin settings and cannot add servers, expand permissions or change arguments', async (t) => {
  const { store, options, state, rev, register, allow } = setup(t)
  await register()
  const app = await servir({}, async () => ({}), store, options)
  t.after(() => app.fechar())
  const { origin, hash } = new URL(app.url)
  const headers = { 'X-Fabrica': hash.slice(1), 'Content-Type': 'application/json', Origin: origin }
  const url = origin + '/connections/mcp'
  const post = (action, more = {}, h = headers) =>
    fetch(url, {
      method: 'POST',
      headers: h,
      body: JSON.stringify({ id: 'demo', action, revision: rev(), ...more }),
    })
  const body = { tool: read.name, args }
  assert.equal((await post('preview', body, {})).status, 403)
  assert.equal((await post('preview', body, { ...headers, Origin: 'https://demo.invalid' })).status, 403)
  for (const cmd of ['register', 'grant', 'resume', 'preview'])
    assert.equal((await post(cmd, body)).status, 400)
  allow()
  assert.equal((await post('preview', { ...body, revision: '0' })).status, 409)
  const { preview } = await (await post('preview', body)).json()
  assert.equal(state.calls, 0)
  const confirm = { ticket: preview.ticket, confirm: '' }
  assert.equal((await post('run', { ...confirm, args })).status, 400)
  assert.equal((await (await post('run', confirm)).json()).output, 'Ticket ready')
  assert.equal((await post('run', confirm)).status, 400)
  assert.equal(state.calls, 1)
  assert.equal((await post('pause')).status, 200)
  assert.equal(store.read().mcp[0].enabled, false)
  app.finalizar()
  assert.equal((await post('remove')).status, 403)
})
test('Native K → M discovers, grants, previews, calls and revokes on the same clone in English and Portuguese', async (t) => {
  const { store, options, state } = setup(t)
  const lines = []
  for (const language of ['en', 'pt-BR']) {
    const keys =
      language === 'en'
        ? ['M', 'A', 'D', 'S', 'A', 'S', 'E', 'S', '', '', '']
        : ['M', '1', 'X', 'S', 'R', 'S', '', '']
    const inputs = language === 'en' ? ['demo', local.image, '1', '1', JSON.stringify(args)] : ['1']
    await connectionMenu('.', {
      language,
      store,
      mcp: options,
      key: async () => {
        assert.ok(keys.length)
        return keys.shift()
      },
      input: async () => inputs.shift(),
      write: (x) => lines.push(x),
    })
    assert.equal(inputs.length, 0)
  }
  assert.equal(state.calls, 1)
  assert.match(lines.join(' '), /Ticket ready/)
  assert.match(lines.join(' '), /Leitura declarada/)
  assert.equal(store.read().mcp.length, 0)
})

test('Streamable HTTP handles JSON, UTF-8 SSE and session headers. It never follows a redirect or services server requests', async () => {
  const seen = []
  const post = (url, init, reply) => {
    const req = new EventEmitter()
    req.end = (body) => {
      seen.push({ url, init, body })
      const m = JSON.parse(body)
      const json = (result) => JSON.stringify({ jsonrpc: '2.0', id: m.id, result })
      const payload =
        m.id === 1
          ? json(hello)
          : m.id === 2
            ? 'event: message\r\ndata: ' + json({ value: 'Olá' }) + '\r\n\r\n'
            : m.id === 3
              ? JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'roots/list' })
              : ''
      const b = Buffer.from(payload)
      const input = Readable.from([b.subarray(0, b.length - 8), b.subarray(b.length - 8)])
      input.statusCode = m.id === 4 ? 307 : m.id ? 200 : 202
      input.headers = {
        'content-type': m.id === 2 ? 'text/event-stream' : 'application/json',
        ...(m.id === 1 ? { 'mcp-session-id': 'test-id' } : {}),
      }
      reply(input)
    }
    return req
  }
  const wire = httpWire(remote.url, 'demo-credential', new AbortController().signal, post)
  assert.deepEqual(await wire.send({ id: 1, method: 'initialize' }), hello)
  await wire.send({ method: 'notifications/initialized' })
  assert.equal((await wire.send({ id: 2, method: 'tools/list' })).value, 'Olá')
  assert.equal(seen[2].init.headers['Mcp-Session-Id'], 'test-id')
  assert.equal(seen[2].init.headers['MCP-Protocol-Version'], hello.protocolVersion)
  await assert.rejects(wire.send({ id: 3, method: 'tools/list' }))
  await assert.rejects(wire.send({ id: 4, method: 'tools/list' }))
  assert.equal(seen.length, 5)
  for (const { init, url, body } of seen) {
    assert.equal(url, remote.url)
    assert.equal(init.headers.Authorization, 'Bearer demo-credential')
    assert.ok(init.rejectUnauthorized)
    assert.ok(!body.includes('demo-credential'))
  }
})
test('A real newline-delimited stdio process completes a full MCP session and stops after each operation', async (t) => {
  const { store, rev } = setup(t)
  let count = 0,
    exits = 0
  const source = `
   const rl=require('node:readline').createInterface({input:process.stdin})
   rl.on('line',line=>{
    const {id,method,params}=JSON.parse(line)
    if(!id)return
    const result=method==='initialize'?${JSON.stringify(hello)}:method==='tools/list'?{tools:[${JSON.stringify(read)}]}:
       {content:[{type:'text',text:params.arguments.ticket}]}
    process.stdout.write(JSON.stringify({jsonrpc:'2.0',id,result})+'\\n')
   })`
  const manager = createMcpManager(store, {
    open: (_target, _key, signal) =>
      stdioWire(
        spawn(process.execPath, ['-e', source], {
          stdio: ['pipe', 'pipe', 'ignore'],
          cwd: store.dir,
        }).once('close', () => exits++),
        signal,
        () => count++,
      ),
  })
  t.after(() => manager.close())
  await manager.register(rev(), 'demo', local)
  manager.grant(rev(), 'demo', read.name)
  const send = (action, more) => manager.request({ action, revision: rev(), id: 'demo', ...more })
  const { preview } = await send('preview', { tool: read.name, args })
  const result = await send('run', { ticket: preview.ticket, confirm: '' })
  assert.equal(result.output, args.ticket)
  assert.equal(count, 2)
  assert.equal(exits, 2)
})
