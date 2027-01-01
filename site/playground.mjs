import { limiar } from '../motor/lib/codex.mjs'
import { proximaOnda } from '../motor/lib/paralelo.mjs'

const paths = {
  filter: 'M3 5h18M6 12h12M9 19h6',
  progress: 'M12 3a9 9 0 1 0 9 9M12 3v9h9A9 9 0 0 0 12 3Z',
  clear: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
  check: 'M4 12l5 5L20 6',
  play: 'M6 4v16l13-8z',
  reset: 'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  layers: 'M12 3l10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  down: 'M6 9l6 6 6-6',
}
const icon = (key) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`

// Run the engine on the seven possible selections during the static build.
// Only tiny numeric schedules and threshold decisions travel to the browser.
function schedule(mask) {
  const pending = [1, 2, 4]
    .filter((bit) => bit & mask)
    .map((bit) => ({
      id: bit,
      arquivos: [`app/feature-${bit}.js`],
      teste: `tests/feature-${bit}.js`,
      recursos: [bit === 2 ? 'counter' : 'list'],
      depende: [],
      risco: 'baixo',
    }))
  const waves = []
  const completed = new Set()
  while (completed.size < pending.length) {
    const wave = proximaOnda(
      { tarefasParalelas: 2 },
      pending.filter((t) => !completed.has(t.id)),
      completed,
    )
    waves.push(wave.map(({ id }) => id))
    wave.forEach(({ id }) => completed.add(id))
  }
  return waves
}
const plans = Array.from({ length: 8 }, (_, mask) => schedule(mask))
const samples = [54, 61, 65].map((n) => limiar(n * 1000, 100000))

export function playground(t, file) {
  const choices = [
    ['filter', t('Filter pending tasks', 'Filtrar pendentes')],
    ['progress', t('Show progress', 'Mostrar progresso')],
    ['clear', t('Clear completed tasks', 'Remover concluídas')],
  ]
  return `<main id="content" class="lab wrap" data-phase="idle" data-plans='${JSON.stringify(plans)}' data-samples='${JSON.stringify(samples)}'>
    <div class="lab-intro">
      <div class="lab-art" aria-hidden="true"><div class="lab-worker"><i></i></div></div>
      <div class="kicker">Playground</div>
      <h1>${t('Build a task list', 'Crie seu app de tarefas')}</h1>
      <p>${t('Pick features, run Factory and try the result right here.', 'Escolha as funções, execute a Factory e teste o resultado aqui mesmo.')}</p>
    </div>
    <noscript>${t('Enable JavaScript for this local exercise.', 'Ative o JavaScript para experimentar o app local.')}</noscript>
    <div class="lab-grid">
      <div class="lab-config">
        <fieldset id="labOptions">
          <legend>${t('What should we add?', 'O que vamos adicionar?')}</legend>
          <p>${t('Your starter app already lets you add and complete tasks.', 'O app inicial já permite criar e concluir tarefas.')}</p>
          ${choices.map(([key, label], i) => `<label class="lab-option">${icon(key)}<span>${label}</span><input data-feature="${1 << i}" type="checkbox" ${i !== 2 ? 'checked' : ''}></label>`).join('')}
          <label class="lab-swap"><input type="checkbox" id="labSession" checked>${t('Simulate a session change', 'Simular troca de sessão')}</label>
        </fieldset>
        <button id="labAct" type="button">${icon('play')}<span>${t('Run Factory', 'Executar Factory')}</span></button>
        <div class="lab-footnote">${icon('lock')}<span>${t('Runs in this tab. Simulated agents, real browser tests. No account or API needed.', 'Tudo nesta aba. Agentes simulados e testes reais no navegador. Sem conta ou API.')}</span></div>
      </div>
      <div class="lab-output" id="labOutput">
        <div class="lab-toolbar">
          <div class="lab-tabs" role="group" aria-label="${t('App version', 'Versão do app')}">
            <button id="labBefore" aria-pressed="true">${t('Starter app', 'App inicial')}</button>
            <button id="labAfter" aria-pressed="false" disabled>${t('New version', 'Nova versão')}</button>
          </div>
          <button id="labReset" type="button" aria-label="${t('Reset Playground', 'Reiniciar Playground')}" title="${t('Reset Playground', 'Reiniciar Playground')}">${icon('reset')} <span>${t('Reset', 'Reiniciar')}</span></button>
        </div>
        <div class="lab-stage">
          <div id="labApp"></div>
          <div id="labRunning" hidden>
            <div class="lab-runner"><i></i></div>
            <h2>${t('Factory at work', 'Factory em execução')}</h2>
            <ol id="labEvents"></ol>
          </div>
        </div>
        <div class="lab-status" role="status" aria-atomic="true"><i></i><span id="labNotice"></span></div>
      </div>
    </div>
    <details id="labReceipt" hidden>
      <summary>${icon('layers')} <span id="labScore"></span>${icon('down')}</summary>
      <div class="lab-report"><div><h2>${t('How Factory ran', 'Como a Factory trabalhou')}</h2><ol id="labHistory"></ol></div>
        <div><h2>${t('Tests on the new version', 'Testes na nova versão')}</h2><ul id="labChecks"></ul></div></div>
    </details>
    <div class="lab-links">
      <details><summary>${t('What runs here?', 'O que roda aqui?')} ${icon('down')}</summary>
        <p>${t(
          'The Factory engine prepares the possible plans and evaluates sample context usage when the site is built. This page assembles your app from local components, simulates the agents and tests the controls on a separate copy. Reloading clears the tasks. No model, repository or deployment is involved.',
          'O motor da Factory prepara os planos possíveis e avalia exemplos de uso do contexto ao gerar o site. Esta página monta o app com componentes locais, simula os agentes e testa os controles numa cópia separada. Recarregar apaga as tarefas. Nenhum modelo, repositório ou ambiente de produção é acessado.',
        )}</p></details>
      <a href="${file('harness')}">${t('Factory handbook', 'Manual da Factory')} ${icon('arrow')}</a>
    </div>
  </main>`
}
