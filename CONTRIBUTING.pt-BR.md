# Como contribuir com a Agentic Software Factory

[English](CONTRIBUTING.md) · **Português do Brasil** · [Visão geral](README.pt-BR.md)

Este guia é para quem tem autorização para colaborar. Mantenha branches, código e materiais de revisão no repositório privado. Combine os termos de participação com a mantenedora antes de contribuir. Ter acesso ao projeto não concede direito de distribuição.

## Prepare o ambiente

Instale Git e Node.js 24 ou superior com SQLite. Comece na branch de prévia. Use dados fictícios em todos os exemplos.

```bash
git switch feat/doctor-windows-041
git switch -c docs/guia-exemplo
npm ci --ignore-scripts --no-audit --no-fund
npm run build:check
```

Para o desktop opcional, veja o [guia nativo](docs/studio-desktop.md#atelie). A demonstração offline e os testes locais com dados simulados dispensam conta em provedores.

## Escolha como contribuir

Leia o [código de conduta](CODE_OF_CONDUCT.pt-BR.md). Ao relatar um erro, inclua o sistema, a versão, o menor exemplo com dados fictícios e o resultado esperado. Para documentação e tradução, teste os passos e mantenha os dois idiomas alinhados. Em acessibilidade, indique a sequência de teclas e o tamanho da tela. Para código, explique o comportamento e a prova de regressão. Para novas dependências ou imagens, informe a origem, a versão e os termos de distribuição.

## Comece por uma issue

Pesquise as issues abertas neste repositório antes de abrir qualquer PR, inclusive rascunhos, correções, documentação e CI. Reutilize uma issue adequada ou [descreva uma nova](.github/ISSUE_TEMPLATE/change.md) primeiro. Confirme que ela está aberta e descreve o resultado esperado e os critérios de aceite. Em incidentes sensíveis, siga o [processo privado](SECURITY.pt-BR.md) e omita detalhes sensíveis da issue.

Inclua `Refs #N` no corpo da PR com o número real da issue. Vincule a PR de volta na issue. Informe os critérios comprovados e as pendências. A integração na prévia mantém em aberto o trabalho incompleto.

## Escolha um impacto SemVer

| Classificação | Efeito no produto |
| --- | --- |
| `semver:none` | Contrato do produto preservado, como em documentação, testes, CI ou refatoração interna |
| `semver:patch` | Correção compatível, inclusive de segurança e desempenho |
| `semver:minor` | Funcionalidade nova e compatível |
| `semver:breaking` | Mudança incompatível em 0.x. Incremente o minor com aprovação explícita e instruções de migração |
| `semver:major` | Mudança incompatível a partir da 1.0.0 |

Confira comandos, APIs, dados persistidos e comportamentos documentados. Ao agrupar mudanças, use o maior impacto desde a última estável. Partindo da 0.4.0, uma correção resulta em 0.4.1 e essa correção com uma novidade resulta em 0.5.0. Declarar a 1.0.0 exige uma decisão de estabilidade separada.

Registre toda atualização nos históricos [em inglês](CHANGELOG.md) e [em português](CHANGELOG.pt-BR.md). Atualize guias do site, comandos, READMEs e demonstrações afetados nos dois idiomas. Em mudanças internas, explique na PR por que os passos de uso continuam iguais. Quem revisa confere os dois idiomas com a issue. Siga a [lista de verificação](docs/releases.pt-BR.md) para a publicação assinada.

## Prepare uma mudança pequena

- Descreva o comportamento observado e como reproduzi-lo. Para corrigir um defeito, inclua um teste de regressão que falhe antes da correção.
- Edite TypeScript e estilos em `src/`. Regenere o motor com `npm run preparar`. Preserve módulos escritos à mão. Mantenha a demonstração offline compatível com o painel.
- Confira inglês e português, teclado, telas estreitas, os dois temas e movimento reduzido. Mantenha explícitas as permissões de modelos e comandos.
- Use repositórios de teste, respostas simuladas e perfis descartáveis. Evite URLs privadas, chaves, prompts e logs reais nas PRs.

## Confira e peça revisão

```bash
npm test
npm run check:context
node site/check.mjs
npm run preview
node canal/preparar.mjs --conferir
git diff --check
```

Para alterações no terminal, rode `npm run preview:cli`. Para documentação, confira links relativos, âncoras e comandos a partir de uma extração nova. Para o desktop, informe sistema, runtime, método de compilação e resultado observado. Identifique testes que ficaram de fora.

Siga o [guia de PRs e prévias](docs/agent-releases.pt-BR.md) no commit exato. Abra uma PR focada com base em `feat/doctor-windows-041` e compartilhe suas provas locais. O GitHub Actions testa a combinação da PR com a branch de destino em Windows e Linux, verifica o manual bilíngue e compila e testa o Tauri em Windows, macOS e Linux. Confira **Factory PR gate** na revisão mais recente. Se falhar, abra a execução com erro na aba **Checks**.

Somente pushes na branch de prévia guardam os pacotes privados do desktop. Para exigir a aprovação antes do merge, quem administra o repositório pode tornar **Factory PR gate** obrigatório nas regras de `feat/doctor-windows-041`. O fluxo não faz merge, implantação ou publicação de releases.

Em caso de possível exposição, interrompa o compartilhamento de artefatos e siga o [processo privado](SECURITY.pt-BR.md).
