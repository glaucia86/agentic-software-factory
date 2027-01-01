# Revisão de PRs e releases

[English](agent-releases.md) · **Português do Brasil** · [Como contribuir](../CONTRIBUTING.pt-BR.md)

Use `feat/doctor-windows-041` para prévias. Para uma candidata estável, abra uma PR da prévia verificada para a `main` em branch própria. Siga a [lista de publicação](releases.pt-BR.md) só após aprovação da mantenedora, merge e sucesso no push exato.

## Antes de enviar uma PR

Comece com uma issue aberta neste repositório, inclusive para rascunhos. Confira escopo e critérios de aceite antes de criar a PR. Inclua `Refs #N` na descrição. Use o [guia de contribuição](../CONTRIBUTING.pt-BR.md) para classificar o impacto SemVer e atualizar a documentação bilíngue. Mantenha a issue aberta enquanto faltar comprovar algum critério.

Em uma cópia limpa do commit exato, instale as dependências de desenvolvimento conforme o guia de contribuição. Execute as verificações nessa cópia, incluindo a de contexto.

```sh
git status --short
git rev-parse HEAD
npm run check:context
```

Confira se o status está vazio e se o SHA é o esperado. Registre o SHA, o resultado e o que ficou sem teste. Se o comando faltar ou falhar, resolva a pendência antes de seguir. Após enviar a PR, confira a verificação de contexto no [Actions](https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml). O resultado local sozinho é insuficiente.

## Antes de recomendar a ordem de aprovação

1. Atualize a lista de PRs abertas. Compare os SHAs da base e da ponta de cada PR, dependências, arquivos e comportamentos alterados. Priorize os pré-requisitos. Sinalize sobreposições e explique qual PR precisa de nova revisão após o primeiro merge.
2. Deixe rascunhos, conflitos e dependências pendentes fora da fila de aprovação. Para cada candidata, inclua links para a PR e a execução bem-sucedida de **Factory PR gate** que testou essa ponta com a base atual. O merge temporário de teste pode ter SHA próprio.
3. Se uma das revisões mudar, confira novamente o diff e o CI antes de recomendar a aprovação. Uma aprovação isolada nunca dispara uma publicação.

## Após o merge da mantenedora na branch de prévia

1. Confira os IDs da Factory pública e da proprietária. Confira se o commit resultante do merge corresponde à execução de **push** na branch de prévia. Um push direto por si só não autoriza uma prévia. Aguarde sucesso no Windows, no Linux e nos três testes de plataforma do Tauri. **Factory PR gate** roda apenas nas PRs.
2. Antes de criar a tag, repita os comandos acima em uma cópia limpa do SHA exato do merge. Confirme a verificação de contexto na mesma execução de push. Pare se a prova faltar, falhar ou divergir, mesmo que um commit posterior tenha passado.
3. Confira as tags e [releases](https://github.com/glaucia86/agentic-software-factory/releases), inclusive rascunhos. Use uma única **pré-release** pública por merge elegível, com a tag `v0.4.1-preview.N` nesse SHA e o próximo número livre da sequência. Se já foi publicada, pare. Se houver tag ou rascunho, confirme o SHA antes de retomar. Nunca mova tags, duplique prévias ou selecione **Latest**.
4. Confira se a tag publicada aponta para o SHA do merge e se a release estável continua intacta. Nunca rode `npm run publicar` nem anexe `factory-release.json` na prévia.

## Notas da versão

Use uma tag e um único texto com **English** primeiro e **Português do Brasil** em seguida. Em cada idioma, informe quem é afetado, o que mudou, como reproduzir o resultado e o que falta verificar. Inclua links para a PR, o commit do merge e a execução bem-sucedida de push. Omita logs e dados privados.

Explique como voltar à versão anterior. Feche a prévia e reabra a compilação anterior verificada na pasta dela. O motor instalado permanece intacto. Reverter uma mudança integrada requer outra PR com revisão.
