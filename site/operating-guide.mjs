export function operatingGuide(t) {
  return [
    'harness',
    'layers',
    t('Factory handbook', 'Manual da Factory'),
    t('What does Factory control?', 'O que a Factory controla?'),
    t(
      'Factory is a harness for coding agents. You define the outcome and the permissions. The engine assigns work, runs the agreed checks and stops when evidence is missing. Follow one task list change to see how that contract works.',
      'A Factory é um harness para agentes de programação. Você define o resultado e as permissões. O motor distribui o trabalho, executa as verificações combinadas e interrompe o avanço quando falta uma prova. Veja como esse contrato funciona em uma lista de tarefas.',
    ),
    [
      [
        t('Define one vertical slice', 'Defina uma fatia vertical'),
        t(
          'Give one card a complete behavior someone can try, from clicking a filter to seeing the right tasks. Keep saving the filter between visits for a separate card. Try this example in spec.md.',
          'Coloque no mesmo cartão um comportamento que alguém possa testar de ponta a ponta, do clique no filtro à lista exibida. Deixe para outro cartão a opção de lembrar o filtro entre visitas. Experimente este exemplo em spec.md.',
        ),
        t(
          'code:# Filter tasks\n- Start with “Write” pending and “Review” complete.\n- Select Pending. Only “Write” should appear.\n- Select All. Both tasks should reappear with their original status.',
          'code:# Filtrar tarefas\n- Comece com “Escrever” pendente e “Revisar” concluída.\n- Selecione Pendentes. Só “Escrever” deve aparecer.\n- Selecione Todas. As duas devem voltar com o estado original.',
        ),
      ],
      [
        t('Check the plan', 'Confira o plano'),
        t(
          'In the guided CLI, G authorizes planning. Before implementation, open .factory/sprint-01/. Check files and dependencies in implementation-slices.md. Use the checklist in operacao/harness.md to ask how the test proves that hiding a task preserves it.',
          'No CLI guiado, G autoriza o planejamento. Antes de implementar, abra a pasta .factory/sprint-01/ e confira arquivos e dependências em implementation-slices.md. Use o roteiro de operacao/harness.md para avaliar se o teste prova que o filtro oculta a tarefa sem apagá-la.',
        ),
      ],
      [
        t('Reveal context as needed', 'Revele o contexto por etapa'),
        t(
          'Keep shared rules in AGENTS.md and link to the guide for list controls. This is progressive disclosure. The implementer gets the card, base revision and current step. Read-only reviewers get the candidate revision and evidence to check code, security, clarity and behavior.',
          'Deixe as regras gerais em AGENTS.md e indique onde consultar o guia da lista quando necessário. Esse acesso gradual ao contexto é chamado de progressive disclosure. Quem implementa recebe o cartão, a versão de origem e a etapa atual. Revisores em modo de leitura recebem a versão candidata e as provas para avaliar código, segurança, clareza e comportamento.',
        ),
      ],
      [
        t('Watch the context window', 'Acompanhe a janela de contexto'),
        t(
          'When Codex App Server reports usage, the adapter saves a checkpoint at 50%, requests a handoff at 60% and asks Codex to interrupt the turn at 65%. Without a measurement, usage stays unknown and the engine releases the implementation session after the turn.',
          'Quando o Codex App Server informa o uso, o adaptador registra um checkpoint aos 50%, pede a preparação da passagem aos 60% e solicita a interrupção do turno aos 65%. Sem medição, o uso fica desconhecido e o motor libera a sessão de implementação ao fim do turno.',
        ),
      ],
      [
        t('Resume safely', 'Confira a retomada'),
        t(
          'On a handoff, the engine checks the working copy and requires a new session to confirm it read the handoff before deleting the temporary file. In 0.4.1, two consecutive handoffs for the same role without a change to the working copy block the run. Review the scope before trying again. Automatic subdivision is still a proposal.',
          'Na passagem, o motor confere a cópia de trabalho e exige que a nova sessão confirme a leitura antes de apagar o arquivo temporário. Na 0.4.1, duas passagens seguidas do mesmo papel sem mudanças na cópia de trabalho bloqueiam a execução. Revise o escopo antes de tentar de novo. A subdivisão automática ainda é uma proposta.',
        ),
      ],
      [
        t('Test the right revision', 'Teste a versão certa'),
        t(
          'First see the test fail when Pending shows both tasks. After the fix, check both filters. Match the candidate commit to its test results and reviews. If the code changes, repeat the checks. VERIFICADA_LOCAL records a local result. A person still decides acceptance.',
          'Primeiro, veja o teste falhar quando Pendentes exibir as duas tarefas. Após a correção, confira os dois filtros. Confira se as provas e os pareceres apontam para o mesmo commit candidato. Se o código mudar, repita as verificações. VERIFICADA_LOCAL registra o resultado local. O aceite ainda cabe a uma pessoa.',
        ),
      ],
      [
        t('Try the preview', 'Experimente a prévia'),
        t(
          'The native queue uses Codex for implementation. OpenCode Inference and Anthropic Messages support planning. GitHub and MCP tools need separate permissions. The local CLI demo below uses a shopping cart, runs real tests and simulates implementation and reviews.',
          'A fila nativa usa o Codex para implementar. OpenCode Inference e a API Messages da Anthropic permitem planejar. GitHub e ferramentas MCP exigem permissões próprias. A demonstração local do CLI usa um carrinho de compras, executa testes reais e simula a implementação e as revisões.',
        ),
        'code:node factory.mjs --demo',
      ],
    ],
  ]
}
