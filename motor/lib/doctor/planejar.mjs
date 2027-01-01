// The public command accepts an explicit input and sprint number. It uses
// the same review flow as the guide and cannot silently switch providers.
import { dirname, relative, resolve, sep } from 'node:path'
import { lstatSync, readdirSync } from 'node:fs'
import { git, ref, hash, ok, conferirBasePlanejamento, sha, texto } from '../base.mjs'
import { local, str, exists } from '../perfil-io.mjs'
import { projectStore, authorize } from '../connections.mjs'
import { nextStudio } from '../studio.mjs'
import { processingLabel } from './connections.mjs'
import { appearance } from './visual.mjs'
import { translate } from './locale.mjs'
import { opcao } from './terminal.mjs'
import { revisaoHumana, autorizarEnvio } from './aprovacao-ui.mjs'
import { gerarPlano, escolherAceite, lerFonte, incluirPRD } from './entrada.mjs'

function select(c, filename) {
  const en = appearance.language === 'en'
  const fonte = relative(c.r, resolve(filename)).split(sep).join('/')
  const tipo = /^respostas-grill-me\.md$/i.test(fonte.split('/').at(-1))
    ? 'ENTREVISTA'
    : /^prd\.md$/i.test(fonte.split('/').at(-1))
      ? 'PRD'
      : 'SPEC'
  const spec = lerFonte({ root: c.r }, fonte),
    branch = git(c.r, 'branch', '--show-current'),
    head = ref(c.r, 'HEAD')
  ok(spec.trim().length > 20, en ? 'Check the document size.' : 'Confira o tamanho do documento.')
  conferirBasePlanejamento(branch, appearance.language)
  ok(sha(head), en ? 'Git · A base commit is required.' : 'Git · Crie um commit de base.')
  const origem = { fonte, tipo, digest: hash(spec), branch, head }
  const input = { origem, spec, id: c.id }
  if (tipo !== 'SPEC') return input
  const dirs = new Set([dirname(fonte).split(sep).join('/'), '.', 'docs', '.factory'])
  const sources = []
  for (const dir of dirs) {
    const path = local(c.r, dir)
    if (!exists(path) || !lstatSync(path).isDirectory()) continue
    for (const name of readdirSync(path))
      if (/^prd\.md$/i.test(name)) sources.push(dir === '.' ? name : dir + '/' + name)
  }
  ok(
    sources.length < 2,
    en
      ? 'Multiple PRDs found. Choose one PRD for the plan.'
      : 'Há mais de um PRD. Escolha um único PRD para o plano.',
  )
  if (sources.length) incluirPRD(input, sources[0], lerFonte({ root: c.r }, sources[0]))
  return input
}
export async function planejarArquivo(c, args, importado, locks) {
  const en = appearance.language === 'en'
  ok(
    process.stdin.isTTY && process.stdout.isTTY,
    en
      ? 'Use an interactive terminal for PRD and SPEC approval.'
      : 'Use um terminal interativo para aprovar o PRD e a SPEC.',
  )
  const original = select(c, args[0])
  const external = importado ? str(resolve(args[1])) : null
  const plan = importado ? JSON.parse(external) : undefined
  if (importado)
    ok(
      original.prd,
      en ? 'Place PRD.md next to the specification.' : 'Coloque PRD.md junto da especificação.',
    )
  const check = () => {
    ok(
      !exists(c.dir) &&
        !exists(local(c.r, '.factory/PAUSAR')) &&
        [...locks].every(([path, value]) => str(path) === value) &&
        JSON.stringify(select(c, args[0])) === JSON.stringify(original) &&
        (!importado || str(resolve(args[1])) === external),
      en
        ? 'The input, reservation or base changed. Review it again.'
        : 'A entrada, a reserva ou a base mudou. Revise novamente.',
    )
  }
  check()
  const input = original.origem.aceite ? await escolherAceite(original, opcao, en) : original
  if (!input) return false
  let studioTicket
  if (!importado) {
    const policy = projectStore(c.r).read()
    c.privacyRevision = policy.revision
    authorize(policy, 'plan')
    const studio = nextStudio(c.r)
    studioTicket = studio?.ticket
    const label =
      processingLabel(policy, en) + (studio ? ' · Studio · ' + studio.rule + ' · ' + studio.proof : '')
    if (!(await autorizarEnvio(label))) return false
  }
  const emitir = (stage, message) =>
    console.log(translate(appearance.language, stage) + ' · ' + texto(message))
  await gerarPlano(c, input, emitir, {
    ...revisaoHumana(),
    confirmar: check,
    importado,
    studioTicket,
    ...(importado ? { planejador: () => plan } : {}),
  })
  return true
}
