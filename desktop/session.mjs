// Select a trusted local source. The native host never receives a project path.
import { once } from 'node:events'
import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { root, contexto, segDir, antigo, texto } from '../motor/lib/base.mjs'
import { abs, same } from '../motor/lib/perfil-io.mjs'
import { servir } from '../motor/lib/dashboard.mjs'
import { detectar, mapear, visao } from '../motor/lib/workspace.mjs'

const base = fileURLToPath(new URL('.', import.meta.url))
const regular = (path) => lstatSync(path, { throwIfNoEntry: false })?.isFile()

async function example() {
  const html = readFileSync(join(base, '..', 'Demonstracao.html'), 'utf8')
  const hash = (tag) =>
    "'sha256-" +
    createHash('sha256')
      .update(html.split('<' + tag + '>')[1].split('</' + tag + '>')[0])
      .digest('base64') +
    "'"
  const csp =
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; font-src data:; img-src data:; script-src " +
    hash('script') +
    '; style-src ' +
    hash('style')
  let host
  const server = createServer((req, res) => {
    if (req.headers.host !== host || req.method !== 'GET' || req.url !== '/') {
      res.writeHead(403)
      return res.end()
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': csp,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    })
    res.end(html)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  host = '127.0.0.1:' + server.address().port
  return {
    url: 'http://' + host + '/#' + randomBytes(28).toString('hex'),
    fechar: () =>
      new Promise((resolve) => {
        server.close(resolve)
        server.closeAllConnections()
      }),
  }
}
export async function openProject(folder) {
  if (folder === '--demo') return example()
  const dir = abs(folder)
  if (detectar(dir)) {
    // Static view between explicit refreshes. The studio revalidates every change.
    const plan = mapear(dir)
    return servir({ studioRoot: dir }, (_, id) => visao(plan, id))
  }
  if (
    !lstatSync(join(dir, '.git'), { throwIfNoEntry: false }) ||
    !same(abs(root(dir)), dir) ||
    antigo(contexto(dir, '06'))
  )
    throw Error('Choose a trusted Git root or workspace · Selecione um clone ou workspace de confiança.')
  const area = segDir(dir, '.factory')
  const ids = lstatSync(area, { throwIfNoEntry: false })
    ? readdirSync(area).filter(
        (x) =>
          /^sprint-[a-z0-9][a-z0-9-]{0,30}$/.test(x) && regular(join(segDir(area, x), 'plano.json')),
      )
    : []
  if (ids.length > 1) throw Error('Choose a sprint in the CLI · Selecione a sprint pelo CLI.')
  if (ids.length) return servir(contexto(dir, ids[0].slice(7)))
  const card = {
    id: 'LOCAL',
    titulo: texto(basename(dir), 80),
    estado: 'PENDENTE',
    etapa: 'CONFERIR',
    efeito: 'Open /studio to plan a rule · Abra /atelie para planejar uma regra.',
    arquivos: [],
    revisoes: [],
    provas: [],
    depende: [],
  }
  const state = {
    id: 'Local',
    foco: 'LOCAL',
    atual: 'LOCAL',
    perfil: true,
    versao: '0.5.0',
    alvo: 'Projeto local',
    status: 'PRONTA',
    itens: [card],
    eventos: [],
    atualizado: new Date().toISOString(),
  }
  return servir({}, () => state, dir)
}
