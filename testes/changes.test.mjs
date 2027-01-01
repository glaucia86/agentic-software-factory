import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import fs from 'node:fs'
import { saveAppearance } from '../motor/lib/doctor/appearance.mjs'

const cli = join(import.meta.dirname, '..', 'factory.mjs')
const write = (file, value) => {
  fs.mkdirSync(dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(value))
}
const read = (file) => fs.readFileSync(file, 'utf8')
const version = 'a'.repeat(40)
const next = 'b'.repeat(40)
const proof = (sha, observado) => ({
  id: 'T01',
  sha,
  integrada: sha,
  etapa: 'SMOKE',
  smoke: { tipo: 'smoke', resultado: 'PASS', observado, integrada: sha, digest: 'd'.repeat(64) },
})
test('R9 retorno CLI · C01–C06 · local evidence, pending acceptance and independent visits', (t) => {
  const root = fs.realpathSync.native(fs.mkdtempSync(join(tmpdir(), 'return-test-')))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const home = join(root, 'profile')
  fs.mkdirSync(home)
  const clone = (name) => {
    const dir = join(root, name)
    fs.mkdirSync(dir)
    execFileSync('git', ['init', '-q'], { cwd: dir })
    return dir
  }
  const project = clone('sample-project')
  const run = (dir, id, user = home) =>
    spawnSync(process.execPath, [cli, '--changes', id], {
      cwd: dir,
      encoding: 'utf8',
      timeout: 10000,
      env: { ...process.env, HOME: user, USERPROFILE: user, FACTORY_LANG: '', FACTORY_BROWSER: '0' },
    })
  const visit = (dir, id, user) => {
    const result = run(dir, id, user)
    assert.equal(result.status, 0, 'RETORNO_R9_AUSENTE')
    assert.equal(result.stderr, '')
    return result.stdout
  }
  const fixture = (dir, id) => {
    const area = join(dir, '.factory', 'sprint-' + id, 'execucao')
    const source = join(area, 'estado.json')
    const result = join(area, 'T01', 'resultado.json')
    const row = { id: 'T01', estado: 'VERIFICADA_LOCAL', integrada: version, sha: version }
    const active = {
      id: 'T02',
      etapa: 'REVISAR',
      revisoes: { codigo: { resultado: 'CORRIGIR' }, clareza: { resultado: 'CORRIGIR' } },
    }
    const state = {
      id,
      raiz: dir,
      status: 'AGUARDA_ACEITE',
      ponta: version,
      fila: [row, { id: 'T02', estado: 'EM_EXECUCAO' }],
      atual: active,
    }
    write(source, state)
    write(result, proof(version, 'Two mugs cost 10'))
    return { source, result, state, row, area }
  }
  const { source, result, state, row, area } = fixture(project, '01')
  const before = [source, result].map(read)
  const en = visit(project, '01')
  assert.match(en, /Pending decisions.*1\b/i)
  assert.match(
    en,
    /acceptance[\s\S]*T01.*local.*Two mugs cost 10.*aaaaaaaa.*T01\/resultado\.json[\s\S]*T02.*review/i,
  )
  assert.equal(en.match(/T02/g)?.length, 1)
  assert.doesNotMatch(en, /CORRIGIR|accepted/i)
  assert.match(visit(project, '01'), /No changes.*T02.*Acceptance pending/i)
  saveAppearance({ language: 'pt-BR' }, home)
  assert.match(visit(project, '01'), /Sem mudanças.*T02.*Aceite pendente/i)
  assert.deepEqual([source, result].map(read), before)
  assert.deepEqual(fs.readdirSync(area).sort(), ['T01', 'estado.json'])
  const another = join(root, 'second-user')
  fs.mkdirSync(another)
  assert.match(visit(project, '01', another), /Pending decisions.*1\b/i)
  const other = clone('another-project')
  for (const [dir, id] of [
    [other, '01'],
    [project, '02'],
  ]) {
    fixture(dir, id)
    assert.match(
      visit(dir, id),
      /Decisões pendentes.*1\b[\s\S]*aceite[\s\S]*verificad[oa] local[\s\S]*revisão/i,
    )
  }
  state.status = 'RODANDO'
  row.sha = row.integrada = state.ponta = next
  write(source, state)
  const stale = visit(project, '01')
  assert.doesNotMatch(stale, /Two mugs|acceptance|aceite|verificad[oa] local/i)
  write(result, proof(next, 'New behavior'))
  const changed = visit(project, '01')
  assert.match(changed, /T01.*New behavior.*bbbbbbbb.*T01\/resultado\.json/)
  assert.doesNotMatch(changed, /Two mugs|aaaaaaaa|T02/)
  const unproven = proof(next, 'Unverified')
  for (const record of [
    { ...unproven, smoke: null },
    { ...unproven, sha: null, integrada: null },
    { ...unproven, smoke: { ...unproven.smoke, tipo: 'CI' } },
    { ...unproven, smoke: { ...unproven.smoke, resultado: 'FAIL' } },
  ]) {
    write(result, record)
    assert.doesNotMatch(visit(project, '01'), /Unverified|verificad[oa] local|aceit[ao]/i)
  }
  write(result, proof(next, 'Updated observation'))
  fs.writeFileSync(source, 'sample-project broken')
  for (const id of ['01', '03', '../sample-project']) {
    const bad = run(project, id)
    assert.notEqual(bad.status, 0)
    assert.ok(bad.stderr.trim())
    assert.doesNotMatch(bad.stderr + bad.stdout, /sample-project|Updated observation|at file:/)
  }
  assert.ok(!fs.existsSync(join(project, '.factory', 'sprint-03')))
  write(source, state)
  assert.match(visit(project, '01'), /Updated observation/)
  write(source, { id: '01', raiz: project, fila: [], status: 'PRONTA' })
  assert.match(visit(project, '01'), /Nenhum cartão/i)
  // A junction exercises the same directory check on Windows without requiring
  // elevated privileges or Developer Mode to create a file symlink.
  const backup = join(project, '.factory', 'sprint-01', 'backup')
  fs.renameSync(area, backup)
  fs.symlinkSync(backup, area, process.platform === 'win32' ? 'junction' : 'dir')
  assert.notEqual(run(project, '01').status, 0)
  fs.unlinkSync(area)
  fs.renameSync(backup, area)
  assert.match(visit(project, '01'), /Nenhum cartão/i)
  if (process.platform !== 'win32') {
    fs.renameSync(source, join(area, 'backup.json'))
    fs.symlinkSync(join(area, 'backup.json'), source)
    assert.notEqual(run(project, '01').status, 0)
  }
})

test('a shared smoke suite does not replace the individual acceptance check in the return view', (t) => {
  const dir = fs.realpathSync.native(fs.mkdtempSync(join(tmpdir(), 'return-large-')))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const root = join(dir, 'project')
  const home = join(dir, 'home')
  const area = join(root, '.factory', 'sprint-01', 'execucao')
  fs.mkdirSync(home)
  fs.mkdirSync(join(root, '.git'), { recursive: true })
  const show = (language = 'en') =>
    execFileSync(process.execPath, [cli, '--changes', '01'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 10000,
      env: { ...process.env, HOME: home, USERPROFILE: home, FACTORY_LANG: language },
    })
  const result = join(area, 'T01', 'resultado.json')
  const check = {
    tipo: 'criterio-1',
    resultado: 'PASS',
    codigo: 0,
    digest: 'c'.repeat(64),
    observado: 'Test 14 passed',
    criterio: 'AC-014 · Pause the card\nhttps://example.invalid/private',
    sha: version,
    base: next,
  }
  const second = { ...check, tipo: 'criterio-2', criterio: 'AC-015 · Preserve its files' }
  const other = 'Initial dashboard smoke · First launch · Project menu'
  const save = (...provas) => write(result, { ...proof(version, other), base: next, provas })
  write(join(area, 'estado.json'), {
    raiz: root,
    id: '01',
    status: 'RODANDO',
    fila: [{ id: 'T01', estado: 'VERIFICADA_LOCAL', integrada: version, sha: version }],
  })
  save(check, second)
  const first = show()
  assert.match(first, /T01.*AC-014 · Pause the card.*\+1.*smoke.*aaaaaaaa.*T01\/resultado.json#smoke/i)
  assert.doesNotMatch(first, /Initial dashboard|example\.invalid|Test 14 passed/)
  assert.match(show('pt-BR'), /Sem mudanças/)
  save(check, { ...second, digest: 'e'.repeat(64) })
  assert.match(show('pt-BR'), /Verificada localmente.*AC-014/)
  for (const bad of [
    { sha: next },
    { base: version },
    { resultado: 'FAIL' },
    { digest: '' },
    { observado: '' },
  ]) {
    save(check, { ...second, ...bad })
    assert.doesNotMatch(show(), /Verified locally|AC-014|Initial dashboard/)
  }
  save(check)
  assert.match(show(), /AC-014/)
  const valid = JSON.parse(read(result))
  write(result, { ...valid, smoke: { ...valid.smoke, integrada: next } })
  assert.doesNotMatch(show(), /Verified locally|AC-014/)
})
