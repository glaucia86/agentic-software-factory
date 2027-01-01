import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { contexto, git, hash, ler, obj, salvar, salvarNovo } from '../motor/lib/base.mjs'
import { dados } from '../motor/lib/observacao.mjs'
import { servir } from '../motor/lib/dashboard.mjs'
import { tela } from '../motor/lib/painel.mjs'
import { vigia } from '../motor/lib/doctor/vigia.mjs'
import { central } from '../motor/lib/doctor/painel.mjs'
import { boardLane } from '../src/ui/kanban.mts'

const cli = fileURLToPath(new URL('../motor/fabrica.mjs', import.meta.url))
const pacote = hash('synthetic package')
const ambiente = 'homologacao'
const criterios = ['Pendentes mostra apenas A', 'Todas restaura A e B sem alterar os estados']
function projeto(t, validacoesFinais = criterios) {
  const cwd = mkdtempSync(join(tmpdir(), 'factory-target-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  git(cwd, 'init', '-q', '-b', 'ensaio')
  const commit = (label) => {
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
      label,
      '--allow-empty',
    )
    return git(cwd, 'rev-parse', 'HEAD')
  }
  const anterior = commit('previous'),
    ponta = commit('integrated')
  const c = contexto(cwd, '07')
  const p = obj(new URL('../motor/exemplo/plano.json', import.meta.url))
  p.base = 'ensaio'
  p.validacoesFinais = validacoesFinais
  salvarNovo(c, p, '# Verificar as duas vistas e preservar os estados.')
  git(cwd, 'branch', 'factory-local/07', ponta)
  const f = {
    id: c.id,
    execucao: randomUUID(),
    raiz: c.r,
    plano: hash(ler(c.plano)),
    spec: hash(ler(c.spec)),
    versao: 7,
    destino: 'factory-local/07',
    ponta,
    status: 'AGUARDA_ACEITE',
    fim: new Date().toISOString(),
    atual: null,
    simulacao: true,
    fila: p.tarefas.map((task, i) => ({
      id: task.id,
      estado: 'VERIFICADA_LOCAL',
      integrada: i ? ponta : anterior,
      sha: anterior,
      rodadas: 2,
    })),
  }
  salvar(c.estado, f)
  const run = (lang, ...args) =>
    spawnSync(process.execPath, [cli, 'destino', '07', ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, FACTORY_LANG: lang, NO_COLOR: '1' },
      timeout: 15000,
    })
  const command = (...args) => {
    const r = run('pt-BR', ...args)
    assert.equal(r.status, 0, r.stderr || r.stdout)
    return r.stdout
  }
  const payload = (changes = {}) => ({
    ambiente,
    http: 200,
    sha: ponta,
    pacoteSha256: pacote,
    observadoEm: new Date().toISOString(),
    validacoes: criterios.map((criterio, i) => ({
      criterio,
      resultado: 'PASS',
      observado: i ? 'A aberta e B concluída' : 'A aberta',
    })),
    ...changes,
  })
  const registrar = (data) => {
    salvar(join(c.r, 'prova.json'), data)
    return run('en', 'registrar', 'prova.json')
  }
  const lerAlvo = () => dados(c).itens.find((item) => item.id === 'T02').destino
  return { c, f, anterior, ponta, command, run, payload, registrar, lerAlvo }
}

test('HTTP 200 serving the previous SHA keeps delivery open until a new observation and a separate decision', async (t) => {
  const { c, f, anterior, ponta, command, run, payload, registrar, lerAlvo } = projeto(t)
  const before = dados(c)
  assert.notEqual(boardLane(before.itens[1], before), 4, 'Local integration cannot prove a target check')
  assert.equal(lerAlvo().situacao, 'PENDENTE')
  assert.match(command('preparar', ambiente, pacote), new RegExp(ponta))
  let version = anterior
  const items = [
    { id: 'A', done: false },
    { id: 'B', done: true },
  ]
  const server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(
      JSON.stringify({
        sha: version,
        pacoteSha256: pacote,
        items: req.url === '/pending' ? items.filter((x) => !x.done) : items,
      }),
    )
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const observe = async () => {
    const url = 'http://127.0.0.1:' + server.address().port
    const pending = await (await fetch(url + '/pending')).json()
    const response = await fetch(url + '/all')
    const all = await response.json()
    assert.equal(pending.sha, all.sha)
    assert.deepEqual(pending.items, [{ id: 'A', done: false }])
    assert.deepEqual(all.items, [
      { id: 'A', done: false },
      { id: 'B', done: true },
    ])
    return registrar(
      payload({
        sha: all.sha,
        pacoteSha256: all.pacoteSha256,
        http: response.status,
        validacoes: [pending, all].map((data, i) => ({
          criterio: criterios[i],
          resultado: 'PASS',
          observado: JSON.stringify(data.items),
        })),
      }),
    )
  }
  const mismatch = await observe()
  assert.equal(mismatch.status, 2, mismatch.stderr)
  assert.match(mismatch.stdout, /mismatch/i)
  const wrong = lerAlvo()
  assert.equal(wrong.situacao, 'DIVERGENTE')
  assert.doesNotMatch(dados(c).proxima, /registre o aceite/)
  assert.doesNotMatch(tela(c), /Aguardando decisão humana/)
  assert.equal(wrong.shaEsperado, ponta)
  assert.equal(wrong.observacao.sha, anterior)
  assert.equal(wrong.observacao.http, 200)
  assert.notEqual(boardLane(dados(c).itens[1], dados(c)), 4)
  assert.equal(run('en', 'aceitar', wrong.recibo).status, 1)

  version = ponta
  const ok = await observe()
  assert.equal(ok.status, 0, ok.stderr)
  const verified = lerAlvo()
  assert.equal(verified.situacao, 'VERIFICADA')
  assert.equal(dados(c).itens[1].etapa, 'ACEITE')
  assert.equal(run('pt-BR', 'aceitar', wrong.recibo).status, 1)
  assert.match(command('aceitar', verified.recibo), /aceite registrado/i)
  const accepted = dados(c)
  assert.equal(boardLane(accepted.itens[1], accepted), 4)
  assert.equal(lerAlvo().decisao.tipo, 'ACEITA')
  assert.doesNotMatch(tela(c), /Aguardando decisão humana/)
  assert.doesNotMatch(accepted.proxima, /registre o aceite/)
  assert.equal(vigia()(accepted, { fase: 'CONCLUIDO' }).pedido, '')
  const observer = await central({
    raiz: c.r,
    id: c.id,
    fonte: 'nativa',
    web: false,
    push: false,
    som: false,
  })
  try {
    await observer.mudar({ fase: 'OBSERVAR' })
    assert.equal((await observer.pagina()).doctor.pedido, '')
  } finally {
    await observer.fechar()
  }
  version = anterior
  assert.equal((await observe()).status, 2)
  assert.equal(lerAlvo().situacao, 'DIVERGENTE')
  assert.equal(lerAlvo().decisao, undefined)
  assert.notEqual(boardLane(dados(c).itens[1], dados(c)), 4)
  assert.deepEqual(obj(c.estado), f, 'The AFK queue, rounds and local proofs are preserved')
  assert.match(ler(join(c.e, 'destino.json')), /ACEITA/)
  assert.equal(git(c.r, 'branch', '--show-current'), 'ensaio')
})

test('A final check on the integrated tip follows the last integration, even when viewing another card', async (t) => {
  const { c, f, command, registrar, payload } = projeto(t)
  const p = obj(c.plano)
  p.tarefas[1].depende = []
  salvar(c.plano, p)
  f.plano = hash(ler(c.plano))
  f.fila.forEach((row, i) => {
    row.integrada = i ? row.sha : f.ponta
    row.estado = 'INTEGRADA'
  })
  f.repo = 'example/fixture'
  f.destino = c.destino
  salvar(c.estado, f)
  command('preparar', ambiente, pacote)
  assert.equal(registrar(payload({ ambiente: 'outro' })).status, 2)
  const app = await servir(c)
  t.after(() => app.fechar())
  const url = new URL(app.url)
  const res = await fetch(url.origin + '/dados?id=T02', { headers: { 'X-Fabrica': url.hash.slice(1) } })
  assert.equal(res.status, 200)
  const d = await res.json()
  assert.equal(d.foco, 'T01')
  assert.equal(d.atual, 'T02')
  assert.equal(d.itens[0].destino.situacao, 'DIVERGENTE')
  assert.notEqual(boardLane(d.itens[0], d), 4)
  assert.equal(boardLane(d.itens[1], d), 4)
})

test('Sprints without deferred checks preserve their local completion semantics', (t) => {
  const { c, run } = projeto(t, [])
  const d = dados(c)
  assert.equal(boardLane(d.itens[1], d), 4)
  assert.equal(d.itens[1].destino, undefined)
  assert.equal(run('en', 'preparar', ambiente, pacote).status, 1)
  assert.equal(existsSync(join(c.e, 'destino.json')), false)
})

test('Planned behavior remains comparable beyond the normal log excerpt limit', (t) => {
  const criterio = 'Conservar os dados. '.repeat(24).trim()
  const { c } = projeto(t, [criterio])
  assert.deepEqual(dados(c).validacoesFinais, [criterio])
})

test('A changed approval record prevents accepting an otherwise valid receipt', (t) => {
  const { c, command, run, registrar, payload, lerAlvo } = projeto(t)
  command('preparar', ambiente, pacote)
  assert.equal(registrar(payload()).status, 0)
  const { recibo } = lerAlvo()
  salvar(join(c.dir, 'aprovacoes.json'), { PRD: {}, SPEC: {} })
  assert.equal(run('en', 'aceitar', recibo).status, 1)
  assert.equal(lerAlvo().situacao, 'INVALIDA')
  assert.equal(obj(join(c.e, 'destino.json')).historico.at(-1).decisao, undefined)
})

test('The return summary follows the target receipt without requesting an already recorded acceptance', (t) => {
  const { c, command, registrar, payload, lerAlvo } = projeto(t)
  const home = mkdtempSync(join(tmpdir(), 'factory-visit-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const visit = (lang) => {
    const result = spawnSync(
      process.execPath,
      [join(import.meta.dirname, '..', 'factory.mjs'), '--changes', c.id],
      {
        cwd: c.r,
        encoding: 'utf8',
        timeout: 15000,
        env: { ...process.env, HOME: home, USERPROFILE: home, FACTORY_LANG: lang },
      },
    )
    assert.equal(result.status, 0, result.stderr)
    return result.stdout
  }
  command('preparar', ambiente, pacote)
  assert.equal(registrar(payload({ http: 500 })).status, 2)
  assert.match(visit('en'), /Target evidence mismatch/)
  assert.equal(registrar(payload()).status, 0)
  assert.match(visit('pt-BR'), /Destino verificado/)
  command('aceitar', lerAlvo().recibo)
  const accepted = visit('en')
  assert.match(accepted, /Verified results[\s\S]*Acceptance recorded/)
  assert.doesNotMatch(accepted, /Pending decisions|Review candidate for acceptance/)
  assert.doesNotMatch(visit('pt-BR'), /Aceite pendente/)
})

test('HTTP, artifact, environment and all planned behaviors are checked on the same receipt', (t) => {
  const { command, run, payload, registrar, lerAlvo } = projeto(t)
  command('preparar', ambiente, pacote)
  const { validacoes } = payload()
  for (const changes of [
    { http: 503 },
    { pacoteSha256: hash('other') },
    { ambiente: 'qa' },
    { sha: null },
    { pacoteSha256: null },
    { validacoes: [] },
    { validacoes: [validacoes[0], validacoes[0]] },
    { validacoes: [validacoes[0], { ...validacoes[1], resultado: 'FAIL' }] },
  ]) {
    const r = registrar(payload(changes))
    assert.equal(r.status, 2, r.stderr)
    assert.equal(lerAlvo().situacao, 'DIVERGENTE')
  }
  const old = payload()
  assert.equal(registrar(old).status, 0)
  const verified = lerAlvo()
  const no = run('pt-BR', 'recusar', verified.recibo)
  assert.equal(no.status, 2)
  assert.equal(lerAlvo().situacao, 'RECUSADA')
  assert.equal(run('en', 'aceitar', verified.recibo).status, 1)
  assert.equal(registrar(old).status, 1, 'A replay cannot displace the refusal')
  assert.equal(lerAlvo().situacao, 'RECUSADA')
  command('preparar', ambiente, hash('new build'))
  assert.equal(lerAlvo().situacao, 'PENDENTE')
  assert.equal(lerAlvo().decisao, undefined)
})

test('No writes during a manual pause, active reservation, stale run or mismatched scope', (t) => {
  const { c, f, run, payload, registrar, command, lerAlvo } = projeto(t)
  command('preparar', ambiente, pacote)
  const path = join(c.e, 'destino.json'),
    before = ler(path)
  for (const file of [join(c.r, '.factory', 'PAUSAR'), c.pausa, c.lock]) {
    writeFileSync(file, 'preserve')
    assert.equal(registrar(payload()).status, 1)
    assert.equal(ler(path), before)
    assert.equal(ler(file), 'preserve')
    rmSync(file)
  }
  for (const change of [
    { status: 'RODANDO' },
    { execucao: randomUUID() },
    { spec: hash('new') },
    { plano: hash('new') },
    { raiz: 'outro' },
    { ponta: f.fila[0].integrada },
  ]) {
    salvar(c.estado, { ...f, ...change })
    assert.equal(run('en', 'preparar', ambiente, pacote).status, 1)
    assert.equal(ler(path), before)
  }
  salvar(c.estado, f)
  assert.equal(registrar(payload()).status, 0)
  const receipt = lerAlvo().recibo
  const record = obj(path)
  record.historico.at(-1).observacao.sha = f.fila[0].integrada
  salvar(path, record)
  assert.equal(lerAlvo().situacao, 'INVALIDA')
  assert.equal(run('en', 'aceitar', receipt).status, 1)
  assert.deepEqual(obj(path), record)
})

test('Malformed or private observations never enter the dashboard, receipt or terminal', (t) => {
  const { c, command, payload, registrar, lerAlvo } = projeto(t)
  command('preparar', ambiente, pacote)
  const path = join(c.e, 'destino.json'),
    before = ler(path)
  for (const changes of [
    { observadoEm: '2001-01-01T00:00:00.000Z' },
    { observadoEm: '2099-01-01T00:00:00.000Z' },
    { sha: 'a'.repeat(12) },
    { http: '200' },
    { decisao: 'ACEITA' },
    {
      validacoes: [
        {
          criterio: criterios[0],
          resultado: 'PASS',
          observado: 'https://example.invalid/?sig=private-fixture',
        },
      ],
    },
    {
      validacoes: [
        { criterio: criterios[0], resultado: 'PASS', observado: 'authorization: private-fixture' },
      ],
    },
  ]) {
    const r = registrar(payload(changes))
    assert.equal(r.status, 1)
    assert.doesNotMatch(r.stdout + r.stderr + JSON.stringify(dados(c)), /private-fixture/)
    assert.equal(ler(path), before)
    assert.equal(lerAlvo().situacao, 'PENDENTE')
  }
})

test('A masked display label cannot replace or invalidate the exact approved criterion', (t) => {
  const criterion = 'The password reset form opens'
  const { c, command, registrar, payload, lerAlvo } = projeto(t, [criterion])
  command('preparar', ambiente, pacote)
  const record = (criterio) =>
    registrar(payload({ validacoes: [{ criterio, resultado: 'PASS', observado: 'Form visible' }] }))
  const [display] = dados(c).validacoesFinais
  assert.notEqual(display, criterion)
  assert.equal(record(display).status, 2)
  assert.equal(lerAlvo().situacao, 'DIVERGENTE')
  const exact = record(criterion)
  assert.equal(exact.status, 0, exact.stderr)
  assert.match(exact.stdout, /Target verified/)
  const verified = lerAlvo()
  assert.equal(verified.situacao, 'VERIFICADA')
  assert.equal(verified.observacao.validacoes[0].criterio, display)
  const path = join(c.e, 'destino.json')
  assert.equal(obj(path).historico.at(-1).observacao.validacoes[0].criterio, criterion)
  const before = ler(path)
  for (const input of [
    'password: private-fixture',
    'https://example.invalid/?sig=private-fixture',
    criterion + '\x1b[0m',
    criterion + '\u0085',
    criterion + '\u202e',
    criterion + '\u2066',
  ]) {
    const rejected = record(input)
    assert.equal(rejected.status, 1)
    assert.doesNotMatch(rejected.stdout + rejected.stderr, /private-fixture/)
    assert.equal(ler(path), before)
  }
  assert.match(command('aceitar', verified.recibo), /Aceite registrado/)
})

test('An exact multiline plan criterion stays verifiable without changing the receipt or printing controls', (t) => {
  const criterio = 'Pendentes mostra A\r\n\tTodas restaura B'
  const { c, command, registrar, payload, lerAlvo } = projeto(t, [criterio])
  command('preparar', ambiente, pacote)
  const record = (line, observado = 'A e B') =>
    registrar(payload({ validacoes: [{ criterio: line, resultado: 'PASS', observado }] }))
  assert.equal(record(criterio.replace(/[\r\n\t]/g, ' ')).status, 2)
  assert.equal(lerAlvo().situacao, 'DIVERGENTE')
  const exact = record(criterio)
  assert.equal(exact.status, 0, exact.stderr)
  const verified = lerAlvo()
  assert.equal(verified.situacao, 'VERIFICADA')
  assert.equal(obj(join(c.e, 'destino.json')).historico.at(-1).observacao.validacoes[0].criterio, criterio)
  assert.ok(exact.stdout.includes('Pendentes mostra A\\r\\n\\tTodas restaura B'))
  assert.equal(dados(c).validacoesFinais[0], verified.observacao.validacoes[0].criterio)
  assert.equal(record(criterio + '\u0007').status, 1)
  assert.equal(record(criterio, 'A\nB').status, 1)
  assert.equal(record('Pendentes\nsenha: private-fixture').status, 1)
  assert.equal(lerAlvo().recibo, verified.recibo)
  command('aceitar', verified.recibo)
  assert.equal(lerAlvo().situacao, 'ACEITA')
})
