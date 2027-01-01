import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { git, hash, ler, obj, ref } from '../motor/lib/base.mjs'
import { Codex } from '../motor/lib/codex.mjs'
import { entrada, produzir } from '../motor/lib/doctor/entrada.mjs'
import { executar } from '../motor/lib/fluxo.mjs'
import { operarios } from '../motor/lib/laboratorio.mjs'

// A thin slice of the Factory playground. Only authors, reviewers and keyboard
// input are scripted. Git, worktrees, tests and the integration check are real.
const interview = '# Product interview\nShow pending tasks, then return to the complete list.\n'
const prd = `# Filter the task list
@AC-001
Scenario: Hide completed tasks
  Given A is open and B is done
  When I select Pending
  Then I see only A
@AC-002
Scenario: Show all tasks again
  Given I just selected Pending
  When I select All
  Then I see A and B with their original completion states
`
const draft = `---
title: Filter the task list
date_created: 2026-01-01
---
# Visible tasks
## 1. Scope
Show pending or all tasks on the local list.
## 2. Definitions
Pending means done is false.
## 3. Requirements
REQ-001 hides completed tasks. REQ-002 restores every task.
## 4. Interface
visible(tasks, filter) returns visible items from the original list.
## 5. Acceptance
AC-001 → REQ-001 → TEST-001. Select Pending and compare the visible task IDs.
AC-002 → REQ-002 → TEST-002. Select All and compare the two original tasks.
## 6. Tests
TEST-001 covers Pending. TEST-002 covers the return to All.
## 7. Rationale
Checking IDs reveals a substitution that a count could miss.
## 8. Dependencies
Use a local Node runtime and synthetic tasks.
## 9. Examples
Only A is pending. All contains A and B.
## 10. Validation
Repeat both checks on the local candidate and discard the temporary clone.
## 11. References
PRD.md
`
const question = {
  pergunta: 'How will the filter preserve the task collection?',
  recomendacao: 'Derive a view of the list.',
  motivo: 'The second scenario must still see the hidden task.',
}
const answer = 'Use Array.filter on the original collection.'
const spec = draft.replace('## 5.', answer + '\n## 5.')
const empty = { pergunta: '', recomendacao: '', motivo: '' }
const fail = 'Pending still includes B'
const items = "const tasks = [{ id: 'A', done: false }, { id: 'B', done: true }]"
const prefix = `import assert from 'node:assert/strict'
import { visible } from './tasks.mjs'
${items}
`
const regression =
  prefix + `assert.deepEqual(visible(tasks, 'pending').map(t => t.id), ['A'], '${fail}')\n`
const implementation = `export function visible(tasks, filter) {
  return filter === 'pending' ? tasks.filter(t => !t.done) : tasks
}
`

function project(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'factory-approval-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  git(cwd, 'init', '-q', '-b', 'rehearsal')
  for (const [key, value] of Object.entries({
    'user.name': 'Test',
    'user.email': 'test@example.invalid',
    'commit.gpgsign': 'false',
    'core.hooksPath': join(cwd, '.git', 'empty'),
    'core.autocrlf': 'false',
  }))
    git(cwd, 'config', key, value)
  writeFileSync(join(cwd, 'tasks.mjs'), 'export const visible = tasks => tasks\n')
  // Independent public checks are present in the base and outside the writer's scope.
  writeFileSync(
    join(cwd, 'pending.test.mjs'),
    prefix +
      `import test from 'node:test'
test('AC-001 pending only', () => {
  assert.deepEqual(visible(tasks, 'pending'), [{ id: 'A', done: false }])
})
`,
  )
  writeFileSync(
    join(cwd, 'all.test.mjs'),
    prefix +
      `import test from 'node:test'
test('AC-002 all restored', () => {
  const before = structuredClone(tasks)
  visible(tasks, 'pending')
  assert.deepEqual(visible(tasks, 'all'), before)
  assert.deepEqual(tasks, before)
})
`,
  )
  git(cwd, 'add', '--', '.')
  git(cwd, 'commit', '-qm', 'Playground list with independent checks')
  writeFileSync(join(cwd, 'respostas-grill-me.md'), interview)
  const dir = join(cwd, '.factory', 'sprint-01')
  return { cwd, dir, base: ref(cwd, 'HEAD') }
}

function plan() {
  return {
    versao: 1,
    base: 'rehearsal',
    escopo: 'TODOS',
    tarefasParalelas: 1,
    validacoesFinais: [],
    preparar: [],
    suite: [['node', '--test']],
    smoke: ['node', '--test'],
    checks: [],
    responsaveis: [],
    tarefas: [
      {
        id: 'T01',
        titulo: 'Filter the task list',
        quem: 'Playground user',
        antes: fail,
        depois: 'Only A is pending. All restores A and B.',
        fora: 'Persistence',
        risco: 'baixo',
        reversao: 'Restore the previous list function.',
        depende: [],
        referencia: 'AC-001 · REQ-001 · TEST-001, AC-002 · REQ-002 · TEST-002',
        arquivos: ['tasks.mjs'],
        recursos: [],
        teste: 'visible.test.mjs',
        falha: fail,
        redGreen: ['node', '--test', 'visible.test.mjs'],
        provas: [
          {
            criterio: 'AC-001 pending only',
            comando: ['node', '--test', 'pending.test.mjs'],
            esperado: 'AC-001 pending only',
          },
          {
            criterio: 'AC-002 all restored',
            comando: ['node', '--test', 'all.test.mjs'],
            esperado: 'AC-002 all restored',
          },
        ],
      },
    ],
  }
}

function script(t, cwd, steps) {
  let answered = false
  const catalog = ['to-prd', 'create-specification', 'grill-me', 'to-tickets'].map((name) => ({
    name,
    enabled: true,
    path: join(cwd, name, 'SKILL.md'),
  }))
  for (const method of ['conectar', 'fechar']) t.mock.method(Codex.prototype, method, async () => {})
  t.mock.method(Codex.prototype, 'listarSkills', async () => catalog)
  t.mock.method(Codex.prototype, 'nova', async (options) => options)
  t.mock.method(Codex.prototype, 'turno', async (thread, { skills, prompt }) => {
    assert.equal(thread.escrita, false)
    assert.equal(skills.length, 1)
    if (skills[0].name === 'to-prd') {
      steps.push('PRD')
      assert.ok(prompt.includes('Show pending tasks'))
      return { saida: { markdown: prd, pendencias: [] } }
    }
    assert.ok(!prompt.includes('Show pending tasks, then return'))
    if (skills[0].name === 'create-specification') {
      steps.push('SPEC')
      assert.ok(prompt.includes('Hide completed tasks'))
      if (answered) assert.ok(prompt.includes(answer))
      return { saida: { markdown: answered ? spec : draft, pendencias: [] } }
    }
    if (skills[0].name === 'grill-me') {
      assert.ok(prompt.includes('visible(tasks, filter)'))
      if (answered) assert.ok(prompt.includes(answer))
      return { saida: answered ? empty : question }
    }
    assert.equal(skills[0].name, 'to-tickets')
    assert.deepEqual(steps, ['PRD', 'review PRD', 'SPEC', 'question', 'SPEC', 'review SPEC'])
    steps.push('slices')
    assert.ok(prompt.includes(answer))
    return { saida: plan() }
  })
  return {
    cwd,
    soPlano: true,
    iniciar: assert.fail,
    entrevistar({ pergunta, recomendacao, motivo, numero }) {
      steps.push('question')
      assert.deepEqual({ pergunta, recomendacao, motivo }, question)
      assert.equal(numero, 1)
      answered = true
      return answer
    },
    aprovar({ fase, markdown, digest, caminho }) {
      steps.push('review ' + fase)
      assert.equal(markdown, fase === 'PRD' ? prd : spec)
      assert.equal(digest, hash(markdown))
      assert.equal(ler(join(cwd, caminho)), markdown)
      return true
    },
  }
}

test('Factory rehearsal · two human gates, technical interview and independent checks at the local destination', async (t) => {
  const { cwd, dir, base } = project(t)
  const steps = []
  const result = await produzir(entrada(cwd), () => {}, script(t, cwd, steps))
  assert.deepEqual(steps, ['PRD', 'review PRD', 'SPEC', 'question', 'SPEC', 'review SPEC', 'slices'])
  assert.equal(result.tarefas.length, 1)
  assert.equal(ler(join(dir, 'PRD.md')), prd)
  assert.equal(ler(join(dir, 'spec.md')), spec)
  assert.deepEqual(
    obj(join(dir, 'contexto.json')).etapas.flatMap((entry) => entry.solicitadas),
    ['to-prd', 'create-specification', 'grill-me', 'grill-me', 'create-specification', 'to-tickets'],
  )
  assert.ok(ler(join(dir, 'respostas-grill-me-tech.md')).includes(answer))
  const receipt = ler(join(dir, 'aprovacoes.json'))
  for (const content of [prd, spec]) assert.ok(receipt.includes(hash(content)))
  for (const text of [answer, question.pergunta, 'Hide completed tasks'])
    assert.ok(!receipt.includes(text))
  assert.match(ler(join(dir, 'tickets/T01.md')), /AC-001.*AC-002/s)
  assert.deepEqual(
    obj(join(dir, 'dependencias.json')).tarefas.map((task) => task.id),
    ['T01'],
  )
  assert.equal(existsSync(join(dir, 'execucao/estado.json')), false)
  assert.equal(ref(cwd, 'refs/heads/factory-local/01'), '')

  const fabrica = (log) => {
    const local = operarios()(log)
    const review = local.turno
    local.turno = async (session, options) => {
      if (options.papel !== 'implementador') return review(session, options)
      assert.equal(session.escrita, true)
      const { etapa } = JSON.parse(options.prompt.split('\n').at(-1))
      assert.notEqual(options.cwd, cwd)
      assert.ok(['RED', 'CONSTRUIR'].includes(etapa))
      const red = etapa === 'RED'
      writeFileSync(
        join(options.cwd, red ? 'visible.test.mjs' : 'tasks.mjs'),
        red ? regression : implementation,
      )
      return { saida: { resultado: 'OK', resumo: 'Local fixture.' } }
    }
    return local
  }
  await produzir(entrada(cwd), () => {}, {
    cwd,
    planejador: assert.fail,
    documento: assert.fail,
    pergunta: assert.fail,
    entrevistar: assert.fail,
    aprovar: assert.fail,
    iniciar: (c, options) => executar(c, { ...options, simulacao: true, fabrica }),
  })
  const state = obj(join(dir, 'execucao/estado.json'))
  const card = obj(join(dir, 'execucao/T01/resultado.json'))
  const target = ref(cwd, 'refs/heads/factory-local/01')
  assert.equal(state.status, 'AGUARDA_ACEITE')
  assert.equal(state.repo, null)
  assert.equal(ref(cwd, 'HEAD'), base)
  assert.notEqual(target, base)
  assert.equal(state.ponta, target)
  assert.equal(card.sha, target)
  assert.equal(card.smoke.integrada, target)
  assert.equal(card.smoke.codigo, 0)
  assert.ok(card.provas.some((p) => p.tipo === 'RED' && p.codigo !== 0 && p.observado.includes(fail)))
  assert.ok(card.provas.some((p) => p.tipo === 'GREEN' && p.codigo === 0 && p.sha === target))
  for (const id of ['AC-001', 'AC-002']) {
    assert.ok(card.provas.some((p) => p.sha === target && p.codigo === 0 && p.observado.includes(id)))
    assert.ok(card.smoke.observado.includes(id))
  }
  assert.equal(git(cwd, 'diff', '--name-only', base, target), 'tasks.mjs\nvisible.test.mjs')
  assert.equal(ler(join(cwd, 'respostas-grill-me.md')), interview)
})

for (const gate of ['PRD', 'SPEC']) {
  test(
    'Factory rehearsal · pausing at ' + gate + ' leaves the original interview and no slices',
    async (t) => {
      const { cwd, dir, base } = project(t)
      const steps = []
      const options = script(t, cwd, steps)
      const review = options.aprovar
      options.aprovar = (input) => review(input) && input.fase !== gate
      await assert.rejects(
        produzir(entrada(cwd), () => {}, options),
        { codigo: 'PAUSA_DOCUMENTO' },
      )
      assert.equal(steps.at(-1), 'review ' + gate)
      assert.ok(!steps.includes('slices'))
      assert.equal(existsSync(join(dir, 'implementation-slices.md')), false)
      assert.equal(ler(join(cwd, 'respostas-grill-me.md')), interview)
      assert.equal(ref(cwd, 'HEAD'), base)
    },
  )
}

test('Factory rehearsal · resuming at the first PRD preserves the authoring record without another provider call', async (t) => {
  const { cwd, dir } = project(t)
  const steps = []
  const options = script(t, cwd, steps)
  await assert.rejects(
    produzir(entrada(cwd), () => {}, {
      ...options,
      aprovar: ({ fase }) => {
        assert.equal(fase, 'PRD')
        return false
      },
    }),
    { codigo: 'PAUSA_DOCUMENTO' },
  )
  assert.deepEqual(steps, ['PRD'])
  await produzir(entrada(cwd), () => {}, options)
  const stages = obj(join(dir, 'contexto.json')).etapas
  assert.deepEqual(
    stages.map((s) => s.fase),
    ['PRD', 'SPEC', 'GRILL', 'GRILL', 'SPEC', 'SLICES'],
  )
  assert.deepEqual(stages[0].solicitadas, ['to-prd'])
})
