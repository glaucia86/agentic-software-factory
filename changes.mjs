// Read-only sprint view. The private visit file contains hashes, never source data.
import fs from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { abs, same, inside, hash, local, newFile } from './motor/lib/perfil-io.mjs'
import { redact } from './motor/lib/privacy.mjs'
import { contexto } from './motor/lib/base.mjs'
import { provaDestino, mensagemDestino } from './motor/lib/destino.mjs'

function requireValid(condition) {
  if (!condition) throw Error('Invalid sprint or visit')
}

const stat = (path) => fs.lstatSync(path, { throwIfNoEntry: false })
const revision = (v) => typeof v === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(v)
const digest = (value) => hash(JSON.stringify(value))
const privateMode = (s) =>
  process.platform === 'win32' || (s.uid === process.getuid() && !(s.mode & 0o077))

function read(path, privateFile = false) {
  const s = fs.lstatSync(path)
  requireValid(
    s.isFile() && s.nlink === 1 && s.size <= 4 * 1024 * 1024 && (!privateFile || privateMode(s)),
  )
  const fd = fs.openSync(path, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0))
  try {
    const opened = fs.fstatSync(fd)
    requireValid(opened.dev === s.dev && opened.ino === s.ino && opened.size === s.size)
    return JSON.parse(fs.readFileSync(fd, 'utf8'))
  } finally {
    fs.closeSync(fd)
  }
}

function visit(root, key) {
  const home = abs(homedir())
  const folder = local(home, '.agentic-factory/visits')
  requireValid(!inside(root, folder))
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 })
  const info = fs.lstatSync(folder)
  requireValid(info.isDirectory() && privateMode(info) && same(abs(folder), folder))
  const file = join(folder, key + '.json')
  const last = stat(file) ? read(file, true) : []
  requireValid(
    Array.isArray(last) && last.every((v) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v)),
  )
  return {
    seen: new Set(last),
    save(current) {
      // Switching language or reopening an unchanged view is a read-only visit.
      if (current.length === last.length && current.every((item, i) => item === last[i])) return
      requireValid(same(abs(folder), folder))
      const temporary = join(folder, randomUUID() + '.tmp')
      newFile(temporary, JSON.stringify(current))
      try {
        fs.renameSync(temporary, file)
      } catch (error) {
        fs.unlinkSync(temporary)
        throw error
      }
    },
  }
}

const stages = new Map([
  ['ISOLAR', ['Isolate', 'Isolamento']],
  ['RED', ['Failing test', 'Teste inicial']],
  ['CONSTRUIR', ['Build', 'Construção']],
  ['PROVAR', ['Checks', 'Provas']],
  ['REVISAR', ['Review', 'Revisão']],
  ['ENTREGAR', ['Delivery', 'Entrega']],
  ['SMOKE', ['Smoke test', 'Teste integrado']],
])

function evidence(area, row, say) {
  const ref = row.id + '/resultado.json'
  const path = local(area, ref)
  if (!stat(path)) return
  const result = read(path)
  requireValid(result?.id === row.id)
  const check = result.smoke
  if (
    !revision(row.integrada) ||
    !revision(row.sha) ||
    result.integrada !== row.integrada ||
    result.sha !== row.sha ||
    (row.estado === 'VERIFICADA_LOCAL' && row.integrada !== row.sha) ||
    check?.integrada !== row.integrada ||
    check.tipo !== 'smoke' ||
    check.resultado !== 'PASS' ||
    typeof check.digest !== 'string' ||
    !/^[0-9a-f]{64}$/.test(check.digest) ||
    typeof check.observado !== 'string' ||
    !check.observado.trim()
  )
    return
  // A project-wide smoke test can show the same first three tests on every card.
  // Identify each candidate by its own checks, keeping the integrated smoke as a separate gate.
  if (result.provas !== undefined && !Array.isArray(result.provas)) return
  const criteria = (result.provas ?? []).filter((p) => /^criterio-\d+$/.test(p?.tipo))
  if (
    criteria.some(
      (p) =>
        p.resultado !== 'PASS' ||
        p.codigo !== 0 ||
        p.sha !== row.sha ||
        !revision(result.base) ||
        p.base !== result.base ||
        typeof p.criterio !== 'string' ||
        !p.criterio.trim() ||
        typeof p.observado !== 'string' ||
        !p.observado.trim() ||
        typeof p.digest !== 'string' ||
        !/^[a-f0-9]{64}$/.test(p.digest),
    )
  )
    return
  const description = criteria[0]?.criterio ?? check.observado
  if (description.length > 4096) return
  const text = redact(description)
    .replace(/https?:\/\/\S+/gi, '[link]')
    .replace(/[\p{C}\p{Z}]+/gu, ' ')
    .trim()
    .slice(0, 240)
  if (!text) return
  const label =
    row.estado === 'VERIFICADA_LOCAL'
      ? say('Verified locally', 'Verificada localmente')
      : say('Integration checked', 'Integração verificada')
  const identity = [row.id, row.estado, row.sha, row.integrada, check.digest, check.observado]
  const detail = ['smoke', text]
  if (criteria.length) {
    identity.push(
      result.base,
      criteria.map((p) => [p.tipo, p.criterio, p.digest]),
    )
    detail[0] = text + (criteria.length > 1 ? ' +' + (criteria.length - 1) : '')
    detail[1] = 'smoke PASS'
  }
  return {
    signature: digest(identity),
    line: [row.id, label, ...detail, row.integrada, ref + '#smoke'].join(' · '),
  }
}

function snapshot(area, state, say, target) {
  const decision = [],
    results = [],
    work = []
  const ids = new Set()
  if (state.status === 'AGUARDA_ACEITE' && state.fila.length) {
    requireValid(revision(state.ponta))
    const section = target?.situacao === 'ACEITA' ? results : decision
    section.push({
      signature: target
        ? digest([state.ponta, target.situacao, target.recibo, target.ambiente, target.pacoteSha256])
        : digest(['AGUARDA_ACEITE', state.ponta]),
      line:
        (target
          ? target.message
          : say('Review candidate for acceptance', 'Revise a candidata para aceite')) +
        ' · ' +
        state.ponta,
    })
  }
  // Parallel cards can finish in a different order than the original queue.
  let last, tip, latest
  let latestTime = -Infinity
  for (const row of state.fila) {
    requireValid(
      typeof row?.id === 'string' &&
        /^T[0-9]{2,6}$/.test(row.id) &&
        !ids.has(row.id) &&
        typeof row.estado === 'string',
    )
    ids.add(row.id)
    const active = [state.atual, state.previa].find((x) => x?.id === row.id)
    if (row.estado !== 'PENDENTE') last = row.id
    if (['INTEGRADA', 'VERIFICADA_LOCAL'].includes(row.estado)) {
      if (revision(row.integrada) && row.integrada === state.ponta) tip = row.id
      const finished = typeof row.fim === 'string' ? Date.parse(row.fim) : NaN
      if (Number.isFinite(finished) && finished >= latestTime) {
        latestTime = finished
        latest = row.id
      }
      const verified = evidence(area, row, say)
      if (verified) {
        results.push(verified)
        continue
      }
    }
    const step = stages.get(active?.etapa)
    const stage = step ? say(...step) : say('Waiting', 'Em espera')
    const label =
      row.estado === 'BLOQUEADA'
        ? say('Blocked', 'Bloqueado')
        : row.estado === 'PENDENTE'
          ? say('Pending', 'Pendente')
          : ['INTEGRADA', 'VERIFICADA_LOCAL'].includes(row.estado)
            ? say('Evidence pending', 'Prova pendente')
            : state.status === 'PAUSADA'
              ? say('Paused', 'Pausado') + ' · ' + stage
              : stage
    work.push({
      signature: digest([
        row.id,
        row.estado,
        active?.etapa,
        active?.rodada,
        active?.sha,
        active && state.status === 'PAUSADA',
      ]),
      line: row.id + ' · ' + label,
    })
  }
  const focus = [
    state.cartaoParado,
    state.atual?.id,
    state.previa?.id,
    tip,
    latest,
    last,
    state.fila[0]?.id,
  ].find((id) => ids.has(id))
  return {
    focus,
    sections: [
      [say('Pending decisions', 'Decisões pendentes'), decision],
      [say('Verified results', 'Resultados comprovados'), results],
      [say('Work queue', 'Fila de trabalho'), work],
    ],
  }
}

async function present(lines) {
  await new Promise((resolve, reject) => {
    process.stdout.once('error', reject)
    process.stdout.write(lines.join('\n') + '\n', (error) => {
      if (error) return reject(error)
      process.stdout.off('error', reject)
      resolve()
    })
  })
}

export async function changes(id, say) {
  requireValid(/^[a-z0-9][a-z0-9-]{0,30}$/.test(id) && !['null', 'undefined'].includes(id))
  const root = abs(process.cwd())
  const git = fs.lstatSync(join(root, '.git'))
  requireValid(git.isDirectory() || git.isFile())
  const area = local(root, join('.factory', 'sprint-' + id, 'execucao'))
  const state = read(join(area, 'estado.json'))
  requireValid(
    state?.id === id &&
      typeof state.raiz === 'string' &&
      same(state.raiz, root) &&
      Array.isArray(state.fila) &&
      state.fila.length <= 10000 &&
      typeof state.status === 'string',
  )
  let target
  if (state.status === 'AGUARDA_ACEITE') {
    const plan = local(root, join('.factory', 'sprint-' + id, 'plano.json'))
    if (stat(plan)) {
      const p = read(plan)
      if (p.validacoesFinais?.length) {
        target = provaDestino(contexto(root, id), p, state)
        target.message = say(mensagemDestino(target, 'en'), mensagemDestino(target, 'pt-BR'))
      }
    }
  }
  const { focus, sections } = snapshot(area, state, say, target)
  const history = visit(root, digest([root, git.dev, git.ino, git.birthtimeMs, id]))
  const lines = []
  const current = []
  for (const [title, items] of sections) {
    current.push(...items.map((item) => item.signature))
    const fresh = items.filter((item) => !history.seen.has(item.signature))
    if (fresh.length) lines.push(title + ' · ' + fresh.length, ...fresh.map((item) => item.line))
  }
  if (!focus) lines.push(say('No cards in this sprint.', 'Nenhum cartão nesta sprint.'))
  else if (!lines.length) {
    const reminder = target
      ? ' · ' + target.message
      : state.status === 'AGUARDA_ACEITE'
        ? say(' · Acceptance pending', ' · Aceite pendente')
        : ''
    lines.push(say('No changes · Last card', 'Sem mudanças · Último cartão') + ' · ' + focus + reminder)
  }
  if (state.simulacao)
    lines.unshift(say('Simulation · Sample data only', 'Simulação · Dados de exemplo'))
  await present(lines)
  history.save(current)
}
