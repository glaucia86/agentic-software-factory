import type { Language } from './appearance.mjs'
// Only render UI labels and Factory-generated summaries. Source documents, titles, paths and protocol values stay intact.
const english: Record<string, string> = {
  'Conexões e privacidade': 'Connections & privacy',
  'Planejar com o provedor abaixo?': 'Plan with this provider?',
  'O provedor pode receber documentos, respostas e contexto. Sem publicação no GitHub.':
    'The provider may receive documents, answers and project context. Nothing will be published to GitHub.',
  'G autoriza o planejamento com o destino exibido · Enter volta >':
    'G authorizes planning with the displayed destination · Enter goes back >',
  'Plano salvo. Use K para autorizar o Codex para AFK.': 'Plan saved. Use K to allow Codex for AFK.',
  'Gerando fatias da SPEC em modo de leitura.': 'Slicing the SPEC in read-only mode.',
  'G pode enviar documentos, respostas e contexto ao provedor escolhido em K. Sem publicação remota.':
    'G can send documents, answers and context to the provider selected in K. No remote publishing.',
  'Você aprova o PRD, responde à entrevista técnica e aprova a SPEC antes das fatias. A implementação exige outra decisão.':
    'Approve the PRD, answer the technical interview and approve the SPEC before slicing. Implementation requires a separate decision.',
  'Use G para aprovar o PRD e a SPEC antes de gerar as fatias.':
    'Use G to review and approve the PRD and SPEC before slicing.',
  'Abra um terminal interativo para aprovar os documentos.':
    'Open an interactive terminal to approve the documents.',
  'Confira as conexões em K antes de planejar.': 'Check connections in K before planning.',
  'Rascunho preservado. Retome com G para continuar a revisão.':
    'Draft saved. Press G to resume your review.',
  'G autoriza apenas o planejamento. Você aprova o PRD e a SPEC antes de gerar as fatias. Enter volta sem planejar.':
    'G allows planning only. Approve the PRD and SPEC before slicing. Enter goes back without planning.',
  'Confira o PRD e a SPEC no terminal. As fatias aguardam as duas aprovações.':
    'Check the PRD and SPEC in the terminal. Slicing requires both approvals.',
  'Troca de sessão': 'Session handoff',
  Entrega: 'Delivery',
  'Preparando passagem': 'Preparing handoff',
  'Nova leitura da passagem': 'Reading handoff',
  'Nova base': 'New base',
  VERIFICADA_LOCAL: 'LOCALLY VERIFIED',
  INTEGRADA: 'MERGED',
  TELEMETRIA: 'TELEMETRY',
  REPROVADO: 'CHANGES REQUIRED',
  'Parecer simulado': 'Simulated review',
  'Próxima ação': 'Next action',
  PLANEJAMENTO: 'PLANNING',
  METODO: 'METHOD',
  'NOVA BASE': 'NEW BASE',
  'Escolher uma especificação?': 'Choose a specification?',
  'Escolher SPEC': 'Choose SPEC',
  'volta ao menu': 'back to menu',
  'A Factory copia o Markdown para .factory/spec.md. O original fica intacto.':
    'Factory copies the Markdown file to .factory/spec.md and leaves the original intact.',
  'Gerar o plano com o Codex?': 'Generate the plan with Codex?',
  Planejar: 'Plan',
  volta: 'back',
  'O Codex pode enviar documentos, respostas e contexto do projeto ao provedor do seu login. Sem publicação no GitHub.':
    'Codex may send documents, answers and project context to your provider. Nothing will be published to GitHub.',
  'Iniciar a implementação?': 'Start implementation?',
  Implementar: 'Implement',
  'mantém o plano': 'keep the plan',
  'O Codex pode enviar contexto ao provedor do seu login, escrever em branches locais e executar testes. Sem publicação no GitHub.':
    'Codex may send context to your provider, write to local branches and run tests. Nothing will be published to GitHub.',
  Contexto: 'Context',
  Plano: 'Plan',
  Revisão: 'Review',
  Execução: 'Run',
  'Preparação guiada': 'Guided setup',
  'Aguarda decisão': 'Decision needed',
  Resumo: 'Summary',
  Cartões: 'Cards',
  Provas: 'Checks',
  Eventos: 'Events',
  Ajuda: 'Help',
  AJUDA: 'HELP',
  'O Ajustes': 'O Settings',
  Dica: 'Tip',
  'Use 1 a 4 para trocar de aba. Use as setas para navegar. Nenhuma dessas teclas autoriza uma ação.':
    'Press 1–4 to switch tabs or use the arrow keys. These keys never authorize an action.',
  'Em disco': 'On disk',
  'Nenhuma correspondência': 'No matches',
  Duplicadas: 'Duplicates',
  'Consulta parcial.': 'Partial scan.',
  'A disponibilidade depende do Codex. Se não houver uma única to-tickets habilitada, a Factory usa instruções internas.':
    'Availability depends on Codex. Unless exactly one to-tickets skill is enabled, Factory uses built-in instructions.',
  'A verificar': 'Checks to run',
  Tecnologia: 'Stack',
  Documento: 'Document',
  'Escolha um arquivo .md': 'Select a .md file',
  Guias: 'Guides',
  Testes: 'Tests',
  'Script declarado': 'Script declared',
  'script de teste declarado': 'test script declared',
  'Confira o script de teste declarado antes de executá-lo.':
    'Check the declared test script before running it.',
  'Pasta detectada': 'Folder found',
  'A localizar': 'Not found yet',
  Integração: 'Integration',
  'CI detectado': 'CI detected',
  'CI a confirmar': 'CI unconfirmed',
  'Selecionar um Markdown': 'Choose a Markdown file',
  'Copiar para .factory': 'Copy to .factory',
  'Revisar o contexto': 'Review context',
  'Aprovar o PRD': 'Approve the PRD',
  'Entrevista técnica': 'Technical interview',
  'Revisar e aprovar a SPEC': 'Request your review of SPEC',
  'NO PROJETO': 'IN THIS PROJECT',
  'AO PRESSIONAR': 'WHEN YOU PRESS',
  'Somente planejamento · PRD e SPEC exigem aprovação': 'Planning only · PRD and SPEC need approval',
  'Escrita local e testes': 'Local changes and tests',
  'Cópia local': 'Local copy',
  'Risco alto em': 'High risk on',
  ' cartões': ' cards',
  'Volte ao resumo com 1. Enter sai sem autorizar.':
    '1 returns to the summary. Enter exits without approval.',
  'Use 1 para voltar à decisão sem repetir a análise.':
    '1 returns to the decision without another scan.',
  'Há skills duplicadas. Confira a origem antes de usar.':
    'Duplicate skills found. Check their source first.',
  'Estar em disco não garante que o Codex usou a skill.':
    'A local file does not prove Codex used the skill.',
  'Use 1 para comparar as provas com as dependências.': 'Press 1 to compare checks and dependencies.',
  'Estas provas ainda precisam ser executadas.': 'These checks still need to run.',
  'C faz uma cópia local. O original fica intacto.':
    'C saves a local copy and keeps the original intact.',
  'Há risco alto. Confira as provas antes de decidir.': 'High risk. Review the checks before deciding.',
  'O sinal + indica cartões que podem avançar em paralelo.':
    'A plus sign marks cards that can run in parallel.',
  'Enter guarda o plano. Você pode voltar com N.': 'Enter keeps the plan. Return with N.',
  'Ainda falta confirmar como validar a integração.': 'Confirm how to verify the integration.',
  'Use 2 para ver como a entrega poderá ser comprovada.': 'Press 2 to see how to verify the result.',
  'Verifique o comportamento esperado em cada tarefa.': 'Check the expected behavior for each task.',
  'Confirme como validar a integração.': 'Confirm how to verify the integration.',
  'RAG · teste as fontes, a ausência de evidência e o isolamento entre usuários.':
    'RAG · test sources, missing evidence and isolation between users.',
  'RAG · teste fontes, ausência de evidência e isolamento com dados fictícios.':
    'RAG · test sources, missing evidence and isolation with sample data.',
  'MCP · simule o servidor e teste permissão, recusa e repetição.':
    'MCP · mock the server and test access, denial and retries.',
  'Ao reabrir pela entrada pública, confira o estado salvo e as permissões.':
    'Reopen via the public entry point and check saved state and permissions.',
  'Defina a prova pública de sucesso e a de falha antes da mudança.':
    'Define observable success and failure checks before making changes.',
  'Teste também a reversão.': 'Test rollback as well.',
  'Foco sugerido': 'Suggested focus',
  'Sem dependências declaradas': 'No declared dependencies',
  'risco alto': 'high risk',
  'a confirmar': 'unconfirmed',
  'Plano · to-tickets solicitada ao Codex.': 'Plan · requested to-tickets from Codex.',
  'Orientação interna no planejamento.': 'Built-in planning instructions.',
  'Método de planejamento sem registro.': 'Planning method not recorded.',
  'Uso efetivo não comprovado. Confira a habilitação no Codex. Nenhuma instalação automática.':
    'Usage unverified. Check availability in Codex. No automatic installation.',
  'Consulte apenas os guias relevantes para a tarefa.': 'Read only the guides relevant to this task.',
  'Nenhuma correspondência identificada em disco.': 'No matches found on disk.',
  'pasta de testes detectada': 'test folder detected',
  'Preparando os cartões em leitura.': 'Preparing cards in read-only mode.',
  'Conferindo o plano salvo.': 'Checking the saved plan.',
  'Paralelismo possível': 'Can run in parallel',
  'Execução prevista em série.': 'Planned sequential execution.',
  'O Codex pode enviar o documento, contexto e trechos do projeto ao provedor associado ao seu login. Use dados fictícios e um projeto de confiança. Sem publicação no GitHub.':
    'Codex may send the document, context and project snippets to your provider. Use sample data and a trusted project. Nothing will be published to GitHub.',
  'G permite ao Codex planejar os cartões com o documento e o contexto. A implementação aguarda outra decisão. Enter volta sem planejar.':
    'G lets Codex plan cards using your document and context. Implementation requires a separate decision. Enter returns without planning.',
  'A autoriza o Codex, a escrita local e os testes após nova conferência. Enter guarda o plano. Use N para rever os cartões sem planejar de novo.':
    'A authorizes Codex, local changes and tests after a new check. Enter keeps the plan. Use N to review the saved cards.',
  'C seleciona um arquivo Markdown e copia o conteúdo para .factory. Enter volta sem anexar.':
    'C selects a Markdown file and copies it to .factory. Enter returns without attaching it.',
  MAPA: 'MAP',
  FONTE: 'SOURCE',
  GUIAS: 'GUIDES',
  PROVAS: 'CHECKS',
  PRIVACIDADE: 'PRIVACY',
  PLANEJAR: 'PLAN',
  PLANO: 'PLAN',
  MÉTODO: 'METHOD',
  REVISAR_PLANO: 'REVIEW_PLAN',
  'Preparando a execução': 'Preparing run',
  'Isolando o cartão': 'Isolating card',
  'Teste inicial · RED': 'First test · RED',
  Implementando: 'Implementing',
  'Correção em andamento': 'Fix in progress',
  'Contexto salvo': 'Context saved',
  'Passagem de sessão': 'Session handoff',
  'Lendo a passagem': 'Reading handoff',
  'Verificando as provas': 'Checking evidence',
  'Revisando o código': 'Reviewing code',
  'Preparando a entrega': 'Preparing delivery',
  'Aguardando o CI': 'Waiting for CI',
  'Testando no destino': 'Testing at destination',
  'Cartão verificado': 'Card verified',
  'Execução pausada': 'Run paused',
  Bloqueio: 'Blocked',
  'Aguardando seu aceite': 'Awaiting acceptance',
  'aguarda a base': 'waiting for base',
  'Ação necessária': 'Action needed',
  'PR aguarda aprovação': 'PR needs approval',
  'Consulte a próxima ação': 'Check the next action',
  'Candidata disponível': 'Candidate available',
  'Teste no destino passou': 'Destination test passed',
  'Preparando a passagem': 'Preparing handoff',
  'Conferindo a leitura': 'Checking receipt',
  'Antes do commit': 'Before commit',
  'Pareceres recebidos': 'Reviews received',
  'Revisão com pendências': 'Changes requested',
  'Verificações do PR': 'PR checks',
  'Na fila de merge': 'In merge queue',
  'Aguardando regras do PR': 'Waiting for PR rules',
  'Confirmação pendente': 'Confirmation pending',
  'Solicitando o merge': 'Requesting merge',
  'Conferindo o PR': 'Checking PR',
  'Abrindo o PR': 'Opening PR',
  'Provas registradas': 'Checks recorded',
  'Ajustando a implementação': 'Updating code',
  Simulação: 'Simulation',
  Projeto: 'Project',
  'Escolha >': 'Choose >',
  Hora: 'Time',
  Agente: 'Agent',
  Etapa: 'Stage',
  Descrição: 'Description',
  'Diagnóstico · Doctor': 'Diagnostics · Doctor',
  'Histórico de recuperações': 'Recovery history',
  'Estrutura .factory': '.factory layout',
  'Ferramentas e skills': 'Tools and skills',
  'Painel em leitura': 'Read-only dashboard',
  'Painel em leitura (Ctrl+C)': 'Read-only dashboard (Ctrl+C)',
  'Link privado do painel': 'Private dashboard link',
  'Opções visuais': 'Appearance & language',
  'Atualizar ou restaurar': 'Update or restore',
  'Voltar ao menu': 'Back to menu',
  Sair: 'Exit',
  'Trocar projeto': 'Switch project',
  'Sair com confirmação': 'Confirm exit',
  'Outras opções': 'Other options',
  'Atalhos diretos': 'Shortcuts',
  'Contexto → Plano → Revisão → Execução': 'Context → Plan → Review → Run',
  'Consultar os cartões salvos': 'View saved cards',
  'Gerar apenas o plano ou retomar a revisão': 'Create plan only or resume review',
  'Abrir painel e implementar em branches locais': 'Open dashboard and implement on local branches',
  'A confere o plano salvo antes de implementar.': 'A rechecks the saved plan before implementation.',
  'O Codex planeja as fatias em .factory/sprint-01/.': 'Codex plans slices in .factory/sprint-01/.',
  'G lê os cartões locais. A autoriza envio ao Codex, escrita local e testes. Sem publicação remota.':
    'G reads local cards. A authorizes sending context to Codex, local changes and tests. No remote publishing.',
  'G e A podem enviar documentos e trechos ao provedor do Codex. A autoriza escrita e testes locais. Sem publicação remota.':
    'G and A may send documents and snippets to your Codex provider. A authorizes local changes and tests. No remote publishing.',
  'Plano salvo. Confira os comandos e o escopo em plano.json e implementation-slices.md. Execução automática indisponível.':
    'Plan saved. Check commands and scope in plano.json and implementation-slices.md. Automatic execution unavailable.',
  'Abrir painel e supervisionar em AFK': 'Open dashboard and supervise AFK',
  'Abrir painel em leitura': 'Open read-only dashboard',
  'Abrir painel e guardar só caches conhecidos': 'Open dashboard and save known caches only',
  'Carregar uma especificação Markdown': 'Load a Markdown specification',
  'Copia o arquivo para .factory/spec.md. Você também pode salvá-lo como spec.md na raiz ou em docs/.':
    'Copies to .factory/spec.md. You may also save it as spec.md at the root or in docs/.',
  'Preparar .factory e abrir o painel em leitura': 'Set up .factory and open the read-only dashboard',
  'Em um clone novo, A cria .factory com exclusão local do Git.':
    'On a new clone A creates .factory and excludes it from Git locally.',
  'Sem executor vinculado. Salve sua SPEC na raiz para iniciar.':
    'No executor linked. Save your SPEC at the root to start.',
  'Guardar caches e conferir o Git sem executar': 'Save caches and check Git without running',
  'Recuperação e execução seguem as autorizações do projeto.':
    'Recovery and execution respect project permissions.',
  'Recuperações comprovadas seguem nesta sessão. Pausas manuais e decisões humanas continuam valendo.':
    'Verified recoveries continue here. Manual pauses and human decisions remain in force.',
  'Som ligado · alternar': 'Sound on · toggle',
  'Som desligado · alternar': 'Sound off · toggle',
  Verificação: 'Verification',
  Coordenação: 'Coordination',
  Segurança: 'Security',
  Clareza: 'Clarity',
  Código: 'Code',
  Engenharia: 'Engineering',
  Revisores: 'Reviewers',
  LIMPO: 'CLEAN',
  BLOQUEADO: 'BLOCKED',
  REPARAVEL: 'REPAIRABLE',
  'RESERVA DETECTADA': 'RESERVATION FOUND',
  'LIMITE ATINGIDO': 'LIMIT REACHED',
  'DECISÃO NECESSÁRIA': 'DECISION REQUIRED',
  'REVISÃO PRONTA PARA RETOMAR': 'REVIEW READY TO RESUME',
  'AGUARDA SUA ESCOLHA': 'AWAITING YOUR CHOICE',
  'Próximo passo': 'Next step',
  Atenção: 'Attention',
  'Sair da Factory e fechar o painel local? S confirma · Enter cancela >':
    'Exit Factory and close the local dashboard? S confirms · Enter cancels >',
  'B   Trocar projeto     D   Conferir novamente     S   Sair com confirmação':
    'B   Change project     D   Check again     S   Confirm exit',
  'Caminho da pasta principal do projeto >': 'Path to the project root >',
  'Escolha um projeto com B. Nenhum projeto aberto.': 'Press B to choose a project. No project is open.',
  'Preparação interrompida. Nenhum executor iniciado.': 'Preparation stopped. No executor started.',
  'Plano preservado. Nenhuma implementação iniciada.': 'Plan kept. Implementation has not started.',
  'Revalidando o plano, a base e as reservas.': 'Rechecking the plan, base and reservations.',
  'No terminal': 'In the terminal',
  Pausa: 'Pause',
  CORRIGIR: 'CHANGES REQUESTED',
  APROVADO: 'APPROVED',
  AGUARDANDO: 'WAITING',
  ERRO: 'ERROR',
  ATENÇÃO: 'ATTENTION',
  BLOQUEIO: 'BLOCKED',
  ISOLAR: 'ISOLATE',
  CONSTRUIR: 'BUILD',
  PROVAR: 'VERIFY',
  REVISAR: 'REVIEW',
  ENTREGAR: 'DELIVER',
  ENTREGA: 'DELIVERY',
  VERIFICAÇÃO: 'VERIFICATION',
  PAUSA: 'PAUSE',
  REVISÃO: 'REVIEW',
  'CONTEXTO SALVO': 'CONTEXT SAVED',
  'TROCA DE SESSÃO': 'SESSION HANDOFF',
  'PREPARANDO PASSAGEM': 'PREPARING HANDOFF',
  'NOVA LEITURA DA PASSAGEM': 'READING HANDOFF',
  encontrada: 'found',
  'em disco': 'on disk',
  'não localizada': 'not found',
  'A confirmar': 'Unconfirmed',
  'Sem AGENTS.md na raiz': 'No root AGENTS.md',
  'AGENTS.md extenso': 'Long AGENTS.md',
  'Sem AGENTS.md na raiz. Registre os comandos e limites do projeto em um guia curto.':
    'No root AGENTS.md. Record project commands and limits in a short guide.',
  'AGENTS.md extenso. Mantenha regras gerais na raiz e vincule guias específicos.':
    'Long AGENTS.md. Keep general rules at the root and link specific guides.',
  'Encontradas em disco': 'Found on disk',
  'Revise os destinos ausentes.': 'Review missing targets.',
  'Stack a confirmar': 'Stack unconfirmed',
  'testes a localizar': 'tests not located',
  'teste as fontes, a ausência de evidência e o isolamento entre usuários.':
    'test sources, missing evidence and isolation between users.',
  'teste fontes, ausência de evidência e isolamento com dados fictícios.':
    'test sources, missing evidence and isolation with sample data.',
  'simule o servidor e teste permissão, recusa e repetição.':
    'mock the server and test access, denial and retries.',
  'A disponibilidade depende do Codex.': 'Availability depends on Codex.',
  'Se não houver uma única to-tickets habilitada, a Factory usa instruções internas.':
    'Unless exactly one to-tickets skill is enabled, Factory uses built-in instructions.',
  'Uso efetivo não comprovado.': 'Usage unverified.',
  'Confira a habilitação no Codex.': 'Check availability in Codex.',
  'Nenhuma instalação automática.': 'No automatic installation.',
  'to-tickets solicitada ao Codex.': 'requested to-tickets from Codex.',
  'Nenhum executor iniciado.': 'No executor started.',
  'A consulta ao plano salvo é local. Só a implementação autorizada envia contexto ao Codex e executa testes.':
    'The saved plan is read locally. Only authorized implementation sends context to Codex and runs tests.',
  'Aguardando aceite': 'Awaiting acceptance',
  'Aguardando resposta': 'Awaiting response',
  Contêiner: 'Container',
  Bloqueada: 'Blocked',
  Encerrada: 'Closed',
  Pausada: 'Paused',
  'Fila encerrada': 'Queue closed',
  'Reserva presente': 'Reservation found',
  'Atividade incerta': 'Activity uncertain',
  'Pausa solicitada': 'Pause requested',
  'Sem reserva': 'No reservation',
  Construindo: 'Building',
  'Teste inicial': 'First test',
  Verificando: 'Checking',
  Integrando: 'Integrating',
  'Testando integração': 'Testing integration',
  'Fluxo da fila': 'Queue flow',
  Ocorrência: 'Incident',
  'Passagem salva': 'Handoff saved',
  'Fim de turno': 'Turn ended',
  'Ativar alertas': 'Enable alerts',
  'Alertas ativos': 'Alerts on',
  'Usar tema claro': 'Use light theme',
  'Pausar demo': 'Pause demo',
  'Leitura interrompida': 'Read interrupted',
  'Lendo o estado local…': 'Reading local state…',
  'Última leitura preservada. O painel tenta reconectar.': 'Last reading preserved. Reconnecting.',
  'Aguardando uma leitura consistente. Confira a raiz do projeto, o estado e o endereço privado do painel.':
    'Waiting for a consistent snapshot. Check the project root, status and private dashboard address.',
  'Sem dados': 'No data',
  'Ocultar cartões ↑': 'Hide cards ↑',
  'Expandir cartões': 'Show cards',
  Confirmado: 'Confirmed',
  Concluído: 'Done',
  Pendente: 'Pending',
  Planejamento: 'Planning',
  Repositorios: 'Repositories',
  Repositórios: 'Repositories',
  Fila: 'Queue',
  Revisor: 'Reviewer',
  'Código e qualidade': 'Code quality',
  'Clareza e simplicidade': 'Clarity and simplicity',
  'Falha esperada na base': 'Expected failure on the base',
  'Teste após a correção': 'Test after the fix',
  'Painel em segundo plano. Use L no menu para mostrar o endereço.':
    'Dashboard running in the background. Use L in the menu for its address.',
  'Cópia local em .factory/spec.md. O arquivo de origem foi preservado.':
    'Local copy saved to .factory/spec.md. The original file was preserved.',
  Depois: 'Next',
  'sem cartão': 'no card',
  Cartão: 'Card',
  Guia: 'Guide',
  'Acompanhar em leitura': 'Monitor in read-only mode',
  'Confira o sinal no painel. P não inicia nem retoma a fila. Mantenha o terminal original aberto.':
    'Check the dashboard signal. P only monitors the queue. Keep the original terminal open.',
  'Preparação guiada · contexto, SPEC, Kanban e execução':
    'Guided setup · context, SPEC, Kanban and run',
  'Ler a passagem da coordenação': 'Read the coordination handoff',
  'Conferir a exceção com confirmação escrita': 'Check exception with written confirmation',
  'Abrir painel e confirmar a retomada da revisão em AFK':
    'Open dashboard and confirm AFK review resumption',
  'Abrir painel e autorizar uma releitura nesta candidata':
    'Open dashboard and allow a new read of this candidate',
  'A V5.2.3 confere a fila antes de guardar caches reconhecidos. Os pareceres, as regras de PR, a integração e o aceite humano ficam preservados.':
    'V5.2.3 checks the queue before preserving known caches. Reviews, PR rules, integration and human acceptance are preserved.',
  'A V5.2.3 orienta as revisões em cópia temporária. PR e integração seguem as regras da sprint. Aceite final humano.':
    'V5.2.3 guides reviews in a temporary copy. PRs and integration follow sprint rules. Final acceptance requires a person.',
  'A mantém a pausa. Só X permite avaliar a exceção.':
    'A keeps the pause. Only X can evaluate the exception.',
  'A também vincula o controlador verificado neste clone.':
    'A also links the verified controller to this clone.',
  'Se a leitura falhar, A permite orientar apenas os revisores pendentes em uma cópia temporária da V5.2.3.':
    'If reading fails, A only guides pending reviewers in a temporary V5.2.3 copy.',
  'C seleciona uma SPEC local': 'C selects a local SPEC',
  'G autoriza o planejamento com Codex': 'G authorizes planning with Codex',
  'A autoriza Codex, escrita em branches locais e testes':
    'A authorizes Codex, local branch changes and tests',
  'seleciona uma SPEC local': 'choose a local SPEC',
  'autoriza o planejamento com Codex': 'allow planning with Codex',
  'autoriza Codex, escrita em branches locais e testes': 'allow Codex, local branch changes and tests',
  'MCP · teste o contrato, as permissões e a repetição segura.':
    'MCP · test the contract, permissions and safe retries.',
  'teste o contrato, as permissões e a repetição segura.':
    'test the contract, permissions and safe retries.',
  'Localize o comando de teste de cada tarefa.': 'Identify the test command for each task.',
  'Valide os checks obrigatórios.': 'Validate the required checks.',
  'AGENTS.md detectado. Considere links para as regras específicas de cada área.':
    'AGENTS.md found. Consider linking to area-specific rules.',
  'Painel solicitado no navegador. Use L para mostrar o endereço.':
    'Dashboard requested in the browser. Press L to see the address.',
  PAINEL: 'DASHBOARD',
  'Somente leitura': 'Read only',
  'mantenha o link privado': 'keep the link private',
  'Revise a entrada. Forneça de 21 a 72 mil caracteres.':
    'Check the input. Supply between 21 and 72,000 characters.',
  'Confira a especificação e o estado da cópia local.': 'Check the specification and local copy.',
  'Use uma das opções exibidas.': 'Choose one of the displayed options.',
  'Esta é a pasta da Factory. Selecione a raiz do seu projeto. Nenhum arquivo foi criado.':
    'This is the Factory directory. Select your project root. No files were created.',
  'Não foi possível abrir essa pasta. Escolha novamente ou cancele.':
    'Could not open this folder. Choose again or cancel.',
  'ID da sprint ou Enter para voltar >': 'Sprint ID or Enter to go back >',
  'ID da sprint ou Enter para sair >': 'Sprint ID or Enter to exit >',
  'Não foi possível concluir a operação. Confira o estado com D.':
    'Operation failed. Check the project status with D.',
  'Há mais de uma sprint. Use D para escolher outra.':
    'More than one sprint found. Press D to select another.',
  'Confira o escopo e os comandos em plano.json e implementation-slices.md. Execução automática indisponível.':
    'Check scope and commands in plano.json and implementation-slices.md. Automatic execution unavailable.',
  'PRÓXIMA AÇÃO': 'NEXT ACTION',
  Mapa: 'Map',
  'EM PAUSA': 'PAUSED',
  RECUPERAÇÃO: 'RECOVERY',
  'EM ANÁLISE': 'UNDER REVIEW',
  'EM ANALISE': 'UNDER REVIEW',
  'SEM SINAL': 'NO SIGNAL',
  TESTE: 'TEST',
  'SEM BASE': 'NO BASE',
  'Este projeto ainda não tem uma base Git com commit. A cria apenas a pasta .factory local.':
    'This project has no initial Git commit. A creates only the local .factory folder.',
  '.factory já existe. Após o primeiro commit, use D para conferir a base Git.':
    '.factory already exists. After your first commit, press D to check the Git base.',
  '.factory criada. Para executar, prepare o Git com um commit de base e preserve a pasta fora do versionamento.':
    'Created .factory. Before running, make an initial Git commit and keep the folder out of version control.',
  'Enter sai.': 'Enter exits.',
  'Coordenação multi-repo · A registra o plano e abre o painel em leitura. Nenhum clone será alterado.':
    'Multi-repository workspace · A records the plan and opens the read-only dashboard. All clones stay unchanged.',
  'Mapa em leitura. Nenhum executor foi iniciado.': 'Read-only map. No executor started.',
  'Arquivo Markdown da SPEC (Enter cancela) >': 'SPEC Markdown file (Enter cancels) >',
  'Selecione um arquivo Markdown local de até 300 kB.': 'Select a local Markdown file up to 300 kB.',
  'Use uma SPEC em UTF-8 com 21 a 72 mil caracteres.': 'Use a UTF-8 SPEC with 21 to 72,000 characters.',
  'Já existe trabalho, uma reserva ou outro documento neste projeto. Confira a origem.':
    'This project already has work, a reservation or another document. Check the source.',
  'A pasta mudou durante a seleção. Nenhuma SPEC foi substituída.':
    'The folder changed during selection. No SPEC was replaced.',
  'A SPEC copiada diverge do arquivo selecionado. Confira a cópia.':
    'The copied SPEC differs from your selected file. Check the copy.',
  'O plano ou documento mudou. Retorne ao menu e confira o projeto.':
    'The plan or document changed. Return to the menu and check the project.',
  'Nenhuma tentativa registrada neste clone.': 'No attempts recorded in this clone.',
  'Decisão indisponível': 'Decision unavailable',
  'sem dependências': 'no dependencies',
  após: 'after',
  'Cartões em': 'Cards in',
  'Implementação ainda não iniciada.': 'Implementation has not started.',
  'Consulta em leitura. Nenhum executor iniciado.': 'Read-only view. No executor started.',
  'Consulta encerrada.': 'Viewer closed.',
  OBSERVAR: 'MONITOR',
  CARTÃO: 'CARD',
  PROVA: 'CHECK',
  INTERVENCAO: 'INTERVENTION',
  CONCLUIDO: 'DONE',
  'Aguardando a decisão indicada acima.': 'Waiting for the decision above.',
  'O painel do Doctor não iniciou. Nenhum executor foi acionado.':
    'The Doctor dashboard failed to start. No executor was started.',
  'O painel parou. O controlador original conserva o terminal.':
    'The dashboard stopped. The original controller still owns the terminal.',
  'Painel aberto': 'Dashboard open',
  'H consulta a passagem': 'H shows the handoff',
  'L mostra o link': 'L shows the link',
  'Enter ou S volta ao menu': 'Enter or S returns to the menu',
  'Link privado do painel local': 'Private local dashboard link',
  'Somente leitura.': 'Read only.',
  'Use H para consultar.': 'Press H to view the handoff.',
  'Enter volta ao menu.': 'Enter returns to the menu.',
  'Passagem conferida · somente leitura · conteúdo local': 'Handoff checked · read only · local content',
  'Passagem indisponível': 'Handoff unavailable',
  'Fila em pausa': 'Queue paused',
  'O controlador pedirá ao revisor que confirme a leitura.':
    'The controller will ask the reviewer to confirm receipt.',
  'Pausa manual presente.': 'Manual pause in effect.',
  'Confirme a situação no controlador original. A pausa foi preservada.':
    'Check the original controller. The pause remains in effect.',
  'Há uma reserva de execução.': 'An execution reservation is in place.',
  'Aguarde o controlador original. Não remova travas.':
    'Wait for the original controller. Keep the locks in place.',
  'Área de recuperação redirecionada.': 'The recovery directory was redirected.',
  'Aguarde o fim da escrita e repita o diagnóstico.':
    'Wait for writes to finish and run diagnostics again.',
  'Nenhuma correção de cache necessária.': 'No cache repair needed.',
  'O controlador pode reavaliar a retomada.': 'The controller can reassess whether to resume.',
  'A recuperação move somente os caches identificados para uma pasta privada.':
    'Recovery only moves identified caches to a private folder.',
  'O revisor pendente ainda precisa confirmar a leitura. A nova tentativa cabe ao controlador.':
    'The pending reviewer still needs to confirm receipt. The controller manages the retry.',
  'Confira o diff e os arquivos novos. Nenhuma alteração parcial foi autorizada.':
    'Review the diff and new files. No partial changes have been authorized.',
  'Confira o projeto e os arquivos locais. A execução continua parada.':
    'Check the project and local files. Execution remains stopped.',
  'Compare o checkpoint com o Git e mantenha os arquivos locais.':
    'Compare the checkpoint with Git and keep the local files.',
  'ID de sprint inválido.': 'Invalid sprint ID.',
  'Ainda não há checkpoint para essa sprint.': 'This sprint has no checkpoint yet.',
  'Há várias sprints neste clone.': 'This clone contains multiple sprints.',
  'Indique o ID no Doctor. Opções disponíveis': 'Enter the ID in Doctor. Available options',
  'Aguarde a sincronização ou o build terminar. Confira as permissões do caminho.':
    'Wait for the sync or build to finish. Check the path permissions.',
  'A área privada e o projeto precisam estar no mesmo volume para mover sem cópia.':
    'The private folder and the project must share a volume to move files without copying.',
  'Caches devolvidos. A fila e os pareceres continuam intactos.':
    'Caches restored. The queue and reviews were preserved.',
  RESTAURADO: 'RESTORED',
  REPARADO: 'REPAIRED',
  Recibo: 'Receipt',
  'Executando critérios locais antes do commit': 'Checking local acceptance criteria before commit',
  'Revise as skills no Codex antes de continuar': 'Review the skills in Codex before continuing',
  'Confira a candidata e registre o aceite humano antes de publicar.':
    'Review the candidate and record human acceptance before publishing.',
  'Confirme com produto se o frete é gratuito a partir de R$ 80. Encerre o laboratório e rode novamente sem --bloqueio.':
    'Check with the product owner whether shipping is free from R$ 80. Exit the lab and rerun without --bloqueio.',
  'Peça ao responsável uma revisão do SHA atual do PR. Depois da aprovação, consulte o GitHub e retome a fila original.':
    'Ask the owner to review the current PR SHA. After approval, check GitHub and resume the original queue.',
  'Confira quais recursos do teste ficaram ativos. Finalize somente os recursos identificados da jornada e repita a prova.':
    'Check which test resources are still active. Close only the identified resources for this run and repeat the check.',
  'Confira as skills indicadas no Codex deste worktree. Habilite uma única instalação confiável de cada uma e valide o catálogo.':
    'Check the listed skills in Codex for this worktree. Enable one trusted installation per skill and verify the catalog.',
  'Confira a permissão de escrita do caminho indicado. Use uma pasta privada para o build e repita a prova que falhou.':
    'Check write access at the indicated path. Build in a private folder and repeat the failed check.',
  'Confira a dependência no mesmo ambiente do executor. Restabeleça o cache local e valide o pré-voo sem rede.':
    'Check the dependency in the executor environment. Restore the local cache and repeat the preflight check offline.',
  'Compare branch, HEAD e diff com a última passagem antes de retomar. Preserve as alterações locais.':
    'Compare the branch, HEAD and diff with the last handoff before resuming. Preserve local changes.',
  'Confira a primeira prova que falhou e a saída esperada. Preserve o teste de regressão e revise a causa no cartão.':
    'Review the first failed check and its expected output. Keep the regression test and investigate the cause on the card.',
  'Registre a decisão que falta e revise o cartão com a pessoa responsável. O bloqueio exige reconciliação humana.':
    'Record the missing decision and review the card with its owner. The block requires human review.',
  'Confira o diagnóstico e o último checkpoint.': 'Review the diagnosis and last checkpoint.',
  'consulta local': 'local inspection',
  presente: 'present',
  ausente: 'absent',
  'não localizado': 'not found',
  cartões: 'cards',
  contratos: 'contracts',
  validação: 'validation',
  passagem: 'handoff',
  'Scripts ou cópias em operação': 'Scripts or backups in the operations folder',
  'preservados, sem execução.': 'preserved without execution.',
  indisponível: 'unavailable',
  'arquivo localizado': 'file found',
  'não localizado nos caminhos diretos': 'not found in direct paths',
  'busca sugerida no catálogo': 'suggested catalog search',
  'Presença em disco não confirma carregamento ou permissões.':
    'A local file does not prove a skill is loaded or permitted.',
  'Inventário de arquivos': 'File inventory',
  Usuário: 'User',
  'Codex local': 'Local Codex',
  Raiz: 'Root',
  'sem correspondência': 'no matches',
  'leitura parcial': 'partial scan',
  'O escopo Usuário é compartilhado neste ambiente. As linhas dos worktrees mostram apenas arquivos próprios.':
    'User scope is shared in this environment. Each worktree row shows only files in that worktree.',
  'Não foram seguidos links de pastas. Um arquivo localizado não comprova habilitação. Confirme o catálogo no Codex antes da próxima fila.':
    'Directory links were skipped. A file does not prove a skill is enabled. Check the catalog in Codex before the next run.',
  'Pausa solicitada. Aguarde a confirmação do executor.':
    'Pause requested. Wait for the executor to confirm.',
  'Painel indisponível. Consulte o terminal.': 'Dashboard unavailable. Check the terminal.',
  Fábrica: 'Factory',
  'Resultado diferente do contrato.': 'Result did not match the contract.',
  'Mesma causa registrada duas vezes.': 'Same cause recorded twice.',
  encerrar: 'teardown',
  '(repetida)': '(duplicate)',
  '[painel local]': '[local dashboard]',
  'Uma nova sessão precisa confirmar a mesma passagem.': 'A new session must confirm the same handoff.',
  'A sessão nova não confirmou a leitura da passagem. Arquivo preservado.':
    'The new session did not confirm reading the handoff. File preserved.',
  'A sessão nova não confirmou a leitura da passagem.':
    'The new session did not confirm reading the handoff.',
  'Arquivo preservado.': 'File preserved.',
  'Limite atingido na rodada 3 de 3.': 'Limit reached on round 3 of 3.',
  'Fim da rodada 4, excepcional.': 'Exceptional round 4 ended.',
  'Nenhuma rodada adicional está liberada.': 'No further round is authorized.',
  'Não repita a construção. Preserve as evidências. H consulta a passagem e A abre o painel em leitura.':
    'Do not repeat the build. Preserve the evidence. H shows the handoff. A opens the read-only dashboard.',
  'Consulte H no Doctor para ler a decisão solicitada. A só acompanha a fila. As evidências foram preservadas.':
    'Press H in Doctor to read the decision request. A only monitors the queue. Evidence preserved.',
  'Consolidando as decisões da entrevista no PRD.': 'Compiling interview decisions into the PRD.',
  'Derivando contratos e critérios de aceite do PRD.':
    'Deriving contracts and acceptance criteria from the PRD.',
  'Codex está fatiando a SPEC em modo de leitura.':
    'Codex is dividing the SPEC into slices in read-only mode.',
  'Plano conferido. Iniciando a implementação em branches locais.':
    'Plan checked. Starting implementation on local branches.',
  'Planejamento interrompido pelo limite de contexto. Divida a entrada em uma entrega menor. Código preservado.':
    'Planning reached the context limit. Narrow the scope of the input. Code preserved.',
  'O Codex não encontrou um fluxo verificável. Confira os critérios de aceite e como rodar os testes na SPEC.':
    'Codex could not find a verifiable workflow. Check the acceptance criteria and test commands in the SPEC.',
  'O plano mudou. Confira os cartões novamente.': 'The plan changed. Review the cards again.',
  'A entrada, a reserva ou a base mudou. O Doctor preservou o trabalho e cancelou a partida.':
    'The input, reservation or base changed. Doctor preserved the work and canceled startup.',
  'Plano, SPEC ou base divergem do material gerado. Nada foi sobrescrito.':
    'The plan, SPEC or base changed since generation. No files were overwritten.',
  'to-tickets solicitado.': 'Requested to-tickets.',
  'Planejamento interno.': 'Built-in planning.',
  'JavaScript ou TypeScript': 'JavaScript or TypeScript',
  'Pasta sem commits.': 'Folder has no commits.',
}
// Keep the requested language separate from protocol keys, tool arguments and source evidence.
export function responseLanguage(language: Language) {
  return language === 'en'
    ? 'Write all newly generated prose in English in the requested JSON. Preserve field names, enum values, identifiers, paths, commands, quoted evidence and literal test output exactly.'
    : 'Escreva os novos textos em português do Brasil no JSON pedido. Preserve nomes dos campos, valores enumerados, identificadores, caminhos, comandos, evidências citadas e saídas literais dos testes.'
}
export function translate(language: Language, source: string) {
  if (language !== 'en') return source
  const key = source.trim()
  return Object.hasOwn(english, key) ? source.replace(key, () => english[key]) : source
}
export function describe(language: Language, source: string) {
  if (language !== 'en' || !source) return source
  const text = translate(language, source)
  if (text !== source) return text
  return source
    .split(/( · |  \/  |(?<=\.) )/)
    .map((part) => {
      const label = translate(language, part)
      if (label !== part) return label
      return part
        .replace(/^(\d+) mudança\(s\) fora das regras de cache\.$/, '$1 change(s) outside cache rules.')
        .replace(/^Pré-voo pendente em (.+) \(saída (\d+)\)\.$/, 'Preflight pending for $1 (exit $2).')
        .replace(
          /^Depois de resolver a causa, use fabrica-lab afk ([a-z0-9-]+) na raiz original\.$/,
          'Once resolved, run fabrica-lab afk $1 from the original root.',
        )
        .replace(/\(ausente ou desabilitada\)/g, '(missing or disabled)')
        .replace(/\(ambígua\)/g, '(ambiguous)')
        .replace(
          /^(\d+) fatias? em (\.factory\/sprint-[a-z0-9-]+\/implementation-slices\.md\.)$/,
          (_, n, path) => n + (n === '1' ? ' slice in ' : ' slices in ') + path,
        )
        .replace(/^rodada (\d+)$/, 'round $1')
        .replace(/^(\d+) provas?$/, '$1 checks')
        .replace(
          /^(verificacao|codigo|seguranca|limpeza) (\d+\/\d+)$/,
          (_, who: string, score: string) =>
            (
              ({
                verificacao: 'verification',
                codigo: 'code',
                seguranca: 'security',
                limpeza: 'clarity',
              }) as Record<string, string>
            )[who] +
            ' ' +
            score,
        )
        .replace(/^Após (?=T\d+)/, 'After ')
        .replace(/^PROVA (T\d+)$/, 'CHECK $1')
        .replace(
          /^(\d+) (?:cartão|cartões) no Kanban\.$/,
          (_, n) => n + (n === '1' ? ' card' : ' cards') + ' on the Kanban board.',
        )
        .replace(/^Confira as provas e dependências\.$/, 'Check evidence and dependencies.')
        .replace(/ → cartões$/, ' → cards')
        .replace(
          /(\d+) (guias?|arquivos?|provas? previstas?|links? confirmados?)( no escopo)?(?=\.|$|,)/g,
          (_, n, what, scope) =>
            n +
            ' ' +
            (what.startsWith('guia')
              ? 'guide'
              : what.startsWith('arquivo')
                ? 'file'
                : what.startsWith('prova')
                  ? 'planned check'
                  : 'verified link') +
            (n === '1' ? '' : 's') +
            (scope ? ' in scope' : ''),
        )
        .replace(/ Foco sugerido$/, ' Suggested focus')
    })
    .join('')
}
