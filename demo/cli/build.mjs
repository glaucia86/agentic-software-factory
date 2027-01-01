import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const load = (p) => import(pathToFileURL(process.cwd() + '/motor/lib/' + p + '.mjs').href)
// Generate both languages from native setup screens and the same animation frames. No project is opened.
const { guideSetup } = await load('doctor/setup')
const { renderChoice } = await load('doctor/guide-view')
const { preparationReport } = await load('project-context')
const root = import.meta.dirname
const input = {
  id: '01',
  spec: '# Exemplo',
  existente: false,
  origem: { tipo: 'SPEC', fonte: 'spec.md', branch: 'feat/busca' },
}
const summary = preparationReport(
  {
    stacks: ['Python'],
    guias: [{ arquivo: 'AGENTS.md', links: 1, verified: 1, unchecked: 0, missing: 0 }],
    indicios: ['RAG'],
    tests: true,
    ci: false,
  },
  [{ nomes: ['to-tickets', 'tdd', 'handoff'] }],
)
const tasks = [
  {
    id: 'T01',
    titulo: 'Exibir as fontes da resposta',
    provas: [{ criterio: 'RAG cita os documentos certos' }],
    arquivos: ['fontes.py'],
    depende: [],
  },
  {
    id: 'T02',
    titulo: 'Avisar quando não houver evidência',
    provas: [{ criterio: 'A busca vazia não gera respostas inventadas' }],
    arquivos: ['busca.py'],
    depende: [],
  },
  {
    id: 'T03',
    titulo: 'Isolar as consultas de cada usuário',
    provas: [{ criterio: 'recusa' }, { criterio: 'acesso' }],
    arquivos: ['usuarios.py', 'dados.py'],
    risco: 'alto',
    depende: ['T01', 'T02'],
  },
]
const events = [],
  choices = {},
  history = {}
const notify = (stage, message) =>
  events.push({
    time: '02:46:' + String(Math.floor(events.length / 3) + 1).padStart(2, '0'),
    stage,
    message,
  })
await guideSetup(
  {
    inspect: () => summary,
    attach: async () => input,
    plan: async () => ({
      tarefas: tasks,
      ondas: [['T01', 'T02'], ['T03']],
      manualReview: false,
      planVersion: 'demo',
      planningMethod: 'requested',
      scopedGuides: { T01: '1 guia no escopo', T02: '1 guia no escopo', T03: '2 guias no escopo' },
    }),
    ask: async (_, choice) => {
      const { key } = choice
      choices[key] = choice
      history[key] = events.slice()
      return key === 'A' ? '' : 'G'
    },
    notify,
    implement: async () => {},
  },
  input,
)
let lang = 'pt-BR'
const sampleNames = {
  'Exibir as fontes da resposta': 'Show the sources for each answer',
  'Avisar quando não houver evidência': 'Flag missing evidence',
  'Isolar as consultas de cada usuário': 'Keep each user’s queries separate',
}
function localizeSample(text) {
  for (const [pt, en] of Object.entries(sampleNames)) text = text.replaceAll(pt, en)
  return text
}
const pick = (choice) =>
  lang === 'pt-BR' ? choice : { ...choice, titles: choice.titles?.map(localizeSample) }
const draw = (k, tab, page, columns, rows, theme = 'dark', hints = true) =>
  renderChoice(
    pick(choices[k]),
    'Aurora',
    lang === 'pt-BR'
      ? history[k]
      : history[k].map((e) => ({ ...e, message: localizeSample(e.message) })),
    tab,
    page,
    { isTTY: true, columns, rows },
    {
      COLORTERM: 'truecolor',
      ...(theme === 'light' ? { COLORFGBG: '0;15' } : theme === 'mono' ? { NO_COLOR: '1' } : {}),
    },
    { hints, companion: true, language: lang, theme: 'auto', emphasis: 'bold', compact: true },
  )
const output = 'dist'
fs.mkdirSync(output, { recursive: true })
const file = output + '/Factory-CLI.html'
const data = {}
for (lang of ['pt-BR', 'en'])
  for (const hints of [true, false])
    for (const columns of [38, 60, 80, 100])
      for (const theme of ['dark', 'light']) {
        const rows = columns === 100 ? 31 : columns === 80 ? 25 : 20
        const result = (data[(lang === 'en' ? 'en' : '') + columns + theme + hints] = {})
        for (const key of ['G', 'A'])
          for (let tab = 1; tab <= 5; tab++) {
            const first = draw(key, tab, 0, columns, rows, theme, hints)
            result[key + tab] = Array.from(
              { length: first.pages },
              (_, i) => draw(key, tab, i, columns, rows, theme, hints).text,
            )
          }
      }
const template = fs.readFileSync(root + '/cli-template.html', 'utf8')
const favicon = 'data:image/png;base64,' + fs.readFileSync('docs/vidro-grafite.png').toString('base64')
const { fabio, cycle, palette, spritePosition } = await load('doctor/companion')
const sprites = {
  palette,
  pos: Array.from({ length: cycle }, (_, t) => spritePosition(t, 42) - (t < 40 ? 4 : 0)),
}
for (const stage of ['A', 'G'])
  for (let tab = 1; tab <= 5; tab++)
    sprites[stage + tab] = Array.from({ length: cycle }, (_, t) => fabio(t, tab, stage === 'A' ? 3 : 2))
const { arrival, arrivalDuration } = await load('doctor/splash')
sprites.steps = Array.from({ length: 146 }, (_, i) => arrival(i / 145))
sprites.duration = arrivalDuration
const { actions, afkPixels } = await load('doctor/afk-art')
sprites.afk = Object.fromEntries(
  actions.map((k) => [k, Array.from({ length: 80 }, (_, i) => afkPixels(k, i))]),
)
const portrait = 'data:image/png;base64,' + fs.readFileSync('docs/fabio.png').toString('base64')
const { themes } = await load('doctor/themes')
const families = ['JetBrains Mono', 'Fira Code', 'IBM Plex Mono']
const fpath = (name) => root + '/fonts/' + name.toLowerCase().replaceAll(' ', '-')
const faces = families
  .map((name) =>
    [400, 700]
      .map(
        (w) =>
          '@font-face{font-family:"' +
          name +
          '";font-weight:' +
          w +
          ';font-style:normal;font-display:swap;src:url(data:font/woff2;base64,' +
          fs
            .readFileSync(
              fpath(name) +
                '/files/' +
                name.toLowerCase().replaceAll(' ', '-') +
                '-latin-' +
                w +
                '-normal.woff2',
            )
            .toString('base64') +
          ') format("woff2")}',
      )
      .join('\n'),
  )
  .join('\n')
const license = families
  .map((name) => name + '\n' + fs.readFileSync(fpath(name) + '/LICENSE', 'utf8'))
  .join('\n')
const html = template
  .replace('THEME_DATA', JSON.stringify(themes))
  .replace('/*FACES*/', () => faces)
  .replace('FONT_LICENSES', () => license)
  .replace('ART_DATA', JSON.stringify(sprites))
  .replace('PORTRAIT_PNG', portrait)
  .replaceAll('ICON_LOGO', favicon)
  .replace('FULL_DATA', JSON.stringify(data).replaceAll('<', '\\u003C'))
fs.writeFileSync(file, html)
console.log('Offline CLI preview written to ' + file)
