import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createStudio, forPlan, nextStudio, useNext, studioContext } from '../motor/lib/studio.mjs'
import { studioKit } from '../motor/lib/studio-kit.mjs'
import { studioMenu } from '../motor/lib/doctor/studio.mjs'
import { projectStore, configureProvider, changeAccess } from '../motor/lib/connections.mjs'
import { servir } from '../motor/lib/dashboard.mjs'

const kit = studioKit(true)
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
const draft = {
  topic: 'contract',
  rule: 'One retry must reuse the order.',
  proof: 'Buy A twice then B. Exactly two orders.',
  scope: ['api', 'store'],
  roles: ['engineering', 'qa'],
}
const provider = { id: 'codex', identity: 'a'.repeat(64), model: 'model-1', scope: 'plan' }
function setup(t) {
  const temp = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'studio-')))
  const root = join(temp, 'team'),
    home = join(temp, 'home')
  for (const p of [home, root]) fs.mkdirSync(p)
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }))
  const repositorios = draft.scope.map((id, i) => {
    const dir = join(root, id)
    fs.mkdirSync(dir)
    git(dir, 'init', '-q', '-b', 'sample')
    fs.writeFileSync(join(dir, 'AGENTS.md'), 'Do not copy this guide')
    fs.writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ dependencies: i ? { next: '^15.0.0' } : { fastify: '5.2' } }),
    )
    git(dir, 'add', '.')
    git(dir, '-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'base')
    return { id, pasta: id, depende: i ? ['api'] : [] }
  })
  fs.writeFileSync(join(root, 'factory.workspace.json'), JSON.stringify({ versao: 1, repositorios }))
  const api = join(root, 'api'),
    access = projectStore(api, home)
  const authorize = () => access.update('0', (x) => configureProvider(x, provider))
  const requests = []
  let time = Date.now()
  const studio = createStudio(root, {
    home,
    now: () => time,
    run: async (call) => {
      requests.push(call)
      return { recommendation: 'Reuse the order identifier', check: 'Check distinct orders' }
    },
  })
  t.after(() => studio.close())
  const send = (s, action, args = {}) =>
    studio.request({
      action,
      key: s.history[0] ? kit.link(s.history[0]) : '',
      revision: s.revision,
      ...args,
    })
  const save = () => send(studio.view(), 'save', { draft })
  return {
    root,
    home,
    api,
    studio,
    send,
    save,
    access,
    authorize,
    requests,
    expire: () => (time += 61000),
  }
}
test('Studio · one version across independent clones, no model calls or writes, explicit downstream impact', async (t) => {
  const { studio, save, api, root, send, requests } = setup(t)
  const before = studio.view()
  assert.deepEqual(
    kit.impact(before.projects, ['api']).downstream.map((x) => x.id),
    ['store'],
  )
  assert.deepEqual(
    kit.impact(before.projects, ['store']).needed.map((x) => x.id),
    ['api'],
  )
  assert.equal(before.projects[0].guides, 1)
  assert.ok(before.projects[0].stacks.includes('Fastify 5'))
  const s = await save()
  assert.equal(s.history[0].version, 1)
  assert.equal(requests.length, 0)
  assert.equal(git(api, 'status', '--porcelain'), '')
  assert.equal(git(join(root, 'store'), 'status', '--porcelain'), '')
  assert.deepEqual(fs.readdirSync(root).sort(), ['api', 'factory.workspace.json', 'store'])
  await assert.rejects(send(before, 'save', { draft }), /STALE/)
  for (const extra of [
    { scope: ['unknown'] },
    { roles: ['qa', 'qa'] },
    { roles: ['invented'] },
    { rule: 'ok\nbad' },
    { proof: 'x' },
    { command: 'send' },
  ])
    await assert.rejects(send(s, 'save', { draft: { ...draft, ...extra } }))
  await assert.rejects(send(s, 'preview', { repo: 'store', role: 'qa', language: 'en' }), /PROVIDER/)
  const s2 = await send(s, 'save', { draft: { ...draft, proof: 'Corrected criterion' } })
  assert.equal(s2.history[0].version, 2)
  assert.equal(s2.history[1].proof, draft.proof)
  await assert.rejects(send(s2, 'save', { key: kit.link(s.history[0]), draft }), /STALE/)
})
test('Studio · joint pass needs each local pass, preserves history and invalidates after change', async (t) => {
  const { api, studio, save, send } = setup(t)
  let s = await save()
  const v = s.history[0],
    progress = () => kit.progress(s, v)
  const record = async (repo, kind = 'pass') =>
    (s = await send(s, 'record', { repo, kind, note: 'Observed in run 312' }))
  await assert.rejects(record('*'), /LOCAL_FIRST/)
  await record('api')
  await record('store', 'fail')
  assert.equal(progress().status, 'failed')
  await assert.rejects(record('*'), /LOCAL_FIRST/)
  await record('store')
  assert.deepEqual(progress().missing, ['*'])
  await record('*')
  assert.equal(progress().status, 'recorded')
  await record('api')
  assert.equal(progress().notes.length, 5)
  assert.deepEqual(progress().missing, ['*'])
  git(api, 'switch', '-qc', 'other')
  await assert.rejects(record('store'), /STALE/)
  s = studio.view()
  assert.equal(progress().status, 'stale')
})
test('Studio · named role, limited payload, single use, expiration and revocation', async (t) => {
  const { save, send, requests, authorize, access, expire, studio } = setup(t)
  const policy = authorize()
  let s = await save()
  const preview = (role = 'qa') => send(s, 'preview', { repo: 'api', role, language: 'pt-BR' })
  const ask = (ticket) => send(s, 'ask', { repo: 'api', ticket })
  await assert.rejects(preview('product'), /INPUT/)
  const { preview: job } = await preview()
  assert.match(job.prompt, /QA/)
  assert.doesNotMatch(job.prompt, /Do not copy|store|Next\.js/)
  assert.equal(requests.length, 0)
  expire()
  await assert.rejects(ask(job.ticket), /EXPIRED/)
  const ticket = (await preview()).preview.ticket
  const next = await ask(ticket)
  await assert.rejects(ask(ticket), /STALE/)
  assert.equal(requests.length, 1)
  const p = kit.progress(next, next.history[0])
  assert.equal(p.notes[0].kind, 'advice')
  assert.equal(p.missing.length, 3)
  s = next
  const other = (await preview()).preview
  access.update(policy.revision, (x) => changeAccess(x, 'local'))
  await assert.rejects(ask(other.ticket), /STALE/)
  assert.equal(requests.length, 1)
  assert.equal(kit.progress(studio.view(), s.history[0]).current, false)
})
test('Studio · reservation is visible and removable from the affected clone, version bound and used once', async (t) => {
  const { api, studio, authorize, save, send, home } = setup(t)
  const policy = authorize(),
    c = { r: api, privacyRevision: policy.revision }
  let s = await save()
  s = await send(s, 'pin', { repo: 'api' })
  assert.ok(s.projects[0].queued)
  const clone = createStudio(api, { home })
  t.after(() => clone.close())
  const local = clone.view()
  assert.equal(local.projects[0].queuedRule, draft.rule)
  assert.deepEqual(local.history, [])
  await clone.request({ action: 'unpin', revision: local.revision, key: '', repo: 'project' })
  assert.equal(nextStudio(api, home), null)
  s = await send(studio.view(), 'pin', { repo: 'api' })
  const ticket = nextStudio(api, home).ticket
  assert.throws(() => forPlan(c, '', home), /STALE/)
  assert.throws(() => forPlan({ ...c, privacyRevision: 'other' }, ticket, home), /STALE/)
  const bound = forPlan(c, ticket, home)
  assert.ok(studioContext(bound).includes(draft.proof))
  assert.throws(
    () =>
      useNext(
        c,
        ticket,
        () => {
          throw Error('Write failed')
        },
        home,
      ),
    /Write failed/,
  )
  assert.equal(nextStudio(api, home).ticket, ticket)
  useNext(c, ticket, () => {}, home)
  assert.equal(nextStudio(api, home), null)
  assert.throws(() => forPlan(c, ticket, home), /STALE/)
})
test('Studio · HTTP uses session and origin and rejects stale UI or unknown fields', async (t) => {
  const { studio } = setup(t)
  const app = await servir({}, () => ({}), undefined, undefined, studio)
  t.after(() => app.fechar())
  const { origin, hash } = new URL(app.url)
  const call = (method, headers, body) =>
    fetch(origin + '/studio', { method, headers, body: body ? JSON.stringify(body) : undefined })
  const headers = { 'X-Fabrica': hash.slice(1), 'Content-Type': 'application/json' }
  assert.equal((await call('GET', {})).status, 403)
  const { revision } = await (await call('GET', headers)).json()
  const body = { action: 'save', draft, key: '', revision }
  assert.equal((await call('POST', headers, body)).status, 403)
  assert.equal((await call('POST', { ...headers, origin: 'https://example.invalid' }, body)).status, 403)
  assert.equal((await call('POST', { ...headers, origin }, { ...body, allow: true })).status, 400)
  assert.equal((await call('POST', { ...headers, origin }, body)).status, 200)
  assert.equal((await call('POST', { ...headers, origin }, body)).status, 409)
})
test('Studio · CLI prompts for a local rule with recommended roles and explicit confirmation', async (t) => {
  const { studio, root, home, requests } = setup(t)
  const keys = ['N', 'S', ''],
    answers = ['1', '', '', '', ''],
    log = []
  await studioMenu(root, {
    studio,
    language: 'pt-BR',
    team: true,
    key: async () => keys.shift(),
    input: async () => answers.shift(),
    write: (x) => log.push(x),
  })
  assert.match(log.join('\n'), /Ateliê de instruções/)
  const check = createStudio(root, { home })
  assert.deepEqual(check.view().history[0].roles, ['engineering', 'qa', 'architecture'])
  assert.equal(requests.length, 0)
  check.close()
})

test(
  'Studio · lazy worker reads both projects and never discloses its local session',
  { timeout: 30000 },
  async (t) => {
    const { root } = setup(t)
    const app = await servir({ studioRoot: root }, () => ({ healthy: true }))
    t.after(() => app.fechar())
    const { origin, hash } = new URL(app.url)
    const headers = { 'X-Fabrica': hash.slice(1) }
    const [a, b] = await Promise.all(
      ['/studio', '/dados'].map((path) => fetch(origin + path, { headers }).then((r) => r.json())),
    )
    assert.deepEqual(
      a.projects.map((x) => x.id),
      draft.scope,
    )
    assert.doesNotMatch(JSON.stringify(a), new RegExp(hash.slice(1)))
    assert.equal(b.healthy, true)
  },
)

test('Studio · a private link cannot enter history or a role consultation through a draft', async (t) => {
  const { studio, send, requests } = setup(t)
  const before = studio.view()
  const rule = 'Use https://files.example.invalid/project?version=2&sig=sampleValue for the report.'
  await assert.rejects(
    send(before, 'save', { draft: { ...draft, rule } }),
    (error) => !error.message.includes('sampleValue'),
  )
  assert.equal(studio.view().history.length, 0)
  assert.equal(requests.length, 0)
})

test('Studio · an English instruction about the token budget and a named header can be saved locally', async (t) => {
  const { studio, send, requests } = setup(t)
  const rule = 'Track the token budget. Inspect the X-API-Key header.'
  const state = await send(studio.view(), 'save', { draft: { ...draft, rule } })
  assert.equal(state.history[0].rule, rule)
  assert.equal(requests.length, 0)
})
