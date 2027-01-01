import { lstatSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { agora, hash, ler, obj, ok, privado, ref, salvar, texto, validar } from './base.mjs'
import { exists, local } from './perfil-io.mjs'
import { checkTextFields, redact } from './privacy.mjs'
import { conferirAprovacoes } from './approval.mjs'

// The executor keeps its own ledger. An operator records the target and the
// independent observation here, without executing a plan command or deploying.
const invalid = 'Invalid target evidence · Confira a prova de destino.'
const stale = 'Candidate changed · Confira a candidata, o plano e a SPEC.'
const digest = (s) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s)
const commit = (s) => typeof s === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(s)
const alias = (s) => typeof s === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/.test(s)
const date = (s) =>
  typeof s === 'string' && Number.isFinite(Date.parse(s)) && new Date(s).toISOString() === s
const exact = (o, keys) =>
  o &&
  typeof o === 'object' &&
  !Array.isArray(o) &&
  Object.keys(o).length === keys.length &&
  keys.every((k) => Object.hasOwn(o, k))

function readJson(path, limit) {
  const file = lstatSync(path, { throwIfNoEntry: false })
  ok(file?.isFile() && file.size <= limit, invalid)
  try {
    return obj(path)
  } catch {
    throw Error(invalid)
  }
}

function candidate(c, p, f) {
  conferirAprovacoes(c)
  const tasks = validar(p)
  const last = f.fila.filter((row) => row.integrada === f.ponta)
  ok(
    f.id === c.id &&
      f.raiz === c.r &&
      f.status === 'AGUARDA_ACEITE' &&
      !f.atual &&
      !f.previa &&
      f.plano === hash(ler(c.plano)) &&
      f.spec === hash(ler(c.spec)) &&
      f.execucao &&
      commit(f.ponta) &&
      f.destino === (f.repo ? c.destino : 'factory-local/' + c.id) &&
      last.length === 1 &&
      tasks.length === f.fila.length &&
      tasks.every(
        (t, i) =>
          t.id === f.fila[i].id &&
          commit(f.fila[i].integrada) &&
          ['INTEGRADA', 'VERIFICADA_LOCAL'].includes(f.fila[i].estado),
      ),
    stale,
  )
  ok(p.validacoesFinais?.length, 'No planned target checks · Não há validações finais planejadas.')
  const vinculo = hash(
    JSON.stringify([f.execucao, c.id, f.destino, f.repo, f.ponta, f.spec, f.plano, last[0].id]),
  )
  const path = local(c.e, 'destino.json')
  const record = exists(path) ? readJson(path, 8 * 1024 * 1024) : { versao: 1, vinculo, historico: [] }
  ok(record.versao === 1 && record.vinculo === vinculo && Array.isArray(record.historico), stale)
  return {
    path,
    record,
    shaEsperado: f.ponta,
    criterios: p.validacoesFinais,
    revision: hash(JSON.stringify(record)),
  }
}

// Keep the approved string for matching and the receipt. Only mask and
// escape the one-line copy shown in the CLI and dashboard.
export const criterioVisivel = (s) =>
  redact(s).replace(/[\\\r\n\t]/g, (ch) => JSON.stringify(ch).slice(1, -1))

function validCriterion(s) {
  // As at plan intake, checkTextFields screens the original input for credentials.
  return (
    typeof s === 'string' &&
    s.trim() &&
    s.length <= 1500 &&
    !/[\p{Cc}\p{Bidi_Control}]/u.test(s.replace(/[\r\n\t]/g, ''))
  )
}

function validateObservation(o, prepared, registered) {
  ok(
    exact(o, ['ambiente', 'sha', 'pacoteSha256', 'http', 'observadoEm', 'validacoes']) &&
      alias(o.ambiente) &&
      (commit(o.sha) || o.sha === null) &&
      (digest(o.pacoteSha256) || o.pacoteSha256 === null) &&
      Number.isInteger(o.http) &&
      o.http >= 100 &&
      o.http < 600 &&
      date(o.observadoEm) &&
      o.observadoEm >= prepared &&
      o.observadoEm <= registered &&
      Array.isArray(o.validacoes) &&
      o.validacoes.every(
        (v) =>
          exact(v, ['criterio', 'resultado', 'observado']) &&
          ['PASS', 'FAIL'].includes(v.resultado) &&
          validCriterion(v.criterio) &&
          typeof v.observado === 'string' &&
          v.observado.trim() &&
          texto(v.observado, 1500) === v.observado,
      ),
    invalid,
  )
  checkTextFields(o)
}

function receipt({ vinculo, historico }) {
  const { ambiente, pacoteSha256, preparadoEm, registradoEm, observacao } = historico.at(-1)
  return hash(
    JSON.stringify([
      vinculo,
      historico.length,
      ambiente,
      pacoteSha256,
      preparadoEm,
      registradoEm,
      observacao,
    ]),
  )
}

function summary({ record, shaEsperado, criterios }) {
  const { historico } = record
  const item = historico.at(-1)
  const view = { situacao: 'PENDENTE', shaEsperado }
  if (!item) return view
  const { ambiente, pacoteSha256, preparadoEm, observacao, registradoEm, decisao } = item
  ok(alias(ambiente) && digest(pacoteSha256) && date(preparadoEm) && preparadoEm <= agora(), invalid)
  checkTextFields(ambiente)
  Object.assign(view, { ambiente, pacoteSha256 })
  if (!observacao) return view
  ok(date(registradoEm) && registradoEm <= agora(), invalid)
  validateObservation(observacao, preparadoEm, registradoEm)
  const o = observacao
  // Bind each reported behavior to the exact check at that position in the approved plan.
  const matched =
    o.ambiente === ambiente &&
    o.sha === shaEsperado &&
    o.pacoteSha256 === pacoteSha256 &&
    o.http >= 200 &&
    o.http < 300 &&
    o.validacoes.length === criterios.length &&
    criterios.every(
      (line, i) => o.validacoes[i].criterio === line && o.validacoes[i].resultado === 'PASS',
    )
  const recibo = receipt(record)
  ok(item.recibo === recibo, invalid)
  const validacoes = o.validacoes.map((v) => ({ ...v, criterio: criterioVisivel(v.criterio) }))
  Object.assign(view, {
    observacao: { ...observacao, validacoes },
    recibo,
    situacao: matched ? 'VERIFICADA' : 'DIVERGENTE',
  })
  if (decisao) {
    ok(
      exact(decisao, ['tipo', 'em', 'recibo']) &&
        decisao.recibo === recibo &&
        date(decisao.em) &&
        decisao.em >= registradoEm &&
        decisao.em <= agora() &&
        (decisao.tipo === 'RECUSADA' || (matched && decisao.tipo === 'ACEITA')),
      invalid,
    )
    view.decisao = decisao
    view.situacao = decisao.tipo
  }
  return view
}

export function provaDestino(c, p, f) {
  if (f.status !== 'AGUARDA_ACEITE' || !p.validacoesFinais?.length) return
  try {
    return summary(candidate(c, p, f))
  } catch {
    return { situacao: 'INVALIDA', shaEsperado: commit(f.ponta) ? f.ponta : '' }
  }
}

export function registrarDestino(c, args) {
  const p = obj(c.plano),
    f = obj(c.estado)
  const ctx = candidate(c, p, f)
  const { record, path } = ctx
  const { historico } = record
  const last = historico.at(-1)
  const current = summary(ctx)
  const [op, value, packageHash] = args
  if (!op) return current
  const paused = () => exists(c.pausa) || exists(join(c.r, '.factory', 'PAUSAR'))
  ok(!paused(), 'Manual pause · Pausa manual ativa.')
  if (op === 'preparar') {
    ok(args.length === 3 && alias(value) && digest(packageHash), invalid)
    historico.push({ ambiente: value, pacoteSha256: packageHash, preparadoEm: agora() })
  } else if (op === 'registrar') {
    ok(
      args.length === 2 && last,
      'Prepare the target first · Prepare o destino antes de registrar a prova.',
    )
    const observacao = readJson(resolve(value), 256 * 1024)
    const { ambiente, pacoteSha256, preparadoEm } = last
    const registradoEm = agora()
    validateObservation(observacao, last.observacao?.observadoEm ?? preparadoEm, registradoEm)
    if (last.observacao) {
      ok(observacao.observadoEm > last.observacao.observadoEm, invalid)
    }
    historico.push({ ambiente, pacoteSha256, preparadoEm, registradoEm, observacao })
    historico.at(-1).recibo = receipt(record)
  } else {
    ok(
      ['aceitar', 'recusar'].includes(op) &&
        args.length === 2 &&
        digest(value) &&
        value === current.recibo &&
        !current.decisao &&
        (op === 'recusar' || current.situacao === 'VERIFICADA'),
      'Review the current receipt · Confira a prova e o recibo atual antes de decidir.',
    )
    last.decisao = { tipo: op === 'aceitar' ? 'ACEITA' : 'RECUSADA', em: agora(), recibo: value }
  }
  const result = summary(ctx)
  ok(
    Buffer.byteLength(JSON.stringify(record, null, 2)) < 8 * 1024 * 1024,
    'Evidence history full · Preserve o histórico de provas antes de continuar.',
  )
  ok(f.repo || ref(c.r, 'refs/heads/' + f.destino) === f.ponta, stale)
  privado(c)
  ok(!paused() && candidate(c, obj(c.plano), obj(c.estado)).revision === ctx.revision, stale)
  salvar(path, record)
  return result
}

export function mensagemDestino(d, language) {
  const en = language === 'en'
  const label = {
    PENDENTE: en ? 'Target evidence pending' : 'Prova de destino pendente',
    DIVERGENTE: en ? 'Target evidence mismatch' : 'Prova de destino divergente',
    VERIFICADA: en
      ? 'Target verified. Human acceptance pending.'
      : 'Destino verificado. Aguarda aceite humano.',
    RECUSADA: en ? 'Acceptance declined' : 'Aceite recusado',
    ACEITA: en ? 'Acceptance recorded' : 'Aceite registrado',
    INVALIDA: en
      ? 'Invalid evidence. Review the local record.'
      : 'Prova inválida. Confira o registro local.',
  }
  return label[d.situacao]
}

export function resumoDestino(d, language) {
  if (!d) return []
  const en = language === 'en'
  const o = d.observacao
  return [
    mensagemDestino(d, language),
    [en ? 'Expected' : 'Esperado', d.ambiente, d.shaEsperado, d.pacoteSha256]
      .filter(Boolean)
      .join(' · '),
    ...(o
      ? [
          [
            en ? 'Observed' : 'Observado',
            o.ambiente,
            o.sha ?? '—',
            o.pacoteSha256 ?? '—',
            'HTTP ' + o.http,
            o.observadoEm,
          ].join(' · '),
          ...o.validacoes.map((v) => [v.criterio, v.resultado, v.observado].join(' · ')),
          (en ? 'Receipt' : 'Recibo') + ' · ' + d.recibo,
        ]
      : []),
    ...(d.decisao ? [(en ? 'Decision' : 'Decisão') + ' · ' + d.decisao.em] : []),
  ]
}
