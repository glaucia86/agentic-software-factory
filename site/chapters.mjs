// Reviewed product copy only. Do not pull text from sessions, repositories or prompts.
export function chapters(pt) {
  const t = (en, br) => (pt ? br : en)
  return [
    [
      'docs',
      'overview',
      t('Overview', 'Visão geral'),
      t('A first look at Factory', 'Conheça a Factory'),
      t(
        'Agentic Software Factory turns a requirement into small changes you can verify. The CLI manages execution. The dashboard connects each card to the code and evidence behind it.',
        'A Agentic Software Factory transforma um requisito em pequenas mudanças verificáveis. O CLI controla a execução. O painel liga cada cartão ao código e às provas que sustentam a entrega.',
      ),
      [
        [
          t('Try the workflow', 'Explore o fluxo'),
          t(
            'Imagine a cart that charges for one mug when someone orders two. Follow one change from the first failing test to the final check.',
            'Imagine um carrinho que cobra uma caneca quando alguém compra duas. Acompanhe a mudança desde o teste que falha até a conferência final.',
          ),
          'walk',
        ],
        [
          t('A place for each decision', 'Onde tomar cada decisão'),
          t(
            'Use the project menu to approve processing, plan the sprint and authorize local work. Use the dashboard to compare changes, evidence and review feedback. Open the instruction studio to decide which guidance goes into the next plan.',
            'Use o menu do projeto para autorizar o processamento, planejar a sprint e permitir o trabalho local. No painel, compare mudanças, provas e pareceres. No Ateliê, decida quais orientações entrarão no próximo plano.',
          ),
        ],
        [
          t('What the preview covers', 'O que a prévia oferece'),
          t(
            'Try the offline walkthrough before selecting a repository. The native queue supports local implementation with Codex. Optional publication depends on permissions and checks. Multi-repository support currently covers planning, shared rules and manual evidence.',
            'Explore a demonstração offline antes de escolher um repositório. A fila nativa oferece implementação local com Codex. A publicação opcional depende de permissões e verificações. O suporte a vários repositórios cobre planejamento, regras comuns e provas manuais.',
          ),
        ],
      ],
    ],
    [
      'install',
      'terminal',
      t('Install and launch', 'Instalação'),
      t('Open your first project', 'Abra seu primeiro projeto'),
      t(
        'Try the interactive demo on the home page without signing in. For the CLI alone, extract the preview branch archive. The desktop package includes the CLI and a Tauri window.',
        'Explore a demonstração na página inicial sem fazer login. Para usar só o CLI, extraia o ZIP da branch de prévia. O pacote desktop reúne o CLI e uma janela Tauri.',
      ),
      [
        [
          t('Choose a build', 'Escolha o pacote'),
          t(
            'In GitHub Actions, filter by branch feat/doctor-windows-041 and event push. Open a successful preview run. Under Artifacts, download your platform’s ZIP within seven days. In a folder outside your projects, extract the ZIP, then the enclosed tar.gz. Open the Factory folder. These builds are unsigned. Follow your organization’s installation policy.',
            'No GitHub Actions, filtre pela branch feat/doctor-windows-041 e pelo evento push. Abra uma execução bem-sucedida da prévia. Em Artifacts, no fim do resumo, baixe o ZIP do seu sistema em até sete dias. Fora dos projetos, extraia o ZIP e depois o tar.gz que veio dentro dele. Abra a pasta Factory. Os pacotes não têm assinatura. Siga a política de instalação da sua organização.',
          ),
        ],
        [
          t('Check prerequisites', 'Confira os requisitos'),
          t(
            'Install Git and Node.js 24 or newer with SQLite. Run these checks in the folder containing factory.mjs. This preview reports 0.4.1. The demos need no model account. For implementation, sign in through a compatible Codex CLI with App Server support.',
            'Instale Git e Node.js 24 ou superior com SQLite. Rode os comandos na pasta que contém factory.mjs. Esta prévia mostra a versão 0.4.1. As demonstrações dispensam uma conta de IA. Para implementar, entre pelo Codex CLI com suporte ao App Server.',
          ),
          'code:node --version\ngit --version\nnode factory.mjs --version',
        ],
        [
          'Windows x64',
          t(
            'Choose Factory-Windows-X64 and confirm that WebView2 Runtime is installed. Start Verificar Windows.cmd to check a disposable project. Open Factory Desktop.cmd for the walkthrough. The native CLI also works in PowerShell or Git Bash.',
            'Escolha Factory-Windows-X64 e confirme que o WebView2 Runtime está instalado. Execute Verificar Windows.cmd para testar um projeto descartável. Abra Factory Desktop.cmd para explorar. O CLI também funciona no PowerShell e no Git Bash.',
          ),
        ],
        [
          'macOS · Apple silicon',
          t(
            'Choose Factory-macOS-ARM64. The system supplies WKWebView. Use Terminal in the extracted folder. On Intel Macs, run the CLI or compile a native build for your architecture.',
            'Escolha Factory-macOS-ARM64. O sistema fornece WKWebView. Use o Terminal na pasta extraída. Em Macs Intel, execute o CLI ou compile o desktop para sua arquitetura.',
          ),
        ],
        [
          'Linux x64',
          t(
            'Choose Factory-Linux-X64 on a compatible distribution. The build runs on Ubuntu 24.04. The desktop needs GTK 3 and WebKitGTK 4.1 (libwebkit2gtk-4.1-0 on Ubuntu). Without a graphical session, use the CLI.',
            'Escolha Factory-Linux-X64 em uma distribuição compatível. O pacote é gerado no Ubuntu 24.04. O desktop requer GTK 3 e WebKitGTK 4.1 (libwebkit2gtk-4.1-0 no Ubuntu). Sem interface gráfica, use o CLI.',
          ),
        ],
        [
          t('Try the CLI demo', 'Teste o CLI'),
          t(
            'Choose a shell if prompted or press Enter to keep the current terminal. This demo creates a temporary Git repository and runs real tests. Implementation and reviews are simulated. The last line shows where to inspect the result.',
            'Se o CLI pedir, escolha um shell ou pressione Enter para usar o terminal atual. A demonstração cria um repositório Git temporário e executa testes reais. A implementação e as revisões são simuladas. A última linha indica onde conferir o resultado.',
          ),
          'code:node factory.mjs --demo',
        ],
        [
          t('Open the desktop demo', 'Explore a versão desktop'),
          t(
            'In the Tauri window, open Kanban and select a card to follow its progress. This walkthrough resets on reload. To inspect a trusted project, replace --demo with the quoted path to its Git root. If the clone has multiple sprints, select one in the CLI.',
            'Na janela Tauri, abra o Kanban e escolha um cartão para acompanhar o progresso. A demonstração recomeça ao recarregar. Para inspecionar um projeto de confiança, troque --demo pelo caminho entre aspas até a raiz do clone. Se houver várias sprints, escolha uma no CLI.',
          ),
          'code:node factory.mjs --desktop --demo',
        ],
      ],
    ],
    [
      'plan',
      'order',
      t('Plan a sprint', 'Planejar a sprint'),
      t('From decisions to testable slices', 'Das decisões às fatias testáveis'),
      t(
        'Write the visible outcome first. Give the team a small change with a test that can prove it.',
        'Comece pelo resultado visível. Dê à equipe uma mudança pequena com um teste capaz de comprová-la.',
      ),
      [
        [
          t('Choose a starting point', 'Escolha uma entrada'),
          t(
            'Use a disposable, trusted clone with a named branch, a first commit and sample data. Place your document at the root or under docs/. Factory prefers spec.md, then PRD.md, then respostas-grill-me.md. Compare overlapping requirements yourself. If the PRD requires approval and the spec allows automatic delivery, resolve that difference before planning.',
            'Use um clone de teste confiável com uma branch, um commit inicial e dados fictícios. Coloque o documento na raiz ou em docs/. A Factory prioriza spec.md, depois PRD.md e por último respostas-grill-me.md. Compare os requisitos em comum. Se o PRD exigir aceite e a spec permitir entrega automática, resolva a divergência antes de planejar.',
          ),
        ],
        [
          t('Inspect the project', 'Confira o projeto'),
          t(
            'From the Factory folder, replace the quoted path with the root of your test clone. Press K for connections and N to inspect the project. Compare detected tests, skills and CI with your actual setup. If you have a specification elsewhere, C can copy it to .factory/spec.md when offered.',
            'Na pasta da Factory, substitua o caminho entre aspas pela raiz do clone de teste. Pressione K para conexões e N para inspecionar o projeto. Confira se os testes, skills e CI encontrados correspondem ao projeto. Se a especificação estiver em outra pasta, use C quando disponível para copiá-la para .factory/spec.md.',
          ),
          'code:node factory.mjs "/path/to/project"',
        ],
        [
          t('Review the plan', 'Revise o plano'),
          t(
            'G allows the planning request. Review implementation-slices.md, dependencias.json and plano.json under .factory/sprint-01/. Each slice should cover one behavior across all required layers, specify files it may change and state the failure and success conditions.',
            'G autoriza o pedido de planejamento. Confira implementation-slices.md, dependencias.json e plano.json em .factory/sprint-01/. Cada fatia deve cobrir um comportamento pelas camadas necessárias, indicar os arquivos que pode alterar e definir como observar a falha e o sucesso.',
          ),
        ],
        [
          t('Authorize local work', 'Autorize o trabalho local'),
          t(
            'Review every proposed command. If local execution is offered, press Enter to keep the plan or A to allow implementation and project tests with your account permissions. If the plan requires manual review or Codex lacks AFK permission, the plan stays saved. Use K to review permissions.',
            'Revise cada comando proposto. Se o CLI oferecer a execução local, pressione Enter para manter o plano ou A para autorizar implementação e testes com as permissões da sua conta. Se o plano exigir revisão manual ou faltar autorização para o Codex executar em modo AFK, o plano fica salvo. Confira as permissões em K.',
          ),
        ],
      ],
    ],
    [
      'studio',
      'layers',
      t('Instruction studio', 'Ateliê de instruções'),
      t('One rule, selected projects', 'Uma regra nos projetos certos'),
      t(
        'In the dashboard’s Factory CLI tab, type /studio. In a system terminal, run node "/path/to/factory.mjs" --studio from the clone or workspace root. Use the actual path to the extracted launcher. Saving a rule creates a version in the local library.',
        'Na aba Factory CLI do painel, digite /atelie. No terminal do sistema, a partir da raiz do clone ou do workspace, use node "/caminho/para/factory.mjs" --studio. Substitua o caminho pelo do arquivo extraído. Salvar uma regra cria uma versão na biblioteca local.',
      ),
      [
        [
          t('Describe the outcome', 'Descreva o resultado'),
          t(
            'A customer retries purchase A after losing a reply. The service must return the original order. Try A twice and then B. Expect two orders and two distinct identifiers. Write both the rule and the check.',
            'Uma pessoa repete a compra A após perder a resposta. O serviço precisa recuperar o pedido original. Execute A duas vezes e depois B. Espere dois pedidos com identificadores distintos. Registre a regra e a verificação.',
          ),
        ],
        [
          t('Choose a team', 'Escolha a equipe'),
          t(
            'Select projects and review their dependencies. Open /team to explore software engineering, QA, architecture, product, UX, DevOps and AI engineering. Ask QA for a counterexample or architecture for a safe integration order.',
            'Selecione os projetos e confira as dependências. Abra /equipe para conhecer engenharia de software, QA, arquitetura, produto, UX, DevOps e engenharia de IA. Peça um contraexemplo ao QA ou uma ordem de integração à arquitetura.',
          ),
        ],
        [
          t('Review one request', 'Revise uma consulta'),
          t(
            'Select the saved version, project and role. Check the proposed text, destination and model. Confirmation is valid for one minute. Each consultation uses one read-only session or one stateless request. Codex may read local context. A recommendation is advisory.',
            'Escolha versão salva, projeto e papel. Confira texto, destino e modelo. A confirmação vale por um minuto. Cada consulta usa uma sessão de leitura ou uma requisição sem histórico. O Codex pode ler contexto local. A recomendação é consultiva.',
          ),
        ],
        [
          t('Use a rule in a sprint', 'Use a regra na sprint'),
          t(
            'Reserve a version for the next new guided plan in a clean, available clone with a permitted provider. Authorize planning separately. The plan retains that version. Remove a pending reservation in the clone or create another version if the base changed.',
            'Reserve uma versão para o próximo plano guiado em um clone limpo, disponível e com provedor autorizado. Autorize o planejamento separadamente. A sprint preserva essa versão. Remova uma reserva pendente no clone ou crie outra versão se a base mudar.',
          ),
        ],
      ],
    ],
    [
      'workspace',
      'branch',
      t('Multiple repositories', 'Vários repositórios'),
      t('Map dependencies across clones', 'Mapeie dependências entre clones'),
      t(
        'Open a parent directory with separate child repositories. Keep credentials, remotes and commands out of the manifest.',
        'Abra uma pasta de coordenação com clones separados. Deixe credenciais, remotos e comandos fora do manifesto.',
      ),
      [
        [
          t('Create a workspace', 'Crie um workspace'),
          t(
            'Place factory.workspace.json outside Git, next to the api and store clones. Use two to thirty distinct clones on named branches. Each folder is a direct child. Keep the manifest keys exactly as shown.',
            'Salve factory.workspace.json fora do Git, ao lado dos clones api e store. Use de dois a trinta clones distintos com branches identificadas. Cada pasta é filha direta. Mantenha as chaves do manifesto como no exemplo.',
          ),
          'code:' +
            JSON.stringify(
              {
                versao: 1,
                repositorios: [
                  { id: 'api', pasta: 'api', depende: [], recursos: ['orders'] },
                  { id: 'store', pasta: 'store', depende: ['api'], recursos: ['browser'] },
                ],
              },
              null,
              2,
            ),
        ],
        [
          t('Review the order', 'Confira a ordem'),
          t(
            'From the extracted Factory folder, open the directory containing the manifest. The map puts the API first. Two independent projects can share a planning wave when both list their resources and none overlap. Resolve cycles by splitting contract changes into compatible stages. Reopen the desktop map when topology changes.',
            'Na pasta Factory extraída, abra o diretório que contém o manifesto. O mapa coloca a API primeiro. Dois projetos independentes podem entrar na mesma onda de planejamento quando ambos declaram seus recursos e não há sobreposição. Resolva ciclos dividindo a mudança de contrato em etapas compatíveis. Reabra o mapa desktop quando a topologia mudar.',
          ),
          'code:node factory.mjs --desktop "/path/to/workspace"',
        ],
        [
          t('Check the combination', 'Confira a combinação'),
          t(
            'In the studio, record an observation for each repository, then test the combination of the two revisions. A new local observation invalidates the joint result. Manual records cannot authorize a merge. Automated delivery across repositories is outside this preview.',
            'No Ateliê, registre uma observação por repositório e teste a combinação das duas revisões. Um novo registro local invalida o resultado conjunto. Registros manuais não autorizam merge. A entrega automática entre repositórios está fora desta prévia.',
          ),
        ],
      ],
    ],
    [
      'evidence',
      'pipeline',
      t('Execution and proof', 'Execução e provas'),
      t('Read the evidence for a change', 'Confira as provas da mudança'),
      t(
        'Use Kanban to find work and Pipeline to understand its current stage. Cards follow recorded events.',
        'Localize o trabalho no Kanban e use o Pipeline para entender a etapa atual. Os cartões acompanham os eventos registrados.',
      ),
      [
        [
          t('Start with a failing test', 'Comece com um teste que falha'),
          t(
            'For two mugs at R$5 each, observe R$5 before the fix. After the fix expect R$10. Repeat with one mug and with an empty cart. Check that the tests exercise the actual CLI or application surface.',
            'Para duas canecas de R$ 5, observe R$ 5 antes da correção e exija R$ 10 depois. Repita com uma caneca e com o carrinho vazio. Confira se os testes exercitam o CLI ou a interface real.',
          ),
        ],
        [
          t('Follow the revision', 'Acompanhe a versão'),
          t(
            'Check the candidate commit, test output and independent feedback on correctness, security, clarity and verification. A request for corrections blocks progress. A changed candidate needs fresh evidence.',
            'Confira o commit candidato, os resultados dos testes e os pareceres independentes de código, segurança, clareza e verificação. Um pedido de correção bloqueia o avanço. Uma nova candidata exige provas atualizadas.',
          ),
          'image',
        ],
        [
          t('Confirm delivery', 'Comprove a entrega'),
          t(
            'VERIFICADA_LOCAL means the integrated local check passed. AGUARDA_ACEITE means a person must review the candidate. Match the revision to its evidence. For remote delivery, also check CI, merge authorization and behavior at the approved destination before closing the work.',
            'VERIFICADA_LOCAL indica que o teste da versão integrada passou localmente. AGUARDA_ACEITE pede a revisão da candidata por uma pessoa. Confira se a versão corresponde à prova. Para uma entrega remota, confira também o CI, a autorização de merge e o comportamento no destino aprovado antes de encerrar.',
          ),
        ],
      ],
    ],
    [
      'privacy',
      'shield',
      t('Connections and data', 'Conexões e dados'),
      t('Control which services receive data', 'Controle quem recebe os dados'),
      t(
        'Each clone starts without an approved model, GitHub delivery or MCP server. Review permissions before the first request.',
        'Cada clone começa sem modelo, entrega no GitHub ou servidor MCP autorizado. Confira as permissões antes da primeira consulta.',
      ),
      [
        [
          t('Local and remote models', 'Modelos locais e remotos'),
          t(
            'Open K in the CLI. Local inference requires a configured GGUF model and isolated Docker runtime. Remote planning may send instructions, document content and selected project context. Use separate provider permissions for planning and AFK execution.',
            'Use K no CLI. Inferência local exige modelo GGUF configurado e Docker isolado. Planejamento remoto pode enviar instruções, documentos e contexto selecionado. Confira as permissões de planejamento e execução AFK separadamente.',
          ),
        ],
        [
          t('GitHub and MCP', 'GitHub e MCP'),
          t(
            'GitHub access is a separate choice for a repository and operation. Under K then M, register only trusted servers and approve individual tools. In /mcp inspect arguments, confirm one request, pause or revoke. Keep system commands outside the navigation console.',
            'O acesso ao GitHub depende de uma escolha separada por repositório e operação. Em K e M, cadastre servidores confiáveis e autorize cada ferramenta. Em /mcp, confira argumentos, confirme uma chamada, pause ou revogue. Use comandos de sistema fora do console de navegação.',
          ),
        ],
        [
          t('Keep evidence private', 'Mantenha as provas privadas'),
          t(
            'Local session links grant access. Avoid pasting them into chat, screenshots or bug reports. The project stores work under .factory/. Permission metadata and the studio library live in the user profile. Use synthetic data and report suspected exposure privately.',
            'Links de sessão local concedem acesso. Evite incluí-los em conversas, capturas de tela e relatos de erros. O projeto guarda trabalho em .factory/. As permissões e o Ateliê ficam no perfil do usuário. Use dados fictícios e comunique possíveis exposições em privado.',
          ),
        ],
      ],
    ],
    [
      'recovery',
      'history',
      t('Context and recovery', 'Contexto e retomada'),
      t('Resume at a verified checkpoint', 'Retome do último ponto confirmado'),
      t(
        'Look at the latest recorded event before starting another session. Preserve the original terminal when it is still running.',
        'Confira o último evento registrado antes de iniciar outra sessão. Preserve o terminal original enquanto estiver em execução.',
      ),
      [
        [
          t('Context and cache', 'Contexto e cache'),
          t(
            'With measured usage, the controller prepares a handoff near 60% and changes session near 65%. The temporary handoff is removed after confirmed reading. Missing measurements stay unknown. Cached input counts only tokens reported as reused by the provider.',
            'Quando o uso é medido, o controlador prepara a passagem perto de 60% e troca de sessão perto de 65%. O handoff temporário é apagado após leitura confirmada. Ausência de medição permanece desconhecida. O cache considera tokens que o provedor informa como reaproveitados.',
          ),
        ],
        [
          t('When a card stops', 'Se um cartão parar'),
          t(
            'In the original terminal, use D to inspect the project and P to follow the queue when available. Check I for recovery history and H for a handoff if offered. Preserve worktrees and evidence. Investigate an exhausted attempt limit before taking further action.',
            'No terminal original, use D para conferir o projeto e P para acompanhar a fila quando disponível. Consulte o histórico de recuperação com I e a passagem com H quando oferecida. Preserve as cópias de trabalho e as provas. Se o limite de tentativas acabou, investigue a causa antes de prosseguir.',
          ),
        ],
        [
          t('When the dashboard disconnects', 'Se o painel desconectar'),
          t(
            'A stale view can show the last known state. Check the original process and reopen the panel from that terminal. Do not start another writer. Closing a standalone window ends that dashboard session. Independent AFK work can continue.',
            'Uma tela desatualizada pode mostrar o último estado conhecido. Verifique o processo original e reabra o painel pelo terminal. Evite iniciar outro executor. Fechar a janela avulsa encerra a sessão do painel. Trabalhos AFK independentes podem continuar.',
          ),
        ],
      ],
    ],
    [
      'commands',
      'code',
      t('Commands', 'Comandos'),
      t('Where to run each command', 'Onde usar cada comando'),
      t(
        'Run node commands in your system terminal. Use single keys in the project menu. In the dashboard, select the Factory CLI tab and type / to see available shortcuts.',
        'Execute comandos node no terminal do sistema. No menu do projeto, use as teclas indicadas. No painel, abra a aba Factory CLI e digite / para ver os atalhos disponíveis.',
      ),
      [
        [
          t('Check the launcher', 'Confira o iniciador'),
          t(
            'In the extracted folder, check the version without choosing a shell. Replace --version with --help to see the built-in help.',
            'Na pasta extraída, confira a versão sem passar pela escolha de shell. Troque --version por --help para consultar a ajuda integrada.',
          ),
          'code:node factory.mjs --shell current --version',
        ],
        [
          t('Choose a shell for one run', 'Escolha o shell de uma sessão'),
          t(
            'Use bash for Bash or Git Bash and pwsh for PowerShell. The example runs the isolated demo. Replace --demo with a quoted project path to open the project menu in the same shell.',
            'Use bash para Bash ou Git Bash e pwsh para PowerShell. O exemplo inicia a demonstração isolada. Troque --demo pelo caminho do projeto entre aspas para abrir o menu nesse shell.',
          ),
          'code:node factory.mjs --shell bash --demo',
        ],
        [
          t('Inspect a clone’s permissions', 'Confira as permissões do clone'),
          t(
            'Start in the root of the clone you want to inspect. Replace the quoted path with the full path to factory.mjs. This opens the same connections menu as K. Review the selected provider, purpose and GitHub destination before confirming anything.',
            'Comece na raiz do clone que deseja conferir. Substitua o caminho entre aspas pelo caminho completo até factory.mjs. O comando abre o mesmo menu de conexões da tecla K. Confira provedor, finalidade e destino do GitHub antes de confirmar.',
          ),
          'code:node "/path/to/Factory/factory.mjs" --connections',
        ],
        [
          t('Explore roles and rules', 'Conheça os papéis e as regras'),
          t(
            'From the clone or workspace root, point to the extracted launcher. Use --team to inspect the seven roles or --studio to work on a rule. Viewing a role does not start a model request.',
            'Na raiz do clone ou workspace, indique o caminho do iniciador extraído. Use --team para conhecer os sete papéis ou --studio para trabalhar em uma regra. Consultar a lista de papéis não aciona um modelo.',
          ),
          'code:node "/path/to/Factory/factory.mjs" --team',
        ],
        [
          t('Follow a card in the dashboard', 'Acompanhe um cartão no painel'),
          t(
            'In Factory CLI, open /kanban and choose an existing card. Try /task T01 if T01 is present. Use /pipeline for the stage, /code for changes, /checks for evidence and /reviews for feedback. Return to the overview with /status.',
            'Na aba Factory CLI, abra /kanban e escolha um cartão existente. Experimente /tarefa T01 se T01 estiver na fila. Use /pipeline para ver a etapa, /codigo para as mudanças, /provas para as evidências e /revisoes para os pareceres. Volte à visão geral com /status.',
          ),
        ],
        [
          t('Open dashboard tools', 'Abra as ferramentas do painel'),
          t(
            'Use /context to inspect the session, /studio for rules, /team for roles, /connections for permissions and /mcp for approved tools. Type /help for the available list. The Project terminal tab lets you copy a command to run on your computer.',
            'Use /contexto para conferir a sessão, /atelie para regras, /equipe para papéis, /conexoes para permissões e /mcp para ferramentas autorizadas. Digite /ajuda para ver a lista disponível. A aba Terminal do projeto permite copiar um comando para executar no computador.',
          ),
        ],
        [
          t('Save CLI preferences', 'Salve preferências do CLI'),
          t(
            'In the native project menu press O, then 6 for colors, 8 for the preferred shell or 9 for language. Save with S or cancel with Enter. To show or hide Fábio in the dashboard, type /fabio in its Factory CLI tab.',
            'No menu do projeto no terminal, pressione O e depois 6 para cores, 8 para o shell preferido ou 9 para o idioma. Salve com S ou cancele com Enter. Para mostrar ou ocultar o Fábio no painel, digite /fabio na aba Factory CLI.',
          ),
        ],
      ],
    ],
    [
      'help',
      'tool',
      t('Troubleshooting', 'Solução de problemas'),
      t('Find what stopped working', 'Identifique o que parou'),
      t(
        'Start with the symptom you see. Keep the original terminal open during a live run. Preserve the .factory folder, worktrees and any pending decisions.',
        'Comece pelo sintoma que você encontrou. Durante uma execução, mantenha o terminal original aberto. Preserve a pasta .factory, as cópias de trabalho e as decisões pendentes.',
      ),
      [
        [
          t('No download in Actions', 'Não encontro o pacote no Actions'),
          t(
            'Confirm you have repository access. Pull request checks do not provide portable downloads. Filter by event push and branch feat/doctor-windows-041, then look for a successful run from the past seven days. If all artifacts expired, use the CLI from the branch archive.',
            'Confira se você tem acesso ao repositório. As verificações de pull requests não oferecem pacotes portáteis. Filtre pelo evento push e pela branch feat/doctor-windows-041. Procure uma execução bem-sucedida dos últimos sete dias. Se os artefatos expiraram, use o CLI do ZIP da branch.',
          ),
        ],
        [
          t('The CLI works but the window does not open', 'O CLI funciona, mas a janela não abre'),
          t(
            'Check that the desktop package matches your operating system and processor. Extract both archive layers. Keep the desktop folder next to factory.mjs. Check WebView2 on Windows and WebKitGTK on Linux. Try the desktop demo before opening a project.',
            'Confira se o pacote desktop corresponde ao sistema e ao processador. Extraia o ZIP e o tar.gz. Mantenha a pasta desktop ao lado de factory.mjs. Confira o WebView2 no Windows e o WebKitGTK no Linux. Teste a demonstração desktop antes de abrir um projeto.',
          ),
          'code:node factory.mjs --desktop --demo',
        ],
        [
          t('PowerShell cannot run the launcher', 'O PowerShell não executa o iniciador'),
          t(
            'If local policy restricts scripts, leave the policy in place. In the folder containing factory.mjs, use Node directly to open the project picker in your current terminal.',
            'Se a política local restringir scripts, preserve essa configuração. Na pasta que contém factory.mjs, use o Node diretamente para abrir a seleção de projetos no terminal atual.',
          ),
          'code:node factory.mjs --shell current',
        ],
        [
          t('The planner rejects the base branch', 'O planejador recusa a branch de origem'),
          t(
            'Run the checks below in the test clone. Expect a branch name and a commit ID. This preview rejects plan bases starting with feat/, factory-local/ or sprint/. Use a separate test clone on a compatible branch such as pilot. Keep the original checkout intact.',
            'Rode os comandos abaixo no clone de teste. Confira se aparecem o nome da branch e o identificador do commit. Esta prévia recusa como origem do plano nomes que começam com feat/, factory-local/ ou sprint/. Use um clone de teste separado em uma branch compatível, como piloto. Preserve a cópia original.',
          ),
          'code:git branch --show-current\ngit rev-parse --verify HEAD',
        ],
        [
          t('Factory finds two specifications', 'A Factory encontra duas especificações'),
          t(
            'Check the clone root, docs/ and .factory/ for copies of spec.md. A document attached with C may already be in .factory/spec.md. Preserve both originals and prepare a clean test clone with one authoritative copy. Check PRD.md and respostas-grill-me.md for duplicates too.',
            'Procure cópias de spec.md na raiz do clone, em docs/ e em .factory/. Um documento anexado com C pode estar em .factory/spec.md. Preserve os originais e prepare um clone de teste limpo com uma única cópia de referência. Confira também se há duplicatas de PRD.md e respostas-grill-me.md.',
          ),
        ],
        [
          t('A plan was saved but work did not start', 'O plano foi salvo, mas a execução não começou'),
          t(
            'G authorizes planning. Check the proposed commands and whether manual review is required. In K, check whether Codex has permission for AFK execution in this clone. Only use A when the prompt explicitly offers implementation and you intend to allow local writes and tests.',
            'G autoriza o planejamento. Confira os comandos propostos e se há exigência de revisão manual. Em K, verifique se o Codex tem permissão de execução AFK neste clone. Use A apenas quando a tela oferecer a implementação e você quiser autorizar escrita e testes locais.',
          ),
        ],
        [
          t('Report a problem privately', 'Relate um problema em privado'),
          t(
            'Share the Factory version, operating system, last completed step and a small example with fictional data through an approved private channel. Omit local session links, full paths, credentials and customer data. For suspected exposure, stop sharing the affected material and follow SECURITY.md.',
            'Informe a versão da Factory, o sistema, a última etapa concluída e um exemplo pequeno com dados fictícios por um canal privado autorizado. Omita links de sessão, caminhos completos, credenciais e dados de clientes. Em caso de suspeita de exposição, interrompa o compartilhamento do material e siga SECURITY.pt-BR.md.',
          ),
        ],
      ],
    ],
    [
      'solo',
      'verify',
      t('Solo project', 'Projeto individual'),
      t('Ship a change on your own', 'Entregue uma mudança por conta própria'),
      t(
        'You own a small online store. A retry after a slow response can create two orders. Work from a precise requirement through a release check without setting up an organization.',
        'Você mantém uma loja online. Se a resposta demorar, uma nova tentativa pode duplicar o pedido. Comece por um requisito preciso e acompanhe a mudança até a publicação, sem configurar uma organização.',
      ),
      [
        [
          t('Define the outcome', 'Defina o resultado'),
          t(
            'Write a single acceptance criterion in spec.md. Submitting the same checkout twice must return the original order number. Starting a different purchase must still create a new order. Use synthetic orders in a test clone.',
            'Registre um critério de aceite em spec.md. Repetir a confirmação da mesma compra deve devolver o número do primeiro pedido. Fazer outra compra deve criar um pedido novo. Use pedidos fictícios em um clone de teste.',
          ),
        ],
        [
          t('Set limits for this project', 'Defina os limites do projeto'),
          t(
            'Check the provider and permissions in K. Start with local work. Review the plan, the files it may change and the tests. Keep publishing credentials outside the agent’s environment. If the fix also needs a database migration, pause to review the new scope.',
            'Confira o provedor e as permissões em K. Comece com trabalho local. Revise o plano, os arquivos permitidos e os testes. Mantenha as credenciais de publicação fora do ambiente do agente. Se a correção exigir uma migração do banco, pare e reveja o escopo.',
          ),
        ],
        [
          t('Try to disprove the fix', 'Tente reproduzir a falha'),
          t(
            'First reproduce the duplicate. After the fix, run checkouts A, A, B and expect exactly two orders. Look for both order IDs and the candidate commit in your test evidence. Repeat checks after a code change. If a second person must approve, leave the delivery pending until that review arrives.',
            'Primeiro reproduza a duplicação. Depois da correção, confirme as compras A, A e B. Devem existir exatamente dois pedidos. Confira os dois números e o commit candidato nas provas. Repita os testes se o código mudar. Se o projeto exigir aprovação de outra pessoa, aguarde esse parecer.',
          ),
        ],
        [
          t('Verify the release', 'Confira a versão em produção'),
          t(
            'Use your own delivery pipeline. Record the approved version and a recovery plan. Confirm which artifact reached production. Check for duplicate orders through a safe, authorized signal that creates no real purchases. If you can only confirm staging, record that limit. This preview does not deploy your store.',
            'Use o seu processo de publicação. Registre a versão aprovada e como recuperar a anterior. Confirme qual artefato chegou à produção. Confira a ocorrência de duplicações por um indicador autorizado, sem gerar compras reais. Se só conseguiu verificar a homologação, registre esse limite. A prévia não publica a sua loja.',
          ),
        ],
      ],
    ],
    [
      'teams',
      'gather',
      t('Team pilot', 'Piloto em equipe'),
      t('Test a release across two repositories', 'Teste uma entrega em dois repositórios'),
      t(
        'Use two disposable clones, api and store. Simulate a lost checkout response. Can the shopper retry without creating a duplicate order? Choose who will review the evidence and decide whether to release.',
        'Use dois clones de teste, api e store. Simule a perda da resposta ao finalizar uma compra. A pessoa consegue tentar de novo sem duplicar o pedido? Defina quem vai conferir as provas e decidir sobre a publicação.',
      ),
      [
        [
          t('Agree on a regression test', 'Defina o teste de regressão'),
          t(
            'Open /studio in the workspace dashboard. Select both projects and QA. Save a rule requiring a failing test before each fix. The API must return the same order ID on retry. The store must show one order. A new purchase must still create a second order.',
            'Abra /atelie no painel do workspace. Selecione os dois projetos e QA. Salve uma regra que exija um teste que falhe antes de cada correção. Na segunda tentativa, a API deve devolver o mesmo ID e a loja deve exibir um único pedido. Uma nova compra deve gerar um segundo pedido.',
          ),
        ],
        [
          t('Check each clone', 'Confira cada clone'),
          t(
            'In K, review each clone’s model and permissions. Reserve the rule for the next guided plan in each clean clone. Review both plans separately. Check that store depends on api and that each plan includes its regression test. Saving a rule leaves AGENTS.md unchanged.',
            'Em K, confira o modelo e as permissões de cada clone. Reserve a regra para o próximo plano guiado em cada clone limpo. Revise os planos separadamente. Confirme se store depende de api e se cada plano inclui o teste de regressão. Salvar a regra preserva o AGENTS.md.',
          ),
        ],
        [
          t('Test the exact pair', 'Teste as duas versões juntas'),
          t(
            'In each clone, check the commit under test. If the studio flags changes, create a new rule version. Record both local test results. Then run the store against that API with synthetic purchases A, A and B. Record the two commit IDs and the observed order count. Repeat the joint check after any new local result.',
            'Em cada clone, confira o commit em teste. Se o Ateliê indicar mudanças, crie uma nova versão da regra. Registre os dois resultados locais. Depois, teste a loja com essa API usando compras fictícias A, A e B. Anote os dois commits e a quantidade de pedidos observada. Repita a prova conjunta após cada novo resultado local.',
          ),
          'code:git rev-parse --verify HEAD',
        ],
        [
          t('Decide on partial integration', 'Decida sobre a integração parcial'),
          t(
            'If only the API lands, hold the release. Record which versions are live and test the previous store against the new API. The release owner decides how to proceed. Factory records observations. The team coordinates merges and verifies the final pair at the authorized destination.',
            'Se apenas a API for integrada, suspenda a publicação. Anote as versões em uso e teste a loja anterior com a nova API. A pessoa responsável pela entrega decide como prosseguir. A Factory registra as observações. A equipe coordena os merges e confere a combinação final no destino autorizado.',
          ),
        ],
      ],
    ],
    [
      'access',
      'verify',
      t('Access and costs', 'Acesso e custos'),
      t('Access, costs and private support', 'Acesso, custos e suporte privado'),
      t(
        'Version 0.4.1 is a private preview. You can explore the downloaded demo without a model account. Check access and provider terms before planning with project data. The preview shows usage when available. Confirm charges on the provider’s bill.',
        'A versão 0.4.1 é uma prévia privada. Você pode explorar a demonstração baixada sem conta de IA. Confira os acessos e os termos do provedor antes de planejar com dados do projeto. A prévia mostra o consumo quando há medição. Confirme o valor cobrado na fatura do provedor.',
      ),
      [
        [
          t('Check your access', 'Confira seu acesso'),
          t(
            'Sign in to GitHub with an account that has access to the private repository. If the preview is missing, check with the maintainer through your collaboration channel. Keep the files within the authorized group. Access does not include redistribution rights.',
            'Entre no GitHub com uma conta que tenha acesso ao repositório privado. Se a prévia não aparecer, procure a pessoa responsável pelo canal usado para combinar a colaboração. Mantenha os arquivos no grupo autorizado. O acesso não concede direito de redistribuição.',
          ),
        ],
        [
          t('Check potential costs', 'Confira os possíveis custos'),
          t(
            'Before pressing G to plan or confirming a role consultation, check the selected model, quota, billing and retention with the provider. The Free API option lets you supply an endpoint. Its operator sets the terms. Use the offline demo to explore without sending a model request.',
            'Antes de usar G para planejar ou confirmar uma consulta por papel, confira modelo, cota, cobrança e retenção com o provedor. A opção API gratuita permite informar um endereço. Quem opera o serviço define as condições. Explore a demonstração offline sem enviar consultas a um modelo.',
          ),
        ],
        [
          t('What changed in 0.4.1', 'Novidades da 0.4.1'),
          t(
            'Try Kanban and Pipeline, the optional Tauri window and joint checks in the instruction studio. The release channel still serves the last published version. Keep the preview in a separate folder and run this command there to verify the version.',
            'Explore o Kanban, o Pipeline, a janela opcional do Tauri e as provas conjuntas no Ateliê. O canal de atualizações continua na última versão publicada. Mantenha a prévia em uma pasta separada e execute este comando nela para conferir a versão.',
          ),
          'code:node factory.mjs --shell current --version',
        ],
        [
          t('Get help privately', 'Peça ajuda em privado'),
          t(
            'Send the maintainer your version, operating system and a short reproduction with fictional data. Omit session links and credentials. For possible data exposure, follow SECURITY.md. For a conduct concern involving the maintainer, contact another uninvolved owner or an independent reporting channel.',
            'Envie à pessoa responsável a versão, o sistema operacional e passos curtos para reproduzir o problema com dados fictícios. Omita links de sessão e credenciais. Para possível exposição de dados, siga SECURITY.pt-BR.md. Se um incidente de conduta envolver essa pessoa, procure outro responsável sem envolvimento ou um canal independente.',
          ),
        ],
      ],
    ],
  ]
}
