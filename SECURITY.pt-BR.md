# Como a prévia privada trata seus dados

[English](SECURITY.md) · **Português do Brasil**

Use um clone descartável de procedência conhecida com dados fictícios. Mantenha privados o repositório e seu histórico. Para testar a aplicação em outro computador, use a prévia portátil. O arquivo de código-fonte contém componentes específicos da instalação pessoal.

## O que cada ação pode acessar

| Ação | Dados envolvidos | Comportamento padrão |
| --- | --- | --- |
| Abrir a prévia portátil | Pasta selecionada, estado do Git e perfil local | Abre o seletor de projeto. Pode encontrar um perfil existente para o mesmo clone. Dispensa o atualizador e o login no GitHub. |
| Abrir a instalação permanente | Metadados da versão, IDs do repositório e do proprietário, conta ativa do GitHub CLI | Pode consultar o canal privado de versões. A publicação de mudanças do projeto tem autorização separada. |
| Anexar documento | Markdown local | C copia o conteúdo para a área privada do clone. Guarde o original. Se ele estiver na raiz ou em docs/, permanece fora da exclusão local. |
| Gerar plano | Documento, contexto, instruções, skills habilitadas e arquivos que o agente consultar | G permite ao Codex processar o material. O atalho A também pode autorizar o planejamento. Mesmo na leitura, a inferência pode enviar dados ao provedor. |
| Implementar | Código, comandos, testes, resultados, worktrees, decisões e pareceres | A executa trabalho local a partir da base informada. Código e dependências do projeto podem usar as permissões da sua conta no sistema. |
| Acompanhar | Eventos, títulos, caminhos, diffs, resumos de erros e progresso | O servidor local usa a interface de loopback e exige o identificador da sessão. Mantenha privados links, gravações e capturas. Quem tem acesso à área de trabalho pode ver o painel. |
| Receber alertas | Destino opcional, tópico, ID da tarefa, estado e uma orientação predefinida | O aviso do navegador tem texto genérico. Confira as permissões do navegador e o acesso à máquina. Só configure um destino privado se precisar dele. |
| Entregar no GitHub | Repositório, branch, commits e metadados, PR e evidências do CI | O preparo guiado usa uma branch local. A entrega remota nativa exige iniciar com `--github owner/repository`. Um controlador externo já instalado mantém sua política. |

## Identidade de quem executa

- Entre nas contas pelos clientes oficiais do dispositivo. Evite colar credenciais na Factory, em cartões, prompts, issues ou arquivos do repositório.
- Confira a conta ativa com `gh auth status --hostname github.com`, sem exibir tokens. Variáveis de ambiente podem selecionar outra identidade. O transporte Git, o e-mail de autoria, o GitHub CLI, o Codex e a assinatura de versões têm identidades próprias. Use um e-mail privado quando necessário.
- Em novas execuções remotas nativas, o checkpoint registra uma impressão SHA-256 do ID da conta, ID do repositório, destino canônico e visibilidade. Esse metadado é pseudônimo. Antes de push, criação ou edição de PR e merge, o adaptador confere o contexto e o acesso de escrita. A conferência não atesta qual chave SSH ou gerenciador de credenciais o Git usará. O serviço ainda pode mudar entre a conferência e a ação. Execuções antigas sem esse vínculo devem continuar no motor original.
- Prefira o armazenamento de credenciais do sistema. Confira o [login do GitHub CLI](https://cli.github.com/manual/gh_auth_login), a [precedência das variáveis de ambiente](https://cli.github.com/manual/gh_help_environment) e as [opções do Codex](https://developers.openai.com/codex/auth). Conheça as políticas do provedor antes de usar código privado.
- O digest da atualização verifica a integridade do arquivo. Nomes privados, IDs, código de controladores e decisões podem identificar pessoas e projetos. O exportador portátil exclui o atualizador e o adaptador privados. Deixe chaves de assinatura, perfis locais e decisões anteriores fora das versões distribuídas.

## O que fica salvo

A pasta `.factory/` guarda documentos, provas, registros, decisões pendentes e cópias de trabalho. A exclusão local evita inclusão rotineira pelo Git. Inclusão forçada, backups, sincronização e outros processos do mesmo usuário ainda podem acessar o conteúdo. O preparo guiado recusa arquivos rastreados nessa pasta. No Git, usa a exclusão local quando necessário. Antes da inicialização do Git, cria um arquivo de exclusão na própria pasta.

Perfis e recibos também podem ficar em `~/.agentic-factory/`. O cliente do modelo gerencia o histórico de sessões. Fechar o painel preserva esses registros. Guarde as evidências de uma tarefa ativa e revise os dados retidos no fim do projeto. Esta edição não oferece política automática de retenção, cofre criptografado da aplicação ou isolamento entre usuários.

A entrada pode recusar textos com padrões conhecidos de credenciais. O filtro de exibição oculta alguns campos sensíveis, e-mails, caminhos locais e links privados. Nomes, decisões comerciais, documentos, segredos digitados e referências indiretas podem escapar ao filtro. Confira a origem, a saída gerada e o diff antes de publicar. As listas de variáveis permitidas restringem o ambiente dos processos filhos. Elas não isolam arquivos, scripts, extensões, hooks, rede ou controladores externos. Para código desconhecido, prefira uma conta isolada ou ambiente descartável.

## Revisão privada antes de distribuir

1. Monte uma pasta separada com os arquivos selecionados. Inspecione exemplos, imagens, autoria, versões, artefatos, adaptadores e configuração. Examine o histórico à parte antes de mudar a visibilidade.
2. Defina licença, direitos de redistribuição e canal de entrega. Mantenha o material de assinatura fora do código. Teste como outra pessoa, sem perfil anterior.
3. Confira cada provedor e permissão de controle de versão. Para vários usuários, avalie um [GitHub App](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/about-creating-github-apps) com acesso mínimo a repositórios selecionados. Mantenha credenciais de serviço fora dos clientes.
4. Se credenciais reais forem compartilhadas, interrompa a distribuição, revogue ou troque as credenciais no provedor e investigue as cópias e os registros. Corrigir um arquivo não recolhe cópias anteriores.

Relate exposição de dados ao mantenedor em privado com uma reprodução fictícia. Omita tokens, caminhos completos, endereços de sessão, dados pessoais e código de outros projetos.
