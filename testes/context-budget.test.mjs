import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { checkContext } from '../tools/check-context.mjs'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'factory-index-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const files = new Set()
  function put(file, content) {
    files.add(file)
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), content)
  }
  let index = ''
  for (const route of ['context', 'releases']) {
    for (const lang of ['', '.pt-BR']) {
      const name = 'docs/agent-' + route + lang + '.md'
      index += '[Open](' + name + ')\n'
      put(name, 'x'.repeat(3000))
    }
  }
  put('AGENTS.md', index)
  return { root, files, put, index, run: () => checkContext(root, [...files]) }
}

test('The index counts UTF-8 bytes and requires all four local routes', (t) => {
  const { run, index, put, files } = fixture(t)
  assert.ok(run().length)
  put('AGENTS.md', index + 'á'.repeat(1000))
  assert.throws(run, /2048/)
  put('AGENTS.md', index.replace('agent-releases.md', 'agent-context.md'))
  assert.throws(run, /Missing route/)
  put('AGENTS.md', index + '[Expand](../private.md)')
  assert.throws(run, /direct local/)
  put('AGENTS.md', index)
  files.delete('docs/agent-context.pt-BR.md')
  assert.throws(run, /Missing guide/)
})

test('Routes are opened separately and scoped instructions accumulate only along one path', (t) => {
  const { run, put, index } = fixture(t)
  put('src/AGENTS.md', 's'.repeat(3000))
  put('desktop/AGENTS.md', 'd'.repeat(3000))
  assert.match(run().at(-1), new RegExp(String(6000 + Buffer.byteLength(index)) + ' / 8192'))
  put('src/lib/ui/AGENTS.md', 'u'.repeat(2500))
  assert.throws(run, /8192/)
})

test('Bound every new guide without disclosing its contents', (t) => {
  const { run, put, index } = fixture(t)
  put('AGENTS.md', index + '[Extra](docs/other.md)')
  put('docs/other.md', 'LOCAL_ONLY'.repeat(410))
  assert.throws(run, (error) => /4096/.test(error.message) && !error.message.includes('LOCAL_ONLY'))
})

test(
  'A linked directory cannot redirect a guide outside the checkout',
  { skip: process.platform === 'win32' },
  (t) => {
    const { run, root, files } = fixture(t)
    symlinkSync(root, join(root, 'elsewhere'), 'dir')
    files.add('elsewhere/AGENTS.md')
    assert.throws(run, /regular file/)
  },
)
