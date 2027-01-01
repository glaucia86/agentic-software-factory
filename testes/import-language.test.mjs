import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { contexto, git, ler, obj, validar } from '../motor/lib/base.mjs'
import { entrada, gerarPlano } from '../motor/lib/doctor/entrada.mjs'
import { implementation } from '../motor/lib/implementacao.mjs'

const example = () => obj(new URL('../motor/exemplo/plano.json', import.meta.url))

test('An offline import can be inspected in either language without changing the approved plan', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'Importação local '))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  git(cwd, 'init', '-q', '-b', 'local-plan')
  git(
    cwd,
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-qm',
    'base',
    '--allow-empty',
  )
  writeFileSync(join(cwd, 'PRD.md'), '# Cart\nThe checkout uses the quantity in the cart.')
  writeFileSync(join(cwd, 'spec.md'), '# Checkout\nCalculate the total based on quantity.')
  const c = contexto(cwd, '07')
  const plan = example()
  plan.base = 'local-plan'
  plan.prevoo = [
    { nome: 'Node.js', verificar: ['node', '--version'], preparar: ['npm', 'ci'], quando: 2 },
  ]
  plan.tarefas[1].provas.pop()
  plan.tarefas[1].risco = 'baixo'
  const reviews = []
  await gerarPlano(c, entrada(cwd), () => {}, {
    importado: true,
    planejador: () => plan,
    confirmar: () => {},
    aprovar: ({ fase }) => {
      reviews.push(fase)
      return true
    },
  })
  assert.deepEqual(reviews, ['PRD', 'SPEC'])
  const receipt = ler(join(c.dir, 'aprovacoes.json'))
  const inspect = (language) =>
    execFileSync(
      process.execPath,
      [join(import.meta.dirname, '..', 'motor', 'fabrica.mjs'), 'conferir', c.id],
      {
        cwd,
        encoding: 'utf8',
        timeout: 15000,
        env: { ...process.env, HOME: cwd, USERPROFILE: cwd, FACTORY_LANG: language },
      },
    )
  const en = inspect('en')
  assert.match(en, /plan [a-f0-9]{16} · base local-plan · All cards in sequence/)
  assert.match(en, /Preflight · Node\.js .*exit code 2/)
  assert.match(en, /Somar duas unidades · no dependencies · 2 checks · medium risk/)
  assert.match(en, /depends on T01 · 1 check · low risk/)
  assert.match(en, /Review .*local commands/i)
  assert.doesNotMatch(en, /depende de|TODOS_EM_SERIE|provas|Confira/)
  const pt = inspect('pt-BR')
  assert.match(pt, /plano [a-f0-9]{16} · base local-plan · Todos os cartões em sequência/)
  assert.match(pt, /Pré-voo · Node\.js .*saída 2/)
  assert.match(pt, /Somar duas unidades · sem dependências · 2 provas · risco médio/)
  assert.match(pt, /depende de T01 · 1 prova · risco baixo/)
  assert.match(pt, /Confira .*comandos locais/i)
  assert.equal(ler(join(c.dir, 'aprovacoes.json')), receipt)
  assert.deepEqual(obj(c.plano), plan)
  assert.equal(existsSync(c.estado), false)
})

test('The generated Markdown counts only selected slices and uses the matching plural', () => {
  const plan = example()
  for (const [scope, phrase] of [
    [['T01'], '1 fatia selecionada.'],
    ['TODOS', '2 fatias selecionadas.'],
  ]) {
    plan.escopo = scope
    const selected = validar(plan)
    const markdown = implementation(
      plan,
      '07',
      selected,
      selected.map((t) => [t.id]),
    )
    assert.ok(markdown.includes(phrase), markdown.split('\n')[2])
  }
})
