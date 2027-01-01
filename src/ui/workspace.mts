// Display-only workspace. A command can only select an existing view or card.
const glyphs = {
  pipeline:
    'M6 5h5a3 3 0 0 1 3 3v8a3 3 0 0 0 3 3h1M3 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12h6',
  tool: 'M14 4a5 5 0 0 0-3 7L3 19l2 2 8-8a5 5 0 0 0 7-6l-4 3-3-3 3-4Z',
  activity: 'M2 12h5l3-8 4 16 3-8h5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6',
  right: 'M3 4h18v16H3zM14 4v16',
  bottom: 'M3 4h18v16H3zM3 13h18',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  reduce: 'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
  terminal: 'm4 6 6 6-6 6m9 0h7',
  board: 'M3 4h4v16H3zM10 4h4v9h-4zM17 4h4v13h-4z',
  overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  back: 'm14 6-6 6 6 6',
  next: 'm10 6 6 6-6 6',
  down: 'm6 10 6 6 6-6',
  up: 'm6 14 6-6 6 6',
  play: 'M7 4v16l13-8Z',
  pause: 'M8 5v14M16 5v14',
  cross: 'm6 6 12 12m0-12L6 18',
  commit: 'M2 12h5m10 0h5M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
  layers: 'm3 7 9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5',
  order: 'M5 4h14v16H5zM9 9h6m-6 5h6',
  filter: 'M3 6h18M6 12h12m-9 6h6',
  gather: 'M3 6h4l6 6h8m-4-4 4 4-4 4M3 18h4l6-6',
  agent: 'M3 7h18v12H3zM12 7V3M8 12v2m8-2v2M1 11v4m22-4v4',
  branch: 'M6 3v12m0 0a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0 0c9 0 12-2 12-6m0 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  check: 'm5 12 4 4L19 6',
  history: 'M3 11a9 9 0 1 1 2 7M3 4v7h6m3-4v5l3 2',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  clarity: 'M12 2 9 9l-7 3 7 3 3 7 3-7 7-3-7-3ZM19 2v4m-2-2h4',
  shield: 'M12 2 3 6v5q1 8 9 11 8-3 9-11V6ZM8 12l3 3 5-6',
  verify: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M8 12l3 3 5-6',
}
export function symbolOf(name: keyof typeof glyphs) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${glyphs[name]}"/></svg>`
}

// A measured zero and a missing sample are distinct, including at the two thresholds.
export function contextArc(percent: number | null) {
  const value = percent != null && Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : null
  const marks = Array.from({ length: 61 }, (_, i) => {
    const boundary = i === 36 || i === 39
    const color =
      i === 36 ? 'handoff' : i === 39 ? 'switch' : value !== null && i < value * 0.6 ? 'used' : ''
    return `<path transform="rotate(${(i - 30) * 3} 104 99)" class="${color}" d="M104 ${boundary ? 1 : 7}V${boundary ? 25 : 19}"/>`
  })
  const needle =
    value === null
      ? ''
      : `<circle r="3.8" cx="104" cy="13" transform="rotate(${(value - 50) * 1.8} 104 99)"/>`
  return `<svg class="dial" viewBox="0 0 208 104" aria-hidden="true">${marks.join('')}${needle}</svg>`
}

type Point = [string, string, string]
type Encode = (s: string) => string

// Connect an exact candidate to four independent reviews and their aggregate outcome.
export function reviewCircuit(left: Point, rows: Point[], right: Point, live: boolean, escape: Encode) {
  const icon = (x: number, y: number, name: keyof typeof glyphs) =>
    `<g transform="translate(${x} ${y})"><rect class="badge" width="34" height="34" rx="9"/><path class="role-icon" transform="translate(6 6) scale(.915)" d="${glyphs[name]}"/></g>`
  const labels = (x: number, y: number, [name, info]: Point) =>
    `<text x="${x}" y="${y}">${escape(name)}</text><text class="detail" x="${x}" y="${y + 20}">${escape(info)}</text>`
  const block = (x: number, point: Point, name: keyof typeof glyphs) =>
    `<g transform="translate(${x} 99)" class="endpoint ${point[2]}"><rect width="160" height="112" rx="14"/>${icon(63, 13, name)}${labels(80, 72, point)}</g>`
  const symbols = ['verify', 'code', 'shield', 'clarity'] as const
  let wires = '',
    nodes = ''
  for (const [i, row] of rows.entries()) {
    const y = 41 + 76 * i,
      state = row[2],
      tone = state === 'passed' ? 'ok' : state === 'pending' ? 'correction' : 'off'
    const edge = state === 'now' && live ? 'live' : tone
    const slot = 125 + 20 * i
    wires += `<path class="wire ${edge}" d="M167 ${slot} C226 ${slot},206 ${y},268 ${y}"/><path class="wire ${tone}" d="M532 ${y} C594 ${y},574 ${slot},633 ${slot}"/>`
    const status =
      state === 'passed'
        ? 'm-4 0 3 3 5-6'
        : state === 'pending'
          ? 'M0 -4v5m0 3v.1'
          : state === 'now'
            ? 'M-2 -4 4 0-2 4Z'
            : 'M0 -4V0L3 2'
    nodes += `<g class="role-node ${state}" transform="translate(268 ${y - 30})"><rect width="264" height="60" rx="12"/>${icon(13, 13, symbols[i])}${labels(59, 25, row)}<g class="role-result" transform="translate(239 30)"><circle r="9"/><path d="${status}"/></g></g>`
    for (const [x, cy] of [
      [167, slot],
      [268, y],
      [532, y],
      [633, slot],
    ])
      nodes += `<circle class="socket ${state}" cx="${x}" cy="${cy}" r="3.2"/>`
  }
  return `<g class="network">${wires}${block(7, left, 'commit')}${block(633, right, 'gather')}${nodes}</g>`
}

export function taskName(id: string, original: string, isDemo: boolean) {
  // Names are fictional and used only for the offline walkthrough.
  const sample: Record<string, string> = {
    T04: 'Catálogo de produtos',
    T05: 'Busca de produtos',
    T07: 'Resumo do pedido',
    T08: 'Cupons de desconto',
    T09: 'Endereço de entrega',
    T10: 'Cálculo de frete',
    T11: 'Opções de pagamento',
    T12: 'Confirmação de pedido',
    T13: 'Histórico de compras',
    T14: 'Rastreamento',
    T15: 'Estoque disponível',
    T16: 'Lista de favoritos',
    T17: 'Perfil do cliente',
    T18: 'Alertas de estoque',
    T19: 'Devoluções',
    T20: 'Avaliações',
    T21: 'Recompensas',
    T22: 'Relatório de vendas',
  }
  return isDemo && original === 'Cartão ' + id && Object.hasOwn(sample, id) ? sample[id] : original
}

export function workspaceTools() {
  return `<button class="jump" id="jump" aria-label="Buscar tarefa ou comando" title="Buscar tarefa ou comando">${symbolOf('search')}<span>Buscar</span><kbd>Ctrl K</kbd></button><button class="toggle-console" id="studioButton" aria-label="Ateliê de instruções" title="Ateliê de instruções" aria-haspopup="dialog">${symbolOf('layers')}<span>Ateliê</span></button><button class="toggle-console" id="privacyButton" aria-label="Conexões e privacidade" title="Conexões e privacidade" aria-haspopup="dialog">${symbolOf('shield')}</button><button class="toggle-console" id="openConsole" aria-label="Terminal" title="Terminal" aria-controls="dock">${symbolOf('terminal')}</button>`
}
export function runNavigation(open: boolean, pipeline: boolean, total: number) {
  return `<nav class="run-tabs" aria-label="Visualização da sprint">
    <button data-view="kanban" aria-label="Kanban" aria-pressed="${open}">${symbolOf('board')}Kanban <small>${total}</small></button>
    <button data-view="pipeline" aria-pressed="${pipeline}">${symbolOf('pipeline')}Pipeline</button>
    <button data-view="overview" aria-pressed="${!open && !pipeline}">${symbolOf('overview')}<span>Visão geral</span></button>
    <span class="moves" id="moves" role="status" hidden></span>
  </nav>`
}

export type ViewLink = { title: string; hint: string; run: () => void }
export function matchingLinks(links: ViewLink[], query: string) {
  const key = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .trim()
      .toLowerCase()
  return links.filter((x) => key(x.title + ' ' + x.hint).includes(key(query)))
}
export function chooseView(text: string) {
  const value = text.trim().toLowerCase()
  if (/^\/(?:task|tarefa) t\d{2,3}$/.test(value)) return value.split(' ')[1].toUpperCase()
  const commands: Record<string, string> = {
    '/code': 'code',
    '/codigo': 'code',
    '/checks': 'prove',
    '/provas': 'prove',
    '/reviews': 'review',
    '/revisoes': 'review',
    '/kanban': 'kanban',
    '/pipeline': 'pipeline',
    '/context': 'context',
    '/contexto': 'context',
    '/studio': 'studio',
    '/atelie': 'studio',
    '/team': 'team',
    '/equipe': 'team',
    '/mcp': 'mcp',
    '/fabio': 'fabio',
    '/proofs': 'prove',
    '/status': 'overview',
    '/connections': 'connections',
    '/conexoes': 'connections',
    '/privacidade': 'connections',
    '/help': 'help',
    '/ajuda': 'help',
    '/run': 'overview',
    '/visao': 'overview',
  }
  return Object.hasOwn(commands, value) ? commands[value] : ''
}

type WorkspaceActions = {
  navigate: (id: string) => boolean
  escape: Encode
  demo: boolean
  tr: (s: string) => string
}
export function mountWorkspace({ navigate, escape, tr, demo }: WorkspaceActions) {
  if (typeof document === 'undefined' || !document.body || !document.createElement) return
  const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const body = document.body
  const root = document.documentElement
  const nav = document.querySelector('.topnav')!
  const scenes = get<HTMLSelectElement>('scene')
  nav.insertAdjacentHTML('beforebegin', workspaceTools())
  const control = (id: string, icon: keyof typeof glyphs, title: string) =>
    `<button type="button" class="small-icon" id="${id}" aria-label="${title}" title="${title}">${symbolOf(icon)}</button>`
  if (demo) {
    scenes.insertAdjacentHTML('beforebegin', control('prevScene', 'back', 'Cena anterior'))
    scenes.insertAdjacentHTML('afterend', control('nextScene', 'next', 'Próxima cena'))
    const step = (n: number) => {
      scenes.selectedIndex = (scenes.selectedIndex + scenes.options.length + n) % scenes.options.length
      scenes.dispatchEvent(new Event('change'))
    }
    get('prevScene').onclick = () => step(-1)
    get('nextScene').onclick = () => step(1)
  }
  body.insertAdjacentHTML(
    'beforeend',
    `
  <dialog id="palette" aria-label="Buscar tarefa ou comando">
    <div class="find-row">${symbolOf('search')}<input id="query" type="search" autocomplete="off" aria-label="Buscar tarefa ou comando">${control('closeSearch', 'cross', 'Fechar')}</div>
    <div id="results"></div>
    <div class="palette-hints"><kbd>↑ ↓</kbd> Navegar <kbd>Enter</kbd> Abrir <kbd>Esc</kbd> Fechar</div>
  </dialog>
  <section id="dock" aria-label="Terminal" hidden>
   <div class="grip" id="grip" tabindex="0" role="separator" aria-label="Redimensionar terminal"></div>
   <div class="dock-tools">
     <button id="factoryLog" aria-pressed="true">${symbolOf('terminal')} Factory CLI</button>
     <button id="projectLog" aria-pressed="false">${symbolOf('code')} Terminal do projeto</button>
     <span class="dock-mode">${demo ? 'Simulação local' : 'Somente leitura'}</span>
     <div class="win-controls"><button class="small-icon" id="petToggle" aria-pressed="true" aria-label="Mostrar o Fábio" title="Mostrar o Fábio">${symbolOf('tool')}</button>${control('dockSide', 'right', 'Mover para a direita')}${control('dockMax', 'expand', 'Ampliar terminal')}${control('dockClose', 'down', 'Recolher terminal')}</div>
   </div>
   <div class="dock-main" id="factoryPane">
     <div id="stream" tabindex="0"></div>
     <div id="walkway" aria-hidden="true"><canvas id="mechanic" width="32" height="16"></canvas></div>
     <div id="suggest" role="listbox" translate="no" hidden></div><form id="command"><span aria-hidden="true">❯</span><input id="cmd" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="suggest" spellcheck="false" autocomplete="off" aria-label="Comando de navegação" maxlength="40"><kbd>↵</kbd></form>
   </div>
   <div id="projectPane" hidden>
     <div class="switch-shell"><button id="powershell" aria-pressed="true">PowerShell</button><button id="bash" aria-pressed="false">Bash</button></div>
     <span>Execute na pasta extraída com o terminal da sua máquina. Aqui você só copia o comando.</span>
     <div class="line-command"><code id="shellCommand"></code>${control('copyCommand', 'copy', 'Copiar comando')}<span id="copyMessage" role="status"></span></div>
   </div>
  </section>`,
  )
  const dock = get('dock'),
    grip = get('grip'),
    consoleButton = get('openConsole')
  const input = get<HTMLInputElement>('cmd'),
    query = get<HTMLInputElement>('query')
  const dialog = get<HTMLDialogElement>('palette'),
    results = get('results')
  const compact = matchMedia('(max-width: 1120px)')
  let open = innerHeight >= 748 && innerWidth >= 1024,
    side = false,
    maximized = false,
    tall = innerHeight >= 880 ? 184 : 154,
    wide = 352,
    project = false
  let links: ViewLink[] = [],
    lastStream = '',
    feedback = '',
    active = 0
  const actionLabel = (id: string, icon: keyof typeof glyphs, label: string) => {
    const b = get(id)
    b.setAttribute('aria-label', tr(label))
    b.title = tr(label)
    b.innerHTML = symbolOf(icon)
  }
  const press = (id: string, v: boolean) => get(id).setAttribute('aria-pressed', String(v))
  function layout() {
    const right = side && !compact.matches
    const limit = Math.floor((right ? innerWidth : innerHeight) * 0.48)
    tall = Math.max(128, Math.min(tall, limit))
    wide = Math.max(300, Math.min(wide, Math.min(540, innerWidth - 800)))
    dock.hidden = !open
    press('openConsole', open)
    consoleButton.setAttribute('aria-expanded', String(open))
    root.dataset.dock = !open ? 'closed' : maximized ? 'max' : right ? 'right' : 'bottom'
    body.style.setProperty('--dock-size', (right ? wide : tall) + 'px')
    get('dockSide').hidden = compact.matches
    grip.hidden = maximized
    grip.setAttribute('aria-orientation', right ? 'vertical' : 'horizontal')
    grip.setAttribute('aria-valuenow', String(right ? wide : tall))
    grip.setAttribute('aria-valuemin', String(right ? 300 : 128))
    grip.setAttribute(
      'aria-valuemax',
      String(right ? Math.min(540, innerWidth - 800) : Math.max(limit, 128)),
    )
    get('app').inert = open && maximized
    actionLabel(
      'dockSide',
      right ? 'bottom' : 'right',
      right ? 'Mover para baixo' : 'Mover para a direita',
    )
    actionLabel(
      'dockMax',
      maximized ? 'reduce' : 'expand',
      maximized ? 'Restaurar tamanho' : 'Ampliar terminal',
    )
    input.placeholder = tr('Navegar com /help, /provas ou /tarefa T07')
    query.placeholder = tr('Buscar tarefa ou comando')
  }
  function toggle(force = !open) {
    open = force
    if (!open) maximized = false
    layout()
    if (open) (project ? get('projectLog') : input).focus({ preventScroll: true })
    else consoleButton.focus({ preventScroll: true })
  }
  const resize = (change: number) => {
    if (side && !compact.matches) wide += change
    else tall += change
    layout()
  }
  let cursor = 0
  const point = (e: PointerEvent) => (side && !compact.matches ? e.clientX : e.clientY)
  grip.onpointerdown = (e) => {
    cursor = point(e)
    grip.setPointerCapture(e.pointerId)
  }
  grip.onpointermove = (e) => {
    if (!grip.hasPointerCapture(e.pointerId)) return
    resize(cursor - point(e))
    cursor = point(e)
  }
  grip.onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    resize(e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? 20 : -20)
  }
  consoleButton.onclick = () => toggle()
  get('dockClose').onclick = () => toggle(false)
  get('dockMax').onclick = () => {
    maximized = !maximized
    layout()
  }
  get('dockSide').onclick = () => {
    side = !side
    maximized = false
    layout()
  }
  const setPane = (shell: boolean) => {
    project = shell
    get('projectPane').hidden = !shell
    get('petToggle').hidden = shell
    get('factoryPane').hidden = shell
    press('factoryLog', !shell)
    press('projectLog', shell)
  }
  get('factoryLog').onclick = () => setPane(false)
  get('projectLog').onclick = () => setPane(true)
  const selectShell = (bash: boolean) => {
    press('powershell', !bash)
    press('bash', bash)
    get('shellCommand').textContent =
      (bash ? 'bash ./factory.sh' : '.\\factory.ps1') + (demo ? ' --demo' : '')
    get('copyMessage').textContent = ''
  }
  selectShell(false)
  get('powershell').onclick = () => selectShell(false)
  get('bash').onclick = () => selectShell(true)
  get('copyCommand').onclick = async () => {
    const source = get('shellCommand')
    try {
      await navigator.clipboard.writeText(source.textContent || '')
      get('copyMessage').textContent = tr('Copiado')
    } catch {
      const range = document.createRange()
      range.selectNodeContents(source)
      const selected = getSelection()
      selected?.removeAllRanges()
      selected?.addRange(range)
      get('copyMessage').textContent = 'Ctrl / ⌘ C'
    }
  }
  function execute(id: string) {
    if (id === 'fabio') {
      get('petToggle').click()
      return true
    }
    if (id === 'terminal') {
      setPane(false)
      toggle(true)
      return true
    }
    if (id === 'shell') {
      setPane(true)
      toggle(true)
      return true
    }
    if (maximized) {
      maximized = false
      layout()
    }
    return navigate(id)
  }
  function refreshStream() {
    const out = get('stream')
    const stick = out.scrollHeight - out.scrollTop - out.clientHeight < 6
    const top = out.scrollTop
    const content =
      lastStream + (feedback ? '<' + 'div class="reply" role="status">' + feedback + '</div>' : '')
    if (out.innerHTML !== content) {
      out.innerHTML = content
      out.scrollTop = stick || feedback ? out.scrollHeight : top
    }
  }
  const suggest = get('suggest')
  body.append(suggest)
  let choice = -1
  const options = () =>
    links.filter((l) => l.hint.startsWith('/') && l.hint.startsWith(input.value.toLowerCase()))
  const hide = () => {
    suggest.hidden = true
    choice = -1
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
  }
  function paintOptions() {
    const found = options()
    if (!input.value.startsWith('/') || !found.length) return hide()
    const rect = input.getBoundingClientRect()
    suggest.style.bottom = Math.max(0, innerHeight - rect.top + 8) + 'px'
    suggest.style.left = Math.max(8, Math.min(rect.left, innerWidth - 380)) + 'px'
    suggest.style.maxHeight = Math.max(56, Math.min(rect.top - 24, 256)) + 'px'
    suggest.innerHTML = found
      .map(
        (l, i) =>
          `<button type="button" tabindex="-1" role="option" id="opt-${i}" aria-selected="${choice === i}" data-option="${i}"><b>${escape(l.hint)}</b>${escape(l.title)}</button>`,
      )
      .join('')
    suggest.hidden = false
    input.setAttribute('aria-expanded', 'true')
    if (choice >= found.length) choice = -1
    if (choice >= 0) {
      input.setAttribute('aria-activedescendant', 'opt-' + choice)
      get('opt-' + choice).scrollIntoView({ block: 'nearest' })
    } else input.removeAttribute('aria-activedescendant')
  }
  input.oninput = () => {
    choice = -1
    paintOptions()
  }
  input.onblur = hide
  input.onfocus = paintOptions
  suggest.onmousedown = (e) => e.preventDefault()
  suggest.onclick = (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-option]')
    if (!b) return
    const option = options()[Number(b.dataset.option)]
    hide()
    input.value = ''
    option?.run()
  }
  input.onkeydown = (e) => {
    if (suggest.hidden) return
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      hide()
      return
    }
    const n = options().length
    if (n && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      choice = e.key === 'ArrowDown' ? (choice + 1) % n : choice <= 0 ? n - 1 : choice - 1
      paintOptions()
    }
    if (e.key === 'Tab' && !e.shiftKey && n) {
      e.preventDefault()
      input.value = options()[Math.max(choice, 0)].hint
      hide()
    }
  }
  get('command').onsubmit = (e) => {
    e.preventDefault()
    const command = chooseView(choice >= 0 ? (options()[choice]?.hint ?? '') : input.value)
    hide()
    feedback =
      command === 'help'
        ? escape(
            links
              .filter((l) => l.hint.startsWith('/'))
              .map((l) => l.hint)
              .join(' · '),
          )
        : command && execute(command)
          ? ''
          : 'Comando indisponível. Use /help para navegar.'
    input.value = ''
    refreshStream()
  }
  function paintResults() {
    const filtered = matchingLinks(links, query.value)
    active = Math.max(0, Math.min(active, filtered.length - 1))
    results.innerHTML =
      filtered
        .map(
          ({ title, hint }, i) =>
            `<button data-link="${i}" class="${i === active ? 'chosen' : ''}" type="button"><span translate="no">${escape(title)}</span><small>${escape(hint)}</small></button>`,
        )
        .join('') || '<p>Sem resultados</p>'
    results.querySelector('.chosen')?.scrollIntoView({ block: 'nearest' })
  }
  const invoke = (idx: number) => {
    const option = matchingLinks(links, query.value)[idx]
    if (option) {
      dialog.close()
      option.run()
    }
  }
  query.oninput = () => {
    active = 0
    paintResults()
  }
  query.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      invoke(active)
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      active += e.key === 'ArrowUp' ? -1 : 1
      paintResults()
    }
  }
  results.onclick = (e) => {
    const match = (e.target as Element).closest<HTMLElement>('[data-link]')
    if (match) invoke(Number(match.dataset.link))
  }
  const show = () => {
    if (!dialog.open) dialog.showModal()
    active = 0
    query.value = ''
    paintResults()
    query.focus()
  }
  get('jump').onclick = show
  get('closeSearch').onclick = () => dialog.close()
  dialog.onclick = (e) => {
    if (e.target === dialog && e.clientY < dialog.getBoundingClientRect().top) dialog.close()
  }
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      show()
      return
    }
    if (dialog.open) return
    if (e.ctrlKey && e.code === 'Backquote') {
      e.preventDefault()
      toggle()
    }
    if (e.key === 'Escape' && open && (maximized || dock.contains(document.activeElement))) toggle(false)
  })
  window.addEventListener('resize', () => {
    layout()
    if (!suggest.hidden) paintOptions()
  })
  layout()
  return (items: { id: string; title: string; hint: string }[], markup: string) => {
    links = items.map(({ id, title, hint }) => ({ title, hint, run: () => execute(id) }))
    links.push({ title: tr('Mostrar o Fábio'), hint: '/fabio', run: () => execute('fabio') })
    if (!suggest.hidden) paintOptions()
    if (dialog.open) paintResults()
    if (lastStream !== markup) {
      lastStream = markup
      feedback = ''
      refreshStream()
    }
    input.placeholder = tr('Navegar com /help, /provas ou /tarefa T07')
    query.placeholder = tr('Buscar tarefa ou comando')
  }
}

// The illustration has no access to project data. All colours follow the selected theme.
export function factorySkyline() {
  const skyline = (n: number, y: number, color: string, step: number) => {
    let result = ''
    for (let i = 0; i < n; i++) {
      const x = i * step,
        h = ((i * 13 + i * i * 31) % 33) + 9
      result += `<path fill="${color}" d="M${x} ${y - h}h${step + 1}V176H${x}Z"/>`
      if (i % 3 === 1) result += `<path fill="${color}" d="M${x + 4} ${y - h}v-9h4v9z"/>`
    }
    return result
  }
  const vent = (x: number, y: number, w: number) =>
    `<g transform="translate(${x} ${y})"><path fill="var(--far)" d="M0 0h${w}l3 104H-3Z"/><path stroke="var(--beam)" stroke-width="3" d="M0 8h${w}M0 14h${w}"/><path stroke="var(--steel)" stroke-width="4" d="M-2 0h${w + 4}"/><rect fill="#ff8662" y="-4" width="3" height="3"/></g>`
  const sky = Array.from(
    { length: 49 },
    (_, i) =>
      `<rect x="${(i * 73) % 639}" y="${(i * i * 23) % 91}" width="${i % 3 === 1 ? 2 : 1}" height="2" opacity="${i % 3 === 1 ? 0.76 : 0.4}"/>`,
  ).join('')
  const joint = (x: number, y: number, r: number) =>
    `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#ffc437" stroke="#111b2d" stroke-width="3"/><circle r="${r - 3}" fill="#374059"/><circle r="${r - 6}" fill="#101927" stroke="#717682" stroke-width="1.5"/><circle r="2" fill="#fff0a0"/></g>`
  return `<svg class="panorama" viewBox="0 0 736 176" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
  <defs>
   <linearGradient id="dusk" x2="0" y2="1"><stop stop-color="var(--zenith)"/><stop offset=".62" stop-color="var(--horizon)"/><stop offset="1" stop-color="#f39749"/></linearGradient>
   <radialGradient id="mist"><stop stop-color="#ffd785" stop-opacity=".88"/><stop offset=".44" stop-color="#f3a465" stop-opacity=".42"/><stop offset="1" stop-color="#fd8e48" stop-opacity="0"/></radialGradient>
   <pattern id="windows" width="12" height="9" patternUnits="userSpaceOnUse"><rect x="2" width="8" height="5" fill="var(--beam)"/></pattern>
   <pattern id="barrier" width="14" height="10" patternUnits="userSpaceOnUse"><path d="M0 0h6L0 9h-6zM14 0h6l-6 9H8Z" fill="#f6ae30"/></pattern>
  </defs>
  <path fill="url(#dusk)" d="M0 0h736v176H0z"/>
  <g fill="#fffcdc">${sky}</g>
  <ellipse cx="317" cy="87" rx="176" ry="100" fill="url(#mist)"/>
  <circle fill="#fff6cc" cx="312" cy="58" r="20"/>
  <g fill="var(--cloud)"><path d="M208 63h58l6-6h16l4-4h9l8 8h20v3H208zM140 39h58l8-8h12l5-5h14l10 10h20v3zM458 66h50l14-13h20l6 6h18l4 4h30v3Z"/></g>
  ${skyline(50, 121, 'var(--haze)', 15)}
  <path d="M79 99h40V81h12v20h13V67h18v30h22l37-23v23l37-23v23l37-23v80H72Z" fill="var(--far)"/>
  ${vent(198, 49, 10)}${vent(226, 27, 14)}${vent(561, 47, 12)}${vent(591, 65, 8)}
  <path fill="var(--far)" d="M481 107l45-27v24l45-27v24l45-27v27h28v74H481Z"/>
  <path d="M172 104h104v16H172zM497 111h145v21H497z" fill="url(#windows)" opacity=".8"/>
  ${skyline(30, 154, 'var(--steel)', 25)}
  <g stroke="var(--steel)" fill="none"><path d="M262 92Q334 132 417 87T654 72m-384 19q66 56 148 1M468 88q92 41 195-40"/><path stroke-width="3" d="M274 83v61m-11-54h22m183-16v66m-9-58h18M612 67v71m-10-65h20"/></g>
  <path d="M0 128h104v-24h20v24h34l48-26v26l47-26v26h37v48H0zm507 8h24v-9h48v9h39v-25h22v65H507z" fill="var(--wall)"/>
  <path fill="url(#windows)" d="M198 137h69v15h-69zM529 139h85v9h-85z"/>
  <path stroke="var(--wall)" stroke-width="4" d="M282 154h358m-307-20h50m-50 12v-12m25 12v-12m24 12v-12"/>
  <path fill="var(--wall)" d="M249 151h408v25H249zM424 151v-13h13v-11h40v11h16v13Z"/>
  <path fill="url(#barrier)" d="M426 143h65v6h-65z"/>
  <g stroke="#111b2d" stroke-width="3" stroke-linejoin="round">
   <path d="M468 130l27-59-13-6-35 50z" fill="#93542b"/>
   <path d="M443 122l20-57 22 3-13 65h-29z" fill="#ee9220"/>
   <path d="M443 116l19-55 15 17-17 42z" fill="#ffd33f" stroke="none"/>
   <path d="M477 75l-56-23 4-17 56 20z" fill="#db7a19"/>
   <path d="M474 65l-49-19-3-9h9l49 17z" fill="#ffd440" stroke="none"/>
   <path d="M427 39l-36 49-12-7 31-47z" fill="#ffca32"/>
   <path d="M383 83v14m-7 10-6-7 7-7h12l7 7-6 7" fill="none" stroke-width="5"/>
   <path d="M467 120q35-26 28-56t-66-38m-9 1q-34 10-41 48" fill="none"/>
  </g>
  ${joint(457, 124, 16)}${joint(476, 65, 15)}${joint(419, 42, 12)}${joint(383, 82, 9)}
  <g stroke="#121924" stroke-width="3"><path fill="#222e43" d="M288 142h121v10H288z"/><path fill="#ffc437" d="M369 113h28v28h-28z"/><path d="M380 115h7v10h-7z" fill="#fff0a0" stroke="none"/></g>
  <path fill="var(--far)" d="M640 104l34-19v22l40-22v22h22v30h-96z"/>
  <path fill="url(#windows)" d="M640 111h96v21h-96z" opacity=".8"/>
  <path fill="var(--wall)" d="M640 126h27v22h26v-18h43v46h-96Z"/>
  <path stroke="var(--steel)" fill="none" d="M612 75q70 51 130 4M612 87q70 54 130 0"/>
  <path d="M296 147h110" stroke="#8896a4" stroke-width="4" stroke-dasharray="5 6"/>
  </svg>`
}

export function prioritySignal(input: {
  decision: boolean
  blocked: boolean
  reviews: boolean
  fixes: number
  received: number
  done: number
  total: number
}) {
  if (input.decision) return ['1', 'decisão sua', 'decision']
  if (input.blocked) return ['1', 'tarefa bloqueada', 'blocked']
  if (input.reviews && input.fixes > 0)
    return [
      String(input.fixes),
      input.fixes === 1 ? 'correção solicitada' : 'correções solicitadas',
      'fixes',
    ]
  if (input.reviews) return [input.received + '/4', 'pareceres recebidos', 'reviews']
  return [input.done + '/' + input.total, 'tarefas concluídas', 'progress']
}
export function timedTheme(hour: number) {
  return hour >= 7 && hour < 19 ? 'light' : 'dark'
}

export function installLighting(apply: (s: string) => void, storage?: () => Storage) {
  if (typeof window === 'undefined' || !document.body?.insertAdjacentHTML) return
  const trigger = document.getElementById('theme')!
  const modeList = [
    ['auto', 'Luz ambiente', '07–19 h'],
    ['system', 'Sistema', ''],
    ['light', 'Claro', ''],
    ['dark', 'Escuro', ''],
  ]
  let mode = 'auto'
  try {
    const stored = storage?.().getItem('factory.appearance')
    if (stored && modeList.some(([m]) => stored === m)) mode = stored
  } catch {}
  const media = matchMedia('(prefers-color-scheme: dark)')
  trigger.insertAdjacentHTML(
    'afterend',
    `<button class="small-icon" id="chooseLight" aria-label="Escolher iluminação" aria-expanded="false" aria-controls="lighting" title="Escolher iluminação">${symbolOf('down')}</button>`,
  )
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div id="lighting" hidden>${modeList.map(([key, label, note]) => `<button data-sky="${key}"><span>${label}</span><small>${note}</small>${symbolOf('check')}</button>`).join('')}</div>`,
  )
  const menu = document.getElementById('lighting')!,
    button = document.getElementById('chooseLight')!
  function refresh() {
    const theme =
      mode === 'auto'
        ? timedTheme(new Date().getHours())
        : mode === 'system'
          ? media.matches
            ? 'dark'
            : 'light'
          : mode
    if (document.documentElement.dataset.theme !== theme) apply(theme)
    for (const el of menu.querySelectorAll<HTMLButtonElement>('button'))
      el.setAttribute('aria-pressed', String(el.dataset.sky === mode))
  }
  function show(open: boolean) {
    menu.hidden = !open
    button.setAttribute('aria-expanded', String(open))
    if (open) {
      menu.style.top = button.getBoundingClientRect().bottom + 8 + 'px'
      menu.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
    }
  }
  const setMode = (next: string) => {
    mode = next
    try {
      storage?.().setItem('factory.appearance', mode)
    } catch {}
    refresh()
    show(false)
  }
  trigger.onclick = () => setMode(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
  button.onclick = () => show(Boolean(menu.hidden))
  menu.onclick = (e) => {
    const choice = (e.target as Element).closest<HTMLButtonElement>('button')?.dataset.sky
    if (choice) {
      setMode(choice)
      button.focus()
    }
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      show(false)
      button.focus()
    }
  })
  document.addEventListener('pointerdown', (e) => {
    if (!menu.contains(e.target as Node) && !button.contains(e.target as Node)) show(false)
  })
  document.addEventListener('focusin', (e) => {
    if (!menu.contains(e.target as Node) && e.target !== button) show(false)
  })
  media.addEventListener('change', refresh)
  window.setInterval(() => {
    if (mode === 'auto') refresh()
  }, 60000)
  refresh()
}
