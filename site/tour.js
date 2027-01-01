// Only local presentation state. The tour cannot invoke a provider or a project.
{
  const motion = document.querySelector('#motion')
  const pause = motion.title
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const page = document.body
  function setMotion(active) {
    page.dataset.motion = active ? 'on' : 'off'
    motion.title = active ? pause : motion.dataset.play
    motion.setAttribute('aria-label', motion.title)
  }
  setMotion(!reduced.matches)
  reduced.addEventListener('change', () => setMotion(!reduced.matches))
  motion.onclick = () => setMotion(page.dataset.motion !== 'on')

  const outside = document.querySelector('.art')
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([entry]) =>
      outside.classList.toggle('silent', !entry.isIntersecting),
    ).observe(outside)

  for (const link of document.querySelectorAll('[data-os]'))
    link.onclick = () => document.querySelector('[data-step="' + link.dataset.os + '"]').click()

  function group(selector, region, onChange) {
    const buttons = [...document.querySelectorAll(selector)]
    const panels = document.querySelector(region).children
    function activate(i) {
      buttons.forEach((button, index) => {
        button.setAttribute('aria-pressed', String(index === i))
        panels[index].hidden = index !== i
      })
      onChange?.(i)
    }
    buttons.forEach((button, i) => {
      button.onclick = () => activate(i)
      button.onkeydown = (event) => {
        const last = buttons.length - 1
        const key = event.key
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return
        event.preventDefault()
        const index =
          key === 'Home'
            ? 0
            : key === 'End'
              ? last
              : (i + (key === 'ArrowLeft' ? last : 1)) % buttons.length
        buttons[index].focus()
        activate(index)
      }
    })
    return activate
  }
  group('[data-tool]', '#capabilities')
  const route = document.querySelector('.tour')
  const advance = document.querySelector('#advance')
  const visit = document.querySelector('#visit')
  const last = document.querySelectorAll('[data-stop]').length - 1
  let settle
  const moveTo = group('[data-stop]', '#story', (i) => {
    const from = Number(route.dataset.station)
    if (i !== from) {
      clearTimeout(settle)
      route.classList.toggle('backward', i < from)
      route.classList.add('walking')
      route.dataset.station = String(i)
      settle = setTimeout(() => route.classList.remove('walking', 'backward'), 850)
    }
    const focusNext = document.activeElement === advance
    advance.hidden = i === last
    visit.hidden = !advance.hidden
    if (focusNext && advance.hidden) visit.focus({ preventScroll: true })
  })
  advance.onclick = () => moveTo(Math.min(last, Number(route.dataset.station) + 1))
}
