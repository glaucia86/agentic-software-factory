# Histórico de versões

[English](CHANGELOG.md) · **Português do Brasil** · [Releases](https://github.com/glaucia86/agentic-software-factory/releases) · [Tags](https://github.com/glaucia86/agentic-software-factory/tags) · [Atividade](https://github.com/glaucia86/agentic-software-factory/activity)

## Ainda não publicado

### Candidata 0.5.0 para a `main`

A candidata reúne as mudanças desde a 0.4.0, incluindo a [prévia v0.4.1-preview.14](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.1-preview.14). A 0.5.0 ainda não foi publicada. O repositório é público e o produto ainda não tem licença de código aberto.

- **Planejamento e revisão.** Aprove PRD e SPEC separadamente antes de gerar as fatias. Consulte as provas por commit no Kanban e no Pipeline e registre testes entre repositórios no Ateliê. Cada clone exige uma execução própria.
- **Teste local.** Em uma cópia limpa, instale as dependências com `npm ci --ignore-scripts --no-audit --no-fund`. Execute `npm run preview` para gerar `dist/Agentic-Software-Factory-Preview.zip`. Siga o [roteiro do seu sistema](README.pt-BR.md#downloads) para testar o carrinho com dados fictícios. O desktop é opcional e exige outra compilação.
- **Distribuição.** O ZIP local não tem assinatura nem altera o canal de atualizações. O GitHub Releases não oferece binários. Para voltar, encerre o teste e reabra a versão verificada anterior na pasta original. A publicação de uma release assinada exige [aprovação separada](docs/releases.pt-BR.md).

### Novidades

- [Confira a versão entregue](docs/operations.pt-BR.md#conferir-a-candidata-no-destino) com o commit, o pacote, o ambiente e os comportamentos previstos. HTTP 200 com versão antiga mantém a entrega aberta. Uma pessoa aceita o recibo atual. Cada nova observação exige outra decisão.

### Alterações

- Os selos do README dão acesso ao CI da `main`, às verificações de PRs e de contexto nas tags e à última versão estável publicada.
- Antes de receber atualizações assinadas pelo repositório público, [substitua o iniciador antigo do GitHub](docs/atualizacoes.md). Ele só reconhece a configuração privada anterior. O ZIP portátil não o substitui.
- Toda PR, inclusive em rascunho, começa com uma issue aberta e informa um impacto SemVer. Em toda PR de código para a `main`, quem revisa deve conferir se a mudança atualiza os dois READMEs, os dois históricos e a [documentação do site](site/README.md#português) em inglês e português do Brasil. Veja [como contribuir](CONTRIBUTING.pt-BR.md).

### Correções

- O publicador da versão estável consegue verificar a PR integrada quando o GitHub Actions devolve uma lista vazia de PRs. Ele confere a branch de origem, os commits e o período da execução e para em caso de ambiguidade. As duas execuções de CI continuam obrigatórias.
- A verificação no destino compara o critério original aprovado mesmo quando a tela oculta um trecho como “password reset”. O Doctor mantém os pedidos de prova e aceite em **Entrega** e continua sinalizando pausas reais.

## Histórico da prévia 0.4.1

A [tag v0.4.1-preview.14](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.1-preview.14) identifica o [commit 1d7589b](https://github.com/glaucia86/agentic-software-factory/commit/1d7589b47518b0be5188d8d0671b04a15231429b). As prévias não atualizam o [canal estável](docs/atualizacoes.md).

### Novidades

- Explore o projeto de exemplo no Kanban e no Pipeline. Acompanhe a revisão, consulte os testes da candidata e veja as medições de contexto e cache quando disponíveis.
- Escolha inglês ou português do Brasil nas telas principais, selecione o shell e ajuste o Fábio e as animações.
- Abra a janela opcional do Tauri nas versões compatíveis de Windows, macOS e Linux. O CLI também funciona separadamente.
- Escolha provedores de planejamento, confira as permissões do projeto e confirme chamadas opcionais de ferramentas MCP. A implementação com Codex tem autorização própria.
- Resolva conflitos de regras de aceite em cópias de trabalho. [Aprove o PRD e a SPEC](docs/fluxo-aprovacao.md) antes de a Factory gerar fatias de implementação.
- Use o Ateliê de instruções para avaliar uma regra em vários repositórios, consultar um especialista e registrar uma prova conjunta.
- Consulte o guia bilíngue offline e os documentos de contribuição e tratamento de dados.

### Como testar uma prévia

Consulte o [guia da 0.4.1](docs/previa-0.4.1.md) para a prévia histórica. Para a candidata, siga as [instruções atuais](README.pt-BR.md#downloads).

## [0.4.0](https://github.com/glaucia86/agentic-software-factory/releases/tag/v0.4.0) · 2026-12-31

Release privada com instalação local, canal privado de atualizações e guia interativo. [Código da tag](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.0) · [Atualização e restauração](docs/atualizacoes.md).

---

Registre toda atualização aqui e em inglês. Quando uma versão estável for aprovada e publicada, acrescente o link da release e a data em UTC. Siga a [lista de verificação](docs/releases.pt-BR.md).
