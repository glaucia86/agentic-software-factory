import test from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { git, obj, ref } from '../motor/lib/base.mjs'
import { entrada, produzir } from '../motor/lib/doctor/entrada.mjs'
import { executar } from '../motor/lib/fluxo.mjs'
import { prepararLab, operarios } from '../motor/lib/laboratorio.mjs'

const fields = ['desconto', 'frete']
const expected = ['desconto = 1000', 'frete = 0']
const task = {
  arquivos: fields.map((x) => x + '.mjs'),
  teste: 'loja.test.mjs',
  redGreen: ['node', '--test', 'loja.test.mjs'],
  falha: 'Missing volume discount',
  referencia: 'AC-001 AC-002',
  risco: 'medio',
  recursos: [],
  provas: fields.map((x, i) => ({
    criterio: 'AC-00' + (i + 1) + ' [' + x + '.mjs] ' + expected[i],
    comando: ['node', '--test', x + '.test.mjs'],
    esperado: expected[i],
  })),
}
const red = [
  "import {strictEqual} from 'node:assert'",
  "import {desconto} from './desconto.mjs'",
  "import {frete} from './frete.mjs'",
  "strictEqual(desconto(2500, 4), 1000, 'Missing volume discount')",
  "strictEqual(frete(9000), 0, 'Missing free shipping')",
].join('\n')
const solution = [
  'export function desconto(p, n) { return n >= 3 ? Math.round(p * n / 10) : 0 }\n',
  'export function frete(p) { return p >= 9000 ? 0 : 1200 }\n',
]

async function fixture(t, mode) {
  const cwd = mkdtempSync(join(tmpdir(), 'factory-p03-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const lab = prepararLab(cwd),
    plan = obj(lab.plano)
  rmSync(join(cwd, '.factory'), { recursive: true, force: true })
  delete plan.verificacao
  plan.tarefas = [{ ...plan.tarefas[0], ...task }]
  for (const [i, name] of fields.entries()) {
    const expr = i ? 'frete(9000)' : 'desconto(2500,4)'
    writeFileSync(
      join(cwd, name + '.test.mjs'),
      [
        "import test from 'node:test'",
        "import {strictEqual} from 'node:assert'",
        'import {' + name + "} from './" + name + ".mjs'",
        "test('" + expected[i] + "',()=>strictEqual(" + expr + ', ' + (i ? 0 : 1000) + '))',
        i === 0 ? "test('No single item discount',()=>strictEqual(desconto(1000,1),0))" : '',
      ].join('\n'),
    )
    git(cwd, 'add', '--', name + '.test.mjs')
  }
  git(cwd, 'commit', '-qm', 'Independent local criteria')
  const base = ref(cwd, 'HEAD')
  const spec = '# Discounts and shipping\nAC-001 volume discount\nAC-002 free shipping'
  writeFileSync(join(cwd, 'spec.md'), spec)
  writeFileSync(join(cwd, 'PRD.md'), spec)
  await produzir(entrada(cwd), () => {}, {
    cwd,
    soPlano: true,
    aprovar: () => true,
    entrevistar: assert.fail,
    pergunta: () => ({ pergunta: '', recomendacao: '', motivo: '' }),
    documento: assert.fail,
    planejador: () => plan,
    iniciar: assert.fail,
  })
  const actions = [],
    reads = [],
    reviewers = new Set()
  let context
  const fabrica = (log) => {
    const agent = operarios()(log),
      normal = agent.turno
    agent.turno = async (ctx, input) => {
      const { papel, prompt, cwd: w } = input
      if (papel === 'passagem') {
        assert.equal(ctx.escrita, false)
        reads.push(ctx.id)
        const id = prompt.match(/Leitura ([\da-f-]{36})/)[1]
        return { saida: { leitura: mode === 'no receipt' && reads.length > 1 ? 'wrong' : id } }
      }
      if (papel !== 'implementador') {
        reviewers.add(papel)
        if (mode === 'stale approval' && reviewers.size === 4)
          appendFileSync(join(context.dir, 'aprovacoes.json'), ' ')
        return normal(ctx, input)
      }
      const { pedido, etapa, rodada } = JSON.parse(prompt.split('\n').at(-1))
      if (etapa === 'RED' && mode !== 'unverified edits') {
        writeFileSync(join(w, pedido.teste), red)
        return { saida: { resultado: 'OK', resumo: 'Check both outcomes' } }
      }
      actions.push({
        session: ctx.id,
        step: etapa,
        round: rodada,
        files: pedido.arquivos,
        proofs: pedido.provas,
      })
      assert.ok(actions.length <= 5, 'Unexpected retry')
      if (actions.length <= 2 || mode === 'repeat') {
        if (mode === 'unverified edits') appendFileSync(join(w, pedido.teste), '// Draft only\n')
        return { trocar: true, saida: { resultado: 'HANDOFF', resumo: 'No evidence' } }
      }
      const i = actions.length - 3
      if (mode === 'unverified OK') return { saida: { resultado: 'OK', resumo: 'Success claimed' } }
      if (mode === 'same failure') {
        assert.equal(rodada, i + 1)
        assert.deepEqual(pedido.arquivos, i === 0 ? [task.arquivos[0]] : task.arquivos)
        writeFileSync(join(w, task.arquivos[0]), 'export function desconto(){return 1000}\n')
        if (i === 1) writeFileSync(join(w, task.arquivos[1]), solution[1])
        return { saida: { resultado: 'OK', resumo: 'Check quantity boundaries' } }
      }
      assert.equal(rodada, 1)
      assert.deepEqual(pedido.arquivos, [task.arquivos[i]])
      assert.deepEqual(pedido.provas, [task.provas[i]])
      writeFileSync(join(w, task.arquivos[i]), solution[i])
      if (mode === 'outside group') writeFileSync(join(w, task.arquivos[1]), solution[1])
      if (mode === 'changed first' && i === 1) appendFileSync(join(w, task.arquivos[0]), '// Changed\n')
      return { saida: { resultado: 'OK', resumo: 'Group ready for local tests' } }
    }
    return agent
  }
  const run = () =>
    produzir(entrada(cwd), () => {}, {
      cwd,
      planejador: assert.fail,
      iniciar: (c, options) => {
        context = c
        return executar(c, { ...options, simulacao: true, fabrica })
      },
    })
  const state = () => obj(context.estado)
  const receipt = () => existsSync(join(context.e, 'T01', 'implementador', 'handoff.md'))
  const result = () => obj(join(context.e, 'T01', 'resultado.json'))
  const unchanged = () => {
    assert.equal(ref(cwd, 'HEAD'), base)
    assert.equal(ref(cwd, 'factory-local/01'), base)
    assert.deepEqual(
      state().fila.map((x) => x.id),
      ['T01'],
    )
  }
  return { run, actions, reads, reviewers, state, receipt, result, unchanged, cwd, base }
}

test('P03 · two unverified file edits do not buy more handoffs', async (t) => {
  const f = await fixture(t, 'unverified edits')
  await assert.rejects(f.run(), /Duas trocas/)
  assert.equal(f.actions.length, 2)
  assert.equal(f.state().status, 'BLOQUEADA')
  assert.equal(f.state().atual.semAvanco.implementador, 2)
  assert.equal(f.receipt(), true)
  f.unchanged()
})

test('P03 · one serial split retains the card, approved proofs, frozen RED and independent final gates', async (t) => {
  const f = await fixture(t, 'success')
  const output = await f.run()
  assert.equal(output.status, 'AGUARDA_ACEITE')
  assert.equal(output.fila.length, 1)
  assert.equal(output.fila[0].estado, 'VERIFICADA_LOCAL')
  assert.equal(output.fila[0].rodadas, 1)
  assert.equal(f.actions.length, 4)
  assert.equal(new Set(f.actions.map((x) => x.session)).size, 4)
  assert.equal(f.reads.length, 2)
  assert.equal(f.receipt(), false)
  assert.equal(f.reviewers.size, 4)
  assert.equal(ref(f.cwd, 'HEAD'), f.base)
  const result = f.result()
  assert.equal(result.subdivisao.rodada, 1)
  assert.equal(result.subdivisao.provas.length, 1)
  assert.equal(result.subdivisao.provas[0].resultado, 'PASS')
  assert.equal(result.smoke.resultado, 'PASS')
  for (const type of ['RED', 'GREEN', 'criterio-1', 'criterio-2', 'suite', 'reversao-git']) {
    const p = result.provas.find((x) => x.tipo === type)
    assert.ok(p?.resultado === 'PASS' && p.sha === result.sha && p.base === f.base)
  }
  assert.equal(ref(f.cwd, 'factory-local/01'), result.sha)
})

test('P03 · a failed partial proof consumes the original budget and its repeated cause stops early', async (t) => {
  const f = await fixture(t, 'same failure')
  await assert.rejects(f.run(), /Mesma causa/)
  f.unchanged()
  const { atual, status } = f.state()
  assert.equal(status, 'BLOQUEADA')
  assert.equal(atual.rodada, 2)
  assert.equal(atual.subdivisao.rodada, 1)
  assert.equal(atual.falhas.length, 2)
  assert.equal(atual.falhas[0].causa, atual.falhas[1].causa)
  assert.equal(f.actions.length, 4)
})

for (const [mode, expected, attempts] of [
  ['no receipt', /confirmou a leitura/, 2],
  ['repeat', /Duas trocas/, 3],
  ['unverified OK', /subdivisão/i, 3],
  ['outside group', /escopo|Arquivo inesperado|subdivisão/i, 3],
  ['changed first', /subdivisão/i, 4],
  ['stale approval', /PRD|SPEC|Review/, 4],
])
  test('P03 · no integration on ' + mode, async (t) => {
    const f = await fixture(t, mode)
    await assert.rejects(f.run(), expected)
    f.unchanged()
    assert.equal(f.actions.length, attempts)
    if (mode === 'no receipt' || mode === 'repeat') assert.equal(f.receipt(), true)
    if (mode === 'unverified OK') {
      assert.equal(f.state().status, 'BLOQUEADA')
      assert.equal(f.state().atual.semAvanco.implementador, 2)
      assert.equal(f.state().atual.subdivisao.provas.length, 0)
    }
    if (mode === 'stale approval') assert.equal(f.reviewers.size, 4)
  })

test('P03 · an uncertain or high-risk contract has no automatic partition', async () => {
  const { grupos } = await import('../motor/lib/subdivisao.mjs')
  assert.equal(grupos(task).length, 2)
  const [a, b] = task.provas
  for (const patch of [
    { provas: [a] },
    { provas: [a, a] },
    { provas: [a, { ...b, comando: a.comando }] },
    { provas: [a, { ...b, criterio: 'AC-002 [other.mjs] unknown' }] },
    { provas: [a, { ...b, comando: ['npm', 'ci'] }] },
    { provas: [a, { ...b, comando: ['node', '--test', 'https://example.org/tests'] }] },
    { provas: [a, { ...b, criterio: 'AC-002 [frete.mjs] also AC-001' }] },
    { provas: [a, { ...b, criterio: 'AC-002 unknown' }] },
    { referencia: 'AC-001 AC-002 AC-003' },
    { arquivos: [...task.arquivos, 'other.mjs'] },
    { risco: 'alto' },
    { recursos: ['shared'] },
    { recursos: undefined },
  ])
    assert.equal(grupos({ ...task, ...patch }), undefined)
})
