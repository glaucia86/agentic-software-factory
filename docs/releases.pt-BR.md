# Lista de verificação da release

[English](releases.md) · [Histórico](../CHANGELOG.pt-BR.md) · [Atualização e restauração](atualizacoes.md)

## Pré-release pública

Siga o [guia da prévia](agent-releases.pt-BR.md) após a mantenedora integrar pessoalmente uma PR autorizada em `feat/doctor-windows-041`. Exija sucesso no **Factory PR gate** da PR revisada e nas verificações de **push** do SHA exato do merge. Confira a validação de contexto nesse push e repita `npm run check:context` em uma cópia limpa do mesmo commit. Pare se faltar uma prova ou houver divergência.

Confira tags, releases e rascunhos existentes. Use uma única pré-release `v0.4.1-preview.N` por merge elegível. Verifique se a tag aponta para esse SHA. Inclua notas em inglês e português do Brasil. Mantenha **Latest** na versão estável. Nunca rode o publicador estável nem anexe `factory-release.json` à prévia.

## Release estável assinada

Publicar uma release assinada pode atualizar as instalações existentes na próxima abertura. O [publicador](../canal/publicar.mjs) cria a tag estável. Criar essa tag antes impede a publicação.

### Antes de publicar a versão estável

- [ ] Combine a versão, o público, a pessoa responsável pela restauração e o escopo. Descreva como atualizar, o que muda e as limitações nos dois históricos. Confira permissões, avisos de terceiros e direitos de distribuição.
- [ ] Confira o **Factory PR gate** da revisão aprovada e todo o **push** do merge exato na `main`. Repita `npm run check:context` e `node canal/preparar.mjs --conferir` nesse SHA limpo. Confira as versões de CLI, desktop e pacotes, plataformas, testes pulados, os dois READMEs, ambos os históricos e o manual bilíngue do site.
- [ ] Siga o [procedimento de manutenção](atualizacoes.md). O publicador exige uma `main` local limpa no mesmo commit do remoto público, uma tag `vX.Y.Z` livre, uma versão superior e a identidade de assinatura configurada. Mantenha o material de assinatura fora das execuções de PR.
- [ ] Obtenha aprovação explícita para publicar. O fluxo de revisão não publica versões.

### Registro da release estável

Revise o texto bilíngue em `docs/release-notes/vX.Y.Z.md` antes do merge. O publicador confere a PR integrada, os testes da revisão final e o push daquele merge, e inclui links para as duas execuções nas notas. Verifique o contexto da tag após a publicação.

Às vezes o GitHub Actions retorna `pull_requests: []` após o merge. Só nesse caso o publicador consulta a branch de origem em todas as branches de destino. O repositório, o workflow, a revisão final e o merge devem corresponder a uma única PR para a `main` que esteve aberta durante toda a execução. A publicação para se houver vínculo divergente, PR simultânea, histórico incompleto (100 resultados ou mais) ou verificação ausente. Confira a PR e as duas execuções antes de tentar novamente. Nunca antecipe a tag.

Para uma versão estável aprovada, a pessoa responsável executa o publicador na máquina de distribuição. Ele confere o destino, assina e verifica a atualização antes de chamar o GitHub Releases. Reserve o canal para versões estáveis.

- [ ] Confirme que a [tag](https://github.com/glaucia86/agentic-software-factory/tags) identifica o commit aprovado. Confira o público e o estado da [release](https://github.com/glaucia86/agentic-software-factory/releases). Verifique o envio de `factory-release.json`. A distribuição inicial 0.4.0 é anterior a esse processo de atualização.
- [ ] Acrescente às notas da versão as mudanças, os requisitos, as limitações conhecidas e as instruções de restauração. Vincule a release aos dois históricos.
- [ ] Teste a atualização em uma instalação isolada, confirme a versão no CLI e execute uma prova de aceite real. Registre o resultado, inclusive falhas, sem anexar credenciais ou logs privados.

Se a publicação parar, confira a tag, a release e os anexos antes de tentar de novo. Nunca mova uma tag publicada para outro commit. Em caso de defeito, suspenda a distribuição, siga o [guia de restauração](atualizacoes.md) e prepare a correção com versão superior.
