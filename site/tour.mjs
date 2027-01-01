import { symbolOf as icon } from '../src/ui/workspace.mts'

export function connections(t, file) {
  const proposed = t('Under consideration', 'Em estudo')
  const entries = [
    [
      'codex',
      'Codex',
      t('Planning + AFK', 'Planos + AFK'),
      t(
        'Use the official Codex CLI and authorize this project to plan or to implement and test changes while you are away.',
        'Use o Codex CLI oficial e autorize o projeto a planejar ou também a implementar e testar mudanças enquanto você está fora.',
      ),
    ],
    [
      'opencode',
      'OpenCode',
      t('Planning API', 'API de planos'),
      t(
        'OpenCode Inference uses a dedicated API key for planning. Your interactive CLI session stays in OpenCode.',
        'O OpenCode Inference usa uma chave de API própria para planejar. Sua sessão interativa continua no OpenCode.',
      ),
    ],
    [
      'claude',
      'Claude Code',
      proposed,
      t(
        'A native Claude Code connection is under consideration. Today you can plan with Claude using the Anthropic Messages API and a separate key.',
        'A conexão nativa com o Claude Code está em estudo. Hoje você pode planejar com Claude pela API Messages da Anthropic, com uma chave separada.',
      ),
    ],
    [
      'github-copilot',
      'GitHub Copilot',
      proposed,
      t(
        'Copilot is not connected in this preview. You can authorize the GitHub CLI separately to open PRs and follow checks.',
        'A prévia ainda não conecta o Copilot. Você pode autorizar o GitHub CLI separadamente para abrir PRs e acompanhar o CI.',
      ),
    ],
    [
      'devin',
      'Devin',
      proposed,
      t(
        'Delegating work to Devin is under consideration. This version cannot start a Devin session or access its workspace.',
        'A delegação para o Devin está em estudo. Esta versão ainda não abre uma sessão do Devin nem acessa seu ambiente.',
      ),
    ],
    [
      'antigravity',
      'Antigravity',
      proposed,
      t(
        'Connecting Google Antigravity is under consideration. This preview cannot import its agents, account or sessions.',
        'A conexão com o Google Antigravity está em estudo. Esta prévia ainda não importa agentes, conta ou sessões da ferramenta.',
      ),
    ],
    [
      'grok-build',
      'Grok Build',
      proposed,
      t(
        'A Grok Build connector is under consideration. This preview cannot start a coding session or read your usage.',
        'A integração com o Grok Build está em estudo. Esta prévia ainda não inicia uma sessão de código nem consulta seu consumo.',
      ),
    ],
    [
      'other',
      t('Other models', 'Outros modelos'),
      t('Local or API', 'Local ou API'),
      t(
        'Plan with llama.cpp in Docker or approve a compatible HTTPS Chat Completions endpoint for this project. MCP tools have separate permissions.',
        'Planeje com llama.cpp no Docker ou autorize uma API HTTPS compatível com Chat Completions neste projeto. Ferramentas MCP têm permissões próprias.',
      ),
    ],
  ]
  return `<div class="wrap tools" id="tools">
    <div class="tools-heading"><h2>${t('Bring your own tools', 'Traga suas ferramentas')}</h2><a href="${file('privacy')}">${icon('shield')} ${t('Connections and privacy', 'Conexões e privacidade')} ${icon('next')}</a></div>
    <div class="brands" role="group" aria-label="${t('Tool support', 'Compatibilidade das ferramentas')}">
      ${entries
        .map(
          (
            [id, name, availability],
            i,
          ) => `<button data-tool="${i}" aria-pressed="${!i}" aria-controls="capabilities">
        ${id === 'other' ? icon('layers') : `<img src="${id}.svg" class="mark-${id}" width="28" height="28" alt="">`}
        <span>${name}</span><small>${availability}</small></button>`,
        )
        .join('')}
    </div>
    <div id="capabilities" aria-live="polite">${entries.map(([, name, , copy], i) => `<p ${i ? 'hidden' : ''}><b>${name}</b> ${copy}</p>`).join('')}</div>
  </div>`
}

export function tour(t, file, next) {
  const list = [
    [
      'plan',
      t('Plan', 'Planejar'),
      t('Two mugs, one wrong total', 'Duas canecas, um total errado'),
      t(
        'The cart charges R$5 for two R$5 mugs. Write down the expected total of R$10 and agree on the test before touching the code.',
        'O carrinho cobra R$ 5 por duas canecas de R$ 5. Registre o total esperado de R$ 10 e combine o teste antes de mexer no código.',
      ),
    ],
    [
      'evidence',
      t('Build', 'Construir'),
      t('Reproduce the bug first', 'Reproduza o erro primeiro'),
      t(
        'The agent writes a failing test in an isolated worktree. Then it changes the formula to multiply the unit price by the quantity.',
        'O agente escreve um teste que falha em uma cópia isolada do projeto. Depois, altera a fórmula para multiplicar o preço pela quantidade.',
      ),
    ],
    [
      'studio',
      t('Review', 'Revisar'),
      t('Three checks, one revision', 'Três testes na mesma versão'),
      t(
        'Run the cases for zero, one and two mugs. Independent reviewers inspect the same change. A failed check keeps the task here.',
        'Teste o carrinho vazio, com uma caneca e com duas. Revisores independentes analisam a mesma mudança. Uma falha mantém a tarefa nesta etapa.',
      ),
    ],
    [
      'evidence',
      t('Verify', 'Comprovar'),
      t('Two mugs now cost R$10', 'Duas canecas agora custam R$ 10'),
      t(
        'At the approved destination, put two mugs in the cart again. Confirm R$10 and attach the result to the delivered version. A required sign-off still applies.',
        'No destino autorizado, adicione duas canecas de novo. Confira os R$ 10 e vincule a prova à versão entregue. Se houver aceite humano, ele continua obrigatório.',
      ),
    ],
  ]
  return `<div class="wrap process" id="workflow">
    <div class="kicker">${t('Guided tour with Fábio', 'Visita guiada com o Fábio')}</div>
    <h2>${t('Inside the factory', 'Por dentro da fábrica')}</h2>
    <div class="tour" data-station="0">
      <div class="stations" role="group" aria-label="${t('Delivery stages', 'Etapas da entrega')}">
      ${list.map(([, label], i) => `<button data-stop="${i}" aria-pressed="${!i}" aria-controls="story"><small>0${i + 1}</small>${label}</button>`).join('')}
      </div>
      <div class="workshop" aria-hidden="true"><div class="hall"><img src="assembly.webp" width="2172" height="724" alt="" loading="lazy"><div class="worker"><i class="mechanic"></i></div></div></div>
      <div class="scene-copy"><div id="story" aria-live="polite">
        ${list.map(([id, , title, copy], i) => `<div ${i ? 'hidden' : ''}><h3>${title}</h3><p>${copy}</p><a href="${file(id)}">${t('Read the guide', 'Consultar guia')} ${icon('next')}</a></div>`).join('')}
      </div>
      <button class="start" id="advance">${t('Next stage', 'Próxima etapa')} ${next}</button>
      <a hidden class="start" href="#demo" id="visit">${t('Try the demo', 'Explorar demo')} ${icon('play')}</a>
      </div>
    </div>
  </div>`
}
