// In-memory exercise. Only the sample app can be assembled. No user JS or external service.
{
  const br = document.documentElement.lang === 'pt-BR'
  const t = (en, pt) => (br ? pt : en)
  const id = (key) => document.getElementById('lab' + key)
  const lab = document.querySelector('.lab')
  const plans = JSON.parse(lab.dataset.plans)
  const samples = JSON.parse(lab.dataset.samples)
  const toggles = [...lab.querySelectorAll('[data-feature]')]
  const current = () =>
    toggles.reduce((mask, input) => mask | (input.checked ? Number(input.dataset.feature) : 0), 0)
  const features = new Map(
    toggles.map((input) => [Number(input.dataset.feature), input.previousElementSibling.textContent]),
  )
  const names = (bits) => bits.map((bit) => features.get(bit)).join(' + ')
  let nextId = 0
  const taskItem = (titulo, concluida = false) => ({ id: 'task-' + ++nextId, titulo, concluida })
  const seed = () => [
    taskItem(t('Water the plants', 'Regar plantas'), true),
    taskItem(t('Buy coffee', 'Comprar café')),
  ]
  const element = (name, className, text = '') => {
    const node = document.createElement(name)
    node.className = className
    node.textContent = text
    return node
  }

  // Test and preview use identical controls. Task labels are plain text.
  function makeApp(mask, tasks) {
    const root = element('div', 'todo')
    const title = element('h2', 'todo-title', t('My tasks', 'Minhas tarefas'))
    const count = element('span', 'todo-count')
    const meter = element('progress', 'todo-meter')
    meter.setAttribute('aria-label', t('Completed tasks', 'Tarefas concluídas'))
    const filters = element('div', 'todo-tabs')
    const all = element('button', 'todo-all', t('All', 'Todas'))
    const pending = element('button', 'todo-pending', t('Pending', 'Pendentes'))
    const rows = element('ul', 'todo-rows')
    const add = element('div', 'todo-add')
    const input = element('input', 'todo-input')
    input.placeholder = t('New task', 'Nova tarefa')
    input.setAttribute('aria-label', input.placeholder)
    input.maxLength = 80
    input.autocomplete = 'off'
    const plus = element('button', 'todo-plus', '+')
    plus.setAttribute('aria-label', t('Add task', 'Adicionar tarefa'))
    const clear = element('button', 'todo-clear', t('Clear completed', 'Remover concluídas'))
    let filtered = false
    filters.append(all, pending)
    add.append(input, plus)
    root.append(title)
    if (mask & 2) {
      title.append(count)
      root.append(meter)
    }
    if (mask & 1) root.append(filters)
    root.append(rows, add)
    if (mask & 4) root.append(clear)

    function render() {
      const done = tasks.filter((item) => item.concluida).length
      meter.max = tasks.length || 1
      meter.value = done
      count.textContent = done + ' / ' + tasks.length
      all.setAttribute('aria-pressed', String(!filtered))
      pending.setAttribute('aria-pressed', String(filtered))
      clear.disabled = done === 0
      rows.replaceChildren()
      for (const task of tasks) {
        if (filtered && task.concluida) continue
        const row = element('li', '')
        row.dataset.task = task.id
        const label = element('label', '')
        const box = element('input', '')
        box.type = 'checkbox'
        box.checked = task.concluida
        box.onchange = () => {
          task.concluida = box.checked
          const index = [...rows.children].indexOf(row)
          render()
          const next = rows.children[Math.min(index, rows.children.length - 1)]
          ;(next?.querySelector('input') ?? input).focus({ preventScroll: true })
        }
        label.append(box, element('span', '', task.titulo))
        row.append(label)
        rows.append(row)
      }
      if (!rows.children.length) {
        rows.append(
          element(
            'li',
            'todo-empty',
            filtered
              ? t('No pending tasks', 'Nenhuma tarefa pendente')
              : t('No tasks yet', 'Nenhuma tarefa ainda'),
          ),
        )
      }
    }
    all.onclick = () => {
      filtered = false
      render()
    }
    pending.onclick = () => {
      filtered = true
      render()
    }
    clear.onclick = () => {
      for (let i = tasks.length - 1; i >= 0; i--) if (tasks[i].concluida) tasks.splice(i, 1)
      render()
      input.focus({ preventScroll: true })
    }
    plus.onclick = () => {
      const text = input.value.trim()
      if (text) {
        tasks.push(taskItem(text))
        input.value = ''
        render()
      }
      input.focus({ preventScroll: true })
    }
    input.onkeydown = (event) => {
      if (event.key === 'Enter' && !event.isComposing) plus.click()
    }
    render()
    return root
  }

  // Independent assertions against fresh copies of the candidate. A missing
  // control, a wrong count or a lost item must prevent a successful result.
  function verify(requested, candidate) {
    const results = []
    function check(text, exercise) {
      const view = makeApp(candidate, seed())
      // Native checkbox change events require a connected control.
      view.hidden = true
      document.body.append(view)
      const find = (selector) => view.querySelector(selector)
      const list = () => [...view.querySelectorAll('.todo-rows label')].map((node) => node.textContent)
      const create = () => {
        find('.todo-input').value = 'Demo'
        find('.todo-plus').click()
      }
      let ok = false
      try {
        ok = exercise(find, list, create) === true
      } catch {
        /* missing control */
      } finally {
        view.remove()
      }
      results.push({ text, ok })
    }
    check(t('New tasks appear in the list.', 'Uma nova tarefa aparece na lista.'), (_, list, create) => {
      create()
      return list().length === 3 && list().at(-1) === 'Demo'
    })
    check(t('A task can be marked as done.', 'É possível concluir uma tarefa.'), (find) => {
      find('.todo-rows input:not(:checked)').click()
      return !find('.todo-rows input:not(:checked)') && !!find('.todo-rows input:checked')
    })
    if (requested & 1) {
      check(
        t('Pending shows just the unfinished task.', 'Pendentes mostra só a tarefa em aberto.'),
        (find, list) => {
          find('.todo-pending').click()
          return list().length === 1 && list()[0] === seed()[1].titulo
        },
      )
      check(t('All restores both tasks.', 'Todas volta a exibir as duas tarefas.'), (find, list) => {
        const snapshot = () =>
          [...viewRows()].map((row) => [
            row.dataset.task,
            row.textContent,
            row.querySelector('input').checked,
          ])
        function viewRows() {
          return find('.todo-rows').querySelectorAll('[data-task]')
        }
        const initial = snapshot()
        find('.todo-pending').click()
        find('.todo-all').click()
        return list().length === 2 && JSON.stringify(snapshot()) === JSON.stringify(initial)
      })
      check(
        t(
          'A new task appears even after the last one is done.',
          'Após concluir tudo, uma nova tarefa aparece em Pendentes.',
        ),
        (find, list, create) => {
          find('.todo-pending').click()
          find('.todo-rows input').click()
          if (list().length !== 0) return false
          create()
          return list().length === 1 && list()[0] === 'Demo'
        },
      )
    }
    if (requested & 2)
      check(t('Progress goes from 1/2 to 2/2.', 'O progresso muda de 1/2 para 2/2.'), (find) => {
        const bar = find('progress')
        if (bar.value !== 1 || bar.max !== 2) return false
        find('.todo-rows input:not(:checked)').click()
        return bar.value === 2 && bar.max === 2
      })
    if (requested & 4)
      check(
        t('Clearing keeps the pending task.', 'Remover concluídas preserva a tarefa pendente.'),
        (find, list) => {
          find('.todo-clear').click()
          return list().length === 1 && list()[0] === seed()[1].titulo
        },
      )
    return results
  }

  let tasks = seed()
  let revision = 0
  let timer
  const message = (text) => {
    id('Notice').textContent = text
  }
  function preview(after) {
    id('Before').setAttribute('aria-pressed', String(!after))
    id('After').setAttribute('aria-pressed', String(after))
    id('App').replaceChildren(makeApp(after ? revision : 0, tasks))
    if (after && revision & 1)
      message(
        t(
          'Try Pending, then All. The completed task should return.',
          'Clique em Pendentes e depois em Todas. A tarefa concluída deve reaparecer.',
        ),
      )
    else if (after && revision & 2)
      message(
        t(
          'Complete a task and watch the progress bar.',
          'Conclua uma tarefa e veja a barra de progresso mudar.',
        ),
      )
    else if (after)
      message(
        t(
          'Try clearing completed tasks. Pending tasks stay on the list.',
          'Remova as concluídas. As tarefas pendentes ficam na lista.',
        ),
      )
    else
      message(
        revision
          ? t('Compare the same tasks in the new version.', 'Compare as mesmas tarefas na nova versão.')
          : t(
              'Run Factory to add your selected features.',
              'Execute a Factory para adicionar as funções escolhidas.',
            ),
      )
  }
  function controls(working) {
    id('Options').disabled = working
    id('Act').disabled = working || !current()
    id('Act').querySelector('span').textContent = working
      ? t('Running…', 'Em execução…')
      : revision
        ? t('Run again', 'Executar novamente')
        : t('Run Factory', 'Executar Factory')
    id('Before').disabled = working
    id('After').disabled = working || !revision
    id('Running').hidden = !working
    id('App').hidden = working
  }
  function reset() {
    clearTimeout(timer)
    lab.dataset.phase = 'idle'
    tasks = seed()
    revision = 0
    for (const input of [...toggles, id('Session')]) input.checked = input.defaultChecked
    id('Receipt').open = false
    id('Receipt').hidden = true
    id('Events').replaceChildren()
    id('Checks').replaceChildren()
    id('History').replaceChildren()
    controls(false)
    preview(false)
  }
  id('Reset').onclick = reset
  id('Before').onclick = () => preview(false)
  id('After').onclick = () => preview(true)
  id('Options').onchange = () => {
    controls(false)
    message(
      !current()
        ? t('Select at least one feature.', 'Selecione pelo menos uma função.')
        : revision
          ? t('Run again to apply your new choices.', 'Execute novamente para aplicar suas escolhas.')
          : t('Ready to build. Run Factory.', 'Tudo pronto. Clique em Executar Factory.'),
    )
  }
  function start() {
    const requested = current()
    if (!requested || lab.dataset.phase === 'running') return
    const change = id('Session').checked
    const waves = plans[requested]
    const events = id('Events')
    let session = { requested, assembled: 0 }
    const stages = []
    const step = (label, description, action) => stages.push({ label, description, action })
    const baseline = verify(requested, 0)
    const missing = baseline.filter((result) => !result.ok).length
    step(
      t('Check the starter app', 'Testar o app inicial'),
      t(
        `The starter app passes ${baseline.length - missing} of ${baseline.length} tests.`,
        `O app inicial passou em ${baseline.length - missing} de ${baseline.length} testes.`,
      ),
      () => missing > 0 && baseline.slice(0, 2).every((result) => result.ok),
    )
    for (const [index, wave] of waves.entries()) {
      step(
        wave.length === 2
          ? t('Parallel tasks', 'Tarefas em paralelo')
          : t('Implementation', 'Implementação'),
        names(wave),
        () => {
          for (const bit of wave) session.assembled |= bit
          return true
        },
      )
      if (index === 0 && change) {
        const prepare = samples.find((s) => s.nivel === 60)
        const cutoff = samples.find((s) => s.nivel === 65)
        step(
          t('Session change', 'Troca de sessão'),
          t(
            `At ${prepare.pct}% context use, save the request and progress. At ${cutoff.pct}%, resume in a new session.`,
            `Com ${prepare.pct}% do contexto usado, o agente salva o pedido e o progresso. Com ${cutoff.pct}%, outro retoma a tarefa.`,
          ),
          () => {
            // Only a small handoff crosses the simulated boundary.
            session = structuredClone({ requested: session.requested, assembled: session.assembled })
            return session.requested === requested
          },
        )
      }
    }
    let checks = []
    step(
      t('Browser tests', 'Testes no navegador'),
      t('Check the app against the original request.', 'Conferir o app com o pedido original.'),
      () => {
        checks = verify(requested, session.assembled)
        return session.assembled === requested && checks.every((result) => result.ok)
      },
    )

    lab.dataset.phase = 'running'
    id('Receipt').hidden = true
    id('Receipt').open = false
    controls(true)
    events.replaceChildren()
    for (const { label, description } of stages) {
      const li = element('li', '')
      li.append(element('strong', '', label), element('span', '', description))
      events.append(li)
    }
    if (id('Output').getBoundingClientRect().bottom > innerHeight)
      id('Output').scrollIntoView({ block: 'start' })
    id('Reset').focus({ preventScroll: true })
    function finish(ok) {
      lab.dataset.phase = ok ? 'complete' : 'blocked'
      id('History').replaceChildren(
        ...[...events.children].filter((row) => row.dataset.state).map((row) => row.cloneNode(true)),
      )
      id('Checks').replaceChildren(
        ...checks.map(({ text, ok }) => element('li', ok ? 'pass' : 'fail', text)),
      )
      id('Score').textContent = ok
        ? checks.length + t(' tests passed · View run', ' testes passaram · Ver execução')
        : t('Build blocked · Inspect the checks', 'Entrega bloqueada · Ver testes')
      id('Receipt').hidden = false
      revision = ok ? session.assembled : 0
      controls(false)
      preview(ok)
      if (!ok)
        message(
          t(
            'The change failed verification. The starter app is still here.',
            'A mudança falhou na verificação. Mantivemos o app inicial.',
          ),
        )
    }
    function advance(index) {
      const stage = stages[index]
      if (!stage) return finish(true)
      const row = events.children[index]
      row.dataset.state = 'active'
      message(t('Step ', 'Etapa ') + (index + 1) + ' / ' + stages.length + ' · ' + stage.description)
      timer = setTimeout(
        () => {
          const ok = stage.action()
          row.dataset.state = ok ? 'pass' : 'fail'
          if (ok) advance(index + 1)
          else finish(false)
        },
        matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 1300,
      )
    }
    advance(0)
  }
  id('Act').onclick = start
  reset()
}
