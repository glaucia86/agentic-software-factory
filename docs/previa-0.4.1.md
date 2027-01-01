# O que já dá para ver na 0.4.1

[English](preview-0.4.1.md) · **Português do Brasil**

**Prévia privada em validação.** O atalho instalado pela 0.4.0 acompanha as releases. Um commit nesta branch não troca a versão instalada. Para observar uma sprint já ativa, mantenha o processo original aberto e use o painel de leitura da versão em uso.

[Windows](#verificar-a-prévia-no-windows) · [Terminal](#terminal) · [Painel](#painel) · [Escopo e limites](#escopo-e-limites) · [Medições](#medições) · [Testes](#testes)

## Verificar a prévia no Windows

Os resultados abaixo correspondem a versões anteriores da branch. A edição bilíngue com seleção de shell e animações ainda precisa de uma rodada nativa no Windows.

O [GitHub Actions](https://github.com/glaucia86/agentic-software-factory/actions/runs/53006107107) aprovou os **14 testes de atalhos e do pacote portátil** no Windows Server 2025 com Node.js 24.24.0, sem pular nenhum. O Shell criou e releu o atalho `.lnk` em pastas temporárias. Os dois lançadores `.cmd` foram executados com entrada simulada. A instalação 0.4.0 permaneceu intacta.

1. Com Node.js 24+ e Git no PATH, extraia **Agentic-Software-Factory-Preview.zip** em uma pasta nova, fora dos seus projetos e da instalação atual.
2. Abra **Verificar Windows.cmd**. O teste chama o lançador em uma pasta temporária com espaços, acentos e caracteres especiais. Não selecione um projeto. As entradas do terminal são simuladas.
3. Confira as mensagens de cancelamento, exclusão local e pausa manual. A última confirmação esperada é **Lançador do Windows confirmado com entrada simulada**. Se a verificação parar, siga a mensagem da etapa e mantenha sua instalação atual.

O teste cria um repositório vazio, confirma que Enter preserva a pasta e só então usa **A** antes do primeiro commit. Depois de criar uma base local e uma SPEC fictícia, verifica se a pausa oculta a implementação e preserva o documento e o commit. A pasta temporária é removida ao final. O processo dispensa instalação, login e acesso a projetos reais.

Para abrir o menu de um clone de teste, arraste a pasta para **Agentic Software Factory.cmd** ou abra esse arquivo e escolha o clone. Não use uma sprint em andamento. A validação do teclado interativo, do seletor, dos atalhos da instalação e das notificações é separada. No Linux, `node verificar.mts` na pasta extraída testa a CLI diretamente e informa que o lançador do Windows continua pendente.

## Terminal

[English](operations.md#open-the-cli) · [Português](operations.pt-BR.md#terminal-na-prévia-041)

O lançador `node factory.mjs` permite escolher um shell disponível. Para iniciar diretamente, use `bash ./factory.sh` ou `.\factory.ps1`. As opções ficam no menu do projeto. A primeira abertura usa inglês. O painel possui um seletor independente.

![Ajustes de tema, fonte e shell na prévia interativa](cli-settings.png)

![O ícone da fábrica se ilumina no centro do terminal. O menu apresenta a preparação guiada e o relatório indica quais dados o Codex poderá receber.](cli-0.4.1.gif)

*Simulação local da abertura, do menu e da preparação com o projeto fictício Aurora. O exemplo usa a saída do renderizador do CLI em 100 colunas. As cores e a fonte variam conforme o terminal. A validação no Windows citada acima é anterior a estas mudanças visuais.*

A abertura com o Fábio entrando na fábrica dura cerca de 2,9 segundos em um terminal com espaço e cor de 24 bits. A alternativa compacta dura cerca de 1,35 segundo. **Espaço** pula a animação. `FACTORY_MOTION=0` também mantém o mascote parado. [Ver os eventos sem animação](cli-eventos.png).

**N** abre a preparação guiada. O cabeçalho mostra o projeto e a etapa. A pergunta e o alcance da autorização ficam visíveis enquanto você consulta os detalhes.

- **1** mostra o resumo ou os cartões. **2** abre as provas previstas, **3** mostra as skills e **4** abre os eventos da preparação. Use as setas horizontais para alternar abas e as verticais para mudar de página.
- **E** segue a sugestão do [Fábio](identidade.md#o-fábio-na-preparação-guiada). Com o CI a confirmar, por exemplo, ele abre as verificações propostas. Essa navegação usa dados locais. As teclas de autorização continuam as mesmas.
- **O** abre as opções do menu ou da preparação. **1** alterna a abertura, **2** mostra ou oculta o Fábio, **3** alterna seu movimento, **4** controla as dicas e **5** alterna a faixa de duas linhas. Use **6** para escolher o tema, **7** para os destaques, **8** para o shell e **9** para o idioma. **S** salva em `~/.agentic-factory/cli-visual.json` e **Enter** descarta o ajuste. O desenho do Fábio requer espaço no cabeçalho e suporte a cores. As teclas funcionam mesmo quando ele está oculto.
- **?** mostra ajuda. Para obter o registro contínuo da preparação, use `FACTORY_VIEW=log`.

| Onde você está | Como continuar | Como voltar |
| --- | --- | --- |
| Menu interativo | **N** prepara um projeto novo. **B** permite escolher outro projeto | Cancelar a seleção mantém o projeto atual |
| Preparação sem entrada | **C** permite escolher uma SPEC local. A cópia fica em `.factory/` | **Enter** antes da seleção volta ao menu |
| Documento identificado | **G** autoriza o planejamento com o modelo selecionado. Confira o aviso sobre o envio de dados | **Enter** volta sem iniciar o planejamento |
| Revisão de produto | Confira o rascunho e o SHA-256. Digite **PRD** para aprovar essa versão | **Enter** pausa para edição |
| Entrevista técnica | Responda uma pergunta por vez. Confira a recomendação e o motivo | **Enter** pausa a entrevista |
| Revisão técnica | Confira os contratos e provas da versão revisada. Digite **SPEC** para liberar as fatias | **Enter** pausa para edição |
| Kanban e provas | **A** autoriza a implementação em branches locais e os testes | **Enter** conserva o plano |
| Pausa após devolução do terminal | Consulte a causa e as opções daquela tela. **H** lê a passagem quando disponível | **Enter** volta ao menu interativo. Para sair pelo menu, pressione **S** e confirme com outro **S** |

### Retomar uma decisão de planejamento

- **Quer decidir depois?** Na revisão dos cartões, pressione **Enter**. Quando quiser voltar, use **N**. A Factory confere o plano salvo localmente e pede uma nova decisão. Não há outra chamada de planejamento ao Codex.
- **A pausa chegou enquanto você decidia?** Ao confirmar, o terminal e o painel mostram **Confirmação suspensa**. A pausa permanece no disco. Depois que a pausa terminar, pressione **D** e **N** no menu. A escolha anterior não fica na fila.
- **O plano foi trocado ou removido?** A escolha vale apenas para a versão conferida. Mesmo com a mesma SPEC e a mesma base, outro plano precisa de nova conferência. A tentativa rejeitada não gera um plano substituto.
- **Apareceu “Plano salvo para conferência”?** Os cartões continuam disponíveis. Use **G** no menu para consultá-los. Revise o escopo, o preparo e os comandos em `plano.json` e `implementation-slices.md`. A implementação automática com **A** fica indisponível para esse plano.

Essas regras se aplicam à preparação nativa antes da primeira execução. Uma sprint já iniciada segue as regras de retomada do seu controlador.

**G** permite enviar contexto, documentos e respostas ao provedor escolhido para planejar. Confira [as duas aprovações](fluxo-aprovacao.md) antes de começar. Para retomar uma revisão pendente, pressione **G**. A opção **A** para implementar só aparece quando o plano está pronto. Quando um controlador externo usa o teclado, valem as teclas dele.

### O que mudou desde a última visita?

Na **raiz do clone do projeto**, execute `node /caminho/factory.mjs --changes 01`. Use o lançador da prévia extraída e troque `01` pelo ID de uma sprint com execução local. O comando faz uma consulta em Bash ou PowerShell sem iniciar um modelo ou alterar a fila.

Na primeira visita, o resumo começa pelas decisões pendentes, depois mostra os resultados comprovados e a fila de trabalho. Uma prova local e uma integração verificada têm rótulos diferentes. O resultado exige um teste integrado aprovado na mesma versão. Na visita seguinte, você vê só os itens novos ou alterados. Se nada mudou, o CLI prioriza o cartão pausado ou ativo e, na ausência deles, a última entrega, mesmo quando as tarefas terminaram fora de ordem.

O lançador registra a visita por clone e sprint com hashes em `~/.agentic-factory/visits`. Trocar o idioma mantém a posição. Para uma mudança temporária, defina `FACTORY_LANG` como `en` ou `pt-BR`. Consultar `--help` preserva as novidades.

## Conexões e privacidade

Em um clone de confiança, pressione **K**. Confira o destino. **S** grava a permissão neste clone e seleciona o provedor. O planejamento ainda exige **G**. Em um script, o CLI apenas informa a seleção. Mudanças exigem um terminal interativo.

| Tecla | Configuração | Alcance |
| --- | --- | --- |
| **1** ou **9** | Suspenda a IA remota ou escolha a imagem Docker do llama.cpp já instalada pelo ID imutável `sha256:…` e um arquivo GGUF legível | Só planejamento. Requer Docker local e imagem com `/bin/sh` e `/app/llama-cli`. O contêiner funciona sem baixar imagem, acessar a rede ou montar o projeto. Uma falha mantém a nuvem desativada. |
| **2** | Use `codex login` no CLI oficial e **V** para conferir a conta. Informe o ID do modelo | Escolha planejamento ou planejamento e AFK. Uma mudança de conta exige nova validação. Um servidor MCP ativo informado pelo cliente impede essa conexão. |
| **3** ou **4** | Informe o modelo e a chave dedicada para Anthropic Messages ou OpenCode Inference | Planejamento pela API. As sessões interativas do Claude Code e OpenCode ficam nos próprios clientes. Esses adaptadores operam sem skills e ferramentas. |
| **5** ou **6** | Aprove uma API privada ou gratuita de Chat Completions em `https://host/v1/chat/completions` | Planejamento sem chave ou com chave protegida pelo sistema. Confira o serviço por trás do endereço, os custos e a retenção. Redirecionamentos são recusados. |
| **7** | Use `gh auth login --web --hostname github.com`. **V** consulta conta e repositório de origem. Escolha até o PR ou merge por regras | Permissão independente da IA. A partida remota também exige `--github dona/repositório`. Valem as regras de CI, risco e revisão humana. **R** desconecta. |
| **8** | Use ou revogue uma conexão autorizada | Revogar o provedor selecionado devolve a IA ao modo local. Reconfigurar o mesmo provedor substitui seu modelo e destino. |

O escudo do painel, a busca **Ctrl+K** e `/connections` abrem a revisão. Atualize para ver alterações do CLI. Uma confirmação antiga não sobrescreve uma escolha mais recente. A próxima operação exige a política atual. Consulte os [limites de privacidade](../SECURITY.pt-BR.md) antes de usar material próprio.

## Ferramentas MCP opcionais

1. No menu nativo do projeto, use **K → M** ou `/mcp`. **A** adiciona um servidor confiável. **D** recebe o ID completo (`sha256:…`) de uma imagem Docker instalada cuja entrada já fale MCP por stdio, um JSON por linha. Nenhuma imagem é baixada. **H** recebe uma URL HTTPS canônica de Streamable HTTP em um projeto com processamento remoto permitido. Selecione um modelo remoto para sair do modo local. **V** usa um token dedicado pelo cofre do sistema. Nunca inclua credenciais na URL.
2. **S** conecta só para descobrir ferramentas. Escolha o servidor pelo número. Confira o nome e os campos da ferramenta, depois use **A** e o número da ferramenta para autorizá-la. **D** atualiza o catálogo, **P** pausa ou retoma, **X** revoga uma ferramenta e **R** remove o servidor. Mudanças de definição exigem nova revisão. O modo local pausa MCPs remotos até uma reativação explícita.
3. Use **E** no menu do servidor ou `/mcp` no painel para revisar um objeto JSON. Use `{}` quando não houver argumentos. Cada chamada exige uma confirmação em até 60 segundos. Para uma possível escrita, digite o nome exato da ferramenta. Se o resultado for incerto, confira o destino antes de repetir. A prévia aceita campos nomeados no primeiro nível, confere tipos básicos e campos obrigatórios e mostra só texto. A validação cobre uma parte do JSON Schema.
4. Após uma leitura no menu interativo do projeto, **U** permite compartilhar o texto visível com o modelo selecionado na próxima consulta de planejamento do mesmo processo. Expira em cinco minutos ou com a mudança da política. Pressione Enter para manter o resultado fora do modelo. O comando avulso `--connections` e o painel não encaminham resultados ao modelo. O AFK não recebe permissões MCP automáticas.

Digite `/` para ver atalhos disponíveis no menu do projeto ou na aba **Factory CLI** do painel. No painel, use as setas e Enter, Tab para completar ou Esc para fechar. Experimente `/kanban`, `/proofs`, `/context` e `/fabio`. O `/fabio` nativo abre os ajustes de aparência quando disponíveis. No painel, alterna a visibilidade do mascote. A demonstração offline usa servidores fictícios.

## Painel

O número no topo indica, por prioridade, uma decisão da pessoa, tarefa bloqueada, pedidos de correção, pareceres recebidos ou progresso da sprint. Dois pareceres podem apontar o mesmo defeito. Um pedido de correção pode ser resolvido pela Factory sem intervenção humana.

**Kanban** acompanha a sprint. O painel consulta o servidor local a cada 1,8 s. Cada cartão aparece uma vez, na coluna da última leitura. Pendências de uma dependência mantêm o cartão no Backlog. Uma correção em curso o traz de volta para Em andamento. Concluídos distingue validação local de integração. A fila do motor determina o estado. Abrir um cartão exibe seus detalhes sem alterar a execução.

**Pipeline** mostra a etapa atual e os quatro pareceres em paralelo. Selecione uma etapa para consultar o código, as provas ou as revisões. **Automático** volta a acompanhar a execução. A etapa anterior tem contorno verde. O ícone preenchido indica confirmação registrada. **Visão geral** mantém o diagrama e o medidor de contexto.

Na [demonstração offline](../Demonstracao.html), pressione **Reproduzir** no Kanban ou no Pipeline para seguir da revisão até a próxima tarefa. A Visão geral reproduz também as cenas de handoff e preparação. No console, o Fábio anda e reage à tarefa em execução. O botão de chave de boca o oculta. Com movimento reduzido, os estados continuam sendo atualizados. Se a leitura falhar, o painel preserva os últimos dados e interrompe o movimento.

**Ctrl K** busca cartões e comandos. O ícone do terminal abre a navegação com `/ajuda`, `/kanban`, `/pipeline`, `/tarefa T07`, `/revisoes` e `/provas`. Arraste a divisória ou use as setas com a divisória em foco. Em telas largas, mova o painel para a direita. **Terminal do projeto** permite copiar o comando de PowerShell ou Bash para um terminal externo. O navegador não executa comandos do sistema, aprova planos ou integra alterações.

O menu ao lado do sol ou da lua oferece os modos claro, escuro, sistema e luz ambiente. A luz ambiente usa o relógio local, com o tema claro das 7h às 19h. Funciona sem acesso à localização ou a recursos externos. A demonstração foi verificada no Chromium em 18 cenas, seis larguras entre 320 e 1440 pixels e dois temas.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="preparo-escuro.png">
  <img src="preparo-claro.png" width="100%" alt="No exemplo do painel, a Factory identifica TypeScript e MCP e aguarda G no terminal para planejar.">
</picture>

[Ver em tema claro](preparo-claro.png) · [Ver em tema escuro](preparo-escuro.png) · [Exemplo de revisão em paralelo](painel-escuro.png)

O exemplo mostra a pergunta antes do planejamento. A tela acompanha o terminal em leitura. O painel indica o que foi identificado, o que precisa de confirmação e qual tecla usar. Ver uma pasta de testes só confirma a presença dela. O resultado dos testes depende da execução.

### Antes de implementar

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="cartoes-escuro.png">
  <img src="cartoes-claro.png" width="100%" alt="Dois cartões independentes tratam do catálogo via MCP e dos itens no carrinho. O terceiro depende dos dois e pede uma prova de reabertura e reversão.">
</picture>

[Ver em tema claro](cartoes-claro.png) · [Ver em tema escuro](cartoes-escuro.png)

As telas mostram um plano fictício aberto no Chromium com o código do ZIP da prévia. O planejador foi simulado. A área **Antes de implementar** aparece na preparação com **N** e acompanha o plano salvo. **Enter** permite adiar a decisão. Quando a confirmação é suspensa, o painel retira o atalho **A** e as sugestões do plano anterior.

- **Escopo.** Cada cartão mostra dependências declaradas, contagem de arquivos, provas previstas e quantos arquivos `AGENTS.md` e `AGENTS.override.md` existem da raiz às pastas dos alvos e do teste. A contagem usa metadados e elimina repetições. Links, falhas de leitura ou limites da inspeção geram “guias a confirmar”. A contagem não determina qual guia prevalece.
- **Prova sugerida.** Os sinais vêm do próprio cartão. RAG sugere verificar fontes e isolamento. MCP sugere simular o servidor, incluindo recusas e repetições. Para persistência, confirme a reabertura pela entrada pública. Um cartão de risco alto também pede uma prova de reversão. O roteiro fica em `operacao/harness.md` nos novos planos. Nenhuma dessas sugestões executa um teste.
- **Skills.** “Em disco” indica uma cópia encontrada. “Duplicada” sinaliza ambiguidade. “A confirmar” indica consulta incompleta. O registro do planejamento distingue solicitação de `to-tickets`, orientação interna e método sem registro. O foco sugerido por cartão não muda a política de revisão. Só um registro da solicitação não comprova uso efetivo.

### Quando a fila chega ao limite

No adaptador privado V5, o painel exige a fase de limite e a pausa confirmada. Ele conserva o cartão, interrompe as setas do fluxo e oferece os pareceres válidos, com pedidos de correção primeiro. Dois pedidos podem descrever o mesmo defeito. Sem parecer confirmado, o atalho leva às passagens. Uma nova leitura pode remover o alerta.

Uma rodada excepcional em andamento continua visível como tal. Se ela terminou no limite, **não repita a construção**. O terminal permite consultar a passagem e abrir o painel em leitura. A prévia portátil para testes de novos projetos exclui o adaptador privado.

### Como ler o cache

Em **Sessões do cartão**, 40 de 100 tokens de entrada lidos do cache representam 40%. Zero medido aparece como 0%. Ao fim do turno, leituras e gravações sem medição recebem indicações separadas. O adaptador usa a leitura informada pelo Codex e não deduz gravações por subtração. **Primeiro texto** mede o tempo até o primeiro trecho de texto recebido quando há transmissão incremental, sem gravar o trecho. A duração total inclui o uso de ferramentas. Esses tempos, sozinhos, não comprovam economia nem medem latência de rede. Não há chamadas extras para aquecer o cache.

## Escopo e limites

| Pedido | Na prévia | O que ainda exige validação ou implementação |
| --- | --- | --- |
| CLI e marca | Fábrica amarela em vidro grafite, abertura centralizada, menu persistente, abas de decisão e orientações do Fábio | Conferir a abertura pelo menu Iniciar, a fonte e o teclado em uma sessão interativa. Alguns controladores ainda imprimem a própria saída |
| Preparar projetos | A pasta `.factory/` tem exclusão local. O assistente protege conteúdo já rastreado e pode preparar uma pasta sem commit | O planejamento e a implementação exigem base Git válida. Uma exclusão não impede inclusão forçada |
| Da entrevista aos cartões | O fluxo reconhece `respostas-grill-me.md`, `PRD.md` e `spec.md`. Gera o plano, `implementation-slices.md`, `implementation.md`, cartões, provas e dependências | A qualidade das fatias geradas por um modelo precisa de avaliação em projetos reais |
| Contexto e regras | Mapeia stack, guias, indícios de CI e testes. Confere até 64 referências Markdown simples por guia local. Faz a contagem de guias por cartão e sugere provas para RAG, MCP, persistência e reversão | O mapa indica documentos ausentes ou não verificados. Não atesta a qualidade de todas as regras nem a correção do sistema |
| Skills | Distingue inventário local, sugestões por cartão e método solicitado. O planejamento solicita `to-tickets` se houver uma cópia habilitada inequívoca. Há instruções internas de reserva | Encontrar um arquivo não comprova que o agente o usou. A consulta é local e não instala nada. A seleção automática por stack e a comprovação de uso continuam pendentes |
| Kanban e entrega | Cartões acompanham os registros. O painel mostra revisões, diff, PR, CI, merge e próxima tarefa conforme os dados disponíveis | A entrega no GitHub depende de configuração e autorização. O preparo guiado usa o fluxo local |
| Decisão do plano | CLI e painel distinguem plano salvo, revisão, pausa manual e conferência obrigatória. A confirmação fica vinculada à versão do plano | A validação da pausa interativa no Windows ainda está pendente |
| Continuidade | Telemetria disponível orienta a passagem perto de 60% e a troca perto de 65%. A passagem temporária do motor nativo é retirada após confirmação de leitura | Uma sessão sem telemetria não ganha um percentual presumido. A abertura de outra sessão depende do adaptador |
| Verificação | Regressão, provas locais e revisão da candidata pelo SHA. O fluxo suporta até quatro revisores. O Doctor preserva pareceres válidos e limita as tentativas | Continua necessária evidência independente em cada projeto. Uma decisão de produto ou limite esgotado pode parar a fila |
| Paralelismo e múltiplos repositórios | A preparação mostra grupos de tarefas compatíveis. O motor admite até duas tarefas simultâneas com autorização e recursos separados | O mapa de vários repositórios não orquestra alterações e merges entre repositórios |
| Alertas | Acompanhamento local com som configurável e alertas do navegador quando permitidos | Validar entrega no Windows e em segundo plano. Não há garantia de aviso remoto no celular |
| Linguagens e provedores | TypeScript 7 com nomes em inglês nos módulos novos e testes com projetos de stacks diferentes. Codex como executor | Há JavaScript legado. Ainda faltam uma matriz maior de projetos reais e seleção de outros provedores |
| Dados e memória | O resumo de preparação omite o corpo dos guias e da SPEC. O painel mostra cache de entrada quando há medição. O ensaio local mede memória e latência do servidor | Faltam a análise prévia à abertura do repositório e medições de sessões de várias horas no Windows com navegador, agentes e builds |

Consulte o [guia de engenharia](engineering.pt-BR.md), os [limites de privacidade](../SECURITY.pt-BR.md) e o [fluxo de entrega](operations.pt-BR.md#uma-tarefa-de-ponta-a-ponta).

## Medições

### Servidor do painel

#### Windows Server 2025

No [ensaio do commit `7a4d749`](https://github.com/glaucia86/agentic-software-factory/actions/runs/53006107107/job/164124084749), as 34 respostas em 59,61 s trouxeram o estado esperado. O intervalo entre consultas foi de 1,8 s. A memória residente do servidor atingiu 72,43 MiB. A medição inclui a resposta HTTP local e a leitura do JSON. A renderização do navegador e o trabalho de agentes ficaram fora do ensaio.

| Cenário | Consultas | Mediana | Percentil 95 | Máximo |
| --- | ---: | ---: | ---: | ---: |
| Plano estável, sem diff | 20 | 4,59 ms | 7,00 ms | 7,02 ms |
| Estado atualizado, com diff | 14 | 201,04 ms | 244,97 ms | 244,97 ms |

Para repetir, use `npm run --silent measure -- 1` no Windows. A amostra curta serve para detectar falhas de leitura. Avaliar estabilidade durante horas exige um ensaio mais longo. [Resultados em JSON](medicao-painel-windows-0.4.1.json)

#### Linux

Em Linux com Node.js 24.22.3, o servidor da prévia extraída respondeu às **400 consultas** em 718,22 s. Todas trouxeram os três cartões, a versão e o evento esperados. O cliente fez uma consulta a cada 1,8 s e alternou os cenários a cada dez consultas. A cada leitura ativa, o servidor recebeu uma nova versão do estado e consultou o Git para exibir uma alteração local de duas linhas.

| Cenário | Consultas | Mediana | 95% das respostas em até | Máximo |
| --- | ---: | ---: | ---: | ---: |
| Plano estável, sem diff | 200 | 4,23 ms | 7,70 ms | 12,86 ms |
| Estado atualizado, com diff | 200 | 15,38 ms | 22,43 ms | 37,08 ms |

A memória residente (RSS) mediana do processo do servidor passou de **70,13 MiB** nas primeiras 100 consultas para **74,13 MiB** nas últimas 100. O pico observado foi 74,50 MiB. A mediana da memória usada no heap JavaScript passou de 14,39 para 14,43 MiB. O ensaio é curto para concluir se há crescimento contínuo.

Para reproduzir, use `npm run measure -- 12` na raiz do clone preparado. O argumento é a duração em minutos, com padrão de 15 e máximo de 1.440. O relógio cobre a solicitação HTTP local e a leitura do JSON. A medição exclui as duas consultas de aquecimento, a geração dos dados, a renderização no navegador e o tempo de agentes ou builds. A memória inclui o código que mede o servidor. O cliente roda em outro processo.

[Resultados em JSON](medicao-painel-linux-0.4.1.json) · [Código do ensaio](../tools/soak.mts)

### Abertura da CLI e do navegador

Ensaio local curto em Linux, Node.js 24.24.0 e Chromium 141 sem interface gráfica. O projeto de teste não executou agentes, builds ou CI. A abertura recebeu a pasta como argumento com animação e cores desativadas.

| Indicador | Resultado observado |
| --- | --- |
| Início até o menu, 5 aberturas | Mediana de 174 ms. Intervalo de 153 a 218 ms |
| CLI e servidor do painel, processos medidos separadamente | 51,7 MiB e 45,4 MiB de memória residente (RSS) |
| Navegador de teste, incluindo processos auxiliares | 185,5 MiB de memória proporcional (PSS) |
| Primeira tela do painel | 106 ms em uma abertura |
| Consulta local de estado, 30 amostras | Mediana de 1,35 ms |
| Espera sem mudança de estado por cerca de 12 s | 6 consultas e 0 redesenhos do conteúdo |

RSS e PSS medem coisas diferentes. Não some os valores. Uma sessão longa no Windows com Codex e builds em execução pode ter custos muito diferentes. Essas amostras não permitem concluir se vale migrar o motor para outra linguagem.

## Testes

Em 31/12/2026, cinco testes adicionais cobriram a reabertura do plano, uma pausa durante a decisão, a substituição e remoção do plano e comandos que exigem conferência. O ensaio com a prévia extraída do ZIP usou uma CLI em pseudoterminal Linux, um projeto sintético e o painel local no Chromium a 360, 768 e 1120 px. O mesmo painel acompanhou o ciclo de plano salvo, revisão, pausa, nova revisão e plano salvo. O atalho para implementar apareceu apenas durante a revisão. Em um segundo projeto sintético, o plano exigia preparo manual. O painel mostrou a orientação de conferência, a CLI recusou **A** e **G** permaneceu disponível para consulta. Nenhum agente real foi iniciado.

No commit `ac97016`, `npm test` aprovou **60 testes do pacote e 255 do motor em Linux**. O teste de atalho nativo depende do Shell do Windows. O build com TypeScript 7.1.2 e `npm run preview` passaram. O ZIP de 83 arquivos foi reproduzido byte a byte e os 114 itens do manifesto foram conferidos.

Na [primeira execução no Windows](https://github.com/glaucia86/agentic-software-factory/actions/runs/53005335321), quatro testes falharam. A pasta temporária tinha um nome curto no formato 8.3, e o Windows devolvia o caminho completo ao reler o atalho. O perfil temporário também parecia redirecionado ao Doctor. A [correção](https://github.com/glaucia86/agentic-software-factory/commit/7a4d7496311ef235fcc8725ea63dac93fee63255) resolve os caminhos do lançador, do ícone e da pasta temporária. Um teste de regressão usa dois nomes para a mesma pasta. A verificação de redirecionamento do Doctor continua ativa.

Para testar uma pasta sem Git, use um diretório temporário sem `.git` nos diretórios ancestrais. Até um marcador vazio criado por um ambiente isolado impede o preparo nesse cenário. O Doctor preserva a pasta quando não consegue confirmar a origem.

Os ensaios anteriores no Chromium verificaram as 13 cenas da demonstração e os fluxos de painel descritos a seguir.

O ensaio do ZIP extraído usou um plano sintético de três cartões, uma única chamada ao planejador simulado e o painel local no Chromium 141. Dez larguras entre 320 e 1440 px nos dois temas passaram sem transbordamento horizontal na preparação. Depois de guardar e reabrir o plano, uma pausa simulada retirou a confirmação. Em ensaio separado com o leitor privado e dados sintéticos, o atalho para pareceres e os diagramas de fluxo e entrega foram verificados em 360, 768 e 1280 px.

- [Sessão interativa em terminal de teste](../testes/terminal_session.py) cobre teclado, troca de projeto, saída e cancelamento sem iniciar trabalho.
- [Preparação e stacks](../testes/stacks.test.mjs) cobre seleção da entrada, cartões, contexto, skills e a separação entre planejamento e execução.
- [Experiência do terminal](../testes/experiencia.test.mjs) cobre abertura, alinhamento e adaptação de largura.

Um ensaio separado conectou a CLI ao Chromium em dez larguras de 320 a 1380 px, nos temas claro e escuro. O terminal e o painel exibiram a mesma decisão, sem mostrar os textos privados de teste. A tecla inválida manteve a pergunta aberta e Enter cancelou antes do Codex. Esse ensaio usou entradas sintéticas e nenhum repositório de produto.
