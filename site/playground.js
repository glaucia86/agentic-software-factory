// The simulation compares a test record against one candidate. No project access.
{
  const lab = document.querySelector('.lab')
  const byId = (id) => document.getElementById(id)
  const set = (id, text) => {
    byId(id).textContent = text
  }
  const pt = document.documentElement.lang === 'pt-BR'
  const t = (en, br) => (pt ? br : en)
  const cases = [...lab.querySelectorAll('[data-case]')]
  const nodes = [...lab.querySelectorAll('[data-node]')]
  const phases = ['bug', 'stale', 'local']
  const broken = '4b8d91a'
  const candidate = '92fe812'
  const older = 'ce218d4'
  const cost = (revision, quantity) => (revision === broken ? 5 : quantity * 5)
  const flows = {
    bug: [
      2,
      'changed',
      t('Apply the fix', 'Aplicar correção'),
      t('Two mugs cost only R$ 5', 'Duas canecas por apenas R$ 5'),
      t(
        'CI only checked a single item. The code ignores quantity. Multiply the unit price by the number of mugs.',
        'O CI só conferiu uma unidade. O código ignora a quantidade. Multiplique o preço unitário pelo número de canecas.',
      ),
    ],
    changed: [
      2,
      'review',
      t('Test the fix', 'Testar a correção'),
      t('The code changed', 'O código mudou'),
      t(
        'The failing test belongs to 4b8d91a. Run the three cases on the new version, 92fe812, before review.',
        'A falha é da versão 4b8d91a. Rode os três casos na nova versão, 92fe812, antes da revisão.',
      ),
    ],
    stale: [
      2,
      'review',
      t('Retest 92fe812', 'Testar 92fe812'),
      t('Right result, wrong version', 'Resultado certo, versão errada'),
      t(
        'All three checks passed on ce218d4. The candidate is 92fe812. Repeat the checks to link the result to this commit.',
        'Os três casos passaram em ce218d4. A candidata é 92fe812. Repita os testes para vincular a prova a este commit.',
      ),
    ],
    review: [
      3,
      'destination',
      t('Simulate review', 'Simular revisão'),
      t('Three checks passed', 'Três casos passaram'),
      t(
        'The fix and the tests now share the same commit. Have a reviewer check the formula and the empty cart on 92fe812.',
        'Código e testes agora têm o mesmo commit. Um revisor precisa conferir a fórmula e o carrinho vazio em 92fe812.',
      ),
    ],
    destination: [
      4,
      'local',
      t('Verify locally', 'Verificar localmente'),
      t('Review passed', 'Revisão aprovada'),
      t(
        'Run the cart at the authorized target, the local test environment. Verify the two mugs still cost R$ 10.',
        'Abra o carrinho no destino autorizado, o ambiente local de teste. Confirme que as duas canecas ainda custam R$ 10.',
      ),
    ],
    local: [
      4,
      'accepted',
      t('Simulate sign-off', 'Simular aceite'),
      t('Your decision is pending', 'Falta o seu aceite'),
      t(
        'The local result matches the requirement. The plan requires human sign-off for this version. CI cannot grant it.',
        'O resultado local atende ao requisito. O plano exige aceite humano desta versão. O CI não pode dar esse aceite.',
      ),
    ],
    accepted: [
      4,
      null,
      t('Try again', 'Repetir cenário'),
      t('Local sign-off recorded', 'Aceite local simulado'),
      t(
        '92fe812 met the agreed behavior in this exercise. The simulation ends here. No remote merge or release took place.',
        'A versão 92fe812 cumpriu o combinado neste exercício. A simulação termina aqui, sem merge remoto ou publicação.',
      ),
    ],
  }
  let selected = 0
  let phase = phases[selected]
  let focus = 2
  let stop
  function view() {
    const sha = phase === 'bug' ? broken : candidate
    const tested = phase === 'changed' ? broken : phase === 'stale' ? older : sha
    const pass = [0, 1, 2].every((n) => cost(tested, n) === 5 * n)
    const matching = sha === tested
    const reviewed = ['destination', 'local', 'accepted'].includes(phase)
    const verified = ['local', 'accepted'].includes(phase)
    const accepted = phase === 'accepted'
    return { sha, tested, pass, matching, reviewed, verified, accepted }
  }
  function inspect(index) {
    const { sha, tested, pass, matching, reviewed, verified, accepted } = view()
    const fixed = sha !== broken
    if (index !== focus) {
      clearTimeout(stop)
      lab.classList.toggle('lab-back', index < focus)
      lab.classList.add('lab-walk')
      stop = setTimeout(() => lab.classList.remove('lab-walk', 'lab-back'), 640)
    }
    focus = index
    lab.dataset.focus = String(index)
    nodes.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
    const details = [
      [
        t('Acceptance criteria', 'Critérios de aceite'),
        'SPEC · C01',
        '2 × R$ 5 = R$ 10',
        t(
          'One mug costs R$ 5. Two cost R$ 10. Remove the last mug and the total must drop to R$ 0.',
          'Uma caneca custa R$ 5. Duas custam R$ 10. Ao remover a última caneca, o total deve voltar a R$ 0.',
        ),
      ],
      [
        'cart.js',
        'SHA ' + sha,
        fixed ? 'total = price * quantity' : 'total = price',
        fixed
          ? t(
              'The unit price now scales with quantity. Select Test to inspect the evidence for this version.',
              'O preço unitário agora é multiplicado pela quantidade. Selecione Teste para conferir a versão da prova.',
            )
          : t(
              'The function always returns the unit price, even if the cart is empty.',
              'A função sempre devolve o preço de uma unidade, até quando o carrinho está vazio.',
            ),
      ],
      [t('Cart test', 'Teste do carrinho'), 'SHA ' + tested],
      [
        t('Code review', 'Revisão de código'),
        'SHA ' + sha,
        reviewed
          ? t('Approved', 'Aprovada')
          : phase === 'review'
            ? t('Ready for review', 'Pronta para revisão')
            : t('Waiting for tests', 'Aguardando testes'),
        reviewed
          ? t(
              'The reviewer checked the change and all three cases against this exact commit.',
              'O revisor conferiu a alteração e os três casos neste mesmo commit.',
            )
          : phase === 'review'
            ? t(
                'Compare the calculation in cart.js with the spec. A quantity of zero should yield R$ 0.',
                'Compare o cálculo de cart.js com a especificação. Quantidade zero deve resultar em R$ 0.',
              )
            : t(
                'Review needs passing evidence for the candidate commit. Inspect Code and Test to compare their revisions.',
                'A revisão precisa de testes aprovados na candidata. Compare as versões em Código e Teste.',
              ),
      ],
      [
        t('Local environment', 'Ambiente local'),
        'SHA ' + sha,
        verified
          ? t('2 mugs · R$ 10', '2 canecas · R$ 10')
          : t('Waiting for verification', 'Aguardando verificação'),
        accepted
          ? t(
              'Simulated sign-off applies only to this local result.',
              'O aceite simulado vale só para este resultado local.',
            )
          : verified
            ? t(
                'The local check passed. Human sign-off is still pending.',
                'A verificação local passou. O aceite humano continua pendente.',
              )
            : reviewed
              ? t(
                  'Run the reviewed version here. The expected total is R$ 10.',
                  'Rode a versão revisada aqui. O total esperado é R$ 10.',
                )
              : t(
                  'The selected destination requires a reviewed commit before verification.',
                  'O destino escolhido exige um commit revisado antes da verificação.',
                ),
      ],
    ][index]
    set('labCaption', details[0])
    set('labHash', details[1])
    byId('labFact').hidden = index === 2
    byId('labTable').hidden = index !== 2
    if (index !== 2) {
      set('labKey', details[2])
      set('labExplanation', details[3])
      return
    }
    for (const cell of lab.querySelectorAll('[data-actual]')) {
      const n = Number(cell.dataset.actual)
      const actual = cost(tested, n)
      const correct = actual === n * 5
      cell.dataset.result = correct ? 'pass' : 'fail'
      cell.textContent = 'R$ ' + actual + (correct ? '  ✓' : '  ×')
    }
    set(
      'labTrace',
      !matching
        ? t('Different revisions', 'Versões diferentes') + ' · ' + tested + ' ≠ ' + sha
        : pass
          ? t('All three cases passed on this revision.', 'Três casos passaram nesta versão.')
          : t('Only the single mug passes.', 'Só o caso de uma caneca passou.'),
    )
  }
  function render() {
    const { sha, pass, matching, verified, accepted, reviewed } = view()
    const [index, next, label, title, reason] = flows[phase]
    const states = [
      ['ok', '2 × R$ 5'],
      [phase === 'bug' ? 'fail' : 'ok', sha],
      !matching
        ? ['wait', t('Old proof', 'Prova antiga')]
        : pass
          ? ['ok', t('3 passed', '3 passaram')]
          : ['fail', t('2 failed', '2 falharam')],
      reviewed
        ? ['ok', t('Approved', 'Aprovada')]
        : phase === 'review'
          ? ['wait', t('In review', 'Em revisão')]
          : ['off', t('Waiting', 'Aguardando')],
      accepted
        ? ['ok', t('Signed off', 'Aceito')]
        : verified
          ? ['wait', t('Sign-off', 'Aceite')]
          : reviewed
            ? ['wait', t('Check', 'Verificar')]
            : ['off', t('Blocked', 'Bloqueado')],
    ]
    lab.dataset.phase = phase
    const symbols = { ok: '✓', wait: '!', fail: '×', off: '·' }
    nodes.forEach((node, i) => {
      const [state, summary] = states[i]
      node.dataset.state = state
      node.querySelector('.lab-state').textContent = summary
      node.querySelector('i').textContent = symbols[state]
    })
    set('labTitle', title)
    set('labReason', reason)
    byId('labAct').querySelector('span').textContent = label
    byId('labAct').onclick = () => {
      phase = next || phases[selected]
      render()
    }
    inspect(index)
  }
  function choose(i) {
    selected = i
    phase = phases[i]
    cases.forEach((btn, n) => btn.setAttribute('aria-pressed', String(i === n)))
    render()
  }
  for (const [group, action] of [
    [cases, choose],
    [nodes, inspect],
  ]) {
    group.forEach((item, i) => {
      item.onclick = () => action(i)
      item.onkeydown = (event) => {
        const size = group.length
        const next = {
          ArrowLeft: (i + size - 1) % size,
          ArrowRight: (i + 1) % size,
          Home: 0,
          End: size - 1,
        }[event.key]
        if (!Number.isInteger(next)) return
        event.preventDefault()
        group[next].focus()
        action(next)
      }
    })
  }
  byId('labReset').onclick = () => choose(selected)
  render()
}
