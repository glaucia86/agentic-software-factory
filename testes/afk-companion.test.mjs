import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { stripVTControlCharacters as plain } from 'node:util'
import { afkScene, createAfkView, renderAfk } from '../motor/lib/doctor/afk-view.mjs'
import { afkPixels, actions, compactStrip, stageWidth } from '../motor/lib/doctor/afk-art.mjs'
import { palette } from '../motor/lib/doctor/companion.mjs'
import { defaults } from '../motor/lib/doctor/appearance.mjs'

const card = (etapa, id = 'T01') => ({ id, etapa, rodada: 1, provas: [], revisoes: {} })
const run = (etapa = 'CONSTRUIR') => ({
  status: 'RODANDO',
  atual: card(etapa),
  fila: [
    { id: 'T01', estado: 'EM_EXECUCAO' },
    { id: 'T02', estado: 'PENDENTE' },
  ],
})
const screen = () =>
  Object.assign(new EventEmitter(), {
    columns: 100,
    rows: 32,
    isTTY: true,
    frames: [],
    write(data) {
      this.frames.push(data)
      return true
    },
  })

test('As reações usam os sinais da execução, inclusive a passagem entre sessões', () => {
  const f = run()
  const see = (evento, extra = {}) => afkScene(f, { evento, t: 'T01', ...extra })
  assert.equal(see('estacao', { info: 'BLOQUEADA · APROVADO' }).action, 'build')
  assert.equal(see('checkpoint', { pct: 51 }).action, 'save')
  assert.equal(see('preparar_handoff', { pct: 61 }).action, 'handoff')
  assert.equal(see('corte', { pct: 67 }).action, 'handoff')
  assert.equal(see('fim', { resultado: 'HANDOFF' }).action, 'handoff')
  assert.equal(see('inicio', { papel: 'passagem' }).action, 'read')
  assert.equal(see('inicio', { papel: 'implementador' }).action, 'build')
  f.atual.rodada = 2
  assert.equal(see('estacao').action, 'repair')
  f.atual.etapa = 'REVISAR'
  f.atual.revisoes.codigo = { resultado: 'REPROVADO', nota: 3 }
  assert.equal(see('revisoes').action, 'repair')
  f.atual.etapa = 'ENTREGAR'
  f.atual.operacao = 'AGUARDAR_CI'
  assert.equal(see('remoto').action, 'wait')
  f.atual.operacao = 'PEDIR_MERGE'
  assert.equal(see('remoto').action, 'ship')
  f.atual.etapa = 'SMOKE'
  assert.equal(see('estacao').action, 'smoke')
  assert.notEqual(see('entrega').action, 'verified')
  f.fila[0].estado = 'VERIFICADA_LOCAL'
  f.atual.smoke = { resultado: 'PASS' }
  assert.equal(see('entrega').action, 'verified')
  f.status = 'AGUARDA_ACEITE'
  assert.equal(see('entrega').action, 'human')
  f.status = 'PAUSADA'
  assert.equal(see('entrega').action, 'pause')
  f.status = 'BLOQUEADA'
  assert.equal(see('inicio').action, 'stop')
})

test('A prévia paralela não simula provas enquanto aguarda a base definitiva', () => {
  const f = run()
  f.previa = card('RED', 'T02')
  assert.equal(afkScene(f, { evento: 'estacao', t: 'T02' }).action, 'red')
  f.previa.etapa = 'PROVAR'
  const scene = afkScene(f, { evento: 'estacao', t: 'T02' })
  assert.equal(scene.action, 'build')
  const labels = plain(renderAfk(scene, 0, 100, true).join('\n'))
  assert.match(labels, /T01/)
  assert.match(labels, /T02.*base/)
  f.cartaoParado = 'T02'
  f.status = 'BLOQUEADA'
  assert.equal(afkScene(f).id, 'T02')
})

test('Fábio percorre a faixa sem ultrapassar as duas linhas, até na volta', () => {
  for (const action of actions)
    for (const width of [12, 13, 40, 93, 128]) {
      for (let t = 0; t <= 160; t++) {
        const rows = compactStrip(action, t, width, t % 2 === 0)
        assert.equal(rows.length, 2)
        for (const row of rows) {
          assert.equal(plain(row).length, width)
          assert.doesNotMatch(row, /undefined|NaN|[\r\n]/)
        }
      }
    }
  const position = (t) => plain(compactStrip('build', t, 39, true)[0]).match(/^▔*/)[0].length
  assert.deepEqual([0, 15, 27, 42].map(position), [0, 30, 30, 0])
  const scene = afkScene(run())
  for (const width of [44, 49, 68, 80, 100, 160]) {
    const rows = renderAfk(scene, 12, width, true)
    assert.equal(rows.length, 2)
    assert.ok(rows.every((row) => plain(row).length === width - 1))
    assert.equal(renderAfk(scene, 12, width, true, false).length, width < 68 ? 2 : 8)
  }
})

test('Todas as poses têm animação própria, pixels válidos e largura estável', () => {
  const distinct = new Set()
  for (const action of actions) {
    const poses = new Set()
    for (let tick = 0; tick < 80; tick++) {
      const pixels = afkPixels(action, tick)
      assert.equal(pixels.length, 16)
      for (const row of pixels) {
        assert.equal(row.length, stageWidth, action)
        assert.ok(
          [...row].every((c) => c === ' ' || palette[c]),
          action,
        )
      }
      poses.add(pixels.join(''))
    }
    assert.ok(poses.size >= 2, action)
    distinct.add([...poses].join('|'))
  }
  assert.equal(distinct.size, actions.length)
})

test('A faixa não replica texto livre, argumentos, links do painel ou controles do projeto', () => {
  const f = run()
  const raw = 'privado\x1b]52;c;xyz\x07'
  Object.assign(f.atual, { titulo: raw, id: raw, etapa: raw, rodada: raw, operacao: raw })
  const scene = afkScene(f, { evento: 'estacao', info: raw, t: raw, pct: raw })
  for (const width of [68, 80, 100, 160])
    for (const rgb of [true, false]) {
      const frame = renderAfk(scene, 0, width, rgb)
      assert.ok(frame.every((line) => plain(line).length < width))
      assert.doesNotMatch(frame.join(''), /privado|undefined|NaN|\x1b\]/)
    }
})

test('O mascote respeita log, CI, preferências e terminais sem suporte', (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  for (const env of [
    { FACTORY_VIEW: 'log' },
    { CI: '1' },
    { TERM: 'dumb' },
    { NO_COLOR: '' },
    { FORCE_COLOR: '0' },
    { enabled: false },
    { tty: false },
  ]) {
    const out = screen()
    out.isTTY = env.tty !== false
    const view = createAfkView(out, env, { ...defaults, companion: env.enabled !== false })
    view.show(run())
    view.finish({ ...run(), status: 'PAUSADA' })
    view.close()
    assert.equal(out.frames.length, 0)
    assert.equal(out.listenerCount('resize'), 0)
  }
  const out = screen()
  const view = createAfkView(out, { FACTORY_MOTION: '0' }, defaults)
  view.show(run())
  const before = out.frames.length
  assert.ok(before)
  t.mock.timers.tick(1000)
  assert.equal(out.frames.length, before)
  view.show(run('PROVAR'))
  assert.ok(out.frames.length > before)
  view.close()
})

test('Redimensionar, drenar e finalizar não apaga o histórico nem mantém timers', (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const out = screen()
  const view = createAfkView(out, { COLORTERM: 'truecolor' }, defaults)
  view.show(run())
  t.mock.timers.tick(600)
  assert.ok(out.frames.length > 1)
  out.columns = 30
  out.emit('resize')
  const small = out.frames.length
  t.mock.timers.tick(600)
  assert.equal(out.frames.length, small)
  out.columns = 90
  out.emit('resize')
  assert.ok(out.frames.length > small)
  out.writableNeedDrain = true
  const slow = out.frames.length
  t.mock.timers.tick(600)
  assert.equal(out.frames.length, slow)
  out.writableNeedDrain = false
  view.clear()
  view.finish({ ...run(), status: 'BLOQUEADA' })
  view.close()
  assert.match(plain(out.frames.join('')), /Blocked/)
  assert.doesNotMatch(out.frames.join(''), /\x1b\[(?:2J|\?1049h|\?25l)/)
  const after = out.frames.length
  t.mock.timers.tick(600)
  assert.equal(out.frames.length, after)
  assert.equal(out.listenerCount('resize'), 0)
})
