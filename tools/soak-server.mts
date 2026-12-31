import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

// Only the disposable preview created by the driver is loaded in this process.
// Keep HTTP client allocations and the sample history outside the measured server.
if (!process.send) throw Error('Inicie o ensaio com npm run measure.')
const load = (name: string) =>
  import(pathToFileURL(join(process.cwd(), 'motor/lib', name + '.mjs')).href)
const { prepararLab } = await load('laboratorio')
const { central } = await load('doctor/painel')
const { git, caminhoWT } = await load('base')
const project = join(process.cwd(), '..', 'Loja de teste')
mkdirSync(project)
const context = prepararLab(project)
const base = git(project, 'rev-parse', 'HEAD')
const worktree = caminhoWT(context, { id: 'T01' })
git(project, 'worktree', 'add', '--quiet', '--detach', worktree, base)
appendFileSync(join(worktree, 'desconto.mjs'), '\n// Mudança local de teste.\n')
const app = await central({
  raiz: context.r,
  id: context.id,
  fonte: 'nativa',
  web: true,
  som: false,
  push: false,
})
process.once('disconnect', () => app.fechar())
process.on('message', () => {
  const { rss, heapUsed } = process.memoryUsage()
  process.send?.({ rss, heapUsed })
})
process.send({ url: app.url, root: context.r, state: context.estado, log: context.log, base, worktree })
