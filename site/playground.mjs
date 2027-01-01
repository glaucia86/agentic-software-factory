// The walkthrough works offline. All examples and revisions are fictional.
const paths = {
  requirement: 'M8 5H5v16h14V5h-3 M8 3h8v5H8z M8 14l3 3 5-6',
  code: 'M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18',
  test: 'M8 3h8 M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3 M8 14h8',
  review: 'M2 12q10-16 20 0-10 16-20 0 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  destination: 'M4 3v18 M4 4q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
  reset: 'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  check: 'M4 12l5 5L20 6',
}
const icon = (key) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`

export function playground(t, file) {
  const cases = [
    t('Wrong total', 'Total errado'),
    t('Outdated test', 'Teste antigo'),
    t('Local sign-off', 'Aceite local'),
  ]
  const steps = [
    ['requirement', t('Requirement', 'Requisito')],
    ['code', t('Code', 'Código')],
    ['test', t('Test', 'Teste')],
    ['review', t('Review', 'Revisão')],
    ['destination', t('Target', 'Destino')],
  ]
  const reset = t('Reset case', 'Reiniciar cenário')
  const mugs = t('mugs', 'canecas')
  return `<main id="content" class="lab" data-phase="bug" data-focus="2">
    <div class="lab-heading">
      <div>
        <div class="lab-kicker">Playground <span>/</span> ${t('Local simulation', 'Simulação local')}</div>
        <h1>${t('Is this change ready?', 'Podemos entregar esta versão?')}</h1>
        <p>${t('CI passed for one mug. Check what happens when a shopper buys two at R$5 each.', 'O CI passou com uma caneca. Confira o que acontece na compra de duas por R$ 5 cada.')}</p>
      </div>
      <button type="button" id="labReset" title="${reset}" aria-label="${reset}">${icon('reset')}<span>${reset}</span></button>
    </div>
    <div class="lab-cases" role="group" aria-label="${t('Choose a scenario', 'Escolha um cenário')}">
      ${cases.map((name, i) => `<button data-case="${i}" aria-pressed="${i === 0}"><span>0${i + 1}</span>${name}</button>`).join('')}
    </div>
    <noscript>${t('Enable JavaScript to try the local simulation.', 'Ative o JavaScript para testar a simulação local.')}</noscript>
    <div class="lab-bench">
      <div class="lab-track" role="group" aria-label="${t('Inspect a step', 'Inspecione uma etapa')}">
        <div class="lab-rail" aria-hidden="true"><div class="lab-operator"><i></i></div></div>
        ${steps
          .map(
            (
              [key, label],
              i,
            ) => `<button type="button" data-node="${i}" aria-pressed="${i === 2}" aria-controls="labDetails">
          <span class="lab-symbol">${icon(key)}<i aria-hidden="true"></i></span>
          <strong>${label}</strong>
          <span class="lab-state"></span>
        </button>`,
          )
          .join('')}
      </div>
      <div class="lab-inspect">
        <div id="labDetails" aria-live="polite" aria-atomic="true">
          <div class="lab-bar"><b id="labCaption"></b><code id="labHash"></code></div>
          <div id="labTable">
            <table aria-labelledby="labCaption">
              <thead><tr><th>${t('Cart', 'Carrinho')}</th><th>${t('Expected', 'Esperado')}</th><th>${t('Observed', 'Observado')}</th></tr></thead>
              <tbody>${[0, 1, 2].map((n) => `<tr><th scope="row"><span class="lab-mugs" aria-hidden="true">${'<i></i>'.repeat(n)}</span>${n} ${n === 1 ? t('mug', 'caneca') : mugs}</th><td>R$ ${5 * n}</td><td data-actual="${n}"></td></tr>`).join('')}</tbody>
            </table>
            <small id="labTrace"></small>
          </div>
          <div id="labFact" hidden>
            <strong id="labKey"></strong>
            <p id="labExplanation"></p>
          </div>
        </div>
        <div class="lab-action">
          <div class="lab-bar"><b>${t('Next action', 'Próxima ação')}</b><span class="lab-ci">${icon('check')}${t('CI passed', 'CI passou')}</span></div>
          <div role="status" aria-atomic="true">
            <h2 id="labTitle"></h2>
            <p id="labReason"></p>
          </div>
          <button id="labAct" type="button"><span></span>${icon('arrow')}</button>
        </div>
      </div>
    </div>
    <div class="lab-note"><span>${t('Sample data only. Nothing leaves this page.', 'Dados fictícios. Tudo acontece nesta página.')}</span>
      <a href="${file('evidence')}">${t('How verification works', 'Como funciona a verificação')} ${icon('arrow')}</a></div>
  </main>`
}
