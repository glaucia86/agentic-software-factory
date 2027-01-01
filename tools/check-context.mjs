import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const required = ['context', 'releases'].flatMap((topic) =>
  ['', '.pt-BR'].map((language) => 'docs/agent-' + topic + language + '.md'),
)

// This is a repository convention, not a limit imposed on projects using Factory.
const entryLimit = 2048
const guideLimit = 4096
const pathLimit = 8192

function readGuide(root, file, limit) {
  let path = root
  for (const part of file.split('/')) {
    path = join(path, part)
    if (lstatSync(path).isSymbolicLink()) throw new Error('Use a regular file for ' + file)
  }
  const stat = lstatSync(path)
  if (!stat.isFile() || stat.size === 0 || stat.size > limit)
    throw new Error(file + ' must use 1–' + limit + ' bytes. Found ' + stat.size)
  const text = readFileSync(path, 'utf8')
  if (!text.trim()) throw new Error('Empty guide ' + file)
  return { bytes: stat.size, text }
}

export function checkContext(root, files) {
  const { bytes: entry, text } = readGuide(root, 'AGENTS.md', entryLimit)
  if (!files.includes('AGENTS.md')) throw new Error('Missing AGENTS.md in checkout')
  const links = new Set()
  for (const match of text.matchAll(/\]\(([^)]*)\)/g)) {
    const route = match[1]
    if (!/^docs\/[a-zA-Z0-9_.-]+\.md$/.test(route))
      throw new Error('Use direct local Markdown guides under docs/')
    links.add(route)
  }
  for (const route of required) {
    if (!links.has(route)) throw new Error('Missing route to ' + route)
  }

  let largest = 0
  const evidence = ['AGENTS.md ' + entry + ' / ' + entryLimit]
  for (const route of links) {
    if (!files.includes(route)) throw new Error('Missing guide ' + route)
    const { bytes } = readGuide(root, route, guideLimit)
    evidence.push(route + ' ' + bytes + ' / ' + guideLimit)
    largest = Math.max(largest, bytes)
  }

  // Sum ancestors only. Independent sibling modules never share a single budget.
  const sizes = new Map([['.', entry]])
  for (const file of files) {
    if (file === 'AGENTS.md' || !/(^|\/)(AGENTS(?:\.override)?|CLAUDE|RULES)\.md$/i.test(file)) continue
    const dir = posix.dirname(file)
    sizes.set(dir, (sizes.get(dir) || 0) + readGuide(root, file, guideLimit).bytes)
  }
  let peak = 0
  for (const dir of sizes.keys()) {
    let used = largest
    let current = dir
    while (true) {
      used += sizes.get(current) || 0
      if (current === '.') break
      current = posix.dirname(current)
    }
    if (used > pathLimit)
      throw new Error(
        'Instructions under ' +
          JSON.stringify(dir) +
          ' and one guide use ' +
          used +
          ' / ' +
          pathLimit +
          ' bytes',
      )
    peak = Math.max(peak, used)
  }
  evidence.push('Largest instruction path + one guide ' + peak + ' / ' + pathLimit)
  return evidence
}

if (import.meta.main) {
  const root = dirname(dirname(fileURLToPath(import.meta.url)))
  const paths = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean)
  console.log('Progressive disclosure · UTF-8 bytes')
  console.log(checkContext(root, paths).join('\n'))
}
