import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { prepararLab as prepareFixture } from '../motor/lib/laboratorio.mjs'
import { git } from '../motor/lib/base.mjs'
import { executar as run } from '../motor/lib/fluxo.mjs'
import { entrada as getInput, produzir as processInput } from '../motor/lib/doctor/entrada.mjs'
import { guideSetup } from '../motor/lib/doctor/setup.mjs'
import { boardLane, renderBoard } from '../src/ui/kanban.mts'

const cases = [
  {
    stack: 'Python',
    name: 'lookup.py',
    test: 'test_lookup.py',
    manifest: 'pyproject.toml',
    architecture: 'RAG',
    command: [process.platform === 'win32' ? 'python' : 'python3', '-m', 'unittest', 'test_lookup.py'],
    expected: 'evidence found',
    initial: 'def lookup(key):\n    return None\n',
    green: "def lookup(key):\n    return {'sample': 'doc1'}.get(key)\n",
    red: "import unittest\nfrom lookup import lookup\nclass Test(unittest.TestCase):\n    def test_source(self):\n        self.assertEqual(lookup('sample'), 'doc1', 'missing reference')\n        self.assertIsNone(lookup('unknown'))\n        print('evidence found')\n",
  },
  {
    stack: 'TypeScript',
    name: 'tool.ts',
    test: 'tool.test.ts',
    manifest: 'package.json',
    architecture: 'MCP',
    command: ['node', '--test', 'tool.test.ts'],
    expected: 'evidence found',
    initial: 'export function allowed(name:string){ return false }\n',
    green: 'export function allowed(name:string){return name==="read"}\n',
    red: "import test from 'node:test'\nimport assert from 'node:assert/strict'\nimport {allowed} from './tool.ts'\ntest('evidence found',()=>{assert.equal(allowed('read'),true,'missing reference');assert.equal(allowed('write'),false)})\n",
  },
]
for (const example of cases)
  test('native lifecycle · ' + example.stack + ' · ' + example.architecture, async (t) => {
    const root = mkdtempSync(join(tmpdir(), 'factory-local-'))
    t.after(() => rmSync(root, { force: true, recursive: true }))
    const c = prepareFixture(root)
    const plan = JSON.parse(readFileSync(c.plano, 'utf8'))
    rmSync(join(root, '.factory'), { recursive: true })
    git(root, 'rm', '-q', '--', '*.mjs')
    writeFileSync(
      join(root, example.manifest),
      example.stack === 'Python' ? '[project]\nname="demo"\n' : '{"type":"module"}',
    )
    writeFileSync(join(root, example.name), example.initial)
    git(root, 'add', '--', example.name, example.manifest)
    git(root, 'commit', '-qm', 'Test fixture')
    const base = git(root, 'rev-parse', 'HEAD')
    const spec = '# ' + example.architecture + '\nVerify the reference and reject unknown input.'
    writeFileSync(join(root, 'spec.md'), spec)
    const prd =
      '# Lookup\n@AC-001\nScenario: Verify\nGiven a known reference\nWhen queried\nThen return only the known reference'
    const proof = {
      comando: example.command,
      criterio: 'Returns only the known reference',
      esperado: example.expected,
    }
    const task = {
      ...plan.tarefas[0],
      titulo: 'Only known references',
      referencia: 'AC-001 · Returns only the known reference',
      teste: example.test,
      arquivos: [example.name],
      redGreen: example.command,
      falha: 'missing reference',
      provas: [proof],
    }
    delete plan.verificacao
    Object.assign(plan, {
      suite: [example.command],
      smoke: example.command,
      tarefas: [task],
      tarefasParalelas: 1,
    })
    const stages = [],
      reviews = new Set()
    const factory = () => ({
      async conectar() {
        return 'fixture'
      },
      async nova({ escrita }) {
        return { id: randomUUID(), escrita, modelo: 'fixture' }
      },
      async soltar() {},
      async repouso() {},
      async fechar() {},
      interromper() {},
      async turno(session, { papel: role, prompt, cwd }) {
        const request = JSON.parse(prompt.split('\n').at(-1))
        if (role === 'implementador') {
          assert.ok(session.escrita)
          stages.push(request.etapa)
          const red = request.etapa === 'RED'
          writeFileSync(join(cwd, red ? example.test : example.name), red ? example.red : example.green)
          return { saida: { resultado: 'OK', resumo: 'Test fixture' }, trocar: false }
        }
        assert.ok(!session.escrita)
        reviews.add(role)
        return {
          saida: {
            resultado: 'APROVADO',
            sha: request.sha,
            base: request.base,
            nota: 5,
            bloqueios: [],
            resumo: 'Simulated review',
          },
          trocar: false,
        }
      },
    })
    const decisions = []
    const preview = await processInput(getInput(root), () => {}, {
      cwd: root,
      soPlano: true,
      documento: (_, phase, source) => {
        assert.equal(phase, 'PRD')
        assert.equal(source.spec, spec)
        return { markdown: prd, pendencias: [] }
      },
      aprovar: ({ fase, markdown }) => {
        assert.equal(markdown, fase === 'PRD' ? prd : spec)
        decisions.push(fase)
        return true
      },
      pergunta: (_, input) => {
        assert.equal(input.prd, prd)
        assert.equal(input.spec, spec)
        decisions.push('interview')
        return { pergunta: '', recomendacao: '', motivo: '' }
      },
      entrevistar: assert.fail,
      planejador: () => {
        assert.deepEqual(decisions, ['PRD', 'interview', 'SPEC'])
        return plan
      },
      iniciar: assert.fail,
    })
    assert.equal(preview.tarefas.length, 1)
    assert.deepEqual(stages, [])
    const result = await processInput(getInput(root), () => {}, {
      cwd: root,
      planejador: assert.fail,
      iniciar: (context, options) => run(context, { ...options, simulacao: true, fabrica: factory }),
    })
    assert.equal(result.status, 'AGUARDA_ACEITE')
    assert.equal(result.fila[0].estado, 'VERIFICADA_LOCAL')
    assert.deepEqual(stages, ['RED', 'CONSTRUIR'])
    assert.equal(reviews.size, 4)
    assert.equal(git(root, 'rev-parse', 'main'), base)
    assert.equal(git(root, 'show', 'factory-local/01:' + example.name).trim(), example.green.trim())
  })

test('wizard requires separate consent before cloud planning and implementation', async () => {
  for (const [answers, expected] of [
    [[''], []],
    [['G', ''], ['plan']],
    [
      ['G', 'A'],
      ['plan', 'implement'],
    ],
  ]) {
    const events = [],
      seen = []
    await guideSetup(
      {
        ask: async () => answers.shift(),
        inspect: () => ({ context: 'Example', guides: 'Local', checks: 'Tests', skills: 'Internal' }),
        notify: (stage) => seen.push(stage),
        plan: async () => {
          events.push('plan')
          return { tarefas: [], planVersion: 'fixture', manualReview: false }
        },
        implement: async () => {
          events.push('implement')
        },
      },
      { id: '01', spec: 'Example', origem: { tipo: 'SPEC' } },
    )
    assert.ok(seen.includes('PRIVACIDADE'))
    assert.deepEqual(events, expected)
  }
})
test('board follows the checkpoint and distinguishes local verification from remote integration', () => {
  const task = { id: 'T01', titulo: 'Example', estado: 'PENDENTE' },
    data = { itens: [task], status: 'PRONTA', foco: 'T01', atual: 'T01' }
  assert.equal(boardLane(task, data), 0)
  task.etapa = 'RED'
  assert.equal(boardLane(task, data), 1)
  task.etapa = 'REVISAR'
  assert.equal(boardLane(task, data), 2)
  data.status = 'PAUSADA'
  assert.equal(boardLane(task, data), 3)
  task.estado = 'VERIFICADA_LOCAL'
  assert.equal(boardLane(task, data), 4)
  assert.match(
    renderBoard(data, true, (x) => x),
    /Validado localmente/,
  )
  task.estado = 'INTEGRADA'
  assert.match(
    renderBoard(data, true, (x) => x),
    />Integrado</,
  )
})
test('the board keeps the same card in delivery through CI and waits for proof of integration', () => {
  const task = { id: 'T18', titulo: 'Exportar relatório', estado: 'EM_EXECUCAO' }
  const data = { itens: [task], status: 'RODANDO', foco: task.id, atual: task.id }
  function check(lane, caption) {
    const html = renderBoard(data, true, (text) => text)
    const section = html.split('aria-label="' + lane + '"')[1]?.split('</section>')[0] || ''
    assert.equal(html.match(/data-card="T18"/g)?.length, 1)
    assert.ok(section.includes('data-card="T18"'), 'Expected ' + lane + ' for ' + task.etapa)
    assert.ok(section.includes(caption), 'Expected ' + caption)
  }
  task.etapa = 'PUBLICAR'
  check('Entrega', 'Abrindo PR')
  task.etapa = 'ACOMPANHAR'
  task.entrega = { pr: 72, remoto: 'ci' }
  check('Entrega', 'PR #72 · CI')
  task.entrega.pedido = true
  check('Entrega', 'PR #72 · Merge solicitado')
  task.etapa = 'POS_MERGE'
  check('Entrega', 'Pós-merge')
  task.etapa = 'RETORNO'
  check('Validação', 'Retorno do PR')
  task.etapa = 'LIMITE'
  check('Em pausa', 'Limite de rodadas')
  task.estado = 'INTEGRADA'
  check('Concluídos', 'Integrado')
})
test('a narrow board follows a moving card once without pulling the reader back on every refresh', async () => {
  const { followCard } = await import('../src/ui/kanban.mts')
  const task = { id: 'T08', estado: 'EM_EXECUCAO', etapa: 'ACOMPANHAR' }
  const data = { atual: task.id, foco: task.id, status: 'RODANDO', itens: [task] }
  const moves = []
  const board = {
    scrollLeft: 0,
    scrollTop: 60,
    getBoundingClientRect: () => ({ left: 20, right: 320, top: 80, bottom: 385 }),
    querySelector: () => ({
      getBoundingClientRect: () => ({ left: 840, right: 1040, top: 145, bottom: 255 }),
    }),
    scrollTo: (x, y) => moves.push([x, y]),
  }
  const key = followCard(board, task, data, '')
  assert.deepEqual(moves, [[806, 60]])
  board.scrollLeft = 130
  assert.equal(followCard(board, task, data, key), key)
  assert.equal(moves.length, 1)
  task.etapa = 'POS_MERGE'
  assert.equal(followCard(board, task, data, key), key)
  task.etapa = 'RETORNO'
  assert.notEqual(followCard(board, task, data, key), key)
  assert.equal(moves.length, 2)
})
test('the local preparation screen explains context, available guidance and consent without publishing the input', async () => {
  const { inspectProject, preparationReport } = await import('../motor/lib/project-context.mjs')
  const { central } = await import('../motor/lib/doctor/painel.mjs')
  const root = mkdtempSync(join(tmpdir(), 'guide-'))
  const sentinel = 'INTERNAL_SAMPLE_DO_NOT_ECHO'
  const spec = '# MCP and RAG\n' + sentinel
  const input = { id: '01', spec, origem: { tipo: 'SPEC' } }
  const viewer = await central({
    fonte: 'nativa',
    id: '01',
    raiz: root,
    web: false,
    push: false,
    som: false,
  })
  const updates = []
  const screens = []
  try {
    writeFileSync(join(root, 'AGENTS.md'), '# Example ' + sentinel + '\n'.repeat(160))
    let plans = 0
    const choices = ['?', 'G', '']
    await guideSetup(
      {
        ask: async () => {
          await Promise.all(updates)
          screens.push((await viewer.pagina()).doctor.preparation)
          return choices.shift()
        },
        notify: (fase, mensagem, extra) => updates.push(viewer.mudar({ fase, mensagem, ...extra })),
        inspect: (raw) =>
          preparationReport(inspectProject(root, [{ stack: 'Python' }], raw), [
            { local: 'Usuário', nomes: ['to-tickets', 'tdd', 'handoff'] },
            { local: 'Raiz', nomes: ['tdd', 'clean-code (repetida)'] },
            { local: 's03-t07', nomes: ['code-review'] },
          ]),
        plan: async () => {
          plans++
          return {
            tarefas: [
              { id: 'T01', titulo: 'First', depende: [] },
              { id: 'T02', titulo: 'Other', depende: [] },
            ],
            ondas: [['T01', 'T02']],
          }
        },
        implement: assert.fail,
      },
      input,
    )
    await Promise.all(updates)
    assert.equal(plans, 1)
    assert.deepEqual(
      screens.map((s) => s.step),
      ['plan', 'plan', 'review'],
    )
    assert.match(screens[0].context, /Python/)
    assert.match(screens[0].guides, /AGENTS.md/)
    assert.match(screens[0].checks, /MCP/)
    assert.match(screens[0].checks, /RAG/)
    assert.match(screens[0].skills, /to-tickets/)
    assert.match(screens[0].skills, /duplicad.*tdd/i)
    assert.match(screens[0].skills, /duplicad.*clean-code/i)
    assert.doesNotMatch(screens[0].skills, /code-review/)
    assert.deepEqual(screens[2].groups, [['T01', 'T02']])
    assert.equal((await viewer.pagina()).doctor.preparation.step, 'saved')
    await viewer.mudar({ fase: 'OBSERVAR', mensagem: 'Somente leitura' })
    assert.equal((await viewer.pagina()).doctor.preparation, undefined)
    assert.doesNotMatch(JSON.stringify(screens), new RegExp(sentinel))
    assert.deepEqual(
      readFileSync(join(root, 'AGENTS.md'), 'utf8'),
      '# Example ' + sentinel + '\n'.repeat(160),
    )
  } finally {
    await viewer.fechar()
    rmSync(root, { recursive: true, force: true })
  }
})
test('the guided panel distinguishes read-only planning from implementation and reports saved plans', async () => {
  const { renderPreparation } = await import('../src/ui/preparation.mts')
  const data = {
    context: 'Python · RAG',
    guides: 'AGENTS.md',
    skills: 'tdd',
    checks: '<unsafe>',
    groups: [['T01', 'T02'], ['T03']],
  }
  const render = (step) => renderPreparation({ ...data, step }, (s) => String(s).replaceAll('<', '&lt;'))
  assert.equal(renderPreparation(undefined, String), '')
  assert.match(render('source'), /<kbd>C<\/kbd>/)
  assert.match(render('plan'), /<kbd>G<\/kbd>/)
  assert.doesNotMatch(render('plan'), /<kbd>A|<unsafe>/)
  assert.match(render('plan'), /Python · RAG/)
  assert.match(render('plan'), /&lt;unsafe>/)
  assert.doesNotMatch(render('generating'), /<kbd>G/)
  assert.match(render('review'), /<kbd>A<\/kbd>/)
  for (const step of ['source', 'plan', 'review']) {
    assert.match(render(step), /No terminal/)
    assert.match(render(step), /<kbd>Enter<\/kbd>/)
    assert.match(render(step), /<kbd>\?<\/kbd>/)
    assert.doesNotMatch(render(step), /<button/)
  }
  for (const state of [{ desatualizado: true }, { instavel: true }, { pedido: 'Atenção' }]) {
    const pending = renderPreparation({ ...data, step: 'review' }, String, state)
    assert.doesNotMatch(pending, /<kbd>A|<unsafe>/)
    assert.match(pending, /Confira o terminal/)
  }
  assert.match(render('review'), /T01 \+ T02/)
  assert.match(render('paused'), /Confirmação suspensa/)
  assert.doesNotMatch(render('paused'), /<kbd>[AG]|T01/)
  assert.match(render('saved'), /Plano salvo/)
  assert.doesNotMatch(render('saved'), /<kbd>A/)
  assert.doesNotMatch(render('error'), /<kbd>[AG]/)
})
test('help explains the current decision and leaves the saved plan untouched', async () => {
  const replies = ['?', 'G', '?', '']
  const events = []
  let plans = 0
  await guideSetup(
    {
      inspect: () => ({ context: 'Teste', guides: '', checks: '', skills: '' }),
      ask: async () => replies.shift(),
      notify: (stage, message) => events.push([stage, message]),
      plan: async () => {
        plans++
        return { tarefas: [], planVersion: 'original', manualReview: false }
      },
      attach: assert.fail,
      implement: assert.fail,
    },
    { existente: false, origem: { tipo: 'SPEC' }, spec: 'Local' },
  )
  const help = events.filter(([stage]) => stage === 'AJUDA')
  assert.equal(help.length, 2)
  assert.match(help[0][1], /planejar/)
  assert.match(help[1][1], /escrita local/)
  assert.equal(plans, 1)
  assert.match(events.at(-1)[1], /Plano preservado/)
})
test('preparation validates local Markdown references without copying paths or following links', async () => {
  const { mkdirSync, symlinkSync } = await import('node:fs')
  const { inspectProject, preparationReport, planningNotes } =
    await import('../motor/lib/project-context.mjs')
  const dir = mkdtempSync(join(tmpdir(), 'guide-'))
  try {
    const root = join(dir, 'repo')
    mkdirSync(join(root, 'docs'), { recursive: true })
    writeFileSync(join(root, 'docs', 'private-customer.md'), 'PRIVATE_BYTES')
    writeFileSync(join(dir, 'outside.md'), 'EXTERNAL_SAMPLE')
    const links = [
      '[Valid](./docs/private-customer.md#run)',
      '[Missing](docs/other.md)',
      '[Out](../outside.md)',
      '[Skip](https://example.invalid/guide.md)',
      '[Hidden](.factory/notes.md)',
      '`[snippet](example.md)`',
      '~~~',
      '[Not a link](example.md)',
      '~~~',
    ]
    if (process.platform !== 'win32') {
      symlinkSync(dir, join(root, 'redirect'), 'dir')
      links.push('[Redirect](redirect/outside.md)')
    }
    writeFileSync(join(root, 'AGENTS.md'), links.join('\n'))
    const report = inspectProject(root, [])
    const result = preparationReport(report, [])
    const notes = planningNotes(report, [])['operacao/contexto.md']
    const guide = report.guias[0]
    assert.equal(guide.verified, 1)
    assert.equal(guide.missing, 1)
    assert.equal(guide.unchecked, process.platform === 'win32' ? 2 : 3)
    assert.match(result.guides, /1 ausente/)
    assert.match(notes, /1 ausente/)
    assert.doesNotMatch(
      JSON.stringify({ result, notes, report }),
      /private-customer|PRIVATE_BYTES|EXTERNAL_SAMPLE|outside.md|example.invalid/,
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a saved plan scopes preventive checks by card and keeps available skills distinct from requests', async (t) => {
  const { inspectProject, preparationReport } = await import('../motor/lib/project-context.mjs')
  const { renderPreparation } = await import('../src/ui/preparation.mts')
  const { central } = await import('../motor/lib/doctor/painel.mjs')
  const root = mkdtempSync(join(tmpdir(), 'cards-'))
  const viewer = await central({
    fonte: 'nativa',
    id: '01',
    raiz: root,
    web: false,
    push: false,
    som: false,
  })
  t.after(async () => {
    await viewer.fechar()
    rmSync(root, { recursive: true, force: true })
  })
  const marker = 'DATA_MUST_STAY_LOCAL'
  const cards = [
    {
      id: 'T01',
      titulo: 'Consultar fontes',
      depois: 'Resposta RAG',
      depende: [],
      arquivos: [marker],
      risco: 'baixo',
      provas: [{ criterio: marker }],
    },
    {
      id: 'T02',
      titulo: 'Registrar pedido',
      depois: 'Salvar e reabrir',
      depende: ['T01'],
      arquivos: ['a', 'b'],
      risco: 'alto',
      provas: [{ criterio: 'MCP com ' + marker }],
    },
    {
      id: 'T03',
      titulo: 'Formatar valor',
      fora: 'MCP e RAG',
      depende: [],
      arquivos: ['a'],
      risco: 'baixo',
      provas: [],
    },
  ]
  const input = { id: '01', spec: marker + ' MCP RAG', existente: true, origem: { tipo: 'SPEC' } }
  const events = [],
    queue = []
  let step
  const actions = {
    inspect: (spec) =>
      preparationReport(inspectProject(root, [], spec), [
        { local: 'Raiz', nomes: ['tdd', 'code-review', marker, 'ponytail-review'] },
        { local: 'Usuário', nomes: ['code-review', 'handoff'], parcial: true },
        { local: 's20-t03', nomes: ['clean-code'] },
      ]),
    plan: async () => ({
      tarefas: cards,
      ondas: [['T01', 'T03'], ['T02']],
      planVersion: 'version',
      planningMethod: 'requested',
    }),
    implement: assert.fail,
    attach: assert.fail,
    ask: async (prompt) => {
      assert.match(prompt, /A autoriza/)
      await Promise.all(queue)
      step = (await viewer.pagina()).doctor.preparation
      return ''
    },
    notify: (fase, mensagem, data) => {
      events.push(mensagem)
      queue.push(viewer.mudar({ fase, mensagem, ...data }))
    },
  }
  await guideSetup(actions, input)
  await Promise.all(queue)
  assert.equal(step.step, 'review')
  const saved = (await viewer.pagina()).doctor.preparation
  assert.equal(saved.step, 'saved')
  assert.deepEqual(saved.readiness, step.readiness)
  const { cards: rows, planning, skills } = step.readiness
  assert.match(planning, /to-tickets solicitada/)
  assert.match(skills, /tdd · em disco/)
  assert.match(skills, /code-review · duplicada/)
  assert.match(skills, /clean-code · a confirmar/)
  assert.doesNotMatch(skills, /ponytail · em disco/)
  assert.match(rows[0].check, /RAG/)
  assert.doesNotMatch(rows[0].check, /MCP/)
  assert.match(rows[1].check, /MCP/)
  assert.match(rows[1].check, /reabrir/)
  assert.match(rows[1].context, /T01/)
  assert.match(rows[1].context, /risco alto/)
  assert.doesNotMatch(rows[2].check, /RAG|MCP|reabrir/)
  assert.match(rows[2].check, /prova pública/)
  for (const row of rows) assert.ok(events.some((s) => s.includes(row.check)))
  const html = renderPreparation(saved, String)
  assert.match(html, /Antes de implementar/)
  assert.match(html, /Uso efetivo não comprovado/)
  assert.match(html, /RAG/)
  assert.match(html, /MCP/)
  assert.doesNotMatch(JSON.stringify([step, saved, events]), new RegExp(marker))
  assert.doesNotMatch(html, /<kbd>A/)
  await viewer.mudar({ fase: 'OBSERVAR', mensagem: 'Observação' })
  assert.equal((await viewer.pagina()).doctor.preparation, undefined)
})

test('only the planning record identifies the method, even when to-tickets is on disk', async () => {
  const { renderPreparation } = await import('../src/ui/preparation.mts')
  for (const [planningMethod, expected] of [
    ['internal', /Orientação interna/],
    [undefined, /Método de planejamento sem registro/],
  ]) {
    const log = []
    await guideSetup(
      {
        inspect: () => ({ context: '', guides: '', checks: '', skills: 'to-tickets em disco' }),
        plan: async () => ({
          tarefas: [{ id: 'T01', titulo: 'Example', depende: [] }],
          manualReview: true,
          planningMethod,
        }),
        implement: assert.fail,
        attach: assert.fail,
        ask: assert.fail,
        notify: (stage, message, data) => log.push(data),
      },
      { id: '01', existente: true, spec: '', origem: { tipo: 'SPEC' } },
    )
    const html = renderPreparation(log.at(-1).preparation, String)
    assert.match(html, expected)
    assert.match(html, /Uso efetivo não comprovado/)
    assert.doesNotMatch(html, /to-tickets solicitada|<kbd>A/)
  }
})

test('the dashboard measures cached input on one turn, never borrowing missing reports from an earlier turn', async (t) => {
  const { Codex } = await import('../motor/lib/codex.mjs')
  const { dados: readSnapshot } = await import('../motor/lib/observacao.mjs')
  const { turnSummary } = await import('../src/ui/activity.mts')
  const root = mkdtempSync(join(tmpdir(), 'turn-'))
  t.after(() => rmSync(root, { force: true, recursive: true }))
  const project = prepareFixture(root)
  const entries = []
  const instance = new Codex(root, (role, event, payload) => {
    entries.push({ em: new Date().toISOString(), t: 'T01', papel: role, evento: event, ...payload })
    writeFileSync(project.log, JSON.stringify(entries.at(-1)) + '\n', { flag: 'a' })
  })
  const ctx = { id: 'synthetic-thread', encerrados: new Set(), pct: null }
  let last,
    streamText = true
  const snapshot = () => readSnapshot(project).agentes[0]
  instance.send = ({ id, method }) => {
    assert.equal(method, 'turn/start')
    const turnId = 'sample-' + id
    const emit = (method, params) =>
      instance.receber({ method, params: { threadId: ctx.id, turnId, ...params } })
    instance.receber({ id, result: { turn: { id: turnId } } })
    if (streamText) {
      emit('item/agentMessage/delta', { turnId: 'old-turn', delta: 'do not store' })
      emit('item/agentMessage/delta', { delta: 'first chunk not to persist' })
      emit('item/agentMessage/delta', { delta: 'another chunk' })
    }
    if (last) emit('thread/tokenUsage/updated', { tokenUsage: { last, modelContextWindow: 2000 } })
    emit('item/completed', { item: { type: 'agentMessage', text: '{"resultado":"OK"}' } })
    emit('turn/completed', { turn: { id: turnId, status: 'completed' } })
  }
  const runTurn = async (usage) => {
    last = usage
    await instance.turno(ctx, { cwd: root, papel: 'autor', prompt: 'fixture' })
    return snapshot()
  }
  let row = await runTurn({ inputTokens: 100, cachedInputTokens: 40, totalTokens: 120 })
  assert.ok(
    Number.isInteger(row.primeiroTextoMs) &&
      row.primeiroTextoMs >= 0 &&
      row.primeiroTextoMs <= row.duracaoMs,
  )
  assert.doesNotMatch(JSON.stringify(entries), /chunk|do not store/)
  assert.match(turnSummary(row), /Primeiro texto/)
  assert.match(turnSummary(row), /Gravação de cache sem medição/)
  streamText = false
  assert.equal(row.cache, 40)
  assert.equal(row.entrada, 100)
  assert.match(turnSummary(row), /40 de 100 tokens de entrada em cache .*40%/)
  assert.match(turnSummary(row), /Duração do turno/)
  assert.doesNotMatch(turnSummary(row), /economia|latência/)
  row = await runTurn()
  assert.equal(entries.at(-1).cache, null)
  assert.equal(row.primeiroTextoMs, null)
  assert.match(turnSummary(row), /Leitura de cache sem medição/)
  assert.doesNotMatch(turnSummary(row), /Primeiro texto/)
  assert.equal(row.cache, null)
  assert.equal(row.entrada, null)
  assert.doesNotMatch(turnSummary(row), /em cache/)
  row = await runTurn({ inputTokens: 100, cachedInputTokens: 0, totalTokens: 120 })
  assert.equal(row.cache, 0)
  assert.match(turnSummary(row), /0 de 100 tokens de entrada em cache .*0%/)
  for (const [inputTokens, cachedInputTokens] of [
    [20, 21],
    [0, 0],
    [10.5, 2],
    [180, 15],
    [90, -1],
    [80, 2.5],
  ]) {
    row = await runTurn({ inputTokens, cachedInputTokens, totalTokens: 120 })
    assert.equal(row.cache, null)
    assert.doesNotMatch(turnSummary(row), /em cache/)
  }
  assert.equal(turnSummary({ cache: 12 }), '')
})

test('a limit alert discloses no reviewer text and cannot suppress a separate operator decision', async () => {
  const { limitNotice, limitNotification } = await import('../src/ui/activity.mts')
  const panel = {
    legado: true,
    status: 'PAUSADA',
    foco: 'T08',
    atual: 'T07',
    proxima: 'LOCAL_SAMPLE',
    itens: [{ id: 'T08', etapa: 'LIMITE', revisoes: [], recebidos: 0 }],
    doctor: { fase: 'OBSERVAR', pedido: 'Limit' },
  }
  assert.match(limitNotice(panel, String), /Ver cartão pausado/)
  assert.match(limitNotification(panel), /Limite de rodadas atingido/)
  assert.doesNotMatch(limitNotification(panel), /LOCAL_SAMPLE|T08/)
  panel.atual = 'T08'
  assert.match(limitNotice(panel, String), /Ver passagens/)
  for (const doctor of [
    { desatualizado: true },
    { instavel: true },
    { fase: 'INTERVENCAO', codigo: 'OUTRA', pedido: 'Another request' },
  ]) {
    assert.equal(limitNotice({ ...panel, doctor }, String), '')
    assert.equal(limitNotification({ ...panel, doctor }), '')
  }
  assert.equal(limitNotification({ ...panel, status: 'RODANDO' }), '')
})

test('Doctor P05 finds each test directory and the desktop Rust manifest without running code', async (t) => {
  const { mkdirSync } = await import('node:fs')
  const { recomendar } = await import('../motor/lib/produto.mjs')
  const { inspectProject, planningNotes, describeContext } =
    await import('../motor/lib/project-context.mjs')
  const { describe } = await import('../motor/lib/doctor/locale.mjs')
  const root = mkdtempSync(join(tmpdir(), 'factory-context-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const inspect = () => inspectProject(root, recomendar(root))
  for (const folder of ['testes', 'motor/tests']) {
    mkdirSync(join(root, folder), { recursive: true })
    writeFileSync(join(root, folder, 'cart.test.mjs'), 'throw Error("do not run")')
    assert.equal(inspect().tests, true, folder)
    rmSync(join(root, folder), { recursive: true })
  }
  mkdirSync(join(root, 'desktop'))
  writeFileSync(join(root, 'desktop', 'Cargo.toml'), '[package]\nname="demo"')
  mkdirSync(join(root, 'testes'))
  mkdirSync(join(root, 'motor', 'tests'))
  assert.deepEqual(
    recomendar(root).map((s) => s.arquivo),
    ['desktop/Cargo.toml'],
  )
  const report = inspect()
  assert.deepEqual(report.stacks, ['Rust'])
  assert.deepEqual(report.testFolders, ['testes', 'motor/tests'])
  const notes = planningNotes(report, [])['operacao/contexto.md']
  assert.match(notes, /testes, motor\/tests/)
  assert.match(notes, /desktop\/Cargo.toml/)
  assert.match(notes, /Confirme/)
  writeFileSync(join(root, 'package.json'), '{}')
  assert.match(describe('en', describeContext(inspect())), /JavaScript or TypeScript · Rust/)
})

test('Doctor P05 keeps package scripts as passive hints and excludes unreadable manifests', async (t) => {
  const { existsSync } = await import('node:fs')
  const { inspectProject, preparationReport, planningNotes } =
    await import('../motor/lib/project-context.mjs')
  const { describe } = await import('../motor/lib/doctor/locale.mjs')
  const root = mkdtempSync(join(tmpdir(), 'factory-script-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const pkg = join(root, 'package.json')
  const manifest = JSON.stringify({ scripts: { test: 'node marker.mjs PRIVATE_VALUE' } })
  writeFileSync(
    join(root, 'marker.mjs'),
    'import { writeFileSync } from "node:fs"; writeFileSync(new URL("ran", import.meta.url), "")',
  )
  writeFileSync(pkg, manifest)
  const report = inspectProject(root, [])
  assert.deepEqual(report.testScripts, ['package.json'])
  assert.equal(report.tests, true)
  const summary = preparationReport(report, [])
  assert.match(describe('en', summary.context), /test script/)
  assert.doesNotMatch(summary.context, /pasta de testes/)
  assert.doesNotMatch(
    JSON.stringify([report, summary, planningNotes(report, [])]),
    /PRIVATE_VALUE|marker.mjs/,
  )
  assert.equal(existsSync(join(root, 'ran')), false)
  for (const invalid of [
    '{',
    manifest + ' '.repeat(65536),
    '{"scripts":{"test":false}}',
    '{"scripts":{"test":" "}}',
  ]) {
    writeFileSync(pkg, invalid)
    assert.equal(inspectProject(root, []).tests, false)
  }
})

test('Doctor P05 ignores unrelated trees, linked components, test folders and manifests', async (t) => {
  const { mkdirSync, symlinkSync } = await import('node:fs')
  const { recomendar } = await import('../motor/lib/produto.mjs')
  const { inspectProject } = await import('../motor/lib/project-context.mjs')
  const dir = mkdtempSync(join(tmpdir(), 'factory-scope-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const root = join(dir, 'project')
  const outside = join(dir, 'outside')
  mkdirSync(join(outside, 'tests'), { recursive: true })
  writeFileSync(join(outside, 'Cargo.toml'), '[package]')
  writeFileSync(join(outside, 'package.json'), '{"scripts":{"test":"placeholder"}}')
  mkdirSync(join(root, 'node_modules', 'tests'), { recursive: true })
  mkdirSync(join(root, 'web', 'deep', 'testes'), { recursive: true })
  const type = process.platform === 'win32' ? 'junction' : 'dir'
  for (const alias of ['motor', 'desktop', 'testes']) symlinkSync(outside, join(root, alias), type)
  if (process.platform !== 'win32') {
    symlinkSync(join(outside, 'package.json'), join(root, 'package.json'))
    symlinkSync(join(outside, 'Cargo.toml'), join(root, 'web', 'Cargo.toml'))
  }
  const report = inspectProject(root, recomendar(root))
  assert.deepEqual(report.stacks, [])
  assert.equal(report.tests, false)
  const linkedRoot = join(root, 'desktop')
  const skipped = inspectProject(linkedRoot, recomendar(linkedRoot))
  assert.deepEqual(skipped.stacks, [])
  assert.equal(skipped.tests, false)
})
