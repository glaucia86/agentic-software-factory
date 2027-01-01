# Como a Factory executa uma sprint

[English](ARCHITECTURE.md) · **Português do Brasil** · [Visão geral](README.pt-BR.md) · [Guia de operação](docs/operations.pt-BR.md) · [Tratamento de dados](SECURITY.pt-BR.md)

**Prévia privada 0.4.1 · Controlador nativo**

A Factory mantém a sprint no clone Git que você abriu. Cada cartão liga um requisito a um teste, um commit candidato, quatro pareceres e uma verificação após a integração. É possível conferir esse percurso mesmo depois que a sessão do modelo termina.

## Componentes e fronteiras de confiança

As linhas contínuas mostram o fluxo local de controle e dados. As linhas pontilhadas indicam acessos que exigem autorização própria. Um modelo ou uma ferramenta pode rodar na máquina ou usar um serviço remoto.

```mermaid
flowchart TB
    subgraph device["No seu computador"]
        cli["CLI e Doctor"] --> control["Controlador nativo"]
        profile[("Preferências e permissões")] --> control
        control <--> work["Worktrees Git e testes"]
        control <--> state[("Estado e provas da sprint")]
        state --> ui["Painel local ou desktop"]
    end
    control -.-> model["Modelo de planejamento ou Codex"]
    control -.-> remote["PR e CI no GitHub"]
    ui -.-> tool["Ferramenta MCP autorizada"]
    classDef controller fill:#153C54,stroke:#153C54,color:#FFFFFF,stroke-width:2px
    classDef storage fill:#E7F5F0,stroke:#237660,color:#103D32
    classDef adapter fill:#FFF3DC,stroke:#9A651F,color:#59390D
    class control controller
    class profile,state storage
    class model,remote,tool adapter
```

| Fronteira | O que conferir |
| --- | --- |
| [Projeto e sistema operacional](motor/lib/provas.mjs) | Um worktree separa arquivos e branches. Testes, scripts de compilação e hooks do projeto ainda podem usar sua conta do sistema operacional. Use clones de confiança e dados fictícios. |
| [Acesso aos modelos](src/lib/connections.mts) | Um clone novo começa sem modelo autorizado. Escolha provedor e finalidade em **K**. O planejamento em modo de leitura pode enviar dados para fora da máquina. O Codex pode ler outros arquivos do projeto. A implementação nativa sem supervisão exige autorização explícita para o Codex. |
| [Painel ao vivo](motor/lib/dashboard.mjs) | O servidor local confere um valor exclusivo da sessão. Mantenha a URL privada. A sessão permite consultar provas, ajustar acessos existentes e chamar ferramentas já autorizadas mediante confirmação. Novas permissões exigem a CLI. Fechar a [janela desktop](docs/studio-desktop.md#atelie) encerra a visualização local e preserva as execuções independentes. |
| [Entrega](motor/lib/github.mjs) | A execução guiada usa uma branch local. Uma execução com GitHub exige destino explícito e permissão para o repositório. Na opção **Até o PR**, uma pessoa faz o merge. Mesmo com permissão de merge, continuam valendo as revisões, a CI e as regras do repositório. |

## Do documento à decisão

1. **Confira as entradas.** O [seletor da entrada guiada](motor/lib/doctor/entrada.mjs#L59-L104) busca na raiz do clone, em `docs/` e em `.factory/`. A prioridade é `spec.md`, depois `PRD.md` e por último `respostas-grill-me.md`. Duas cópias do mesmo tipo interrompem a seleção. Se houver SPEC e PRD, a Factory lê ambos. Ela compara [regras de aceite curtas e explícitas](testes/source-choice.test.mjs#L127-L142) sobre o mesmo assunto. Se houver conflito, [escolha a regra](motor/lib/doctor/entrada.mjs#L38-L56) para as cópias de trabalho ou cancele.
2. **Revise os documentos.** **G** permite planejar com o provedor escolhido. Uma [pausa manual](testes/plan-base.test.mjs#L187-L225) no início de uma etapa impede o envio daquele pedido e preserva o marcador de pausa. No terminal, uma pessoa [aprova o PRD, responde a eventuais dúvidas técnicas e aprova a SPEC](docs/fluxo-aprovacao.md) antes de a Factory gerar fatias. O [registro da revisão](motor/lib/approval.mjs#L283-L298) vincula as versões em `aprovacoes.json`.
3. **Revise o plano.** Confira a base, os arquivos permitidos, os comandos, as dependências e os critérios de aceite antes de autorizar a execução local com **A**. Ao reabrir um plano salvo, a Factory confere as entradas registradas.
4. **Isole a mudança.** O [agendador](motor/lib/paralelo.mjs) normalmente executa um cartão por vez. O plano pode permitir dois cartões compatíveis em worktrees separados. O controlador reaplica o teste e a mudança do segundo cartão em etapas distintas sobre a base atualizada. Nessa base, repete a verificação e a revisão.
5. **Resolva as falhas.** O [controlador](motor/lib/fluxo.mjs#L73-L80) admite até três rodadas. Uma segunda ocorrência da mesma causa pode bloquear o cartão antes disso. Uma pausa (`PAUSADA`) preserva o ponto de retomada. Um bloqueio (`BLOQUEADA`) exige reconciliação. Se a sprint continuar como `RODANDO` após uma saída inesperada, [confira a última execução](motor/lib/fluxo.mjs#L93-L98) antes de iniciar outra sessão de escrita.

### O que as provas demonstram

No [exemplo do carrinho](motor/exemplo/spec.md), o cliente deve ver **R$ 10 por duas canecas de R$ 5**. No [plano](motor/exemplo/plano.json), o T01 usa `node cliente.mjs 2` para conferir o total. O [teste rápido](motor/exemplo/base.test.mjs) só verifica preços unitários. Consulte `execucao/T01/provas-<sha>.json` para encontrar o resultado das duas canecas.

| Etapa | Provas e limites |
| --- | --- |
| Antes da correção | O teste RED precisa falhar pelo motivo esperado. A Factory registra o hash do teste. A falta de uma dependência não demonstra o erro no preço. |
| Candidata | A [verificação](motor/lib/provas.mjs#L184-L201) exige que o mesmo teste passe, executa a suíte e confere cada critério. `provas-<sha>.json` vincula as provas à base e à candidata. O teste de reversão recupera a árvore da base em um índice Git temporário. A recuperação de dados da aplicação exige prova própria. |
| Revisão | `revisao-<sha>.json` reúne pareceres de verificação, código, segurança e clareza. A aprovação exige quatro sessões independentes entre si e de quem implementou a mudança. Cada parecer precisa identificar a mesma base e candidata, dar nota 5/5 e indicar zero bloqueios. Mudar a candidata exige nova revisão. |
| Integração | O destino é `factory-local/<id>` ou a branch autorizada `sprint/<id>` no GitHub. O [controlador](motor/lib/fluxo.mjs#L419-L446) confere a ponta do destino e compara a árvore Git com a revisada. Executa o teste rápido, ou smoke, **no worktree local do cartão**. `resultado.json` relaciona `sha`, `integrada` e `smoke`. O merge pode gerar outro SHA com a mesma árvore. |
| Aceite | `VERIFICADA_LOCAL` indica verificação local. `INTEGRADA` registra integração remota. O comportamento em serviço implantado ou dispositivo exige prova naquele ambiente. Em `AGUARDA_ACEITE`, consulte a [lista final](motor/lib/fluxo.mjs#L550-L555) em `CANDIDATA.md`. Para critérios adiados, [valide a versão servida e o comportamento](docs/operations.pt-BR.md#conferir-a-candidata-no-destino). A decisão humana sobre o recibo fica em `execucao/destino.json`. A publicação exige autorização própria. |

## Onde fica a memória

Em uma sprint guiada, comece por `.factory/sprint-01/`. A [demonstração da CLI](motor/lib/demo.mjs) usa `sprint-piloto` num clone temporário com agentes simulados e operações Git reais.

| Local | Conteúdo e ciclo de vida |
| --- | --- |
| [Pasta da sprint](motor/lib/base.mjs#L171-L191) | `origem.json` identifica a fonte da entrada guiada, a branch, a revisão e os hashes. `spec.md`, `plano.json`, `dependencias.json`, `implementation-slices.md` e `tickets/` descrevem o trabalho salvo. Os documentos derivados dependem da entrada escolhida. |
| [Pasta de execução](motor/lib/fluxo.mjs#L54-L72) | `execucao/estado.json` guarda o ponto de retomada atual. `HANDOFF-SESSION.md` é o resumo para leitura. Ambos são atualizados à medida que o trabalho avança. `eventos.jsonl` acumula eventos. Os registros de pausa (`PAUSA-<versão>.json`), as provas de cada cartão e a lista final permanecem após a sessão. |
| [Git e worktrees](motor/lib/base.mjs#L52-L82) | `.factory/wt/` contém as cópias de trabalho. O Git mantém branches e commits separadamente. Travas no diretório comum do Git protegem operações em andamento. Antes de repetir uma execução interrompida, confira o processo, a branch, a ponta e os efeitos pendentes. |
| [Perfil do usuário](motor/lib/perfil-io.mjs) | Em `~/.agentic-factory/`, `cli-visual.json` guarda preferências. `projects/<id>/` pode conter `project.json`, recibos de execução em `runs/` e [registros de recuperação do Doctor](motor/lib/doctor/memoria.mjs) em `incidentes/`. Algumas recuperações preservam uma cópia do estado para comparação. Um recibo incompleto pode impedir outra tentativa. [`supervisao.sqlite`](motor/lib/doctor/reserva.mjs) coordena a supervisão com uma trava de processo. |
| [Conexões](src/lib/connections.mts) | `~/.agentic-factory/connections/<id>/policy.json` guarda permissões. `last-request.json` substitui o recibo da tentativa anterior de inferência. Registra horário, finalidade, provedor, revisão da política e tamanho do pedido em bytes. O recibo não comprova tudo que o cliente leu ou enviou. |
| [Ateliê de instruções](motor/lib/studio.mjs#L71-L104) | Na pasta de conexões, `studio.json` guarda versões locais das regras e anotações. `studio-next.json` reserva uma versão para um novo plano guiado. Salvar o plano consome a reserva e conserva a versão escolhida no plano. Recomendações e observações registradas não autorizam entregas. |

### O que permanece após a troca de sessão

- **Uso do contexto.** Com [telemetria válida do Codex](motor/lib/codex.mjs#L127-L142), a Factory registra um ponto de controle aos 50%, pede a conclusão da etapa aos 60% e solicita a interrupção aos 65%. Uma medição pode chegar atrasada ou saltar um limite. Sem medição válida, o [resultado do turno](motor/lib/codex.mjs#L212-L224) pede que a sessão seja liberada. O motor abre outra sessão de escrita quando necessário. Esses limites não demonstram ganho de desempenho sobre a compactação automática.
- **Passagem por cartão.** O resultado `HANDOFF` gera `execucao/<cartão>/<papel>/handoff.md`. A nova sessão precisa corresponder à etapa, rodada, versão e inventário do worktree e confirmar o identificador de leitura. A Factory [registra a sessão que recebeu a passagem, o hash e a hora antes de retirar o arquivo temporário](motor/lib/troca.mjs#L25-L53). Se faltar confirmação, preserva o arquivo. A [recuperação](motor/lib/fluxo.mjs#L186-L213) pode tentar outra sessão de leitura. Após [duas passagens sem avanço verificado](motor/lib/fluxo.mjs#L222-L235) no mesmo papel, a Factory bloqueia a execução, salvo se o implementador atender aos critérios de [uma única subdivisão local](motor/lib/subdivisao.mjs#L41-L73) dentro do orçamento existente.
- **Passagem para o operador.** Uma pausa ou bloqueio pode gerar `.factory/handoff.md` e `handoff.controle.json`. A [retomada correspondente ou o hook opcional da sessão](motor/lib/handoff.mjs#L61-L95) pode consumir esse par. O resumo da sprint e as provas permanecem.
- **Contexto temporário.** A [prévia de uma chamada MCP](src/lib/mcp.mts#L270-L320) expira em um minuto. Uma leitura oferecida explicitamente ao planejamento interativo fica na memória do processo por até cinco minutos e é consumida uma vez. Documentos derivados podem conservar esse conteúdo.

### Retenção e clientes externos

A exclusão do Git evita incluir os arquivos nas operações usuais de preparação de commits. Backups, sincronização e outros processos da sua conta ainda podem copiá-los. Preserve o clone original e os recibos enquanto houver trabalho ativo. Ao encerrar o projeto, revise separadamente worktrees, provas locais, perfis, backups e registros externos. A prévia não define prazo automático de retenção para os registros da sprint.

O Codex e os demais clientes controlam o próprio histórico e a autenticação. Chaves dedicadas de API usam a [proteção de credenciais do sistema operacional](src/lib/provider-access.mts), separada do registro de permissões. A retenção do provedor, os registros do GitHub e os logs dos servidores de ferramentas seguem políticas próprias. Revogar um acesso local não recolhe dados já enviados. Os [tokens de entrada em cache](src/lib/telemetria.mts#L21-L52) medem o reaproveitamento informado para aquele turno. Uma medição ausente permanece desconhecida. O uso de cache não prova que o modelo reteve ou seguiu um requisito.

[Testes da passagem de sessão](motor/tests/supervisao.test.mjs#L198-L226) · [Limites com servidor simulado](motor/tests/fabrica.test.mjs#L36-L51) · [Guia de engenharia](docs/engineering.pt-BR.md)
