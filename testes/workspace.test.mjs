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
