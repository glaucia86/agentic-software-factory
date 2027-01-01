import { mkdirSync, copyFileSync, writeFileSync, existsSync, readdirSync, lstatSync } from 'node:fs'
import { join } from 'node:path'
import { factorySkyline, symbolOf as icon } from '../src/ui/workspace.mts'
import { candidate } from './candidate.mjs'
import { chapters } from './chapters.mjs'
import { playground } from './playground.mjs'
import { productNavigation } from './navigation.mjs'
import { demo } from './demo.mjs'
import { product, spriteSheet } from './product.mjs'
const base = import.meta.dirname
const dest = join(base, '..', 'dist', 'handbook')
const assets = {
  'style.css': 'style.css',
  'app.js': 'app.js',
  'product.css': 'product.css',
  'factory-dusk.webp': 'factory-dusk.webp',
  'assembly.webp': 'assembly.webp',
  'tour.js': 'tour.js',
  'playground.css': 'playground.css',
  'playground.js': 'playground.js',
  'tour.css': 'tour.css',
  ...Object.fromEntries(
    [
      'ATTRIBUTION.md',
      'codex.svg',
      'opencode.svg',
      'claude.svg',
      'github-copilot.svg',
      'grok-build.svg',
      'devin.svg',
      'antigravity.svg',
      'linux.svg',
      'windows.svg',
      'macos.svg',
    ].map((name) => [name, 'brands/' + name]),
  ),
  'logo.png': '../docs/vidro-grafite.png',
  'inter.woff2': '../src/ui/fonts/inter-latin.woff2',
  'Inter-LICENSE.txt': '../src/ui/fonts/Inter-LICENSE',
  'review-en.png': '../docs/dashboard-en.png',
  'review-pt.png': '../docs/painel-escuro.png',
}
const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const pages = new Map([
  ['.nojekyll', ''],
  ['fabio.svg', spriteSheet()],
  ['walk.svg', spriteSheet(true)],
])
for (const pt of [false, true]) {
  const t = (en, br) => (pt ? br : en)
  const all = chapters(pt)
  const file = (key, br = pt) => key + (br ? '.pt-BR' : '') + '.html'
  const labTitle = t('Playground · Build a task list', 'Playground · Crie uma lista de tarefas')
  const search =
    `<a href="${file('playground')}" data-body="${t('run agent test task list context handoff', 'executar agente teste lista tarefas contexto retomada')}">${labTitle}</a>` +
    all
      .flatMap(([id, , name, page, lead, parts]) => [
        `<a href="${file(id)}" data-body="${escape(name + ' ' + lead)}">${page}</a>`,
        ...parts.map(
          ([head, body, extra = ''], n) =>
            `<a href="${file(id)}#part-${n + 1}" data-body="${escape(extra.startsWith('code:') ? body + ' ' + extra.slice(5) : body)}"><small>${name}</small>${head}</a>`,
        ),
      ])
      .join('')

  const page = (key, label, body) => {
    const home = key === 'index'
    const productPage = home || key === 'playground'
    const nav = productPage && productNavigation(t, file, home)
    const feature = home ? 'tour' : 'playground'
    const styles = productPage
      ? `<link rel="stylesheet" href="product.css"><link rel="stylesheet" href="tour.css">${home ? '' : '<link rel="stylesheet" href="playground.css">'}<script defer src="${feature}.js"></script>`
      : ''
    return `<!doctype html>
<html lang="${pt ? 'pt-BR' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; font-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'${home ? `; frame-src 'self'` : ''}">
<title>${escape(label)} · Agentic Software Factory</title><link rel="icon" href="logo.png"><link rel="stylesheet" href="style.css">${styles}<script defer src="app.js"></script></head>
<body class="${productPage ? 'product' : 'guide'}"><a href="#content" class="skip">${t('Skip to content', 'Pular para o conteúdo')}</a>
<header><div class="top">
<button id="menu" aria-label="Menu" aria-controls="${productPage ? 'sections' : 'chapters'}" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg></button>
<a class="brand" href="${file('index')}"><img src="logo.png" alt="" width="32" height="32">Agentic Software Factory${productPage ? '' : `<span>${t('Docs', 'Guias')}</span>`}</a>
${nav ? nav.header : ''}
<button id="open" aria-label="${t('Search', 'Pesquisar')}">${icon('search')}<span>${t('Search docs', 'Buscar nos guias')}</span><kbd>Ctrl K</kbd></button>
<a class="switch" href="${file(key, !pt)}" lang="${pt ? 'en' : 'pt-BR'}">${pt ? 'EN' : 'PT-BR'}</a>
<button id="theme" aria-label="${t('Change theme', 'Mudar tema')}" title="${t('Change theme', 'Mudar tema')}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/></svg></button>
</div></header>
${body}
${nav ? nav.footer : ''}
<dialog aria-label="${t('Search the guide', 'Buscar no guia')}"><div class="bar">${icon('search')}<input type="search" id="find" autocomplete="off" aria-label="${t('Search', 'Busca')}" placeholder="${t('Search topics and instructions', 'Buscar tópicos e instruções')}"><button id="close" aria-label="${t('Close', 'Fechar')}">${icon('cross')}</button></div><div id="results">${search}</div><p id="empty" role="status" hidden>${t('No matching topics. Try another term.', 'Nenhum tópico encontrado. Tente outro termo.')}</p></dialog>
</body></html>\n`
  }
  pages.set(
    file('index'),
    page(
      'index',
      t('Manage coding agents and verify delivery', 'Coordene agentes e comprove cada entrega'),
      product(t, file),
    ),
  )
  pages.set(file('playground'), page('playground', labTitle, playground(t, file)))
  pages.set(file('demo'), demo(pt))
  const steps = [
    [
      t('Reproduce', 'Reproduzir'),
      t('Both tasks are visible', 'As duas tarefas aparecem'),
      t(
        'Mark one task as done. Select Pending. The completed task should disappear, but both tasks stay visible.',
        'Conclua uma tarefa e selecione Pendentes. A tarefa concluída deveria sumir da tela, mas as duas continuam visíveis.',
      ),
    ],
    [
      t('Fix', 'Corrigir'),
      t('Only the pending task is visible', 'Só a tarefa pendente aparece'),
      t(
        'Filter the view and keep both tasks in the list. Select All to show both again.',
        'Filtre o que aparece na tela e mantenha as duas tarefas na lista. Selecione Todas para vê-las de novo.',
      ),
    ],
    [
      t('Verify', 'Comprovar'),
      t('Both checks passed', 'Os dois testes passaram'),
      t(
        'Check the delivered version. Pending shows one task. All shows both.',
        'Confira a versão entregue. Pendentes mostra uma tarefa. Todas mostra as duas.',
      ),
    ],
  ]
  const walk = `<div class="walk"><div class="steps">${steps.map(([label], i) => `<button data-step="${i}" aria-pressed="${!i}"><span>0${i + 1}</span> ${label}</button>`).join('')}</div><div aria-live="polite">${steps.map(([, title, caption], i) => `<div class="result" ${i ? 'hidden' : ''}><strong>${title}</strong><span>${caption}</span></div>`).join('')}</div></div>`
  for (const [i, [key, , label, title, intro, sections]] of all.entries()) {
    const group = (n) =>
      n < 2
        ? t('Start here', 'Primeiros passos')
        : n < 7
          ? t('Working with Factory', 'Usando a Factory')
          : n < 9
            ? t('Operations', 'Operação')
            : n < 11
              ? t('Reference', 'Referência')
              : t('Evaluation', 'Avaliação')
    const card = (item, prompt, svg) =>
      `<a class="pager" href="${file(item[0])}"><span>${prompt}<b>${item[2]}</b></span>${icon(svg)}</a>`
    const block = (info = '') =>
      info === 'walk'
        ? walk
        : info === 'image'
          ? `<a href="review-${pt ? 'pt' : 'en'}.png"><img class="report" alt="${t('Sample review in the dashboard', 'Revisão de exemplo no painel')}" src="review-${pt ? 'pt' : 'en'}.png"></a>`
          : info.startsWith('code:')
            ? `<div class="code"><pre><code>${escape(info.slice(5))}</code></pre><button class="copy" title="${t('Copy', 'Copiar')}" aria-label="${t('Copy', 'Copiar')}">${icon('copy')}</button></div>`
            : ''
    const links = all
      .map(
        ([id, svg, name], n) =>
          `${[0, 2, 7, 9, 11].includes(n) ? `<p>${group(n)}</p>` : ''}<a href="${file(id)}" ${id === key ? 'aria-current="page"' : ''}>${icon(svg)}${name}</a>`,
      )
      .join('')
    const heading =
      key === 'docs'
        ? `<div class="hero">${factorySkyline()}<div><small>${t('PRODUCT GUIDE', 'GUIA DO PRODUTO')} &nbsp; / &nbsp; ${candidate(t)}</small>
 <h1>${t('How the Factory<br>works.', 'Como a Factory<br>funciona.')}</h1>
 <a class="start" href="${file('install')}">${t('Get started', 'Começar')} ${icon('next')}</a></div></div>`
        : `<div class="crumb">${group(i)} ${icon('next')} ${label}</div><h1>${title}</h1>`
    pages.set(
      file(key),
      page(
        key,
        label,
        `<div class="layout"><nav id="chapters">${links}<div class="version"><i></i> ${candidate(t)}</div></nav>
<main id="content">${heading}<p class="intro">${intro}</p>
${sections.map(([h, b, extra], n) => `<section id="part-${n + 1}"><h2><a href="#part-${n + 1}">${h}</a></h2><p>${b}</p>${block(extra)}</section>`).join('')}
<footer>${i ? card(all[i - 1], t('Previous', 'Anterior'), 'back') : ''}${i < all.length - 1 ? card(all[i + 1], t('Next', 'Próximo'), 'next') : card(all[0], t('Back to', 'Voltar para'), 'overview')}</footer></main>
<aside><p>${t('On this page', 'Nesta página')}</p>${sections.map(([h], n) => `<a href="#part-${n + 1}">${h}</a>`).join('')}<a href="#content" class="toplink">${icon('up')}${t('Back to top', 'Início da página')}</a></aside></div>
`,
      ),
    )
  }
}
const allow = new Set([...pages.keys(), ...Object.keys(assets)])
if (
  existsSync(dest) &&
  (lstatSync(dest).isSymbolicLink() ||
    readdirSync(dest).some(
      (f) => !allow.has(f) || !lstatSync(join(dest, f)).isFile() || lstatSync(join(dest, f)).nlink !== 1,
    ))
)
  throw Error('Use an empty output directory.')
mkdirSync(dest, { recursive: true })
for (const [name, src] of Object.entries(assets)) {
  const origin = join(base, src)
  if (!lstatSync(origin).isFile()) throw Error('Invalid asset')
  copyFileSync(origin, join(dest, name))
}
for (const [name, html] of pages) writeFileSync(join(dest, name), html)
console.log(`${pages.size - 3} pages · ${dest}`)
