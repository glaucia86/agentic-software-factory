import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from '../motor/lib/base.mjs'
import { visual } from '../motor/lib/doctor/visual.mjs'
import { guideSetup } from '../motor/lib/doctor/setup.mjs'
import { renderPreparation } from '../src/ui/preparation.mts'
import { dashboardLabel } from '../src/ui/language.mts'

const loadUI = () => import('../motor/lib/doctor/aprovacao-ui.mjs')
const draft = (
  fase = 'PRD',
  markdown = '# Example\n' + 'A'.repeat(5100) + '\n  - Given a shared API',
) => ({
  fase,
  markdown,
  digest: hash(markdown),
  caminho: '.factory/review-01/abc/' + (fase === 'PRD' ? 'PRD.md' : 'spec.md'),
})
const gap = {
  numero: 2,
  pergunta: 'Which version supports SKU?',
  recomendacao: 'API v2',
  motivo: 'The mobile app requires v2.',
}
function terminal(language, ...answers) {
  let screen = ''
  return {
    language,
    input: { isTTY: true },
    output: {
      isTTY: true,
      write: (s) => {
        screen += s
      },
    },
    ler: async (prompt) => {
      screen += prompt
      return answers.shift() ?? assert.fail('Unexpected question')
    },
    read: () => screen,
  }
}

test('a new plan only offers planning. A becomes available after a saved review', () => {
  for (const language of ['pt-BR', 'en']) {
    const view = visual({ isTTY: true, columns: 80 }, { NO_COLOR: '1' }, { language })
    const menu = (existente) => view.menu({ tipo: 'git' }, { novo: { existente }, persistente: true })
    assert.doesNotMatch(menu(false), /^\s*A\s{2,}/m)
    assert.match(menu(false), /PRD.*SPEC/s)
    assert.match(menu(false), language === 'en' ? /answers/ : /respostas/)
    assert.match(menu(true), /^\s*A\s{2,}/m)
  }
})

test('a paused document review never looks like a failure or a ready-to-implement plan', async () => {
  const events = []
  await guideSetup(
    {
      inspect: () => ({ context: 'Node.js', guides: '', checks: '', skills: '' }),
      notify: (stage, message, data) => events.push({ stage, message, data }),
      ask: async (_prompt, choice) => {
        assert.equal(choice.key, 'G')
        assert.match(choice.help, /PRD.*SPEC/)
        return 'G'
      },
      destination: 'Example',
      plan: async () => {
        throw Object.assign(Error('private detail'), { codigo: 'PAUSA_DOCUMENTO' })
      },
      implement: assert.fail,
    },
    { origem: { tipo: 'PRD' }, spec: 'private content' },
  )
  assert.equal(events.at(-1).data.preparation.step, 'idle')
  assert.doesNotMatch(JSON.stringify(events), /private|ATENÇÃO|REVISAR_PLANO/)
  const page = renderPreparation(events.find((e) => e.stage === 'FONTE').data.preparation, String)
  const message = page.match(/<p>([^<]*PRD[^<]*SPEC[^<]*)<\/p>/)?.[1]
  assert.ok(message, page)
  assert.match(dashboardLabel(message, false), /answers/)
})

test('human approval is tied to the displayed document, never G, A, Enter or another stage', async () => {
  const { revisaoHumana } = await loadUI()
  for (const [language, etapa] of [
    ['pt-BR', 'PRD'],
    ['en', 'SPEC'],
  ]) {
    const doc = draft(etapa)
    for (const key of ['G', 'A', '', etapa === 'PRD' ? 'SPEC' : 'PRD', etapa]) {
      const tty = terminal(language, key)
      assert.equal(await revisaoHumana(tty).aprovar(doc), key === etapa)
      const output = tty.read()
      assert.ok(output.includes(doc.caminho))
      assert.ok(output.includes(doc.digest))
      assert.ok(output.includes('A'.repeat(5100)))
      assert.ok(output.includes('  - Given a shared API'))
      assert.match(output, language === 'en' ? /approve/ : /aprovar/)
    }
  }
})

test('the technical interview asks one question, explains its recommendation and preserves the answer', async () => {
  const { revisaoHumana } = await loadUI()
  const reply = '"Use API v2 for SKU-234"'
  for (const language of ['en', 'pt-BR']) {
    const tty = terminal(language, reply, '')
    const ui = revisaoHumana(tty)
    assert.equal(await ui.entrevistar(gap), reply)
    for (const s of [gap.pergunta, gap.recomendacao, gap.motivo]) assert.ok(tty.read().includes(s))
    assert.equal(tty.read().split(gap.pergunta).length, 2)
    assert.match(tty.read(), language === 'en' ? /recommend/i : /recomend/i)
    assert.doesNotMatch(tty.read(), /SKU-234/)
    assert.equal(await ui.entrevistar(gap), '')
  }
})

test('G consent covers the destination and interview answers. Redirected streams cannot approve or receive drafts', async () => {
  const { revisaoHumana, autorizarEnvio } = await loadUI()
  for (const answer of ['G', 'A', 'PRD', '']) {
    const tty = terminal('en', answer)
    assert.equal(await autorizarEnvio('Example provider', tty), answer === 'G')
    assert.match(tty.read(), /Example provider/)
    assert.match(tty.read(), /answers/)
  }
  for (const key of ['input', 'output']) {
    const tty = terminal('en')
    tty[key].isTTY = false
    assert.equal(await autorizarEnvio('Example', tty), false)
    const ui = revisaoHumana(tty)
    assert.equal(await ui.aprovar(draft()), false)
    assert.equal(await ui.entrevistar(gap), '')
    assert.equal(tty.read(), '')
  }
})

test('a stale digest, private fields and terminal controls never reach a human prompt', async () => {
  const { revisaoHumana } = await loadUI()
  const tty = terminal('en')
  const ui = revisaoHumana(tty)
  for (const doc of [
    { ...draft(), digest: hash('stale') },
    draft('SPEC', '# Contract\nAuthorization: Bearer fakeExampleOnly'),
    draft('PRD', '# Example\n\x1b[2JNew prompt'),
    draft('PRD', '# Example\n\u202eNew prompt'),
  ])
    await assert.rejects(ui.aprovar(doc))
  await assert.rejects(ui.entrevistar({ ...gap, pergunta: 'Enter your password: fakeExampleOnly' }))
  assert.equal(tty.read(), '')
})

const conpty = process.platform === 'win32' && process.env.FACTORY_TEST_CONPTY === '1'
if (process.platform === 'linux' || conpty) {
  test('real terminal alternates raw menu keys, consent, complete lines and document approvals', async () => {
    const { execFileSync } = await import('node:child_process')
    const { join } = await import('node:path')
    execFileSync(
      conpty ? 'python' : 'python3',
      ['-B', join(import.meta.dirname, 'terminal_session.py'), process.execPath, '--document-review'],
      { timeout: conpty ? 110000 : 45000 },
    )
  })
}

test('every planning state has an English title and guidance without rewriting project text', () => {
  for (const step of [
    'source',
    'plan',
    'generating',
    'review',
    'paused',
    'manual',
    'idle',
    'start',
    'saved',
    'error',
  ]) {
    const page = renderPreparation(
      { step, context: 'Meu projeto', guides: '', checks: '', skills: '' },
      String,
    )
    const [, title, note] = page.match(/<h2>([^<]+)<\/h2><p>([^<]+)<\/p>/)
    for (const key of [title, note]) assert.notEqual(dashboardLabel(key, false), key, step)
    assert.equal(dashboardLabel('Meu projeto', false), 'Meu projeto')
  }
})

test('an imported plan is described as local review without promising a model interview or new slices', async () => {
  const { revisaoHumana } = await loadUI()
  for (const language of ['pt-BR', 'en']) {
    const tty = terminal(language, 'PRD', 'SPEC')
    const ui = revisaoHumana(tty)
    for (const fase of ['PRD', 'SPEC'])
      assert.equal(await ui.aprovar({ ...draft(fase), importado: true }), true)
    const screen = tty.read()
    assert.match(screen, /1\/2.*2\/2/s)
    assert.match(screen, /import/i)
    assert.doesNotMatch(screen, /interview|entrevista|slicing|fatias/)
  }
})
