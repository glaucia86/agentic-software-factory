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
    writeFileSync(
      join(root, 'spec.md'),
      '# ' + example.architecture + '\nVerify the reference and reject unknown input.',
    )
    const proof = {
      comando: example.command,
      criterio: 'Returns only the known reference',
      esperado: example.expected,
    }
    const task = {
      ...plan.tarefas[0],
      titulo: 'Only known references',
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
    const result = await processInput(getInput(root), () => {}, {
      cwd: root,
      planejador: () => plan,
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
  assert.match(render('review'), /T01 \+ T02/)
  assert.match(render('paused'), /Confirmação suspensa/)
  assert.doesNotMatch(render('paused'), /<kbd>[AG]|T01/)
  assert.match(render('saved'), /Plano salvo/)
  assert.doesNotMatch(render('saved'), /<kbd>A/)
  assert.doesNotMatch(render('error'), /<kbd>[AG]/)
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
