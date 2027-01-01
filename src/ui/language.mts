// Translate UI labels after rendering, never the records the dashboard displays or sends.
const dashboardEnglish: Record<string, string> = {
  Ateliê: 'Studio',
  'Ateliê de instruções': 'Instruction studio',
  'Papéis da equipe': 'Team roles',
  'Conexões e privacidade': 'Connections & privacy',
  'Gerar plano': 'Generate plan',
  Processamento: 'Processing',
  'Plano salvo. Use K para autorizar o Codex para AFK.': 'Plan saved. Use K to allow Codex for AFK.',
  Automático: 'Automatic',
  Aprovação: 'Approval',
  'Merge solicitado': 'Merge requested',
  Próxima: 'Next',
  Consolidação: 'Consolidation',
  'Teste pós-merge': 'Post-merge check',
  'Retorno do PR': 'PR feedback',
  'Abertura do PR a confirmar': 'PR creation unconfirmed',
  'Sem dependências pendentes': 'No unresolved dependencies',
  Qualificação: 'Qualification',
  'Aceite humano': 'Human acceptance',
  Fechamento: 'Closing',
  'Conferir PR': 'Check PR',
  Conclusão: 'Completion',
  'Validado localmente': 'Verified locally',
  'Limite de rodadas': 'Round limit',
  'Visualização da sprint': 'Sprint views',
  'Mostrar o Fábio': 'Show Fábio',
  'Pronto para iniciar': 'Ready to start',
  'Aguarda a base': 'Waiting for base',
  Prévia: 'Preview',
  'Etapas percorridas': 'Stages traversed',
  Destino: 'Target',
  'Prova pendente': 'Evidence pending',
  'Prova de destino pendente': 'Target evidence pending',
  'Prova de destino divergente': 'Target evidence mismatch',
  'Destino verificado. Aguarda aceite humano.': 'Target verified. Human acceptance pending.',
  'Aceite recusado': 'Acceptance declined',
  'Aceite registrado': 'Acceptance recorded',
  'Prova inválida. Confira o registro local.': 'Invalid evidence. Review the local record.',
  'Divergência no destino': 'Target mismatch',
  'Prova inválida': 'Invalid evidence',
  'Aguarda aceite humano': 'Awaiting human acceptance',
  'Entrega recusada': 'Delivery rejected',
  'Entrega aceita': 'Delivery accepted',
  'Verificação no destino': 'Target verification',
  'Ambiente autorizado': 'Authorized environment',
  'Ambiente observado': 'Observed environment',
  'SHA esperado': 'Expected SHA',
  'SHA servido': 'Served SHA',
  'SHA-256 esperado do pacote': 'Expected package SHA-256',
  'SHA-256 observado do pacote': 'Observed package SHA-256',
  'Observado em': 'Observed at',
  'Recibo da observação': 'Observation receipt',
  'Decisão humana': 'Human decision',
  'Decidido em': 'Decided at',
  'Critério previsto': 'Planned criterion',
  'Critério informado': 'Reported criterion',
  'Comportamento observado': 'Observed behavior',
  'Resultado do critério': 'Criterion result',
  'Sem aceite': 'Not accepted',
  'Integração local sem PR remoto.': 'Local integration without a remote PR.',
  'Commit integrado': 'Merged commit',
  'Teste após integração': 'Post-integration test',
  Verificado: 'Verified',
  Divergente: 'Mismatch',
  Inválido: 'Invalid',
  Aceita: 'Accepted',
  Recusada: 'Rejected',
  'Em espera': 'On hold',
  'Sem cartões': 'No cards',
  Validação: 'Review',
  Integrado: 'Merged',
  'Revisão humana': 'Human review',
  'Ver pareceres': 'View reviews',
  'Ver código': 'View code',
  'Ver provas': 'View checks',
  'Na fila de merge': 'In merge queue',
  Após: 'After',
  'Primeiro texto': 'First text',
  'Duração do turno': 'Turn duration',
  'Gravação de cache sem medição': 'Cache writes not reported',
  'Leitura de cache sem medição': 'Cache reads not reported',
  'Sem medição': 'No measurement',
  'Quatro pareceres concluídos': 'All four reviews are in',
  'O Codex pode enviar o documento, contexto e trechos do projeto ao provedor associado ao seu login. Use dados fictícios e um projeto de confiança. Sem publicação no GitHub.':
    'Codex may send the document, context and project excerpts to your signed-in provider. Use sample data and a trusted project. Nothing is published to GitHub.',
  'Paralelismo possível': 'Can run in parallel',
  'Nenhuma implementação iniciada': 'Implementation has not started',
  'decisão sua': 'decision needed',
  'tarefa bloqueada': 'blocked task',
  'correção solicitada': 'change requested',
  'correções solicitadas': 'changes requested',
  'pareceres recebidos': 'reviews received',
  'tarefas concluídas': 'tasks complete',
  'Luz ambiente': 'Ambient light',
  Sistema: 'System',
  Claro: 'Light',
  Escuro: 'Dark',
  'Escolher iluminação': 'Choose appearance',
  'Visão geral': 'Overview',
  'Buscar tarefa ou comando': 'Search tasks or commands',
  Buscar: 'Search',
  'Navegar com /help, /provas ou /tarefa T07': 'Navigate with /help, /checks or /task T07',
  'Comando indisponível. Use /help para navegar.': 'Unknown command. Use /help to navigate.',
  'Sem resultados': 'No results',
  'Comando de navegação': 'Navigation command',
  'Redimensionar terminal': 'Resize terminal',
  'Cena anterior': 'Previous scene',
  'Próxima cena': 'Next scene',
  'Terminal do projeto': 'Project terminal',
  'Simulação local': 'Local simulation',
  'Execute na pasta extraída com o terminal da sua máquina. Aqui você só copia o comando.':
    'Run this in your terminal from the extracted folder. This view only copies the command.',
  Copiado: 'Copied',
  'Copiar comando': 'Copy command',
  'Mover para a direita': 'Move right',
  'Mover para baixo': 'Move to bottom',
  'Restaurar tamanho': 'Restore size',
  'Ampliar terminal': 'Maximize terminal',
  'Recolher terminal': 'Collapse terminal',
  Navegar: 'Navigate',
  Abrir: 'Open',
  Fechar: 'Close',
  Depois: 'Next',
  Demonstração: 'Demo',
  Reproduzir: 'Play',
  Integrada: 'Merged',
  'Em revisão': 'In review',
  'Na fila': 'Queued',
  'Demonstração local': 'Local demo',
  'Dados simulados. A demonstração não acessa o projeto.':
    'Simulated data. This demo does not access your project.',
  Base: 'Base',
  Candidata: 'Candidate',
  'Ver cartões ↓': 'Show cards ↓',
  Preparação: 'Setup',
  Construção: 'Build',
  Provas: 'Checks',
  Revisão: 'Review',
  'Pós-merge': 'Post-merge',
  'Revisões em paralelo': 'Parallel reviews',
  Fluxo: 'Flow',
  Revisores: 'Reviewers',
  Entrega: 'Delivery',
  'Sessão exclusiva · Clareza (limpeza)': 'Exclusive session · Clarity (cleanup)',
  '3 pareceres preservados. Só esse papel recebeu a solicitação.':
    '3 reviews preserved. Only this role received a request.',
  'Revisões independentes': 'Independent reviews',
  Verificação: 'Verification',
  'Correção solicitada': 'Changes requested',
  Código: 'Code',
  Segurança: 'Security',
  Aprovado: 'Approved',
  Clareza: 'Clarity',
  'Em análise': 'Reviewing',
  'Ver pareceres →': 'View reviews →',
  'Janela de contexto': 'Context window',
  'Sessão ativa': 'Active session',
  '65% · Troca': '65% · Switch',
  Auto: 'Auto',
  'Supervisão ativa.': 'Supervision active.',
  Sinal: 'Signal',
  'Último evento': 'Last event',
  'Novas tentativas': 'Retries',
  Som: 'Sound',
  ligado: 'on',
  'Revisão exclusiva': 'Isolated review',
  'Tentativa 1 de 1': 'Attempt 1 of 1',
  'Último incidente': 'Latest incident',
  Revisões: 'Reviews',
  Passagens: 'Handoffs',
  'Clareza e simplicidade': 'Clarity and simplicity',
  'EM ANALISE': 'REVIEWING',
  Atividade: 'Activity',
  'Nova sessão': 'New session',
  'Clareza · 3 pareceres preservados': 'Clarity · 3 reviews preserved',
  'Leitura do projeto': 'Project check',
  'Duas reservas coincidentes · HEAD e branch conferem':
    'Two matching reservations · HEAD and branch match',
  'Sessões do cartão': 'Card sessions',
  'Nova leitura': 'Refresh',
  'Sessão exclusiva de limpeza. Três pareceres preservados.':
    'Exclusive clarity session. Three reviews retained.',
  Diagnóstico: 'Diagnostics',
  'A passagem e a cópia anterior conferem.': 'The handoff matches the previous copy.',
  'Demonstração local · Agentes simulados': 'Local demo · Simulated agents',
  'Selecionar momento da demonstração': 'Select demo scene',
  'Usar tema escuro': 'Use dark theme',
  'Fluxo da tarefa': 'Task flow',
  'Diagrama do processo': 'Process diagram',
  'Hora da medição': 'Measurement time',
  'Escolher sessão': 'Select a session',
  Supervisão: 'Supervision',
  Inspeção: 'Inspection',
  'Alterações no código': 'Code changes',
  '1 arquivo': '1 file',
  'Candidata local': 'Local candidate',
  'Diff de código': 'Code diff',
  'Provas locais': 'Local checks',
  REGISTRADAS: 'RECORDED',
  'Evidências vinculadas à candidata.': 'Evidence linked to the candidate.',
  'Fila física da sprint': 'Sprint device queue',
  'ADIADA · V01 · V03 · V04 · V06 · V08 · V09 · V13 · V15':
    'DEFERRED · V01 · V03 · V04 · V06 · V08 · V09 · V13 · V15',
  'Passagens do cartão atual': 'Current card handoffs',
  coordenacao: 'coordination',
  Íntegra: 'Intact',
  'Preparação do handoff solicitada.': 'Handoff requested.',
  'Preparando passagem': 'Preparing handoff',
  'Em pausa': 'Paused',
  'Último registro': 'Last record',
  'Limite de contexto registrado. Aguardando a nova sessão.':
    'Context limit recorded. Waiting for the next session.',
  PAUSADO: 'PAUSED',
  'Troca de sessão': 'Session switch',
  'Aguardando a primeira medição desta sessão.': 'Waiting for the first measurement in this session.',
  'Clareza · nova janela': 'Clarity · new window',
  'Abaixo do limiar de handoff.': 'Below the handoff threshold.',
  'Leitura confirmada': 'Read confirmed',
  'Clareza · passagem conferida': 'Clarity · handoff verified',
  Consolidando: 'Collecting reviews',
  'Requer correção': 'Changes needed',
  'Último uso registrado. Sessão sem atividade confirmada.':
    'Last recorded usage. No confirmed activity in this session.',
  'Pareceres recebidos': 'Reviews received',
  'Quatro revisores': 'Four reviewers',
  Construindo: 'Building',
  'Rodada 2 sem candidata registrada. A contagem de pareceres recomeça para a nova versão.':
    'Round 2 has no recorded candidate. Review counts restart for this version.',
  Desenvolvimento: 'Development',
  'Fluxo do cartão': 'Card flow',
  'Etapa anterior': 'Previous step',
  Critérios: 'Criteria',
  'Sem lote': 'No batch',
  Integração: 'Integration',
  'Ver código →': 'View code →',
  Coordenação: 'Coordination',
  'Retomada autorizada': 'Resume authorized',
  'Diff do Git': 'Git diff',
  'Início de turno': 'Turn started',
  'Coordenação · corrigir V03': 'Coordination · fix V03',
  'Verificação · passagem conferida': 'Verification · handoff verified',
  'Verificação · nova janela': 'Verification · new window',
  'Duas reservas coincidentes · HEAD diferente da base · sem candidata registrada':
    'Two matching reservations · HEAD differs from base · no candidate recorded',
  Execução: 'Run',
  'Retomada da revisão com três pareceres preservados.': 'Review resumed with three preserved reports.',
  'Sem candidata registrada para esta rodada. As revisões começam após as provas locais.':
    'No candidate recorded for this round. Reviews follow local checks.',
  'Nenhum registro detalhado disponível para este cartão.': 'No details recorded for this card.',
  'Aguardando 4 pareceres.': 'Waiting for 4 reviews.',
  'Maior uso ativo': 'Peak active usage',
  'Análise em andamento.': 'Review in progress.',
  'Nova candidata · quatro revisões': 'New candidate · four reviews',
  'Testes da nova candidata': 'New candidate tests',
  'Provas simuladas da rodada 2.': 'Simulated checks for round 2.',
  Publicando: 'Publishing',
  'A publicação do PR precede as verificações de CI.': 'The PR is published before CI checks run.',
  'Etapas da entrega': 'Delivery stages',
  'O número do PR aparecerá quando o controlador registrar a abertura.':
    'The PR number will appear when the controller records it.',
  'Sem registro': 'Not recorded',
  'Aguardando PR': 'Waiting for PR',
  Pendente: 'Pending',
  'Ver provas →': 'View checks →',
  'Abrindo PR': 'Opening PR',
  'Aprovado neste cenário simulado.': 'Approved in this simulation.',
  'Acompanhando PR': 'Following PR',
  'Aguardando as verificações do GitHub.': 'Waiting for GitHub checks.',
  'A leitura usa o registro local do controlador.': 'Based on the local controller log.',
  'Em andamento': 'In progress',
  'PR #42 · aguardando as verificações': 'PR #42 · waiting for checks',
  'Merge solicitado. Aguardando confirmação do GitHub.':
    'Merge requested. Waiting for GitHub confirmation.',
  'O pedido de merge ainda não confirma a integração.': 'A merge request does not confirm integration.',
  Liberada: 'Allowed',
  Solicitado: 'Requested',
  'Pedido de merge registrado': 'Merge request recorded',
  Preparando: 'Preparing',
  'Preparação da tarefa': 'Task setup',
  'Preparar a base e os testes antes da implementação.':
    'Prepare the base and tests before implementation.',
  'SE NECESSÁRIO': 'IF NEEDED',
  'Base e teste': 'Base and test',
  Worktree: 'Worktree',
  Sessão: 'Session',
  'Sem medição de contexto neste cartão.': 'No context measurement for this card.',
  '0 arquivos': '0 files',
  'Aguardando alterações no escopo deste cartão.': 'Waiting for changes in the scope of this card.',
  'Sem atividade neste cartão.': 'No activity on this card.',
  'Coordenação · preparar T07': 'Coordination · prepare T07',
  'Duas reservas coincidentes': 'Two matching reservations',
  'Ambiente local': 'Local environment',
  'Preparação guiada': 'Guided setup',
  'Preparação do projeto': 'Project setup',
  Projeto: 'Project',
  Documento: 'Document',
  Plano: 'Plan',
  Implementação: 'Implementation',
  'No terminal': 'In the terminal',
  'Escolha sua especificação': 'Choose your specification',
  'Selecione um arquivo Markdown. A cópia fica em .factory e o documento original permanece no lugar.':
    'Select a Markdown file. A copy goes to .factory and the original stays in place.',
  'Escolher arquivo': 'Choose file',
  'Voltar ao menu': 'Back to menu',
  Ajuda: 'Help',
  'TypeScript · 2 guias · CI e testes detectados · MCP':
    'TypeScript · 2 guides · CI and tests detected · MCP',
  'Guias para a IA': 'AI guides',
  'AGENTS.md · 2 links confirmados. Consulte os guias relevantes para cada tarefa.':
    'AGENTS.md · 2 links verified. Check relevant guides for each task.',
  'Verifique o caminho de sucesso e os casos de recusa. Teste o contrato do servidor MCP com dados fictícios.':
    'Check the happy path and denial cases. Test the MCP server contract with sample data.',
  'Skills locais': 'Local skills',
  'Encontradas em disco · to-tickets, tdd, handoff e clean-code. Confira a habilitação no Codex.':
    'Found on disk · to-tickets, tdd, handoff and clean-code. Check availability in Codex.',
  'Teclas no terminal': 'Terminal shortcuts',
  'Confira o projeto antes de planejar': 'Check your project before planning',
  'O provedor pode receber documentos, respostas e contexto. Aprove o PRD, responda à entrevista técnica e aprove a SPEC no terminal antes de gerar as fatias.':
    'The provider may receive documents, answers and context. Approve the PRD, answer the technical interview and approve the SPEC in the terminal before slicing.',
  'Preparando o plano': 'Preparing the plan',
  'Acompanhe a etapa no terminal. A implementação aguarda sua decisão.':
    'Follow progress in the terminal. Implementation needs your approval.',
  'Preparação interrompida': 'Preparation paused',
  'Use N no menu do terminal para voltar à preparação. Nenhum executor iniciado.':
    'Press N in the terminal menu to resume setup. No executor started.',
  'Plano salvo para conferência': 'Plan saved for review',
  'Confira os comandos e o escopo em plano.json e implementation-slices.md. A execução automática está indisponível. Consulte os cartões com G no menu.':
    'Check commands and scope in plano.json and implementation-slices.md. Automatic execution is unavailable. Use G in the menu to view the cards.',
  'Conferindo a autorização': 'Checking permission',
  'A Factory vai conferir o plano, a base e as reservas antes de iniciar.':
    'Factory will check the plan, base and reservations before starting.',
  'Preparação pendente': 'Setup pending',
  'Confira o motivo no terminal antes de continuar. Volte ao menu e confira o estado do projeto.':
    'Check the reason in the terminal before continuing. Return to the menu to check project status.',
  'Planejar com Codex': 'Plan with Codex',
  'Revise os cartões e as provas': 'Review cards and checks',
  'A implementação permite ao Codex escrever em branches locais e executar testes. Se preferir decidir depois, retome com N sem gerar outro plano.':
    'Implementation allows Codex to write to local branches and run tests. Resume with N to decide later without generating a new plan.',
  'Autorizar implementação': 'Approve implementation',
  'Manter o plano': 'Keep the plan',
  'Ordem planejada': 'Planned order',
  'Onda 1': 'Wave 1',
  'Onda 2': 'Wave 2',
  'Cartões na mesma onda podem avançar em paralelo. A integração segue a ordem do plano.':
    'Cards in the same wave can run in parallel. Integration follows the plan order.',
  'Antes de implementar': 'Before implementation',
  'Plano · to-tickets solicitada ao Codex. Uso efetivo não comprovado. Confira a habilitação no Codex. Nenhuma instalação automática.':
    'Plan · requested to-tickets from Codex. Usage unverified. Check availability in Codex. No automatic installation.',
  'em disco': 'on disk',
  'não localizada': 'not found',
  'Sem dependências declaradas · 1 guia no escopo · 1 arquivo · 1 prova prevista':
    'No declared dependencies · 1 guide in scope · 1 file · 1 planned check',
  'MCP · simule o servidor e teste permissão, recusa e repetição.':
    'MCP · mock the server and test access, denial and retries.',
  'Foco sugerido · tdd': 'Suggested focus · tdd',
  'Defina a prova pública de sucesso e a de falha antes da mudança.':
    'Define observable success and failure checks before making changes.',
  'Após T01, T02 · 2 guias no escopo · 2 arquivos · 2 provas previstas · risco alto':
    'After T01, T02 · 2 guides in scope · 2 files · 2 planned checks · high risk',
  'Ao reabrir pela entrada pública, confira o estado salvo e as permissões. Teste também a reversão.':
    'Reopen via the public entry point and check saved state and permissions. Test rollback as well.',
  'Foco sugerido · tdd + handoff + code-review + code-review-and-quality':
    'Suggested focus · tdd + handoff + code-review + code-review-and-quality',
  'Inventário local de skills': 'Local skills',
  'Provas sugeridas por cartão': 'Suggested checks by card',
  Atenção: 'Attention',
  'Confirmação suspensa': 'Confirmation suspended',
  'Pausa manual preservada. Se o terminal ainda aguarda uma resposta, Enter volta ao menu. Quando a pausa terminar, use D e depois N para conferir o projeto.':
    'Manual pause preserved. If the terminal expects an answer, press Enter to go back. After the pause, press D then N to check the project.',
  'Só leitura': 'Read only',
  'Plano salvo': 'Plan saved',
  'O Kanban está disponível em leitura. Volte à preparação com N no terminal quando quiser implementar.':
    'Kanban is available in read-only mode. Return to setup with N in the terminal when ready to implement.',
  'Código e qualidade': 'Code quality',
  CORRIGIR: 'CHANGES REQUESTED',
  APROVADO: 'APPROVED',
  Confirmado: 'Confirmed',
  'Usar tema claro': 'Use light theme',
  'Ativar alertas': 'Enable alerts',
  'Alertas ativos': 'Alerts on',
  'Pausar demo': 'Pause demo',
  'Leitura interrompida': 'Read interrupted',
  'Lendo o estado local…': 'Reading local state…',
  'Última leitura preservada. O painel tenta reconectar.': 'Last reading preserved. Reconnecting.',
  'Aguardando uma leitura consistente. Confira a raiz do projeto, o estado e o endereço privado do painel.':
    'Waiting for a consistent snapshot. Check the project root, status and private dashboard address.',
  'Sem dados': 'No data',
  'Ocultar cartões ↑': 'Hide cards ↑',
  'Expandir cartões': 'Show cards',
  Planejamento: 'Planning',
  Repositórios: 'Repositories',
  Fila: 'Queue',
  Revisor: 'Reviewer',
  'Falha esperada na base': 'Expected failure on the base',
  'Teste após a correção': 'Test after the fix',
  'Ação necessária': 'Action needed',
  Contexto: 'Context',
  'Teste inicial': 'First test',
  Verificando: 'Checking',
  Integrando: 'Integrating',
  'Testando integração': 'Testing integration',
  'Aguardando aceite': 'Awaiting acceptance',
  'Aguardando resposta': 'Awaiting response',
  'Reserva presente': 'Reservation found',
  'Pausa solicitada': 'Pause requested',
  'Sem reserva': 'No reservation',
  'Atividade incerta': 'Activity uncertain',
  'Fila encerrada': 'Queue closed',
  Bloqueada: 'Blocked',
  'Em disco': 'On disk',
  Pausada: 'Paused',
  'Sem AGENTS.md na raiz': 'No root AGENTS.md',
  Bloqueio: 'Blocked',
  'Na sequência': 'Next',
  'Etapa atual': 'Current step',
  'Uso do contexto': 'Context usage',
  Pausar: 'Pause',
  Anterior: 'Previous',
  Próximo: 'Next',
  Cartões: 'Cards',
  Handoff: 'Handoff',
  Privacidade: 'Privacy',
  'Revisar plano': 'Review plan',
  PAUSA: 'PAUSED',
  'Somente leitura': 'Read only',
  'Sua ação é necessária': 'Your action is needed',
  'Dados anteriores': 'Previous snapshot',
  'Conferindo sinal': 'Checking connection',
  'Comportamento esperado': 'Expected behavior',
  Arquivos: 'Files',
  'Arquivos alterados': 'Changed files',
  Bloqueado: 'Blocked',
  Iniciando: 'Starting',
  Concluído: 'Done',
  Executando: 'Running',
  Desligado: 'Off',
  desligado: 'off',
  'Plano de execução': 'Execution plan',
  Concluída: 'Done',
  'Sem atividade': 'No activity',
  Painel: 'Dashboard',
  'Prova física': 'Device check',
  'Fila física': 'Device queue',
  Reprodução: 'Replay',
  'Sem dados disponíveis.': 'No data available.',
  Concluídas: 'Completed',
  'Próxima ação': 'Next action',
  Aguardando: 'Waiting',
  'Foco sugerido': 'Suggested focus',
  'Dados locais': 'Local data',
  Tarefa: 'Task',
  Tarefas: 'Tasks',
  Sessões: 'Sessions',
  Alterações: 'Changes',
  Dependências: 'Dependencies',
  'A fazer': 'To do',
  'Em execução': 'Running',
  Concluídos: 'Completed',
  'Fechar cartões ↑': 'Hide cards ↑',
  'Plano preservado': 'Plan kept',
  Foco: 'Focus',
  Opções: 'Options',
  'Trocar tema': 'Change theme',
  'Risco alto': 'High risk',
  'Aguardando decisão': 'Awaiting decision',
  'Revisão pendente': 'Review pending',
}
const sampleEnglish: Record<string, string> = {
  'Catálogo de produtos': 'Product catalog',
  'Busca de produtos': 'Product search',
  'Resumo do pedido': 'Order summary',
  'Cupons de desconto': 'Discount codes',
  'Endereço de entrega': 'Shipping address',
  'Cálculo de frete': 'Shipping rates',
  'Opções de pagamento': 'Payment options',
  'Confirmação de pedido': 'Order confirmation',
  'Histórico de compras': 'Order history',
  Rastreamento: 'Order tracking',
  'Estoque disponível': 'Stock availability',
  'Lista de favoritos': 'Wishlist',
  'Perfil do cliente': 'Customer profile',
  'Alertas de estoque': 'Stock alerts',
  Devoluções: 'Returns',
  Avaliações: 'Product reviews',
  Recompensas: 'Rewards',
  'Relatório de vendas': 'Sales report',
  '01 · Recuperação exclusiva': '01 · Isolated recovery',
  '02 · Preparar handoff': '02 · Prepare handoff',
  '03 · Troca de sessão': '03 · Switch session',
  '04 · Nova sessão': '04 · New session',
  '05 · Leitura confirmada': '05 · Read confirmed',
  '06 · Consolidar pareceres': '06 · Collect reviews',
  '07 · Correção': '07 · Fix',
  '08 · Segunda rodada': '08 · Second round',
  '09 · Abrir PR': '09 · Open PR',
  '10 · Acompanhar CI': '10 · Follow CI',
  '11 · Solicitar merge': '11 · Request merge',
  '12 · Pós-merge': '12 · Post-merge',
  '13 · Próxima tarefa': '13 · Next task',
  '14 · Escolher documento': '14 · Choose document',
  '15 · Autorizar o plano': '15 · Approve planning',
  '16 · Revisar cartões': '16 · Review cards',
  '17 · Pausa manual': '17 · Manual pause',
  '18 · Plano salvo': '18 · Plan saved',
  'Rascunhos de pedidos': 'Order drafts',
  'Falta o parecer de Clareza. Código e Verificação pediram correção.':
    'Clarity has not reported yet. Code and Verification requested changes.',
  'Analisando clareza e duplicação no fluxo de pedidos.':
    'Checking the order flow for clarity and duplication.',
  'Código e qualidade': 'Code quality',
  CORRIGIR: 'CHANGES REQUESTED',
  'Exemplo de revisão. Falta uma prova de recuperação após uma interrupção.':
    'Sample review. A recovery test after interruption is missing.',
  'Verificação independente': 'Independent verification',
  'V03 · Descartar o rascunho ao voltar depois de uma nova autenticação.':
    'V03 · Discard the draft on return after reauthentication.',
  'Segurança e privacidade': 'Security and privacy',
  APROVADO: 'APPROVED',
  'O fluxo respeita o limite de autorização neste cenário simulado.':
    'The workflow respects the authorization limit in this simulation.',
  'Resumo registrado': 'Recorded summary',
  'Preservar o pedido e descartar o rascunho ao sair.': 'Keep the order and discard the draft on exit.',
  'Os quatro pareceres estão disponíveis para consolidação. Código e Verificação pediram correção.':
    'All four reviews can now be combined. Code and Verification requested changes.',
  'Parecer registrado · Clareza (limpeza)': 'Review recorded · Clarity (cleanup)',
  'Resultado recebido. A coordenação confere o lote.': 'Result received. Checking the batch.',
  'As responsabilidades da interface estão bem separadas.':
    'Interface responsibilities are clearly separated.',
  'Os testes pós-integração precedem T07.': 'Post-merge tests run before T07.',
  'Commit integrado · b2a331ef987a': 'Merged commit · b2a331ef987a',
  Confirmado: 'Confirmed',
  Validando: 'Validating',
  'Merge confirmado · teste de integração': 'Merge confirmed · integration test',
}
export function dashboardLabel(raw: string, demo: boolean): string {
  const v = raw.trim()
  if (!v) return raw
  const exact = (s: string): string | undefined =>
    Object.hasOwn(dashboardEnglish, s)
      ? dashboardEnglish[s]
      : demo && Object.hasOwn(sampleEnglish, s)
        ? sampleEnglish[s]
        : undefined
  const lookup = exact(v)
  if (lookup) return raw.replace(v, () => lookup)
  const format = (part: string): string => {
    const label = exact(part)
    if (label) return label
    return part
      .replace(/^Após (T\d+(?:, T\d+)*)$/, 'After $1')
      .replace(
        /^([\d.]+) de ([\d.]+) tokens de entrada em cache \(([\d,]+)%\)$/,
        (_, cached, input, rate) =>
          cached.replaceAll('.', ',') +
          ' of ' +
          input.replaceAll('.', ',') +
          ' input tokens cached (' +
          rate.replace(',', '.') +
          '%)',
      )
      .replace(/^(\d+),(\d+) s$/, '$1.$2 s')
      .replace(/^Medição às (\d\d:\d\d:\d\d)$/, 'Measured at $1')
      .replace(/^Último registro (\d\d:\d\d:\d\d)$/, 'Last update $1')
      .replace(/^formato V(\d+)$/, 'V$1 format')
      .replace(/^Rodada (\d+(?:\/\d+)?)$/, 'Round $1')
      .replace(/^Onda (\d+)$/, 'Wave $1')
      .replace(/^Aguardando (\d+)$/, 'Waiting for $1')
      .replace(/^(\d+) de (\d+) recuperações da tarefa$/, '$1 of $2 task recoveries')
      .replace(/^(\d+) de (\d+) concluídos( na V5)?$/, '$1 of $2 done$3')
      .replace(/ done na V5$/, ' done in V5')
      .replace(
        /^(\d+) de (\d+)( pareceres recebidos)?$/,
        (_, n, total, reviews) => n + ' of ' + total + (reviews ? ' reviews received' : ''),
      )
      .replace(
        /^(\d+) aprovaç(?:ões|ão)( e (\d+) pedidos de correção)?$/,
        (_, n, more, fixes) =>
          n +
          (n === '1' ? ' approval' : ' approvals') +
          (more ? ' and ' + fixes + ' change requests' : ''),
      )
      .replace(/^(\d+) pedidos de correção$/, '$1 change requests')
      .replace(/^(\d+) pendentes?$/, '$1 pending')
      .replace(/^(\d+) arquivos$/, '$1 files')
      .replace(/^(T\d+|PR #\d+) concluída$/, '$1 complete')
      .replace(/^Faltam (\d+),(\d+) p.p. para preparar o handoff$/, '$1.$2 pp to handoff')
      .replace(/^Leitura da passagem confirmada$/, 'Handoff read confirmed')
      .replace(/^(\d+),(\d+)%$/, '$1.$2%')
      .replace(
        /^A conferência compara o conteúdo local ao hash salvo$/,
        'The check compares local content with the saved hash',
      )
      .replace(/^Ela não confirma a leitura pelo agente$/, 'It does not confirm that the agent read it')
      .replace(
        /^Uma correção pode devolver a candidata à construção$/,
        'A fix can send the candidate back to build',
      )
      .replace(/^construção$|^preparação$/, (w) => (w === 'construção' ? 'build' : 'setup'))
      .replace(
        /^A linha de retorno indica o caminho de correção$/,
        'The return path shows where fixes go',
      )
  }
  const out = v
    .split(/( · |\. (?=[A-ZÀ-Ý0-9])|\.$)/)
    .map(format)
    .join('')
  return raw.replace(v, () => out)
}
export function installDashboardLanguage(demo: boolean, storage?: () => Storage) {
  if (typeof document === 'undefined' || !document.createTreeWalker || !document.body) return
  const toggle = document.getElementById('language')!
  let en = true
  try {
    en = storage?.().getItem('factory.language') !== 'pt-BR'
  } catch {}
  const originals = new WeakMap<Node, { pt: string; display: string }>()
  function apply(node: Node) {
    const value = node.nodeValue
    if (
      !value ||
      !value.trim() ||
      node.parentElement?.closest(
        'script,style,pre,code,#language,[translate=no],.filename,.diff,.file-path',
      )
    )
      return
    const before = originals.get(node)
    const pt = before?.display === value ? before.pt : value
    const display = en ? dashboardLabel(pt, demo) : pt
    if (display !== value) node.nodeValue = display
    originals.set(node, { pt, display })
  }
  function update(root: Node) {
    if (root.nodeType === Node.TEXT_NODE) return apply(root)
    if (!(root instanceof Element) || root.closest('script,style,pre,code,[translate=no]')) return
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) apply(walker.currentNode)
    for (const el of [root, ...root.querySelectorAll('[title],[aria-label]')]) {
      for (const name of ['aria-label', 'title']) {
        const att = el.getAttributeNode(name)
        if (att) apply(att)
      }
    }
  }
  function switchLanguage() {
    document.documentElement.lang = en ? 'en' : 'pt-BR'
    toggle.textContent = en ? 'PT' : 'EN'
    toggle.title = en ? 'Mudar para português' : 'Switch to English'
    update(document.body)
  }
  toggle.onclick = () => {
    en = !en
    try {
      storage?.().setItem('factory.language', en ? 'en' : 'pt-BR')
    } catch {}
    switchLanguage()
  }
  switchLanguage()
  const changes = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') {
        const attribute = (record.target as Element).getAttributeNode(record.attributeName!)
        if (attribute) apply(attribute)
      }
      if (record.type === 'characterData') apply(record.target)
      for (const node of record.addedNodes) update(node)
    }
  })
  changes.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['title', 'aria-label'],
  })
}
