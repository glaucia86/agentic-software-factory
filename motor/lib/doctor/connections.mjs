import { mcpMenu } from './mcp.mjs'
import { basename } from 'node:path'
import { realpathSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import {
  changeAccess,
  checkProvider,
  configureProvider,
  fixedEndpoint,
  localStamp,
  projectStore,
  viewPolicy,
} from '../connections.mjs'
import { removeAccessKey, vault } from '../provider-access.mjs'
import { Codex } from '../codex.mjs'
import { inspectGitHub } from '../github.mjs'
import { texto } from '../base.mjs'
import { opcao, perguntar } from './terminal.mjs'
import { appearance } from './visual.mjs'

const names = {
  local: 'GGUF · Docker',
  codex: 'Codex',
  claude: 'Claude · Anthropic API',
  opencode: 'OpenCode · Inference API',
  private: 'API · HTTPS',
  free: 'API · Free',
}
export function processingLabel(p, english) {
  const v = viewPolicy(p).providers.find((row) => row.id === p.selected)
  if (!v)
    return english
      ? 'On device · No model · K to configure'
      : 'Nesta máquina · Sem modelo · Configure em K'
  return [
    names[v.id],
    v.host,
    v.model,
    v.afk ? 'AFK' : english ? 'Planning only' : 'Só planejamento',
  ].join(' · ')
}
export async function connectionMenu(root, options = {}) {
  const en = (options.language ?? appearance.language) === 'en'
  const t = (a, b) => (en ? a : b)
  const key = options.key ?? ((prompt) => opcao(prompt, true))
  const input = options.input ?? perguntar
  const write = options.write ?? console.log
  const store = options.store ?? projectStore(root)
  const save = async () =>
    (await key(t('  S confirms · Enter cancels > ', '  S confirma · Enter cancela > '))) === 'S'
  if (options.page === 'mcp')
    return mcpMenu({ store, t, key, input, write, save, planner: options.planner, options: options.mcp })
  const title = t('Connections & privacy', 'Conexões e privacidade')
  const previous = async (v) => {
    try {
      removeAccessKey(store, v)
    } catch {
      write(
        t(
          'Grant removed. Remove the remaining entry from the OS vault.',
          'Permissão removida. Exclua a entrada restante no cofre do sistema.',
        ),
      )
    }
  }
  const manual = t('Open the official CLI outside Factory.', 'Abra o CLI oficial fora da Factory.')
  for (;;) {
    const current = store.read()
    const change = (fn) => store.update(current.revision, fn)
    const visible = viewPolicy(current)
    const last = store.last()
    write('\n  ◆  ' + title + '   /   ' + texto(basename(root), 60))
    write('  ' + t('AI', 'IA') + '      ' + processingLabel(current, en))
    write(
      '  GitHub  ' +
        (current.github
          ? current.github.repo + ' · ' + current.github.level
          : t('Local only', 'Só local')),
    )
    write(
      '  ' + t('Allowed', 'Permitidos') + '  ' + (visible.providers.map((p) => p.id).join(' · ') || '—'),
    )
    write(
      '  MCP     ' +
        (visible.mcp.length
          ? visible.mcp.filter((s) => s.enabled).length +
            '/' +
            visible.mcp.length +
            ' ' +
            t('active', 'ativos')
          : t('Off', 'Desligado')),
    )
    if (last)
      write(
        '  ' +
          t('Last prompt attempt', 'Última tentativa') +
          '  ' +
          last.provider +
          ' · ' +
          last.purpose +
          ' · ' +
          last.bytes +
          ' B · ' +
          last.at,
      )
    write(
      '\n  1  ' +
        t('On device only', 'Somente nesta máquina') +
        '       2  Codex\n  3  Claude API              4  OpenCode\n  5  ' +
        t('Private API', 'API privada') +
        '             6  ' +
        t('Free API', 'API gratuita') +
        '\n  7  GitHub                  8  ' +
        t('Use or revoke', 'Usar ou revogar') +
        '\n  9  ' +
        t('Set up local GGUF', 'Configurar GGUF local') +
        '     M  MCP · ' +
        t('Tools', 'Ferramentas'),
    )
    if (!options.key && (!process.stdin.isTTY || !process.stdout.isTTY)) return
    const k = await key(t('  Choose · Enter goes back > ', '  Escolha · Enter volta > '))
    if (!k) return
    try {
      if (k === 'M') {
        await mcpMenu({
          store,
          t,
          key,
          input,
          write,
          save,
          planner: options.planner,
          options: options.mcp,
        })
        continue
      }
      if (k === '1') {
        write(
          t(
            'Remote AI and remote MCP servers will pause. GitHub permissions remain separate. Local inference requires 9.',
            'IA e MCPs remotos serão suspensos. O GitHub mantém sua própria permissão. A inferência local exige 9.',
          ),
        )
        if (await save()) change((p) => changeAccess(p, 'local'))
        continue
      }
      if (k === '8') {
        if (!current.providers.length) {
          write(t('No approved provider yet.', 'Nenhum provedor autorizado.'))
          continue
        }
        visible.providers.forEach((v, i) =>
          write('  ' + (i + 1) + '  ' + names[v.id] + ' · ' + v.host + ' · ' + v.model),
        )
        const v = current.providers[Number(await key(t('  Connection > ', '  Conexão > '))) - 1]
        if (!v) continue
        const act = await key(
          t('  A use · R revoke · Enter back > ', '  A usar · R revogar · Enter voltar > '),
        )
        if (['A', 'R'].includes(act) && (await save())) {
          change((p) => changeAccess(p, act === 'A' ? 'select' : 'revoke', v.id))
          if (act === 'R') await previous(v)
        }
        continue
      }
      if (k === '7') {
        write('  GitHub CLI · gh auth login --web --hostname github.com')
        write(
          t(
            '  V checks your account, origin and permissions on GitHub. R removes publishing access.',
            '  V consulta sua conta, origin e permissões no GitHub. R desativa a publicação.',
          ),
        )
        const a = await key('  V / R > ')
        if (a === 'R') {
          if (await save()) change((p) => changeAccess(p, 'disconnect'))
          continue
        }
        if (a !== 'V') continue
        const g = await (options.github ?? inspectGitHub)(root)
        write('  ' + g.account + ' · ' + g.repo + ' · ' + g.visibility)
        write(
          t(
            '  Branch, commits and pull request. The run must also request --github. No release.',
            '  Branch, commits e PR. A execução também exige --github. Sem release.',
          ),
        )
        const level = await key(
          t('  1 Up to PR · 2 Merge by rules > ', '  1 Até o PR · 2 Merge por regras > '),
        )
        if (['1', '2'].includes(level) && (await save()))
          change((p) => ({
            ...p,
            github: { repo: g.repo, binding: g.binding, level: level === '1' ? 'pr' : 'merge' },
          }))
        continue
      }
      let v
      if (k === '2') {
        write('  ' + manual + ' codex login')
        if (
          (await key(
            t(
              '  V verify the signed-in account and provider > ',
              '  V conferir conta e provedor do cliente > ',
            ),
          )) !== 'V'
        )
          continue
        const meta = await (options.codex ?? Codex.inspect)(root)
        write('  OpenAI · ' + meta.label)
        write(
          t(
            '  Check account retention. Codex can read project files beyond the source document.',
            '  Confira a retenção da conta. O Codex pode ler arquivos do projeto além do documento inicial.',
          ),
        )
        const model = await input(t('  Exact model ID > ', '  ID exato do modelo > '))
        const scope = await key(
          t('  1 Planning · 2 Planning and AFK > ', '  1 Planejamento · 2 Planejamento e AFK > '),
        )
        if (!['1', '2'].includes(scope)) continue
        v = { id: 'codex', model, identity: meta.identity, scope: scope === '1' ? 'plan' : 'both' }
        write(
          t(
            '  Codex may read the checkout, instructions and skills. Its provider may receive those files. AFK also allows local writes and tests after plan approval.',
            '  O Codex pode ler a cópia do projeto, instruções e skills e enviar esses arquivos ao provedor. AFK também permite escrita local e testes após aprovação do plano.',
          ),
        )
      } else if (k === '9') {
        write(
          t(
            '  Use an installed llama.cpp CLI image with /app/llama-cli. Docker will run offline with a read-only model and no project mount.',
            '  Use uma imagem instalada do llama.cpp com /app/llama-cli. Docker sem rede, modelo em leitura e sem acesso à pasta do projeto.',
          ),
        )
        const image = await input('  Docker image ID · sha256:… > ')
        if (!image) continue
        const path = await input('  GGUF > ')
        if (!path) continue
        const file = realpathSync.native(path)
        v = { id: 'local', model: basename(file), file, image, stamp: localStamp(file) }
      } else if (['3', '4', '5', '6'].includes(k)) {
        const id = { 3: 'claude', 4: 'opencode', 5: 'private', 6: 'free' }[k]
        write(
          t(
            '  API access only. No subscription tokens. Check billing and retention with your provider before allowing data.',
            '  Acesso por API. Sem tokens da assinatura. Confira custos e retenção com o provedor antes de permitir o envio.',
          ),
        )
        const endpoint = fixedEndpoint(id) || (await input('  https://host/v1/chat/completions > '))
        const model = await input(t('  Exact model ID > ', '  ID exato do modelo > '))
        const auth = fixedEndpoint(id)
          ? '1'
          : await key(t('  1 OS vault · 2 No key > ', '  1 Cofre do sistema · 2 Sem chave > '))
        if (!['1', '2'].includes(auth)) continue
        v = {
          id,
          model,
          endpoint,
          ...(auth === '1' ? { auth: 'vault', ref: randomUUID() } : { auth: 'none' }),
        }
        write(
          t(
            '  Planning only. Sends the source, derived documents, branch, project summary and output schema. No files are attached.',
            '  Só planejamento. Envia o documento, derivados, branch, resumo do projeto e formato da resposta. Sem anexos.',
          ),
        )
      } else continue
      checkProvider(v)
      write('  ' + names[v.id] + ' · ' + v.model + ' · ' + (v.endpoint || v.image || 'OpenAI'))
      if (!(await save())) continue
      if (v.auth === 'vault') vault(store, v, 'create')
      try {
        change((p) => configureProvider(p, v))
      } catch (err) {
        await previous(v)
        throw err
      }
      await previous(current.providers.find((x) => x.id === v.id))
    } catch (e) {
      if (e?.code === 'MCP_ACTIVE') {
        write(
          t(
            '  Use a Codex profile without active MCP servers.',
            '  Use um perfil do Codex sem servidores MCP ativos.',
          ),
        )
        continue
      }
      write(
        t(
          '  Access not granted. Check K, OS vault, official client and destination. No automatic fallback.',
          '  Acesso não concedido. Confira K, o cofre, o cliente oficial e o destino. Sem troca automática.',
        ),
      )
    }
  }
}
