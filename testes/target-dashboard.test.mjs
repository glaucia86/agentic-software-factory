import assert from 'node:assert/strict'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { previa } from '../motor/lib/dashboard.mjs'
import { vigia } from '../motor/lib/doctor/vigia.mjs'
import { boardLane, renderBoard } from '../src/ui/kanban.mts'
import { dashboardLabel } from '../src/ui/language.mts'

const expected = 'a'.repeat(40)
const served = 'a'.repeat(39) + 'b'
const digest = 'c'.repeat(64)
const when = '2027-01-01T11:00:00.000Z'
const criterion = 'Filter <orders> & total'
function snapshot(situacao, local = false) {
  const decided = ['ACEITA', 'RECUSADA'].includes(situacao)
  const verified = decided || situacao === 'VERIFICADA'
  const destino = { situacao, shaEsperado: expected, ambiente: 'sandbox', pacoteSha256: digest }
  if (verified || situacao === 'DIVERGENTE') {
    destino.recibo = 'e'.repeat(64)
    destino.observacao = {
      ambiente: 'sandbox',
      sha: verified ? expected : served,
      pacoteSha256: digest,
      http: 200,
      observadoEm: when,
      validacoes: [{ criterio: criterion, resultado: 'PASS', observado: '3 <items> & 12' }],
    }
  }
  if (decided) destino.decisao = { tipo: situacao, em: '2027-01-01T11:03:00.000Z' }
  const item = {
    id: 'T01',
    titulo: 'Order filters',
    estado: local ? 'VERIFICADA_LOCAL' : 'INTEGRADA',
    etapa: situacao === 'ACEITA' ? undefined : verified ? 'ACEITE' : 'DESTINO',
    entrega: { remota: !local, integrada: expected.slice(0, 12), pr: local ? null : 52 },
    destino,
    provas: [{ tipo: 'smoke', resultado: 'PASS', observado: 'Local check' }],
    revisoes: [],
    arquivos: [],
    depende: [],
  }
  return {
    id: 'qa',
    status: 'AGUARDA_ACEITE',
    foco: 'T01',
    atual: 'T01',
    itens: [item],
    validacoesFinais: [criterion],
    agentes: [],
    eventos: [],
  }
}
function dashboard(data) {
  const html = previa([{ nome: 'Candidata', dados: data }])
  const dom = {}
  const document = {
    getElementById(id) {
      return (dom[id] ??= { value: '0', dataset: {}, scrollTo() {} })
    },
    querySelector: () => ({ offsetLeft: 0, offsetTop: 0 }),
  }
  runInNewContext(html.split('<script>')[1].split('</script>')[0], { document, location: { hash: '' } })
  return (view) => {
    if (view) dom.app.onclick({ target: { closest: () => ({ dataset: { view } }) } })
    return dom.app.innerHTML
  }
}

test('HTTP 200 with a different served SHA keeps the delivery open in the queue and pipeline', () => {
  const d = snapshot('DIVERGENTE')
  const panel = dashboard(d)
  const page = panel()
  assert.ok(page.includes('0 / 1'))
  assert.ok(page.includes('Divergência no destino'))
  assert.ok(page.includes('data-step="destino" title="Destino · Etapa atual"'))
  assert.ok(page.includes(expected) && page.includes(served))
  assert.ok(page.includes('<b>SHA esperado</b> <span translate="no">' + expected))
  assert.ok(page.includes('<b>SHA servido</b> <span translate="no">' + served))
  assert.ok(page.includes('HTTP') && page.includes('200'))
  assert.ok(page.includes(digest) && page.includes(when) && page.includes('sandbox'))
  assert.ok(page.includes(d.itens[0].destino.recibo))
  assert.ok(page.includes('Filter &lt;orders&gt; &amp; total'))
  assert.ok(page.includes('3 &lt;items&gt; &amp; 12'))
  assert.ok(!page.includes('<orders>') && !page.includes('<items>'))
  assert.ok(!page.includes('Entrega aceita') && !page.includes('Tarefa concluída'))
  const pipeline = panel('pipeline')
  assert.ok(pipeline.includes('data-job="destino" class="job phase-hold"'))
  assert.ok(pipeline.includes('data-job="aceite" class="job phase-waiting"'))
})

test('Rejecting a mismatched receipt does not validate it or hide missing checks', () => {
  const data = snapshot('RECUSADA')
  const target = data.itens[0].destino
  target.observacao.sha = served
  target.observacao.ambiente = 'other'
  target.observacao.pacoteSha256 = 'd'.repeat(64)
  data.validacoesFinais.push('Remove filter')
  const page = dashboard(data)()
  assert.ok(page.includes('Entrega recusada'))
  assert.ok(!page.includes('>Verificado<'))
  assert.ok(page.includes('Remove filter'))
  assert.ok(page.includes('sandbox') && page.includes('other'))
  assert.ok(page.includes(digest) && page.includes(target.observacao.pacoteSha256))
  assert.equal(dashboardLabel('SHA servido', false), 'Served SHA')
  assert.equal(dashboardLabel('Comportamento observado', false), 'Observed behavior')
})

test('An invalid record cannot show a previous acceptance as the current decision', () => {
  const data = snapshot('INVALIDA', true)
  data.itens[0].destino.decisao = { tipo: 'ACEITA', em: when }
  const page = dashboard(data)()
  assert.ok(page.includes('Prova inválida') && page.includes('0 / 1'))
  assert.ok(page.includes('Filter &lt;orders&gt; &amp; total'))
  assert.ok(!page.includes(when) && !page.includes('Entrega aceita'))
})

test('Target checks stay open until accepted, even when the integration is local', () => {
  const states = [
    ['PENDENTE', 'Prova pendente', 'Evidence pending'],
    ['DIVERGENTE', 'Divergência no destino', 'Target mismatch'],
    ['INVALIDA', 'Prova inválida', 'Invalid evidence'],
    ['VERIFICADA', 'Aguarda aceite humano', 'Awaiting human acceptance'],
    ['RECUSADA', 'Entrega recusada', 'Delivery rejected'],
    ['ACEITA', 'Entrega aceita', 'Delivery accepted'],
  ]
  for (const [state, pt, en] of states) {
    for (const local of [true, false]) {
      const data = snapshot(state, local)
      assert.equal(boardLane(data.itens[0], data), state === 'ACEITA' ? 4 : 5, state)
      assert.ok(renderBoard(data, true, String).includes(pt), state)
      assert.equal(dashboardLabel(pt, false), en)
    }
  }
  const data = snapshot('PENDENTE', true)
  delete data.itens[0].destino
  delete data.itens[0].etapa
  assert.equal(boardLane(data.itens[0], data), 4)
  assert.ok(renderBoard(data, true, String).includes('Validado localmente'))
})

test('Native Doctor requests keep target evidence in Delivery throughout monitoring', () => {
  for (const state of ['PENDENTE', 'DIVERGENTE', 'VERIFICADA']) {
    const data = snapshot(state, true)
    const monitor = vigia()
    for (const fase of ['OBSERVAR', 'EXECUTAR', 'CONCLUIDO']) {
      const doctor = monitor(data, { fase })
      assert.ok(doctor.pedido && doctor.evento)
      const observed = { ...data, doctor: { fase, ...doctor } }
      assert.equal(boardLane(data.itens[0], observed), 5, state + ' / ' + fase)
      assert.match(renderBoard(observed, true, String), /class="ticket column-5"/)
      const page = dashboard(observed)()
      assert.ok(page.includes(doctor.pedido))
      assert.doesNotMatch(page, /Execução pausada\.|· Em pausa"/)
    }
  }
})

test('An explicit intervention or pause still overrides the target lane', () => {
  const data = snapshot('PENDENTE')
  const item = data.itens[0]
  const monitor = vigia()
  const request = monitor(data, { fase: 'OBSERVAR' })
  const intervention = monitor(data, { fase: 'INTERVENCAO', mensagem: request.pedido })
  assert.equal(boardLane(item, { ...data, doctor: intervention }), 3)
  assert.equal(boardLane(item, { ...data, doctor: request, status: 'PAUSADA' }), 3)
  assert.equal(boardLane({ ...item, estado: 'BLOQUEADA' }, { ...data, doctor: request }), 3)
})

test('A verified check still needs an explicit decision, displayed with its own time', () => {
  for (const state of ['VERIFICADA', 'RECUSADA', 'ACEITA']) {
    const panel = dashboard(snapshot(state, true))
    const page = panel()
    assert.equal(page.includes('1 / 1'), state === 'ACEITA', state)
    assert.equal(page.includes('2027-01-01T11:03:00.000Z'), state !== 'VERIFICADA', state)
    assert.equal(page.includes('Entrega aceita'), state === 'ACEITA', state)
    assert.equal(page.includes('Entrega recusada'), state === 'RECUSADA', state)
    const pipeline = panel('pipeline')
    assert.ok(!pipeline.includes('data-job="pr"'))
    assert.equal(pipeline.includes('data-job="aceite" class="job phase-passed"'), state === 'ACEITA')
  }
})
