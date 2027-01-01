import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, writeFileSync, readFileSync, appendFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { git, hash, ler, obj, contexto } from '../motor/lib/base.mjs'
import { entrada, produzir } from '../motor/lib/doctor/entrada.mjs'
import { planos } from '../motor/lib/fluxo.mjs'

const paused = { codigo: 'PAUSA_DOCUMENTO' }
const prd = '# Find tasks\n@AC-001\nGiven two open tasks, show the two tasks.'
const spec = '# Contract\nAC-001 · Show open tasks through the public filter.'
const done = { pergunta: '', recomendacao: '', motivo: '' }
const gap = {
  pergunta: 'What if there are none?',
  recomendacao: 'Show an empty state.',
  motivo: 'An empty screen is ambiguous.',
}
function project(t, source = 'both') {
  const cwd = mkdtempSync(join(tmpdir(), 'review-flow-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  git(cwd, 'init', '-q', '-b', 'review')
  git(
    cwd,
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-qm',
    'base',
    '--allow-empty',
  )
  if (source !== 'spec') writeFileSync(join(cwd, 'PRD.md'), prd)
  if (source !== 'prd') writeFileSync(join(cwd, 'spec.md'), spec)
  const c = contexto(cwd, '01'),
    log = []
  const plan = obj(new URL('../motor/exemplo/plano.json', import.meta.url))
  plan.base = 'review'
  for (const task of plan.tarefas) task.referencia = 'AC-001 · public filter'
  const run = (over = {}, emit = () => {}) =>
    produzir(entrada(cwd), emit, {
      cwd,
      soPlano: true,
      iniciar: assert.fail,
      documento: async (_, stage) => {
        log.push('write ' + stage)
        return { markdown: stage === 'SPEC' ? spec : prd, pendencias: [] }
      },
      aprovar: async ({ fase, markdown, digest }) => {
        assert.equal(hash(markdown), digest)
        log.push(fase)
        return true
      },
      pergunta: async () => {
        log.push('grill')
        return done
      },
      entrevistar: assert.fail,
      planejador: async () => {
        log.push('slices')
        return plan
      },
      ...over,
    })
  return { c, cwd, log, run, plan }
}
test('Existing PRD and SPEC require two actual decisions. Blank, text and truthy values cannot approve', async (t) => {
  const { run, c, log } = project(t)
  for (const value of [undefined, 'yes', {}, false]) {
    await assert.rejects(run({ aprovar: async () => value }), paused)
    assert.deepEqual(log, [])
    assert.ok(!existsSync(c.dir))
  }
  await assert.rejects(run({ aprovar: async ({ fase }) => fase === 'PRD' }), paused)
  assert.deepEqual(log, ['grill'])
  assert.ok(!existsSync(c.dir))
  await run()
  assert.deepEqual(log, ['grill', 'SPEC', 'slices'])
  assert.equal(ler(c.spec), spec)
  const receipt = ler(join(c.dir, 'aprovacoes.json'))
  assert.ok(receipt.includes(hash(prd)) && receipt.includes(hash(spec)))
  assert.doesNotMatch(receipt, /two open tasks|public filter/)
  assert.ok(!git(c.r, 'ls-files', '--others', '--exclude-standard').includes('.factory'))
})
test('The controller needs an interactive review before it contacts any author or planner', async (t) => {
  for (const source of ['prd', 'spec', 'both']) {
    const { run, c, log } = project(t, source)
    await assert.rejects(run({ aprovar: undefined, entrevistar: undefined }), /PRD/)
    assert.ok(!existsSync(c.dir))
    assert.deepEqual(log, [])
  }
})
test('Technical question survives a pause. A complete answer leads to a single revised SPEC and no repeated approval', async (t) => {
  const { run, c, log } = project(t, 'prd')
  const question = async (_, q) => {
    log.push('grill ' + q.respostas.length)
    return q.respostas.length ? done : gap
  }
  await assert.rejects(run({ pergunta: question, entrevistar: async () => '' }), paused)
  assert.deepEqual(log, ['PRD', 'write SPEC', 'grill 0'])
  const response = 'Display “All done”.'
  const updated = spec + '\n' + response
  let draft
  await assert.rejects(
    run({
      pergunta: question,
      entrevistar: async ({ pergunta }) => {
        assert.equal(pergunta, gap.pergunta)
        return response
      },
      documento: async (_, stage, input) => {
        assert.equal(stage, 'SPEC')
        assert.deepEqual(input.respostas, [
          { pergunta: gap.pergunta, recomendacao: gap.recomendacao, resposta: response },
        ])
        return { markdown: updated, pendencias: [] }
      },
      aprovar: async ({ fase, markdown, caminho }) => {
        assert.equal(fase, 'SPEC')
        assert.equal(markdown, updated)
        draft = caminho
        return false
      },
    }),
    paused,
  )
  assert.deepEqual(log, ['PRD', 'write SPEC', 'grill 0', 'grill 1'])
  assert.equal(ler(join(c.r, draft)), updated)
  assert.ok(!existsSync(c.dir))
  await run()
  assert.deepEqual(log.slice(-2), ['SPEC', 'slices'])
  assert.equal(ler(c.spec), updated)
  assert.ok(ler(join(c.dir, 'respostas-grill-me-tech.md')).includes(response))
  for (const f of ['aprovacoes.json', 'origem.json', 'contexto.json'])
    assert.ok(!ler(join(c.dir, f)).includes(response))
})
test('Changing reviewed bytes while deciding prevents sending the next prompt or saving a plan', async (t) => {
  for (const target of ['PRD', 'SPEC', 'plan']) {
    const { c, run, plan, log } = project(t)
    let draft
    function change() {
      appendFileSync(draft, '\nChanged concurrently.')
    }
    await assert.rejects(
      run({
        aprovar: async ({ fase, caminho }) => {
          draft = join(c.r, caminho)
          if (fase === target) change()
          return true
        },
        planejador: async () => {
          assert.equal(target, 'plan')
          change()
          return plan
        },
      }),
      /mudou|changed/i,
    )
    assert.equal(existsSync(c.dir), false)
    if (target === 'PRD') assert.deepEqual(log, [])
  }
})
test('Editing a paused PRD draft invalidates dependent approval and questions. Original file stays intact', async (t) => {
  const { run, c, log } = project(t, 'prd')
  let draft
  await assert.rejects(
    run({
      aprovar: async ({ fase, caminho }) => {
        if (fase === 'PRD') draft = join(c.r, caminho)
        return fase === 'PRD'
      },
    }),
    paused,
  )
  appendFileSync(draft, '\nOnly pending items.')
  await run()
  assert.deepEqual(log, ['write SPEC', 'grill', 'PRD', 'write SPEC', 'grill', 'SPEC', 'slices'])
  assert.equal(ler(join(c.r, 'PRD.md')), prd)
  assert.match(ler(join(c.dir, 'PRD.md')), /Only pending/)
})
test('A change to the PRD, transcript or approval blocks direct execution of saved cards', async (t) => {
  const { c, run } = project(t)
  await run()
  for (const name of [
    'PRD.md',
    'respostas-grill-me-tech.md',
    'aprovacoes.json',
    'origem.json',
    'implementation-slices.md',
    'plano.json',
  ]) {
    const file = join(c.dir, name),
      before = readFileSync(file)
    appendFileSync(file, ' ')
    assert.throws(() => planos(c))
    writeFileSync(file, before)
    assert.doesNotThrow(() => planos(c))
  }
  appendFileSync(join(c.r, 'PRD.md'), '\nNew business rule.')
  assert.throws(() => planos(c))
  await assert.rejects(async () => run())
})
test('A missing or invented acceptance ID cannot produce an approved implementation plan', async (t) => {
  for (const wrong of ['prose only', 'AC-001 and AC-002']) {
    const { plan, c, run } = project(t)
    plan.tarefas[0].referencia = wrong
    await assert.rejects(run(), /AC-00/)
    assert.ok(!existsSync(c.dir))
  }
})
test('A pair of approvals never authorizes implementation on the same request', async (t) => {
  const { run, c } = project(t)
  await assert.rejects(run({ soPlano: false }), /revi|plano|aprova/i)
  assert.ok(!existsSync(c.estado))
})
test('The public command rejects piped approval for planning and for a prepared external plan', async (t) => {
  const { cwd, plan } = project(t)
  writeFileSync(join(cwd, 'external.json'), JSON.stringify(plan))
  const bin = fileURLToPath(new URL('../motor/fabrica.mjs', import.meta.url))
  for (const args of [
    ['planejar', '11', 'spec.md'],
    ['importar', '12', 'spec.md', 'external.json'],
  ]) {
    const r = spawnSync(process.execPath, [bin, ...args], {
      cwd,
      input: 'G\nPRD\nSPEC\nA\n',
      encoding: 'utf8',
      timeout: 10000,
    })
    assert.equal(r.status, 1)
    assert.match(r.stderr, /terminal|TTY/i)
    assert.ok(!existsSync(join(cwd, '.factory', 'sprint-' + args[1])))
  }
})

test('Slicing must cover every approved AC in the selected scope', async (t) => {
  const { plan, run, c } = project(t)
  writeFileSync(join(c.r, 'spec.md'), spec + '\nAC-002 · Clearing the filter restores all tasks.')
  plan.tarefas[1].referencia = 'AC-002 · Restore all'
  plan.escopo = ['T01']
  await assert.rejects(run(), /AC-002/)
  assert.ok(!existsSync(c.dir))
})

test('An unreferenced ticket cannot hide behind another ticket with the right ID', async (t) => {
  const { plan, run, c } = project(t)
  plan.tarefas[1].referencia = 'Unrelated proposal'
  await assert.rejects(run(), /T02.*AC-/)
  assert.ok(!existsSync(c.dir))
})

test('A repeated technical question cannot silently consume the interview or create tickets', async (t) => {
  const { run, c } = project(t)
  let questions = 0
  await assert.rejects(
    run({
      pergunta: () => gap,
      entrevistar: () => {
        questions++
        return 'Keep it empty.'
      },
    }),
    /Repeated question/,
  )
  assert.equal(questions, 1)
  assert.ok(!existsSync(c.dir))
})

test('A new project location cannot inherit approval by copying the local sprint folder', async (t) => {
  const { cpSync } = await import('node:fs')
  const source = project(t),
    other = project(t)
  await source.run()
  cpSync(source.c.dir, other.c.dir, { recursive: true })
  assert.throws(() => planos(other.c), /PRD/)
})

test('A supplied PRD with acceptance identifiers cannot lose a criterion in the derived spec', async (t) => {
  const { c, run, log } = project(t, 'prd')
  await assert.rejects(
    run({
      documento: () => ({
        markdown: '# Contract\nAC-002 · Show open tasks through the public filter.',
        pendencias: [],
      }),
    }),
    /AC-001/,
  )
  assert.deepEqual(log, ['PRD', 'grill'])
  assert.ok(!existsSync(c.dir))
})
