# Factory product site and documentation

Build from the repository root with Node.js 24 or later. The site uses only local assets and the bundled walkthrough. It needs no package installation, service credentials or API.

```sh
node site/check.mjs
```

Open `dist/handbook/index.html` for the product or `dist/handbook/docs.html` for the guides. Keep the files together. If your browser blocks local files, serve the generated folder on your own machine, for example with `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist/handbook`. Open `http://127.0.0.1:4173/`. Press Ctrl+C in the terminal to stop the server.

- `product.mjs` builds the home page and reuses Fábio's CLI frames. `tour.mjs` pairs the original `factory-dusk.webp` and `assembly.webp` artwork with an interactive support guide and four delivery stages. See the [local icon credits](brands/ATTRIBUTION.md) for sources and licenses.
- `chapters.mjs` contains the fourteen guides in both languages. Ctrl+K or ⌘K searches headings, descriptions and code samples locally.
- `navigation.mjs` defines the product and playground menus and footer. The evaluation guides describe a solo project, a two-repository pilot, access, possible provider costs and private support. Tool labels describe current support in the candidate.
- Open `playground.html` and run Factory. Filter the sample list, restore all tasks, finish both tasks and add another with Pending selected. Compare the starter and new versions. Inspect the test receipt, change the selection and try an uninterrupted session. The build uses the engine to compute schedules for seven selections and evaluate synthetic context samples. The browser assembles prewritten components, simulates agent sessions and tests the working controls on fresh in-memory copies. No external API or repository access is needed.
- `demo.mjs` derives both embedded demos from `Demonstracao.html`. It requires simulated scenes, replaces dashboard preferences with temporary defaults and pins inline scripts and styles by hash. The sandboxed frame runs scripts without same-origin access. The site stores its own theme preference locally. The motion switch respects reduced motion by default.
- `check.mjs` rebuilds the site and checks both languages, local links, fragments, search destinations, demo isolation and script and style hashes. For UI changes also test the tour, search by keyboard, mobile menu, platform commands, themes and reduced motion in a browser.

**For every code PR to `main`**, update both root READMEs, both changelogs and the site guides in English (default) and Brazilian Portuguese. Edit the bilingual content in `chapters.mjs` and the affected product pages together. The candidate label reads the root version through `candidate.mjs`. Run `node site/check.mjs` and check the instructions for your OS in the generated installation guide.

**Publication is a separate decision.** The repository is public. The product has no open source license yet. Confirm the audience, access controls, distribution rights, simulated data and assets before hosting. Package only the reviewed contents of `dist/handbook`. All paths work under a project subdirectory. No workflow publishes the site.

## Português

Na raiz do repositório, use Node.js 24 ou superior e execute `node site/check.mjs`. O comando gera as duas versões e confere os links, as seções e o isolamento da demonstração. Abra `dist/handbook/index.pt-BR.html` para o produto ou `dist/handbook/docs.pt-BR.html` para os guias. Mantenha os arquivos juntos.

Se o navegador bloquear arquivos locais, use o comando de servidor acima e abra `http://127.0.0.1:4173/index.pt-BR.html`. Encerre o servidor com Ctrl+C. O site dispensa credenciais e instalação de pacotes. A busca funciona com Ctrl+K ou ⌘K.

A página inicial reutiliza os quadros do Fábio no terminal em uma visita de quatro etapas. A animação respeita a preferência de movimento reduzido. Consulte os [créditos e licenças dos ícones](brands/ATTRIBUTION.md). Edite os guias nos dois idiomas em `chapters.mjs`. O gerador confere se todas as cenas são simulações e isola o painel em uma janela incorporada. A demonstração usa preferências temporárias. O tema do site fica salvo no navegador.

Abra `playground.pt-BR.html`. Escolha as funções e clique em **Executar Factory**. Alterne entre Pendentes e Todas. Conclua as duas tarefas e crie outra com o filtro Pendentes ativo. Compare as versões e confira o resultado dos testes. Ao gerar o site, o motor calcula os planos das sete combinações e avalia amostras fictícias de contexto. O navegador monta o app com componentes locais, simula as sessões de agentes e testa os controles em cópias temporárias. O Playground não se conecta ao seu projeto. Os guias de avaliação cobrem o projeto individual, o piloto com dois repositórios, os custos de provedores e o suporte privado.

**Em toda PR de código para a `main`**, atualize os dois READMEs da raiz, os dois históricos de versões e os guias do site em inglês (padrão) e português do Brasil. Edite as duas versões em `chapters.mjs` junto com as páginas do produto afetadas. O rótulo da candidata usa a versão da raiz por meio de `candidate.mjs`. Rode `node site/check.mjs` e confira as instruções do seu sistema no guia de instalação gerado.

**A publicação depende de uma decisão separada.** O repositório é público e o produto ainda não tem licença de código aberto. Confira público, controles de acesso, direitos de distribuição, dados fictícios e imagens. Inclua somente o conteúdo revisado de `dist/handbook`. Este projeto não publica o site automaticamente.
