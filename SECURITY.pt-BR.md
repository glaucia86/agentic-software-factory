# Como a Factory trata seus dados

[English](SECURITY.md) · **Português do Brasil**

Este repositório e os registros do Actions são públicos. Use clones descartáveis de procedência conhecida e dados fictícios. Mantenha em sigilo incidentes, dados de projeto e material de assinatura. Para testes locais, use o pacote portátil. O código-fonte inclui o canal de atualização e adaptadores específicos.

## O que cada ação pode acessar

| Ação | Dados envolvidos | Comportamento padrão |
| --- | --- | --- |
| Abrir a prévia portátil | Pasta selecionada, estado do Git e perfil local | Abre o seletor de projeto. Pode encontrar um perfil existente para o mesmo clone. Dispensa o atualizador e o login no GitHub. |
| Abrir a instalação permanente | Metadados da versão, IDs do repositório e do proprietário, conta ativa do GitHub CLI | Pode consultar o canal privado de versões. A publicação de mudanças do projeto tem autorização separada. |
| Anexar documento | Markdown local | C copia o conteúdo para a área privada do clone. Guarde o original. Se ele estiver na raiz ou em docs/, permanece fora da exclusão local. |
| Gerar plano | Documento, contexto, instruções, skills habilitadas e arquivos que o agente consultar | G permite ao provedor escolhido em K processar o material. O atalho A também pode autorizar o planejamento. Mesmo na leitura, a inferência pode enviar dados ao provedor. |
| Implementar | Código, comandos, testes, resultados, worktrees, decisões e pareceres | A executa trabalho local a partir da base informada. Código e dependências do projeto podem usar as permissões da sua conta no sistema. |
| Acompanhar | Eventos, títulos, caminhos, diffs, resumos de erros e progresso | O servidor local usa a interface de loopback e exige o identificador da sessão. Mantenha privados links, gravações e capturas. Quem tem acesso à área de trabalho pode ver o painel. |
| Receber alertas | Destino opcional, tópico, ID da tarefa, estado e uma orientação predefinida | O aviso do navegador tem texto genérico. Confira as permissões do navegador e o acesso à máquina. Só configure um destino privado se precisar dele. |
| Entregar no GitHub | Repositório, branch, commits e metadados, PR e evidências do CI | O preparo guiado usa uma branch local. A entrega remota nativa exige permissão do projeto em K e início com `--github owner/repository`. Um controlador externo já instalado mantém sua política. |

## Identidade de quem executa

- Entre nas contas pelos clientes oficiais do dispositivo. Evite colar credenciais na Factory, em cartões, prompts, issues ou arquivos do repositório.
- Confira a conta ativa com `gh auth status --hostname github.com`, sem exibir tokens. Variáveis de ambiente podem selecionar outra identidade. O transporte Git, o e-mail de autoria, o GitHub CLI, o Codex e a assinatura de versões têm identidades próprias. Use um e-mail privado quando necessário.
- Em novas execuções remotas nativas, o checkpoint registra uma impressão SHA-256 do ID da conta, ID do repositório, destino canônico e visibilidade. Esse metadado é pseudônimo. Antes de push, criação ou edição de PR e merge, o adaptador confere o contexto e o acesso de escrita. A conferência não atesta qual chave SSH ou gerenciador de credenciais o Git usará. O serviço ainda pode mudar entre a conferência e a ação. Execuções antigas sem esse vínculo devem continuar no motor original.
- Prefira o armazenamento de credenciais do sistema. Confira o [login do GitHub CLI](https://cli.github.com/manual/gh_auth_login), a [precedência das variáveis de ambiente](https://cli.github.com/manual/gh_help_environment) e as [opções do Codex](https://developers.openai.com/codex/auth). Conheça as políticas do provedor antes de usar código privado.
- O digest da atualização verifica a integridade do arquivo. Nomes privados, IDs, código de controladores e decisões podem identificar pessoas e projetos. O exportador portátil exclui o atualizador e o adaptador privados. Deixe chaves de assinatura, perfis locais e decisões anteriores fora das versões distribuídas.

## Conexões do projeto

Um clone novo começa sem IA remota ou publicação. O modelo local exige um contêiner Docker isolado. Esse modo controla a inferência nativa. Operações autorizadas do GitHub, alertas, atualizações, hooks, testes e controladores externos têm acesso à rede independente. Use máquinas, projetos e imagens locais de confiança.

O CLI guarda os metadados das permissões em `~/.agentic-factory/connections/`, fora do clone. Um único registro por projeto guarda a última tentativa de inferência, revisão da política, horário, finalidade, provedor e tamanho do prompt em bytes. Esse registro não mede todo o contexto lido pelo cliente nem comprova a transmissão. Os arquivos ficam no dispositivo até a remoção. Evite segredos em endereços, nomes e IDs de modelos. Digite a chave dedicada apenas no aviso do sistema. A prévia usa DPAPI do usuário no Windows, Chaves no macOS ou Secret Service via `secret-tool` no Linux. Sem cofre disponível, o cadastro com chave é suspenso. A revogação remove a associação local e tenta limpar a credencial. Quando necessário, revogue a chave ou a sessão também no fornecedor. O material enviado antes da revogação segue os termos do provedor.

A sessão local autenticada pode consultar e selecionar permissões existentes, suspender a IA remota, revogar conexões e reduzir o acesso ao GitHub. Quem tiver a URL nessa máquina poderá fazer essas alterações. Mantenha o link privado. Novas permissões e ampliações de acesso ao GitHub exigem o CLI. A demonstração offline usa dados fictícios. O navegador não pede chaves.

Revise os documentos antes de aprovar o planejamento. Para excluir um trecho, cancele, edite a fonte e reabra a preparação. Os planejadores por API recebem texto, derivados, resumo do projeto e formato da resposta. O Codex pode ler outros arquivos do projeto. Esta prévia não garante exclusões por arquivo no Codex, identificação do provedor por trás de um gateway, retenção externa ou isolamento entre processos do mesmo usuário. Um servidor MCP ativo informado pelo Codex bloqueia o uso. Essa verificação não cobre todos os plugins do cliente. Se esses limites forem incompatíveis com o projeto, mantenha desativado o processamento remoto.

### Limites de confiança dos MCPs

Quem tiver o link autenticado do painel local poderá usar ferramentas já autorizadas. Mantenha o link privado. Cadastre apenas destinos confiáveis e imagens Docker instaladas. A descoberta HTTPS envia metadados de protocolo e cliente e um token exclusivo se configurado. A chamada inclui o nome da ferramenta e os argumentos confirmados. O stdio por Docker roda sem privilégios de administrador, sem rede e sem montar o projeto. A Factory não importa configurações MCP do clone nem repassa credenciais do modelo. Servidores MCP ativos informados pelo perfil do Codex continuam bloqueando esse adaptador.

A política local guarda destinos, metadados do catálogo, identificadores das definições e permissões. A prévia de envio fica em memória por até 60 segundos. A Factory não cria um histórico com argumentos ou resultados brutos. O histórico do terminal, dados compartilhados no planejamento, documentos derivados e registros do servidor podem reter conteúdo. A detecção e a ocultação de credenciais são parciais. Só compartilhe texto revisado. O servidor declara se a operação é de leitura. Até uma leitura declarada pode ter efeitos colaterais. Cada uso exige confirmação humana. Confira o resultado antes de repetir. Descoberta OAuth, comandos locais arbitrários, solicitações iniciadas pelo servidor e chamadas autônomas de agentes ficam fora da prévia.

## Ateliê e janela desktop

| Etapa | O que conferir antes de prosseguir |
| --- | --- |
| Salvar uma regra | A regra, o resultado esperado, os destinos escolhidos, as versões e as notas ficam no perfil local em `~/.agentic-factory/connections/`. Confira a lista de repositórios. Um espaço de trabalho pode ter vários clones. Salvar por si só não consulta um modelo. |
| Consultar um papel | Antes de cada confirmação, confira o destino e o texto proposto. Uma sessão de leitura do Codex pode ler outros arquivos daquele projeto. O cliente e o provedor podem manter registros próprios. |
| Reservar uma versão | A reserva vale para um clone. O próximo plano guiado autorizado poderá incluir a regra e a prova. Retirar a reserva não recupera um texto já enviado. |
| Abrir uma janela desktop | O aplicativo recebe um endereço local temporário por um canal entre processos. Proteja a janela e eventuais capturas de tela. Fechá-la encerra o painel local. Confira separadamente se há uma execução ativa no CLI. |

O painel ao vivo restringe a incorporação em outras páginas e usa uma política de permissões que bloqueia câmera, microfone, localização, captura de tela, USB e pagamentos no navegador. O suporte varia por WebView. A verificação de entrada identifica formatos conhecidos de links assinados, cabeçalhos de autorização, cookies e credenciais de serviços. Ao exibir um link assinado reconhecido, o filtro oculta o endereço inteiro. Essas proteções valem para os dados que passam pelos filtros. Cópias anteriores, o histórico do terminal, arquivos de configuração e registros de terceiros podem manter o texto original.

### Em caso de suspeita de exposição

1. Pause o trabalho afetado e interrompa o compartilhamento do arquivo. Feche o painel local. Se uma credencial puder ter saído do ambiente previsto, revogue ou troque a credencial no emissor e confira as sessões afetadas.
2. Registre o horário, a versão da prévia, a ação, os tipos de dados, os destinos e quem teve acesso. Preserve o mínimo de evidências em local restrito. Evite copiar dados originais para chamados, capturas de tela ou conversas.
3. Avise em privado a responsável pelo projeto e, se aplicável, a equipe de incidentes da organização. Confira retenção do provedor, artefatos compartilhados, backups e registros de acesso antes de retomar. Use dados fictícios para confirmar a correção.

## O que fica salvo

A pasta `.factory/` guarda documentos, provas, registros, decisões pendentes e cópias de trabalho. A exclusão local evita inclusão rotineira pelo Git. Inclusão forçada, backups, sincronização e outros processos do mesmo usuário ainda podem acessar o conteúdo. O preparo guiado recusa arquivos rastreados nessa pasta. No Git, usa a exclusão local quando necessário. Antes da inicialização do Git, cria um arquivo de exclusão na própria pasta.

Perfis e recibos também podem ficar em `~/.agentic-factory/`. O cliente do modelo gerencia o histórico de sessões. Fechar o painel preserva esses registros. Guarde as evidências de uma tarefa ativa e revise os dados retidos no fim do projeto. Esta edição não oferece política automática de retenção, cofre criptografado da aplicação ou isolamento entre usuários.

A entrada pode recusar textos com padrões conhecidos de credenciais. O filtro de exibição oculta alguns campos sensíveis, e-mails, caminhos locais e links privados. Nomes, decisões comerciais, documentos, segredos digitados e referências indiretas podem escapar ao filtro. Confira a origem, a saída gerada e o diff antes de publicar. As listas de variáveis permitidas restringem o ambiente dos processos filhos. Elas não isolam arquivos, scripts, extensões, hooks, rede ou controladores externos. Para código desconhecido, prefira uma conta isolada ou ambiente descartável.

## Revisão privada antes de distribuir

1. Monte uma pasta separada com os arquivos selecionados. Inspecione exemplos, imagens, autoria, versões, artefatos, adaptadores e configuração. Examine o histórico à parte antes de mudar a visibilidade.
2. Confira o público e os direitos de distribuição. A visibilidade pública por si só não concede uma licença. Mantenha o material de assinatura fora do código. Teste como outra pessoa, sem perfil anterior.
3. Confira cada provedor e permissão de controle de versão. Para vários usuários, avalie um [GitHub App](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/about-creating-github-apps) com acesso mínimo a repositórios selecionados. Mantenha credenciais de serviço fora dos clientes.
4. Se credenciais reais forem compartilhadas, interrompa a distribuição, revogue ou troque as credenciais no provedor e investigue as cópias e os registros. Corrigir um arquivo não recolhe cópias anteriores.

Relate exposição de dados ao mantenedor em privado com uma reprodução fictícia. Omita tokens, caminhos completos, endereços de sessão, dados pessoais e código de outros projetos.
