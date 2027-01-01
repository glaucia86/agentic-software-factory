import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { validar } from '../motor/lib/base.mjs'
import { Codex } from '../motor/lib/codex.mjs'
import { materiais } from '../motor/lib/implementacao.mjs'
import { linhas } from '../motor/lib/paralelo.mjs'
import { construir, papeis, planejar, plano, revisar } from '../motor/lib/pedidos.mjs'
import { consulta, recomendar } from '../motor/lib/produto.mjs'
import {
  describeContext,
  inspectProject,
  inspectTaskGuides,
  planningNotes,
  preparationReport,
} from '../motor/lib/project-context.mjs'
import { taskReadiness } from '../motor/lib/task-readiness.mjs'

// Limits cover these small synthetic requests, including their documents or JSON.
// They measure transport bytes, not model tokens or the provider's context window.
function checkSize(t, label, text, max) {
  const bytes = Buffer.byteLength(text, 'utf8')
  t.diagnostic(label + ' · ' + bytes + ' / ' + max + ' UTF-8 bytes')
  assert.ok(bytes > 0 && bytes <= max, label + ' exceeded its size budget')
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'factory-context-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const put = (name, contents) => {
    const path = join(root, name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, contents)
    return path
  }
  return { root, put }
}

test('Discovery reports counts and keeps raw guide, file and script contents local', (t) => {
  const { root, put } = fixture(t)
  put('package.json', JSON.stringify({ scripts: { test: 'node LOCAL_ONLY.mjs' } }))
  put('tests/example.mjs', 'LOCAL_ONLY_TEST')
  put('docs/LOCAL_ONLY.md', 'LOCAL_ONLY_LINK_TARGET')
  put('AGENTS.md', 'LOCAL_ONLY_GUIDE\n[run](docs/LOCAL_ONLY.md)\n[missing](docs/LOCAL_ONLY_2.md)')
  put('docs/AGENTS.md', 'LOCAL_ONLY_NESTED')
  const inspect = () => {
    const sources = recomendar(root)
    const report = inspectProject(root, sources, 'RAG · LOCAL_ONLY_SPEC')
    const preview = preparationReport(report, [])
    const notes = planningNotes(report, [])
    assert.doesNotMatch(JSON.stringify({ sources, report, preview, notes }), /LOCAL_ONLY/)
    return report
  }
  const initial = inspect()
  assert.ok(initial.stacks.some((s) => s.includes('JavaScript')))
  assert.equal(initial.tests, true)
  assert.deepEqual(initial.indicios, ['RAG'])
  const guide = initial.guias.find((g) => g.arquivo === 'AGENTS.md')
  assert.equal(guide.verified, 1)
  assert.equal(guide.missing, 1)

  // Neither a larger linked document nor a different sibling tree adds context.
  put('docs/LOCAL_ONLY.md', 'LOCAL_ONLY'.repeat(110_000))
  put('unrelated/AGENTS.md', 'LOCAL_ONLY_SIBLING')
  assert.deepEqual(inspect(), initial)
})

test('Large guides and excess links remain visibly unverified', (t) => {
  const { root, put } = fixture(t)
  put('docs/local.md', 'LOCAL_ONLY_TARGET')
  const link = '[link](docs/local.md)\n'
  put('AGENTS.md', link.repeat(65))
  put('RULES.md', link + 'LOCAL_ONLY'.repeat(7000))
  const report = inspectProject(root, [])
  const links = report.guias.find((g) => g.arquivo === 'AGENTS.md')
  assert.equal(links.verified, 64)
  assert.equal(links.unchecked, 1)
  const long = report.guias.find((g) => g.arquivo === 'RULES.md')
  assert.equal(long.extenso, true)
  assert.equal(long.verified, 0)
  assert.doesNotMatch(JSON.stringify(planningNotes(report, [])), /LOCAL_ONLY|local\.md/)
})

test('The planning turn carries the selected input and rule once, with no unrelated project material', async (t) => {
  const { root, put } = fixture(t)
  mkdirSync(join(root, '.git'))
  put('AGENTS.md', 'LOCAL_ONLY_ROOT\n[run](docs/LOCAL_ONLY.md)')
  put('docs/LOCAL_ONLY.md', 'LOCAL_ONLY_RUNBOOK')
  put('src/other.mjs', 'LOCAL_ONLY_SOURCE')
  const catalog = ['to-tickets', 'tdd'].map((name) => ({
    name,
    enabled: true,
    path: put('.agents/skills/' + name + '/SKILL.md', 'LOCAL_ONLY_SKILL'),
  }))
  const studio = {
    version: 1,
    rule: 'Preserve existing workshops.',
    proof: 'Compare the original workshop IDs.',
    history: 'LOCAL_ONLY_OLD_RULE',
  }
  // Intercept the real request at the transport boundary. No account or server is needed.
  const calls = []
  t.mock.method(Codex.prototype, 'conectar', async () => {})
  t.mock.method(Codex.prototype, 'listarSkills', async () => catalog)
  t.mock.method(Codex.prototype, 'nova', async (options) => options)
  t.mock.method(Codex.prototype, 'turno', async (session, request) => {
    assert.equal(session.escrita, false)
    assert.equal(request.papel, 'planejamento')
    assert.deepEqual(
      request.skills.map((s) => s.name),
      ['to-tickets'],
    )
    calls.push(request)
    return { saida: { tarefas: [] } }
  })
  t.mock.method(Codex.prototype, 'fechar', async () => {})
  const records = []
  const plan = async (spec) => {
    const report = inspectProject(root, recomendar(root), spec)
    const prompt = planejar(spec, 'sample') + '\n' + describeContext(report)
    await consulta({ r: root, studio }, 'SLICES', prompt, plano, records)
    return calls.at(-1).prompt
  }
  const brief = 'Uma reserva cancelada devolve a vaga uma única vez.'
  const before = await plan(brief)
  checkSize(t, 'Planning request', before, 8192)
  put('docs/LOCAL_ONLY.md', 'LOCAL_ONLY_RUNBOOK'.repeat(65_536))
  put('src/other.mjs', 'LOCAL_ONLY_SOURCE'.repeat(65_536))
  assert.ok((await plan(brief)) === before, 'Unrelated edits changed the planning request')
  const padding = 'An example workshop.\n'.repeat(1400)
  const large = 'BEGIN_SPEC\n' + padding + brief + '\n' + padding + 'END_SPEC'
  const after = await plan(large)
  assert.ok(after.replace(large, brief) === before, 'Only the selected document should grow')
  for (const item of [large, studio.rule, studio.proof]) assert.equal(after.split(item).length, 2)
  assert.ok(!JSON.stringify({ calls, records }).includes('LOCAL_ONLY'), 'Unrequested planning content')
  assert.equal(calls.length, 3)
})

test('Each card counts its own production and test ancestors once, with explicit partial coverage', (t) => {
  const { root, put } = fixture(t)
  for (const name of [
    'AGENTS.md',
    'src/AGENTS.md',
    'src/list/AGENTS.override.md',
    'src/other/AGENTS.md',
    'tests/AGENTS.md',
  ])
    put(name, 'LOCAL_ONLY_GUIDE')
  const card = {
    id: 'T01',
    arquivos: ['src/list/a.mjs', 'src/list/b.mjs'],
    teste: 'tests/list.test.mjs',
    provas: [{ criterio: 'RAG · LOCAL_ONLY_PROOF' }],
  }
  const cards = [
    card,
    { id: 'T02', arquivos: ['src/index.mjs'], teste: 'test.mjs' },
    { id: 'T03', arquivos: Array.from({ length: 65 }, (_, i) => 'src/' + i + '.mjs') },
    { id: 'T04', arquivos: ['dir/'.repeat(13) + 'run.mjs'] },
  ]
  const guides = inspectTaskGuides(root, cards)
  assert.match(guides.T01, /^4 guias/)
  assert.match(guides.T02, /^2 guias/)
  for (const id of ['T03', 'T04']) assert.match(guides[id], /a confirmar/)
  const summary = taskReadiness(cards, 'internal', undefined, guides).cards
  assert.match(summary[0].check, /RAG/)
  assert.doesNotMatch(summary[1].check, /RAG/)
  assert.doesNotMatch(JSON.stringify(summary), /LOCAL_ONLY|\.mjs/)
  put('src/list/AGENTS.md', 'LOCAL_ONLY_NEW_GUIDE')
  const updated = inspectTaskGuides(root, cards)
  assert.match(updated.T01, /^5 guias/)
  assert.equal(updated.T02, guides.T02)
})

test('A large backlog does not enlarge a ticket, an implementation turn or any of its four reviews', (t) => {
  const plan = JSON.parse(readFileSync(new URL('../motor/exemplo/plano.json', import.meta.url), 'utf8'))
  plan.base = 'sample'
  const [previous, current] = plan.tarefas
  previous.titulo = 'LOCAL_ONLY_PREVIOUS'
  const ticket = () => materiais(plan, '01', validar(plan), linhas(plan))['tickets/T02.md']
  const small = ticket()
  checkSize(t, 'T02 ticket', small, 2048)
  assert.match(small, /T01/)
  assert.ok(small.includes(current.titulo))
  assert.doesNotMatch(small, /LOCAL_ONLY/)
  const state = {
    base: 'a'.repeat(40),
    sha: 'b'.repeat(40),
    rodada: 2,
    passagem: 'Continue the current regression.',
    provas: [{ tipo: 'GREEN', resultado: 'PASS', observado: 'Empty cart verified' }],
    falhas: [{ motivo: 'Missing empty cart case' }],
    parciais: Object.fromEntries(Object.keys(papeis).map((role) => [role, 'resume-' + role])),
  }
  const requests = (s) => {
    const turns = ['RED', 'CONSTRUIR'].map((step) => construir(current, s, step))
    for (const role of Object.keys(papeis)) {
      const request = revisar(role, current, s)
      const payload = JSON.parse(request.split('\n').at(-1))
      assert.deepEqual(payload.provas, state.provas)
      assert.equal(payload.passagem, state.parciais[role])
      for (const other of Object.keys(papeis)) {
        if (other !== role) assert.ok(!request.includes(state.parciais[other]))
      }
      turns.push(request)
    }
    for (const turn of turns) {
      assert.ok(!turn.includes('LOCAL_ONLY'), 'A turn included material outside its scope')
      assert.deepEqual(JSON.parse(turn.split('\n').at(-1)).pedido, current)
    }
    return turns
  }
  const baseline = requests(state)
  const labels = ['RED', 'CONSTRUIR', ...Object.keys(papeis)]
  assert.equal(baseline.length, 6)
  baseline.forEach((text, i) => checkSize(t, labels[i], text, 4096))
  for (let i = 3; i <= 300; i++) {
    const id = 'T' + String(i).padStart(2, '0')
    const file = id + '.test.mjs'
    plan.tarefas.push({
      ...previous,
      id,
      titulo: 'LOCAL_ONLY_' + id,
      depois: 'LOCAL_ONLY'.repeat(140),
      arquivos: [id + '.mjs'],
      teste: file,
      redGreen: ['node', '--test', file],
    })
  }
  assert.equal(ticket(), small)
  const size = Buffer.byteLength(JSON.stringify(plan))
  assert.ok(size > 500_000)
  const expanded = requests({ ...state, plano: plan, fila: plan.tarefas, logs: 'LOCAL_ONLY_LOG' })
  expanded.forEach((text, i) => assert.ok(text === baseline[i], labels[i] + ' included unrelated state'))
  t.diagnostic('300-card plan · ' + size + ' UTF-8 bytes · no change to the six requests')
})
