const $ = (id) => document.getElementById(id)
const dialog = document.querySelector('dialog')
const results = [...$('results').querySelectorAll('a')]
const normalize = (value) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
const terms = results.map((a) => normalize(a.textContent + ' ' + (a.dataset.body || '')))
const input = $('find')
function search() {
  const words = normalize(input.value).trim().split(/\s+/)
  results.forEach((a, i) => (a.hidden = !words.every((w) => terms[i].includes(w))))
  $('empty').hidden = results.some((a) => !a.hidden)
}
function openSearch() {
  if (!dialog.open) dialog.showModal()
  input.value = ''
  search()
  input.focus()
}
$('open').onclick = openSearch
$('close').onclick = () => dialog.close()
input.oninput = search
results.forEach((a) => (a.onclick = () => dialog.close()))
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    openSearch()
  }
  if (e.key === 'Escape' && !dialog.open) {
    const expanded = navigation.querySelector('details[open]')
    if (expanded) {
      expanded.open = false
      expanded.querySelector('summary').focus()
    } else if (menu.getAttribute('aria-expanded') === 'true') {
      menu.setAttribute('aria-expanded', 'false')
      menu.focus()
    }
  }
  if (!dialog.open) return
  const shown = results.filter((a) => !a.hidden)
  if (e.key === 'Enter' && e.target === input) {
    e.preventDefault()
    shown[0]?.click()
  }
  if (['ArrowUp', 'ArrowDown'].includes(e.key) && shown.length) {
    e.preventDefault()
    const i = shown.indexOf(document.activeElement)
    if (i < 0) (e.key === 'ArrowDown' ? shown[0] : shown.at(-1)).focus()
    else if (i === 0 && e.key === 'ArrowUp') input.focus()
    else shown[(i + (e.key === 'ArrowDown' ? 1 : -1)) % shown.length].focus()
  }
})
$('menu').onclick = () => {
  const value = $('menu').getAttribute('aria-expanded') !== 'true'
  $('menu').setAttribute('aria-expanded', String(value))
}
const root = document.documentElement
try {
  root.dataset.mode = localStorage.getItem('docs-light') === '1' ? 'light' : 'dark'
} catch {}
$('theme').onclick = () => {
  const light = root.dataset.mode !== 'light'
  root.dataset.mode = light ? 'light' : 'dark'
  try {
    localStorage.setItem('docs-light', light ? '1' : '0')
  } catch {}
}
for (const btn of document.querySelectorAll('[data-step]')) {
  btn.onclick = () => {
    for (const item of document.querySelectorAll('[data-step]'))
      item.setAttribute('aria-pressed', String(btn === item))
    document.querySelectorAll('.result').forEach((r, i) => (r.hidden = Number(btn.dataset.step) !== i))
  }
}
for (const btn of document.querySelectorAll('.copy')) {
  btn.onclick = async () => {
    const code = btn.parentElement.querySelector('code')
    const previous = btn.innerHTML
    try {
      await navigator.clipboard.writeText(code.textContent)
      btn.textContent = '✓'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      btn.textContent = 'Ctrl C'
    }
    setTimeout(() => (btn.innerHTML = previous), 1500)
  }
}
const highlight = () => {
  const sections = [...document.querySelectorAll('section')]
  const index = sections.findLastIndex((s) => s.getBoundingClientRect().top <= 145)
  document
    .querySelectorAll('aside a:not(.toplink)')
    .forEach((a, n) => a.classList.toggle('active', n === index))
}
addEventListener('scroll', highlight, { passive: true })
highlight()

const menu = $('menu')
const navigation = $(menu.getAttribute('aria-controls'))
function hideMenus(target, activated = false) {
  for (const entry of navigation.querySelectorAll('details[open]')) {
    if (!entry.contains(target) || (activated && target.closest('a'))) entry.open = false
  }
}
document.addEventListener('focusin', ({ target }) => {
  hideMenus(target)
  if (!navigation.contains(target) && target !== menu) menu.setAttribute('aria-expanded', 'false')
})
document.addEventListener('click', (event) => {
  hideMenus(event.target, true)
  if (!menu.contains(event.target) && (!navigation.contains(event.target) || event.target.closest('a')))
    menu.setAttribute('aria-expanded', 'false')
})
const stage = $('demo')
const expand = $('expand')
if (stage && document.fullscreenEnabled) {
  const pt = document.documentElement.lang === 'pt-BR'
  const original = expand.innerHTML
  const label = expand.getAttribute('aria-label')
  expand.onclick = async (event) => {
    event.preventDefault()
    if (document.fullscreenElement) return document.exitFullscreen()
    try {
      await stage.requestFullscreen()
    } catch {
      location.href = expand.href
    }
  }
  document.addEventListener('fullscreenchange', () => {
    const expanded = document.fullscreenElement === stage
    const exit = pt ? 'Sair da tela cheia' : 'Exit full screen'
    expand.innerHTML = expanded ? exit : original
    expand.setAttribute('aria-label', expanded ? exit : label)
  })
}
