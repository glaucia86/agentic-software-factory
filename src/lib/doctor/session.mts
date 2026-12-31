type Options = {
  raiz?: string
  fonte: string
  id?: string
  web: boolean
  som?: boolean
  push?: boolean
  auto?: boolean
}
type Viewer = {
  url?: string
  atualizar: (stage: string, message: string, details?: unknown) => void
  conectado: () => boolean
  fechar: () => Promise<void>
}
type Open = (options: Options) => Promise<Viewer>
type Wait = (options: { fonte: string; raiz: string; url: string }) => Promise<void>

// Viewer ownership ends at the menu. The controller owns the executor and its locks.
export function createSession(observe: Open, wait: Wait) {
  let viewer: Viewer | undefined, identity: string | undefined
  async function close() {
    const current = viewer
    viewer = undefined
    identity = undefined
    await current?.fechar()
  }
  async function open(options: Options) {
    const root = options.raiz || process.cwd()
    const key = JSON.stringify([
      root,
      options.fonte,
      options.id,
      options.web,
      options.push ?? false,
      options.som ?? true,
    ])
    if (identity !== key || !viewer?.conectado()) {
      await close()
      viewer = await observe({ ...options, raiz: root })
      identity = key
    }
    const current = viewer
    return {
      url: current.url,
      atualizar: current.atualizar,
      async fechar(waitForInput = false) {
        if (waitForInput && current.conectado() && current.url)
          await wait({ fonte: options.fonte, raiz: root, url: current.url })
      },
    }
  }
  return {
    fechar: close,
    abrir: open,
    get url() {
      return viewer?.url
    },
  }
}
