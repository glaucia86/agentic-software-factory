import { createMcpManager, offerRead } from '../mcp.mjs'
import { checkAlias, checkTarget } from '../mcp-policy.mjs'
import { viewPolicy } from '../connections.mjs'

export async function mcpMenu({ store, t, key, input, write, save, planner, options }) {
  const manager = createMcpManager(store, options)
  const label = (tool) =>
    tool.read
      ? t('Declared read', 'Leitura declarada')
      : t('Confirm every write', 'Confirmar cada escrita')
  const fields = (tool) =>
    tool.fields.map((f) => f.name + (f.required ? '' : '?') + ' · ' + f.type).join(', ') || '{}'
  const back = t('Enter goes back', 'Enter volta')
  const targetName = (s) => (s.target.kind === 'docker' ? s.target.image : s.target.url)
  let selected = ''
  try {
    for (;;) {
      const p = store.read(),
        servers = p.mcp ?? []
      const revision = p.revision
      const s = servers.find((x) => x.id === selected)
      const local = p.mode === 'local'
      let attempted = false
      try {
        if (!s) {
          selected = ''
          write(
            '\n  ◆  MCP  /  ' +
              (local
                ? t('On device only', 'Somente nesta máquina')
                : t('Project allowlist', 'Lista do projeto')),
          )
          write(
            t(
              '  Optional. Only manual requests. No automatic AFK access.',
              '  Opcional. Consultas manuais. Sem acesso automático no AFK.',
            ),
          )
          if (!servers.length)
            write(t('  Off · No servers connected.', '  Desligado · Nenhum servidor conectado.'))
          servers.forEach((v, i) =>
            write(
              '  ' +
                (i + 1) +
                '  ' +
                v.id +
                ' · ' +
                (v.enabled ? t('Active', 'Ativo') : t('Paused', 'Pausado')) +
                ' · ' +
                v.tools.filter((t) => t.allowed).length +
                '/' +
                v.tools.length +
                ' · ' +
                viewPolicy(p).mcp[i].host,
            ),
          )
          const choice = await key(
            '  A  ' + t('Add server', 'Adicionar servidor') + ' · ' + back + ' > ',
          )
          if (!choice) return
          if (choice !== 'A') {
            selected = servers[Number(choice) - 1]?.id ?? ''
            continue
          }
          const kind = await key(
            '  D  Docker · stdio' + (local ? '' : '    H  HTTPS') + ' · ' + back + ' > ',
          )
          if (kind !== 'D' && (kind !== 'H' || local)) continue
          const id = await input(t('  Short alias (a-z) > ', '  Apelido curto (a-z) > '))
          checkAlias(id)
          const target =
            kind === 'D'
              ? {
                  kind: 'docker',
                  image: await input(
                    t('  Installed image ID (sha256:…) > ', '  ID da imagem instalada (sha256:…) > '),
                  ),
                }
              : {
                  kind: 'https',
                  url: await input(t('  HTTPS URL without secrets > ', '  URL HTTPS sem segredos > ')),
                }
          checkTarget(target)
          const auth =
            kind === 'H' &&
            (await key(
              t(
                '  V  Dedicated bearer in OS vault · Enter for public > ',
                '  V  Token exclusivo no cofre do sistema · Enter para público > ',
              ),
            ))
          if (auth && auth !== 'V') continue
          write('  ' + id + ' · ' + targetName({ target }))
          write(
            kind === 'D'
              ? t(
                  '  Runs a trusted local image without network or project files.',
                  '  Executa uma imagem local confiável sem rede nem arquivos do projeto.',
                )
              : t(
                  '  Only connect to a trusted server. It receives client metadata.',
                  '  Conecte só um servidor confiável. Ele recebe metadados do cliente.',
                ),
          )
          write(
            t(
              '  Discover tools now? All tools start blocked.',
              '  Listar ferramentas agora? Todas começam bloqueadas.',
            ),
          )
          if (await save()) {
            await manager.register(revision, id, target, !!auth)
            selected = id
          }
          continue
        }
        const id = s.id
        const send = (action, fields = {}) => manager.request({ revision, id, action, ...fields })
        write(
          '\n  ◆  MCP / ' +
            id +
            ' · ' +
            (s.enabled ? t('Active', 'Ativo') : t('Paused', 'Pausado')) +
            '\n  ' +
            targetName(s),
        )
        s.tools.forEach((tool, i) =>
          write(
            '  ' + (i + 1) + '  ' + (tool.allowed ? '✓' : '–') + ' ' + tool.name + ' · ' + label(tool),
          ),
        )
        if (!s.tools.length) write(t('  Empty catalog', '  Catálogo vazio'))
        write(
          '  P  ' +
            (s.enabled ? t('Pause', 'Pausar') : t('Resume', 'Retomar')) +
            '    R  ' +
            t('Remove server', 'Remover servidor'),
        )
        if (s.enabled)
          write(
            t(
              '  D  Refresh catalog    A  Allow tool    E  Run once',
              '  D  Atualizar catálogo    A  Permitir ferramenta    E  Usar uma vez',
            ),
          )
        const op = await key('  X  ' + t('Revoke tool', 'Revogar ferramenta') + ' · ' + back + ' > ')
        if (!op) {
          selected = ''
          continue
        }
        if (op === 'P' || op === 'R' || op === 'D') {
          if (op === 'D' && !s.enabled) continue
          if (op === 'D')
            write(
              t(
                '  Contact server and reset permissions on changed tools?',
                '  Consultar o servidor e revogar permissões alteradas?',
              ),
            )
          if (op === 'R')
            write(
              t(
                '  Remove this server, grants and any dedicated key?',
                '  Remover servidor, permissões e chave exclusiva?',
              ),
            )
          if (await save()) {
            if (op === 'P' && !s.enabled) manager.grant(revision, id)
            else {
              const reply = await send(op === 'R' ? 'remove' : op === 'D' ? 'refresh' : 'pause')
              if (reply.cleanupPending)
                write(
                  t(
                    '  Check the remaining OS vault entry.',
                    '  Confira a entrada restante no cofre do sistema.',
                  ),
                )
            }
          }
          continue
        }
        if (!['A', 'X', 'E'].includes(op) || (!s.enabled && op !== 'X')) continue
        const tool = s.tools[Number(await input(t('  Tool number > ', '  Número da ferramenta > '))) - 1]
        if (!tool) continue
        write('  ' + tool.name + ' · ' + label(tool) + '\n  ' + fields(tool))
        if (op === 'A') {
          write(
            t(
              '  Trust this specific definition? Read hints are unverified. Every call needs your action.',
              '  Confiar nesta definição? A leitura é declarada pelo servidor. Cada uso exige sua ação.',
            ),
          )
          if (await save()) manager.grant(revision, id, tool.name)
          continue
        }
        if (op === 'X') {
          if (await save()) await send('disable', { tool: tool.name })
          continue
        }
        if (!tool.allowed) {
          write(t('  Blocked · Review with A.', '  Bloqueada · Revise com A.'))
          continue
        }
        const args = JSON.parse(
          (await input(
            t('  JSON arguments · Never enter secrets > ', '  Argumentos JSON · Sem segredos > '),
          )) || '{}',
        )
        const { preview } = await send('preview', { tool: tool.name, args })
        write('  ' + targetName(s) + ' → ' + tool.name + '\n  ' + preview.args)
        write(
          t(
            '  Only these arguments. One use within 60 seconds.',
            '  Só estes argumentos. Um uso em até 60 segundos.',
          ),
        )
        let confirm = ''
        if (!tool.read)
          confirm = await input(
            t(
              '  May change data. Type the full tool name > ',
              '  Pode alterar dados. Digite o nome completo da ferramenta > ',
            ),
          )
        if (tool.read ? !(await save()) : confirm !== tool.name) {
          await send('cancel', { ticket: preview.ticket })
          continue
        }
        attempted = true
        const { output } = await send('run', { ticket: preview.ticket, confirm })
        attempted = false
        write(t('  External data · Treat as untrusted', '  Dados externos · Trate como não confiáveis'))
        write(
          '  │ ' + (output || t('No text returned', 'Sem retorno em texto')).replaceAll('\n', '\n  │ '),
        )
        const provider = viewPolicy(p).providers.find((v) => v.id === p.selected)
        if (planner && tool.read && output && provider) {
          write('  ' + provider.id + ' · ' + provider.host + ' · ' + provider.model)
          if (
            (await key(
              t(
                '  U  Share this text once with the next planning request (5 min) · Enter skips > ',
                '  U  Enviar este texto uma vez ao próximo planejamento (5 min) · Enter ignora > ',
              ),
            )) === 'U'
          ) {
            offerRead(store, revision, id, tool.name, output)
            write(
              t(
                '  Queued for one planning request in this session.',
                '  Reservado para uma consulta de planejamento nesta sessão.',
              ),
            )
          }
        }
      } catch (e) {
        write(
          e.message === 'MCP_CHANGED'
            ? t(
                '  Definition changed. Review grants again.',
                '  Definição alterada. Revise as permissões.',
              )
            : e.message === 'MCP_LOCAL'
              ? t('  Remote MCP suspended by local mode.', '  MCP remoto suspenso pelo modo local.')
              : attempted
                ? t(
                    '  Result unknown. Check the destination before any retry.',
                    '  Resultado incerto. Confira o destino antes de repetir.',
                  )
                : t(
                    '  MCP unavailable. Check permissions, destination and input.',
                    '  MCP indisponível. Confira permissões, destino e entrada.',
                  ),
        )
      }
    }
  } finally {
    manager.close()
  }
}
