# Lista de verificação da release privada

[English](releases.md) · [Histórico](../CHANGELOG.pt-BR.md) · [Atualização e restauração](atualizacoes.md)

Uma prévia permite testar uma candidata. Uma release assinada pode atualizar instalações existentes na próxima abertura. O [publicador](../canal/publicar.mjs) cria a tag junto com a release. Criar a tag antes impede a publicação pelo fluxo atual.

## Antes de publicar

- [ ] Combine a versão, o público, a pessoa responsável pela restauração e o escopo. Descreva como atualizar, o que muda e as limitações nos dois históricos. Confira permissões, avisos de terceiros e direitos de distribuição.
- [ ] Confirme as verificações da revisão aprovada. Compare o manifesto, a versão do CLI e as versões dos pacotes. Registre o commit testado, os sistemas operacionais, as provas e os testes pulados.
- [ ] Siga o [procedimento de manutenção](atualizacoes.md). O publicador exige uma `main` local limpa no mesmo commit do remoto privado, uma tag `vX.Y.Z` livre, uma versão superior e a identidade de assinatura configurada. Mantenha o material de assinatura fora das execuções de PR.
- [ ] Obtenha aprovação explícita para publicar. O fluxo de revisão não publica versões.

## Registro da release

Para uma versão estável aprovada, a pessoa responsável executa o publicador na máquina de distribuição. Ele confere o destino, assina e verifica a atualização antes de chamar o GitHub Releases. Reserve o canal para versões estáveis.

- [ ] Confirme que a [tag](https://github.com/glaucia86/agentic-software-factory/tags) identifica o commit aprovado. Confira o público e o estado da [release](https://github.com/glaucia86/agentic-software-factory/releases). Verifique o envio de `factory-release.json`. A distribuição inicial 0.4.0 é anterior a esse processo de atualização.
- [ ] Acrescente às notas da versão as mudanças, os requisitos, as limitações conhecidas e as instruções de restauração. Vincule a release aos dois históricos.
- [ ] Teste a atualização em uma instalação isolada, confirme a versão no CLI e execute uma prova de aceite real. Registre o resultado, inclusive falhas, sem anexar credenciais ou logs privados.

Se a publicação parar, confira a tag, a release e os anexos antes de tentar de novo. Nunca mova uma tag publicada para outro commit. Em caso de defeito, suspenda a distribuição, siga o [guia de restauração](atualizacoes.md) e prepare a correção com versão superior.
