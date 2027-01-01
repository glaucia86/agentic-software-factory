import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { saveAppearance } from '../motor/lib/doctor/appearance.mjs'

test('C02 · resume the actual last card when parallel work finishes out of queue order', (t) => {
  const root = fs.realpathSync.native(fs.mkdtempSync(join(tmpdir(), 'r9-order-')))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const home = join(root, 'profile')
  const cwd = join(root, 'clone')
  fs.mkdirSync(cwd)
  execFileSync('git', ['init', '-q'], { cwd })
  saveAppearance({ language: 'pt-BR' }, home)
  const area = join(cwd, '.factory', 'sprint-01', 'execucao')
  const filename = join(area, 'estado.json')
  const fila = [1, 3, 2].map((position, index) => {
    const id = 'T0' + (index + 1)
    const sha = String(index + 1).repeat(40)
    const fim = new Date(Date.UTC(2026, 0, 1, 0, position)).toISOString()
    const smoke = {
      tipo: 'smoke',
      resultado: 'PASS',
      integrada: sha,
      digest: 'd'.repeat(64),
      observado: 'Checked ' + id,
    }
    fs.mkdirSync(join(area, id), { recursive: true })
    fs.writeFileSync(
      join(area, id, 'resultado.json'),
      JSON.stringify({ id, sha, integrada: sha, smoke }),
    )
    return { id, estado: 'VERIFICADA_LOCAL', sha, integrada: sha, fim }
  })
  const state = { id: '01', raiz: cwd, status: 'AGUARDA_ACEITE', ponta: fila[1].integrada, fila }
  const visit = () =>
    execFileSync(process.execPath, [join(import.meta.dirname, '..', 'factory.mjs'), '--changes', '01'], {
      cwd,
      encoding: 'utf8',
      timeout: 10000,
      env: { ...process.env, HOME: home, USERPROFILE: home, FACTORY_LANG: '' },
    }).trim()
  function verify(expected) {
    const source = JSON.stringify(state)
    fs.writeFileSync(filename, source)
    const first = visit()
    if (state.status === 'AGUARDA_ACEITE') assert.match(first, /Resultados comprovados · 3/)
    const reminder = state.status === 'AGUARDA_ACEITE' ? ' · Aceite pendente' : ''
    assert.equal(visit(), 'Sem mudanças · Último cartão · ' + expected + reminder, 'REGRESSAO-T01-R2')
    assert.equal(fs.readFileSync(filename, 'utf8'), source)
  }
  verify('T02')
  state.status = 'RODANDO'
  state.ponta = fila[0].integrada
  verify('T01')
  state.ponta = 'f'.repeat(40)
  fila[2].fim = 'invalid'
  verify('T02')
  for (const row of fila) delete row.fim
  verify('T03')
  state.ponta = fila[0].integrada
  verify('T01')
  state.atual = { id: 'T02', etapa: 'REVISAR' }
  verify('T02')
  state.cartaoParado = 'T03'
  verify('T03')
})
