// Only local, user-approved metadata lives here. A checkout cannot supply this file.
import { checkServers, mcpView, suspendRemote, type McpServer } from './mcp-policy.mjs'
import fs from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, relative, sep } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { assertSafeDocument } from './privacy.mjs'

export const providerIds = ['local', 'codex', 'claude', 'opencode', 'private', 'free'] as const
export type ProviderId = (typeof providerIds)[number]
export type Provider =
  | { id: 'local'; model: string; image: string; file: string; stamp: string }
  | { id: 'codex'; model: string; identity: string; scope: 'plan' | 'both' }
  | {
      id: 'claude' | 'opencode' | 'private' | 'free'
      model: string
      endpoint: string
      auth: 'none' | 'vault'
      ref?: string
    }
export type Delivery = { level: 'pr' | 'merge'; repo: string; binding: string }
export type Policy = {
  revision: string
  mode: 'local' | 'list'
  selected: ProviderId
  providers: Provider[]
  github: Delivery | null
  mcp?: McpServer[]
}
export type Store = ReturnType<typeof projectStore>
const digest = (s: string) => createHash('sha256').update(s).digest('hex')
const key = (s: string) => (process.platform === 'win32' ? s.toLowerCase() : s)
const fingerprint = /^[a-f0-9]{64}$/
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
export function requireAccess(
  condition: unknown,
  msg = 'Invalid connection settings · Configuração inválida.',
): asserts condition {
  if (!condition) throw Error(msg)
}
function fields(v: object, keys: string) {
  requireAccess(
    v &&
      typeof v === 'object' &&
      !Array.isArray(v) &&
      Object.keys(v).sort().join(' ') === keys.split(' ').sort().join(' '),
  )
}
export function fixedEndpoint(id: string) {
  if (id === 'claude') return 'https://api.anthropic.com/v1/messages'
  if (id === 'opencode') return 'https://opencode.ai/inference/openai/v1/chat/completions'
  return ''
}
export function localStamp(file: string) {
  const s = fs.lstatSync(file, { bigint: true })
  requireAccess(
    isAbsolute(file) &&
      file.endsWith('.gguf') &&
      s.isFile() &&
      !/[\x00-\x1f,"]/.test(file) &&
      fs.realpathSync.native(file) === file,
  )
  return digest([s.dev, s.ino, s.mtimeNs, s.size].join('/'))
}
export function checkProvider(p: Provider) {
  requireAccess(
    p &&
      providerIds.includes(p.id) &&
      typeof p.model === 'string' &&
      /^[\w][\w.:/-]{0,95}$/.test(p.model),
  )
  assertSafeDocument(p.model)
  if (p.id === 'local') {
    fields(p, 'id model image file stamp')
    requireAccess(
      typeof p.file === 'string' &&
        isAbsolute(p.file) &&
        typeof p.image === 'string' &&
        typeof p.stamp === 'string' &&
        /^sha256:[a-f0-9]{64}$/.test(p.image) &&
        fingerprint.test(p.stamp),
    )
  } else if (p.id === 'codex') {
    fields(p, 'id model identity scope')
    requireAccess(
      typeof p.identity === 'string' &&
        fingerprint.test(p.identity) &&
        ['plan', 'both'].includes(p.scope),
    )
  } else {
    fields(p, p.auth === 'vault' ? 'id model endpoint auth ref' : 'id model endpoint auth')
    requireAccess(
      typeof p.endpoint === 'string' && p.endpoint.length <= 300 && ['vault', 'none'].includes(p.auth),
    )
    const url = new URL(p.endpoint)
    requireAccess(
      url.protocol === 'https:' &&
        url.href === p.endpoint &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash &&
        !/[?#]/.test(p.endpoint) &&
        /^[\w.-]+$/.test(url.hostname),
    )
    const fixed = fixedEndpoint(p.id)
    requireAccess(
      fixed ? p.endpoint === fixed && p.auth === 'vault' : url.pathname === '/v1/chat/completions',
    )
    if (p.auth === 'vault') requireAccess(typeof p.ref === 'string' && uuid.test(p.ref))
    assertSafeDocument(p.endpoint)
  }
  return p
}
function validate(p: Policy) {
  fields(p, 'revision mode selected providers github' + (p.mcp === undefined ? '' : ' mcp'))
  checkServers(p)
  requireAccess(
    typeof p.revision === 'string' &&
      (p.revision === '0' || uuid.test(p.revision)) &&
      ['local', 'list'].includes(p.mode) &&
      providerIds.includes(p.selected),
  )
  requireAccess(Array.isArray(p.providers) && p.providers.length <= providerIds.length)
  const ids = p.providers.map((x) => checkProvider(x).id)
  requireAccess(new Set(ids).size === ids.length)
  requireAccess(
    p.mode === 'local' ? p.selected === 'local' : ids.includes(p.selected) && p.selected !== 'local',
  )
  if (p.github !== null) {
    fields(p.github, 'level repo binding')
    requireAccess(
      ['merge', 'pr'].includes(p.github.level) &&
        typeof p.github.repo === 'string' &&
        typeof p.github.binding === 'string' &&
        /^[a-z0-9_-]{1,100}\/[\w.-]{1,100}$/.test(p.github.repo) &&
        fingerprint.test(p.github.binding),
    )
    assertSafeDocument(p.github.repo)
  }
  return p
}
export function projectStore(root: string, home = homedir(), workspace = false) {
  const project = fs.realpathSync.native(root)
  // A multi-repository Studio owns a local library, never a provider grant.
  const git = workspace ? project : join(project, '.git')
  const normalize = (f: string) => fs.realpathSync.native(f)
  function identify() {
    const marker = fs.lstatSync(git, { bigint: true })
    requireAccess((marker.isFile() || marker.isDirectory()) && key(normalize(root)) === key(project))
    return digest(
      JSON.stringify([
        workspace ? 'workspace:' + key(project) : key(project),
        String(marker.dev),
        String(marker.ino),
        String(marker.birthtimeNs),
      ]),
    )
  }
  const id = identify()
  const base = normalize(home)
  const folder = join(base, '.agentic-factory')
  const area = join(folder, 'connections')
  const dir = join(area, id)
  const file = join(dir, 'policy.json')
  const rel = relative(project, folder)
  requireAccess(isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep))
  function guard(make = false) {
    requireAccess(identify() === id)
    for (const p of [folder, area, dir]) {
      if (make && !fs.lstatSync(p, { throwIfNoEntry: false })) {
        try {
          fs.mkdirSync(p, { mode: 0o700 })
        } catch (e) {
          if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
        }
      }
      const stat = fs.lstatSync(p, { throwIfNoEntry: false })
      if (!stat) return
      requireAccess(stat.isDirectory() && !stat.isSymbolicLink() && key(normalize(p)) === key(p))
      if (process.platform !== 'win32')
        requireAccess(stat.uid === process.getuid?.() && (stat.mode & 0o022) === 0)
    }
  }
  function read(): Policy {
    guard()
    const stat = fs.lstatSync(file, { throwIfNoEntry: false })
    if (!stat) return { revision: '0', mode: 'local', selected: 'local', providers: [], github: null }
    requireAccess(
      stat.isFile() &&
        stat.nlink === 1 &&
        stat.size < 262144 &&
        (process.platform === 'win32' || ((stat.mode & 0o077) === 0 && stat.uid === process.getuid?.())),
    )
    let p: Policy
    try {
      p = validate(JSON.parse(fs.readFileSync(file, 'utf8')))
    } catch {
      throw Error('Privacy settings unreadable · Acesso suspenso.')
    }
    requireAccess(p.revision !== '0')
    return p
  }
  function update(expected: string, fn: (p: Policy) => Policy) {
    guard(true)
    const lock = join(dir, 'policy.lock')
    const revision = randomUUID(),
      tmp = join(dir, revision + '.tmp')
    fs.writeFileSync(lock, '', { flag: 'wx', mode: 0o600 })
    try {
      const prev = read()
      requireAccess(
        expected === prev.revision,
        'Settings changed. Reopen K · Configuração alterada. Reabra K.',
      )
      const next = validate(suspendRemote({ ...fn(prev), revision }))
      requireAccess(Buffer.byteLength(JSON.stringify(next)) + 1 < 262144)
      fs.writeFileSync(tmp, JSON.stringify(next) + '\n', { flag: 'wx', mode: 0o600, flush: true })
      guard()
      fs.renameSync(tmp, file)
      return next
    } finally {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp)
      fs.unlinkSync(lock)
    }
  }
  // One bounded receipt for the most recent inference attempt. No prompt, output, account or key.
  const receipt = join(dir, 'last-request.json')
  function record(revision: string, purpose: 'plan' | 'afk', bytes: number) {
    const policy = read()
    requireAccess(policy.revision === revision && Number.isSafeInteger(bytes) && bytes > 0)
    const v = authorize(policy, purpose)
    const data = { at: new Date().toISOString(), revision, purpose, provider: v.id, bytes }
    const tmp = join(dir, randomUUID() + '.tmp')
    fs.writeFileSync(tmp, JSON.stringify(data) + '\n', { flag: 'wx', mode: 0o600, flush: true })
    try {
      guard()
      fs.renameSync(tmp, receipt)
    } finally {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp)
    }
  }
  function last() {
    guard()
    const st = fs.lstatSync(receipt, { throwIfNoEntry: false })
    if (!st || !st.isFile() || st.nlink !== 1 || st.size > 512) return
    try {
      const { at, revision, purpose, provider, bytes } = JSON.parse(fs.readFileSync(receipt, 'utf8'))
      if (
        typeof revision !== 'string' ||
        !uuid.test(revision) ||
        !providerIds.includes(provider) ||
        !['plan', 'afk'].includes(purpose) ||
        !Number.isSafeInteger(bytes) ||
        bytes < 1 ||
        typeof at !== 'string' ||
        new Date(at).toISOString() !== at
      )
        return
      return { at, provider, bytes, purpose }
    } catch {
      return
    }
  }
  return { id, dir, file, read, update, record, last, prepare: () => guard(true) }
}

export function configureProvider(p: Policy, v: Provider): Policy {
  checkProvider(v)
  return validate(
    suspendRemote({
      ...p,
      mode: v.id === 'local' ? 'local' : 'list',
      selected: v.id,
      providers: [...p.providers.filter((x) => x.id !== v.id), v],
    }),
  )
}
// A dashboard can remove access and select an existing grant. It cannot create a destination.
export function changeAccess(p: Policy, action: string, id?: string): Policy {
  if (action === 'disconnect') return { ...p, github: null }
  if (action === 'limit' && p.github) return { ...p, github: { ...p.github, level: 'pr' } }
  if (action === 'local') return suspendRemote({ ...p, mode: 'local', selected: 'local' })
  const v = p.providers.find((x) => x.id === id)
  requireAccess(v)
  if (action === 'select') return configureProvider(p, v)
  requireAccess(action === 'revoke')
  const next = { ...p, providers: p.providers.filter((x) => x.id !== id) }
  return p.selected === id ? changeAccess(next, 'local') : next
}
export function viewPolicy(p: Policy) {
  return {
    revision: p.revision,
    mode: p.mode,
    selected: p.selected,
    providers: p.providers.map((v) => ({
      id: v.id,
      model: v.model,
      host: v.id === 'local' ? 'Docker · GGUF' : v.id === 'codex' ? 'OpenAI' : new URL(v.endpoint).host,
      afk: v.id === 'codex' && v.scope === 'both',
      vault: 'auth' in v && v.auth === 'vault',
    })),
    mcp: mcpView(p),
    github: p.github ? { repo: p.github.repo, level: p.github.level } : null,
  }
}
export function authorize(p: Policy, purpose: 'plan' | 'afk') {
  const v = p.providers.find((x) => x.id === p.selected)
  requireAccess(
    v && (p.mode === 'local') === (v.id === 'local'),
    'No approved provider. Open K · Selecione um provedor em K.',
  )
  requireAccess(
    purpose === 'plan' || (v.id === 'codex' && v.scope === 'both'),
    'AFK requires an explicit Codex grant · Autorize Codex para AFK em K.',
  )
  return v
}
export function authorizeDelivery(p: Policy, repo: string, action: 'pr' | 'merge') {
  const g = p.github
  requireAccess(
    g && g.repo === repo.toLowerCase() && (action === 'pr' || g.level === 'merge'),
    'GitHub action not authorized · Ação do GitHub não autorizada em K.',
  )
  return g
}
export function pinCodex(
  account: { type: string; email?: string; workspaceId?: string },
  config: Record<string, unknown>,
) {
  requireAccess(
    account?.type === 'chatgpt' &&
      typeof account.email === 'string' &&
      account.email.includes('@') &&
      config &&
      (!config.model_provider || config.model_provider === 'openai') &&
      !config.openai_base_url &&
      !config.chatgpt_base_url &&
      !Object.hasOwn(config.model_providers || {}, 'openai'),
    'Use codex login with the official provider · Confira a conta e o provedor do Codex.',
  )
  for (const servers of [config.mcp_servers, config.mcpServers]) {
    if (servers === undefined || servers === null) continue
    if (
      typeof servers !== 'object' ||
      Array.isArray(servers) ||
      Object.values(servers).some((entry) => entry?.enabled !== false)
    )
      throw Object.assign(
        Error(
          'Use a Codex profile without active MCP servers · Use um perfil do Codex sem servidores MCP ativos.',
        ),
        { code: 'MCP_ACTIVE' },
      )
  }
  return digest(JSON.stringify([account.type, account.email.toLowerCase(), account.workspaceId ?? null]))
}
