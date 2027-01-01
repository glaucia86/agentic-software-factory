import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { stripVTControlCharacters as plain } from 'node:util'
import { setTimeout as wait } from 'node:timers/promises'
import { EventEmitter } from 'node:events'
import { loadAppearance, configure, defaults } from '../motor/lib/doctor/appearance.mjs'
import {
  fabio,
  mascotFrame,
  spriteWidth,
  spritePosition,
  cycle,
  palette,
} from '../motor/lib/doctor/companion.mjs'
import { renderChoice, createGuide } from '../motor/lib/doctor/guide-view.mjs'
import { preparationReport } from '../motor/lib/project-context.mjs'
import { playSplash, renderFrame, arrival } from '../motor/lib/doctor/splash.mjs'
import { guideSetup } from '../motor/lib/doctor/setup.mjs'

const summary = preparationReport(
  { guias: [], stacks: ['Python'], indicios: ['RAG'], ci: false, tests: true },
  [],
)
const choice = {
  key: 'G',
  summary,
  source: 'spec.md',
  branch: 'feat/busca',
  kind: 'SPEC',
  help: 'Ajuda',
}
const env = { COLORTERM: 'truecolor' }
const events = Array.from({ length: 50 }, (_, i) => ({
  time: '14:05:09',
  stage: 'ETAPA',
  message: 'Evento #' + i,
}))
test('O salva só preferências visuais por usuário, Enter cancela e um arquivo inválido é preservado', async (t) => {
  const home = mkdtempSync(join(tmpdir(), 'factory-cli-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const file = join(home, '.agentic-factory', 'cli-visual.json')
  const prefs = loadAppearance(home)
  const edit = (...keys) =>
    configure(
      prefs,
      async () => keys.shift() ?? assert.fail('Unexpected prompt'),
      home,
      () => {},
    )
  assert.deepEqual(prefs, defaults)
  await edit('1', '3', '')
  assert.ok(!existsSync(file))
  assert.deepEqual(prefs, defaults)
  await edit('1', '3', 'G', 'A', 'S')
  assert.deepEqual(loadAppearance(home), { ...defaults, intro: false, motion: false })
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { version: 1, ...prefs })
  await edit('2', '4', 'S')
  assert.deepEqual(loadAppearance(home), {
    ...defaults,
    intro: false,
    companion: false,
    motion: false,
    hints: false,
    compact: true,
  })
  await edit('5', 'S')
  assert.equal(loadAppearance(home).compact, false)
  writeFileSync(file, 'invalid')
  assert.deepEqual(loadAppearance(home), defaults)
  await edit('1', 'S')
  assert.equal(readFileSync(file, 'utf8'), 'invalid')
})

test('Cabeçalho, dicas, abas e mascote ficam dentro da tela sem cobrir a decisão', () => {
  for (const columns of [24, 30, 40, 60, 72, 80, 85, 94, 100, 121, 150])
    for (const rows of [18, 24, 28, 29, 31, 40])
      for (const mode of [env, { NO_COLOR: '1' }, { TERM: 'xterm' }])
        for (let tab = 1; tab <= 5; tab++) {
          const output = { isTTY: true, columns, rows }
          const frame = renderChoice(choice, 'Aurora', events, tab, 0, output, mode)
          const screen = plain(frame.text),
            lines = screen.split('\n')
          assert.ok(
            lines.every((line) => line.length < columns),
            columns + 'x' + rows + ': ' + screen,
          )
          assert.match(screen.replace(/\s+/g, ' '), /Nothing will be published to GitHub/)
          if (mode.NO_COLOR) assert.equal(screen, frame.text)
          if (frame.fixed) assert.ok(lines.length < rows)
          if (frame.slot) {
            const { x, width } = frame.slot
            assert.ok(width >= spriteWidth)
            const height = frame.slot.compact ? 2 : frame.slot.fullSprite ? 8 : 6
            const top = frame.slot.y - 1
            assert.equal(lines[top + height], '')
            for (const line of lines.slice(top, top + height))
              assert.equal(line.slice(x - 1, x - 1 + width).trim(), '')
          }
          if (tab === 4) {
            const last = renderChoice(choice, 'Aurora', events, 4, 999, output, mode)
            assert.match(plain(last.text), /Evento #49/)
            assert.equal(last.page, frame.pages - 1)
          }
        }
  const frame = (config) =>
    renderChoice(choice, 'Aurora', events, 1, 0, { isTTY: true, columns: 100, rows: 31 }, env, config)
  assert.match(frame(defaults).text, /Fábio/)
  assert.match(frame(defaults).text, /CI unconfirmed/)
  assert.match(frame(defaults).text, /Request your review/)
  assert.doesNotMatch(frame({ ...defaults, hints: false }).text, /Fábio/)
  assert.doesNotMatch(frame({ ...defaults, companion: false }).text, /Fábio/)
  for (let i = 0; i < 24; i++) {
    assert.ok(fabio(i, 2).every((row) => row.length === spriteWidth))
    assert.ok(mascotFrame(i, 1, true).every((row) => plain(row).length === spriteWidth))
  }
  assert.notDeepEqual(fabio(0, 1), fabio(26, 1))
})

test('Fábio caminha, gira a chave com a ponta fixa e volta pelo mesmo caminho', () => {
  assert.equal(new Set([3, 4, 5, 6].map((tick) => fabio(tick).join(''))).size, 3)
  assert.equal(new Set([24, 25, 26].map((tick) => fabio(tick).join(''))).size, 3)
  for (const tick of [24, 25, 26]) assert.equal(fabio(tick)[15].slice(-4), 'w  w')
  assert.deepEqual(fabio(0), fabio(cycle))
  assert.notDeepEqual(fabio(0), fabio(0, 2))
  for (let i = 0; i < cycle; i++) {
    for (let tab = 1; tab <= 5; tab++) {
      const frame = fabio(i, tab)
      assert.equal(frame.length, 16)
      assert.ok(
        frame.every((row) => row.length === 16 && [...row].every((c) => c === ' ' || palette[c])),
      )
      assert.deepEqual(
        fabio(i + cycle / 2, tab),
        frame.map((row) => [...row].reverse().join('')),
      )
    }
    for (let width = 16; width <= 36; width++) {
      const offset = spritePosition(i, width)
      assert.ok(offset >= 0 && offset + spriteWidth <= width)
      assert.equal(offset + spritePosition(i + cycle / 2, width), width - spriteWidth)
    }
    for (const full of [true, false]) {
      const screen = mascotFrame(i, 1, false, 2, full)
      assert.equal(screen.length, full ? 8 : 6)
      assert.ok(screen.every((line) => plain(line).length === 16 && !line.includes('undefined')))
    }
  }
})

test('A tela guiada atualiza o painel, não ecoa a SPEC e só aceita a tecla da etapa atual', async () => {
  const input = {
    id: '01',
    existente: false,
    spec: 'CONTEUDO_PRIVADO',
    origem: { tipo: 'SPEC', fonte: 'spec.md' },
  }
  let buffer = '',
    phase = 0
  const sent = [],
    keys = ['A', '2', '\x1b[C', '4', '1', 'G', '2', '']
  const output = {
    isTTY: true,
    columns: 102,
    rows: 31,
    write(s) {
      buffer += s
    },
  }
  const report = (stage, message, extra, print = true) => sent.push({ stage, message, extra, print })
  const guide = createGuide(
    'Aurora',
    report,
    async (draw) => {
      const frame = draw()
      assert.doesNotMatch(frame, /CONTEUDO_PRIVADO/)
      if (phase === 1) assert.match(plain(frame), /High risk on T01/)
      buffer += frame
      return keys.shift() ?? assert.fail('Unexpected prompt')
    },
    defaults,
    output,
    { ...env, FACTORY_MOTION: '0' },
  )
  await guideSetup(
    {
      ...guide,
      notify: report,
      inspect: () => summary,
      plan: async () => {
        phase++
        return {
          tarefas: [{ id: 'T01', titulo: 'Exemplo', risco: 'alto', depende: [] }],
          ondas: [['T01']],
          manualReview: false,
        }
      },
      attach: assert.fail,
      implement: assert.fail,
    },
    input,
  )
  assert.equal(phase, 1)
  assert.ok(sent.some((e) => e.stage === 'PRIVACIDADE' && !e.print))
  assert.ok(sent.some((e) => e.extra?.preparation.step === 'review'))
  assert.doesNotMatch(JSON.stringify(sent), /CONTEUDO_PRIVADO/)
  assert.equal(sent.at(-1).extra.preparation.step, 'saved')
  assert.equal(buffer.split('\x1b[?1049h').length, buffer.split('\x1b[?1049l').length)
  assert.equal(
    createGuide('', report, assert.fail, defaults, output, { FACTORY_VIEW: 'log' }),
    undefined,
  )
})

test('Fábio atualiza só a área reservada, para ao sair e não escreve após a decisão', async () => {
  const writes = []
  const output = {
    isTTY: true,
    columns: 100,
    rows: 32,
    write(s) {
      writes.push(s)
    },
  }
  const guide = createGuide(
    'Aurora',
    () => {},
    async (draw) => {
      assert.match(draw(), /Fábio/)
      await wait(240)
      assert.ok(writes.length)
      assert.ok(
        writes.every((s) => s.startsWith('\x1b7') && s.endsWith('\x1b8') && !s.includes('Autorizar')),
      )
      return ''
    },
    { ...defaults, language: 'pt-BR' },
    output,
    env,
  )
  await guide.ask('', choice)
  const count = writes.length
  await wait(210)
  assert.equal(writes.length, count)
  assert.ok(writes.at(-1).includes('\x1b[?1049l'))
})

test('Fábio entra na fábrica, a porta fecha e a marca fica inteira', () => {
  const atDoor = arrival(0.6)
  assert.equal(atDoor.door, 1)
  assert.ok(atDoor.visible)
  assert.equal(atDoor.smoke, 0)
  const logo = renderFrame(1, 38)
  const end = renderFrame(1, 38, 'enter')
  assert.equal(end.length, logo.length)
  assert.equal(arrival(1).door, 0)
  assert.equal(arrival(1).visible, false)
  for (let i = 0; i < 19; i++) assert.equal(plain(end[i]).slice(-38), plain(logo[i]))
  const still = renderFrame(0.5, 38, 'still')
  assert.ok(still.slice(11, 19).every((line, i) => line.endsWith(mascotFrame(0, 1, true, 2, true)[i])))
  const frames = Array.from({ length: 73 }, (_, i) => renderFrame(i / 72, 38, 'enter'))
  assert.ok(frames.some((f) => f.join('').includes('▄')))
  assert.ok(frames.every((f) => !f.join('').includes('[39;48;2;')))
  assert.equal(
    Array.from({ length: 145 }, (_, i) => arrival(i / 145).spark).filter(
      (spark, i, seen) => spark && !seen[i - 1],
    ).length,
    2,
  )
  assert.ok(frames.every((f) => f.every((row) => plain(row).length <= 63 && !row.includes('undefined'))))
  assert.ok(frames[4].join('').includes('255;174;100'))
  assert.ok(!end.join('').includes('255;174;100'))
})

test('A entrada cabe em 80 colunas e respeita a preferência de ocultar o Fábio', async () => {
  for (const companion of [true, false]) {
    const input = Object.assign(new EventEmitter(), {
      isTTY: true,
      setRawMode() {},
      resume() {},
      pause() {},
    })
    let log = ''
    const output = Object.assign(new EventEmitter(), {
      isTTY: true,
      columns: 80,
      rows: 31,
      write(s) {
        log += s
      },
    })
    const play = playSplash({
      entrada: input,
      saida: output,
      env: { COLORTERM: 'truecolor' },
      companion,
    })
    input.emit('data', Buffer.from(' '))
    assert.equal(await play, true)
    assert.equal(log.includes('255;174;100'), companion)
    for (const match of log.matchAll(/\x1b\[(\d+);(\d+)H((?:\x1b\[[\d;]+m|[^\x1b])*)/gu)) {
      assert.ok(Number(match[1]) <= output.rows)
      assert.ok(Number(match[2]) + plain(match[3]).length - 1 <= output.columns)
    }
  }
})

test('Abertura compacta ocorre em cada início. A tecla de pular não segue para o menu', async () => {
  const input = Object.assign(new EventEmitter(), {
    isTTY: true,
    isRaw: false,
    setRawMode(b) {
      this.isRaw = b
    },
    resume() {},
    pause() {},
  })
  let log = ''
  const output = Object.assign(new EventEmitter(), {
    isTTY: true,
    columns: 40,
    rows: 14,
    write(s) {
      log += s
    },
  })
  for (let i = 0; i < 2; i++) {
    const play = playSplash({ entrada: input, saida: output, env: { TERM: 'xterm' } })
    input.emit('data', Buffer.from('G'))
    assert.equal(await play, true)
    assert.ok(!input.isRaw)
    assert.equal(input.listenerCount('data'), 0)
  }
  assert.equal(log.split('Agentic Software Factory').length, 3)
  assert.ok(!log.includes('38;2;'))
})

test('Planning destination and the publishing notice stay on separate lines in PTY and ConPTY', () => {
  const destination = 'Nesta máquina · Sem modelo · Configure em K'
  for (const columns of [94, 112]) {
    const frame = renderChoice(
      { ...choice, destination, codex: false },
      'Aurora',
      [],
      1,
      0,
      { isTTY: true, columns, rows: 48 },
      { NO_COLOR: '1' },
      { ...defaults, language: 'pt-BR' },
    )
    const lines = plain(frame.text)
      .split(/\r?\n/)
      .map((s) => s.trim())
    assert.ok(lines.some((x) => x.includes('CI a confirmar')))
    assert.ok(lines.some((x) => x.includes('Sem publicação no GitHub')))
    assert.ok(lines.includes(destination))
  }
})
