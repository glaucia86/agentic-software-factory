import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import {
  chooseView,
  matchingLinks,
  contextArc,
  prioritySignal,
  reviewCircuit,
  taskName,
  timedTheme,
  factorySkyline,
} from '../src/ui/workspace.mts'
import { dashboardLabel } from '../src/ui/language.mts'

test('Workspace commands only select a known view or task', () => {
  for (const [text, result] of Object.entries({
    '/task T07': 'T07',
    ' /tarefa t123 ': 'T123',
    '/reviews': 'review',
    '/provas': 'prove',
    '/run': 'overview',
    '/kanban': 'kanban',
    '/fabio': 'fabio',
    '/status': 'overview',
    '/proofs': 'prove',
    '/mcp': 'mcp',
    '/mcp grant': '',
    '/mcp run': '',
    '/contexto': 'context',
    '/ajuda': 'help',
    '/task T07 extra': '',
    'node --version': '',
    constructor: '',
    '/approve': '',
    '/merge': '',
    '': '',
  }))
    assert.equal(chooseView(text), result)
  const links = [
    { title: 'Revisões', hint: '/reviews' },
    { title: 'T07  Carrinho', hint: 'Em revisão' },
  ]
  assert.deepEqual(matchingLinks(links, 'revisoes'), [links[0]])
  assert.deepEqual(matchingLinks(links, 'carrinho'), [links[1]])
  assert.equal(matchingLinks(links, '/reviews')[0], links[0])
})

test('Review changes are distinct from a human decision and a blocked card', () => {
  const r = { decision: false, blocked: false, reviews: true, fixes: 2, received: 3, done: 4, total: 9 }
  assert.deepEqual(prioritySignal(r), ['2', 'correções solicitadas', 'fixes'])
  assert.equal(prioritySignal({ ...r, fixes: 0 })[0], '3/4')
  assert.equal(prioritySignal({ ...r, blocked: true })[2], 'blocked')
  assert.equal(prioritySignal({ ...r, decision: true })[2], 'decision')
  assert.equal(prioritySignal({ ...r, reviews: false })[0], '4/9')
  assert.equal(dashboardLabel(prioritySignal(r)[1], false), 'changes requested')
})

test('The context dial preserves unknown usage and measured zero', () => {
  for (const missing of [null, NaN, Infinity])
    assert.doesNotMatch(contextArc(missing), /<circle|class="used"/)
  assert.match(contextArc(0), /<circle/)
  assert.equal(contextArc(-1), contextArc(0))
  assert.equal(contextArc(105), contextArc(100))
  assert.match(contextArc(60), /class="handoff"/)
  assert.match(contextArc(65), /class="switch"/)
})

test('Review wiring stops on pause and encodes display data', () => {
  const draw = (running) =>
    reviewCircuit(
      ['A', '<version>', ''],
      [
        ['B', '<note>', 'now'],
        ['C', 'done', 'passed'],
        ['D', 'change', 'pending'],
        ['E', 'later', 'after'],
      ],
      ['F', '3/4', 'pending'],
      running,
      (s) => s.replaceAll('<', '&lt;'),
    )
  assert.match(draw(true), /wire live/)
  assert.doesNotMatch(draw(false), /wire live|<note>|<version>/)
  assert.equal((draw(true).match(/class="role-node /g) || []).length, 4)
})

test('Project data remains unchanged outside the offline walkthrough', () => {
  assert.equal(taskName('T07', 'Cartão T07', false), 'Cartão T07')
  assert.equal(taskName('T07', 'Custom title', true), 'Custom title')
  const label = taskName('T07', 'Cartão T07', true)
  assert.equal(dashboardLabel(label, true), 'Order summary')
  assert.equal(dashboardLabel(label, false), label)
})

test('Local lighting follows the clock with no network or location access', () => {
  assert.deepEqual([0, 6, 7, 18, 19, 23].map(timedTheme), [
    'dark',
    'dark',
    'light',
    'light',
    'dark',
    'dark',
  ])
  assert.doesNotMatch(factorySkyline(), /https?:|<script|<image|onload/)
  const css = readFileSync(new URL('../src/ui/workspace.css', import.meta.url), 'utf8')
  assert.doesNotMatch(css, /url\(['"]?https?:|@import/)
  const sizes = new Set(
    [...css.matchAll(/font(?:-size)?: (?:\d+ )?(\d+(?:\.\d+)?)px/g)].map((x) => Number(x[1])),
  )
  assert.deepEqual(
    [...sizes].sort((a, b) => a - b),
    [12, 14, 18, 28],
  )
})

test('The offline demo and the local dashboard use the same workspace', () => {
  const read = (name) =>
    readFileSync(new URL('../' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  const demo = read('Demonstracao.html')
  const panel = read('motor/ui/painel.html')
  assert.equal(demo.replace(/^const gravacao=.*$/m, 'const gravacao=/*GRAVACAO*/null') === panel, true)
  assert.match(panel, /@font-face\{font-family:Inter;src:url\(data:font\/woff2;base64,/)
})

test('Backlog unlocks only after recorded dependencies, checking a PR is not completion', async () => {
  const { boardLane, renderBoard } = await import('../src/ui/kanban.mts')
  const base = { id: 'T01', titulo: 'Contract', estado: 'EM_EXECUCAO', etapa: 'POS_MERGE' }
  const next = { id: 'T02', titulo: 'API', estado: 'PENDENTE', depende: ['T01'] }
  const d = { itens: [base, next], atual: 'T01', foco: 'T01', status: 'RODANDO' }
  assert.equal(boardLane(next, d), 6)
  assert.equal(boardLane(base, d), 5)
  base.estado = 'INTEGRADA'
  assert.equal(boardLane(next, d), 0)
  next.etapa = 'CONSTRUIR'
  assert.equal(boardLane(next, d), 1)
  const html = renderBoard(d, true, String)
  assert.equal(html.match(/data-card=/g).length, 2)
  assert.match(html, /Backlog/)
  assert.match(html, /A fazer/)
  assert.doesNotMatch(html, /draggable="true"/)
})
test('Live jobs follow the run, independently show reviews and stop on loss of signal', async () => {
  const { pipelineJobs, companionAction } = await import('../src/ui/run-view.mts')
  const t = {
    etapa: 'REVISAR',
    rodada: 1,
    revisoes: [
      { papel: 'codigo', resultado: 'CORRIGIR' },
      { papel: 'limpeza', resultado: 'EM_ANALISE' },
      { papel: 'seguranca', resultado: 'APROVADO' },
    ],
  }
  const r = {
    etapas: [
      ['base', 'Prep'],
      ['review', 'Review'],
      ['pr', 'PR'],
      ['ci', 'CI'],
      ['merge', 'Merge'],
      ['smoke', 'Smoke'],
      ['next', 'Next'],
    ],
    idx: 1,
    chave: 'review',
    vivo: true,
  }
  const statuses = (route) => Object.fromEntries(pipelineJobs(t, route).map((j) => [j.key, j.state]))
  assert.deepEqual(statuses(r), {
    base: 'past',
    verificacao: 'waiting',
    codigo: 'issue',
    seguranca: 'passed',
    limpeza: 'active',
    pr: 'waiting',
    ci: 'waiting',
    merge: 'waiting',
    smoke: 'waiting',
  })
  assert.equal(statuses({ ...r, vivo: false }).limpeza, 'hold')
  assert.equal(companionAction(t, r, 'preparar_handoff'), 'handoff')
  assert.equal(companionAction(t, r, 'handoff_lido'), 'read')
  assert.equal(
    companionAction({ ...t, etapa: 'CONSTRUIR', rodada: 2 }, { ...r, chave: 'build' }),
    'repair',
  )
  assert.equal(companionAction(t, { ...r, vivo: false, pausa: true }), 'pause')
  assert.equal(companionAction(t, { ...r, vivo: false, feito: true }), 'verified')
  assert.equal(statuses({ ...r, idx: 4, chave: 'merge', pedido: true }).smoke, 'waiting')
  assert.equal(statuses({ ...r, idx: 4, chave: 'merge', pedido: true }).merge, 'active')
  assert.equal(statuses({ ...r, chave: 'smoke', idx: 5 }).smoke, 'active')
  assert.equal(statuses({ ...r, chave: 'next', idx: 6, feito: true }).smoke, 'passed')
  assert.deepEqual(
    pipelineJobs(t, {
      ...r,
      etapas: [
        ['aceite', 'Acceptance'],
        ['fechar', 'Close'],
      ],
      idx: 0,
      chave: 'aceite',
      vivo: false,
    }).map((j) => j.key),
    ['aceite', 'fechar'],
  )
})

test('The example follows checkpoints through rework, delivery and the next card', async () => {
  const { boardLane } = await import('../src/ui/kanban.mts')
  const demo = readFileSync(new URL('../Demonstracao.html', import.meta.url), 'utf8')
  const frames = JSON.parse(demo.match(/^const gravacao=(.*)$/m)[1])
  const lane = (i, id) => {
    const d = frames[i].dados
    return boardLane(
      d.itens.find((t) => t.id === id),
      d,
    )
  }
  assert.deepEqual(
    [0, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => lane(i, 'T06')),
    [2, 2, 1, 2, 5, 5, 5, 5, 4],
  )
  assert.deepEqual(
    [11, 12].map((i) => lane(i, 'T07')),
    [6, 1],
  )
  assert.deepEqual(
    [5, 6, 12].map((i) => lane(i, 'T08')),
    [1, 2, 2],
  )
})

test('Pauses preserve independent work and all prerequisites must finish before release', async () => {
  const { boardLane } = await import('../src/ui/kanban.mts')
  const a = { id: 'T01', estado: 'VERIFICADA_LOCAL' }
  const b = { id: 'T02', estado: 'EM_EXECUCAO', etapa: 'CONSTRUIR' }
  const c = { id: 'T03', estado: 'PENDENTE', depende: ['T01', 'T02'] }
  const d = { id: 'T04', estado: 'EM_EXECUCAO', etapa: 'PROVAR', previa: true }
  const state = { itens: [a, b, c, d], atual: 'T01', foco: 'T02', status: 'AGUARDA_RESPOSTA' }
  assert.deepEqual(
    state.itens.map((t) => boardLane(t, state)),
    [4, 3, 6, 2],
  )
  b.estado = 'INTEGRADA'
  assert.equal(boardLane(c, state), 0)
  c.depende.push('T05')
  assert.equal(boardLane(c, state), 6)
})
