import { readFileSync } from 'node:fs'
import { checarArquivo, git, hash, risco } from './base.mjs'
import { confere, inventario, prova } from './provas.mjs'

// Repeating a local test is narrower than repeating an arbitrary approved plan step.
function localTest(command) {
  if (command.some((arg) => /[\\\s]|^\/|\.\.|:\/\//.test(arg))) return false
  return /^(?:node --test [\w.][\w./-]*|python3? -m (?:pytest|unittest)(?: -q)? [\w.][\w./-]*|npm (?:test|run test(?::unit|:integration)?)|go test [\w.][\w./-]*|cargo test --offline|dotnet test --no-restore)$/.test(
    command.join(' '),
  )
}

// A partition only narrows a request. Rebuild both parts from the approved card
// every time, never from a model response or a command in a checkpoint.
export function grupos(t) {
  if (t.arquivos.length !== 2 || t.provas.length < 2 || t.recursos?.length !== 0) return
  if (
    risco(
      t.risco,
      [t.teste, ...t.arquivos].map((path) => [1, 0, path]),
    ) === 'alto'
  )
    return
  const [a, b] = t.arquivos.map((path) => path.normalize('NFC').toLowerCase())
  if (a === b || a.startsWith(b + '/') || b.startsWith(a + '/')) return
  const ids = new Set(t.referencia.match(/\bAC-\d{3,}\b/gi)?.map((id) => id.toUpperCase()))
  const commands = new Set([JSON.stringify(t.redGreen)])
  const parts = t.arquivos.map((file) => ({ file, indices: [] }))
  for (const [i, x] of t.provas.entries()) {
    const match = /^(AC-\d{3,}) \[([^\]\r\n]+)\] (.+)$/.exec(x.criterio)
    if (!match || /\bAC-\d{3,}\b/i.test(match[3]) || !ids.delete(match[1])) return
    const part = parts.find((part) => part.file === match[2])
    const key = JSON.stringify(x.comando)
    if (!part || commands.has(key) || !localTest(x.comando)) return
    commands.add(key)
    part.indices.push(i)
  }
  if (!ids.size && parts.every((x) => x.indices.length)) return parts
}

export function dividir(f, p, s, t) {
  if (
    f.repo ||
    f.previa ||
    s !== f.atual ||
    s.subdivisao ||
    s.etapa !== 'CONSTRUIR' ||
    !p.antecipar ||
    p.verificacao ||
    s.reproduzir ||
    s.reaproveitar ||
    s.sha ||
    s.rodada > 3 ||
    f.turnos + 7 > 850 ||
    f.sessoes + 6 > 500 ||
    Date.now() >= s.prazo ||
    !s.digestTeste ||
    s.red?.resultado !== 'PASS' ||
    !s.red.codigo ||
    s.red.esperado !== t.falha ||
    JSON.stringify(s.red.comando) !== JSON.stringify(t.redGreen) ||
    !grupos(t)
  )
    return false
  // Never redistribute partial production edits or a changed RED assertion.
  try {
    if (confere(s.w, s, t, false).some((path) => path !== t.teste)) return false
  } catch {
    return false
  }
  s.subdivisao = { rodada: s.rodada, parte: 1, teste: s.digestTeste, base: s.base, provas: [] }
  return true
}

function requirePart(valid) {
  if (!valid)
    throw Object.assign(Error('Invalid partition · Confira a subdivisão e o escopo do cartão.'), {
      bloqueio: true,
    })
}
const digest = (s, file) => hash(readFileSync(checarArquivo(s.w, file)))
export function pedidoParcial(t, s) {
  const split = s.subdivisao
  if (!split || split.rodada !== s.rodada) return
  const parts = grupos(t)
  requirePart(
    parts &&
      s.etapa === 'CONSTRUIR' &&
      split.base === s.base &&
      split.teste === s.digestTeste &&
      (split.parte === 1 || split.parte === 2),
  )
  if (split.parte === 2) requirePart(split.digest === digest(s, parts[0].file))
  const { file, indices } = parts[split.parte - 1]
  return { ...t, arquivos: [file], provas: indices.map((i) => t.provas[i]) }
}

// Eligibility already requires the normal pre-commit verification contract.
// This checkpoint only advances the focus. The complete suite must run again.
export function verificarParte(t, s, conferir) {
  const split = s.subdivisao
  const part = pedidoParcial(t, s)
  if (!part) return true
  let changed
  try {
    changed = confere(s.w, s, t, false)
  } catch (error) {
    throw Object.assign(error, { bloqueio: true })
  }
  requirePart(changed.includes(part.arquivos[0]))
  if (split.parte === 2) return true
  requirePart(changed.every((file) => file === t.teste || file === part.arquivos[0]))
  const before = inventario(s.w),
    index = git(s.w, 'ls-files', '--stage', '-z')
  split.provas = []
  for (const x of part.provas) {
    conferir()
    const tipo = 'antes-criterio-' + (t.provas.indexOf(x) + 1)
    try {
      split.provas.push({ ...prova(s.w, tipo, x.comando, x.esperado), criterio: x.criterio })
    } catch (e) {
      // Match the ordinary pre-commit fingerprint, including across a retry.
      if (e.causa) e.causa = hash(JSON.stringify([tipo, x.comando, x.esperado, e.prova?.codigo]))
      throw e
    } finally {
      requirePart(inventario(s.w) === before && git(s.w, 'ls-files', '--stage', '-z') === index)
    }
  }
  conferir()
  split.digest = digest(s, part.arquivos[0])
  split.parte = 2
  s.semAvanco.implementador = 0
  return false
}
