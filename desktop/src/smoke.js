// Only enabled by the native fixture runner. Avoid test thresholds tied to one GPU.
;(async () => {
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  const find = async (selector) => {
    for (let i = 0; i < 600; i++) {
      const el = document.querySelector(selector)
      if (el && !el.disabled) return el
      await frame()
    }
    throw Error('Timeout')
  }
  try {
    const button = await find('#studioButton')
    await frame()
    const ready = performance.now()
    button.click()
    await find('#studio[open] #st-rule')
    await frame()
    const studio = performance.now() - ready
    const input = await find('#st-rule')
    input.focus()
    input.value += ' Test'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    const first = await find('[data-st=scope]')
    input.dispatchEvent(new Event('change', { bubbles: true }))
    if (!first.isConnected) throw Error('Lost click on field change')
    const timings = []
    for (let i = 0; i < 20; i++) {
      const button = await find(i % 2 ? '[data-st=back]' : '[data-st=scope]')
      const start = performance.now()
      button.click()
      await frame()
      if (!document.querySelector(i % 2 ? '#st-rule' : 'input[name=scope]')) throw Error('View')
      timings.push(performance.now() - start)
    }
    const p95 = timings.sort((a, b) => a - b)[18]
    document.title = 'factory-check/' + [ready, studio, p95].map(Math.round).join('/')
  } catch {
    document.title = 'factory-check/error'
  }
})()
