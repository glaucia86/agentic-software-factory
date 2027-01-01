// Only the controller can advance a review. A model response, a filename and
// the presence of a previously generated plan are never approval decisions.
import { lstatSync, unlinkSync, rmdirSync } from 'node:fs'
import { agora, hash, ok, salvar, serial, texto, ref } from './base.mjs'
import { local, str, exists, json } from './perfil-io.mjs'
import { assertSafeDocument } from './privacy.mjs'
import { projectStore } from './connections.mjs'
import { redigir, perguntarTecnica, specParaPlano, compararAceite } from './produto.mjs'
import { appearance } from './doctor/visual.mjs'

const en = () => appearance.language === 'en'
const changed = 'Review changed · A entrada ou o rascunho mudou. Revise a nova versão.'
const invalid = 'PRD / SPEC · Review required. Confira as aprovações e os documentos locais.'
const ids = (md) => new Set(md.toUpperCase().match(/\bAC-\d{3,}\b/g))
const pin = (c) => local(c.common, 'factory-reviews/' + hash(c.r + '\n' + c.id) + '.json')
function pause() {
  throw Object.assign(
    Error(
      en()
        ? 'Review paused. Resume planning to continue.'
        : 'Revisão pausada. Retome o planejamento para continuar.',
    ),
    { codigo: 'PAUSA_DOCUMENTO' },
  )
}
function text(value, max = 72000, min = 21) {
  ok(
    typeof value === 'string' &&
      value.trim().length >= min &&
      value.length <= max &&
      !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]|\r(?!\n)/.test(
        value,
      ),
    invalid,
  )
  assertSafeDocument(value)
  return value
}
function read(path) {
  ok(lstatSync(path).size <= 300000, invalid)
  return text(str(path))
}
function covers(expected, found) {
  for (const id of expected)
    ok(found.has(id), id + ' · Missing acceptance link. Falta o vínculo com o critério de aceite.')
}
export function conferirCriterios(prd, spec, tarefas) {
  const expected = new Set([...ids(prd), ...ids(spec)])
  if (!expected.size) return
  const found = new Set()
  for (const task of tarefas) {
    const linked = ids([task.referencia, ...task.provas.map((p) => p.criterio)].join('\n'))
    ok(
      linked.size,
      task.id +
        ' · Missing AC-ID. Vincule o cartão a um critério de aceite. IDs · ' +
        [...expected].slice(0, 4).join(', '),
    )
    for (const id of linked) {
      ok(expected.has(id), id + ' · Unknown acceptance criterion. Confira o critério de aceite.')
      found.add(id)
    }
  }
  covers(expected, found)
}

function prdParaPlano(input) {
  if (input.origem.tipo === 'PRD') return input.spec
  if (!input.prd || input.escolhaAceite !== 'SPEC') return input.prd
  // Apply the chosen business rule to both working copies, never the sources.
  const linhas = input.prd.split('\n'),
    i = input.origem.aceite.PRD.linha - 1
  linhas[i] = input.trechosAceite.SPEC + (linhas[i].endsWith('\r') ? '\r' : '')
  return linhas.join('\n')
}

function transcript(answers, imported) {
  const lines = ['# grill-me · ' + (en() ? 'Technical decisions' : 'Decisões técnicas'), '']
  if (imported)
    lines.push(
      en()
        ? 'External plan reviewed locally. No interview provider was called.'
        : 'Plano externo revisado localmente. Nenhum provedor foi consultado.',
    )
  else if (!answers.length) lines.push(en() ? 'No outstanding questions.' : 'Sem perguntas pendentes.')
  for (const [i, a] of answers.entries())
    lines.push(
      '## ' + (i + 1) + '. ' + a.pergunta,
      '',
      (en() ? 'Recommendation' : 'Recomendação') + ' · ' + a.recomendacao,
      '',
      (en() ? 'Answer' : 'Resposta') + ' · ' + a.resposta,
      '',
    )
  return lines.join('\n') + '\n'
}

// The drafts are editable and ignored by Git. Only a matching local checkpoint
// outside the checkout can restore a prior decision. No transcript in Git metadata.
export async function revisarDocumentos(c, input, emitir, options) {
  const {
    documento = redigir,
    pergunta = perguntarTecnica,
    aprovar,
    entrevistar,
    confirmar,
    importado = false,
  } = options
  ok(typeof aprovar === 'function' && (importado || typeof entrevistar === 'function'), invalid)
  const { origem } = input
  const initial = specParaPlano(input)
  const incoming = prdParaPlano(input)
  const scope = hash(
    JSON.stringify([
      c.r,
      c.id,
      origem,
      input.versaoPRD,
      input.escolhaAceite,
      c.privacyRevision,
      c.studio,
      importado,
    ]),
  )
  const dir = '.factory/review-' + c.id + '/' + scope.slice(0, 16)
  const path = (n) => local(c.r, dir + '/' + n)
  const checkpoint = () => path('review.json')
  const anchor = pin(c)
  let saved = exists(anchor) ? str(anchor) : ''
  const last = saved && JSON.parse(saved)
  let state = { registro: [], respostas: [] }
  if (last?.scope === scope && last.review && exists(checkpoint())) {
    const data = str(checkpoint())
    ok(hash(data) === last.review, changed)
    state = JSON.parse(data)
  }
  const drafts = new Map()
  const verify = () => {
    ok((exists(pin(c)) ? str(pin(c)) : '') === saved, changed)
    for (const [name, digest] of drafts)
      ok(exists(path(name)) && hash(read(path(name))) === digest, changed)
    if (c.privacyRevision !== undefined)
      ok(
        projectStore(c.r).read().revision === c.privacyRevision,
        'Connections changed · Confira as conexões.',
      )
    confirmar()
  }
  function save() {
    const raw = serial(state)
    salvar(checkpoint(), raw)
    saved = serial({ scope, review: hash(raw) })
    salvar(pin(c), saved)
  }
  async function draft(fase, name, source, origemDados) {
    if (!exists(path(name))) {
      let md = source
      if (!md) {
        ok(!importado, 'PRD.md · An external plan needs a local PRD. Informe um PRD junto da SPEC.')
        const pending = await write(fase, origemDados)
        md = pending.markdown
        if (fase === 'SPEC') state.pendencias = pending.pendencias
      }
      ok(!exists(path(name)), changed)
      salvar(path(name), text(md))
    }
    const md = read(path(name))
    drafts.set(name, hash(md))
    return md
  }
  async function write(fase, data) {
    emitir(
      fase,
      fase === 'PRD'
        ? en()
          ? 'Drafting the PRD.'
          : 'Preparando o PRD.'
        : en()
          ? 'Preparing the technical specification.'
          : 'Preparando a especificação técnica.',
    )
    verify()
    const result = await documento(c, fase, data, state.registro)
    verify()
    ok(Array.isArray(result?.pendencias) && result.pendencias.length <= 16, invalid)
    const issues = result.pendencias.map((line) => text(line, 1000, 1))
    if (issues.length && (fase === 'PRD' || state.respostas.length || !result.markdown?.trim()))
      throw Error(
        fase +
          ' · ' +
          texto(issues[0], 320) +
          (en() ? ' Review the source document.' : ' Reveja o documento de origem.'),
      )
    return { markdown: text(result.markdown), pendencias: issues }
  }
  async function review(fase, name, markdown) {
    const digest = hash(markdown)
    if (state[fase]?.digest === digest) return
    verify()
    const decision = await aprovar({ fase, markdown, digest, importado, caminho: dir + '/' + name })
    verify()
    if (decision !== true) pause()
    state[fase] = { digest, aprovadoEm: agora(), canal: 'terminal' }
    save()
  }
  const prd = await draft(
    'PRD',
    'PRD.md',
    incoming,
    origem.tipo === 'SPEC' ? { spec: initial } : initial,
  )
  if (state.PRD && state.PRD.digest !== hash(prd)) state = { registro: [], respostas: [] }
  save()
  await review('PRD', 'PRD.md', prd)
  // A different PRD gets a different working copy, preserving earlier edits.
  const name = hash(prd).slice(0, 12) + '/spec.md'
  let spec = await draft('SPEC', name, origem.tipo === 'SPEC' ? initial : undefined, prd)
  if (state.spec && state.spec !== hash(spec)) {
    delete state.SPEC
    delete state.questao
    state.pronta = false
    state.respostas = []
    state.pendencias = []
  }
  state.spec = hash(spec)
  save()
  if (!state.pronta && !importado) {
    emitir(
      'GRILL',
      en()
        ? 'Reviewing the draft for open technical decisions.'
        : 'Conferindo decisões técnicas pendentes.',
    )
    const data = () => ({ prd, spec, respostas: state.respostas, pendencias: state.pendencias ?? [] })
    for (;;) {
      if (!state.questao) {
        verify()
        const result = await pergunta(c, data(), state.registro)
        verify()
        if (result?.pergunta === '' && result.recomendacao === '' && result.motivo === '') {
          ok(!state.pendencias?.length || state.respostas.length > 0, invalid)
          break
        }
        ok(state.respostas.length < 16, 'Interview limit · Divida o escopo e revise o PRD.')
        const q = {
          pergunta: text(result?.pergunta, 600, 1),
          recomendacao: text(result?.recomendacao, 1000, 1),
          motivo: text(result?.motivo, 1000, 1),
        }
        ok(
          !state.respostas.some(
            (a) => a.pergunta.trim().toLowerCase() === q.pergunta.trim().toLowerCase(),
          ),
          'Repeated question · Pergunta técnica repetida. Revise a SPEC.',
        )
        state.questao = q
        save()
      }
      verify()
      const answer = await entrevistar({ ...state.questao, numero: state.respostas.length + 1 })
      verify()
      if (typeof answer !== 'string' || !answer.trim()) pause()
      const { pergunta: asked, recomendacao } = state.questao
      state.respostas.push({ pergunta: asked, recomendacao, resposta: text(answer.trim(), 2000, 1) })
      delete state.questao
      save()
    }
    if (state.respostas.length) {
      const revised = await write('SPEC', data())
      spec = revised.markdown
      salvar(path(name), spec)
      state.spec = hash(spec)
      drafts.set(name, state.spec)
    }
    state.pronta = true
    save()
  }
  ok(
    !compararAceite(spec, prd),
    'SPEC e PRD · Resolve conflicting acceptance rules. Revise as regras de aceite.',
  )
  if (incoming || origem.tipo !== 'SPEC') covers(ids(prd), ids(spec))
  await review('SPEC', name, spec)
  verify()
  const tech = transcript(state.respostas, importado)
  const approvals = {
    versao: 1,
    PRD: state.PRD,
    SPEC: { ...state.SPEC, prd: hash(prd), entrevista: hash(tech) },
    perguntas: state.respostas.length,
    importado,
  }
  const extras = {
    'PRD.md': prd,
    'respostas-grill-me-tech.md': tech,
    'aprovacoes.json': serial(approvals),
  }
  if (origem.tipo === 'ENTREVISTA') extras['respostas-grill-me.md'] = input.spec
  function finish() {
    const receipt = hash(str(local(c.dir, 'origem.json')))
    salvar(pin(c), { receipt })
    // Clean only the actual copies we wrote, after the sprint was saved.
    try {
      for (const [n, d] of drafts) if (hash(read(path(n))) === d) unlinkSync(path(n))
      if (hash(str(checkpoint())) === JSON.parse(saved).review) unlinkSync(checkpoint())
      rmdirSync(path(name.split('/')[0]))
      rmdirSync(local(c.r, dir))
      rmdirSync(local(c.r, '.factory/review-' + c.id))
    } catch {
      /* A previous version or a user edit stays in place. */
    }
  }
  return { spec, prd, extras, registro: state.registro, verify, finish }
}

export function conferirAprovacoes(c) {
  const origin = local(c.dir, 'origem.json')
  const anchor = pin(c)
  const stamp = exists(anchor) && json(anchor)
  if (!stamp?.receipt && !exists(origin) && !exists(local(c.dir, 'aprovacoes.json'))) return // Imported legacy fixtures.
  if (
    !stamp?.receipt &&
    exists(c.estado) &&
    exists(origin) &&
    !json(origin).revisao &&
    !exists(local(c.dir, 'aprovacoes.json'))
  )
    return
  ok(stamp?.receipt && exists(origin) && hash(str(origin)) === stamp.receipt, invalid)
  const doc = json(origin)
  ok(
    doc.revisao === 1 &&
      doc.plano === hash(str(local(c.dir, 'plano.json'))) &&
      doc.md === hash(str(local(c.dir, 'implementation.md'))),
    invalid,
  )
  for (const [file, digest] of Object.entries(doc.arquivos))
    ok(hash(str(local(c.dir, file))) === digest, invalid)
  const { PRD, SPEC } = json(local(c.dir, 'aprovacoes.json'))
  ok(
    PRD?.digest === doc.arquivos['PRD.md'] &&
      SPEC?.prd === PRD.digest &&
      SPEC.digest === doc.arquivos['spec.md'] &&
      SPEC.entrevista === doc.arquivos['respostas-grill-me-tech.md'],
    invalid,
  )
  if (!exists(c.estado)) {
    ok(ref(c.r, 'refs/heads/' + doc.branch) === doc.head, changed)
    for (const source of doc.fontes)
      ok(
        exists(local(c.r, source.fonte)) && hash(read(local(c.r, source.fonte))) === source.digest,
        changed,
      )
  }
}
