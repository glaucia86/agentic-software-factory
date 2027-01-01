import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Codex } from '../motor/lib/codex.mjs'
import { configureProvider, projectStore, changeAccess } from '../motor/lib/connections.mjs'
import { appearance } from '../motor/lib/doctor/visual.mjs'
import { inventarioSkills } from '../motor/lib/inventario-skills.mjs'
import { inspectProject, preparationReport } from '../motor/lib/project-context.mjs'
import * as author from '../motor/lib/produto.mjs'

const skills = ['to-prd', 'create-specification', 'grill-me', 'to-tickets']
const interview = 'As a reader I want to see only pending tasks.'
const prd =
  '# Filter\n@AC-001\nScenario: Filter\n  Given an open task\n  When I filter\n  Then it stays visible'
const spec = [
  '---\ntitle: Filter\ndate_created: 2026-01-01\n---\n# Filter tasks',
  ...Array.from({ length: 11 }, (_, i) => '## ' + (i + 1) + '. Contract\nAC-001 → REQ-001 → TEST-001'),
].join('\n\n')
const question = {
  pergunta: 'Should the filter persist on reload?',
  recomendacao: 'Only keep it in the open tab.',
  motivo: 'This limits storage and matches the PRD.',
}
const end = { pergunta: '', recomendacao: '', motivo: '' }

function fixture(t, names = skills) {
  const r = mkdtempSync(join(tmpdir(), 'authoring-'))
  t.after(() => rmSync(r, { recursive: true, force: true }))
  mkdirSync(join(r, '.git'))
  const language = appearance.language
  t.after(() => {
    appearance.language = language
  })
  const catalog = names.map((name) => ({ name, enabled: true, path: join(r, name, 'SKILL.md') }))
  const calls = [],
    replies = [],
    registro = []
  t.mock.method(Codex.prototype, 'conectar', async () => {})
  t.mock.method(Codex.prototype, 'listarSkills', async () => catalog)
  t.mock.method(Codex.prototype, 'nova', async (options) => options)
  t.mock.method(Codex.prototype, 'turno', async (thread, request) => {
    calls.push({ thread, ...request })
    return { saida: replies.shift() }
  })
  t.mock.method(Codex.prototype, 'fechar', async () => {})
  return { c: { r }, calls, replies, registro, catalog }
}

test('Planning requests only the unique, enabled skill for the exact stage', (t) => {
  const { catalog } = fixture(t, [...skills, 'write-a-prd', 'to-spec'])
  for (const [i, stage] of ['PRD', 'SPEC', 'GRILL', 'SLICES'].entries()) {
    const item = catalog[i]
    assert.deepEqual(author.escolher(catalog, stage), [
      { type: 'skill', name: skills[i], path: item.path },
    ])
    assert.deepEqual(author.escolher([...catalog, { ...item }], stage), [])
    item.enabled = false
    assert.deepEqual(author.escolher(catalog, stage), [])
  }
})

test('Doctor distinguishes skills found on disk from those requested through the provider', (t) => {
  const {
    c: { r },
  } = fixture(t)
  for (const name of skills) {
    const dir = join(r, '.agents', 'skills', name)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'SKILL.md'), '---\nname: ' + name + '\n---\n')
  }
  const report = preparationReport(
    inspectProject(r, []),
    inventarioSkills(r, join(r, 'empty'), join(r, 'none')),
  )
  assert.deepEqual(report.inventory.present.sort(), [...skills].sort())
})

test('Draft, clarify one decision and consolidate with minimal data on separate read-only turns', async (t) => {
  const { c, calls, replies, registro } = fixture(t)
  const initial = { markdown: spec, pendencias: ['Reload policy'] }
  const final = { markdown: spec + '\nOnly keep it in the open tab.', pendencias: [] }
  replies.push({ markdown: prd, pendencias: [] }, initial, question, end, final)
  appearance.language = 'en'
  assert.equal((await author.redigir(c, 'PRD', interview, registro)).markdown, prd)
  assert.deepEqual(await author.redigir(c, 'SPEC', prd, registro), initial)
  const context = { prd, spec, pendencias: initial.pendencias, rawLog: 'forbidden-log' }
  assert.deepEqual(await author.perguntarTecnica(c, context, registro), question)
  context.respostas = [
    {
      pergunta: question.pergunta,
      recomendacao: question.recomendacao,
      resposta: 'Yes',
      trace: 'forbidden-trace',
    },
  ]
  assert.deepEqual(await author.perguntarTecnica(c, context, registro), end)
  assert.deepEqual(await author.redigir(c, 'SPEC', context, registro), final)
  assert.deepEqual(
    registro.map((x) => x.solicitadas),
    [['to-prd'], ['create-specification'], ['grill-me'], ['grill-me'], ['create-specification']],
  )
  assert.ok(registro.every((x) => !x.orientacaoInterna))
  assert.match(calls[0].prompt, /Gherkin/)
  assert.match(calls[1].prompt, /11/)
  assert.match(calls[2].prompt, /uma (?:única )?pergunta/i)
  assert.ok(calls[4].prompt.includes(question.recomendacao))
  assert.ok(calls[4].prompt.includes(initial.pendencias[0]))
  assert.ok(calls.slice(1).every((x) => !x.prompt.includes(interview)))
  for (const { thread, schema, prompt } of calls) {
    assert.equal(thread.escrita, false)
    assert.equal(thread.efemera, true)
    assert.equal(schema.additionalProperties, false)
    assert.match(prompt, /in English/)
    assert.match(prompt, /Não publique/)
    assert.doesNotMatch(prompt, /forbidden-/)
  }
  assert.ok(!JSON.stringify(registro).includes(question.pergunta))
})

test('SPEC-only input can seed the PRD in Portuguese without claiming an absent skill', async (t) => {
  const { c, calls, replies, registro } = fixture(t, [])
  const result = {
    markdown: '# Filtro\n@AC-001\nCenário: Filtrar\nDado um item\nQuando filtro\nEntão ele aparece',
    pendencias: [],
  }
  appearance.language = 'pt-BR'
  replies.push(result, end)
  assert.deepEqual(await author.redigir(c, 'PRD', { spec }, registro), result)
  assert.deepEqual(await author.perguntarTecnica(c, { prd: result.markdown, spec }, registro), end)
  assert.ok(calls[0].prompt.includes('TEST-001'))
  assert.ok(calls.every((x) => x.prompt.includes('português do Brasil') && !x.skills.length))
  assert.ok(registro.every((x) => x.orientacaoInterna && !x.solicitadas.length))
})

test('Incomplete output cannot silently close an interview or advance a generated document', async (t) => {
  const { c, replies, registro } = fixture(t)
  for (const response of [
    { pergunta: '', motivo: '' },
    { ...question, motivo: '' },
    { ...question, pergunta: 'One? Two?' },
    { ...question, aprovacao: true },
    { ...question, motivo: 'token=sentinel' },
    { ...question, recomendacao: 'unsafe\x1b[35m' },
  ]) {
    replies.push(response)
    await assert.rejects(author.perguntarTecnica(c, { prd, spec }, registro))
  }
  replies.push(end, question)
  await assert.rejects(
    author.perguntarTecnica(c, { prd, spec, pendencias: ['Unresolved contract'] }, registro),
  )
  await assert.rejects(
    author.perguntarTecnica(
      c,
      { prd, spec, respostas: [{ pergunta: question.pergunta, resposta: 'Yes' }] },
      registro,
    ),
  )
  replies.push(
    ...[
      'No acceptance criteria for this behavior.',
      spec.split('## 11.')[0],
      spec.replaceAll('AC-001', 'AC-002'),
    ].map((markdown) => ({ markdown, pendencias: [] })),
  )
  await assert.rejects(author.redigir(c, 'PRD', interview, registro))
  await assert.rejects(author.redigir(c, 'SPEC', prd, registro))
  await assert.rejects(author.redigir(c, 'SPEC', prd, registro))
})

test('Do not send unsafe documents, excess answers or stale consent to a model', async (t) => {
  const { c, calls, registro } = fixture(t)
  const answer = { pergunta: question.pergunta, resposta: 'No' }
  for (const respostas of [
    [{ ...answer, resposta: 'token=sentinel' }],
    [{ ...answer, recomendacao: 'token=sentinel' }],
    [{ ...answer, resposta: 'x'.repeat(2001) }],
    Array(17).fill(answer),
  ])
    await assert.rejects(author.perguntarTecnica(c, { prd, spec, respostas }, registro))
  await assert.rejects(author.redigir(c, 'SPEC', prd + ' token=sentinel', registro))
  await assert.rejects(
    author.redigir({ ...c, privacyRevision: 'changed' }, 'SPEC', prd, registro),
    /Connections changed/,
  )
  assert.equal(calls.length, 0)
})

test('A private API uses the internal contract and revocation stops the next question', async (t) => {
  const { c, calls, registro } = fixture(t)
  const home = mkdtempSync(join(tmpdir(), 'author-home-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  for (const key of ['HOME', 'USERPROFILE']) {
    const before = process.env[key]
    process.env[key] = home
    t.after(() => {
      if (before === undefined) delete process.env[key]
      else process.env[key] = before
    })
  }
  const store = projectStore(c.r, home)
  const endpoint = 'https://team.example.org/v1/chat/completions'
  const policy = store.update('0', (x) =>
    configureProvider(x, { id: 'private', model: 'alpha', endpoint, auth: 'none' }),
  )
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ url, content: JSON.parse(init.body).messages[0].content })
    return Response.json({ choices: [{ message: { content: JSON.stringify(question) } }] })
  })
  c.privacyRevision = policy.revision
  assert.deepEqual(await author.perguntarTecnica(c, { prd, spec }, registro), question)
  store.update(policy.revision, (x) => changeAccess(x, 'local'))
  await assert.rejects(author.perguntarTecnica(c, { prd, spec }, registro), /Connections changed/)
  assert.equal(calls.length, 0)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].url, endpoint)
  assert.match(requests[0].content, /Não publique/)
  assert.ok(!requests[0].content.includes(c.r))
  assert.deepEqual(registro, [
    { fase: 'GRILL', provedor: 'private', solicitadas: [], orientacaoInterna: true },
  ])
})

test('Generated drafts cannot borrow steps or evidence from unrelated scenarios', async (t) => {
  const { c, replies, registro } = fixture(t)
  const mixed = prd + '\n@AC-002\nScenario: Reset\nThen all tasks are visible'
  const duplicate = prd + '\n' + prd
  const unrelated = spec.replaceAll(
    'AC-001 → REQ-001 → TEST-001',
    'AC-001 → REQ-001\nTEST-002 → REQ-002',
  )
  const linked = unrelated.replaceAll('TEST-002 → REQ-002', 'TEST-001 → REQ-001')
  for (const markdown of [mixed, duplicate, unrelated, linked])
    replies.push({ markdown, pendencias: [] })
  await assert.rejects(author.redigir(c, 'PRD', interview, registro), /Gherkin/)
  await assert.rejects(author.redigir(c, 'PRD', interview, registro), /Gherkin/)
  await assert.rejects(author.redigir(c, 'SPEC', prd, registro), /TEST/)
  assert.equal((await author.redigir(c, 'SPEC', prd, registro)).markdown, linked)
})

test('An unresolved product decision reaches the review gate even without a draft', async (t) => {
  const { c, replies, registro } = fixture(t)
  const pending = { markdown: '', pendencias: ['Which document is the source of truth?'] }
  replies.push(pending)
  assert.deepEqual(await author.redigir(c, 'PRD', interview, registro), pending)
})
