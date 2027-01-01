// The browser can only select or narrow pre-existing grants. It never takes an API key.
declare const createMcpPanel: typeof import('./mcp.mjs').createMcpPanel
declare const demoServers: typeof import('./mcp.mjs').demoServers
type AccessView = {
  mcp: ReturnType<typeof demoServers>
  last?: { at: string; provider: string; bytes: number; purpose: string }
  revision: string
  selected: string
  mode: 'local' | 'list'
  providers: { id: string; host: string; model: string; afk: boolean; vault: boolean }[]
  github: null | { repo: string; level: 'pr' | 'merge' }
  cleanupPending?: boolean
}
type GrantChange = { action: 'local' | 'select' | 'revoke' | 'disconnect' | 'limit'; id?: string }
export function mountConnections(
  session: string,
  demo: boolean,
  portable: boolean,
  escape: (s: string) => string,
  icon: (
    name:
      | 'shield'
      | 'agent'
      | 'branch'
      | 'cross'
      | 'code'
      | 'history'
      | 'clarity'
      | 'terminal'
      | 'layers'
      | 'check'
      | 'overview'
      | 'next'
      | 'pipeline'
      | 'tool'
      | 'activity'
      | 'board',
  ) => string,
  sky: () => string,
) {
  const opener = document.getElementById('privacyButton')
  if (!opener) return
  if (portable) {
    opener.hidden = true
    return
  }
  const modal = document.createElement('dialog')
  modal.id = 'connections'
  modal.setAttribute('aria-labelledby', 'privacyTitle')
  modal.setAttribute('translate', 'no')
  document.body.append(modal)
  const t = (en: string, pt: string) => (document.documentElement.lang === 'en' ? en : pt)
  const catalog = () =>
    [
      [
        'local',
        t('Local model', 'Modelo local'),
        t('Isolated Docker · GGUF', 'Docker isolado · GGUF'),
        'terminal',
      ],
      ['codex', 'Codex', t('Official login · App Server', 'Conta oficial · App Server'), 'code'],
      ['claude', 'Claude', 'Anthropic API', 'clarity'],
      ['opencode', 'OpenCode', 'Inference API', 'overview'],
      ['private', t('Private API', 'API privada'), 'HTTPS · Chat Completions', 'layers'],
      [
        'free',
        t('Free API', 'API gratuita'),
        t('Check retention and limits', 'Confira retenção e limites'),
        'activity',
      ],
      ['github', 'GitHub', t('Delivery permissions', 'Permissões de entrega'), 'branch'],
    ] as const
  let state: AccessView | undefined = demo
    ? {
        revision: 'demo',
        mcp: demoServers(),
        mode: 'list',
        selected: 'codex',
        github: { repo: 'demo/aurora', level: 'pr' },
        providers: [
          { id: 'local', model: 'aurora.gguf', host: 'Docker · GGUF', afk: false, vault: false },
          { id: 'codex', host: 'OpenAI', model: 'demo-codex', afk: true, vault: false },
          { id: 'private', host: 'models.example.org', model: 'team-demo', afk: false, vault: true },
        ],
      }
    : undefined
  let mcpOpen = false
  const panel = createMcpPanel(modal, demo, t, escape, icon, async (body) => {
    const response = await fetch('/connections/mcp', {
      headers: { 'X-Fabrica': session, 'Content-Type': 'application/json' },
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      body: JSON.stringify({ ...body, revision: state?.revision }),
      signal: AbortSignal.timeout(26000),
    })
    const { preview, output, code, ...next } = await response.json()
    if (response.status === 409)
      warning =
        code === 'MCP_CHANGED'
          ? t(
              'Tool changed. Permissions reset. Review again in K → M.',
              'Ferramenta alterada. Permissões revogadas. Confira em K → M.',
            )
          : t(
              'Settings changed. Refresh before continuing.',
              'Ajustes alterados. Atualize antes de continuar.',
            )
    if (!response.ok) throw Error('MCP')
    state = next as AccessView
    return { preview, output, cleanupPending: next.cleanupPending }
  })
  let detail = '',
    pending: GrantChange | undefined,
    busy = false,
    warning = '',
    message = ''
  const label = () => t('Connections & privacy', 'Conexões e privacidade')
  function render() {
    const project = escape(
      document.querySelector('.project-mark b')?.textContent || t('This project', 'Este projeto'),
    )
    const close = t('Close', 'Fechar'),
      refresh = t('Refresh permissions', 'Atualizar permissões')
    const head = `<div class="cp-head">${sky().replaceAll('id="', 'id="cp-').replaceAll('url(#', 'url(#cp-')}
    <div><small>${icon('shield')} ${project} · ${demo ? t('Offline demo', 'Simulação local') : t('Project settings', 'Ajustes do projeto')}</small><h2 id="privacyTitle">${label()}</h2></div>
    <button data-cp="close" aria-label="${close}" title="${close}">${icon('cross')}</button></div>`
    const reload = `<button data-cp="refresh">${icon('history')}${refresh}</button>`
    if (warning || !state) {
      modal.innerHTML =
        head +
        `<div class="cp-empty" role="status">${warning || t('Loading…', 'Carregando…')}${busy ? '' : reload}</div>`
      return
    }
    const tabs = `<div class="mc-tabs"><button data-cp="providers" aria-pressed="${!mcpOpen}">${icon('layers')}${t('AI & delivery', 'IA e entrega')}</button><button data-cp="mcp" aria-pressed="${mcpOpen}">${icon('tool')}${t('MCP tools', 'Ferramentas MCP')} <span>${state.mcp.filter((s) => s.enabled).length || t('Off', 'Off')}</span></button></div>`
    if (mcpOpen) {
      modal.innerHTML = head + tabs + panel.render(state.mcp, state.mode === 'local')
      return
    }
    const p = state,
      rows = catalog(),
      selected = rows.find((x) => x[0] === detail) ?? rows[0],
      [id, title, subtitle, glyph] = selected
    const git = id === 'github',
      local = id === 'local',
      active = p.selected === id
    const v = p.providers.find((x) => x.id === id)
    const connected = git ? !!p.github : !!v
    const chip = (text: string, kind: string = '') => `<span class="cp-chip ${kind}">${text}</span>`
    const row = ([key, name, sub, pic]: (typeof rows)[number]) => {
      const grant = p.providers.find((x) => x.id === key),
        delivery = key === 'github'
      const activeChoice = delivery ? !!p.github : key === p.selected && (!!grant || key === 'local')
      const tag = delivery
        ? p.github?.level === 'merge'
          ? 'Merge'
          : p.github
            ? 'PR'
            : t('Off', 'Inativo')
        : activeChoice
          ? key === 'local'
            ? t('Local', 'Local')
            : t('Selected', 'Em uso')
          : grant
            ? t('Allowed', 'Permitido')
            : t('Set up', 'Configurar')
      return `<button class="cp-provider" data-cp="${key}" aria-pressed="${id === key}">
      <i>${icon(pic)}</i><span>${name}<small>${escape(delivery ? (p.github?.repo ?? sub) : (grant?.model ?? sub))}</small></span>${chip(tag, activeChoice ? 'cp-active' : '')}${icon('next')}</button>`
    }
    const actions: Record<GrantChange['action'], string> = {
      select: t('Use for this project', 'Usar neste projeto'),
      local: t('Use on device only', 'Usar só nesta máquina'),
      revoke: t('Revoke access', 'Revogar acesso'),
      limit: t('Limit to pull requests', 'Limitar a PRs'),
      disconnect: t('Disable publishing', 'Desativar publicação'),
    }
    const act = (action: GrantChange['action'], primary = false) =>
      `<button data-cp="${action === 'local' ? 'local-action' : action}" class="${primary ? 'cp-primary' : ''}">${actions[action]}</button>`
    const info = (key: string, value: string) =>
      `<div class="cp-info"><small>${key}</small>${escape(value)}</div>`
    const status = git
      ? p.github?.level === 'merge'
        ? t('Merge by rules', 'Merge por regras')
        : p.github
          ? t('Up to PR', 'Até o PR')
          : t('Publishing disabled', 'Publicação desativada')
      : local && !v
        ? t('Local model not set up', 'Modelo local não configurado')
        : active
          ? t('Selected for this project', 'Selecionado para o projeto')
          : connected
            ? t('Allowed · Inactive', 'Permitido · Inativo')
            : t('No permission', 'Sem permissão')
    const detailText = git
      ? t(
          'Publishing needs a separate run request. Changing the AI destination leaves GitHub access unchanged.',
          'A publicação exige um pedido na execução. Trocar o destino da IA mantém a permissão do GitHub.',
        )
      : local
        ? t(
            'Remote AI is suspended in local mode. The model runs without a network or project mount. GitHub and notifications are separate.',
            'O modo local suspende a IA remota. O modelo roda sem rede e sem montar a pasta do projeto. GitHub e avisos são independentes.',
          )
        : id === 'codex'
          ? t(
              'Sign in using codex login. Codex manages the session. AFK requires additional approval in the CLI.',
              'Use codex login. O Codex gerencia a sessão. A execução AFK exige permissão adicional no CLI.',
            )
          : t(
              'Use a dedicated API credential. Check billing, retention and usage limits with the provider.',
              'Use uma credencial de API dedicada. Confira custos, retenção e limites com o provedor.',
            )
    const sent = git
      ? t('Branch, commits and pull request', 'Branch, commits e pull request')
      : id === 'codex'
        ? t(
            'Project files, instructions, skills and task context',
            'Arquivos do projeto, instruções, skills e contexto da tarefa',
          )
        : t(
            'Source document, derived documents, branch and project summary',
            'Documento de origem, derivados, branch e resumo do projeto',
          )
    const instructions = t('Open K in the Factory CLI or run', 'Abra K no CLI da Factory ou execute')
    const notice =
      pending?.action === 'select'
        ? t(
            'Future requests can send the listed data to this destination.',
            'As próximas solicitações poderão enviar os dados indicados a esse destino.',
          )
        : pending?.action === 'local'
          ? t(
              'Pause remote AI and remote MCP servers? Saved permissions are kept.',
              'Suspender IA e MCPs remotos neste projeto? As permissões serão mantidas.',
            )
          : t(
              'This changes future operations. Already sent data cannot be recalled.',
              'A mudança vale para as próximas operações. Dados já enviados não podem ser recuperados.',
            )
    const controls = pending
      ? `<div class="cp-confirm" role="alert"><b>${actions[pending.action]} · ${title}</b><p>${notice}</p>
       <button data-cp="cancel">${t('Cancel', 'Cancelar')}</button><button data-cp="confirm" class="cp-primary">${t('Confirm', 'Confirmar')}</button></div>`
      : `${!connected ? `<div class="cp-setup">${instructions}<code>factory --connections</code>${t('in the project root. Never paste keys in the dashboard.', 'na raiz do projeto. Nunca cole chaves no painel.')}</div>` : ''}
       ${
         git
           ? (p.github?.level === 'merge' ? act('limit', true) : '') +
             (p.github ? act('disconnect') : '')
           : (!active && (local || v) ? act(local ? 'local' : 'select', true) : '') +
             (v ? act('revoke') : '')
       }`
    modal.innerHTML =
      head +
      tabs +
      `<div class="cp-grid"><section>
      <div class="cp-line"><h3>${t('AI processing', 'Processamento por IA')}</h3>${chip(p.mode === 'local' ? t('On device only', 'Só nesta máquina') : t('Project allowlist', 'Lista do projeto'), 'cp-policy')}</div>
      <div class="cp-list">${rows.slice(0, -1).map(row).join('')}</div>
      <div class="cp-line cp-delivery"><h3>${t('Delivery', 'Entrega')}</h3><small>${t('Independent policy', 'Política independente')}</small></div>
      ${row(rows[6])}</section>
      <section class="cp-details" aria-label="${title}">
      <h3>${t('Before sharing', 'Antes do envio')}</h3>
      <div class="cp-flow"><span><i>${icon('layers')}</i>${project}</span><em></em><span><i>${icon(glyph)}</i>${title}</span></div>
      <div class="cp-status ${(git ? connected : active && v) ? 'cp-ok' : ''}">${status}</div>
      <p>${detailText}</p>
      ${info(t('Destination', 'Destino'), git ? (p.github?.repo ?? 'github.com') : v ? v.host + ' · ' + v.model : subtitle)}
      ${v ? info(t('Access', 'Acesso'), (v.afk ? t('Planning and AFK', 'Planejamento e AFK') : t('Planning only', 'Só planejamento')) + (v.vault ? t(' · OS vault', ' · Cofre do sistema') : '')) : ''}
      ${info(local ? t('Local input', 'Entrada local') : t('Data in scope', 'Dados no escopo'), sent)}
      ${p.last?.provider === id ? info(t('Last prompt attempt', 'Última tentativa de envio do prompt'), p.last.bytes + ' B · ' + p.last.purpose + ' · ' + new Date(p.last.at).toLocaleString(t('en', 'pt-BR'))) : ''}
      <div class="cp-actions">${controls}</div>
      </section></div>
      <div class="cp-foot"><span role="status">${message || (demo ? t('Fictional data. Changes stay in this page.', 'Dados fictícios. Alterações ficam nesta página.') : t('No automatic fallback. Changes apply to this checkout.', 'Sem troca automática de provedor. Alterações valem para esta cópia.'))}</span>${demo ? '' : reload}</div>`
  }
  function simulate({ action, id }: GrantChange) {
    if (!state) return
    if (action === 'disconnect') state.github = null
    if (action === 'limit' && state.github) state.github.level = 'pr'
    if (action === 'revoke') state.providers = state.providers.filter((x) => x.id !== id)
    if (action === 'select' && id) {
      state.selected = id
      state.mode = 'list'
    }
    if (action === 'local' || (action === 'revoke' && state.selected === id)) {
      state.mode = 'local'
      state.selected = 'local'
      for (const s of state.mcp) if (s.kind === 'https') s.enabled = false
    }
  }
  async function sync(change?: GrantChange) {
    if (busy) return
    busy = true
    warning = ''
    message = ''
    pending = undefined
    modal.setAttribute('aria-busy', 'true')
    if (!state) render()
    try {
      if (demo) {
        if (change) simulate(change)
      } else {
        const response = await fetch('/connections', {
          headers: { 'X-Fabrica': session, ...(change ? { 'Content-Type': 'application/json' } : {}) },
          method: change ? 'POST' : 'GET',
          credentials: 'omit',
          cache: 'no-store',
          redirect: 'error',
          body: change ? JSON.stringify({ ...change, revision: state?.revision }) : undefined,
          signal: AbortSignal.timeout(16000),
        })
        if (response.status === 409) {
          warning = t(
            'Settings changed or unavailable. Refresh and review before continuing.',
            'Ajustes alterados ou indisponíveis. Atualize e confira antes de continuar.',
          )
          return
        }
        if (!response.ok) throw Error()
        state = (await response.json()) as AccessView
      }
      if (!change) detail = state?.selected || 'local'
      else
        message = state?.cleanupPending
          ? t(
              'Access revoked. Check the remaining OS vault entry.',
              'Acesso revogado. Confira a entrada restante no cofre do sistema.',
            )
          : demo
            ? t('Demo updated. No account contacted.', 'Simulação atualizada. Nenhuma conta acessada.')
            : t('Project permissions updated.', 'Permissões do projeto atualizadas.')
    } catch {
      warning = t(
        'Access unavailable. Check K in a local project and refresh.',
        'Acesso indisponível. Confira K no projeto local e atualize.',
      )
    } finally {
      busy = false
      modal.removeAttribute('aria-busy')
      render()
    }
  }
  modal.onclick = (e) => {
    const button = (e.target as Element).closest('button')
    const cmd = button?.dataset.cp
    if (button?.dataset.mcp && state && mcpOpen && !busy && !panel.busy()) {
      if (button.dataset.mcp === 'sync') {
        panel.reset()
        void sync()
      } else void panel.click(button, state.mcp, render)
      return
    }
    if (!cmd) return
    if (cmd === 'close') {
      modal.close()
      return
    }
    if (busy || panel.busy()) return
    if (cmd === 'providers' || cmd === 'mcp') {
      panel.reset()
      mcpOpen = cmd === 'mcp'
      pending = undefined
      message = ''
      render()
      modal.querySelector<HTMLElement>('.mc-tabs [aria-pressed=true]')?.focus({ preventScroll: true })
      return
    }
    if (cmd === 'refresh') {
      void sync()
      return
    }
    if (cmd === 'confirm' && pending) {
      void sync(pending)
      return
    }
    pending = undefined
    message = ''
    if (catalog().some((x) => x[0] === cmd)) detail = cmd
    if (cmd === 'select' || cmd === 'revoke') pending = { action: cmd, id: detail }
    if (cmd === 'local-action') pending = { action: 'local' }
    if (cmd === 'limit' || cmd === 'disconnect') pending = { action: cmd }
    render()
    const next = modal.querySelector<HTMLElement>(
      pending ? '[data-cp=cancel]' : '[data-cp="' + detail + '"]',
    )
    next?.focus({ preventScroll: true })
    if (matchMedia('(max-width: 720px)').matches)
      modal.querySelector(pending ? '.cp-actions' : '.cp-details')?.scrollIntoView({ block: 'nearest' })
  }
  modal.onclose = () => {
    if (modal.open) return
    panel.reset()
    modal.replaceChildren()
  }
  opener.onclick = () => {
    mcpOpen = opener.dataset.page === 'mcp'
    delete opener.dataset.page
    panel.reset()
    if (!modal.open) {
      modal.showModal()
      modal.scrollTop = 0
    }
    void sync()
  }
}
