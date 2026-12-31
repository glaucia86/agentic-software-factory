# Agentic Software Factory 0.4.1

## Comece pelo atalho

No Windows, extraia a pasta inteira fora dos repositórios e abra **Instalar.cmd** uma vez. O instalador usa Node.js 24 ou superior com SQLite e Git. Ele grava o aplicativo no perfil do usuário e tenta criar o atalho **Agentic Factory** no menu Iniciar e na Área de Trabalho. Se encontrar um arquivo diferente com o mesmo nome, mantém o arquivo e informa o caminho alternativo.

O instalador termina sem selecionar projeto, chamar o Codex ou iniciar a fila. O atalho consulta o canal antes de abrir o seletor de projeto. Na instalação pelo repositório, o atalho principal consulta GitHub Releases e preserva canais personalizados. O [guia de operação](OPERACAO.md) explica como configurar uma fonte sincronizada ou HTTPS e como voltar à versão anterior.

**Se uma sprint estiver em andamento**, mantenha o terminal que iniciou a execução aberto. Use **P** apenas para acompanhar uma sprint existente. A sessão original continua com o motor de origem. O novo atalho não assume a supervisão daquela sessão.

**Para um projeto livre**, escolha a raiz do clone principal pelo atalho. Consulte o diagnóstico. Se estiver de acordo, pressione **A** uma vez. O painel e as notificações locais acompanham a sessão. A [visão técnica e de produto](GUIA-DA-FACTORY.md) detalha o fluxo e a coordenação de vários repositórios.

## Decisão de produto e supervisão

Na V5, **H** consulta a passagem no menu e também no aviso **Painel aberto** depois que o controlador devolve o terminal. A opção relê o arquivo privado, valida a chave, o digest e o fim do histórico. Uma frase repetida é exibida uma vez. O HTML mostra somente o resumo e as evidências já filtradas. O botão **Ver orientação** ou **H** no navegador abre esses dados. Não há resposta ou autorização pelo navegador. Se aparecer **Leitura interrompida**, trate os dados como históricos. Com o terminal encerrado, reabra o Doctor e use **P** para observar.

**PRODUTO_V5** indica uma decisão da coordenação. Em construção sem candidata o painel mostra **Sem lote**. Os pareceres da versão anterior continuam no histórico. **A** não concede exceções. Use a opção de diagnóstico **X** no menu inicial somente se quiser avaliar a exceção. Digitar X ainda deixa a fila parada. A confirmação escrita completa que o terminal solicitar é que registra a decisão e inicia o AFK. Enter cancela.

### Compatibilidade com a Sprint 06

O adaptador conserva a passagem histórica de construção da T06. Uma decisão já utilizada não pode ser repetida. Confira a base e o HEAD anterior, os achados de código e verificação e a descrição antes de decidir. V03 exige reproduzir as duas falhas no Voltar antes da correção. V13 exige contraprova e prova de reversão. Não se herda aprovação da versão anterior. São exigidas as revisões do novo commit e a política de CI vigente.

A ficha em `compat/pedido-s06.json` descreve o pedido conhecido. **Não é uma autorização**. Esta opção requer o perfil V5.2.3 já vinculado no Windows, reserva livre, fila física sem bloqueio, SHA do controlador, passagem, status nativo, branch, versão anterior e trabalho limpo compatíveis. O Doctor guarda um recibo exclusivo por clone, cartão e rodada e uma cópia privada do estado em `~/.agentic-factory/projects/<id>/decisoes`. Uma parada após o registro não libera automaticamente nova tentativa. Não edite os documentos nem apague os recibos.

O Doctor cria uma cópia temporária do controlador vinculado, confere a sintaxe e o status e insere a decisão somente no primeiro pedido de construção. Essa cópia acrescenta verificações da reserva, do estado, da ponta da sprint, do PR e do novo SHA. A mensagem de escopo é uma instrução à coordenação. Julgar se a implementação atende a V03 e V13 cabe às provas e aos revisores. A V5 continua responsável pelo código, fila, limites, operações remotas e passagem de sessão. Se precisar repetir a construção ou o contrato divergir, a tentativa para. A autorização não se renova. A cópia original é preservada.

Nenhuma autorização de uso de aparelho é concedida. A fila física ordinária permanece para a T21, o aceite humano continua na T22. Um problema crítico real ou outra decisão explícita ainda interrompe a fila. O perfil de compatibilidade não se aplica a repositórios novos.

## Verificação antecipada em projetos novos

Os planos nativos criados a partir da SPEC pela 0.4.1 habilitam `antecipar`. O contrato fica salvo antes da implementação em `plano.json` e projetado em `implementation-slices.md`. Não altere um plano já em andamento. Planos importados podem habilitar essa opção se usarem comandos locais, curtos, repetíveis, independentes de servidor e com o caminho do teste como argumento isolado. Projetos com o ciclo de inicialização de serviços em `verificacao` continuam usando o fluxo de jornada original.

1. Para cada fatia, escreva o comportamento em termos do que o usuário observa e inclua casos negativos nas provas. Liste em `validacoesFinais` as observações que podem aguardar a integração, por exemplo uma medição em equipamento físico. A lista aceita descrições e nunca executa comandos.
2. O motor valida a falha esperada do teste inicial e congela seu conteúdo. Antes de criar o commit, executa o teste e todos os critérios locais do cartão. Uma falha impede o commit. O histórico inclui a origem, a rodada e os resultados em `antes-do-commit-*.json`.
3. No commit candidato, repete os testes e os critérios e roda a suíte, a verificação de reversão Git e as revisões independentes. Restaurar a árvore Git não comprova reversão de operação de negócio. Esta exige uma prova própria.
4. Se uma revisão reprovar a candidata e houver orçamento, a correção começa com outro teste exclusivo no SHA recusado. Ele usa o mesmo executor de testes com arquivo distinto e mensagem de asserção própria. O motor exige a falha antes da correção e o sucesso depois, conserva o teste inicial e inclui a nova regressão no commit. Se o achado não for reproduzível por teste isolado ou o projeto não aceitar a convenção de arquivo, a fábrica para para esclarecer a prova. Ela não aceita um teste artificial nem presume ter entendido a causa sem revisão.
5. A lista de validações de integração aparece em **Provas** e em `execucao/CANDIDATA.md`. Ela não emite aceite automático. A decisão final cabe à pessoa responsável.

### Exemplos de busca e de ferramentas

Na pasta `motor/exemplo/contratos` do ZIP, rode `node --test rag.test.mjs mcp.test.mjs`. Os exemplos não exigem rede, modelo ou conta. Para usá-los como referência no seu projeto, descreva o comportamento na SPEC e use comandos reais do próprio repositório.

| Capacidade | Prova local recomendada | Validação no ambiente integrado |
| --- | --- | --- |
| Persistência | Interromper e reabrir, repetir uma gravação, injetar falha e reler o estado | Comportamento real do sistema no aparelho |
| RAG | Corpus sintético, origem da resposta, ausência de evidência e ambiguidade | Medir recuperação e fidelidade com índice, modelo e conjunto de avaliação reais |
| Cliente MCP | Transporte simulado, contrato de argumentos, erro de ferramenta, erro de conexão e ausência de repetição involuntária | Confirmar conexão, ferramentas disponíveis e resultados em servidor de teste autorizado |

Os exemplos demonstram uma busca lexical com resposta extrativa e um cliente com transporte simulado. Não implementam um banco vetorial, geração com LLM, negociação de sessão MCP ou um servidor real. A Factory reaproveita o fluxo. Cada repositório continua responsável pelos contratos, dependências e comandos confiáveis. A partida direta suporta um conjunto limitado de comandos e um perfil personalizado requer configuração local.

## Atualizar a partir de versões anteriores

Use Instalar.cmd uma única vez para migrar o aplicativo 0.3.10 ou sair do modo portátil. A correção de leitura está incluída. Se o terminal antigo estiver parado em **Painel aberto. Enter encerra apenas a supervisão**, pressione Enter nesse terminal para sair do observador. Quando houver um executor ativo, mantenha-o aberto e use **P** apenas para observar.

Com a fila livre, selecione o mesmo clone em **Agentic Factory** e pressione **A** uma vez. O Doctor consulta a memória do clone sem zerar os limites. **I** mostra os incidentes. Na V5, **H** mostra a instrução atual da coordenação. Preserve a pasta privada do usuário e a pasta de execução.

### Revisão com várias confirmações ausentes

O núcleo compara a lista de papéis que faltam com os pareceres confirmados para a base, candidata e rodada. Valida também autoria, estado, passagens e reservas. A seleção é calculada de novo antes de delegar. Cada tentativa tem orçamento por papel, inclusive se o grupo diminuir. Uma recuperação de grupo conta como uma das seis do cartão. Entradas já aceitas, inclusive pedidos de correção, permanecem intactas.

- Na V5, somente uma triagem de revisão encerrada, com erro de leitura para cada pendente e sem outra causa, libera essa recuperação. A consulta oficial de status deve confirmar os mesmos papéis, quantidade de pareceres, SHA, ausência de reserva e disponibilidade de AFK. A opção **A** usa uma cópia temporária do controlador vinculado. No primeiro turno sem passagem individual e sem troca, o contrato de resposta restringe `leitura` a `inicial`. Se existir passagem, o identificador deve vir da leitura do próprio arquivo. O Doctor não preenche o retorno. O controlador valida cada resposta e conduz a fila.
- O motor nativo usa o mesmo cálculo de pendências. Quando todas as falhas forem de leitura, ele confere cada passagem individual e retoma as sessões em paralelo de acordo com o limite do plano.
- O perfil externo pode declarar papéis próprios, como recuperação de documentos, uso de ferramentas e avaliação de respostas. O executor publica as causas segundo o contrato descrito abaixo. A linguagem e o domínio pertencem ao projeto.

### Como interpretar RECIBO_REVISAO

Uma revisão pode terminar no agente e ainda estar pendente no controlador. Um evento de fim, um processo com saída zero ou o texto “APROVADO” no console são insuficientes. O controlador deve confirmar a leitura e registrar o parecer no lote da candidata.

- O Doctor compara os pareceres salvos, as sessões independentes, o papel pendente, a base, a candidata, a rodada e as reservas. A barreira continua valendo para decisões humanas, evidências divergentes e trabalho desconhecido.
- A estratégia **RECIBO_REVISAO** tem uma única tentativa por tarefa, etapa, rodada, SHA e papel. Conta no limite de seis recuperações do cartão. Reabrir a janela mantém o limite. O estado anterior fica em uma cópia privada no diretório de incidentes.
- Na Factory nativa, duas falhas de confirmação deixam o handoff individual intacto. Cada sessão exclusiva lê a respectiva passagem antes de receber a revisão. O motor exige outra conversa. Uma nova recusa interrompe a tentativa e mantém o arquivo.
- Para uma única falha repetida na V5, o diagnóstico compara o backup anterior com uma nova pausa de triagem confirmada. Exige a mesma revisão, um novo turno encerrado e três pareceres idênticos. A mensagem de fim de turno não é usada para aprovar o trabalho.
- Uma candidata que muda durante a preparação interrompe a entrega. Quando as correções geram outro commit, o controlador pode solicitar o lote inteiro para o novo SHA.

### O que a opção A autoriza na V5

O adaptador continua exigindo o controlador V5.2.3 já vinculado no Windows, com o SHA-256 `53689b803fd26d19af708adb52d6bb069100d0da3688e83ecd1fbc2b98596524`. O ZIP não contém o controlador privado. Ao supervisionar com A, a Factory deriva uma cópia temporária no perfil do usuário. Confere sintaxe, identidade da origem e status nativo. A cópia adiciona verificações do checkpoint e do conjunto de revisores, além de uma orientação de leitura restrita ao primeiro turno de cada papel ausente. Se o formato local divergir, a sessão continua bloqueada.

A cópia roda a execução AFK, inclusive a continuação normal após o turno. As regras originais de validação, limites, PR, CI e integração seguem em vigor. O lançador registra o hash da cópia na execução e remove o arquivo temporário ao retornar, se ainda for o mesmo arquivo. O controlador cadastrado permanece intacto. Uma queda abrupta pode deixar um arquivo temporário no perfil. Não o execute manualmente.

Quando a passagem individual está vazia e não houve troca, a orientação explica o valor inicial do protocolo. Com passagem, o revisor precisa ler o documento e copiar seu próprio identificador. Nenhuma aprovação é inserida, nenhum pedido de correção é descartado e nenhum outro agente recebe o parecer de um colega. O aceite humano da T22 permanece obrigatório.

## Acompanhar uma tarefa

Para experimentar o painel do ZIP sem selecionar um repositório, abra **Demonstracao.html** e clique em **Reproduzir**. Os 13 momentos usam dados simulados. O PR e os commits da demonstração são ilustrativos. A reprodução termina ao chegar à próxima tarefa.

- A faixa superior indica a etapa atual, qual é o próximo passo e se alguém pediu correção. Selecione uma etapa para examinar o diagrama. **Automático** volta a acompanhar as mudanças.
- Em **Revisores**, a seta azul indica uma análise em curso. Verde-petróleo identifica aprovação e âmbar sinaliza um pedido de correção ou atenção. Na nova rodada, a contagem acompanha a nova candidata.
- **Janela de contexto** mostra o último percentual publicado por agente e o horário da amostra. **Auto** seleciona o maior uso entre os agentes com atividade confirmada. Clique em um nome para observar aquele papel. Um traço significa que faltam dados.
- A faixa de atenção visual começa em 55%. O painel indica a preparação do handoff a 60% e o limiar de troca a 65%. Os eventos do controlador confirmam os passos realizados. Os indicadores de contexto não iniciam sessões nem disparam notificações por si sós.
- **Entrega** acompanha o PR, a CI, o pedido de merge, o commit integrado e os testes de integração. Em integrações locais, os passos remotos ficam ocultos. A leitura vem dos registros locais e não consulta o GitHub diretamente.
- Selecione uma tarefa anterior na fila para examiná-la. **Seguir** volta à tarefa em execução. O tema pode ser alterado no cabeçalho. A animação respeita a preferência de redução de movimento do sistema.

## Diagnóstico e recuperação com o Doctor

O assistente da Agentic Software Factory oferece **C** para copiar uma especificação externa em um clone novo e limpo. **G** gera o plano com o Codex e permite conferir os cartões. **A** inicia a execução local quando as verificações permitem. Use **D** para refazer o diagnóstico. A abertura animada pode ser desligada com `FACTORY_MOTION=0`.

Se o Git parar a fila por causa de arquivos gerados, o Doctor confere a origem de cada mudança e guarda os caches reconhecidos fora do repositório. Um arquivo desconhecido ou uma decisão de produto interrompe a recuperação. As provas e os pareceres continuam sob responsabilidade do executor original.

### Windows sem digitar comandos

1. Extraia o ZIP numa pasta própria, fora do projeto. Use Node.js 24 ou superior e Git já disponíveis no computador.
2. Abra **Instalar.cmd** uma vez e depois use **Agentic Factory** na Área de Trabalho. Escolha a raiz do projeto. O diagnóstico inicial não chama o controlador.
3. Pressione **A** uma vez, sem Enter. Mantenha o terminal aberto. Quando há mais de uma sprint nativa, indique o ID solicitado.

| Tecla | Ação |
| --- | --- |
| Enter | Fechar após a leitura. |
| U | Consultar o canal, alternar atualizações ou voltar uma versão do aplicativo instalado. |
| R | Guardar os caches reconhecidos e conferir o resultado. O controlador permanece parado. |
| A | Abrir o painel, reconciliar e executar se autorizado. Com reserva, apenas observar. Com bloqueio, mostrar o motivo e a ação. |
| M | Ligar ou silenciar o som local antes de começar. |
| P | Abrir o dashboard em leitura quando há uma sprint identificada. |
| V | Devolver os arquivos do último recibo elegível para a mesma árvore, caso não existam no destino. |
| F | Conferir diretórios, planos, contratos, cartões e presença da passagem sem executar scripts. |
| I | Consultar os doze incidentes mais recentes deste clone, incluindo resultados de outras sessões. |
| H | Ler apenas o próximo passo da coordenação V5 no terminal. Confira a linha antes de compartilhá-la. |
| D | Repetir o diagnóstico. |
| E | Consultar versões de ferramentas e localizar arquivos de skills. |

O seletor de pasta usa o Windows PowerShell internamente. A janela também aceita o caminho da pasta caso o seletor não esteja disponível. Se o Windows impedir a abertura, confira a origem do pacote e a política local. Não desative as proteções do computador.

**Para uma fila V5 já em pausa**, selecione a pasta principal do clone. O adaptador localiza o cartão, a candidata e o worktree registrados. Em uma revisão parcial, o resumo separa os pareceres recebidos, os pedidos de correção e os revisores pendentes. Se a passagem original registrar apenas uma confirmação de leitura pendente, a opção A permite que o controlador solicite a leitura outra vez. O Doctor nunca preenche esse campo, remove um parecer, transforma CORRIGIR em APROVADO ou incrementa a rodada.

**RETOMAR_V5** aparece quando a coordenação registrou uma pausa solicitada em revisão, seguida da instrução original para os quatro revisores. O Doctor exige três pareceres independentes na mesma candidata e um único participante pausado. A instrução anterior dá contexto ao lote. Os pareceres existentes e o pedido de correção continuam válidos.

Confira o cartão, a rodada, o SHA e os pareceres. **Enter** mantém a pausa. Para encerrar essa pausa específica, pressione **A** uma vez no menu interativo. O Doctor abre o painel, confere a V5.2.3 pelo SHA-256, verifica reservas e processos e consulta o status do controlador. A indicação de AFK deve corresponder à revisão e ao SHA da tela. O Doctor registra uma cópia privada do estado e guarda somente os caches reconhecidos antes da entrega. O controlador original decide a continuação do lote. Uma pausa posterior exige outra escolha. O painel em leitura, o diagnóstico em lote e a entrada redirecionada não concedem essa autorização.

**RELEITURA_V5** identifica uma revisão interrompida com três pareceres preservados. A passagem da coordenação precisa confirmar a falha de leitura do único revisor pausado. A tecla **A** no menu desta versão solicita uma tentativa para aquele checkpoint. O Doctor confere o status nativo do controlador vinculado antes de guardar caches. A escolha inicial vale para o estado mostrado. Se a própria V5 encerrar com código 1 durante a mesma sessão, o Doctor pode conferir outra pausa com essa assinatura na mesma sprint. Todas as verificações, inclusive a consulta de status, são obrigatórias novamente. Uma tentativa já registrada impede repetir a recuperação mesmo que os caches mudem. **Enter** mantém a pausa. Se você pediu a interrupção e quer mantê-la, use Enter.

**DECISAO_V5** mantém a fila pausada. Use **H** no menu e confira o próximo passo. Um arquivo de pausa manual, divergência nos pareceres ou reserva ativa impede uma partida. Uma passagem inválida precisa de conferência no controlador original.

A opção A autoriza uma execução real. O controlador pode acionar o Codex, usar a rede e publicar ou integrar PRs conforme as permissões originais. O Doctor não concede permissão para aparelho, publicação ou aceite final. Na primeira retomada assistida da V5.2.3, o programa procura uma cópia local nas pastas de recuperação do usuário. A cópia precisa ter SHA-256 `53689b803fd26d19af708adb52d6bb069100d0da3688e83ecd1fbc2b98596524`. Se o perfil estiver ausente, o iniciador vincula a cópia no perfil privado apenas ao escolher A. Um perfil diferente fica preservado. O pacote não distribui o controlador privado.

### Um projeto novo

Selecione a raiz do clone. O Doctor cria `.factory` na primeira partida válida. A leitura inicial não cria pastas. Num clone novo, a exclusão é local ao Git e preserva o .gitignore do projeto. Se não houver Git ou commit de base, A apenas prepara a pasta vazia. Antes da implementação, configure o Git e o primeiro commit fora de .factory. A ferramenta nunca cria commits iniciais em seu nome.

A sprint nativa nasce após validar a SPEC e o plano. O nome usa o ID real da sprint. No início automático o ID é 01. As projeções incluem `tickets/TNN.md`, `operacao/fabrica.md`, `operacao/validacao.md`, `execucao/aceite-MODELO.md`, `LEIA-ME.md` e um roteiro `FLUXO-S<ID>.md`. A quantidade de cartões depende do escopo. Os documentos são gerados junto do plano, em uma área temporária, antes da primeira implementação. Nenhum script da Sprint 06, contrato de produto ou backup antigo é replicado. Filas existentes permanecem no formato original.

O Doctor aceita `respostas-grill-me.md`, `PRD.md` ou `spec.md` na raiz, em docs ou em .factory. Usa a etapa mais avançada. A partida automática da sprint 01 é local. Com Codex autenticado, gera os documentos necessários, `implementation-slices.md`, `dependencias.json` e o contrato `plano.json` em `.factory/sprint-01/`. A implementação começa se as verificações permitirem e os comandos forem reconhecidos. O plano descreve a ordem das tarefas antes da primeira escrita em código. A branch local de integração é factory-local/01. O primeiro A de um projeto novo não concede autorização de GitHub.

Para vários clones, leia o guia e use o manifesto em `exemplo/factory.workspace.json` numa pasta de coordenação. Neste caso A registra o plano e observa. Não há entrega remota conjunta.

### CLI e integração

Os nomes `factory` e `fabrica-lab` apontam para a mesma CLI instalada pelo npm. O ZIP traz o iniciador de linha de comando em `motor/factory.cmd`. Execute os comandos a partir da raiz do clone de controle. A instalação npm é opcional.

| Comando | Efeito |
| --- | --- |
| `factory workspace --painel` | Ler um manifesto multi-repo e abrir o mapa de planejamento. |
| `factory doctor` | Diagnóstico local. Seleciona o perfil ou a única sprint reconhecida. |
| `factory doctor loja --json` | Diagnóstico estruturado da sprint indicada. |
| `factory doctor --fix` | Reconfere a situação, reserva o clone, guarda os caches e verifica o resultado. |
| `factory doctor --restore UUID` | Devolve os caches daquele recibo se o checkpoint e o destino permitirem. |
| `factory doctor --env` | Inventário de versões e guias oferecido pelo antigo doctor. |
| `factory afk --doctor` | Execução real assistida do perfil ou da fila detectada. |
| `factory afk loja --doctor` | Inicia ou retoma a sprint nativa em modo assistido. A autorização de GitHub de uma fila existente continua valendo. |

O diagnóstico termina com código 0 em LIMPO, REPARADO ou RESTAURADO, 3 em REPARAVEL e 2 em BLOQUEADO. Erros de uso retornam 1. LIMPO confirma a inspeção do worktree, sem qualificar provas ou aprovar uma entrega. O JSON contém a situação, grupos e quantidades identificados ou a causa e a orientação de bloqueio. O modo de leitura não adquire reservas, roda builds ou acessa a rede.

### Supervisão da 0.4.1

O [contrato de incidentes](OPERACAO.md) permite habilitar novos códigos e provas no perfil privado, sem criar uma nova versão do Doctor. O diagnóstico JSON traz uma decisão estruturada. O modo AUTOMATICA exige uma sessão de supervisão autorizada.

Uma pressão em **A** abre o painel e acompanha o executor enquanto a sessão local estiver aberta. A supervisão usa uma reserva exclusiva SQLite por clone, independente das travas da fila. Encerrar o terminal ou desligar o computador encerra a supervisão. A memória permanece. Não há serviço de inicialização no Windows. Uma sessão que encontrar outra execução fica em leitura até sair. O observador não assume a fila depois.

O monitor roda em processo separado. Se o serviço perder o sinal, se o controlador pedir uma resposta ou se a execução ficar sem progresso pelo prazo previsto, o monitor avisa. O prazo padrão de inatividade é 45 minutos. A perda do sinal da V5 é também verificada por uma janela de 90 segundos depois de detectar a ausência. O Doctor preserva o processo e as reservas quando o resultado é incerto. Pausas deliberadas são respeitadas. Alertas na área de trabalho dependem das configurações do Windows. O som está ligado por padrão e **M** alterna o som. O envio externo é opcional.

| Ocorrência confirmada | Resposta automática |
| --- | --- |
| Cache identificado | Uma movimentação reversível por tarefa, etapa, rodada e candidata. |
| Handoff nativo sem recibo | Uma nova sessão deve ler a mesma passagem. Se a leitura ainda falhar, a cópia continua no disco. Essa troca usa o orçamento de turnos do motor. |
| Falha de leitura repetida e comprovada | RECIBO_REVISAO solicita uma sessão exclusiva se houver um único papel pendente e os demais pareceres conferirem. |
| Falhas simultâneas de leitura | Nova solicitação só aos pendentes confirmados. Causa mista mantém a pausa. |
| Leitura de revisão V5 | Uma tentativa para o revisor pendente da candidata, condicionada à integridade do lote, do Git e da passagem. A retomada de um bloqueio explícito de leitura exige que a sessão tenha sido aberta com A. |
| Indisponibilidade confirmada em revisão ou saída transitória autorizada pelo perfil | Esperas de 5, 10 e 20 segundos. Após cada espera, o Doctor confere novamente as reservas, o perfil, o Git e o estado. |
| Resultado incerto, aprovação, arquivo desconhecido, limite ou pausa manual | Preservar o trabalho e indicar o próximo passo quando for necessária intervenção. |

Cada tarefa recebe até seis operações de recuperação do supervisor, mesmo que o SHA mude. Não há limite global de três retomadas por sessão. A rotina de implementação mantém os limites próprios de rodadas e de turnos. O registro privado em `~/.agentic-factory/projects/<clone>/incidentes` guarda o orçamento por causa, tentativa e resultado. O adaptador V5 também guarda uma cópia privada do estado antes da recuperação. Uma tentativa incompleta ou um circuito aberto exige conferir a causa. Fechar e abrir a janela não apaga os recibos. Consulte **I** ou `factory doctor --incidentes --json`. A consulta **F** também está disponível com `factory doctor --estrutura --json`.

### Seleção por papel em outros controladores

O núcleo aceita nomes e quantidades de papéis independentes da tecnologia. O executor precisa implementar o protocolo. Um comando genérico que dispara todos os agentes não serve para recuperar apenas um. O Doctor escolhe um vetor fixo de argumentos já cadastrado no perfil privado. Não instala ferramentas, não infere comandos do repositório e não oferece isolamento de um processo externo. Use apenas executores de confiança, com sessão nova e leitura do produto sem escrita.

Em um perfil privado de tipo `commands`, mantenha `root`, `version` e os dados de vínculo. Os campos adicionais abaixo são ilustrativos. Substitua os caminhos pelos do controlador e dos checks do projeto.

```json
{
  "state": ".factory/job.json",
  "locks": [".factory/controller.lock"],
  "checks": [{"name": "preflight", "argv": ["node", "tools/check.mjs"]}],
  "reviewRoles": {
    "dados": ["node", "tools/review.mjs", "dados"],
    "api": ["node", "tools/review.mjs", "api"],
    "jornada": ["node", "tools/review.mjs", "jornada"]
  }
}
```

O executor publica o estado abaixo com os hashes completos de Git e o ID de cada sessão. O exemplo usa marcadores. O SHA das provas deve coincidir com a candidata. A pasta de estado deve estar fora do índice e ignorada pelo Git.

```json
{
  "id": "pedido-31", "stage": "review", "branch": "feat/pedido-31",
  "base": "BASE", "sha": "CANDIDATA", "proofsSha": "CANDIDATA", "round": 2,
  "reviewRecovery": {
    "status": "READ_RECEIPT_MISSING", "pending": "jornada", "handoff": null,
    "saved": {
      "dados": {"base":"BASE", "sha":"CANDIDATA", "round":2, "session":"A", "result":"APPROVED"},
      "api": {"base":"BASE", "sha":"CANDIDATA", "round":2, "session":"B", "result":"CHANGES_REQUESTED"}
    }
  }
}
```

Se houver passagem individual, substitua `null` por um objeto contendo `role`, `sha`, `round`, `path` relativo à raiz e `digest` SHA-256 do arquivo. A Factory valida o vínculo e a integridade. O executor é responsável por confirmar a leitura do agente, manter sua própria reserva durante o processamento e gravar o resultado.

Para várias pendências, publique `pending` como lista de papéis, por exemplo `["api","jornada"]`. Substitua `handoff` por `"handoffs":{"api":null,"jornada":null}`. Inclua em `saved` somente os demais papéis. O Doctor chama os comandos de `reviewRoles` na ordem do perfil, um de cada vez, pois eles compartilham o arquivo de estado. Cada comando deve acrescentar exatamente seu parecer e retirar seu nome de `pending` e `handoffs`. Até o último, mantenha `READ_RECEIPT_MISSING` e os outros vínculos inalterados. Uma troca de perfil, SHA, passagem, parecer anterior ou reserva interrompe a sequência.

No último retorno com código zero, o executor deve já ter salvo o novo parecer em `saved` com sessão distinta, `pending` igual a `null` e `status` igual a `COMPLETE`. A etapa ainda deve ser `review`, com os demais pareceres intactos, mesma versão, Git limpo e reservas liberadas. O Doctor confere a gravação. O avanço à etapa seguinte pertence ao controlador externo. Durante essa recuperação o comando geral de `resume` não é chamado. Sem o protocolo, os perfis existentes continuam funcionando com as regras anteriores e não recebem a capacidade de selecionar revisores.

### Outros ambientes e linguagens

O supervisor é comum aos adaptadores. O fluxo nativo exige Git, um commit de base, Codex autenticado, uma ferramenta de testes disponível e um plano compatível. A partida direta valida comandos específicos de Node, npm, Python, Cargo, Go e .NET. Projetos com outros comandos podem usar um perfil privado de verificações ou um executor autorizado. A presença de um arquivo de projeto não concede permissão para executar scripts desconhecidos. Um perfil só de checks termina após a verificação. Para escrever código é necessário o fluxo nativo ou um controlador externo.

Em um perfil de comandos, acrescente as opções abaixo **somente** quando todos os passos que poderão ser repetidos forem idempotentes. Neste exemplo o código 75 foi definido pelo próprio projeto como indisponibilidade temporária. Os campos são opcionais. Uma lista não fornecida não concede permissão.

```json
{
  "recovery": {
    "idempotent": true,
    "checkExitCodes": [75],
    "resumeExitCodes": [75]
  },
  "watchdog": {
    "idleSeconds": 900,
    "heartbeat": ".factory/sinal-do-executor"
  }
}
```

O perfil é local ao clone. Os códigos para repetição explícita vão de 2 a 125. O perfil não autoriza tentativas de login, operações de publicação ou repetição de efeitos externos incertos. Para um controlador próprio, configure também identificador de tarefa, arquivo de estado, etapas autorizadas e reservas conforme o exemplo de perfil. Sem ID de tarefa o orçamento é compartilhado pela branch do perfil. Uma indicação de pausa ou de decisão no estado bloqueia a retomada. O pulso é opcional. Cabe ao executor atualizar esse arquivo regular no projeto. O Doctor consulta apenas a data de alteração.

### O que o Doctor pode mover

| Regra | Evidência exigida |
| --- | --- |
| Gradle | Diretório .gradle com versão reconhecida, somente metadados de cache conhecidos e um script de Gradle rastreado ou conjunto característico de arquivos de cache. |
| Python | Bytecode em __pycache__ com nome e cabeçalho compatíveis e arquivo .py correspondente rastreado. |
| TypeScript | Arquivo .tsbuildinfo em JSON com versão, fileNames, fileInfos e configuração TypeScript rastreada ao lado. |

As regras funcionam em módulos com nomes e níveis de pasta diferentes. O núcleo não depende de cartão, SHA, nome de projeto, caminho do Windows ou contagem fixa de arquivos. O suporte ao layout legado fica em `compat/doctor-v5.mjs`. Uma pasta vazia como `.gradle/9.8.1/expanded` pode acompanhar o cache. Arquivos desconhecidos ou ignorados dentro dela impedem mover o grupo. O Doctor não toca no cache global do Gradle, não instala plugins ou skills e não libera rede para aquecer dependências.

### Preservação e limites

As ações de recuperação exigem um projeto de confiança, sem reserva de outro executor, pausa manual, operação Git pendente, conflito, fonte modificada, índice alterado ou sinal de execução incerta detectado. Na fila nativa, se houver dois cartões, o outro precisa estar limpo e permanece fora do reparo. Receber o aviso de um agente não comprova a leitura de uma passagem. Fases incompatíveis, tarefas com decisão pendente, SHA divergente e pareceres sem vínculo interrompem a ação. Outros processos fora da fábrica podem escrever no disco durante uma consulta. Aguarde o término da sincronização da IDE se o cache reaparecer.

Cada movimentação exige duas leituras estáveis, uma reserva exclusiva, conferência do conteúdo por SHA-256 e uma leitura final do Git. O programa recusa links e arquivos especiais e não executa reset, clean ou stash. Os caches, o plano e, quando disponível, uma cópia do estado ficam em `~/.agentic-factory/projects/<clone>/doctor/<UUID>`. Guarde os recibos em privado. O Doctor usa renomeação dentro do mesmo volume e interrompe a ação entre volumes distintos. Diante de uma falha parcial, tenta devolver o que moveu sem substituir conteúdo recriado. Se a reversão não for segura, conserva os arquivos e mostra o recibo. Uma recuperação incompleta impede novos reparos até a reconciliação. A restauração devolve somente os caches. O estado da sprint e os pareceres nunca são restaurados automaticamente.

Para estender as regras, adicione um detector de caminho, uma prova de origem e uma validação de conteúdo em `lib/doctor/regras.mjs`. Cubra arquivo desconhecido, link, escrita concorrente e restauração em `tests/doctor.test.mjs`. Metadados de um projeto não podem fornecer comandos de reparo ao Doctor.

## Observar a Sprint 06 do Lubbli

A versão 0.4.1 inclui um painel em tons de barro com temas claro e escuro, diagramas e inspeção de alterações e um adaptador de leitura para a fila V5 da T04 até a T22. A V5 permanece dona da fila. O laboratório, o inventário de skills e o observador funcionam sem autenticação no Codex. Nenhum desses comandos exige configuração de perfil de projeto.

**Para observar a sprint, use P no menu, o HTML local ou o comando `dashboard 06`.** O comando `afk` tem outra função e pode iniciar trabalho real. Não use o laboratório para tentar continuar o Lubbli.

### Opção sem instalação

Salve o HTML portátil, abra o arquivo localmente em uma versão de Edge ou Chrome que permita selecionar diretórios e clique em **Abrir pasta do Lubbli**. Selecione `C:\Labs\lubbli` para consultar também as reservas. Para fornecer acesso mais limitado, selecione `C:\Labs\lubbli\.factory\sprint-06\execucao`. Nesse caso o painel não vê as reservas do diretório Git e deixa a atividade sem confirmação sempre que faltar essa evidência.

O HTML solicita acesso de leitura, não salva o identificador da pasta e bloqueia conexões de rede por política de conteúdo. Cada aba precisa de sua própria permissão. Feche a aba para interromper as consultas. O seletor pode ficar indisponível em prévias, janelas incorporadas ou navegadores com restrições. O botão **Salvar pacote .tgz** extrai a mesma versão da CLI embutida no HTML para uso com Node.

### Opção com inspeção de código e inventário

Esta instalação é opcional. Se for usá-la, o exemplo supõe que o .tgz da pasta opcional esteja em Downloads.

Use Node.js 24 ou superior e Git. Em outra janela do PowerShell, instale uma vez em prefixo exclusivo. A antiga instalação e o controlador da sprint continuam nos caminhos originais.

```powershell
$pkg = Join-Path $HOME 'Downloads\ai-soft-factory-local-0.4.1.tgz'
$prefixo = Join-Path $env:LOCALAPPDATA 'AgenticFactory\lab-0.4.1'
Push-Location $HOME
try {
    npm.cmd install --offline --global --ignore-scripts --no-audit --no-fund --prefix $prefixo $pkg
    if ($LASTEXITCODE -ne 0) { throw 'Instalação incompleta.' }
} finally { Pop-Location }
$lab = Join-Path $prefixo 'fabrica-lab.cmd'
Set-Location 'C:\Labs\lubbli'
& $lab skills
& $lab dashboard 06
```

A consulta das skills é opcional. `dashboard 06` abre o navegador e mantém a leitura local até Ctrl+C. Também aceita `--uma-vez` para um diagnóstico curto, `--sem-abrir` para mostrar o endereço local e `--sem-diff` para evitar consultas Git de código. Não compartilhe o link com a chave do painel. Para reabrir em outra sessão do PowerShell, use o caminho do binário instalado.

```powershell
Set-Location 'C:\Labs\lubbli'
& "$env:LOCALAPPDATA\AgenticFactory\lab-0.4.1\fabrica-lab.cmd" dashboard 06
```

### Como interpretar o painel

- A fonte de verdade é a estrutura local V5 em `.factory/sprint-06/execucao/continuidade-04-22`. O observador consulta `estado.json`, `sinal.json`, a cauda de `eventos.jsonl`, as passagens referenciadas, `fila.csv` quando disponível e as reservas. A V5 determina as etapas. Não há dependência de uma frase impressa no terminal.
- O monitor observa T04–T22. Os contadores representam esse intervalo. A tela não presume o resultado de T01–T03. Somente estados de conclusão explícitos contam. Uma leitura incompleta é tentada novamente. A aba anterior fica visível com aviso de leitura interrompida.
- O rótulo **Em execução** exige reservas de Git e sprint coincidentes, PID e início compatíveis e um sinal recente de até 35 segundos. Isso é um indício de atividade do controlador. Não prova que o agente esteja avançando. Uma reserva isolada, um sinal antigo ou uma solicitação de pausa nunca autoriza iniciar um segundo executor. Preserve as travas.
- A aba **Revisões** diferencia parecer recebido de aprovação. O estado de um participante e o evento de fim não substituem um parecer confirmado. A contagem exige mesma base e candidata, papéis e conversas distintos e os campos do contrato observado da V5. Um **CORRIGIR** fica visível enquanto houver parecer pendente.
- A aba **Passagens** compara o hash da passagem com a referência registrada no cartão. Ausência de referência para um papel pode ocorrer na primeira sessão desse papel. Um arquivo íntegro não demonstra que a resposta do agente confirmou a leitura. A nova ferramenta não escreve ou consome o handoff desta sprint. Nunca altere o recibo para simular essa confirmação.
- A aba **Provas** distingue o relato do cartão, os vínculos de SHA e os casos físicos adiados ou pendentes. O painel não roda testes e não concede aceite. O sinal do controlador e os últimos eventos são consultados a cada dois segundos aproximadamente. Alertas do navegador dependem da aba aberta e da permissão solicitada em **Ativar alertas**. O observador não envia mensagens externas.
- A aba **Código** usa Node e Git. Uma candidata registrada aparece em comparação com a base, mesmo em worktree limpo. Durante a construção sem candidata, o monitor tenta mostrar o diff local, inclusive arquivos novos de código. Para limitar o impacto, a atualização do diff pode levar cerca de cinco segundos durante a construção e até treze segundos na mesma candidata. A leitura de código é parcial, limitada por tamanho, extensão e quantidade de arquivos e desativável com `--sem-diff`. Evite expor a tela com informações privadas. Nenhum filtro de conteúdo garante ocultar todos os dados confidenciais.
- A CLI do monitor não solicita `status` nem `afk` ao controlador V5. Ela não chama o Codex, não inicia build, não abre PR e não cria ou libera reservas. A consulta não corrige o bloqueio. A versão exata do executável V5 deve ser conferida na máquina da execução. Alterações futuras no esquema de dados podem exigir ajuste do leitor.

### Skills para todos os worktrees

Para o laboratório ou para observar uma V5, nenhuma skill é necessária. Nos projetos nativos com GitHub, ou em um plano local com `exigirSkills` ativado, o motor exige as quatro skills de revisão. Planeje a instalação antes de uma nova fila, fora de uma rodada aberta.

1. Faça o inventário com `fabrica-lab skills`. Ele lê nomes de guias nos escopos pessoais, no clone e nas pastas de trabalho da fábrica. Não instala conteúdo, não inicia o Codex e não confirma habilitação. Links simbólicos podem ficar fora da consulta.
2. Para uso pessoal em worktrees do mesmo ambiente, prefira instalar a pasta completa de cada skill revisada em `$HOME/.agents/skills/<nome>/SKILL.md`, com seus scripts, materiais de apoio e referências. Registre a origem e a revisão escolhida. Confira o campo `name` de cada guia. `ponytail-review` e `ponytail` são identificadores diferentes.
3. Faça isso no ambiente que realmente executa o Codex. O diretório pessoal do Windows e o do usuário Linux no WSL podem ser diferentes. O uso de WSL para testes não significa por si só que a execução do Codex seja Linux.
4. Para uma equipe, adote uma lista versionada de origens e revisões fixadas ou guias versionados por projeto sob uma política acordada. Não copie conteúdo particular de um produto para outro. No Lubbli, `.agents/` é ignorado nas duas branches consultadas. Um diretório local ignorado não é propagado pelo Git.
5. Verifique o catálogo carregado por diretório antes dos primeiros PRs reais. O modo nativo usa `skills/list` com atualização de catálogo e verificações de ambiguidade. Não duplique a mesma skill nos escopos pessoal e de projeto.

Referências de funcionamento em [skills do Codex](https://developers.openai.com/codex/skills/), [App Server](https://developers.openai.com/codex/app-server/) e [seletor de pasta do navegador](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker).


## Motor nativo e laboratório

Versão experimental local para desenvolver e avaliar a fábrica sem alterar a execução em curso. AFK significa *away from keyboard*. Um controlador por repositório conduz uma fila aprovada até o aceite ou uma parada que pede uma decisão. Os comandos de um plano rodam no computador com as permissões da conta. Revise o plano e use apenas repositórios de confiança.

## Laboratório opcional no Windows

Os exemplos de instalação abaixo supõem que o arquivo .tgz da pasta opcional foi copiado para Downloads. Não é necessário instalar para usar o Doctor. Use outra janela do PowerShell, fora de um projeto ativo. O laboratório precisa de Node.js 24 ou superior e Git. A instalação abaixo usa prefixo próprio e não muda o PATH. O comando criado nesta versão é `fabrica-lab`. Preserve o controlador e o painel da sprint em curso.

```powershell
$pkg = Join-Path $HOME 'Downloads\ai-soft-factory-local-0.4.1.tgz'
$prefixo = Join-Path $env:LOCALAPPDATA 'AgenticFactory\lab-0.4.1'
npm.cmd install --global --offline --ignore-scripts --no-audit --no-fund --prefix $prefixo $pkg
if ($LASTEXITCODE -ne 0) { throw 'Instalação local não concluída.' }
$lab = Join-Path $prefixo 'fabrica-lab.cmd'
& $lab laboratorio
```

O laboratório cria uma loja descartável em uma pasta nova de `%LOCALAPPDATA%\AgenticFactory\Laboratorios` no Windows ou no diretório temporário do sistema no Linux e macOS. Usa Git e testes reais, com papéis e pareceres simulados. Não chama o Codex, o GitHub, o ntfy, Android ou um projeto já em andamento. A branch principal do exemplo fica intacta. A pasta do exemplo é mantida para inspeção. Ctrl+C fecha a demonstração ao final. Para ensaiar uma decisão pendente, rode `& $lab laboratorio --bloqueio`. Para rodar uma vez sem abrir o navegador, use `& $lab laboratorio --sem-painel`.

No restante do guia, substitua `fabrica-lab.cmd` por `& $lab` quando usar esse prefixo no PowerShell. A alternativa sem instalação é extrair o pacote em outra pasta e executar `node caminho/para/package/fabrica.mjs laboratorio`. Em Linux e macOS use `npm` e `fabrica-lab`.

## O que observar na loja

| Cartão | Trabalho | Evidência esperada |
| --- | --- | --- |
| T01 | Aplicar desconto por volume | O teste falha na base e a interface da loja informa 1.000 centavos de desconto. |
| T02 | Oferecer frete grátis | Um segundo autor escreve em outra árvore. Depois de T01, a fábrica reaplica primeiro o teste de T02, confirma o RED na nova base e reaplica o código. |
| T03 | Calcular o total do pedido | Espera T01 e T02. Quatro itens de 2.500 centavos chegam a 9.000 com o desconto e frete grátis. |
| Aceite | Revisão humana | Os três resultados locais ficam disponíveis e a entrega se encerra sem publicação. |

## O que muda na ferramenta

A CLI continua em JavaScript ESM sobre Node.js 24, sem pacotes de terceiros em tempo de execução. A lógica de decisão usa JSON, Git e o protocolo do Codex. A tabela de tarefas, os comandos de prova e as permissões pertencem ao projeto. A tela e o terminal leem esses dados. Um passo possível de evolução é tipar o contrato entre o motor, o adaptador e a UI com TypeScript. Um binário Rust só se justifica aqui após medir custo de distribuição, latência de inicialização e memória em uso real.

### Painel e terminal

Na supervisão por A, o Doctor abre um endereço privado local. O painel consulta o estado aproximadamente a cada 1,8 segundo. Mostra **Fluxo**, **Revisores**, **Entrega**, **Doctor** e **Dependências** conforme os dados da fila. Não inventa dependências ausentes na V5. Na versão do ZIP, abra Exemplo-do-painel.html para praticar com dados fictícios. O arquivo opcional Observador-V5.html só observa os arquivos selecionados e dispensa Node para essa consulta.

A opção A utiliza o som de sistema e o aviso local do Windows em eventos que exigem atenção. Disponibilidade e volume dependem do Windows. Use M antes de A para silenciar. Notificações do navegador são opcionais e requerem autorização da origem local que pode mudar a cada abertura. Em A o envio a um celular é opcional e requer FACTORY_DOCTOR_PUSH=1 e as três configurações privadas de ntfy descritas abaixo. Sem isso o Doctor não envia avisos externos.

`afk ID` abre o painel web local da fila nativa. O monitor é um processo de leitura separado. O comando `dashboard ID` abre apenas o monitor e pode ser usado depois que o executor sai. Em ambos, `--sem-abrir` imprime o endereço privado sem abrir o navegador. Use `--sem-painel` no AFK para não iniciar o monitor. O painel automático tenta entregar a leitura final antes de encerrar o servidor. Abra `dashboard ID` para reconectar depois. A compatibilidade com a fila V5 inclui o painel de terminal anterior e o observador web descrito no início do guia.

- Selecione um cartão para fixar a inspeção. O botão **Seguir** volta ao cartão atual. Navegue por **Código**, **Provas** e **Revisões**.
- As mudanças visíveis vêm do Git, incluindo novos arquivos permitidos. O terminal mostra uma amostra ao receber o evento de diff do Codex e ao fixar o commit. `diff ID T02` permite uma consulta separada. Os eventos de diff guardam contagens. O painel lê novamente o código local.
- O monitor usa uma porta aleatória em 127.0.0.1 e uma chave efêmera. Não compartilhe o link, o código ou capturas que possam expor dados privados. As proteções de conteúdo são parciais. O visor limita a 24 arquivos, 320 linhas por arquivo, 340 caracteres por linha e omite arquivos sensíveis conhecidos, grandes ou binários. Faça o exame completo no editor.
- Escolha **Ativar alertas** na aba e permita notificações. Com a página aberta, cada nova pausa ou bloqueio exibe uma ação sugerida. Se o navegador não der permissão, o aviso continua visível no painel. A detecção depende dos eventos e prazos da fábrica. Uma queda de energia ou encerramento do processo pode impedir o alerta.
- Para push fora da aba, configure em sua sessão `FABRICA_NTFY_URL` com a raiz HTTPS de um servidor ntfy de confiança, `FABRICA_NTFY_TOPIC` com o tópico privado e `FABRICA_NTFY_TOKEN` com permissão de publicação. Assine o tópico no seu dispositivo. Só acrescente `--push` a `afk ID` quando quiser comunicar a pausa ao servidor. O aviso contém ID do cartão, estado e orientação genérica. O corpo não inclui o projeto, o log ou o diff. O envio tem uma tentativa com prazo de seis segundos. O serviço pode confirmar recebimento sem entrega no aparelho.

### Decidir o que pode avançar junto

Por padrão, uma tarefa de cada vez. Para considerar duas, o plano deve usar `"escopo": "TODOS"` ou uma seleção de IDs e `"tarefasParalelas": 2`. O campo `paralelismo` de 1 a 4 controla somente os revisores. `TODOS_EM_SERIE` sempre mantém a construção em série. Veja o cronograma com `ondas ID` antes de iniciar.

Cada cartão precisa de uma lista `recursos`. Declare, por exemplo, `["porta:8080", "banco:loja", "contrato:pedido", "cache:gradle-gravavel"]`. Inclua recursos lidos que outro cartão muda. `[]` significa isolamento confirmado. Ausência da lista, risco alto conhecido, teste ou caminho compartilhado e recurso comum impedem formar a dupla. Declare em `depende` os resultados exigidos. O motor não infere todas as dependências semânticas nem isola processos do sistema operacional. Não permita paralelismo quando os recursos forem desconhecidos.

Os autores podem trabalhar ao mesmo tempo. Cada worktree tem uma única pessoa ou agente escritor. Comandos síncronos de Git, preparação e provas continuam sob um coordenador. O segundo cartão produz uma prévia local. A integração é uma por vez. Quando a primeira termina, a fábrica verifica a base, reaplica a prévia em duas etapas, repete as provas, pede revisões novas e só então libera uma entrega. Um conflito interrompe o fluxo e mantém as árvores. O limite de quatro horas inclui o tempo em espera. O laboratório comprova concorrência de escrita simulada, sem estimar economia de tempo em projetos de produção.

### Verificação inspirada no pstack

Durante o planejamento, defina a interface pública, dados sintéticos, caminho feliz, contraprova e resultado observável. Durante a implementação, o teste de regressão precisa falhar pelo motivo esperado. Na etapa PROVAR, depois de GREEN e da suíte, execute a jornada sobre o SHA da candidata. Para projetos com ambiente próprio, acrescente ao plano o bloco seguinte com scripts do projeto.

```json
{
  "verificacao": {
    "iniciar": ["node", "tools/ambiente.mjs", "iniciar"],
    "prontidao": ["node", "tools/ambiente.mjs", "verificar"],
    "encerrar": ["node", "tools/ambiente.mjs", "encerrar"]
  }
}
```

O comando de início retorna quando a preparação termina. Se houver um servidor, o auxiliar do projeto deve guardar o identificador do processo que ele iniciou. A prontidão precisa falhar quando o ambiente correto estiver indisponível. Cada item de `tarefas[].provas` dirige o produto pelo caminho público e compara a saída com o fragmento esperado. Antes da limpeza, o controlador grava uma evidência vinculada ao cartão, à base e ao SHA. Em caso de erro, tenta encerrar o que o auxiliar preparou. O arquivo final `jornada-*.json` inclui essa etapa. Os auxiliares podem produzir evidências específicas como capturas ou recibos locais. A ferramenta não cria esses auxiliares para cada plataforma. Sem o bloco de ambiente, as provas públicas continuam obrigatórias.

Na revisão, um verificador independente busca falsos positivos e lacunas. Na integração, o smoke verifica o resultado na árvore aprovada. Uma mudança de código invalida as provas e revisões anteriores para a nova entrega.

### Skills e revisão antes do PR

O Codex informa o catálogo disponível com `skills/list`. As entradas habilitadas e inequívocas são enviadas explicitamente ao turno de revisão com nome e caminho. Os registros locais guardam os nomes solicitados. A presença no pedido não prova a qualidade da aplicação pelo modelo. Verifique os pareceres e as contraprovas.

| Papel de leitura | Responsabilidade |
| --- | --- |
| Código | `code-review` e `code-review-and-quality` para correção, regressão e manutenção. |
| Limpeza | `clean-code` e `ponytail` para simplificação e mudanças dispensáveis. |
| Verificação | Evidência do caminho público e contraprovas por ambiente. |
| Segurança e privacidade | Permissões, dados e efeitos da mudança. |

Em uma execução GitHub nova, a checagem das quatro skills na raiz precede a preparação remota. Na revisão, a consulta ocorre no worktree da candidata. Com GitHub, ou com `"exigirSkills": true` em modo local, a ausência ou ambiguidade pausa a fila. No modo local permissivo, sem as skills, valem as instruções internas dos papéis. A ferramenta não instala skills automaticamente. O laboratório simula os revisores e informa essa condição.

### Passagem entre sessões

No AFK nativo, uma transferência de trabalho inacabado gera uma cópia transitória por cartão e papel, em execucao/TNN/papel/handoff.md. O motor abre uma conversa nova pelo App Server e exige confirmação em leitura antes de retirar a cópia. Esta continuação é independente dos hooks manuais abaixo. Para uma pausa geral, use o fluxo a seguir.

Uma pausa ou um bloqueio gera `.factory/handoff.md` junto de um controle com hash e revisão. O histórico permanente fica em `.factory/sprint-ID/execucao/HANDOFF-SESSION.md`. Para recriar a passagem em uma fila parada, use `handoff ID`. Uma passagem anterior desconhecida ou modificada é preservada.

1. Fora de uma execução ativa, em um projeto de confiança com plano nativo, rode `conectar ID`. O comando cria somente o arquivo local `.codex/hooks.json` quando não existe configuração anterior, e usa a exclusão local do Git. Mantenha a ferramenta no mesmo caminho. Se já houver hooks, confira os eventos e mescle as entradas de forma consciente.
2. Revise a confiança dos hooks em `/hooks` no Codex. Na mesma raiz, inicie outra conversa com `/new`. O mecanismo depende de a versão instalada emitir um evento `SessionStart` com origem `startup` ou `clear` na raiz vinculada. Abrir o Codex na mesma raiz também pode ser o primeiro evento elegível. A integração não intercepta comandos do teclado.
3. A passagem é entregue como contexto à sessão elegível. O primeiro `Stop` da mesma sessão retira a cópia transitória inalterada e o controle. É uma confirmação de fim de turno, não uma prova de compreensão do conteúdo. Antes disso, outra sessão aguarda a reserva de 30 minutos. Se faltar o evento, consulte o handoff manualmente. Uma retomada explícita do AFK também expira uma passagem íntegra daquela revisão.
4. O executor AFK já abre conversas novas via App Server. Não depende de `/new` para avançar. Nenhum hook autoriza merge ou reinício do executor.

### Referências de projeto

- [Handoff de Matt Pocock](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md)
- [Verificação no pstack](https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md)
- [Codex App Server](https://developers.openai.com/codex/app-server/) e [hooks](https://developers.openai.com/codex/hooks/)
- [Publicação de alertas no ntfy](https://docs.ntfy.sh/publish/)

## Novo projeto a partir de uma SPEC aprovada

Use um clone de confiança com branch de origem local já versionada, identidade do Git e Codex CLI autenticado com suporte a App Server. Testar a conexão e planejar consomem cota. A etapa de produto, incluindo grill-me e to-spec quando úteis, antecede o motor. Planejar aplica o formato de fatias verticais de to-tickets. O resultado fica local.

```powershell
fabrica-lab.cmd doctor --env
fabrica-lab.cmd planejar 07 .\docs\spec-aprovada.md
fabrica-lab.cmd conferir 07
```

Leia a SPEC, o plano completo e os scripts referenciados antes da primeira execução. Ajuste escopo, critérios, responsáveis e comandos no plano. Por padrão o destino é a branch local `factory-local/07`. Uma vez aprovado, rode `fabrica-lab.cmd afk 07`. Esse comando inicia ou retoma preservando o destino original. Troque 07 por um ID novo em cada sprint. Para trazer um plano já revisado use `fabrica-lab.cmd importar 07 .\spec.md .\plano.json` no lugar de planejar. Há um exemplo em [exemplo/plano.json](exemplo/plano.json).

O comando `fabrica-lab.cmd painel 07` observa o avanço. Há também `status 07`, `placar 07` e `pausar 07`. Depois de confirmar uma pausa segura, use `afk 07`. Planos alterados depois da partida, reservas sem dono confirmado, estados incertos e bloqueios de limite exigem reconciliação. Não há desbloqueio forçado. Um processo encerrado abruptamente pode deixar uma reserva para inspeção. Não apague evidências ou reinicie a fila.

### Como o workbook virou critérios executáveis

| Estação | O que permite avançar |
| --- | --- |
| Isolar | Dependências entregues, base conferida, worktree e branch por cartão, pré-voo do projeto. |
| Construir | Um autor por worktree. Um teste novo falha na base pelo motivo esperado antes da mudança de produção. O conteúdo do teste fica fixado. |
| Provar | O mesmo teste passa, a suíte e os critérios observáveis passam no SHA, e o diff inverso recupera a árvore original em índice Git separado. Reversão de dados requer prova própria. |
| Entregar | Quatro conversas de leitura independentes, cada uma com 5/5 na mesma base e candidata, recibo, integração interna, smoke sobre a árvore integrada e aceite humano final. |

As revisões cobrem verificação do comportamento com a abordagem pstack, qualidade do código, segurança e privacidade, e clareza com Clean Code e Ponytail. As quatro skills são obrigatórias ao habilitar a entrega com GitHub. `doctor` informa os arquivos encontrados. As revisões representam sessões separadas e podem compartilhar o mesmo modelo.

A fábrica passa só o cartão, os critérios e as referências pertinentes à etapa. Usa conversa nova para cada cartão. Com telemetria, registra checkpoint a 50%, solicita a passagem a 60% e pede interrupção ao observar 65%. Uma amostra tardia pode cruzar o limite. Uma troca de janela mantém a rodada. A mesma causa registrada duas vezes ou três rodadas esgotadas bloqueiam o cartão. Existem limites de quatro horas por cartão, 500 sessões e 850 turnos na fila nativa.

A área local `.factory/sprint-07/execucao` reúne `estado.json`, `HANDOFF-SESSION.md`, `eventos.jsonl`, recibos e resultados por cartão. Ao concluir, `CANDIDATA.md` identifica o SHA aguardando aceite. O placar mostra rodadas e intervenções por entrega. Custos de modelo e indicadores de produção exigem dados externos.

### Preparo reaproveitável de infraestrutura

Adicione ao plano, antes da primeira execução, verificações opcionais como a seguinte. Os comandos do exemplo devem existir no projeto. A geração automática do plano não concede autorização de reparo.

```json
{
  "prevoo": [
    {
      "nome": "Cache de dependências",
      "verificar": ["node", "tools/check-cache.mjs"],
      "quando": 75,
      "preparar": ["node", "tools/prepare-cache.mjs"]
    }
  ]
}
```

Código zero libera a etapa. Somente 75 autoriza o preparo deste exemplo. A autorização é consumida no registro da tentativa, antes de executar o comando, e persiste entre retomadas daquele cartão. O teste precisa passar em seguida. Outra falha pausa sem consumir uma rodada de código. Os comandos de pré-voo são locais, aprovados pelo plano, e podem usar rede conforme sua implementação. A flag `--online` se aplica à ponte de perfis. Nenhum desses controles é um firewall.

### GitHub e outros controladores

No primeiro início, `fabrica-lab.cmd afk 07 --github dona/projeto` habilita efeitos reais, como push, PR e merge em `sprint/07`. Exige gh autenticado, origem correspondente e checks obrigatórios no plano. Risco médio requer aceite humano salvo opção explícita `--auto-medio`. Risco alto exige aprovação conforme os responsáveis e a política remota. A autorização vale para aquela fila. O motor genérico não faz merge em main nem publica uma versão.

Para aproveitar outro orquestrador já existente, `fabrica-lab.cmd init` cadastra um perfil de verificações no clone. A detecção contempla `factory/checks.sh`, scripts npm ou pytest. Também se pode usar `fabrica-lab.cmd init -- node --test`. Com `fabrica-lab.cmd gate --job ID`, o leitor consulta `factory/jobs/ID/job.json` e testa o worktree compatível sem mudar o job. Esse leitor não implementa o runtime Claude. Veja `fabrica-lab.cmd perfis` para o contrato de delegação. Sem um controlador cadastrado, esse perfil encerra após os checks. Para construir a partir de SPEC use o fluxo com ID de sprint.

## Validação e limites

Execute `npm.cmd test` em motor no ZIP extraído ou na raiz do pacote npm para reproduzir a suíte. Os testes usam Git, Node e Python. Algumas simulações de Gradle usam executáveis de teste próprios do Linux. A validação local do pacote não equivale a uma execução real em Windows, Android, Codex e GitHub. O projeto precisa fornecer testes relevantes para cada produto. Um worktree isola alterações no Git, mas scripts de projeto são processos locais com as permissões da conta. Execute apenas comandos e repositórios de confiança.


## Compatibilidade legada com V5 após o encerramento do executor anterior

Esta seção descreve a ponte anterior. Para o caminho assistido, use o Doctor descrito no início. A fila permanece sob o controlador original.

Este é o caminho de compatibilidade. Use a raiz original do clone, Windows com PowerShell interativo e seu controlador V5 independente de confiança. Na primeira vez use `fabrica-lab.cmd vincular "$factory"`. O comando registra uma cópia com hash do controlador atual e a distribuição Ubuntu-24.04. Ele não cria uma sprint. Depois do vínculo o caminho de Downloads e a variável deixam de ser necessários. A configuração do Codex continua sob responsabilidade do ambiente existente.

| Comando na raiz do Lubbli | Efeito |
| --- | --- |
| `fabrica-lab.cmd status` | Lê o estado, as reservas e, na construção livre, o worktree. |
| `fabrica-lab.cmd status --json` | Devolve dados estruturados e a identificação da consulta em `snapshot`. |
| `fabrica-lab.cmd gate --online` | Faz apenas as verificações prévias disponíveis, sem chamar AFK. |
| `fabrica-lab.cmd afk --online` | Revalida o estado e permite preparar o cache se estiver faltando uma dependência reconhecida. |
| `fabrica-lab.cmd painel` | Acompanha em outra janela. Ctrl+C encerra o painel. |
| `fabrica-lab.cmd config` | Informa a localização do perfil privado e seu conteúdo. |

Para vincular uma execução à consulta que acabou de conferir, use `fabrica-lab.cmd afk --online --snapshot $s.snapshot` depois de obter `$s` com `fabrica-lab.cmd status --json | ConvertFrom-Json`. O identificador cobre perfil, estado, fila, handoff, passagens, dados Git e o conteúdo das alterações visíveis no worktree de construção. Uma mudança entre as duas chamadas exige nova consulta. Os arquivos ignorados gerados pelo build ficam fora do inventário Git. A identificação protege contra mudanças desde a consulta e não reconstrói hashes antigos indisponíveis.

A ponte usa o estado JSON. A frase impressa pelo controlador e a codificação da saída do PowerShell não decidem a retomada. Também exige sucesso no comando nativo de consulta antes de delegar. Verifica as travas do Git e da sprint, a reserva do lançador e o arquivo PAUSAR. O controlador V5 adquire as próprias travas ao retomar. Uma reserva desconhecida continua preservada. Se existir um executor ativo, acompanhe o painel.

Em CONSTRUIR com ocorrência de infraestrutura do produto e Android gerado, o adaptador confere o verificador versionado `scripts/ci_android.py wrapper` e usa o Gradle Wrapper do worktree. Tenta `help --offline`. Se reconhecer falta de cache e houver autorização `--online`, tenta preparar com rede uma vez, depois exige novo êxito offline. Reutiliza o ambiente Java, SDK e GRADLE_USER_HOME do PowerShell. O verificador do projeto pode atualizar o checksum na árvore Android gerada e ignorada. Uma falha ou um resultado ambíguo interrompe o preparo. O Gradle pode buscar outras dependências da configuração. O sucesso de help só confirma a configuração. A compilação, inspeção do APK, revisões e CI continuam obrigatórias segundo a V5.

O perfil em `~/.agentic-factory/projects/<id-do-clone>` guarda a cópia do controlador, `project.json` e recibos em `runs`. A execução continua na fila original, com o histórico, as rodadas e as evidências locais. Se a V5 devolver código 1 em uma nova ocorrência compatível, a ponte permite uma nova partida somente após comprovar o reparo, limitada por tarefa e base dentro da chamada. O fechamento da fila, os cenários físicos da T21 e o aceite da T22 continuam sob as regras da V5. Não use o motor de sprints novas sobre essa fila.
