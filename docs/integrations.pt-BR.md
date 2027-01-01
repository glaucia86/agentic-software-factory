# Conexões e ferramentas opcionais · 0.4.1

[README](../README.pt-BR.md) · [English](integrations.md) · [Tratamento de dados](../SECURITY.pt-BR.md)

Um novo clone começa no modo **Somente nesta máquina**, sem modelo, servidor MCP ou permissão de entrega no GitHub. Configure apenas o necessário para o projeto. É possível testar uma ferramenta MCP local sem autorizar um modelo.

[Comandos](#comandos) · [MCP](#mcp) · [Provedores](#provedores) · [GitHub](#github) · [Solução de problemas](#solução-de-problemas)

## Comandos

Substitua os caminhos de exemplo. Use um clone de teste confiável, com pelo menos um commit e dados fictícios.

| Onde | O que usar |
| --- | --- |
| PowerShell ou Bash na pasta extraída da Factory | `node factory.mjs "/caminho/do/clone"` abre o projeto. `node factory.mjs --help` lista os comandos do motor. |
| Menu nativo do projeto | **K** abre Conexões e privacidade. **K → M** ou `/mcp` abre a lista de servidores. **Enter** volta ao menu anterior. |
| Terminal na raiz do clone desejado | `node "/caminho/factory.mjs" --connections` abre os ajustes diretamente. Troque a opção por `--studio` ou `--team` para [regras ou papéis](studio-desktop.md#atelie). Alterações exigem um terminal interativo. |
| Painel local, aba **Factory CLI** | `/conexoes` mostra os acessos. `/mcp` abre as ferramentas. `/kanban`, `/pipeline` e `/provas` acompanham a execução. Use o terminal da máquina para comandos de sistema. |

## MCP

**Experimente primeiro sem conexão.** Abra a [demonstração](../Demonstracao.html) baixada e selecione **PT**. Na aba **Factory CLI**, digite `/mcp`. Escolha **docs → docs.search**, informe `{"query":"demo"}` e selecione **Revisar envio → Enviar uma vez**. O resultado esperado é **Resultado simulado · Nenhum dado enviado**. Recarregue a página para reiniciar. Os servidores da demonstração são fictícios.

Para uma conexão real, abra o menu nativo do projeto. Escolha **um** dos transportes abaixo. Após a descoberta, todas as ferramentas começam bloqueadas. Só o CLI nativo pode adicionar servidores, conceder acesso a ferramentas ou reativar um servidor pausado.

### Docker

1. Use uma imagem confiável já instalada cujo comando padrão se comunique por MCP via entrada e saída padrão, com uma mensagem por linha. No terminal da máquina, rode `docker image ls --no-trunc` e copie o ID completo da imagem (`sha256:` seguido de 64 dígitos hexadecimais em minúsculas).
2. Escolha **K → M → A → D**. Informe um apelido curto e único, como `docs-local`, e depois o ID completo da imagem.
3. Confira a imagem e pressione **S** para descobrir as ferramentas. A Factory executa a imagem sem acesso à rede e sem montar o projeto. Ela não baixa imagens. Verifique se o catálogo mostra a ferramenta esperada.

### HTTPS

1. Em **K**, selecione um [provedor remoto de planejamento](#provedores) autorizado. Confira se **K → M** mostra **Lista do projeto**. A escolha da IA remota mantém pausados os servidores suspensos anteriormente.
2. Escolha **A → H**, informe um apelido como `docs-remote` e o endereço Streamable HTTP do servidor confiável. Substitua o exemplo `https://mcp.example.org/mcp`. Use um nome DNS sem credenciais, parâmetros de consulta ou fragmento.
3. Escolha **V** para um token bearer exclusivo ou **Enter** para um endereço público. Confira o destino e pressione **S**. Informe o token apenas quando o cofre do sistema solicitar. A descoberta envia ao servidor metadados do cliente e a credencial configurada.

### Autorizar e testar uma ferramenta

1. Em **K → M**, selecione o servidor pelo número se o catálogo ainda não estiver aberto. Escolha **A**, informe o número da ferramenta, confira o nome e os campos e pressione **S**. Uma marca de seleção indica a permissão. O próprio servidor declara se a operação é de leitura.
2. Escolha **E** e o número da ferramenta. Informe um objeto JSON com os campos exibidos. Use `{}` para uma chamada sem argumentos. O exemplo offline só serve para uma ferramenta que aceite o campo de texto `query`. Não inclua segredos nos argumentos.
3. Confira o destino e o JSON exato. Em até 60 segundos, pressione **S** para uma leitura declarada. Se a operação puder gravar dados, digite o nome completo da ferramenta para confirmar. Cada confirmação vale uma vez. Trate o texto recebido como dado não confiável.
4. Com um modelo selecionado, o menu interativo do projeto oferece **U** após uma leitura que retorna texto. Escolha **U** para compartilhar o texto uma vez com o modelo exibido na próxima consulta de planejamento da sessão. **Enter** dispensa o envio. A reserva expira após cinco minutos ou uma mudança na política. O painel e o comando avulso `--connections` não encaminham resultados. A execução AFK não chama MCP automaticamente.

| No menu do servidor | Efeito |
| --- | --- |
| **P → S** | Pausar ou retomar. Para reativar HTTPS, use o modo Lista do projeto. |
| **D → S** | Atualizar o catálogo. Revise as definições alteradas antes de autorizar novamente. |
| **X → número da ferramenta → S** | Revogar uma ferramenta. |
| **R → S** | Remover o servidor e as permissões. Confira se restou alguma entrada no cofre. |

## Provedores

Em **K**, escolha uma das opções abaixo. Confira o destino e o modelo e pressione **S** para salvar e selecionar. Informe chaves de API exclusivas apenas quando o sistema solicitar. Confira custos e retenção antes de enviar dados do projeto.

| Tecla | Configuração |
| --- | --- |
| **2** | Rode `codex login` em outro terminal com o CLI oficial do Codex. Pressione **V**, confira a conta, informe o ID exato do modelo e escolha **1** para planejamento ou **2** para planejamento e AFK. O Codex pode ler outros arquivos do projeto. |
| **3 / 4** | Escolha Anthropic Messages ou OpenCode Inference. Informe o ID do modelo e use uma chave de API exclusiva. As sessões interativas do Claude Code e do OpenCode ficam nos respectivos clientes. |
| **5 / 6** | Escolha uma API privada ou gratuita. Informe `https://host/v1/chat/completions` e o ID do modelo. Use **1** para o cofre do sistema ou **2** se o serviço aceitar chamadas sem chave. |
| **9** | Informe o ID da imagem Docker do llama.cpp já instalada e o caminho absoluto de um arquivo `.gguf` legível. A imagem precisa de `/bin/sh` e `/app/llama-cli`. |

Confira a linha **IA** em **K**. Só o Codex com permissão de AFK pode implementar. Na preparação guiada, **N** inspeciona o projeto, **G** autoriza o planejamento e **A** na revisão do plano autoriza escritas locais e testes. Pressione **Enter** nessa etapa para adiar.

Use **K → 8 → número do provedor → A** para selecionar ou **R** para revogar. Confirme com **S**. **K → 1 → S** suspende a IA remota e as ferramentas HTTPS. A entrega no GitHub continua independente.

## GitHub

1. No terminal da máquina, use `gh auth login --web --hostname github.com` e confira a conta com `gh auth status --hostname github.com`.
2. No menu nativo do projeto, escolha **K → 7 → V**. Confira a conta, o repositório de `origin` e a visibilidade. Escolha **1** para ir até o PR ou **2** para merge por regras e confirme com **S**. **K → 7 → R → S** remove o acesso de entrega.
3. A execução guiada permanece local. Para uma execução remota separada e autorizada, rode `node "/caminho/motor/fabrica.mjs" conferir 01` na raiz do clone. Confira a base e os testes obrigatórios do CI no plano salvo.
4. **Somente para iniciar uma execução real que pode enviar commits e abrir PRs**, use `node "/caminho/motor/fabrica.mjs" iniciar 01 --github dona/repositorio` com a sprint e o repositório autorizados. O destino desse exemplo é `sprint/01`. Valem as regras de CI, risco e revisão. A retomada mantém o destino original.

## Solução de problemas

| Sintoma | Próximo passo |
| --- | --- |
| HTTPS não aparece | Confira o modo local em **K**. Use Docker se o processamento remoto não estiver autorizado. |
| MCP indisponível | Confira o serviço Docker, o ID completo da imagem e o suporte a stdio ou o endereço HTTPS exato. O cliente recusa redirecionamentos. |
| Definição alterada ou prévia expirada | Atualize o catálogo, confira as permissões e gere uma nova prévia. |
| Resultado incerto após uma chamada | Confira o destino antes de repetir. Uma gravação pode já ter ocorrido. |
| Acesso ao Codex negado | Confira a conta ChatGPT, o modelo e o provedor oficial. Use um perfil do Codex sem servidores MCP ativos. Cadastre as ferramentas separadamente na Factory. |
| Cofre indisponível | Confira o DPAPI do usuário no Windows, o Keychain no macOS ou o Secret Service com `secret-tool` no Linux. Nunca coloque uma chave em um comando ou arquivo do projeto. |
| Falha ao verificar o GitHub | Confira a permissão de escrita e se os endereços de leitura e envio de `origin` apontam para o mesmo repositório GitHub autorizado. |

Mantenha os endereços do painel privados. Remover uma permissão local não invalida a chave externa. Revogue-a no provedor se necessário. Consulte o [guia de operação](operations.pt-BR.md) para retomar o trabalho.
