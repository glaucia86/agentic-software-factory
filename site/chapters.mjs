// Reviewed product copy only. Do not pull text from sessions, repositories or prompts.
export function chapters(pt) {
  const t = (en, br) => (pt ? br : en)
  return [
    [
      'index',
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
        'You can explore a demo, run the CLI or open the same dashboard in a Tauri window.',
        'Você pode explorar uma demonstração, usar o CLI ou abrir o mesmo painel em uma janela Tauri.',
      ),
      [
        [
          t('Choose a build', 'Escolha o pacote'),
          t(
            'This preview is private. Sign in to the authorized repository, open Actions and choose a successful preview run. Download the artifact for your platform within seven days. Extract the ZIP and its tar.gz outside any project. Open the Factory folder. The archives are unsigned. Follow your organization’s installation policy.',
            'A prévia é privada. Entre no repositório autorizado, abra Actions e escolha uma execução bem-sucedida da prévia. Baixe o artefato do seu sistema em até sete dias. Extraia o ZIP e o tar.gz fora dos projetos. Abra a pasta Factory. Os arquivos não têm assinatura. Siga a política de instalação da sua organização.',
          ),
        ],
        [
          t('Check prerequisites', 'Confira os requisitos'),
          t(
            'The offline Demonstracao.html only needs a browser. The CLI and desktop require Git and Node.js 24 or newer with SQLite. Run these checks from the extracted Factory folder. Expect version 0.4.1. Both demos work without signing in. To use Codex, sign in through its compatible CLI first.',
            'O arquivo offline Demonstracao.html só precisa do navegador. O CLI e o desktop requerem Git e Node.js 24 ou superior com SQLite. Faça as verificações na pasta Factory extraída. Confira se a versão da Factory é 0.4.1. As duas demonstrações funcionam sem login. Para usar o Codex, entre primeiro pelo CLI compatível do Codex.',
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
            'Choose Factory-Linux-X64 on a compatible distribution. The CI build targets Ubuntu 24.04 with GTK 3 and WebKitGTK 4.1. On a server without a graphical session, use the CLI.',
            'Escolha Factory-Linux-X64 em uma distribuição compatível. O CI usa Ubuntu 24.04 com GTK 3 e WebKitGTK 4.1. Em servidores sem interface gráfica, use o CLI.',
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
            'Start with a trusted clone and a first commit. Place the most complete available document at the root or under docs/. The guided planner looks for spec.md, then PRD.md, then respostas-grill-me.md. Resolve duplicate sources and conflicting requirements before continuing.',
            'Comece com um clone confiável e um commit inicial. Coloque o documento mais completo na raiz ou em docs/. O planejador busca spec.md, depois PRD.md e por último respostas-grill-me.md. Resolva duplicações e conflitos antes de prosseguir.',
          ),
        ],
        [
          t('Inspect the project', 'Confira o projeto'),
          t(
            'Run the CLI with the clone path. K opens connections. N inspects stack hints, tests, guides, skills and CI. A detected skill may need enabling in the provider. Choose C to copy a document when needed.',
            'Inicie o CLI com o caminho do clone. K abre as conexões. N confere tecnologias, testes, guias, skills e CI. Uma skill detectada pode precisar de ativação no provedor. Use C para copiar um documento quando necessário.',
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
            'A locally verified card may still need human acceptance. For an authorized remote destination, review required CI checks, merge permissions and post-integration behavior. If the destination cannot be checked, keep the delivery open.',
            'Um cartão verificado localmente pode precisar de aceite humano. Em um destino remoto autorizado, confira CI obrigatório, permissão de merge e comportamento após a integração. Se o destino não puder ser verificado, mantenha a entrega em aberto.',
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
            'Inspect the reason, candidate and remaining attempts. Keep handoffs, worktrees and evidence intact. Use the existing CLI to inspect the queue. Resolve the requested decision before resuming. If the attempt limit is exhausted, investigate the cause first.',
            'Confira motivo, candidata e tentativas restantes. Preserve handoffs, worktrees e provas. Use o CLI existente para conferir a fila. Resolva a decisão pedida antes de retomar. Se o limite de tentativas acabou, investigue a causa primeiro.',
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
  ]
}
