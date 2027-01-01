// No renderer bridge. The native window receives a session URL from this process only.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { root, contexto, segDir, antigo, texto } from '../motor/lib/base.mjs'
import { abs, same } from '../motor/lib/perfil-io.mjs'
import { childEnvironment } from '../motor/lib/privacy.mjs'
import { servir } from '../motor/lib/dashboard.mjs'
import { detectar, mapear, visao } from '../motor/lib/workspace.mjs'

const base = fileURLToPath(new URL('.', import.meta.url))
const name = process.platform === 'win32' ? 'factory-desktop.exe' : 'factory-desktop'
const regular = (path) => lstatSync(path, { throwIfNoEntry: false })?.isFile()
export function binary() {
  const packaged = join(base, name)
  return regular(packaged) ? packaged : join(base, 'target', 'release', name)
}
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
    versao: '0.4.1',
    alvo: 'Projeto local',
    status: 'PRONTA',
    itens: [card],
    eventos: [],
    atualizado: new Date().toISOString(),
  }
  return servir({}, () => state, dir)
}
export async function launch(
  folder = process.cwd(),
  { smoke = false, env = childEnvironment('browser') } = {},
) {
  if (!regular(binary()))
    throw Error('Build the optional desktop package first · Compile o pacote desktop opcional.')
  const start = performance.now()
  const server = await openProject(folder)
  const ready = performance.now()
  const p = spawn(binary(), smoke ? ['--smoke'] : [], {
    cwd: base,
    windowsHide: true,
    env,
    stdio: ['pipe', smoke ? 'pipe' : 'ignore', smoke ? 'inherit' : 'ignore'],
    shell: false,
  })
  const stop = () => p.kill()
  const timer = smoke ? setTimeout(stop, 45000) : null
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  let output = ''
  if (smoke)
    p.stdout.setEncoding('utf8').on('data', (d) => {
      output = (output + d).slice(-1024)
    })
  p.stdin.on('error', () => {})
  try {
    const closed = once(p, 'close')
    p.stdin.write(server.url + '\n')
    const [code] = await closed
    if (code !== 0)
      throw Error('Window unavailable. Check the system WebView · Confira o WebView do sistema. ' + code)
    if (smoke) {
      const match = output.match(/Factory webview (\d+) (\d+) (\d+)/)
      if (!match) throw Error('Missing native UI measurements')
      return {
        platform: process.platform,
        serverMs: Math.round(ready - start),
        navigationToFirstFrameMs: +match[1],
        openStudioMs: +match[2],
        viewChanges: 20,
        nextFrameP95Ms: +match[3],
      }
    }
  } finally {
    if (timer) clearTimeout(timer)
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
    p.stdin.destroy()
    await server.fechar()
  }
}
