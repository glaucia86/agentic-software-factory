// A project authorizes individual tools on one specific server. A hint is never a grant.
import { createHash } from 'node:crypto'
import { isIP } from 'node:net'
import type { Policy } from './connections.mjs'
import { assertSafeDocument, checkTextFields } from './privacy.mjs'

export type Target = { kind: 'docker'; image: string } | { kind: 'https'; url: string; ref?: string }
export type Field = { name: string; type: string; required: boolean }
export type McpTool = { name: string; hash: string; read: boolean; allowed: boolean; fields: Field[] }
export type McpServer = {
  id: string
  target: Target
  enabled: boolean
  identity: string
  tools: McpTool[]
}
const hash = /^[a-f0-9]{64}$/
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const fieldTypes = ['string', 'number', 'integer', 'boolean', 'object', 'array', 'json']
export function ensureMcp(ok: unknown, reason = 'INVALID'): asserts ok {
  if (!ok) throw Error('MCP_' + reason)
}
export function exact(obj: object, keys: string) {
  ensureMcp(
    obj &&
      typeof obj === 'object' &&
      !Array.isArray(obj) &&
      JSON.stringify(Object.keys(obj).sort()) === JSON.stringify(keys.split(' ').sort()),
  )
}
export function checkAlias(id: string) {
  ensureMcp(typeof id === 'string' && /^[a-z][a-z0-9_-]{0,23}$/.test(id))
  assertSafeDocument(id)
}
function identifier(name: string) {
  ensureMcp(
    typeof name === 'string' &&
      /^[\w][\w.-]{0,127}$/.test(name) &&
      !['__proto__', 'prototype', 'constructor'].includes(name),
  )
  assertSafeDocument(name)
}
export function checkTarget(target: Target) {
  if (target.kind === 'docker') {
    exact(target, 'kind image')
    ensureMcp(typeof target.image === 'string' && /^sha256:[0-9a-f]{64}$/.test(target.image))
  } else {
    ensureMcp(target.kind === 'https' && typeof target.url === 'string')
    exact(target, target.ref === undefined ? 'kind url' : 'kind url ref')
    if (target.ref !== undefined) ensureMcp(typeof target.ref === 'string' && uuid.test(target.ref))
    ensureMcp(
      /^https:\/\/[a-zA-Z0-9.-]+(?::\d{1,5})?(?:\/[\w./~-]*)?$/.test(target.url) &&
        target.url.length <= 256,
    )
    const u = new URL(target.url)
    ensureMcp(
      u.hostname.includes('.') &&
        !isIP(u.hostname) &&
        !/(?:^|\.)localhost\.?$|\.$/i.test(u.hostname) &&
        (u.href === target.url || u.href === target.url + '/'),
    )
    assertSafeDocument(target.url)
  }
}
export function checkServers(p: Policy) {
  if (p.mcp === undefined) return
  ensureMcp(
    Array.isArray(p.mcp) && p.mcp.length <= 8 && new Set(p.mcp.map((s) => s.id)).size === p.mcp.length,
  )
  for (const s of p.mcp) {
    exact(s, 'id target enabled identity tools')
    checkAlias(s.id)
    checkTarget(s.target)
    ensureMcp(typeof s.enabled === 'boolean' && typeof s.identity === 'string' && hash.test(s.identity))
    ensureMcp(!s.enabled || s.target.kind === 'docker' || p.mode === 'list', 'LOCAL')
    ensureMcp(
      Array.isArray(s.tools) &&
        s.tools.length <= 128 &&
        new Set(s.tools.map((t) => t.name)).size === s.tools.length,
    )
    for (const t of s.tools) {
      exact(t, 'name hash read allowed fields')
      identifier(t.name)
      ensureMcp(
        typeof t.hash === 'string' &&
          hash.test(t.hash) &&
          typeof t.read === 'boolean' &&
          typeof t.allowed === 'boolean',
      )
      ensureMcp(Array.isArray(t.fields) && t.fields.length <= 64)
      for (const f of t.fields) {
        exact(f, 'name required type')
        identifier(f.name)
        ensureMcp(typeof f.required === 'boolean' && fieldTypes.includes(f.type))
      }
    }
  }
}
// Remotes stay suspended when a model is reselected. Re-enable each explicitly.
export function suspendRemote(p: Policy): Policy {
  if (!p.mcp || p.mode !== 'local') return p
  return { ...p, mcp: p.mcp.map((s) => (s.target.kind === 'https' ? { ...s, enabled: false } : s)) }
}
export function mcpView(p: Policy) {
  return (p.mcp ?? []).map(({ id, target, enabled, tools }) => ({
    id,
    kind: target.kind,
    host: target.kind === 'https' ? new URL(target.url).host : target.image.slice(0, 19),
    vault: target.kind === 'https' && !!target.ref,
    enabled,
    tools: tools.map(({ name, read, allowed, fields }) => ({ name, read, allowed, fields })),
  }))
}
export function fingerprint(v: unknown) {
  return createHash('sha256').update(JSON.stringify(v)).digest('hex')
}
type Definition = {
  name: string
  annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean }
  inputSchema: { type: string; properties?: Record<string, { type?: string }>; required?: string[] }
}
export function describeTool(d: Definition): McpTool {
  identifier(d.name)
  const schema = d.inputSchema
  ensureMcp(schema?.type === 'object' && (!schema.required || Array.isArray(schema.required)), 'SCHEMA')
  const fields = Object.entries(schema.properties ?? {}).map(([name, info]) => {
    identifier(name)
    return {
      name,
      type: typeof info?.type === 'string' && fieldTypes.includes(info.type) ? info.type : 'json',
      required: schema.required?.includes(name) ?? false,
    }
  })
  ensureMcp(fields.length <= 64, 'SCHEMA')
  return {
    name: d.name,
    hash: fingerprint(d),
    read: d.annotations?.readOnlyHint === true && d.annotations.destructiveHint !== true,
    allowed: false,
    fields,
  }
}
export function validateArgs(tool: McpTool, data: unknown) {
  ensureMcp(
    data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      Buffer.byteLength(JSON.stringify(data)) <= 4096,
    'INPUT',
  )
  const visit = (v: unknown, depth = 0) => {
    ensureMcp(depth <= 8, 'INPUT')
    if (typeof v === 'string')
      ensureMcp(
        !/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(v),
        'INPUT',
      )
    if (typeof v === 'number') ensureMcp(Number.isFinite(v), 'INPUT')
    if (v && typeof v === 'object')
      for (const [key, value] of Object.entries(v)) {
        identifier(key)
        visit(value, depth + 1)
      }
  }
  visit(data)
  checkTextFields(data)
  for (const f of tool.fields) if (f.required) ensureMcp(Object.hasOwn(data, f.name), 'INPUT')
  for (const [key, value] of Object.entries(data)) {
    const type = tool.fields.find((f) => f.name === key)?.type
    ensureMcp(
      type === 'json' ||
        (type === 'integer'
          ? Number.isSafeInteger(value)
          : type === 'array'
            ? Array.isArray(value)
            : value !== null && !Array.isArray(value) && type === typeof value),
      'INPUT',
    )
  }
  return JSON.stringify(data)
}
