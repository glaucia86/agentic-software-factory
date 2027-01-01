// Git and local policy checks are synchronous. Isolate them from the dashboard event loop.
// Start only when the user actually opens the studio. Each server gets one manager.
import { Worker, parentPort, workerData } from 'node:worker_threads'

export function studioWorker(path) {
  const worker = new Worker(new URL(import.meta.url), { workerData: { path }, execArgv: [] })
  const pending = new Map()
  let id = 0,
    closed = false
  function stop() {
    closed = true
    for (const job of pending.values()) job.reject(Error('STUDIO_UNAVAILABLE'))
    pending.clear()
  }
  worker.on('error', stop)
  worker.on('exit', stop)
  worker.on('message', ({ id, value, code }) => {
    const job = pending.get(id)
    pending.delete(id)
    if (code) job?.reject(Error(code))
    else job?.resolve(value)
  })
  function send(body) {
    if (closed || pending.size >= 3) return Promise.reject(Error('STUDIO_BUSY'))
    return new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject })
      worker.postMessage({ id, body })
    })
  }
  return {
    view: () => send(),
    request: send,
    close() {
      if (closed) return
      stop()
      worker.postMessage({ close: true })
    },
  }
}

if (parentPort && workerData?.path) {
  let studio
  parentPort.on('message', async ({ id, body, close }) => {
    if (close) {
      studio?.close()
      parentPort.close()
      return
    }
    try {
      const { createStudio } = await import('./studio.mjs')
      studio ??= createStudio(workerData.path)
      const value = body === undefined ? studio.view() : await studio.request(body)
      parentPort.postMessage({ id, value })
    } catch (err) {
      parentPort.postMessage({
        id,
        code: /^STUDIO_[A-Z_]+$/.test(err.message) ? err.message : 'STUDIO_UNAVAILABLE',
      })
    }
  })
}
