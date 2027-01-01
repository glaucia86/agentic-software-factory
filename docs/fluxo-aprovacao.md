# Revisar a sprint antes de escrever código

[Guia de operação](operations.pt-BR.md#do-primeiro-documento-à-primeira-sprint) · [English](approval-flow.md)

O documento de requisitos de produto (PRD) descreve o que a pessoa deve conseguir fazer. A especificação (SPEC) define como implementar e verificar esse comportamento. **Uma pessoa aprova as duas versões no terminal nativo antes da geração de fatias.** Iniciar a implementação exige uma decisão separada.

## Acompanhe uma decisão

Imagine duas tarefas no Playground. A está aberta e B está concluída. A pessoa quer ocultar as concluídas. Uma implementação que exclui B parece funcionar no primeiro filtro. O erro só aparece ao voltar para **Todas**.

| No terminal | O que conferir | Como avançar |
| --- | --- | --- |
| **K** e depois **N** | Confira qual provedor pode receber contexto do projeto, rascunhos e respostas. Revise o projeto e seus guias. | Pressione **G** para permitir o planejamento. |
| Revisão de produto | **AC-001** mostra apenas A em Pendentes. **AC-002** recupera A e B em Todas, com os estados originais. | Leia a versão exibida e digite **PRD**. |
| Entrevista técnica | Como preservar a coleção ao filtrar? Uma lista derivada mantém B disponível. | Responda com suas palavras. A Factory faz uma pergunta por vez, com uma recomendação e o motivo. |
| Revisão técnica | Confira se a SPEC consolidada cobre tanto o filtro quanto a volta para Todas. Verifique escopo, falhas, contratos e provas. | Digite **SPEC** para liberar a criação das fatias. |
| Plano | Revise os arquivos permitidos, as dependências, o risco e os comandos de teste de cada cartão. | **Enter** guarda o plano para depois. Quando disponível, **A** autoriza a implementação e os testes locais. |

Confira o caminho exibido e o SHA-256 antes de aprovar. Se o terminal ocultar algum trecho, leia o arquivo local. Durante uma revisão ou pergunta, **Enter** pausa o fluxo. Edite o rascunho no caminho indicado e reabra o guia. A Factory confere as versões de novo. Alterar um PRD aprovado exige rever a decisão de produto e o trabalho técnico que depende dela.

## Comece com o que você já tem

Use uma cópia de cada arquivo disponível na raiz do projeto, em `docs/` ou em `.factory/`. Mantenha a entrevista original privada. Para experimentar, prefira um clone descartável com dados fictícios.

- Com `respostas-grill-me.md`, a Factory pede um PRD com cenários de aceite em Gherkin.
- Com `PRD.md`, comece pela revisão de produto. Depois da aprovação, a Factory prepara a SPEC.
- Com `spec.md`, a Factory reaproveita o rascunho técnico. Se faltar o PRD, confira os requisitos de produto que ela propõe a partir da SPEC. Mesmo com os dois documentos prontos, as duas aprovações continuam obrigatórias.

Em um clone novo, se as únicas mudanças forem esses documentos ainda fora do Git, o `doctor` pode mostrar **AGUARDANDO · DOCUMENTO_LOCAL**. Pressione **N** no menu do projeto para conferir o conteúdo. O diagnóstico não autoriza edição nem execução. Se também houver mudanças de código, preserve-as antes de começar.

Se houver divergência explícita nas regras de aceite, compare os dois trechos e escolha a regra aplicável à cópia de planejamento. As duas aprovações continuam separadas dessa escolha.

Para escolher outro ID de sprint, rode `node /caminho/para/motor/fabrica.mjs planejar 07 ./spec.md` na raiz do projeto, em um terminal interativo. Para importar um plano existente, coloque o `PRD.md` junto da SPEC e use `node /caminho/para/motor/fabrica.mjs importar 07 ./spec.md ./plano.json`. A importação exige as duas revisões locais e dispensa a entrevista com o modelo. Confira os comandos do plano importado antes de autorizar a execução.

As etapas podem solicitar `to-prd`, [`create-specification`](https://github.com/github/awesome-copilot/tree/main/skills/create-specification), [`grill-me`](https://github.com/mattpocock/skills) e `to-tickets`. A especificação gerada usa um cabeçalho YAML e onze seções numeradas. A entrevista técnica procura decisões em aberto e pode terminar sem perguntas. Cada revisão admite até 16 perguntas e 2.000 caracteres por resposta.

Com o Codex, a Factory só solicita uma skill quando encontra uma única entrada habilitada para a etapa. Em outros provedores de planejamento ou quando a skill está ausente ou duplicada, usa instruções internas. Uma solicitação registra a intenção de uso. O provedor pode não ter seguido a skill. O planejamento não instala skills nem publica issues.

## Confira as provas

A primeira sprint guiada usa `.factory/review-01/` para a revisão local e `.factory/sprint-01/` para o plano salvo. Mantenha os dois diretórios privados. O provedor de planejamento escolhido pode receber o material autorizado com **G**.

| Arquivo salvo | O que conferir |
| --- | --- |
| `PRD.md`, `spec.md`, `respostas-grill-me-tech.md` | Conteúdo revisado e decisões da entrevista técnica |
| `aprovacoes.json` | Versões dos documentos aprovados |
| `contexto.json` | Etapas que solicitaram skills ou usaram instruções internas |
| `implementation-slices.md`, `tickets/T01.md`, `dependencias.json` | Cobertura dos requisitos por cartão e tarefas que podem avançar em paralelo |

Se o PRD ou a SPEC apontarem para um `respostas-grill-me.md` ausente na sprint, o `LEIA-ME.md` orienta a consulta ao original. A Factory preserva o link e não busca uma entrevista apenas por ela estar mencionada no documento.

Siga um cenário desde `AC-001` até `REQ-001`, `TEST-001` e o cartão correspondente. Esses vínculos mostram a cobertura prevista no plano. Para verificar a implementação, procure um teste que falhou pelo motivo esperado na base e passou na candidata. Confirme também o resultado na versão integrada. Uma prova local não concede permissão para publicar ou fazer merge.

Em um teste de integração com Node.js, a prova pode exibir até três nomes de testes aprovados. Se o executor listar apenas arquivos, o resumo sinaliza a ausência da descrição do comportamento. Confira o resultado nas provas de aceite e nas saídas observadas.

Ao executar `node --test` diretamente com o formato padrão spec ou TAP, inclua um identificador único de aceite no nome do teste. Se houver testes ignorados ou pendentes, a Factory procura esse identificador em um teste executado com o resultado esperado. O título de uma suíte ou um teste ignorado não comprovam o comportamento. Uma execução sem testes aprovados não vale como sucesso, mesmo com código de saída zero. Outros executores podem precisar de verificações próprias.

Se o Git apontar apenas espaços no fim das linhas em arquivos editáveis da aplicação, o autor recebe as localizações e pode corrigir dentro do limite de tentativas do cartão. A Factory repete as provas antes do commit. Repetir o mesmo problema nos mesmos arquivos bloqueia o cartão. Alterações em testes congelados e outras falhas do Git ainda exigem investigação.

Em um clone do código da Factory com Node.js 24+ e Git, rode o [ensaio isolado](../testes/approval-journey.test.mjs) com `node --test testes/approval-journey.test.mjs`. O ensaio simula o provedor e as respostas humanas. O Git e as verificações com Node são reais e exercitam o filtro em um clone temporário, incluindo a volta para Todas. O aceite final continua pendente.
