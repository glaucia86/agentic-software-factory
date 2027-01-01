import type { StudioView, StudioVersion, StudioDraft, StudioNote } from '../lib/studio-kit.mjs'
declare const studioKit: typeof import('../lib/studio-kit.mjs').studioKit

type Preview = { ticket: string; prompt: string; role: string; repo: string }
type Action = {
  action: string
  key?: string
  draft?: StudioDraft
  repo?: string
  role?: string
  language?: string
  ticket?: string
  kind?: string
  note?: string
}
type Page = 'rule' | 'scope' | 'roles' | 'saved' | 'team' | 'confirm' | 'record' | 'pin' | 'remove'

// This example never sends requests and deliberately has no persistent storage.
function exampleStudio(): StudioView {
  const projects = ['orders-api', 'store'].map((id, i) => ({
    id,
    label: id,
    head: ['1691cdb4', 'b451a83e'][i],
    branch: 'feat/checkout',
    stacks: [i ? 'Next.js 15' : 'Fastify 5', 'TypeScript'],
    depends: i ? ['orders-api'] : [],
    wave: i + 1,
    status: 'LIMPO',
    provider: 'local',
    host: 'localhost',
    model: 'GGUF',
    stamp: id,
    guides: 1,
  }))
  return { projects, multi: true, notes: {}, history: [], revision: 'example' }
}
export function mountStudio(
  session: string,
  demo: boolean,
  portable: boolean,
  escape: (s: string) => string,
  icon: (k: 'layers' | 'check' | 'next' | 'cross' | 'agent' | 'branch' | 'shield' | 'history') => string,
  sky: () => string,
) {
  const opener = document.getElementById('studioButton')
  if (!opener) return
  if (portable) {
    opener.hidden = true
    return
  }
  const modal = document.createElement('dialog')
  modal.id = 'studio'
  modal.setAttribute('aria-labelledby', 'studio-title')
  modal.setAttribute('translate', 'no')
  document.body.append(modal)
  let k = studioKit(true),
    english = true
  const t = (a: string, b: string) => k.t(a, b)
  const e = escape
  let s: StudioView = exampleStudio()
  let page: Page = 'rule',
    draft: StudioDraft,
    selected = '',
    editing = '',
    repo = '',
    role = '',
    message = '',
    note = '',
    result = '',
    busy = false,
    ready = false
  let preview: Preview | undefined
  let simulated = false
  const current = () => s.history.find((x) => k.link(x) === selected)
  const target = (id: string) => s.projects.find((p) => p.id === id)
  const name = (id: string) => (id === '*' ? t('Joint test', 'Teste conjunto') : target(id)?.label || id)
  const attr = (v: boolean) => (v ? ' disabled' : '')
  const button = (id: string, text: string, primary = false, disabled = false) =>
    `<button type="button" data-st="${id}" class="${primary ? 'st-primary' : ''}"${attr(disabled)}>${text}</button>`
  const option = (value: string, label: string, selected: string) =>
    `<option value="${e(value)}"${selected === value ? ' selected' : ''}>${e(label)}</option>`
  const hint = (str: string) => `<div class="st-tip">${icon('shield')}<span>${str}</span></div>`
  const footer = (left: string, right: string) => `<div class="st-foot">${left}${right}</div>`
  const back = () => button('back', t('Back', 'Voltar'))
  const entry = (label: string, text: string) =>
    `<div class="st-entry"><small>${label}</small>${e(text)}</div>`
  const close = () => modal.close()
  function start(v?: StudioVersion) {
    const template = k.templates[demo || s.multi ? 1 : 0]
    const targets = v ? s.projects.filter((x) => v.scope.includes(x.id)) : s.projects
    editing = v ? k.link(v) : ''
    draft = {
      topic: v?.topic || template.id,
      rule: v?.rule || template.rule,
      proof: v?.proof || template.proof,
      scope: targets.map((p) => p.id),
      roles: v ? [...v.roles] : k.recommend(template.id, targets),
    }
    page = 'rule'
  }
  function select(v: StudioVersion) {
    selected = k.link(v)
    repo = v.scope[0]
    role = v.roles.includes('qa') ? 'qa' : v.roles[0]
    page = 'saved'
    preview = undefined
    simulated = false
  }
  function example(a: Action) {
    const v = current(),
      p = target(a.repo || '')
    const at = new Date().toISOString()
    if (a.action === 'save') {
      const d = a.draft!,
        prev = s.history.find((x) => k.link(x) === a.key)
      s.history.unshift({
        ...structuredClone(d),
        id: prev?.id || 'demo' + s.history.length,
        version: (prev?.version || 0) + 1,
        at,
        targets: s.projects.filter((x) => d.scope.includes(x.id)),
      })
    } else if (a.action === 'unpin' && p) {
      delete p.queued
    } else if (v) {
      if (a.action === 'preview' && p)
        return { preview: { ticket: 'demo', repo: p.id, role, prompt: k.brief(v, p, role) } }
      if (a.action === 'pin' && p) p.queued = selected
      if (a.action === 'ask' || a.action === 'record') {
        const notes = (s.notes[selected] ??= [])
        if (
          a.repo === '*' &&
          a.kind === 'pass' &&
          v.scope.some((id) => k.progress(s, v).last(id)?.kind !== 'pass')
        )
          throw Error('STUDIO_LOCAL_FIRST')
        const advice = a.action === 'ask'
        const n: StudioNote = {
          repo: a.repo!,
          stamp: 'demo',
          kind: advice ? 'advice' : a.kind!,
          note: advice ? t('Example only. ', 'Exemplo. ') + k.role(role)[2] + ' ' + v.proof : a.note!,
          at,
          role: advice ? role : undefined,
        }
        notes.unshift(n)
      }
    }
    return s
  }
  async function api(a?: Action): Promise<StudioView | { preview: Preview }> {
    if (demo) return a ? example(a) : s
    const response = await fetch('/studio', {
      method: a ? 'POST' : 'GET',
      headers: { 'X-Fabrica': session, ...(a ? { 'Content-Type': 'application/json' } : {}) },
      body: a ? JSON.stringify({ key: selected, revision: s.revision, ...a }) : undefined,
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    })
    const value = await response.json()
    if (!response.ok) throw Error(value.code)
    return value
  }
  const headline = (text: string) => `<h2 id="studio-title" tabindex="-1">${text}</h2>`
  const prompt = (text: string) => `<p class="st-description">${text}</p>`
  function teamList(active: boolean) {
    return `<div class="st-cards">${k.roles
      .map(([id, label, task]) => {
        const selected = active && draft.roles.includes(id)
        const tag = active ? 'label' : 'div'
        return `<${tag} class="st-card" data-on="${selected}">${active ? `<input type="checkbox" name="roles" value="${id}" ${selected ? 'checked' : ''}>` : icon('agent')}<span><b>${label}</b><small>${task}</small></span></${tag}>`
      })
      .join('')}</div>`
  }
  function form() {
    const steps = [t('Rule', 'Regra'), t('Projects', 'Projetos'), t('Team', 'Equipe')]
    const pos = ['rule', 'scope', 'roles'].indexOf(page)
    const nav = `<div class="st-steps">${steps.map((label, i) => `<span data-state="${i === pos ? 'here' : i < pos ? 'done' : 'later'}"><b>${i < pos ? '✓' : i + 1}</b>${label}</span>`).join('')}</div>`
    if (page === 'rule')
      return (
        nav +
        headline(t('What should happen?', 'O que deve acontecer?')) +
        prompt(
          t(
            'Start with an example or write a rule for your team.',
            'Escolha um exemplo ou escreva uma regra para a equipe.',
          ),
        ) +
        `<div class="st-presets">${k.templates.map((x) => `<button data-template="${x.id}" aria-pressed="${x.id === draft.topic}">${x.label}</button>`).join('')}</div>
     <label>${t('Team rule', 'Regra para a equipe')}<textarea id="st-rule" rows="2" maxlength="600" placeholder="${t('When…', 'Quando…')}">${e(draft.rule)}</textarea></label>
     <label>${t('How will you check it?', 'Como você vai conferir?')}<textarea id="st-proof" rows="2" maxlength="600" placeholder="${t('I expect to see…', 'Espero ver…')}">${e(draft.proof)}</textarea></label>` +
        footer(
          hint(t('Keep secrets out of the rule.', 'Evite dados sensíveis.')),
          button('scope', t('Choose projects', 'Escolher projetos') + icon('next'), true),
        )
      )
    if (page === 'scope') {
      const { downstream, needed } = k.impact(s.projects, draft.scope)
      const affected = [...new Set([...needed, ...downstream].map((x) => x.label))]
      return (
        nav +
        headline(t('Where does it apply?', 'Onde a regra vale?')) +
        prompt(e(draft.rule)) +
        `<div class="st-cards">${[...s.projects]
          .sort((a, b) => a.wave - b.wave)
          .map((p) => {
            const checked = draft.scope.includes(p.id)
            return `<label class="st-card" data-on="${checked}"><input type="checkbox" name="scope" value="${e(p.id)}" ${checked ? 'checked' : ''}><span><b>${e(p.label)}</b> ${e(p.stacks.join(' · '))}<small>${e(p.branch)} · ${e(p.head.slice(0, 8))} · ${p.guides} ${t('local guides', 'guias locais')}${p.status !== 'LIMPO' ? t(' · Check local changes', ' · Confira a cópia local') : ''}</small></span><small>${p.depends.length ? t('After ', 'Após ') + e(p.depends.join(', ')) : t('First', 'Início')}</small></label>`
          })
          .join('')}</div>` +
        (affected.length
          ? prompt(
              t('Check dependencies outside this selection', 'Confira as dependências fora da seleção') +
                ' · ' +
                e(affected.join(', ')),
            )
          : '') +
        footer(
          back(),
          button('roles', t('Choose team', 'Escolher equipe') + icon('next'), true, !draft.scope.length),
        )
      )
    }
    return (
      nav +
      headline(t('Who can help?', 'Quem pode ajudar?')) +
      prompt(
        t(
          'We preselected roles for this rule. Ask one at a time after saving.',
          'Sugerimos papéis para esta regra. Depois de salvar, você decide quem consultar.',
        ),
      ) +
      teamList(true) +
      hint(
        t(
          'Saving locally does not contact a model or change project files.',
          'Salvar aqui mantém a regra local. Nenhum modelo será consultado ou arquivo do projeto alterado.',
        ),
      ) +
      footer(
        back(),
        button('save', t('Save rule', 'Salvar regra') + icon('check'), true, !draft.roles.length),
      )
    )
  }
  function exercise(v: StudioVersion) {
    if (
      !demo ||
      v.topic !== 'contract' ||
      v.rule !== k.templates[1].rule ||
      v.proof !== k.templates[1].proof
    )
      return ''
    const requests = ['A', 'A', 'B']
    return `<div class="st-exercise">${button('try', t('Simulate a lost reply', 'Simular perda da resposta'))}${simulated ? `<span>${t('A → retry A → B', 'A → repetir A → B')} · ${requests.length} ${t('attempts', 'tentativas')} → <b>${new Set(requests).size} ${t('orders', 'pedidos')}</b></span>` : ''}</div>`
  }
  function saved(v: StudioVersion) {
    const progress = k.progress(s, v)
    const p = target(repo)
    const old = s.history.find((x) => x.id === v.id) !== v
    const frozen = old || !progress.current
    const label = (n?: StudioNote) =>
      n?.kind === 'pass'
        ? t('Passed', 'Passou')
        : n?.kind === 'fail'
          ? t('Failed', 'Falhou')
          : t('Pending', 'Pendente')
    const results = progress.required
      .map(
        (id) =>
          `<div class="st-observation"><b>${e(name(id))}</b><span data-outcome="${progress.last(id)?.kind || ''}">${label(progress.last(id))}</span></div>`,
      )
      .join('')
    const activity = progress.notes.length
      ? `<details class="st-history"><summary>${t('Advice and observations', 'Pareceres e observações')} · ${progress.notes.length}</summary>${progress.notes.map((n) => entry(e(name(n.repo)) + ' · ' + (n.role ? k.role(n.role)[1] : label(n)) + ' · ' + e(new Date(n.at).toLocaleString(english ? 'en' : 'pt-BR')), n.note)).join('')}</details>`
      : ''
    return (
      `<div class="st-row"><b>${t('Saved rule', 'Regra salva')} · v${v.version}</b>${old ? t('History', 'Histórico') : button('edit', t('New version', 'Nova versão'))}</div>` +
      headline(e(v.rule)) +
      entry(t('Expected result', 'Resultado esperado'), v.proof) +
      exercise(v) +
      (frozen
        ? hint(
            old
              ? t('This is a previous version.', 'Esta é uma versão anterior.')
              : t(
                  'The projects changed. Create a new version to verify it again.',
                  'Os projetos mudaram. Crie uma versão para conferir novamente.',
                ),
          )
        : p
          ? `<div class="st-box"><b>${t('Ask a subagent', 'Consultar um subagente')}</b><div class="st-pair">
      <label>${t('Project', 'Projeto')}<select id="st-project">${v.scope.map((id) => option(id, name(id), repo)).join('')}</select></label>
      <label>${t('Role', 'Papel')}<select id="st-role">${v.roles.map((id) => option(id, k.role(id)[1], role)).join('')}</select></label></div>
      ${prompt(k.role(role)[2])}${p.status !== 'LIMPO' ? hint(k.error('STUDIO_BUSY')) : !p.provider ? hint(k.error('STUDIO_PROVIDER')) : hint(e(p.host + ' · ' + p.model) + ' · ' + t('Advice only', 'Apenas parecer'))}
      ${footer(p.queued ? (p.queued === selected ? button('remove', t('Unlink rule', 'Remover reserva')) : t('Another rule reserved', 'Outra regra reservada')) : button('pin', t('Use in next plan', 'Usar no próximo plano'), false, !p.provider || p.status !== 'LIMPO'), button('preview', t('Review request', 'Revisar consulta') + icon('next'), true, !p.provider || p.status !== 'LIMPO'))}</div>`
          : '') +
      `<div class="st-row"><b>${t('Manual test results', 'Resultados manuais')}</b>${frozen ? '' : button('record', t('Record test', 'Registrar teste'))}</div><div class="st-results">${results}</div>${activity}`
    )
  }
  function body() {
    if (!ready) return headline(t('Reading projects…', 'Lendo projetos…'))
    if (page === 'team')
      return (
        headline(t('What can the team do?', 'Como a equipe ajuda?')) +
        prompt(
          t(
            'Each role answers a specific question about a rule. You review the text before sending.',
            'Cada papel responde uma pergunta sobre uma regra. Você revisa o texto antes do envio.',
          ),
        ) +
        teamList(false) +
        footer(
          '',
          button(
            'back',
            current() ? t('See rule', 'Ver regra') : t('Create a rule', 'Criar regra'),
            true,
          ),
        )
      )
    const v = current()
    if (page === 'remove')
      return (
        headline(t('Unlink the next plan?', 'Remover a reserva?')) +
        prompt(e(target(repo)?.queuedRule || v?.rule || '')) +
        hint(
          t(
            'The saved version and existing plans will be kept.',
            'A versão salva e os planos existentes serão preservados.',
          ),
        ) +
        footer(back(), button('unpin', t('Unlink', 'Remover reserva'), true))
      )
    if (!v || ['rule', 'scope', 'roles'].includes(page)) return form()
    if (page === 'pin')
      return (
        headline(t('Use in the next guided plan?', 'Usar no próximo plano guiado?')) +
        prompt(e(name(repo)) + ' · v' + v.version) +
        entry(t('Rule', 'Regra'), v.rule) +
        entry(t('Expected result', 'Resultado esperado'), v.proof) +
        hint(
          t(
            'After you authorize planning, this version will become part of the sprint criteria. No work starts now.',
            'Após sua autorização para planejar, esta versão fará parte dos critérios da sprint. Nenhum trabalho começa agora.',
          ),
        ) +
        footer(back(), button('reserve', t('Reserve for next plan', 'Reservar para o plano'), true))
      )
    if (page === 'confirm' && preview) {
      const p = target(preview.repo)!
      return (
        headline(t('Review one request', 'Revise uma consulta')) +
        prompt(e(p.label) + ' · ' + k.role(preview.role)[1] + ' → ' + e(p.host + ' · ' + p.model)) +
        `<pre>${e(preview.prompt)}</pre>` +
        hint(demo ? t('Fictional reply. No network.', 'Resposta fictícia, sem rede.') : k.notice(p)) +
        footer(
          back(),
          button(
            'ask',
            demo ? t('Simulate reply', 'Simular resposta') : t('Send once', 'Enviar uma vez'),
            true,
          ),
        )
      )
    }
    if (page === 'record') {
      return (
        headline(t('What did you observe?', 'O que você observou?')) +
        prompt(e(v.proof)) +
        `<label>${t('What was tested?', 'O que foi testado?')}<select id="st-test">${k
          .progress(s, v)
          .required.map((id) => option(id, name(id), repo))
          .join('')}</select></label>
    <label>${t('Result', 'Resultado')}<select id="st-outcome">${option('', t('Choose…', 'Escolha…'), result)}${option('pass', t('Passed', 'Passou'), result)}${option('fail', t('Failed', 'Falhou'), result)}</select></label>
    <label>${t('Evidence reference and observation', 'Referência da prova e observação')}<textarea rows="3" maxlength="360" id="st-note">${e(note)}</textarea></label>` +
        hint(
          t(
            'This manual record cannot approve a delivery.',
            'Um registro manual não aprova uma entrega.',
          ),
        ) +
        footer(back(), button('log', t('Save result', 'Salvar resultado'), true))
      )
    }
    return saved(v)
  }

  function draw(keep = false) {
    const scroll = modal.scrollTop
    const focus = keep ? document.activeElement : null
    const selector =
      focus instanceof HTMLInputElement
        ? 'input[name="' + focus.name + '"][value="' + CSS.escape(focus.value) + '"]'
        : focus?.id
          ? '#' + focus.id
          : ''
    const library =
      ready && s.history.length
        ? `<div class="st-library"><select aria-label="${t('Saved versions', 'Versões salvas')}" id="st-library">${['rule', 'scope', 'roles'].includes(page) ? option('', t('Saved versions', 'Versões salvas'), '') : ''}${s.history.map((x) => option(k.link(x), 'v' + x.version + ' · ' + x.rule.slice(0, 70), ['rule', 'scope', 'roles'].includes(page) ? '' : selected)).join('')}</select>${button('new', t('+ New rule', '+ Nova regra'))}</div>`
        : ''
    const queued = ready && s.projects.find((p) => p.queuedRule && p.queued !== selected)
    if (!modal.querySelector('.st-head'))
      modal.innerHTML = `<div class="st-head cp-head">${sky().replaceAll('id="', 'id="st-').replaceAll('url(#', 'url(#st-')}
    <div><small>${icon('layers')} ${demo ? t('Local demo · data resets on reload', 'Demonstração · recarregar apaga os dados') : t('Local library', 'Biblioteca local')}</small>
    <b>${t('Instruction studio', 'Ateliê de instruções')}</b></div><button data-st="close" aria-label="${t('Close', 'Fechar')}">${icon('cross')}</button></div>
    <div class="st-main"></div>`
    const main = modal.querySelector<HTMLElement>('.st-main')!
    main.setAttribute('aria-busy', String(busy))
    main.innerHTML = `${library}${queued && page !== 'remove' ? footer(e(queued.queuedRule!), button('unlink', t('Unlink', 'Remover reserva'))) : ''}
    ${message ? `<div role="alert" class="st-error">${e(message)}${button('reload', t('Reload', 'Recarregar'))}</div>` : ''}
    ${body()}<div role="status" class="st-loading">${busy ? t('Working…', 'Aguarde…') : ''}</div>`
    if (busy)
      for (const field of modal.querySelectorAll<HTMLInputElement>(
        'button:not([data-st="close"]),input,textarea,select',
      ))
        field.disabled = true
    if (keep) {
      modal.scrollTop = scroll
      if (selector) modal.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
    } else {
      modal.scrollTop = 0
      modal.querySelector<HTMLElement>('#studio-title')?.focus({ preventScroll: true })
    }
  }
  async function perform(a?: Action, team = false) {
    if (busy) return
    busy = true
    message = ''
    draw(true)
    try {
      const value = await api(a)
      if ('preview' in value) {
        preview = value.preview
        page = 'confirm'
      } else {
        s = value
        ready = true
        if (!a || a.action === 'save') {
          if (s.history.length) select(s.history[0])
          else {
            selected = ''
            start()
          }
          if (team) page = 'team'
        } else {
          const chosen = current()
          if (chosen) {
            page = 'saved'
            if (repo === '*') repo = chosen.scope[0]
          } else start()
        }
      }
    } catch (err) {
      message = k.error((err as Error).message)
      if (a?.action === 'ask') {
        page = 'saved'
        preview = undefined
      }
    } finally {
      busy = false
      draw()
      if (a?.action === 'ask' || a?.action === 'record') {
        const history = modal.querySelector('details')
        if (history && !message) {
          history.open = true
          history.scrollIntoView({ block: 'nearest' })
        }
      }
    }
  }
  opener.addEventListener('click', () => {
    if (modal.open) return
    const team = opener.dataset.page === 'team'
    delete opener.dataset.page
    english = document.documentElement.lang === 'en'
    k = studioKit(english)
    if (!busy) modal.replaceChildren()
    modal.showModal()
    if (busy) return
    ready = false
    void perform(undefined, team)
  })
  modal.addEventListener('input', (ev) => {
    const field = ev.target as HTMLInputElement
    if (field.id === 'st-rule') draft.rule = field.value
    if (field.id === 'st-proof') draft.proof = field.value
    if (field.id === 'st-note') note = field.value
  })
  modal.addEventListener('change', (ev) => {
    // The input handler already captured text. Replacing the button on blur drops its click.
    if (ev.target instanceof HTMLTextAreaElement) return
    const input = ev.target as HTMLInputElement
    if (input.name === 'roles' || input.name === 'scope') {
      draft[input.name] = [...modal.querySelectorAll<HTMLInputElement>('input:checked')].map(
        (x) => x.value,
      )
      if (input.name === 'scope' && !editing)
        draft.roles = k.recommend(
          draft.topic,
          s.projects.filter((x) => draft.scope.includes(x.id)),
        )
    }
    if (input.id === 'st-library' && input.value)
      select(s.history.find((x) => k.link(x) === input.value)!)
    if (['st-project', 'st-test'].includes(input.id)) repo = input.value
    if (input.id === 'st-role') role = input.value
    if (input.id === 'st-outcome') result = input.value
    draw(true)
  })
  modal.addEventListener('click', (ev) => {
    const btn = (ev.target as Element).closest('button')
    if (!btn) return
    const action = btn.dataset.st
    if (action === 'close') return close()
    if (busy) return
    const v = current()
    message = ''
    if (btn.dataset.template) {
      const x = k.templates.find((x) => x.id === btn.dataset.template)!
      draft.topic = x.id
      draft.rule = x.rule
      draft.proof = x.proof
      draft.roles = k.recommend(
        x.id,
        s.projects.filter((p) => draft.scope.includes(p.id)),
      )
      draw(true)
      return
    }
    switch (action) {
      case 'reload':
        ready = false
        void perform()
        return
      case 'new':
        start()
        break
      case 'edit':
        start(v)
        break
      case 'back':
        if (page === 'roles') page = 'scope'
        else if (page === 'scope') page = 'rule'
        else if (v) select(v)
        else start()
        break
      case 'scope':
        draft.rule = draft.rule.replace(/[\r\n]+/g, ' ').trim()
        draft.proof = draft.proof.replace(/[\r\n]+/g, ' ').trim()
        if (Math.min(draft.rule.length, draft.proof.length) < 3) message = k.error('STUDIO_INPUT')
        else page = 'scope'
        break
      case 'roles':
        page = 'roles'
        break
      case 'save':
        void perform({ action, key: editing, draft })
        return
      case 'preview':
        void perform({ action, repo, role, language: english ? 'en' : 'pt-BR' })
        return
      case 'ask':
        if (preview) void perform({ action, repo, ticket: preview.ticket })
        return
      case 'pin':
        page = 'pin'
        break
      case 'unlink':
        repo = s.projects.find((p) => p.queuedRule)!.id
        page = 'remove'
        break
      case 'remove':
        page = 'remove'
        break
      case 'unpin':
        void perform({ action, repo, key: s.multi ? selected : '' })
        return
      case 'reserve':
        void perform({ action: 'pin', repo })
        return
      case 'try':
        simulated = true
        draw(true)
        return
      case 'record':
        page = 'record'
        note = ''
        result = ''
        break
      case 'log':
        if (!result || note.trim().length < 3) {
          message = k.error('STUDIO_INPUT')
          break
        }
        void perform({
          action: 'record',
          kind: result,
          repo,
          note: note.replace(/[\r\n]+/g, ' ').trim(),
        })
        return
    }
    draw()
  })
}
