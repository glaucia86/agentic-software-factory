import { connections, tour } from './tour.mjs'
import { symbolOf as icon } from '../src/ui/workspace.mts'
import { fabio, palette, spriteWidth } from '../src/lib/doctor/companion.mts'

// Reuse the CLI artwork. A short sequence on the conveyor ends in the idle pose.
export function spriteSheet(walking = false) {
  const frames = walking ? [3, 4, 5, 6] : [0, 20, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 37, 0]
  const paths = new Map()
  for (const [frame, tick] of frames.entries()) {
    for (const [y, row] of fabio(tick).entries()) {
      for (const [x, c] of [...row].entries()) {
        if (palette[c]) paths.set(c, (paths.get(c) || '') + `M${frame * spriteWidth + x} ${y}h1v1h-1z`)
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${frames.length * spriteWidth} ${spriteWidth}" shape-rendering="crispEdges">
${[...paths].map(([c, d]) => `<path fill="rgb(${palette[c].replaceAll(';', ',')})" d="${d}"/>`).join('\n')}
</svg>`
}

export function product(t, file) {
  const next = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>'
  const systems = [
    ['Windows', 'Factory-Windows-X64', 'WebView2', 'node .\\factory.mjs --desktop --demo'],
    ['macOS', 'Factory-macOS-ARM64', 'Apple silicon', 'node factory.mjs --desktop --demo'],
    ['Linux', 'Factory-Linux-X64', 'GTK 3 + WebKitGTK 4.1', 'node factory.mjs --desktop --demo'],
  ]
  const demo = t('Interactive demo', 'Demonstração interativa')
  const install = t('Installation guide', 'Guia de instalação')
  return `<main id="content">
  <div class="scene">
    <div class="art" aria-hidden="true"><img src="factory-dusk.webp" alt="" width="1983" height="793" fetchpriority="high"><div class="patrol"><i class="mechanic"></i></div><i class="embers"></i></div>
    <div class="wrap pitch">
      <div class="release"><i></i>${t('Private preview', 'Prévia privada')} <span>/</span> v0.4.1</div>
      <h1>Agentic <br><em>Software Factory</em></h1>
      <p>${t('Bring your coding agents. Factory breaks your spec into tasks, manages context across sessions and tests each change against your requirements.', 'Você traz seus agentes. A Factory divide a especificação em tarefas, gerencia o contexto entre sessões e testa se cada entrega cumpre o que você pediu.')}</p>
      <div class="actions">
        <a class="primary" href="${file('playground')}">${icon('play')} ${t('Try the Playground', 'Testar no Playground')}</a>
        <a class="secondary" href="#workflow">${t('How it works', 'Como funciona')} ${next}</a>
      </div>
      <div class="platforms" role="group" aria-label="${t('Install for your system', 'Instale no seu sistema')}">
        ${systems.map(([os], i) => `<a href="#install" data-os="${i}"><img alt="" width="16" height="16" src="${os.toLowerCase()}.svg">${os}</a>`).join('')}
      </div>
    </div>
    <button id="motion" type="button" aria-label="${t('Pause animation', 'Pausar animação')}" data-play="${t('Play animation', 'Animar')}" title="${t('Pause animation', 'Pausar animação')}">${icon('pause')}${icon('play')}</button>
  </div>
  ${connections(t, file)}
  ${tour(t, file, next)}
  <div class="wrap invite">
    <div><div class="kicker">${t('Inside the harness', 'Por dentro da Factory')}</div>
    <h2>${t('What happens when a session fills up?', 'E quando a janela de contexto enche?')}</h2>
    <p>${t('See what the next agent needs to resume a task and how to check that the original requirement still holds.', 'Veja o que o próximo agente precisa para retomar a tarefa e como conferir se o requisito original foi atendido.')}</p></div>
    <a href="${file('harness')}">${t('Read the handbook', 'Abrir o manual')} ${next}</a>
  </div>
  <div class="wrap showcase" id="demo">
    <div class="demo-bar">
      <h2><i></i>${demo}</h2>
      <span>${t('Press Play to follow a sample sprint', 'Use Reproduzir para acompanhar uma sprint de exemplo')}</span>
      <a id="expand" href="${file('demo')}" target="_blank" rel="noopener" aria-label="${t('Expand demo', 'Ampliar demo')}">${icon('expand')} ${t('Expand', 'Ampliar')}</a>
    </div>
    <iframe src="${file('demo')}" title="${demo}" sandbox="allow-scripts" referrerpolicy="no-referrer" loading="eager"></iframe>
  </div>

  <div class="setup" id="install">
    <div class="wrap install-grid">
      <div><div class="kicker">${t('Private preview', 'Prévia privada')} / 0.4.1</div>
      <h2>${t('Run Factory locally.', 'Use a Factory na sua máquina.')}</h2>
      <p>${t(
        'You need Git, Node.js 24 or later and access to the private repository. In GitHub Actions, download the ZIP from a successful preview push. Extract the ZIP, then the tar.gz inside it. Open the Factory folder.',
        'Você precisa do Git, do Node.js 24 ou superior e de acesso ao repositório privado. No GitHub Actions, baixe o ZIP de um push aprovado na prévia. Extraia o ZIP e o tar.gz que veio dentro dele. Abra a pasta Factory.',
      )}</p>
      <a href="${file('install')}" class="follow">${install} ${next}</a></div>
      <div class="shell">
        <div class="steps" role="group" aria-label="${t('Operating system', 'Sistema operacional')}">${systems.map(([os], i) => `<button data-step="${i}" aria-pressed="${!i}">${os}</button>`).join('')}</div>
        <div aria-live="polite">${systems
          .map(
            ([, name, req, command], i) => `<div class="result" ${i ? 'hidden' : ''}>
          <strong>${name}</strong><a href="${file('install')}#part-${i + 3}">${req} ${next}</a>
          <div class="code"><pre><code>${command}</code></pre><button class="copy" aria-label="${t('Copy command', 'Copiar comando')}">${icon('copy')}</button></div>
        </div>`,
          )
          .join('')}</div>
      </div>
    </div>
  </div>
</main>`
}
