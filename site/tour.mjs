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
        'Copilot is not connected in this candidate. You can authorize the GitHub CLI separately to open PRs and follow checks.',
        'A candidata ainda não conecta o Copilot. Você pode autorizar o GitHub CLI separadamente para abrir PRs e acompanhar o CI.',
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
        'Connecting Google Antigravity is under consideration. This candidate cannot import its agents, account or sessions.',
        'A conexão com o Google Antigravity está em estudo. Esta candidata ainda não importa agentes, conta ou sessões da ferramenta.',
      ),
    ],
    [
      'grok-build',
      'Grok Build',
      proposed,
      t(
        'A Grok Build connector is under consideration. This candidate cannot start a coding session or read your usage.',
        'A integração com o Grok Build está em estudo. Esta candidata ainda não inicia uma sessão de código nem consulta seu consumo.',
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
      t('A to-do list for everyday tasks', 'Uma lista de tarefas para o dia a dia'),
      t(
        'You can add tasks and mark them done. As the list grows, how do you find what’s left? Let’s add a “Pending” filter that hides completed tasks without deleting them.',
        'No app, você adiciona tarefas e marca as que concluiu. Quando a lista cresce, como ver só o que falta? Vamos criar o filtro “Pendentes” sem apagar as concluídas.',
      ),
    ],
    [
      'evidence',
      t('Build', 'Construir'),
      t('What should the filter show?', 'O que o filtro deve mostrar?'),
      t(
        'Add two tasks and complete one. “Pending” should show only the unfinished task. “All” should bring both back. The agent writes this test before building the filter.',
        'Adicione duas tarefas e conclua uma. “Pendentes” deve mostrar só a que falta. Em “Todas”, as duas devem aparecer de novo. O agente escreve esse teste antes de criar o filtro.',
      ),
    ],
    [
      'recovery',
      t('Resume', 'Retomar'),
      t('What if the session fills up?', 'E se a sessão chegar ao limite?'),
      t(
        'An agent can only use so much information at once. If it leaves a handoff note saying “Test All next”, the new session must confirm it read the note before continuing.',
        'Cada sessão do agente tem um limite de contexto. Se o agente deixar um resumo com a nota “Falta testar Todas”, a próxima sessão precisa confirmar a leitura antes de continuar.',
      ),
    ],
    [
      'evidence',
      t('Verify', 'Comprovar'),
      t('Which version passed?', 'Qual versão passou no teste?'),
      t(
        'Check the exact version you plan to deliver. Does “Pending” show one task and “All” both? If the code changed after the test, run it again before you approve.',
        'Confira a versão que você pretende entregar. “Pendentes” mostra uma tarefa e “Todas” mostra as duas? Se o código mudou depois do teste, repita a verificação antes de aprovar.',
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
