import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { saveAppearance } from '../motor/lib/doctor/appearance.mjs'
import { extractPreview } from '../tools/preview.mts'

function fixture(t) {
  const dir = fs.realpathSync.native(fs.mkdtempSync(join(tmpdir(), 'Factory changes ')))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const home = join(dir, 'profile')
  const cwd = join(dir, 'Aplicação')
  const app = join(dir, 'Factory preview')
  fs.mkdirSync(home)
  fs.mkdirSync(cwd)
  execFileSync('git', ['init', '-q', '-b', 'sandbox'], { cwd })
  extractPreview(resolve(import.meta.dirname, '..'), app)
  const folder = join(cwd, '.factory', 'sprint-01', 'execucao')
  fs.mkdirSync(folder, { recursive: true })
  const file = join(folder, 'estado.json')
  const history = join(home, '.agentic-factory', 'visits')
  const state = { id: '01', raiz: cwd, status: 'RODANDO', fila: [{ id: 'T01', estado: 'PENDENTE' }] }
  const write = () => fs.writeFileSync(file, JSON.stringify(state))
  write()
  const run = (lang, ...args) => {
    const env = { ...process.env, HOME: home, USERPROFILE: home }
    delete env.FACTORY_LANG
    if (lang !== undefined) env.FACTORY_LANG = lang
    return execFileSync(process.execPath, [join(app, 'factory.mjs'), ...args], {
      cwd,
      encoding: 'utf8',
      env,
      timeout: 10000,
    })
      .replaceAll('\r\n', '\n')
      .trim()
  }
  function snapshot() {
    const files = fs.readdirSync(history)
    assert.equal(files.length, 1)
    const path = join(history, files[0])
    const { dev, ino, mtimeMs } = fs.statSync(path)
    return { bytes: fs.readFileSync(path, 'utf8'), dev, ino, mtimeMs }
  }
  const changes = (lang) => run(lang, '--changes', '01')
  return { home, state, file, folder, write, changes, snapshot, run }
}

test('P10 · portable CLI uses the temporary language before saved preferences, then English', (t) => {
  const { home, file, changes, snapshot } = fixture(t)
  const before = fs.readFileSync(file, 'utf8')
  const preference = join(home, '.agentic-factory', 'cli-visual.json')
  const en = 'No changes · Last card · T01'
  const pt = 'Sem mudanças · Último cartão · T01'
  assert.match(changes('pt-BR'), /^Fila de trabalho · 1\nT01 · Pendente$/)
  assert.equal(fs.existsSync(preference), false)
  const previous = snapshot()
  assert.equal(changes(), en)
  assert.equal(changes('unknown'), en)
  for (const [saved, override, local, temporary] of [
    ['pt-BR', 'en', pt, en],
    ['en', 'pt-BR', en, pt],
  ]) {
    saveAppearance({ language: saved }, home)
    const prefs = fs.readFileSync(preference, 'utf8')
    assert.equal(changes(), local)
    assert.equal(changes(override), temporary)
    assert.equal(changes('invalid'), local)
    assert.equal(fs.readFileSync(preference, 'utf8'), prefs)
  }
  assert.deepEqual(snapshot(), previous)
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

test('P07 · the portable CLI resumes the latest parallel delivery across language changes', (t) => {
  const { state, write, file, folder, changes, snapshot } = fixture(t)
  state.fila = [1, 3, 2].map((minute, index) => {
    const id = 'T0' + (index + 1)
    const sha = String(index + 1).repeat(40)
    const fim = new Date(Date.UTC(2026, 11, 31, 23, minute)).toISOString()
    const smoke = {
      tipo: 'smoke',
      resultado: 'PASS',
      observado: 'Confirmed ' + id,
      digest: 'd'.repeat(64),
      integrada: sha,
    }
    fs.mkdirSync(join(folder, id))
    fs.writeFileSync(
      join(folder, id, 'resultado.json'),
      JSON.stringify({ id, sha, integrada: sha, smoke }),
    )
    return { id, estado: 'VERIFICADA_LOCAL', sha, integrada: sha, fim }
  })
  state.ponta = state.fila[1].integrada
  write()
  const before = fs.readFileSync(file, 'utf8')
  assert.match(changes('en'), /Verified results · 3/)
  const previous = snapshot()
  assert.equal(changes('en'), 'No changes · Last card · T02')
  assert.equal(changes('pt-BR'), 'Sem mudanças · Último cartão · T02')
  assert.deepEqual(snapshot(), previous)
  assert.equal(fs.readFileSync(file, 'utf8'), before)
  state.ponta = 'f'.repeat(40)
  write()
  assert.equal(changes('pt-BR'), 'Sem mudanças · Último cartão · T02')
})

test('Portable help explains --changes before a visit and keeps the history untouched', (t) => {
  const { home, run, changes } = fixture(t)
  for (const [language, label] of [
    ['en', /since your last visit/i],
    ['pt-BR', /desde a última visita/i],
  ]) {
    const help = run(language, '--help')
    assert.match(help, /factory[.]mjs --changes 01/)
    assert.match(help, label)
    assert.match(help, /[.]agentic-factory[/]visits/)
  }
  assert.equal(fs.existsSync(join(home, '.agentic-factory', 'visits')), false)
  assert.match(changes('pt-BR'), /Fila de trabalho/)
})
