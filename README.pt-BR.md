<p align="center">
  <picture>
    <source srcset="docs/vidro-grafite.png">
    <img src="docs/factory.svg" width="88" height="88" alt="Agentic Software Factory">
  </picture>
</p>
<h1 align="center">Agentic Software Factory</h1>
<p align="center"><strong>Leve um requisito do teste que falha até uma mudança revisada.</strong></p>

<p align="center">
  <a href="https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=branch%3Afeat%2Fdoctor-windows-041"><img alt="CI · Windows, macOS, Linux" src="https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml/badge.svg?branch=feat%2Fdoctor-windows-041"></a>
  <a href="#downloads"><img alt="CD · Private builds" src="docs/images/delivery.svg"></a>
  <img alt="Node.js 24+" src="docs/images/runtime.svg">
  <img alt="Preview 0.4.1" src="docs/images/preview.svg">
  <img alt="Private" src="docs/images/access.svg">
</p>

[English](README.md) · **Português do Brasil** · [CI/CD](https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=branch%3Afeat%2Fdoctor-windows-041) · [Segurança](SECURITY.pt-BR.md) · [Como contribuir](CONTRIBUTING.pt-BR.md)

Uma pessoa compra duas canecas de R$ 5. O carrinho mostra R$ 5. Entregue à Factory a [especificação do carrinho](motor/exemplo/spec.md) e confira um plano que começa reproduzindo a falha. O resultado esperado é **R$ 10 para duas canecas** e **R$ 5 para uma**.

A Factory trabalha no seu clone Git. Ela divide a especificação em fatias verticais, isola as mudanças em worktrees e associa testes e revisões ao commit candidato. Você controla a execução no CLI e acompanha no painel o que mudou, o que precisa de decisão e quais provas continuam válidas.

![Projeto fictício Aurora com o andamento da tarefa e os pareceres dos revisores](docs/painel-escuro.png)

## Sumário

[Experimentar](#experimentar) · [Baixar](#downloads) · [Windows](#windows) · [macOS](#macos) · [Linux](#linux) · [Primeira sprint](#primeira-sprint) · [Privacidade](#privacidade) · [Desenvolvimento](#desenvolvimento) · [Sobre a criadora](#sobre-a-criadora)

## Experimentar

Abra o arquivo baixado `Demonstracao.html` no navegador. Mude para **PT**, selecione **Reproduzir**, abra o **Kanban** e acompanhe um cartão no **Pipeline**. Na aba **Factory CLI**, digite `/atelie`. Escreva uma regra, escolha os projetos e selecione os papéis. A demonstração usa dados fictícios em memória e reinicia ao recarregar. Dispensa conta e instalação.

## Downloads

A prévia é privada. Entre com uma conta que já tenha acesso ao repositório.

| Escolha | Onde baixar | Requisitos |
| --- | --- | --- |
| Painel offline | [Demonstração](Demonstracao.html) → **Download raw file** | Navegador |
| CLI | [ZIP da branch](https://github.com/glaucia86/agentic-software-factory/archive/refs/heads/feat/doctor-windows-041.zip) → extraia em uma pasta nova | Node.js 24+ com SQLite e Git |
| Desktop + CLI | [Actions](https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=branch%3Afeat%2Fdoctor-windows-041+event%3Apush) → última execução aprovada → **Artifacts** | As mesmas ferramentas e o WebView do sistema |
| Canal instalado do Windows | [Releases privadas](https://github.com/glaucia86/agentic-software-factory/releases/latest) | Siga o [guia de instalação e atualizações](docs/atualizacoes.md) da versão |

**Entrega privada.** O CI testa a prévia e gera pacotes sem assinatura para os destinos abaixo. Os artefatos expiram em sete dias. Depois disso, use o CLI ou [compile a janela localmente](docs/studio-desktop.md#atelie). O canal de releases pode ter uma versão anterior. O fluxo não publica releases nem faz deploy público.

Extraia o ZIP fora do seu projeto. Para o desktop, extraia também o `.tar.gz` e abra a pasta `Factory`. Confira `node --version` e `git --version`. Execute os comandos abaixo na pasta extraída. O JavaScript já vem compilado. Só o desenvolvimento requer `npm ci`.

### Windows

Escolha `Factory-Windows-X64`. Instale [Node.js](https://nodejs.org/en/download), [Git para Windows](https://git-scm.com/downloads/win) e [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) se necessário. Execute `Verificar Windows.cmd` no pacote portátil. Abra **Factory Desktop.cmd** para a demonstração ou use o PowerShell.

```powershell
node .\factory.mjs --demo
node .\factory.mjs --desktop --demo
```

### macOS

Escolha `Factory-macOS-ARM64` para Apple silicon. O sistema inclui WKWebView. Instale [Node.js](https://nodejs.org/en/download) e Git, disponível em `xcode-select --install`. Em Macs Intel, use o CLI ou compile localmente. Respeite a política do dispositivo para aplicativos sem assinatura.

```bash
bash ./factory.sh --demo
node factory.mjs --desktop --demo
```

### Linux

Escolha `Factory-Linux-X64` em uma distribuição x86-64 compatível. O build do CI usa Ubuntu 24.04. Instale [Node.js](https://nodejs.org/en/download) e Git. No Ubuntu, o desktop também requer `libwebkit2gtk-4.1-0` e GTK 3. Em servidores sem interface gráfica, use o CLI.

```bash
bash ./factory.sh --demo
node factory.mjs --desktop --demo
```

## Primeira sprint

1. Use um clone Git de teste confiável, com um commit e dados fictícios. Salve `spec.md`, `PRD.md` ou `respostas-grill-me.md` na raiz ou em `docs/`. A Factory começa pelo documento mais avançado disponível.
2. Rode `node factory.mjs "/caminho/do/clone"`. Escolha **K** para revisar as permissões e **N** para conferir o projeto. Planejar na máquina exige um modelo local configurado. Para execução AFK, configure o Codex CLI compatível com o App Server.
3. **G** autoriza o planejamento com o provedor escolhido. No terminal, revise os cenários de produto e digite **PRD** para aprovar a versão exibida. Responda às dúvidas técnicas, confira a especificação consolidada e digite **SPEC**. A Factory exige [as duas aprovações](docs/fluxo-aprovacao.md) antes de gerar fatias.
4. Confira os comandos de teste, as dependências e os critérios em `.factory/sprint-01/`. **Enter** preserva o plano para depois. **A** autoriza a implementação e os testes locais.
5. Acompanhe a versão candidata no painel. Se algo parar, confira a última prova antes de retomar. Passar no teste local e comprovar a entrega no destino autorizado são marcos diferentes.

| Aprenda mais | Guia |
| --- | --- |
| CLI, Fábio, temas e recuperação | [Guia de operação](docs/operations.pt-BR.md) |
| Regra entre repositórios, consultas por papel e desktop | [Ateliê de instruções](docs/studio-desktop.md#atelie) |
| Integrações, limites e medições | [Escopo da prévia](docs/previa-0.4.1.md) |
| Arquitetura e verificação | [Guia de engenharia](docs/engineering.pt-BR.md) |

## Privacidade

Um novo clone começa sem modelo autorizado, publicação no GitHub ou servidor MCP. Confira o destino antes de enviar código. Permitir um modelo não concede autorização de merge. Mantenha privados os endereços do painel, as provas e os arquivos de sessão. Os testes usam as permissões da sua conta. Veja [tratamento de dados e comunicação privada](SECURITY.pt-BR.md).

## Desenvolvimento

Leia [Como contribuir](CONTRIBUTING.pt-BR.md) antes de propor alterações. Este repositório é privado. Ter acesso à prévia não concede autorização para redistribuição. Os avisos de terceiros continuam válidos.

## Sobre a criadora

<div align="center">
  <a href="https://github.com/glaucia86"><img src="docs/images/glaucia-lemos.png" width="144" height="144" alt="Glaucia Lemos"></a>
  <h3>Glaucia Lemos</h3>
  <p><strong>Principal Software Engineer · Microsoft MVP · Codex &amp; Devin Ambassador</strong></p>
  <p>Desenvolvo aplicações de IA e ensino engenharia de software por meio de projetos, workshops e programação ao vivo.</p>
  <p><a href="https://glaucialemos.dev">Site</a> · <a href="https://github.com/glaucia86">GitHub</a> · <a href="https://www.linkedin.com/in/glaucialemos/">LinkedIn</a> · <a href="https://www.youtube.com/user/l32759">YouTube</a> · <a href="https://dev.to/glaucia86">DEV</a></p>
  <p><a href="#agentic-software-factory">Voltar ao início</a></p>
</div>
