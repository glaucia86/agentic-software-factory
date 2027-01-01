# Guia de operação

[README](../README.pt-BR.md) · [English](operations.md)

## Teste local e proteção de dados

O repositório da Factory é público. Use a distribuição portátil em um clone descartável, com dados fictícios e sem configurações de produção. O ZIP do código-fonte inclui também o atualizador e adaptadores específicos de projetos.

O preparo guiado usa o provedor autorizado no projeto. Um provedor remoto pode receber documentação e trechos do projeto. O painel usa um endereço local privado que também dá acesso às permissões existentes. Não compartilhe esse endereço, os registros, as capturas de código nem o conteúdo de `.factory/`. O GitHub é opcional no fluxo de projetos novos. Os controladores externos conservam as próprias autorizações.

- [Quais dados saem da máquina e quais proteções existem](../SECURITY.pt-BR.md)
- [Arquitetura, critérios de prova e habilidades recomendadas](engineering.pt-BR.md)

## Terminal na candidata 0.5.0

No ZIP portátil, extraia em uma pasta nova. Com Git e Node.js 24 ou superior, execute `node factory.mjs` para escolher entre os shells disponíveis. No Windows, também é possível abrir `Agentic Software Factory.cmd`. **Enter** mantém o terminal atual. A escolha também pode ser feita diretamente no shell já aberto.

| Shell | Abrir o menu | Demonstração local |
| --- | --- | --- |
| PowerShell | `.\factory.ps1` | `.\factory.ps1 --demo` |
| Bash | `bash ./factory.sh` | `bash ./factory.sh --demo` |

Passe o caminho do clone entre aspas no lugar de `--demo` para abrir o projeto. Em uma instalação nova, o padrão é inglês. Para mudar, pressione **O**, **9** e **S** no menu do projeto. Os ajustes antigos continuam em português. Os atalhos, comandos e identificadores permanecem os mesmos nos dois idiomas. A Factory pede ao Codex novos PRDs, especificações, descrições de cartões e pareceres no idioma escolhido. Documentos salvos, citações e saídas de testes preservam o texto original.

| Em **O** | Efeito |
| --- | --- |
| **1 a 4** | Abertura, personagem, animação e dicas |
| **5** | Alternar entre a faixa de duas linhas e a versão ampliada |
| **6** ou **← →** | Percorrer os temas, incluindo Dracula, Nord e Tokyo Night |
| **7** | Destaques em negrito, itálico ou texto normal |
| **8** | Preferência de shell para o lançador na próxima abertura |
| **9** | English ou Português (BR) |
| **R**, **S** ou **Enter** | Restaurar padrões no rascunho, salvar ou cancelar |

A Factory guarda as preferências em `~/.agentic-factory/cli-visual.json`. O terminal do sistema controla a família e o tamanho da fonte. A simulação HTML tem ajustes próprios e oferece um arquivo de cores e fonte para mesclar no `settings.json` do VS Code. O navegador não executa comandos nem muda o shell padrão do computador. A seleção de idiomas no painel é independente.

## Conexões e privacidade

Abra o projeto e pressione **K**. Na raiz do clone, também é possível usar `node /caminho/da/factory.mjs --connections`. Cada clone começa em **Somente nesta máquina**, sem modelo e com a publicação no GitHub desativada. Escolha um modelo e para que ele poderá ser usado. **S** confirma e **Enter** cancela. Consultar um plano salvo dispensa uma nova inferência.

O **escudo** no painel local e `/connections` no console de navegação abrem os mesmos ajustes. Confira o destino e o escopo, escolha entre as conexões permitidas, volte ao modo local ou revogue o acesso. Para cadastrar um destino ou ampliar uma permissão, use o CLI. A demonstração offline usa dados fictícios na memória da página.

[Configuração por provedor e limites](previa-0.4.1.md#conexões-e-privacidade) · [O que sai da máquina](../SECURITY.pt-BR.md)

### Ferramentas MCP opcionais

Digite `/mcp` na aba **Factory CLI** do painel ou use **K → M** no menu nativo do projeto. Cada clone começa sem servidores. Cadastre um servidor de confiança e libere cada ferramenta no CLI nativo. Pelo painel, você pode revisar os argumentos, fazer uma chamada, atualizar o catálogo, pausar um servidor ou revogar o acesso. Use `/` para ver os atalhos disponíveis. O terminal do projeto continua separado.

[Configuração, transportes e confirmação por uso](previa-0.4.1.md#ferramentas-mcp-opcionais)

## Primeiros passos

**Escolha o que precisa fazer agora.**

| Seu objetivo | Como começar | Resultado |
| --- | --- | --- |
| Preparar um clone com orientação | Pressione **N** no menu interativo de um projeto novo | Painel, mapa do projeto, confirmação do plano e decisão separada para implementar |
| Explorar o painel | Abra `Demonstracao.html` | Simulação local sem instalação |
| Acompanhar uma sprint em andamento | Mantenha o terminal original aberto. Selecione o mesmo clone e pressione **P** | Painel em leitura, quando houver uma fila reconhecida |
| Escolher uma especificação de outra pasta | Em um clone novo e limpo, pressione **C** e selecione o arquivo Markdown | Cópia em `.factory/spec.md`. O original fica intacto |
| Conferir as tarefas antes de implementar | Com o documento detectado, pressione **G** | Plano e cartões locais, sem executar testes ou alterar o produto |
| Começar um projeto novo | Salve a [especificação](../motor/exemplo/spec.md), selecione a raiz do clone e pressione **N** | Planejamento com **G** e execução local após **A** |
| Entender uma pausa | Use **I** para ver o histórico, **H** para a passagem V5 quando disponível e **D** para conferir novamente | Diagnóstico e orientação antes de retomar |

### Instalar no Windows

1. Tenha **Node.js 24 ou superior com SQLite** e **Git** no PATH. Para implementar com agentes, configure o **Codex CLI** autenticado com suporte ao App Server. Para receber atualizações assinadas, autentique o **GitHub CLI** com acesso de leitura a este repositório.
2. Abra a [release da Factory](https://github.com/glaucia86/agentic-software-factory/releases/latest), clique em **Source code (zip)** e use **Extrair tudo** em uma pasta fora dos seus projetos.
3. Execute **`Instalar.cmd`** na raiz extraída. O instalador termina sem iniciar uma sprint. Se o nome do atalho já estiver ocupado, use o caminho que o terminal indicar.
4. Procure **Agentic Factory** no menu Iniciar. O atalho com o ícone da fábrica consulta o canal de atualizações e abre o assistente. Se o Windows não permitir criar o ícone, abra `%USERPROFILE%\.agentic-factory\app\Agentic Factory.cmd`. Selecione a pasta principal do repositório.

A 0.5.0 é uma candidata. Confira a tag antes de instalar. O iniciador da 0.4.0 precisa de [migração após a publicação estável](atualizacoes.md). Para testar esta revisão sem alterar a instalação, use o ZIP portátil ou abra `Demonstracao.html` na raiz do código-fonte.

> [!IMPORTANT]
> Já existe um executor ativo? Mantenha o terminal que o iniciou e use **P**. Uma instalação nova preserva a sessão aberta. A supervisão continua enquanto o processo original estiver rodando.

### Do primeiro documento à primeira sprint

Use um projeto Git de confiança, com pelo menos um commit e a identidade do Git configurada. Salve o documento mais avançado que você já tem na raiz, em `docs/` ou em `.factory/`. Se a SPEC estiver fora do projeto, use **C**. A cópia é local e não acompanha mudanças futuras do original. Arquivos Markdown em UTF-8 podem ter de 21 a 72.000 caracteres. A Factory não substitui documentos existentes.

| Entrada disponível | O que a Factory prepara |
| --- | --- |
| `respostas-grill-me.md` | Gera um PRD para revisão com base nas decisões de produto |
| `PRD.md` | Apresenta os requisitos existentes para aprovação antes de gerar a especificação |
| `spec.md` | Aproveita a especificação e o PRD existente. Se faltar o PRD, prepara uma proposta para revisão |

Para revisar cada fase, pressione **N**. A Factory abre o painel, identifica sinais da stack, procura guias como `AGENTS.md`, verifica a presença de testes e CI e indica se há menções a MCP ou RAG. **C** permite anexar uma SPEC. **G** autoriza o planejamento com o modelo selecionado em **K**.

[Revise os dois documentos no terminal](fluxo-aprovacao.md). Digite **PRD** para aprovar os cenários de produto. Responda às questões técnicas uma por vez e confira a especificação consolidada. Digitar **SPEC** aprova essa versão e libera a geração das fatias. Durante a revisão, **Enter** pausa para edição.

Confira o Kanban e os arquivos `operacao/contexto.md` e `operacao/harness.md` dentro de `.factory/sprint-01/`. **Enter** preserva o plano e retorna ao menu. **A** autoriza a implementação e os testes.

Na preparação guiada, confira **[Antes de implementar](previa-0.4.1.md#antes-de-implementar)**. Cada cartão mostra dependências, guias no escopo, quantidade de provas planejadas e sugestões de teste. Por exemplo, para um cartão que salva dados, a Factory sugere reabrir o aplicativo pela entrada pública e verificar o estado salvo e as permissões. O painel distingue skills encontradas em disco das solicitadas ao Codex. Nenhuma skill é instalada durante a consulta.

O Doctor cria `.factory/` quando necessário. A primeira sprint nativa usa `factory-local/01`. Acesso ao GitHub para **atualizar a ferramenta** e autorização para **publicar o produto** são decisões separadas.

**G** permite revisar antes de executar. O planejamento remoto pode consumir cota. Com o Codex, a Factory solicita `to-tickets`, de Matt Pocock, se encontrar uma única cópia habilitada no catálogo do projeto. Sem uma escolha inequívoca, usa a orientação interna e exibe essa informação. Em ambos os casos, o motor valida o resultado e cria os arquivos locais. Nenhuma issue é publicada nessa etapa.

Abra `.factory/sprint-01/LEIA-ME.md`. Cada cartão em `tickets/T01.md`, `tickets/T02.md` e seguintes explica o resultado observável, as dependências, o teste de regressão e a prova de aceite. `implementation-slices.md` reúne o plano, `dependencias.json` registra as ondas e `contexto.json` identifica o método solicitado. **A** reutiliza o plano conferido. Na preparação guiada, uma pausa invalida a confirmação pendente. Depois que a pausa terminar, use **D** e **N** para [rever o plano salvo](previa-0.4.1.md#retomar-uma-decisão-de-planejamento). Se a base ou o documento mudar, a execução para e conserva os arquivos. Para escolher outro ID, consulte o [fluxo pela CLI](#planejar-antes-de-executar).

O planejamento busca um comportamento completo por janela nova, com margem antes de 60%. A telemetria real só fica disponível durante o turno. Quando a especificação requer instalação, serviços ou comandos fora do conjunto reconhecido, o plano fica disponível para conferência. Cada máquina precisa da sua própria configuração de Codex, das ferramentas da stack e das permissões do repositório. A pasta de uma sprint em andamento pertence ao clone de origem.

## Uma tarefa de ponta a ponta

No [exemplo do carrinho](../motor/exemplo/spec.md), duas canecas de R$ 5 aparecem como uma compra de R$ 5. O [plano](../motor/exemplo/plano.json) transforma o relato em duas observações públicas. `node cliente.mjs 2` deve exibir `Total R$ 10.00` e `node cliente.mjs 1` deve continuar exibindo `Total R$ 5.00`.

Esse par de provas define a entrega antes da primeira alteração. O agente reproduz o erro, faz a correção mínima e repete a jornada na versão que será revisada.

```mermaid
flowchart TD
    P["Revisar cenários de produto"] -->|"PRD aprovado"| Q["Resolver dúvidas técnicas"]
    Q --> A["Revisar a especificação consolidada"]
    A -->|"SPEC aprovada"| B["Fatias, dependências e recursos"]
    B -->|"Implementação autorizada"| C["Worktree da tarefa"]
    C --> D["Teste falha pelo motivo esperado"]
    D --> E["Correção e suíte local"]
    E --> F["Provas sobre o commit candidato"]
    F --> G{"Revisões independentes"}
    G -->|"Correção dentro do limite"| C
    G -->|"Decisão necessária"| H["Pausa com evidências"]
    G -->|"Aprovadas"| I{"Entrega configurada"}
    I -->|"Local"| J["Integrar na branch local"]
    I -->|"GitHub autorizado"| K["Abrir PR e conferir CI"]
    K --> L{"Regras atendidas?"}
    L -->|"Sim"| M["Merge na branch da sprint"]
    L -->|"Pendência"| H
    J --> N["Validar integração"]
    M --> N
    N --> O["Próxima tarefa ou aceite humano"]
```

**Revisões e implementação têm limites separados.** O plano pode usar de um a quatro revisores em paralelo. A construção começa em série. Duas tarefas só podem avançar juntas quando o plano permite e seus arquivos, testes, recursos e dependências são compatíveis. Use `ondas` para inspecionar essa decisão antes da execução.

**A versão revisada importa.** Verificação, Código, Segurança e Clareza avaliam a candidata. Um parecer vale para uma base, uma rodada e um SHA. Se o código muda, o histórico continua guardado e a nova candidata passa por novas revisões.

**A entrega padrão é local.** O modo GitHub exige autorização da fila, origem correspondente e checks definidos. As regras de risco e aprovação continuam valendo. O motor nativo deixa o aceite final e a integração em `main` para a pessoa responsável.

## Conferir a candidata no destino

Em uma sprint nativa com `validacoesFinais` planejadas, o último cartão integrado fica em **Entrega** até as verificações passarem no destino e uma pessoa aceitar o recibo correspondente. O executor para em `AGUARDA_ACEITE`. Use um clone local de confiança e um ambiente com autorização própria. Os comandos abaixo só registram provas. Eles não fazem chamadas de rede, implantação, publicação ou reversão.

O Doctor mantém o pedido visível em **Entrega** enquanto você reúne provas ou revisa um recibo. Copie cada critério do plano aprovado. Se o CLI ou o painel ocultar um trecho como “password reset”, a verificação continua usando o texto original.

No ZIP portátil, execute os comandos na raiz do projeto. Substitua `factory` por `node "/caminho/da/Factory/motor/fabrica.mjs"` e use o ID da sua sprint no lugar de `07`.

1. Rode `factory destino 07 preparar homologacao SHA256_DO_PACOTE` com o nome do ambiente autorizado e o SHA-256 em minúsculas do registro da compilação. O commit esperado vem da ponta integrada da sprint. Obtenha os valores esperados de forma independente da resposta do serviço.
2. Com a ferramenta de teste autorizada, confira a revisão servida, o pacote e o comportamento naquele ambiente. Salve a observação fora do Git. Repita os critérios exatos na ordem do plano, com `PASS` ou `FAIL` e uma observação breve para cada um. No critério em JSON, preserve quebras de linha e tabulações com `\n`, `\r\n` ou `\t`, como estão no plano. Escreva `observado` em uma única linha. Troque os valores do exemplo e registre o horário UTC com milissegundos após o preparo. Use `null` quando faltar o SHA ou o digest. Exclua links privados, dados pessoais e credenciais.

```json
{
  "ambiente": "homologacao",
  "sha": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "pacoteSha256": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  "http": 200,
  "observadoEm": "2027-01-01T10:00:00.000Z",
  "validacoes": [
    {"criterio": "Pendentes mostra A", "resultado": "PASS", "observado": "Só A ficou visível"},
    {"criterio": "Todas restaura os dois estados", "resultado": "PASS", "observado": "A aberta e B concluída"}
  ]
}
```

3. Rode `factory destino 07 registrar observacao.json`. Compare os SHAs completos, os digests e os resultados em `factory destino 07` ou reabra `factory dashboard 07` e selecione **Provas**. Uma resposta fora da faixa 2xx, uma versão ou ambiente diferente ou um critério ausente ou reprovado mantém o cartão aberto e devolve código 2. Uma entrada malformada devolve 1 e preserva o registro anterior.
4. Após a revisão, registre a decisão humana com `factory destino 07 aceitar RECIBO` ou `factory destino 07 recusar RECIBO`. Use o recibo completo exibido para a observação atual. Só é possível aceitar uma prova verificada. A recusa devolve 2. Um novo preparo ou uma observação mais recente reabre o cartão. Uma reversão exige nova prova.

O registro local em `.factory/sprint-07/execucao/destino.json` preserva observações e decisões anteriores. O recibo vincula os dados à sprint. A identidade de quem executou ou revisou o teste exige confirmação independente. O estado AFK original, as rodadas e os testes locais ficam intactos. Sprints sem verificações adiadas mantêm o fluxo existente.

## Como ler o painel

| Onde olhar | Pergunta que a tela responde |
| --- | --- |
| **Kanban** | Que cartões estão na fila, em construção, validação, entrega ou pausa? Quais já terminaram? Na coluna **Entrega**, acompanhe o PR, a CI e o pedido de merge até a confirmação da integração. |
| **Fluxo** e **Entrega** | Em que etapa está a tarefa? O PR abriu? O CI terminou? O merge foi verificado? |
| **Revisores** | Qual papel está trabalhando, quem pediu correção e quais pareceres já chegaram? |
| **Código** e **Provas** | Que linhas mudaram e qual comportamento foi testado nessa versão? |
| **Janela de contexto** e **Passagens** | Quanto contexto foi usado na última amostra? A próxima sessão confirmou a leitura? |
| **Sessões do cartão** | Quanto durou o turno? Quantos tokens de entrada vieram do cache quando houve medição? |
| **Doctor** | Qual causa foi detectada, que recuperação foi tentada e qual ação ainda falta? |

No motor nativo com telemetria, **50%** marca um checkpoint, **60%** pede a passagem e **65%** solicita a interrupção do turno. A medição pode chegar com atraso. A nova sessão lê a passagem e confirma o recebimento antes da remoção da cópia transitória. O histórico permanente continua na sprint.

Depois de duas trocas de sessão sem nova prova, a Factory pode dividir uma implementação local em duas etapas consecutivas. O teste de regressão já deve ter falhado pelo motivo esperado e permanecer congelado. O plano aprovado precisa ligar cada prova a um dos dois arquivos independentes, por exemplo `AC-001 [filtro.mjs] Exibir apenas tarefas abertas`. Cada parte exige um teste local distinto. Risco alto, recursos compartilhados, trabalho paralelo ou edições de produção em andamento impedem a divisão. O mesmo cartão conserva o limite de tentativas e passa por todas as provas e revisões.

Selecione outra tarefa para investigar e clique em **Seguir** para voltar à atual. Ative os alertas no navegador se quiser receber avisos locais e use **M** no terminal para alternar o som. Mantenha o link do painel privado.

### O que mudou desde a última visita

Na raiz do projeto, rode `node /caminho/da/factory.mjs --changes 01` com o ID da sprint. Confira primeiro as decisões pendentes, depois os resultados comprovados e as mudanças na fila. Cada resultado identifica o critério do próprio cartão quando há prova disponível. O teste de integração confirma a versão de destino. Se nada mudou, o resumo indica o último cartão e mantém o lembrete de aceite pendente. O lançador portátil guarda apenas hashes em `~/.agentic-factory/visits/`, separados por clone e sprint.

### Posso deixar o computador trabalhando?

Se a sprint já está em andamento, mantenha o terminal original aberto, o computador sem suspensão e a conexão disponível. Em outra janela, **P** acompanha a fila em leitura. Esse painel não inicia nem reinicia o executor.

| Sinal do controlador V5 | O que fazer |
| --- | --- |
| **Em execução** | O painel encontrou um sinal recente compatível com as reservas. O horário do último evento ajuda a conferir o progresso. |
| **Aguardando resposta** | Leia a pergunta no terminal original. Responda ali para continuar. |
| **Reserva presente** ou **Conferindo sinal** | Confira o terminal original. Uma reserva pode permanecer após uma interrupção. Preserve as travas e evite iniciar outro executor. |
| **Em pausa** | Consulte a passagem com **H**, quando disponível. Uma rodada excepcional não altera o limite da tarefa seguinte. |

## Quando a fila para

Leia a causa e a ação acima das teclas. A tela adapta as colunas à largura do terminal. [Veja como ficam as descrições longas](cli-eventos.png). Os eventos identificam hora local, tarefa quando disponível, agente, etapa e resultado. As linhas seguintes continuam o mesmo relato. A integração V5.2.3 reconhece mensagens específicas na cópia temporária da sessão assistida. Controladores externos podem apresentar a própria saída.

Com espaço e suporte a cores de 24 bits, o Fábio chega à fábrica, usa a chave, entra e acende a chaminé em cerca de 2,9 segundos. A abertura simplificada dura 1,35 segundo. **Espaço** pula a animação e **Ctrl+C** sai. Terminais menores ou com menos cores usam uma versão compacta. A animação exige um terminal interativo com pelo menos 26 colunas e 10 linhas. Ela fica desativada em CI, com saída redirecionada, `TERM=dumb`, `FACTORY_MOTION=0`, `NO_COLOR` ou `FORCE_COLOR=0`.

Na [preparação guiada](previa-0.4.1.md#terminal), **N** abre a revisão do contexto. **1 a 4** alternam entre resumo ou cartões, provas, skills e eventos. **E** segue a sugestão do Fábio sem autorizar nenhuma ação. **O** abre os ajustes visuais. Use `FACTORY_VIEW=log` para manter os eventos em texto corrido.

![Exemplo da saída do Doctor no projeto fictício Aurora, com o limite de construção atingido e a consulta disponível em H.](terminal.png)

Quando o controlador confirma o limite, **LIMITE_V5** identifica a rodada e preserva as evidências. Use **H** para ler a orientação local. Nessa tela, **A** apenas acompanha a fila. Uma passagem inconsistente continua bloqueada como **V5_DIVERGENTE**. A prévia usa um projeto fictício e as cores variam com o terminal.

O Doctor compara reservas, estado salvo, Git e evidências antes de executar uma recuperação. **AFK** significa *away from keyboard*. O supervisor pode conduzir a fila sem acompanhamento contínuo enquanto as condições autorizadas forem atendidas.

| Situação | O que o Doctor faz | O que cabe a você |
| --- | --- | --- |
| Já existe um executor ou uma reserva incerta | Preserva a execução e as reservas | Acompanhe com **P**. Confirme o dono da reserva se a situação persistir |
| Falta confirmação de leitura de um ou mais revisores | Confere o lote e solicita só os papéis pendentes quando a causa é comprovada | Acompanhe os pareceres da mesma candidata |
| Cache gerado reconhecido | Guarda os arquivos elegíveis com recibo e confere o resultado | Consulte **I** se quiser ver o que foi movido |
| Indisponibilidade temporária prevista no perfil | Espera e reconcilia antes de uma nova tentativa | Intervenha apenas se a falha persistir e houver um aviso |
| Limite esgotado, pausa manual, prova ausente ou causa ambígua | Mantém o checkpoint e informa o motivo | Confira **I**, **H** quando disponível e as provas antes de decidir |

**Limite de rodadas atingido** no adaptador privado V5 indica que a fila está pausada. Use **Ler pareceres** para conferir os pedidos de correção ou **Ver passagens** se nenhum parecer estiver confirmado. No fim da rodada excepcional, preserve as evidências e não repita a construção. Abrir o painel em leitura não concede outra rodada.

O supervisor tem até seis operações de recuperação por tarefa. As rodadas de implementação têm outro limite. Reiniciar a janela preserva os recibos. Atualizar a ferramenta também preserva essa contagem.

<details>
<summary><strong>Teclas disponíveis no terminal</strong></summary>

Algumas opções aparecem somente quando o diagnóstico ou o controlador oferecem aquela ação.

| Tecla | Ação |
| --- | --- |
| **N** / **C** / **G** | Preparar um projeto com orientação, anexar uma SPEC ou gerar o plano de uma entrada nova |
| **A** | Abrir o painel e supervisionar de acordo com o diagnóstico |
| **P** | Observar uma sprint em leitura |
| **D** / **F** | Repetir o diagnóstico ou conferir a estrutura local |
| **I** / **H** | Consultar incidentes ou ler o próximo passo da coordenação V5 |
| **E** / **M** | Conferir ferramentas e skills ou alternar o som |
| **R** / **V** | Guardar caches elegíveis ou restaurar um recibo compatível |
| **U** | Gerenciar atualizações e restauração da versão instalada |
| **L** | Mostrar o endereço privado quando o terminal estiver aguardando com o painel aberto |
| **Enter** | Voltar ao menu do mesmo projeto depois da devolução do terminal. O painel permanece disponível na sessão interativa |
| **B** | Trocar de projeto quando o menu oferecer essa opção. Cancelar a seleção mantém o projeto atual |
| **S** | No menu interativo, solicitar a saída e confirmar com outro **S**. Enter cancela |
| **X** | Conferir uma exceção compatível da V5. A execução exige confirmação escrita |

</details>

## Onde ficam o trabalho e a memória

| Local | Conteúdo |
| --- | --- |
| `.factory/review-01/` | Rascunhos locais da revisão em andamento |
| `.factory/sprint-01/` | PRD, especificação, entrevista técnica, aprovações, `implementation-slices.md`, `dependencias.json`, `plano.json` e cartões da sprint nativa |
| `.factory/wt/` | Worktrees das tarefas |
| `.factory/sprint-01/execucao/` | Estado, eventos, evidências e `HANDOFF-SESSION.md` |
| `.factory/handoff.md` | Passagem transitória de uma pausa geral do motor nativo |
| `%USERPROFILE%\.agentic-factory\projects` | Perfis e recibos privados por clone |
| `%USERPROFILE%\.agentic-factory\app` | Versões instaladas, canal de atualização e restauração |

## Planejar antes de executar

No PowerShell, parta da raiz de um projeto de confiança. Ajuste o primeiro caminho para a pasta extraída da Factory e use um identificador de sprint livre. O comando `planejar` usa o provedor autorizado para o projeto e pede as duas aprovações em um terminal interativo.

```powershell
$factory = 'C:\Ferramentas\agentic-software-factory-0.5.0\motor\factory.cmd'
& $factory doctor --env
& $factory planejar 07 .\spec.md
& $factory conferir 07
& $factory ondas 07
```

Revise o plano, as provas e os comandos da sprint. Quando quiser autorizar a execução local, rode `& $factory afk 07 --doctor`. A CLI acima usa a versão da pasta extraída. O atalho instalado acompanha as atualizações.

## Adaptar a outros projetos

O fluxo é compartilhado. Cada projeto define seus comandos, contratos e evidências.

| Cenário | O que verificar cedo | Referência executável |
| --- | --- | --- |
| Regra de negócio | Comportamento visível e regressão no caso vizinho | [Carrinho](../motor/exemplo/plano.json) |
| RAG | Origem do trecho, ambiguidade e ausência de evidência com corpus sintético | [Testes de recuperação](../motor/exemplo/contratos/rag.test.mjs) |
| MCP | Argumentos da ferramenta, erros de transporte e repetição indevida com transporte simulado | [Testes do cliente](../motor/exemplo/contratos/mcp.test.mjs) |
| Vários repositórios | Ordem entre serviços e recursos compartilhados | [Manifesto de workspace](../motor/exemplo/factory.workspace.json) |

Os exemplos de RAG e MCP usam dublês locais. A qualidade de um índice real, o comportamento de um servidor externo e os ensaios em aparelho exigem provas próprias. O modo multi-repo produz um plano e observação conjunta. Cada repositório mantém sua autorização de entrega.

## Atualizações e desenvolvimento

O atalho **Agentic Factory.cmd** consulta a release estável ao abrir. Para versões posteriores à instalação inicial, o canal exige um pacote assinado por um editor confiável. A instalação mantém versões lado a lado. Sem acesso ao GitHub, a versão local continua disponível.

- [Configurar a assinatura, verificar o canal e restaurar uma versão](atualizacoes.md)
- [Guia do motor, do planejamento ao aceite](../motor/GUIA-DA-FACTORY.md)
- [Detalhes da CLI, dos perfis e da compatibilidade V5](../motor/README.md)
- [Regras de operação e recuperação](../motor/OPERACAO.md)

Os módulos novos em `src/` usam TypeScript 7 em modo estrito. Os nomes internos seguem em inglês e a interface em português. A migração do motor JavaScript é gradual. O instalador executa o código gerado com Node.js. A prévia mantém os formatos de estado e de comunicação existentes.

Para validar o código em um clone da Factory, use Node.js 24+, Git e Python 3. A suíte completa inclui simulações que dependem de Linux e um teste de atalho exclusivo do Windows. Inclua novos módulos gerados no índice Git antes de preparar o manifesto privado.

```sh
npm ci --ignore-scripts
npm run build:check
npm test
npm run preview
npm run preview:cli
```

O último comando gera `dist/Agentic-Software-Factory-Preview.zip` por uma lista explícita de arquivos. A prévia é portátil, sem canal de atualização nem controlador legado. O repositório e o pacote npm permanecem privados.

**Para experimentar no Windows**, extraia o ZIP em uma pasta nova e abra `Verificar Windows.cmd`. A [verificação local](previa-0.4.1.md#verificar-a-prévia-no-windows) cria um projeto descartável e testa o cancelamento, a exclusão de `.factory/` pelo Git e a pausa manual. Não exige login. Para abrir o menu de um projeto de teste, arraste a pasta dele para `Agentic Software Factory.cmd` ou abra o lançador e selecione a pasta.

**Para medir o servidor do painel**, rode `npm run measure -- 12` no clone de desenvolvimento. O [ensaio de 12 minutos](previa-0.4.1.md#servidor-do-painel) usa dados fictícios e um diff real do Git. O relatório reúne latência e memória sem registrar caminhos ou o endereço do painel.
