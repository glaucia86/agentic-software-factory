import { requireHost, showWindow } from './host.mjs'
import { openProject } from './session.mjs'

export { binary } from './host.mjs'
export { openProject }

// A session owns one viewer. Release the source even when the host fails to start.
export async function runSession(folder, { open = openProject, show = showWindow, smoke = false } = {}) {
  const start = performance.now()
  const server = await open(folder)
  try {
    const serverMs = Math.round(performance.now() - start)
    const measurements = await show(server.url, smoke)
    if (smoke) return { platform: process.platform, serverMs, ...measurements }
  } finally {
    await server.fechar()
  }
}

export async function launch(folder = process.cwd(), { smoke = false } = {}) {
  requireHost()
  return runSession(folder, { smoke })
}
