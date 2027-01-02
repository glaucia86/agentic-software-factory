<p align="center">
  <picture>
    <source srcset="docs/vidro-grafite.png">
    <img src="docs/factory.svg" width="88" height="88" alt="Agentic Software Factory">
  </picture>
</p>
<h1 align="center">Agentic Software Factory</h1>
<p align="center"><strong>Leve um requisito do teste que falha até uma mudança revisada.</strong></p>

<p align="center">
  <a href="https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=branch%3Amain+event%3Apush"><img alt="CI da main no Windows, macOS e Linux" src="https://img.shields.io/github/actions/workflow/status/glaucia86/agentic-software-factory/windows-preview.yml?branch=main&amp;event=push&amp;label=CI%20%C2%B7%20main&amp;logo=githubactions&amp;logoColor=white" height="20"></a>
  <a href="https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=event%3Apull_request"><img alt="Verificações da última PR" src="https://img.shields.io/github/actions/workflow/status/glaucia86/agentic-software-factory/windows-preview.yml?event=pull_request&amp;label=PR%20checks&amp;logo=githubactions&amp;logoColor=white" height="20"></a>
  <a href="https://github.com/glaucia86/agentic-software-factory/actions/workflows/context.yml?query=event%3Apush"><img alt="Verificação de contexto da última tag" src="https://img.shields.io/github/actions/workflow/status/glaucia86/agentic-software-factory/context.yml?event=push&amp;label=Context%20%C2%B7%20tags&amp;logo=githubactions&amp;logoColor=white" height="20"></a>
  <a href="https://github.com/glaucia86/agentic-software-factory/releases/latest"><img alt="Última versão estável publicada" src="https://img.shields.io/github/v/release/glaucia86/agentic-software-factory?display_name=tag&amp;label=Release&amp;logo=github&amp;logoColor=white" height="20"></a>
  <a href="#downloads"><img alt="Node.js 24 ou superior" src="docs/images/runtime.svg" height="20"></a>
</p>

[English](README.md) · **Português do Brasil** · [GitHub Actions](https://github.com/glaucia86/agentic-software-factory/actions) · [Segurança](SECURITY.pt-BR.md) · [Como contribuir](CONTRIBUTING.pt-BR.md)

[Arquitetura](ARCHITECTURE.pt-BR.md) · [Memória](ARCHITECTURE.pt-BR.md#onde-fica-a-memória) · [MCP](docs/integrations.pt-BR.md#mcp) · [Histórico de versões](CHANGELOG.pt-BR.md) · [Releases](https://github.com/glaucia86/agentic-software-factory/releases) · [Atividade](https://github.com/glaucia86/agentic-software-factory/activity)

A Agentic Software Factory transforma uma especificação em mudanças testáveis no seu clone Git. Você revisa o plano no CLI. A Factory trabalha em cópias isoladas do código (worktrees) e registra testes e revisões independentes para cada commit candidato. O painel mostra qual cartão pode avançar e por quê.

**Candidata 0.5.0 para a `main`** · [Novidades](CHANGELOG.pt-BR.md) · [Guia offline](site/README.md#português)

Esta candidata incorpora a [prévia v0.4.1-preview.14](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.1-preview.14). A versão 0.5.0 ainda não foi publicada. O repositório é público e o produto ainda não tem licença de código aberto.

Agora você pode aprovar PRD e SPEC separadamente, acompanhar os testes no Kanban e no Pipeline e conferir se o destino recebeu o commit e o pacote esperados. Uma resposta HTTP 200 com a versão antiga mantém a entrega pendente. Uma pessoa decide o aceite com base no recibo atual. [Veja como conferir a entrega](docs/operations.pt-BR.md#conferir-a-candidata-no-destino).

**[Baixar a demonstração offline](Demonstracao.html)** · [Testar o carrinho](#exemplo-do-carrinho) · [Configurar um projeto](#primeira-sprint)

## Sumário

[Experimentar](#experimentar) · [Como funciona](#como-funciona) · [Quando usar](#quando-usar) · [Downloads](#downloads) · [Windows](#windows) · [macOS](#macos) · [Linux](#linux) · [Primeira sprint](#primeira-sprint) · [Integrações](#integrações) · [Comandos](#comandos) · [Solução de problemas](#solução-de-problemas) · [Privacidade](#privacidade) · [Desenvolvimento](#desenvolvimento) · [Sobre a criadora](#sobre-a-criadora)

## Experimentar

Na página do [arquivo de demonstração](Demonstracao.html), selecione **Download raw file** e abra o HTML salvo no navegador. Selecione **PT** para mudar o idioma. A demonstração dispensa instalação e conta de IA, usa dados fictícios e reinicia ao recarregar a página.

1. No **Kanban**, localize **Rascunhos de pedidos**. A primeira cena mostra dois pedidos de correção e um parecer pendente.
2. Abra o **Pipeline** para ver por que o cartão continua em revisão. Digite `/revisoes` na aba **Factory CLI** para consultar os pareceres.
3. Selecione **Reproduzir** para acompanhar os próximos eventos. Volte ao **Kanban** para ver os cartões mudarem de coluna.

![Demonstração do projeto Aurora com Rascunhos de pedidos em revisão, três de quatro pareceres recebidos e dois pedidos de correção](docs/painel-escuro.png)

### Exemplo do carrinho

Quer conferir as provas em disco? Depois de [baixar e extrair o CLI](#downloads), rode o comando na pasta da Factory.

```sh
node factory.mjs --demo
```

Esta segunda demonstração cria um repositório Git temporário. As **operações do Git e os testes são reais**. A implementação, a telemetria e os revisores são simulados. A demonstração dispensa conta de IA e não publica nada.

A [especificação](motor/exemplo/spec.md) descreve um carrinho que cobra R$ 5 por duas canecas de R$ 5 cada. O [plano](motor/exemplo/plano.json) divide a correção em dois cartões. A Factory reproduz cada falha, aplica a mudança de exemplo e confere o resultado pelo [CLI usado pelo cliente](motor/exemplo/cliente.mjs).

| Passo | Comando executado pela Factory | Saída esperada após a correção |
| --- | --- | --- |
| 1. Somar as duas canecas (T01) | `node cliente.mjs 2` | `Total R$ 10.00` |
| 2. Preservar o preço unitário (ambos os cartões) | `node cliente.mjs 1` | `Total R$ 5.00` |
| 3. Retirar a última caneca (T02, após T01) | `node cliente.mjs 0` | `Total R$ 0.00` |

**Confira o resultado.** Abra a pasta indicada ao final da execução. Em `CANDIDATA.md`, os dois cartões devem aparecer como `VERIFICADA_LOCAL`. Em `estado.json`, a sprint deve estar em `AGUARDA_ACEITE`. O aceite final cabe a uma pessoa.

<details>
<summary><strong>Como localizar as provas de um commit</strong></summary>

A demonstração cria estes arquivos no repositório temporário. O primeiro projeto guiado usa a pasta `sprint-01` no lugar de `sprint-piloto`.

```text
.factory/sprint-piloto/
├── spec.md
├── implementation-slices.md
├── dependencias.json
├── plano.json
├── tickets/
│   ├── T01.md
│   └── T02.md
└── execucao/
    ├── estado.json
    ├── eventos.jsonl
    ├── HANDOFF-SESSION.md
    ├── CANDIDATA.md
    └── T01/
        ├── provas-<sha>.json
        ├── revisao-<sha>.json
        └── resultado.json
```

Localize o commit de T01 em `CANDIDATA.md`. Abra o arquivo `provas-<sha>.json` correspondente e compare os campos `esperado` e `observado`. Use o mesmo SHA para conferir os quatro pareceres. O campo `smoke` de `resultado.json` registra o teste de integração.

</details>

## Como funciona

As quatro etapas seguem o [workbook de Shubh Jain sobre fábricas de software](https://x.com/shubh19/status/2136804880820142381). O exemplo do carrinho mostra o que conferir em cada uma.

| Etapa | O que acontece | O que conferir |
| --- | --- | --- |
| Isolar | Cada cartão recebe uma cópia de trabalho a partir de uma revisão conhecida do Git. | Escopo aprovado, commit de base e dependências. |
| Construir | A Factory reproduz o total incorreto e corrige a contagem de canecas. | Teste que falhou e alteração na branch candidata. |
| Provar | A Factory executa os testes de aceite e reúne revisões independentes da mesma versão. | Totais esperados e observados, pareceres e identificadores dos commits. |
| Entregar | A equipe segue as regras de integração aprovadas e confere o resultado no destino combinado. | Onde houve verificação, o que ainda falta provar e quem pode aceitar a sprint. |

Um teste local comprova apenas o comportamento que exercitou. Para um serviço em produção, defina uma verificação própria no ambiente autorizado e combine quem acompanhará possíveis regressões. Consulte o [guia de arquitetura e provas](ARCHITECTURE.pt-BR.md) ou [abra os guias offline](site/README.md#português).

## Quando usar

- **Corrigir uma regressão** quando você consegue descrever a falha atual, o resultado esperado e o comportamento que deve permanecer intacto.
- **Deixar uma tarefa rodando** quando é possível aprovar os arquivos, testes e destino da entrega de antemão. Uma prova ausente ou decisão pendente pode pausar a execução.
- **Coordenar repositórios** no [Ateliê de instruções](docs/studio-desktop.md#atelie). Mapeie dependências, consulte um papel e registre uma prova conjunta. Cada clone ainda exige uma execução própria. A candidata não integra vários repositórios em uma única operação.

## Downloads

Para explorar o painel sem instalar nada, baixe a [demonstração offline](Demonstracao.html). Para testar o CLI, use o código-fonte. O [GitHub Releases](https://github.com/glaucia86/agentic-software-factory/releases) não oferece binários. O ZIP portátil é uma prévia local sem assinatura. Gerá-lo não publica uma release assinada nem altera o [canal de atualizações](docs/atualizacoes.md).

### Gerar o ZIP portátil

1. Instale [Node.js 24 ou superior](https://nodejs.org/en/download) com SQLite, npm e [Git](https://git-scm.com/downloads). No Windows, use o Git para Windows. No macOS, `xcode-select --install` instala as ferramentas do Git.
2. No GitHub, abra o commit da candidata em **Browse files → Code → Download ZIP** e extraia o código em uma pasta nova. Se usar um clone, confira o SHA com `git rev-parse HEAD` e a ausência de alterações com `git status --short`. A [tag da prévia](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.1-preview.14) reproduz a base 0.4.1. A ponta da `main` pode estar em outra revisão.
3. Na raiz limpa do código-fonte, ao lado de `package.json`, execute os comandos abaixo. No PowerShell, use `npm.cmd` no lugar de `npm` se a política local restringir scripts.

```sh
node --version
git --version
npm ci --ignore-scripts --no-audit --no-fund
npm run preview
```

O resultado é `dist/Agentic-Software-Factory-Preview.zip`. Escolha **um** dos roteiros abaixo na mesma pasta. Cada um extrai o CLI em uma pasta nova ao lado do código-fonte. Mantenha-a fora dos seus projetos e da instalação anterior. Confira se a candidata indica `0.5.0` e [verifique o resultado do carrinho](#exemplo-do-carrinho). O teste do CLI extraído dispensa npm e conta de IA.

### Windows

No PowerShell, rode a verificação em um projeto temporário. Após confirmar o cancelamento, a exclusão local do Git e a pausa manual, pressione uma tecla para continuar.

```powershell
Expand-Archive .\dist\Agentic-Software-Factory-Preview.zip -DestinationPath ..\Factory-050
Set-Location ..\Factory-050
node .\factory.mjs --shell current --version
& ".\Verificar Windows.cmd"
node .\factory.mjs --shell current --demo
```

### macOS

Use o Terminal. O CLI funciona sem a janela nativa.

```bash
ditto -x -k dist/Agentic-Software-Factory-Preview.zip ../Factory-050
cd ../Factory-050
node factory.mjs --shell current --version
bash ./factory.sh --demo
```

### Linux

Use Bash e instale `unzip` pelo gerenciador de pacotes da distribuição. O CLI dispensa sessão gráfica.

```bash
unzip dist/Agentic-Software-Factory-Preview.zip -d ../Factory-050
cd ../Factory-050
node factory.mjs --shell current --version
bash ./factory.sh --demo
```

**Desktop opcional.** O ZIP contém apenas o CLI e seus arquivos de apoio. Para abrir a janela, [compile o Tauri](docs/studio-desktop.md#atelie) na raiz do código-fonte com o WebView do sistema e execute `node factory.mjs --desktop --demo` nessa raiz.

**Atualizações no Windows.** Antes de receber atualizações assinadas pelo repositório público, [substitua o iniciador antigo do GitHub](docs/atualizacoes.md). Ele só reconhece a configuração privada anterior. O ZIP portátil não o substitui.

**Confira uma versão estável.** Abra os dois links de CI nas notas. O primeiro cobre a PR revisada e o segundo, o commit exato na `main`. Se o GitHub omitir o vínculo com a PR após o merge, o [publicador](docs/releases.pt-BR.md#registro-da-release-estável) confere o histórico da branch e para se houver mais de uma PR possível.

**Como voltar.** Encerre o teste. Reabra a última versão verificada na pasta original e confira `node factory.mjs --shell current --version`. Preserve o processo e os arquivos de qualquer sprint em andamento. Use a versão que a iniciou.

## Primeira sprint

Use um clone Git de teste confiável, com dados fictícios e pelo menos um commit. Comece em uma branch como `ensaio-local`. A Factory reserva os prefixos `feat/`, `factory-local/` e `sprint/`. Mantenha uma cópia de cada entrada disponível na raiz, em `docs/` ou em `.factory/`. A Factory procura primeiro `spec.md`, depois `PRD.md` e por fim `respostas-grill-me.md`. Preserve as demais alterações antes de começar.

Na pasta da Factory, substitua o caminho de exemplo e rode o comando em um terminal interativo.

```sh
node factory.mjs "/caminho/do/clone"
```

1. **K · Conexões.** Escolha provedor, modelo e nível de acesso para este clone. Confirme com **S**. Clones novos começam sem modelo autorizado.
2. **N · Preparação guiada.** Confira branch, fonte, tecnologias, guias e skills. Se a Factory sinalizar um conflito entre regras de aceite, confira se os dois trechos tratam da mesma decisão. Escolha **S** para usar a regra da SPEC ou **P** para usar a do PRD. **Enter** cancela. A escolha vale apenas para as cópias de trabalho.
3. **G** autoriza o planejamento. O provedor escolhido pode receber dados do projeto e consumir cota. No terminal, confira o caminho e o SHA-256 de cada rascunho. Revise os cenários de produto e digite **PRD** para aprovar aquela versão.
4. **Revise a especificação.** Se houver dúvidas técnicas, confira cada recomendação e o motivo antes de responder. Leia a especificação consolidada e digite **SPEC**. A Factory exige [as duas aprovações](docs/fluxo-aprovacao.md) antes de gerar fatias. **Enter** pausa a revisão ou a entrevista.
5. **Revise o plano.** Confira cartões, critérios de aceite, arquivos permitidos, comandos de teste e dependências em `.factory/sprint-01/`. Pressione **Enter** para adiar a implementação e **N** para reabrir o plano salvo.
6. **A · Implementar.** Quando disponível na revisão do plano, essa ação separada autoriza o Codex a escrever em branches locais e rodar testes com as permissões da sua conta. Acompanhe as provas e os pareceres no painel. Confirme o comportamento no destino autorizado antes de aceitar a versão candidata.

## Integrações

[Configurar um provedor](docs/integrations.pt-BR.md) · [Testar uma ferramenta MCP](docs/integrations.pt-BR.md#mcp) · [Autorizar o GitHub](docs/integrations.pt-BR.md#github)

| Conexão | Disponível na candidata 0.5.0 |
| --- | --- |
| Codex CLI com App Server | Planejamento e, com permissão explícita, implementação e revisões autônomas (AFK). Entre com `codex login`. |
| Claude via Anthropic Messages e OpenCode Inference | Planejamento e consultas individuais no Ateliê com chave de API dedicada. |
| API privada ou gratuita | Planejamento e Ateliê via `https://host/v1/chat/completions`. Confira preços e retenção com o provedor. |
| llama.cpp local | Planejamento e Ateliê com modelo GGUF e imagem Docker já instalada. O contêiner funciona sem rede e sem montar o projeto. |
| GitHub CLI | Permissão separada para PRs ou merge por regras. A execução remota também exige início explícito com `--github dona/repositorio`. |
| Ferramentas MCP opcionais | Docker local ou HTTPS. Autorize cada ferramenta e confirme cada chamada. O modo AFK não executa chamadas MCP. |

**Em estudo.** A candidata ainda não oferece sessões nativas de Claude Code, OpenCode CLI, GitHub Copilot, Devin e Antigravity. O planejamento por API não conecta uma assinatura nem habilita a execução AFK.

## Comandos

| Onde | Ação |
| --- | --- |
| Pasta da Factory | `node factory.mjs --version` confere a versão. `node factory.mjs --help` lista os comandos do motor. |
| Menu do projeto | **O → 9 → S** troca o idioma. **O → 8 → S** salva o shell preferido. |
| Painel, aba Factory CLI | `/ajuda` lista atalhos. `/provas` mostra evidências. `/contexto` mostra o uso da sessão. `/atelie` e `/equipe` abrem regras e papéis. |

<details>
<summary><strong>Abrir configurações diretamente na raiz do clone</strong></summary>

Substitua o caminho pelo endereço completo do arquivo de inicialização. Rode um comando por vez na raiz do clone desejado.

```sh
node "/caminho/factory.mjs" --connections
node "/caminho/factory.mjs" --studio
node "/caminho/factory.mjs" --team
```

O console do painel permite navegar pela Factory. Para executar comandos de sistema, use o terminal da máquina.

</details>

## Solução de problemas

| Sintoma | O que conferir |
| --- | --- |
| ZIP ausente | Confirme o sucesso dos dois comandos npm na raiz limpa do código-fonte. Procure em `dist/` e preserve a instalação anterior. |
| Shell bloqueado ou indisponível | Rode `node factory.mjs --shell current` na pasta da Factory. |
| Plano salvo sem opção de implementar | Confira em **K** se o Codex tem permissão para AFK. Se houver exigência de revisão manual, examine `plano.json` e `implementation-slices.md`. |
| Fila parada | Mantenha o terminal original aberto. Use **D** para diagnóstico e **I** para o histórico de recuperação quando disponíveis. Preserve o checkpoint e resolva a causa indicada antes de retomar. |

## Privacidade

Consulte o [guia de dados e comunicação privada](SECURITY.pt-BR.md) antes de conectar um projeto real. Mantenha privados os endereços do painel, sessões, credenciais e provas. Autorizar um modelo não concede permissão de publicação. Cada clone começa sem destino GitHub ou servidor MCP autorizado.

## Desenvolvimento

Leia [Como contribuir](CONTRIBUTING.pt-BR.md). Comece toda PR, inclusive em rascunho, com uma issue aberta neste repositório. Inclua `Refs #N` com o número real e escolha um impacto SemVer. Toda PR de código para a `main` deve atualizar os dois READMEs, os dois históricos de versões e a documentação do site em inglês e português do Brasil. Rode `node site/check.mjs` e `npm run check:context` na revisão proposta.

O acesso público não concede permissão geral de redistribuição do produto. Os avisos de terceiros continuam válidos.

[Guia de operação](docs/operations.pt-BR.md) · [Histórico da prévia 0.4.1](docs/previa-0.4.1.md) · [Engenharia](docs/engineering.pt-BR.md) · [Ateliê e desktop](docs/studio-desktop.md#atelie) · [Atualizações](docs/atualizacoes.md)

[Código de conduta](CODE_OF_CONDUCT.pt-BR.md) · [Checklist de release](docs/releases.pt-BR.md) · [Histórico de versões](CHANGELOG.pt-BR.md)

## Sobre a criadora

<div align="center">
  <a href="https://github.com/glaucia86"><img src="docs/images/glaucia-lemos.png" width="144" height="144" alt="Glaucia Lemos"></a>
  <h3>Glaucia Lemos</h3>
  <p><strong>Principal Software Engineer · Microsoft MVP · Codex &amp; Devin Ambassador</strong></p>
  <p>Desenvolvo aplicações de IA e ensino engenharia de software por meio de projetos, workshops e programação ao vivo.</p>
  <p><a href="https://glaucialemos.dev">Site</a> · <a href="https://github.com/glaucia86">GitHub</a> · <a href="https://www.linkedin.com/in/glaucialemos/">LinkedIn</a> · <a href="https://www.youtube.com/user/l32759">YouTube</a> · <a href="https://dev.to/glaucia86">DEV</a></p>
  <p><a href="#agentic-software-factory">Voltar ao início</a></p>
</div>
