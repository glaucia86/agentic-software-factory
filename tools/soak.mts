import { fork } from 'node:child_process'
import { once } from 'node:events'
import { appendFileSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { extractPreview } from './preview.mts'

type Fixture = { url: string; root: string; state: string; log: string; worktree: string; base: string }
type Memory = { rss: number; heapUsed: number }

const round = (value: number) => Math.round(value * 100) / 100
function median(sorted: number[]) {
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}
const ascending = (a: number, b: number) => a - b
function latency(values: number[]) {
  const sorted = values.toSorted(ascending)
  return {
    samples: sorted.length,
    medianMs: round(median(sorted)),
    p95Ms: round(sorted[Math.ceil(sorted.length * 0.95) - 1]),
    maxMs: round(sorted[sorted.length - 1]),
  }
}
function memory(values: number[]) {
  const quarter = Math.floor(values.length / 4)
  const mib = (bytes: number) => round(bytes / 1048576)
  return {
    firstMedian: mib(median(values.slice(0, quarter).sort(ascending))),
    lastMedian: mib(median(values.slice(-quarter).sort(ascending))),
    max: mib(Math.max(...values)),
  }
}

function update(f: Fixture, version: number, active: boolean) {
  const time = new Date().toISOString()
  const current = { id: 'T01', etapa: 'CONSTRUIR', base: f.base, w: f.worktree, rodada: 1 }
  const state = {
    id: 'piloto',
    raiz: f.root,
    simulacao: true,
    versao: version,
    atualizado: time,
    status: active ? 'RODANDO' : 'PRONTA',
    atual: active ? current : undefined,
    fila: active ? [{ id: current.id, estado: 'EM_EXECUCAO' }] : [],
  }
  const entry = {
    em: time,
    t: current.id,
    papel: 'implementador',
    evento: 'estacao',
    info: String(version),
  }
  appendFileSync(f.log, JSON.stringify(entry) + '\n')
  writeFileSync(f.state + '.tmp', JSON.stringify(state))
  renameSync(f.state + '.tmp', f.state)
}

async function poll(f: Fixture, version: number, active: boolean) {
  const url = new URL(f.url)
  const start = performance.now()
  const response = await fetch(url.origin + '/dados', {
    headers: { 'X-Fabrica': url.hash.slice(1) },
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error('Falha na leitura do painel.')
  const page = await response.json()
  const elapsed = performance.now() - start
  const card = page.itens?.find((item: { id: string }) => item.id === 'T01')
  if (
    page.versao !== version ||
    page.atual !== 'T01' ||
    page.itens?.length !== 3 ||
    !page.doctor ||
    page.doctor.desatualizado ||
    page.eventos?.length !== 70 ||
    page.eventos[0]?.info !== String(version) ||
    page.status !== (active ? 'RODANDO' : 'PRONTA') ||
    card?.aviso ||
    (active ? card?.arquivos?.[0]?.add !== 2 : card?.arquivos?.length !== 0)
  )
    throw Error('Leitura incompleta ou desatualizada na versão ' + version + '.')
  return elapsed
}

export async function runSoak(count: number, interval: number, signal?: AbortSignal) {
  if (
    !Number.isInteger(count) ||
    count < 4 ||
    count > 48000 ||
    !Number.isFinite(interval) ||
    interval < 0
  )
    throw Error('Parâmetros de medição inválidos.')
  signal?.throwIfAborted()
  const dir = mkdtempSync(join(tmpdir(), 'Factory – painel '))
  try {
    const preview = join(dir, 'Prévia')
    extractPreview(resolve(import.meta.dirname, '..'), preview)
    const server = fork(new URL('./soak-server.mts', import.meta.url), [], {
      cwd: preview,
      execArgv: [],
      env: {
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        PATHEXT: process.env.PATHEXT,
        HOME: dir,
        USERPROFILE: dir,
        TEMP: dir,
        TMP: dir,
        TMPDIR: dir,
        GIT_CONFIG_NOSYSTEM: '1',
        GIT_CONFIG_GLOBAL: join(dir, 'empty-config'),
      },
    })
    const stopped = new AbortController()
    const closed = once(server, 'exit').finally(() => stopped.abort())
    async function receive<T>() {
      const signals = [stopped.signal, AbortSignal.timeout(15000)]
      if (signal) signals.push(signal)
      const [message] = await once(server, 'message', { signal: AbortSignal.any(signals) })
      return message as T
    }
    try {
      const fixture = await receive<Fixture>()
      const idle: number[] = [],
        active: number[] = [],
        rss: number[] = [],
        heap: number[] = []
      // Fill the reader's 350-event window before warm-up to keep history depth comparable.
      const history = Array.from({ length: 350 }, (_, i) =>
        JSON.stringify({
          em: new Date(Date.now() - (350 - i) * 1000).toISOString(),
          t: 'T01',
          papel: 'implementador',
          evento: 'estacao',
          info: 'Histórico da loja de teste',
        }),
      )
      writeFileSync(fixture.log, history.join('\n') + '\n')
      // Send a stable snapshot for idle blocks and a new revision on every active poll.
      let version = 0
      for (const live of [false, true]) {
        update(fixture, ++version, live)
        await poll(fixture, version, live)
      }
      const block = Math.min(10, Math.floor(count / 2))
      const start = performance.now()
      for (let i = 0; i < count; i++) {
        const wait = start + i * interval - performance.now()
        if (wait > 0) await delay(wait, undefined, { signal })
        signal?.throwIfAborted()
        const live = Math.floor(i / block) % 2 === 1
        if (live || i % block === 0) update(fixture, ++version, live)
        const elapsed = await poll(fixture, version, live)
        const pending = receive<Memory>()
        server.send('sample')
        const sample = await pending
        rss.push(sample.rss)
        heap.push(sample.heapUsed)
        const samples = live ? active : idle
        samples.push(elapsed)
      }
      return {
        platform: process.platform,
        node: process.version,
        seconds: round((performance.now() - start) / 1000),
        intervalMs: interval,
        idle: latency(idle),
        active: latency(active),
        rssMiB: memory(rss),
        heapMiB: memory(heap),
      }
    } finally {
      if (server.connected) server.disconnect()
      const timer = setTimeout(() => server.kill(), 3000)
      try {
        await closed
      } finally {
        clearTimeout(timer)
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const minutes = Number(process.argv[2] ?? 15)
  if (process.argv.length > 3 || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440)
    throw Error('Use npm run measure -- <minutos>, de 1 a 1440.')
  const interval = 1800
  const controller = new AbortController()
  const stop = () => controller.abort()
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  try {
    console.log(
      JSON.stringify(
        await runSoak(Math.ceil((minutes * 60000) / interval), interval, controller.signal),
        null,
        2,
      ),
    )
  } catch {
    console.error(
      controller.signal.aborted
        ? 'Ensaio interrompido.'
        : 'Falha no ensaio do painel. Confira o Git, o Node e as permissões locais.',
    )
    process.exitCode = 1
  }
}
