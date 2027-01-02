// Reviewed product copy only. Do not pull text from sessions, repositories or prompts.
import { version, zip, build, windows, bash } from './candidate.mjs'
import { operatingGuide } from './operating-guide.mjs'

export function chapters(pt) {
  const t = (en, br) => (pt ? br : en)
  return [
    [
      'docs',
      'overview',
      t('Overview', 'Visão geral'),
      t('A first look at Factory', 'Conheça a Factory'),
      t(
        'Start with one thing you want your app to do. Factory helps you plan the change, run tests and see which version passed. You decide when work can start and what to accept.',
        'Comece por algo que você quer fazer no seu app. A Factory ajuda a planejar a mudança, testar e conferir qual versão passou. Você decide quando começar e o que aprovar.',
      ),
      [
        [
          t('Try the task filter', 'Experimente o filtro de tarefas'),
          t(
            'Imagine a to-do app where you add tasks and mark them done. You want a quick way to see what’s left. In the Playground, switch between “Pending” and “All” with two tasks, one already complete.',
            'Imagine um app em que você adiciona tarefas e marca as que já concluiu. Quer ver só o que falta? No Playground, alterne entre “Pendentes” e “Todas” com duas tarefas, uma já concluída.',
          ),
          'walk',
        ],
        [
          t('A place for each decision', 'Onde tomar cada decisão'),
          t(
            'In the terminal, choose a model, review the plan and allow local work when ready. In the dashboard, open a card to see what changed, which tests ran and what reviewers found. Use the instruction studio to save rules for the next plan.',
            'No terminal, escolha o modelo, revise o plano e autorize o trabalho local quando quiser começar. No painel, abra um cartão para ver o que mudou, os testes e os pareceres. No Ateliê, salve regras para o próximo plano.',
          ),
        ],
        [
          t('What the candidate covers', 'O que a candidata oferece'),
          t(
            'The Playground uses simulated results. For a real project, you can authorize Codex to change and test code locally. Sending changes to GitHub requires separate permission. For multiple repositories, the candidate supports planning, shared rules and manual test records.',
            'O Playground simula os resultados. Em um projeto real, você pode autorizar o Codex a alterar e testar o código localmente. Enviar mudanças ao GitHub exige outra permissão. Em vários repositórios, a candidata oferece planejamento, regras comuns e registro manual de testes.',
          ),
        ],
      ],
    ],
    [
      'install',
      'terminal',
      t('Install and launch', 'Instalação'),
      t('Build and test the CLI', 'Gere e teste o CLI'),
      t(
        `The ${version} candidate includes preview v0.4.1-preview.14. It has no published signed release. GitHub Releases has no binaries. Try the dashboard on the home page without an account or build the unsigned CLI preview from source.`,
        `A candidata ${version} incorpora a prévia v0.4.1-preview.14. Ainda não há uma release assinada dessa candidata. O GitHub Releases não oferece binários. Explore o painel na página inicial sem conta ou gere a prévia do CLI sem assinatura a partir do código-fonte.`,
      ),
      [
        [
          t('Check the source', 'Confira o código-fonte'),
          t(
            'Install Git and Node.js 24 or later with SQLite and npm. In the public repository glaucia86/agentic-software-factory on GitHub, open the candidate commit and choose Browse files → Code → Download ZIP. Extract into a new folder. In a clone, check the commit with git rev-parse HEAD and confirm git status --short is empty. The historical preview tag reports 0.4.1.',
            'Instale Git e Node.js 24 ou superior com SQLite e npm. No repositório público glaucia86/agentic-software-factory no GitHub, abra o commit da candidata e escolha Browse files → Code → Download ZIP. Extraia em uma pasta nova. Em um clone, confira o commit com git rev-parse HEAD e verifique se git status --short não lista alterações. A tag da prévia histórica indica 0.4.1.',
          ),
          'code:node --version\ngit --version',
        ],
        [
          t('Build the portable ZIP', 'Gere o ZIP portátil'),
          t(
            `Run these commands in the clean source root beside package.json. In PowerShell, use npm.cmd if local policy restricts scripts. Expect ${zip}. Follow just the steps for your OS below, starting in that same directory. Use a new destination outside your projects and existing installation.`,
            `Rode estes comandos na raiz limpa do código-fonte, ao lado de package.json. No PowerShell, use npm.cmd se a política local restringir scripts. O resultado é ${zip}. Siga apenas os passos do seu sistema abaixo, a partir da mesma pasta. Use uma pasta de destino nova, fora dos projetos e da instalação anterior.`,
          ),
          'code:' + build,
        ],
        [
          'Windows',
          t(
            'Install Git for Windows and use PowerShell. The Windows check runs in a temporary project. After it confirms cancellation, local Git exclusion and a preserved manual pause, press a key to continue.',
            'Instale o Git para Windows e use o PowerShell. A verificação roda em um projeto temporário. Após confirmar o cancelamento, a exclusão local do Git e a pausa manual, pressione uma tecla para continuar.',
          ),
          `code:Expand-Archive ${zip} -DestinationPath ..\\Factory-050\nSet-Location ..\\Factory-050\nnode .\\factory.mjs --shell current --version\n& ".\\Verificar Windows.cmd"\n${windows}`,
        ],
        [
          'macOS',
          t(
            'Use Terminal. If you need Git, install the command line tools with xcode-select --install before building.',
            'Use o Terminal. Caso precise do Git, instale as ferramentas de linha de comando com xcode-select --install antes de gerar o ZIP.',
          ),
          `code:ditto -x -k ${zip} ../Factory-050\ncd ../Factory-050\nnode factory.mjs --shell current --version\n${bash}`,
        ],
        [
          'Linux',
          t(
            'Use Bash and install unzip with your distribution’s package manager. The CLI works without a graphical session.',
            'Use Bash e instale unzip pelo gerenciador de pacotes da distribuição. O CLI dispensa sessão gráfica.',
          ),
          `code:unzip ${zip} -d ../Factory-050\ncd ../Factory-050\nnode factory.mjs --shell current --version\n${bash}`,
        ],
        [
          t('Check the cart results', 'Confira o resultado do carrinho'),
          t(
            `Expect ${version} for this candidate. The demo runs real tests in a temporary Git repository with simulated implementation and reviews. In the directory printed at the end, look for VERIFICADA_LOCAL on both cards in CANDIDATA.md and AGUARDA_ACEITE in estado.json. A person still decides acceptance.`,
            `A candidata deve indicar ${version}. A demonstração roda testes reais em um repositório Git temporário com implementação e revisões simuladas. Na pasta indicada ao final, procure VERIFICADA_LOCAL nos dois cartões de CANDIDATA.md e AGUARDA_ACEITE em estado.json. O aceite ainda cabe a uma pessoa.`,
          ),
        ],
        [
          t('Optional desktop build', 'Compilação desktop opcional'),
          t(
            'The portable CLI ZIP excludes the desktop host. For a native window, install Rust and the Tauri prerequisites for your system. Use WebView2 on Windows, WKWebView on macOS or GTK 3 and WebKitGTK 4.1 with a graphical session on Linux. Run these commands back in the source root.',
            'O ZIP do CLI não inclui o desktop. Para abrir a janela nativa, instale Rust e os pré-requisitos do Tauri para o seu sistema. Use WebView2 no Windows, WKWebView no macOS ou GTK 3 e WebKitGTK 4.1 com sessão gráfica no Linux. Volte à raiz do código-fonte e execute estes comandos.',
          ),
          'code:cargo build --release --locked --manifest-path desktop/Cargo.toml\nnode factory.mjs --desktop --demo',
        ],
        [
          t('Verify a signed release', 'Confira uma release assinada'),
          t(
            'The README badges show the latest checks on main, pull requests and tags. Open Release for the latest published stable version. In its notes, open CI · PR to check Factory PR gate and CI · main to compare the tested commit with the tag. If Actions drops the PR link after merge, the publisher checks the source branch and the time of the run. An ambiguous match stops publication.',
            'Os selos do README mostram as últimas verificações da main, das PRs e das tags. Abra Release para consultar a última versão estável publicada. Nas notas, abra CI · PR para conferir o Factory PR gate e CI · main para comparar o commit testado com a tag. Se o Actions omitir o vínculo com a PR após o merge, o publicador confere a branch de origem e o horário da execução. Se houver ambiguidade, a publicação para.',
          ),
        ],
        [
          t('Return to the previous build', 'Volte à versão anterior'),
          t(
            'The local ZIP leaves the stable updater untouched. To receive signed updates from the public repository, replace the old GitHub launcher as described in docs/updates.md. Close the test build and reopen the previous verified version in its original folder. Check the version there. Keep active sprints with their original process and build.',
            'O ZIP local preserva o canal estável de atualizações. Para receber atualizações assinadas do repositório público, substitua o iniciador antigo do GitHub conforme docs/atualizacoes.md. Encerre o teste e reabra a versão verificada anterior na pasta original. Confira a versão nessa pasta. Mantenha as sprints em andamento com o processo e a versão de origem.',
          ),
          'code:node factory.mjs --shell current --version',
        ],
      ],
    ],
    [
      'plan',
      'order',
      t('Plan a sprint', 'Planejar a sprint'),
      t('What should the app do?', 'O que o app deve fazer?'),
      t(
        '“Add a filter” leaves a question open. What happens to completed tasks? Write down the answer so the agent and the reviewer can run the same check. “Pending” hides completed tasks. “All” brings them back.',
        '“Crie um filtro” deixa uma dúvida. O que acontece com as tarefas concluídas? Escreva a resposta para que o agente e quem revisa possam fazer o mesmo teste. “Pendentes” oculta as concluídas. “Todas” volta a exibi-las.',
      ),
      [
        [
          t('Write a specification', 'Escreva a especificação'),
          t(
            'Use a trusted test clone on a named branch with an initial commit. Put spec.md at the root or in docs/. Factory looks first for spec.md, then PRD.md, then respostas-grill-me.md. If two documents disagree about the filter, resolve the difference before planning.',
            'Use um clone de teste confiável em uma branch com nome e commit inicial. Salve spec.md na raiz ou em docs/. A Factory procura primeiro spec.md, depois PRD.md e por fim respostas-grill-me.md. Se dois documentos divergirem sobre o filtro, resolva a dúvida antes de planejar.',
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
          t('Approve the requirements', 'Aprove os requisitos'),
          t(
            'G authorizes planning with the selected provider. Check each draft and SHA-256. Type PRD to approve the product requirements. Resolve any technical questions and type SPEC to approve that specification before slicing. Enter pauses the review. G resumes it.',
            'G autoriza o planejamento com o provedor escolhido. Confira cada rascunho e seu SHA-256. Digite PRD para aprovar os requisitos do produto. Resolva as dúvidas técnicas e digite SPEC para aprovar essa especificação antes de gerar as fatias. Enter pausa a revisão. G permite retomá-la.',
          ),
        ],
        [
          t('Review the plan', 'Revise o plano'),
          t(
            'Under .factory/sprint-01/, open implementation-slices.md, dependencias.json and plano.json. Find the filter card. Does it list the files the agent can change and a test that catches a completed task still visible under “Pending”?',
            'Em .factory/sprint-01/, abra implementation-slices.md, dependencias.json e plano.json. Localize o cartão do filtro. Ele indica os arquivos que o agente pode alterar e um teste que falha se uma tarefa concluída aparecer em “Pendentes”?',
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
    operatingGuide(t),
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
            'In the to-do app, switching filters should preserve each task and its status. Save that rule with a test. Complete one of two tasks, open “Pending”, then return to “All”. Both tasks should appear, with one still checked.',
            'No app de tarefas, trocar de filtro deve preservar cada tarefa e o estado dela. Salve essa regra com um teste. Conclua uma das duas tarefas, abra “Pendentes” e volte a “Todas”. As duas devem aparecer, uma ainda marcada como concluída.',
          ),
        ],
        [
          t('Choose a team', 'Escolha a equipe'),
          t(
            'Select the projects and check their dependencies. Use /team to explore roles. Ask the quality assurance (QA) role for a case your test might miss. What should “Pending” show when every task is done?',
            'Selecione os projetos e confira as dependências. Abra /equipe para conhecer os papéis. Peça à equipe de qualidade (QA) um caso que seu teste talvez ignore. O que “Pendentes” deve mostrar quando todas as tarefas estiverem concluídas?',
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
        'Suppose your to-do app has two projects. The api project supplies each task’s status. The web project uses it to filter the list. Keep credentials, remote addresses and commands out of the workspace file.',
        'Imagine o app de tarefas dividido em dois projetos. O projeto api informa se cada tarefa foi concluída. O projeto web usa esse dado para filtrar a lista. Deixe credenciais, endereços remotos e comandos fora do arquivo de configuração.',
      ),
      [
        [
          t('Create a workspace', 'Crie um workspace'),
          t(
            'Place factory.workspace.json outside Git, next to the api and web clones. Use two to thirty distinct clones on named branches. Each folder is a direct child. Keep the keys exactly as shown.',
            'Salve factory.workspace.json fora do Git, ao lado dos clones api e web. Use de dois a trinta clones distintos com branches identificadas. Cada pasta é filha direta. Mantenha as chaves como no exemplo.',
          ),
          'code:' +
            JSON.stringify(
              {
                versao: 1,
                repositorios: [
                  { id: 'api', pasta: 'api', depende: [], recursos: ['tasks'] },
                  { id: 'web', pasta: 'web', depende: ['api'], recursos: ['browser'] },
                ],
              },
              null,
              2,
            ),
        ],
        [
          t('Review the order', 'Confira a ordem'),
          t(
            'From the source root with the optional desktop built, open the directory containing the manifest. The map puts the API first. Two independent projects can share a planning wave when both list their resources and none overlap. Resolve cycles by splitting contract changes into compatible stages. Reopen the desktop map when topology changes.',
            'Na raiz do código-fonte com o desktop opcional compilado, abra o diretório que contém o manifesto. O mapa coloca a API primeiro. Dois projetos independentes podem entrar na mesma onda de planejamento quando ambos declaram seus recursos e não há sobreposição. Resolva ciclos dividindo a mudança de contrato em etapas compatíveis. Reabra o mapa desktop quando a topologia mudar.',
          ),
          'code:node factory.mjs --desktop "/path/to/workspace"',
        ],
        [
          t('Check the combination', 'Confira a combinação'),
          t(
            'In the studio, record a test for each project. Run the app with that exact API version. Can you still find the completed task under “All”? Record the result. A new local test record invalidates the joint result. The team handles merges and deployment.',
            'No Ateliê, registre um teste de cada projeto. Execute o app com essa versão da API. A tarefa concluída continua em “Todas”? Registre o resultado. Um novo registro local invalida o teste conjunto. A equipe cuida da integração e da publicação.',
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
        'Find the filter card in Kanban. Open Pipeline to see how far it got. Then check the test itself. A test that only adds tasks tells you nothing about the filter.',
        'Procure o cartão do filtro no Kanban. Abra o Pipeline para ver até onde ele avançou. Depois, confira o teste. Se ele só adiciona tarefas, você ainda precisa verificar o filtro.',
      ),
      [
        [
          t('Start with a failing test', 'Comece com um teste que falha'),
          t(
            'Add two tasks in the app and complete one. The test should fail if “Pending” still shows both. After the change, check that only the unfinished task appears. Switch back to “All” to make sure the completed task is still there.',
            'Adicione duas tarefas no app e conclua uma. O teste deve falhar se “Pendentes” ainda mostrar as duas. Após a mudança, confira se aparece só a que falta. Volte a “Todas” para garantir que a concluída continua lá.',
          ),
        ],
        [
          t('Match the test to the version', 'Confira a versão testada'),
          t(
            'A commit ID identifies a version of the code. Match the ID on the card to the test results and the independent reviews of code, security, clarity and verification. A request for changes stops the work. A new version needs fresh tests.',
            'O identificador do commit indica a versão do código. Confira se o cartão, os testes e as revisões independentes de código, segurança, clareza e verificação apontam para a mesma versão. Um pedido de correção impede o avanço. Se o código mudar, repita os testes.',
          ),
          'image',
        ],
        [
          t('Confirm delivery', 'Comprove a entrega'),
          t(
            'VERIFICADA_LOCAL means the integrated version passed a local check. AGUARDA_ACEITE means a person must review it. For a remote release, confirm the automated checks and permission to merge. Test both filters on the version actually running at the approved destination. If the plan requires target checks, use the preparar and registrar subcommands of factory destino to set the expected environment and package and import the test results. HTTP 200 from an older build keeps the card open. VERIFICADA still needs human acceptance of that receipt. A new observation reopens the decision.',
            'VERIFICADA_LOCAL indica que a versão integrada passou no teste local. AGUARDA_ACEITE pede a revisão de uma pessoa. Para entregar remotamente, confirme os testes automáticos e a permissão para integrar o código. Teste os dois filtros na versão em uso no destino autorizado. Se o plano exigir provas no destino, use os subcomandos preparar e registrar de factory destino para definir o ambiente e o pacote esperados e importar o resultado do teste. HTTP 200 com versão antiga mantém o cartão aberto. VERIFICADA ainda exige aceite humano do recibo. Uma nova observação reabre a decisão.',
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
      t('How work continues in a new session', 'Como o trabalho continua em outra sessão'),
      t(
        'Context is the information an agent can use at once. Imagine a session ends after the test for “Pending” passes. A useful handoff records that result, the version under test and the next step. In this case, switch back to “All” and check both tasks.',
        'Contexto é o conjunto de informações que o agente consegue usar de cada vez. Imagine que a sessão termine após o teste de “Pendentes”. Uma boa passagem de sessão (handoff) registra o resultado, a versão em teste e o próximo passo. Aqui, falta voltar a “Todas” e conferir as duas tarefas.',
      ),
      [
        [
          t('When Codex changes sessions', 'Quando o Codex troca de sessão'),
          t(
            'When Codex reports context use, Factory records a checkpoint at 50%, asks the agent to wrap up at 60% and requests an interruption at 65%. Without a measurement it releases the implementation session after the turn. A temporary handoff file stays until the new session confirms reading it.',
            'Quando o Codex informa o uso do contexto, a Factory registra um ponto de controle em 50%, pede ao agente que encerre o turno em 60% e solicita a interrupção em 65%. Sem medição, libera a sessão de implementação ao fim do turno. O arquivo temporário da passagem fica salvo até a nova sessão confirmar a leitura.',
          ),
        ],
        [
          t('When a card stops', 'Se um cartão parar'),
          t(
            'Keep the original terminal open. Use D for diagnostics, P to follow the queue, I for recovery history and H to read a handoff when offered. Two consecutive handoffs by the same role without file progress can stop a card. Keep the files and inspect the last test before resuming.',
            'Mantenha o terminal original aberto. Use D para o diagnóstico, P para acompanhar a fila, I para o histórico e H para ler a passagem quando disponível. Duas passagens seguidas do mesmo papel sem avanço nos arquivos podem parar um cartão. Preserve os arquivos e confira o último teste antes de retomar.',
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
            'Use /context to inspect the session. Cache figures cover only input the provider reports reusing. Try /studio for rules, /team for roles, /connections for permissions, /mcp for approved tools and /help for the list. In Project terminal, copy a command to run on your computer.',
            'Use /contexto para conferir a sessão. O cache só conta o que o provedor informa ter reaproveitado. Abra /atelie para regras, /equipe para papéis, /conexoes para permissões, /mcp para ferramentas autorizadas e /ajuda para a lista. Em Terminal do projeto, copie um comando para rodar no computador.',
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
          t('Missing ZIP', 'ZIP ausente'),
          t(
            `Look for ${zip} after npm run preview. If the build failed, check Node.js 24+, Git and npm, then follow the installation guide in a new clean copy of the candidate. Preserve the previous installation.`,
            `Procure ${zip} após npm run preview. Se a compilação falhar, confira Node.js 24+, Git e npm e siga o guia de instalação em uma nova cópia limpa da candidata. Preserve a instalação anterior.`,
          ),
        ],
        [
          t('The CLI works but the window does not open', 'O CLI funciona, mas a janela não abre'),
          t(
            'The desktop requires a separate build. Check the system WebView and the Tauri build in the source tree. Run the demo from that source root before opening a project.',
            'O desktop exige uma compilação separada. Confira o WebView do sistema e a compilação do Tauri no código-fonte. Rode a demonstração na raiz do código-fonte antes de abrir um projeto.',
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
            'Run the checks below in the test clone. Expect a branch name and a commit ID. This candidate rejects plan bases starting with feat/, factory-local/ or sprint/. Use a separate test clone on a compatible branch such as pilot. Keep the original checkout intact.',
            'Rode os comandos abaixo no clone de teste. Confira se aparecem o nome da branch e o identificador do commit. Esta candidata recusa como origem do plano nomes que começam com feat/, factory-local/ ou sprint/. Use um clone de teste separado em uma branch compatível, como piloto. Preserve a cópia original.',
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
      t('Build a filter for your to-do app', 'Crie um filtro para sua lista de tarefas'),
      t(
        'Build a to-do app where you can add and complete tasks. Once that works, try one small change. Can you hide completed tasks and bring them back with a click?',
        'Crie um app de lista de tarefas em que você possa adicionar e concluir tarefas. Quando isso funcionar, experimente uma pequena mudança. Como ocultar as concluídas e voltar a vê-las com um clique?',
      ),
      [
        [
          t('Define the outcome', 'Defina o resultado'),
          t(
            'In a test clone, put this example in spec.md. “I add two tasks and complete one. When I select Pending, I see only the unfinished task. When I select All, I see both and the completed task is still checked.”',
            'Em um clone de teste, escreva em spec.md o que você quer observar. “Adiciono duas tarefas e concluo uma. Ao selecionar Pendentes, vejo apenas a que falta. Ao voltar a Todas, vejo as duas e a tarefa concluída continua marcada.”',
          ),
        ],
        [
          t('Set limits for this project', 'Defina os limites do projeto'),
          t(
            'Use K to check the model and permissions. Start locally and review the proposed files and tests. The filter only changes what you see. If the plan deletes tasks or changes how they are stored, pause and revisit the specification.',
            'Use K para conferir o modelo e as permissões. Comece localmente e revise os arquivos e testes propostos. O filtro só muda o que você vê. Se o plano apagar tarefas ou alterar como elas são salvas, pare e reveja a especificação.',
          ),
        ],
        [
          t('What if every task is done?', 'E se você concluir todas as tarefas?'),
          t(
            'Run the two-task test, then complete the second task. “Pending” should now be empty. Switch to “All” to confirm both tasks are still checked. Record what you saw and the commit ID. Test again if the code changes.',
            'Faça o teste das duas tarefas. Depois, conclua a segunda. Agora a lista em “Pendentes” deve ficar vazia. Volte a “Todas” e confirme que as duas continuam marcadas. Anote o resultado e o identificador do commit. Se o código mudar, teste de novo.',
          ),
        ],
        [
          t('Check the released version', 'Confira a versão publicada'),
          t(
            'This candidate does not deploy your app. Use your own release process and record how to restore the previous version. Check the version that reached the destination and try the filter with authorized test data. If you only tested locally, record that limit and keep any required approval pending.',
            'A candidata não publica o app por você. Use seu processo de publicação e registre como voltar à versão anterior. Confira qual versão chegou ao destino e teste o filtro com dados autorizados. Se você só testou localmente, registre esse limite e mantenha pendente o aceite necessário.',
          ),
        ],
      ],
    ],
    [
      'teams',
      'gather',
      t('Team pilot', 'Piloto em equipe'),
      t('One filter across two projects', 'Um filtro em dois projetos'),
      t(
        'Use two test clones. The api project supplies the tasks and their status. The web project displays the list. Pick someone to check that the filter works when both projects run together.',
        'Use dois clones de teste. O projeto api fornece as tarefas e o estado de cada uma. O projeto web exibe a lista. Defina quem vai conferir o filtro quando os dois projetos rodarem juntos.',
      ),
      [
        [
          t('Agree on a regression test', 'Defina o teste de regressão'),
          t(
            'Open /studio in the workspace dashboard. Select both projects and QA. Save a rule that requires a failing test before the change. With two tasks and one completed, the API must report both statuses and the app must show only the unfinished task under “Pending”.',
            'Abra /atelie no painel do workspace. Selecione os dois projetos e QA. Salve uma regra que exija um teste que falhe antes da mudança. Com duas tarefas e uma concluída, a API deve indicar o estado de ambas e o app deve mostrar só a que falta em “Pendentes”.',
          ),
        ],
        [
          t('Check each clone', 'Confira cada clone'),
          t(
            'In K, check the model and permissions for each project. Reserve the rule for each clean clone’s next guided plan. Check that web depends on api. Review both plans and their tests separately. Saving the rule leaves AGENTS.md unchanged.',
            'Em K, confira o modelo e as permissões de cada projeto. Reserve a regra para o próximo plano guiado em cada clone limpo. Verifique se web depende de api. Revise cada plano e seus testes em separado. Salvar a regra preserva o AGENTS.md.',
          ),
        ],
        [
          t('Test the exact pair', 'Teste as duas versões juntas'),
          t(
            'Run the command below in each clone. Record each commit ID and local test result. If the studio flags a version change, update the rule. Run the app with that API. Does “Pending” show one task and “All” both? Record what you see. Repeat the joint check after any new local result.',
            'Execute o comando abaixo em cada clone. Registre cada commit e o resultado do teste local. Se o Ateliê indicar mudança de versão, atualize a regra. Rode o app com essa API. “Pendentes” mostra uma tarefa e “Todas” mostra as duas? Registre o que viu. Repita o teste conjunto após cada novo resultado local.',
          ),
          'code:git rev-parse --verify HEAD',
        ],
        [
          t('How to handle a partial integration', 'Como lidar com uma integração parcial'),
          t(
            'If only the API changes, check that the current app still works with it. Record the versions in use. The team decides when to integrate the changes and repeats the test at the approved destination. A manual record in Factory cannot authorize a merge.',
            'Se apenas a API mudar, confira se o app atual continua funcionando com ela. Registre as versões em uso. A equipe decide quando integrar as mudanças e repete o teste no destino autorizado. Um registro manual na Factory não autoriza a integração.',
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
        'Explore the demo without a model account. Check provider terms before planning with project data. Factory shows usage when available. Confirm charges on the provider’s bill.',
        'Explore a demonstração sem conta de IA. Confira os termos do provedor antes de planejar com dados do projeto. A Factory mostra o consumo quando há medição. Confira a cobrança na fatura do provedor.',
      ),
      [
        [
          t('Source access and licensing', 'Acesso ao código e licença'),
          t(
            'The repository is public. The product has no open source license yet. Public access grants no general permission to redistribute it. Third-party notices still apply. Keep project data and session links private.',
            'O repositório é público. O produto ainda não tem licença de código aberto. O acesso público não concede permissão geral de redistribuição. Os avisos de terceiros continuam válidos. Mantenha os dados do projeto e os links de sessão em privado.',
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
          t(`What’s new in the ${version} candidate`, `Novidades da candidata ${version}`),
          t(
            'Approve PRD and SPEC before slicing. Inspect commit checks in Kanban and Pipeline. Record cross-repository tests in the instruction studio. Verify the commit, package and environment before accepting a delivery receipt. HTTP 200 from an older build keeps delivery open. The candidate remains unpublished. A signed release requires separate approval.',
            'Aprove PRD e SPEC antes de gerar fatias. Confira as provas por commit no Kanban e no Pipeline. Registre testes entre repositórios no Ateliê. Verifique o commit, o pacote e o ambiente antes de aceitar um recibo de entrega. HTTP 200 com versão antiga mantém a entrega em aberto. A candidata ainda não foi publicada. Uma release assinada exige aprovação própria.',
          ),
          'code:node factory.mjs --shell current --version',
        ],
        [
          t('Propose a change', 'Proponha uma mudança'),
          t(
            'Start every PR, including drafts, with an open issue in this repository. Include Refs #N with its actual number, then choose one SemVer impact. Every code PR to main must update both READMEs, both changelogs and the site documentation in English and Brazilian Portuguese.',
            'Comece toda PR, inclusive em rascunho, com uma issue aberta neste repositório. Inclua Refs #N com o número real e escolha um impacto SemVer. Toda PR de código para a main deve atualizar os dois READMEs, os dois históricos de versões e a documentação do site em inglês e português do Brasil.',
          ),
          'code:node site/check.mjs\nnpm run check:context',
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
