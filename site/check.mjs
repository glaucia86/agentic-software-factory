import './build.mjs'
import { createHash } from 'node:crypto'
import { chapters } from './chapters.mjs'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Script } from 'node:vm'

const root = join(import.meta.dirname, '..', 'dist', 'handbook')
const files = new Set(readdirSync(root))
const pages = new Map(
  [...files]
    .filter((name) => name.endsWith('.html'))
    .map((name) => [name, readFileSync(join(root, name), 'utf8')]),
)
const guides = chapters(false).map(([key]) => key)
assert.deepEqual(
  guides,
  chapters(true).map(([key]) => key),
)
assert.equal(pages.size, (guides.length + 3) * 2)
for (const file of ['factory-dusk.webp', 'assembly.webp', 'fabio.svg', 'walk.svg', 'ATTRIBUTION.md'])
  assert.ok(files.has(file), file)
// Validate scripts in classic browser mode without evaluating generated code.
for (const file of ['app.js', 'tour.js', 'playground.js'])
  new Script(readFileSync(join(root, file), 'utf8'), { filename: file })

let checked = 0
for (const [name, html] of pages) {
  const pt = name.endsWith('.pt-BR.html')
  const other = pt ? name.replace('.pt-BR.html', '.html') : name.replace('.html', '.pt-BR.html')
  assert.ok(html.includes(`<html lang="${pt ? 'pt-BR' : 'en'}"`), name)
  assert.ok(html.includes("connect-src 'none'"), name)
  assert.ok(html.includes("default-src 'none'"), name)
  if (name.startsWith('demo.')) {
    const scenes = JSON.parse(html.match(/^const gravacao=(\[.+\])$/m)[1])
    assert.ok(scenes.length && scenes.every((scene) => scene.dados.simulacao === true))
    assert.doesNotMatch(html, /localStorage|sessionStorage|unsafe-inline/)
    for (const tag of ['script', 'style']) {
      const [source, ...extra] = html.split('<' + tag + '>').slice(1)
      assert.equal(extra.length, 0)
      const hash = createHash('sha256')
        .update(source.split('</' + tag + '>')[0])
        .digest('base64')
      assert.ok(html.includes(tag + "-src 'sha256-" + hash + "'"), name)
    }
    continue
  }
  if (name.startsWith('index.') || name.startsWith('playground.')) {
    const nav = html.split('id="sections"')[1].split('</header>')[0]
    for (const guide of ['solo', 'teams', 'access'])
      assert.ok(nav.includes(`href="${guide}${pt ? '.pt-BR' : ''}.html"`), guide)
  }
  if (name.startsWith('index.')) {
    for (const brand of ['github-copilot', 'grok-build']) {
      const entry = html.split(`src="${brand}.svg"`)[1]?.split('</button>')[0]
      assert.ok(entry && entry.includes(pt ? 'Em estudo' : 'Under consideration'), brand)
    }
    assert.match(html, /<iframe [^>]*sandbox="allow-scripts"[^>]*>/)
    assert.ok(html.includes('src="' + (pt ? 'demo.pt-BR.html' : 'demo.html') + '"'))
    assert.ok(html.includes("frame-src 'self'"))
    for (const section of ['demo', 'install', 'workflow', 'tools'])
      assert.ok(html.includes(`href="#${section}"`), section)
    for (const [attribute, count] of [
      ['os', 3],
      ['step', 3],
      ['stop', 4],
      ['tool', 8],
    ]) {
      const indices = Array.from(html.matchAll(new RegExp(`data-${attribute}="(\\d+)"`, 'g')), (m) =>
        Number(m[1]),
      )
      assert.deepEqual(
        indices,
        Array.from({ length: count }, (_, i) => i),
        attribute,
      )
    }
    assert.ok(html.includes('id="motion"'))
    for (const name of [
      'Windows',
      'macOS',
      'Linux',
      'Codex',
      'Claude Code',
      'OpenCode',
      'GitHub Copilot',
      'Grok Build',
      'Devin',
      'Antigravity',
    ])
      assert.ok(html.includes(name), name)
  } else assert.ok(!html.includes('<iframe'))
  assert.equal(html.match(/<h1>/g)?.length, 1, name)
  assert.match(html, /<title>[^<]+<\/title>/)
  assert.ok(html.includes(`class="switch" href="${other}"`) && pages.has(other), name)
  const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), (m) => m[1])
  assert.equal(new Set(ids).size, ids.length, 'Duplicate id in ' + name)
  for (const [, target] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const [file, hash] = target.split('#')
    assert.ok(files.has(file || name), name + ' → ' + target)
    if (hash) assert.ok(pages.get(file || name)?.includes(`id="${hash}"`), name + ' → ' + target)
    checked++
  }
  if (name.startsWith('playground.')) {
    for (const key of [
      'labAct',
      'labReset',
      'labChecks',
      'labApp',
      'labSession',
      'labEvents',
      'labBefore',
      'labAfter',
    ])
      assert.ok(ids.includes(key), key)
    assert.equal((html.match(/data-feature="/g) || []).length, 3)
    assert.ok(html.includes(pt ? 'Executar Factory' : 'Run Factory'))
    assert.doesNotMatch(html, /caneca|mugs|92fe812|4b8d91a/)
    const plans = JSON.parse(html.match(/data-plans='([^']+)'/)[1])
    for (let mask = 1; mask < 8; mask++) {
      const expected = [1, 2, 4].filter((bit) => bit & mask)
      assert.deepEqual(plans[mask].flat().sort(), expected)
      assert.ok(plans[mask].every((group) => group.length <= 2 && group.length >= 1))
    }
    assert.ok(html.includes('href="harness' + (pt ? '.pt-BR' : '') + '.html"'))
    assert.match(html, /src="playground.js"/)
    assert.doesNotMatch(html, /src="tour.js"|<form/)
  }
  for (const key of ['index', 'playground', ...guides]) {
    const chapter = key + (pt ? '.pt-BR.html' : '.html')
    assert.ok(html.includes(`href="${chapter}"`), name + ' → ' + chapter)
  }
}
console.log(`${checked} local references checked across ${pages.size} pages.`)
