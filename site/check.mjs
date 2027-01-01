import './build.mjs'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..', 'dist', 'handbook')
const files = new Set(readdirSync(root))
const pages = new Map(
  [...files]
    .filter((name) => name.endsWith('.html'))
    .map((name) => [name, readFileSync(join(root, name), 'utf8')]),
)
assert.equal(pages.size, 16)
let checked = 0
for (const [name, html] of pages) {
  const pt = name.endsWith('.pt-BR.html')
  const other = pt ? name.replace('.pt-BR.html', '.html') : name.replace('.html', '.pt-BR.html')
  assert.ok(html.includes(`<html lang="${pt ? 'pt-BR' : 'en'}"`), name)
  assert.equal(html.match(/<h1>/g)?.length, 1, name)
  assert.match(html, /<title>[^<]+<\/title>/)
  assert.ok(html.includes(`class="switch" href="${other}"`), name)
  assert.ok(html.includes("connect-src 'none'"))
  const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), (m) => m[1])
  assert.equal(new Set(ids).size, ids.length, 'Duplicate id in ' + name)
  for (const [, target] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const [file, hash] = target.split('#')
    assert.ok(files.has(file || name), name + ' → ' + target)
    if (hash) assert.ok(pages.get(file || name)?.includes(`id="${hash}"`), name + ' → ' + target)
    checked++
  }
  for (const chapter of pages.keys()) {
    if (chapter.endsWith('.pt-BR.html') === pt)
      assert.ok(html.includes(`href="${chapter}"`), name + ' → ' + chapter)
  }
}
console.log(`${checked} local references checked across ${pages.size} pages.`)
