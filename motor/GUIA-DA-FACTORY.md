# Agentic Software Factory 0.5.0

Veja no README como separar critérios locais das validações de integração, reproduzir uma reprovação antes de corrigir e consultar uma decisão pendente com H.
## Como transformar uma decisão em uma entrega verificável

A Factory coordena os processos no computador. O Codex interpreta o pedido, escreve em worktrees e propõe pareceres. O motor Node confere o Git, executa as provas do plano, registra os resultados e decide o que está autorizado. O processo que começa com **A** precisa continuar aberto.

### Supervisionar uma execução já iniciada

Se uma versão anterior ainda estiver supervisionando a fila, mantenha o terminal original aberto. No menu da nova versão, **P** abre uma leitura independente. O painel adicional mostra a fila e os registros de execução. Os detalhes das decisões e os alertas do Doctor pertencem à supervisão original.

A barra superior acompanha a tarefa em foco. O painel consulta os registros a cada 1,8 segundo no servidor local ou 2 segundos no HTML portátil. O navegador pode espaçar as consultas em segundo plano. Uma mudança muito breve pode ocorrer entre leituras. Na V5, o movimento indica uma etapa ativa com reservas coerentes e sinal recente. Ele para quando a leitura falha, a atividade deixa de ser confirmada ou a tarefa inspecionada é histórica.

Os horários do sinal e da medição de contexto têm significados diferentes. O controlador pode estar ativo há vários minutos sem publicar um novo percentual. O painel mantém a última medição com seu horário e limpa o valor ao detectar uma nova sessão. O campo Auto destaca o maior percentual entre sessões ativas. Uma medição antiga de outro agente permanece disponível para consulta.

Na retomada de uma revisão parcial, os pareceres confirmados da mesma versão continuam visíveis. Um único revisor em análise produz uma única conexão animada no diagrama de revisores. Um pedido de correção continua visível até a consolidação. Quando uma nova implementação começa, o contador da rodada nova pode mostrar 0/4. Os pareceres de outra candidata não valem como aprovação da nova versão.

O pedido de merge e o commit integrado são eventos distintos. A integração precede os testes pós-merge. Na fila V5, a qualificação física da T21 e o aceite humano da T22 mantêm suas regras originais. Nenhuma interação no diagrama envia comandos ao executor.

**Três formas de começar**

| O que você tem | O que selecionar no Doctor | O que acontece com A |
| --- | --- | --- |
| Uma fila em curso, como a Sprint 06 | Raiz do clone principal | Confere reservas, abre o painel e respeita o controlador da fila. |
| Um projeto novo, com entrevista, PRD ou SPEC | Raiz do clone Git de confiança, com branch, pelo menos um commit, identidade Git e Codex autenticado | Completa as etapas que faltam e tenta implementar localmente. |
| Vários repositórios | Pasta de coordenação com o manifesto deste guia | Salva a ordem proposta na pasta de coordenação e abre o mapa de leitura. Nenhum executor é disparado. |

**Um acionamento por sessão**

Mantenha a janela do Doctor aberta. Um supervisor por clone acompanha o executor. O painel informa a causa, o prazo da próxima tentativa e o consumo do orçamento da tarefa. Use **F** para conferir a estrutura e **I** para ler os recibos. Um executor que já estava ativo permanece sob a supervisão original.

Ao receber uma SPEC, a Factory prepara a área privada, registra as dependências, deriva cartões em tickets e reúne as orientações em operacao. O executor grava evidências em execucao. O catálogo e a matriz de validação pertencem a cada sprint. Uma fila anterior não é migrada automaticamente. O README descreve os perfis por tecnologia e as condições de recuperação.

**Retomada de várias leituras**

Abra **Instalar.cmd** para manter o mesmo atalho de um projeto para outro. Os arquivos do projeto e os perfis anteriores permanecem onde estão. Em uma triagem de leitura, o Doctor verifica se todos os pendentes falharam na confirmação da passagem e se cada parecer salvo pertence à mesma versão. O painel mostra quantos pareceres foram preservados e quantos novos foram registrados. Se houver outra causa, consulte o terminal. Para o contrato do motor nativo e de executores com papéis próprios, consulte o README.

**Retomada de uma revisão V5 interrompida**

Se o menu mostrar `RETOMAR_V5`, a última passagem da coordenação registra uma pausa solicitada. A instrução sobre quatro revisões descreve o lote original. Confira os resultados e o nome do revisor pendente no terminal. **A** encerra a pausa exibida e pede à V5.2.3 para continuar o lote, se o status nativo também permitir. **Enter** sai sem iniciar o executor. Uma alteração no checkpoint invalida a escolha. O Doctor mantém qualquer arquivo `PAUSAR`, respeita reservas de outras sessões e interrompe a supervisão automática diante de outra pausa solicitada.

A retomada fica registrada como `RETOMADA_SOLICITADA` na memória do clone. O Doctor não confirma a leitura em nome do revisor. Um parecer `CORRIGIR` continua sendo uma pendência. A V5 mantém a autoridade sobre as próximas revisões, os PRs e a integração. O aceite final depende de uma pessoa.

Quando a coordenação registra exclusivamente uma leitura sem confirmação e a candidata, o lote, o Git e os três pareceres conferem, o menu exibe `RELEITURA_V5`. **A** solicita uma única retomada desse checkpoint. O Doctor confere o status original da V5.2.3, preserva o estado e guarda apenas caches que reconhece. O revisor ainda precisa confirmar a leitura. Pedidos de correção continuam valendo. Com `DECISAO_V5`, use **H** para ler o próximo passo no terminal. Para manter a pausa, pressione **Enter**.

### Quando falta um parecer após a releitura

Em uma pausa de triagem com evidências suficientes, `RECIBO_REVISAO` seleciona somente os revisores ausentes. A nova tentativa entra no orçamento do cartão. O painel distingue a solicitação, a análise em curso e o registro do parecer. Um novo commit exige novas provas. Uma revisão concluída com pedidos de correção devolve o trabalho à coordenação.

Na V5, A autoriza a adaptação em uma cópia temporária do controlador identificado. Consulte [a recuperação e o contrato de integração](README.md) para os limites da estratégia e o protocolo dos executores externos. O perfil privado é a única fonte de comandos. A leitura em P continua independente da supervisão.

### 1. Da entrevista ao plano

Conduza a entrevista antes da partida. Registre objetivos, decisões, limites, critérios de sucesso e questões em aberto em `respostas-grill-me.md`. Não inclua credenciais ou dados de clientes. O conteúdo necessário é enviado ao Codex configurado. O modo de leitura limita a escrita do agente. Ele usa o provedor de modelo da sua sessão.

O Doctor procura documentos na raiz, em `docs/` e em `.factory/`. Entre etapas diferentes, prioriza a mais avançada. Duas cópias da mesma etapa exigem a escolha de uma origem. Confira o caminho que aparece acima da opção A. O fluxo automático é para a primeira sprint em um clone livre, sem perfil ou fila anterior. Aceita uma entrada de 21 a 72 mil caracteres e documentos de entrada novos ainda sem commit. Outras alterações precisam ser reconciliadas.

| Entrada escolhida | Trabalho antes do primeiro autor | Capacidade solicitada, se habilitada |
| --- | --- | --- |
| respostas-grill-me.md | Consolidar o problema, usuários, resultados, limites e decisões no PRD | write-a-prd ou to-prd |
| PRD.md | Especificar comportamentos, restrições, critérios identificados, falhas e reversão | to-spec |
| spec.md | Cortar por comportamento observável, estimar conflitos e propor testes | to-tickets |
| Tarefa liberada | Escrever primeiro um teste que falha na base e depois implementar | tdd |
| Troca de sessão | Retomar somente o papel e a tarefa pendentes | handoff, quando disponível, com recibo controlado pelo motor |

Quando a próxima etapa pede uma decisão de negócio, complete a origem e volte ao Doctor. Os documentos formam um conjunto publicado localmente quando o plano passa pela validação estrutural. Um corte durante o planejamento pode exigir uma entrada menor. O mecanismo de retomada de autores e revisores é separado.

O conjunto fica em `.factory/sprint-01/`. Somente os documentos da etapa de entrada em diante são materializados. Os originais permanecem onde estavam.

| Arquivo | Uso |
| --- | --- |
| PRD.md e spec.md | Produto e contrato de comportamento. Uma SPEC já fornecida dispensa regenerar o PRD. |
| implementation-slices.md | Uma seção por tarefa, referência, antes e depois, escopo, risco, arquivos, testes, provas, reversão e ondas. |
| implementation.md | Cópia inicial para compatibilidade. |
| dependencias.json | Dependências, recursos, arquivos e ordem de execução calculada antes da escrita. |
| plano.json | Contrato que o executor valida e lê. O Markdown é uma visão desse contrato. |
| origem.json e contexto.json | Base e hashes dos documentos, sinais de tecnologia e capacidades solicitadas no planejamento. |
| execucao/ | Estado, eventos, passagens, provas e resultados. |

A partida automática aceita comandos locais reconhecidos e exige o caminho explícito do teste novo. Um plano que requeira instalação, preparo especial, um ambiente interativo ou comandos fora da política pede conferência. Os próprios testes do projeto podem executar código, acessar arquivos e usar rede. Só use clones e scripts de confiança. O produto é independente do Lubbli, mas uma pilha desconhecida ainda precisa de um contrato de build e testes. O README descreve perfis e a importação de um plano revisado. Não insira comandos de produção em documentos da entrevista.

### 2. Onde concentrar a verificação

Defina como observar cada requisito durante a SPEC. Na decomposição, inclua um caso de sucesso e uma contraprova relevante. Ao provar, exercite o caminho público. Na revisão, peça a uma sessão independente que tente refutar a conclusão. Essa distribuição aproveita a abordagem de verificação do pstack.

**Exemplo de uma loja**

| Fatia | Prova observável | Dependência |
| --- | --- | --- |
| T01. Desconto por quantidade | Quatro itens recebem desconto. Dois mantêm o preço. | Nenhuma |
| T02. Frete pelo subtotal | Abaixo do limite há cobrança. No limite, frete grátis. | Nenhuma se a regra usar o subtotal bruto e o contrato já existir |
| T03. Total do pedido | O resumo combina os valores e o total do pedido confere. | T01 e T02 |

Se a regra de frete usar o subtotal com desconto, T02 precisa do contrato da T01. A decisão entra na especificação. A ordem muda antes de abrir os worktrees. A primeira dupla só avança em paralelo quando o plano o permite, não há risco alto e a lista de recursos e de arquivos é compatível. Porta, banco, dispositivo e cache gravável também contam. Uma lista vazia declara independência e um campo ausente mantém a execução conservadora. O executor revalida a prévia sobre a nova base, em ordem.

Em uma aplicação interativa, configure início, prontidão, interação com dados sintéticos, resultado esperado, evidências e encerramento. Para uma biblioteca, a chamada pública e os testes podem bastar. Uma resposta do modelo não substitui o resultado do comando. Um teste unitário não prova um fluxo físico. Se o ambiente não oferecer a prova exigida, registre a pendência.

### 3. O que veio do workbook

Leitura de referência de Shubh Jain, *Como construir uma fábrica de software com agents de IA*, edição 2027, PDF fornecido de 17 páginas. A tabela distingue recursos implementados, configurações opcionais e limites da versão.

| Páginas | Aplicação na ferramenta | O que observar |
| --- | --- | --- |
| 1 a 5 | Isolar, construir, provar e entregar. O diagrama explicita a revisão como ponto de retorno. | Confira o que mudou, a versão e as evidências antes de contar uma entrega. |
| 6 e 7 | Regras curtas do repositório e cópia por tarefa. | Deixe decisões estáveis em AGENTS.md. Não replique a árvore inteira de instruções em cada prompt. |
| 8 e 9 | Pedido com fronteira clara e o mesmo teste antes e depois da correção. | A falha inicial precisa ter a causa esperada. Falta de dependência não vale como RED. |
| 10 e 11 | Até três rodadas, limite por causa repetida, revisão independente e resumo da candidata. | Sessões são separadas. Um segundo modelo precisa ser configurado em modeloRevisor quando desejado. |
| 12 | Risco calculado sobre o diff e aprovação por política. | Comece em modo local. Para GitHub, registre responsáveis e checks obrigatórios. |
| 13 | Smoke após integração e evidência de reversão Git. | Telemetria de produção, liberação gradual e rollback de negócio continuam fora da 0.5.0. |
| 14 a 16 | Adaptadores, placar, limites de tentativas e separação de responsabilidades. | Meça tempo até aceite, taxa de entrega e intervenções. O placar nativo usa retomadas como aproximação. Custos e regressões de produção dependem de outras fontes. |
| 17 | Laboratório com loja isolada e comparação antes da adoção. | Valide o processo numa amostra conhecida antes de ampliar permissões. |

### 4. Memória, contexto e tempo de resposta

O estado do processo fica em arquivos por sprint. Git conserva as versões. Os revisores recebem a tarefa, provas e referências do mesmo SHA. Preserve decisões duráveis do produto em documentos e decisões de arquitetura do repositório. Guarde referências para artefatos grandes. Uma pasta ignorada pelo Git não equivale a um backup.

- Com telemetria disponível, o motor registra checkpoint a 50%, pede a conclusão ou transferência a 60% e solicita interrupção ao observar 65%. São limites operacionais escolhidos para esta Factory. Uma amostra pode chegar após o limite. Sem telemetria ele evita reutilizar o turno indefinidamente.
- Quando um autor ou revisor precisa continuar uma etapa inacabada, o motor registra uma passagem por cartão e papel em `execucao/T01/implementador/handoff.md`, por exemplo. Ela aponta para a fase, base, inventário, provas e próxima ação. Uma nova conversa é aberta pelo protocolo do Codex. Um turno de leitura devolve o identificador. Só depois da conferência e do registro a cópia temporária é retirada. O recibo confirma a leitura, sem garantir a interpretação. Uma divergência preserva a passagem.
- A pausa geral mantém `.factory/handoff.md` e o histórico da sprint em `execucao/HANDOFF-SESSION.md`. A integração opcional para /new manual aparece no README. O AFK usa thread/start. Dois revisores não disputam o mesmo arquivo.
- O motor mantém as instruções comuns antes dos dados variáveis. Se o servidor informar, os eventos incluem tokens de entrada em cache e milissegundos do turno. O painel apresenta os valores disponíveis. Ausência de medição não significa zero. O fornecedor controla a reutilização. Não há garantia de economia.
- Para medir latência, separe o tempo de modelo do tempo de ferramentas e CI. Compare a mediana e o percentil 95 por tipo de tarefa com o mesmo conjunto de testes. Não misture uma tarefa de CSS com um build Android. A ferramenta não estima preço nem promete redução de tempo.

### 5. Escolha das skills

**E** mostra as ferramentas e algumas recomendações baseadas nos manifestos locais. A busca cobre a raiz e pastas comuns. É possível consultar find-skills usando o domínio e o tipo de teste sugeridos. O catálogo externo serve para descobrir opções. Uma descrição não comprova compatibilidade com seu repositório.

O planejamento solicita o identificador exato quando encontra uma opção unívoca e ativa no catálogo do Codex. Sem ela usa as instruções internas. O escritor solicita tdd. A revisão por papel usa code-review, code-review-and-quality, clean-code e ponytail. O caminho local pode seguir com instruções internas e registrar a ausência. O caminho de GitHub exige as quatro capacidades de revisão. A verificação e a segurança têm papéis independentes. A ferramenta não baixa nem habilita pacotes por conta própria.

Para compartilhar entre worktrees, use o escopo pessoal para guias auditados de uso geral. Para regras do produto, versione a pasta completa do guia no repositório antes da próxima sprint. Registre origem e revisão em um documento da equipe. Uma cópia ignorada pela branch principal não aparece automaticamente em um novo worktree. Não altere a configuração de uma revisão em curso.

### 6. Vários repositórios

Crie uma pasta de coordenação separada, com cada clone em uma subpasta direta e o arquivo `factory.workspace.json` ao lado deles. Há um exemplo pronto na pasta exemplo. O manifesto usa IDs lógicos. Escreva o nome da pasta local em pasta, os IDs pré-requisitos em depende e os nomes dos recursos graváveis em recursos.

1. Selecione a pasta de coordenação e pressione A. O mapa recusa IDs ambíguos, ciclos, saídas da pasta e dois worktrees do mesmo clone.
2. A primeira leitura salva uma fotografia em `.factory/coord-<identificador>.json` na pasta de coordenação. O painel atualiza branch, HEAD e estado Git aproximadamente a cada 12 segundos enquanto consultado. A ordem vem do manifesto. Mudar o manifesto exige reabrir o painel.
3. Faça uma mudança de contrato primeiro de forma compatível. Atualize os consumidores, prove a combinação dos SHAs e retire a versão anterior em uma entrega posterior. Cada PR requer CI e autorização do repositório correspondente.

A versão 0.5.0 não faz commits ou merges coordenados em vários repositórios. O passo seguinte é vincular cada dependência a uma versão de contrato, a uma prova de compatibilidade entre os consumidores e a um procedimento de compensação em caso de entrega parcial.

### 7. Critérios para autonomia

O Doctor separa incidentes recuperáveis de decisões humanas. Sucesso de uma correção exige nova verificação. A tentativa fica registrada antes da ação. Se a causa esgotar o orçamento ou o estado mudar, ele para e preserva o diagnóstico. No perfil genérico, autorize preparo automático apenas no perfil privado com prepare.automatic igual a true, prepare.onExit com códigos positivos específicos e prepare.argv revisado. A verificação original precisa passar depois.

Uma reserva concede apenas observação a quem chega depois. Não há tomada automática de uma execução já existente quando ela termina. Se a janela de supervisão for fechada ou o computador desligar, não há serviço permanente em segundo plano. Uma nova execução começa reconciliando o que ficou salvo.

Na V5, um pedido real de correção continua no lote. O Doctor só pode devolver uma revisão incompleta quando há evidência de condição recuperável. O controlador autorizado mantém as próprias regras da sprint, inclusive os casos físicos e o aceite final. Na fila nativa, um PR autorizado para a branch da sprint exige prova, revisão independente, política de risco, checks e confirmação dos SHAs. Deploy de produção fica separado.

### Leituras para evoluir a Factory

- [Visão geral do harness](https://harness-guide.com/guide/what-is-harness/) e capítulos de memória, ferramentas, permissões, contexto, recuperação, orquestração, avaliações e tarefas longas.
- [Agentes de longa duração](https://claude.com/resources/articles/building-always-on-agents) para raciocinar sobre deduplicação e persistência.
- [Verificação do pstack](https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md) para desenhar provas executáveis.
- [Catálogo de capacidades](https://skills.sh/vercel-labs/skills/find-skills), [habilidades de Matt Pocock](https://github.com/mattpocock/skills), [App Server](https://developers.openai.com/codex/app-server/) e [cache de prompts](https://developers.openai.com/api/docs/guides/prompt-caching/).
