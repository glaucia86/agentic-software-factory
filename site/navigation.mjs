import { candidate } from './candidate.mjs'
import { symbolOf as icon } from '../src/ui/workspace.mts'

// Shared by the product and playground. Every destination ships in the offline bundle.
export function productNavigation(t, file, home) {
  const anchor = (part) => (home ? '' : file('index')) + '#' + part
  const product = [
    t('Product', 'Produto'),
    [
      [file('harness'), t('Factory handbook', 'Manual da Factory'), 'overview'],
      [anchor('workflow'), t('Factory tour', 'Visita guiada'), 'layers'],
      [anchor('tools'), t('Tool support', 'Ferramentas compatíveis'), 'gather'],
      [anchor('demo'), t('Interactive demo', 'Demonstração interativa'), 'play'],
      [anchor('install'), t('Install', 'Instalar'), 'verify'],
    ],
  ]
  const develop = [
    t('Developers', 'Desenvolvedores'),
    [
      [file('docs'), t('Documentation', 'Documentação'), 'overview'],
      [file('commands'), t('CLI reference', 'Comandos do CLI'), 'terminal'],
      [file('privacy') + '#part-2', t('GitHub and MCP', 'GitHub e MCP'), 'shield'],
      [file('recovery'), t('Context and recovery', 'Contexto e retomada'), 'layers'],
    ],
  ]
  const workflows = [
    t('Workflows', 'Fluxos'),
    [
      [file('solo'), t('Solo project', 'Projeto individual'), 'verify'],
      [file('teams'), t('Team pilot', 'Piloto em equipe'), 'gather'],
      [file('studio'), t('Instruction studio', 'Ateliê de instruções'), 'layers'],
      [file('workspace'), t('Multiple repositories', 'Vários repositórios'), 'overview'],
      [file('evidence'), t('Delivery checks', 'Provas da entrega'), 'verify'],
    ],
  ]
  const resources = [
    t('Resources', 'Recursos'),
    [
      [file('access'), t('Access and costs', 'Acesso e custos'), 'verify'],
      [file('access') + '#part-3', t('What’s new', 'Novidades'), 'layers'],
      [file('privacy'), t('Connections and data', 'Conexões e dados'), 'shield'],
      [file('help'), t('Troubleshooting', 'Solução de problemas'), 'search'],
    ],
  ]
  const menu = ([label, links]) =>
    `<details name="factory-nav"><summary>${label}</summary><div>${links.map(([url, text, svg]) => `<a href="${url}">${icon(svg)}${text}</a>`).join('')}</div></details>`
  const play = `<a href="${file('playground')}"${home ? '' : ' aria-current="page"'}>Playground</a>`
  const header = `<div id="sections" role="navigation" aria-label="${t('Main', 'Principal')}">${menu(product)}${play}${menu(develop)}${menu(workflows)}${menu(resources)}</div>`
  const footer = `<footer class="wrap directory">
  <div class="identity"><a class="brand" href="${home ? '#content' : file('index')}"><img src="logo.png" alt="" width="28" height="28">Agentic Software Factory</a>
    <span>${candidate(t)}</span>
    <p>${t('Build a task list in the Playground without an account.', 'Crie uma lista de tarefas no Playground sem conectar uma conta.')}</p>
    ${home ? play : `<a href="${anchor('demo')}">${t('Explore the dashboard', 'Explorar o painel')}</a>`}
  </div>
  ${[product, develop, workflows, resources].map(([label, links]) => `<div><strong>${label}</strong>${links.map(([url, text]) => `<a href="${url}">${text}</a>`).join('')}</div>`).join('')}
</footer>`
  return { header, footer }
}
