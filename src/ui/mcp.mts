type ServerView = ReturnType<typeof import('../lib/mcp-policy.mjs').mcpView>[number]
type Preview = { ticket: string; args: string; expires: number }
type ToolReply = { preview?: Preview; output?: string; cleanupPending?: boolean }
type Action = {
  id: string
  action: string
  tool?: string
  ticket?: string
  args?: unknown
  confirm?: string
}
type Translate = (en: string, pt: string) => string
export function demoServers(): ServerView[] {
  const ticket = { name: 'ticket', type: 'string', required: true }
  return [
    {
      id: 'sprint',
      kind: 'https',
      host: 'issues.example.org',
      enabled: true,
      vault: true,
      tools: [
        { name: 'tickets.get', read: true, allowed: true, fields: [ticket] },
        {
          name: 'tickets.comment',
          read: false,
          allowed: true,
          fields: [ticket, { name: 'text', type: 'string', required: true }],
        },
        { name: 'tickets.close', read: false, allowed: false, fields: [ticket] },
      ],
    },
    {
      id: 'docs',
      kind: 'docker',
      host: 'sha256:ad754e82ef20',
      enabled: true,
      vault: false,
      tools: [
        {
          name: 'docs.search',
          read: true,
          allowed: true,
          fields: [{ name: 'query', type: 'string', required: true }],
        },
      ],
    },
  ]
}

export function createMcpPanel(
  modal: HTMLDialogElement,
  demo: boolean,
  t: Translate,
  esc: (v: string) => string,
  icon: (
    s: 'history' | 'layers' | 'branch' | 'terminal' | 'shield' | 'check' | 'tool' | 'next' | 'code',
  ) => string,
  request: (body: Action) => Promise<ToolReply>,
) {
  let id = '',
    name = '',
    decision = '',
    error = '',
    notice = '',
    draft = ''
  let preview: Preview | undefined,
    output: string | undefined,
    expiry: ReturnType<typeof setTimeout> | undefined
  let working = false,
    epoch = 0
  function reset() {
    epoch++
    clearTimeout(expiry)
    preview = output = undefined
    draft = decision = error = notice = ''
  }
  const button = (k: string, text: string, primary = false) =>
    `<button data-mcp="${k}" class="${primary ? 'cp-primary' : ''}">${text}</button>`
  const help = () =>
    `<div class="mc-setup"><b>${icon('terminal')} ${t('Set up in Factory CLI', 'Configurar no CLI da Factory')}</b><code>factory --connections</code><p>${t('Press M in the project root. Add a server with A or select one to manage access.', 'Na raiz do projeto, pressione M. Use A para adicionar um servidor ou escolha um para ajustar o acesso.')}</p></div>`
  function render(servers: ServerView[], local: boolean) {
    const s = servers.find((v) => v.id === id) ?? servers[0]
    const refresh = button('sync', icon('history') + t('Sync settings', 'Atualizar ajustes'))
    const foot = `<div class="cp-foot"><span role="status">${demo ? t('Offline simulation · No network traffic', 'Simulação local · Sem tráfego de rede') : t('Only the native CLI can grant access.', 'Só o CLI nativo pode conceder acesso.')}</span>${refresh}</div>`
    if (!s)
      return `<div class="cp-grid mc-grid"><section class="cp-details"><div class="cp-line"><h3>${t('No MCP servers', 'Nenhum servidor MCP')}</h3><span class="cp-chip">${t('Off', 'Desligado')}</span></div>
   <p>${t('Connect a trusted tool to look up a ticket or check documentation. Each tool starts blocked.', 'Conecte uma ferramenta confiável para consultar tickets ou documentação. Toda ferramenta começa bloqueada.')}</p>
   <div class="cp-status">${local ? t('On device only · Isolated Docker images', 'Só nesta máquina · Imagens Docker isoladas') : t('HTTPS or isolated Docker', 'HTTPS ou Docker isolado')}</div></section><section>${help()}</section></div>${foot}`
    const tool = s.tools.find((v) => v.name === name) ?? s.tools[0]
    id = s.id
    name = tool?.name ?? ''
    const locked = !s.enabled || !tool?.allowed
    const actionTitle = (cmd: string) =>
      cmd === 'pause'
        ? t('Pause server', 'Pausar servidor')
        : cmd === 'remove'
          ? t('Remove server', 'Remover servidor')
          : cmd === 'refresh'
            ? t('Refresh catalog', 'Atualizar catálogo')
            : t('Revoke tool', 'Revogar ferramenta')
    const flag = (v: ServerView) =>
      !v.enabled
        ? t('Paused', 'Pausado')
        : `${v.tools.filter((x) => x.allowed).length}/${v.tools.length}`
    const cards = servers
      .map(
        (v, i) =>
          `<button class="cp-provider" data-mcp="server" data-index="${i}" aria-pressed="${s === v}"><i>${icon(v.kind === 'docker' ? 'terminal' : 'branch')}</i><span>${esc(v.id)}<small>${v.kind === 'docker' ? 'Docker' : 'HTTPS'} · ${esc(v.host)}</small></span><span class="cp-chip ${v.enabled ? 'cp-active' : ''}">${flag(v)}</span>${icon('next')}</button>`,
      )
      .join('')
    const badge = (x: ServerView['tools'][number]) =>
      !x.allowed
        ? t('Blocked', 'Bloqueada')
        : x.read
          ? t('Read', 'Leitura')
          : t('Confirm write', 'Confirmar escrita')
    const fields =
      tool?.fields.map((f) => esc(f.name) + (f.required ? '' : '?') + ' · ' + esc(f.type)).join('   ') ||
      '{}'
    const example = JSON.stringify(
      Object.fromEntries(
        (tool?.fields ?? [])
          .filter((f) => f.required)
          .map((f) => [
            f.name,
            f.type === 'string'
              ? f.name === 'ticket'
                ? 'T06'
                : '…'
              : f.type === 'boolean'
                ? true
                : f.type === 'array'
                  ? []
                  : f.type === 'object'
                    ? {}
                    : 1,
          ]),
      ),
      null,
      2,
    )
    const review = t('Review request', 'Revisar envio')
    const cancel = button('cancel', t('Cancel', 'Cancelar'))
    const controls = () => {
      if (working) return `<p role="status">${t('Checking…', 'Verificando…')}</p>`
      if (decision)
        return `<div class="cp-confirm" role="alert"><b>${actionTitle(decision)} · ${esc(decision === 'disable' ? name : id)}</b><p>${decision === 'refresh' ? t('Contact this server? Changed definitions lose access.', 'Consultar este servidor? Definições alteradas perdem acesso.') : decision === 'remove' ? t('Remove permissions and the dedicated key?', 'Remover permissões e a chave exclusiva?') : t('To restore access, use K → M in the CLI.', 'Para restaurar o acesso, use K → M no CLI.')}</p>${cancel}${button('apply', t('Confirm', 'Confirmar'), true)}</div>`
      if (preview)
        return `<div class="mc-call"><b>${t('Exact arguments · One use · 60 s', 'Argumentos exatos · Um uso · 60 s')}</b><pre>${esc(preview.args)}</pre>${tool.read ? '' : `<label>${t('May change data. Type', 'Pode alterar dados. Digite')} <strong>${esc(name)}</strong><input id="mc-confirm" spellcheck="false" autocomplete="off"></label>`}<div>${cancel}${button('run', tool.read ? t('Send once', 'Enviar uma vez') : t('Confirm write', 'Confirmar escrita'), true)}</div></div>`
      if (output !== undefined)
        return `<div class="mc-call"><b>${t('External result · Untrusted text', 'Resultado externo · Texto não confiável')}</b><pre dir="auto">${esc(output || t('No text returned', 'Sem retorno em texto'))}</pre>${button('clear', t('Clear result', 'Limpar resultado'))}</div>`
      if (locked)
        return `<p>${!s.enabled && local && s.kind === 'https' ? t('Remote servers stay paused in local mode.', 'Servidores remotos ficam suspensos no modo local.') : t('Review this permission in the native terminal.', 'Revise esta permissão no terminal nativo.')}</p>${help()}`
      return `<label>${t('JSON arguments', 'Argumentos JSON')}<small>${fields}</small><textarea id="mc-args" spellcheck="false" autocomplete="off" rows="3" maxlength="4096" placeholder="${esc(example)}">${esc(draft)}</textarea></label><p>${t('Never enter credentials. Only these arguments go to the tool.', 'Nunca insira credenciais. Só estes argumentos vão para a ferramenta.')}</p>
   <div class="mc-buttons">${button('disable', actionTitle('disable'))}${button('preview', review, true)}</div>`
    }
    return `<div class="cp-grid mc-grid"><section><div class="cp-line"><h3>${t('Project servers', 'Servidores do projeto')}</h3><span class="cp-chip cp-policy">${local ? t('Local only', 'Só local') : t('Manual use', 'Uso manual')}</span></div>
   <div class="cp-list mc-scroll">${cards}</div>
   <div class="cp-line cp-delivery"><h3>${t('Tools', 'Ferramentas')} · ${esc(id)}</h3><small>${t('Permission per tool', 'Permissão individual')}</small></div>
   <div class="mc-tools mc-scroll">${s.tools.map((x, i) => `<button data-mcp="tool" data-index="${i}" aria-pressed="${tool === x}">${icon(!x.allowed ? 'shield' : x.read ? 'layers' : 'code')} <span>${esc(x.name)}</span><span class="cp-chip ${x.allowed ? (x.read ? 'cp-active' : 'cp-policy') : ''}">${badge(x)}</span></button>`).join('') || `<p>${t('Empty catalog', 'Catálogo vazio')}</p>`}</div>
   <div class="mc-buttons">${s.enabled ? button('refresh', actionTitle('refresh')) + button('pause', t('Pause', 'Pausar')) : ''}${button('remove', t('Remove', 'Remover'))}</div></section>
   <section class="cp-details"><div class="cp-line"><h3>${t('Request details', 'Detalhes da consulta')}</h3><small>${s.vault ? t('System vault', 'Cofre do sistema') : s.kind === 'docker' ? t('No network', 'Sem rede') : 'HTTPS'}</small></div>
   <div class="cp-flow"><span><i>${icon('tool')}</i>${esc(name || id)}</span><em></em><span><i>${icon(s.kind === 'docker' ? 'terminal' : 'branch')}</i>${esc(s.host)}</span></div>
   <div class="cp-status ${!locked && tool.read ? 'cp-ok' : ''}">${locked ? t('Access disabled', 'Acesso desativado') : tool.read ? t('Read access declared by the server. Verify the destination.', 'Leitura declarada pelo servidor. Confira o destino.') : t('This operation may write data. Confirm each use.', 'Esta operação pode gravar dados. Confirme cada uso.')}</div>
   <div class="cp-actions">${controls()}${error ? `<p class="mc-error" role="alert">${error}</p>` : ''}${notice ? `<p role="status">${notice}</p>` : ''}</div></section></div>${foot}`
  }
  async function click(b: HTMLButtonElement, servers: ServerView[], paint: () => void) {
    const cmd = b.dataset.mcp!
    const s = servers.find((x) => x.id === id)
    if (!s || working) return
    const op = cmd === 'apply' ? decision : cmd
    let body: Action = { id, action: op }
    const token = epoch
    error = notice = ''
    const input = modal.querySelector<HTMLTextAreaElement>('#mc-args')
    if (input) draft = input.value
    try {
      if (cmd === 'server' || cmd === 'tool' || cmd === 'clear' || (cmd === 'cancel' && !preview)) {
        reset()
        if (cmd === 'server') {
          id = servers[Number(b.dataset.index)].id
          name = ''
        }
        if (cmd === 'tool') name = s.tools[Number(b.dataset.index)].name
      } else if (['pause', 'disable', 'refresh', 'remove'].includes(cmd)) decision = cmd
      else {
        if (op === 'preview') {
          body.tool = name
          try {
            body.args = JSON.parse(draft || '{}')
          } catch {
            throw Error('INPUT')
          }
        }
        if (op === 'disable') body.tool = name
        if (op === 'run' || op === 'cancel') {
          if (!preview || Date.now() >= preview.expires) throw Error('EXPIRED')
          body.ticket = preview.ticket
          if (op === 'run') {
            body.confirm = modal.querySelector<HTMLInputElement>('#mc-confirm')?.value || ''
            if (!s.tools.find((x) => x.name === name)?.read && body.confirm !== name)
              throw Error('CONFIRM')
          }
        }
        if (op === 'run' || op === 'cancel') clearTimeout(expiry)
        working = true
        decision = ''
        paint()
        let reply: ToolReply = {}
        if (demo) {
          if (op === 'preview')
            reply.preview = {
              args: JSON.stringify(body.args),
              ticket: 'demo',
              expires: Date.now() + 60000,
            }
          if (op === 'run')
            reply.output =
              name === 'tickets.get'
                ? t(
                    'T06 · In review · 2 changes requested',
                    'T06 · Em revisão · 2 correções solicitadas',
                  )
                : t('Simulated result · No data sent', 'Resultado simulado · Nenhum dado enviado')
          if (op === 'pause') s.enabled = false
          if (op === 'remove') servers.splice(servers.indexOf(s), 1)
          if (op === 'disable') s.tools.find((x) => x.name === name)!.allowed = false
        } else reply = await request(body)
        if (epoch !== token) return
        reset()
        preview = reply.preview
        output = reply.output
        if (preview)
          expiry = setTimeout(
            () => {
              reset()
              error = t('Request expired. Review again.', 'Envio expirado. Revise novamente.')
              paint()
            },
            Math.max(0, preview.expires - Date.now()),
          )
        if (reply.cleanupPending)
          notice = t(
            'Check the remaining OS vault entry.',
            'Confira a entrada restante no cofre do sistema.',
          )
        if (op === 'refresh')
          notice = t(
            'Catalog refreshed. Review permissions.',
            'Catálogo atualizado. Revise as permissões.',
          )
      }
    } catch (e) {
      if (epoch !== token) return
      const code = (e as Error).message
      if (op === 'run' && code !== 'CONFIRM') reset()
      error =
        code === 'CONFIRM'
          ? t('Type the exact tool name.', 'Digite o nome exato da ferramenta.')
          : code === 'EXPIRED'
            ? t('Expired. Review again.', 'Expirou. Revise novamente.')
            : op === 'preview'
              ? t(
                  'Check the JSON, required fields and sensitive data.',
                  'Confira o JSON, campos obrigatórios e dados sensíveis.',
                )
              : op === 'run'
                ? t(
                    'No confirmed result. Check the destination before retrying.',
                    'Sem resultado confirmado. Confira o destino antes de repetir.',
                  )
                : t(
                    'Action unavailable. Check the server and permissions.',
                    'Ação indisponível. Confira o servidor e as permissões.',
                  )
    } finally {
      working = false
      paint()
    }
    if (cmd === 'tool' || decision || preview || output !== undefined) {
      if (matchMedia('(max-width:720px)').matches)
        modal.querySelector('.cp-details')?.scrollIntoView({ block: 'nearest' })
      modal
        .querySelector<HTMLElement>('#mc-confirm,#mc-args,[data-mcp=cancel],[data-mcp=clear]')
        ?.focus({ preventScroll: true })
    } else
      modal
        .querySelector<HTMLElement>('[data-mcp=server][aria-pressed=true]')
        ?.focus({ preventScroll: true })
  }
  return { render, click, reset, busy: () => working }
}
