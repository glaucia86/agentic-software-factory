<p align="center">
  <picture>
    <source srcset="docs/vidro-grafite.png">
    <img src="docs/factory.svg" width="88" height="88" alt="Agentic Software Factory">
  </picture>
</p>
<h1 align="center">Agentic Software Factory</h1>
<p align="center"><strong>Take a requirement from a failing test to a reviewed change.</strong></p>

<p align="center">
  <a href="https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=branch%3Afeat%2Fdoctor-windows-041"><img alt="CI · Windows, macOS, Linux" src="https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml/badge.svg?branch=feat%2Fdoctor-windows-041"></a>
  <a href="#downloads"><img alt="CD · Private builds" src="docs/images/delivery.svg"></a>
  <img alt="Node.js 24+" src="docs/images/runtime.svg">
  <img alt="Preview 0.4.1" src="docs/images/preview.svg">
  <img alt="Private" src="docs/images/access.svg">
</p>

**English** · [Português do Brasil](README.pt-BR.md) · [CI/CD](https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=branch%3Afeat%2Fdoctor-windows-041) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md)

A customer buys two mugs at R$5 each. The cart shows R$5. Give Factory the [cart specification](motor/exemplo/spec.md) and review a plan that starts by reproducing the defect. The result you want is a cart that shows **R$10 for two mugs** and still shows **R$5 for one**.

Factory works in your Git clone. It splits a specification into vertical slices, isolates changes in worktrees and ties each test and review to the candidate commit. The CLI controls execution. The dashboard shows what changed, what needs a decision and which checks still apply.

![Aurora sample project with parallel reviews, active context and the integrated navigation console](docs/dashboard-en.png)

## Contents

[Try it](#try-it) · [Download](#downloads) · [Windows](#windows) · [macOS](#macos) · [Linux](#linux) · [First sprint](#first-sprint) · [Privacy](#privacy) · [Development](#development) · [About the creator](#about-the-creator)

## Try it

Open the downloaded `Demonstracao.html` in a browser. Choose **Play**, open **Kanban**, then follow a card into **Pipeline**. In the **Factory CLI** tab type `/studio`. Write one rule, select projects and choose roles. The demo uses fictional data in memory. Reload to start over. No account or installation is required.

## Downloads

This is a private preview. Sign in with an account that already has repository access.

| Choose | Get it | What you need |
| --- | --- | --- |
| Offline dashboard | [Demo file](Demonstracao.html) → **Download raw file** | A browser |
| CLI | [Branch archive](https://github.com/glaucia86/agentic-software-factory/archive/refs/heads/feat/doctor-windows-041.zip) → extract to a new folder | Node.js 24+ with SQLite and Git |
| Desktop + CLI | [Actions](https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=branch%3Afeat%2Fdoctor-windows-041+event%3Apush) → latest successful run → **Artifacts** | Same tools plus the system WebView |
| Installed Windows channel | [Private releases](https://github.com/glaucia86/agentic-software-factory/releases/latest) | Follow the [installation and update guide](docs/updates.md) for that release |

**Private delivery.** CI tests the preview and builds unsigned archives for the targets below. Artifacts expire after seven days. If a build has expired, use the CLI or [build the window locally](docs/studio-desktop.md). The release channel can have an earlier version. No automatic release or public deployment is configured.

Extract the downloaded ZIP outside your project. For a desktop artifact, also extract its `.tar.gz`, then open the `Factory` folder. Check `node --version` and `git --version`. The commands below run in the extracted folder. The runtime uses the included JavaScript files. Only contributors need `npm ci`.

### Windows

Choose `Factory-Windows-X64`. Install [Node.js](https://nodejs.org/en/download), [Git for Windows](https://git-scm.com/downloads/win) and [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) if missing. Run `Verificar Windows.cmd` from the portable package. Use **Factory Desktop.cmd** for the demo or run in PowerShell.

```powershell
node .\factory.mjs --demo
node .\factory.mjs --desktop --demo
```

### macOS

Choose `Factory-macOS-ARM64` for Apple silicon. macOS includes WKWebView. Install [Node.js](https://nodejs.org/en/download) and Git, available through `xcode-select --install`. On Intel Macs use the CLI or build locally. Follow your device policy for unsigned applications.

```bash
bash ./factory.sh --demo
node factory.mjs --desktop --demo
```

### Linux

Choose `Factory-Linux-X64` for a compatible x86-64 distribution. The CI build uses Ubuntu 24.04. Install [Node.js](https://nodejs.org/en/download) and Git. On Ubuntu, the desktop also needs `libwebkit2gtk-4.1-0` and GTK 3. Use the CLI in headless environments.

```bash
bash ./factory.sh --demo
node factory.mjs --desktop --demo
```

## First sprint

1. Start with a trusted disposable Git clone, one commit and synthetic data. Put `spec.md`, `PRD.md` or `respostas-grill-me.md` in the root or `docs/`. The most advanced available document comes first.
2. Run `node factory.mjs "/path/to/clone"`. Choose **K** to review processing permissions, then **N** to inspect the project. Local planning requires a configured local model. For AFK execution configure a supported Codex CLI with App Server access.
3. **G** allows the selected provider to help plan. In the terminal, review the product scenarios and type **PRD** to approve that version. Answer any technical questions, then review the consolidated specification and type **SPEC**. Factory needs [both approvals](docs/approval-flow.md) before generating slices.
4. Check the test commands, dependencies and acceptance criteria in `.factory/sprint-01/`. Press **Enter** to keep the plan for later. **A** authorizes implementation and local project tests.
5. Follow the candidate in the dashboard. If a check fails, inspect the last evidence before resuming. A passing local result and a delivery verified at its authorized destination are separate milestones.

| Learn more | Guide |
| --- | --- |
| CLI, Fábio, themes and recovery | [Operating guide](docs/operations.md) |
| One rule across repositories, role consultations and desktop | [Instruction studio](docs/studio-desktop.md) |
| Integrations, limits and measurements | [Preview scope](docs/preview-0.4.1.md) |
| Internals and verification | [Engineering guide](docs/engineering.md) |

## Privacy

A new clone has no approved model, GitHub publishing or MCP server. Review the destination before sending code. Authorizing a model grants no merge rights. Treat local dashboard URLs, evidence and session files as private. Project tests run with your account permissions. See [data handling and private reporting](SECURITY.md).

## Development

Read [Contributing](CONTRIBUTING.md) before preparing a change. This repository is private. Access to the preview does not grant permission to redistribute it. Third-party notices continue to apply.

## About the creator

<div align="center">
  <a href="https://github.com/glaucia86"><img src="docs/images/glaucia-lemos.png" width="144" height="144" alt="Glaucia Lemos"></a>
  <h3>Glaucia Lemos</h3>
  <p><strong>Principal Software Engineer · Microsoft MVP · Codex &amp; Devin Ambassador</strong></p>
  <p>I build AI applications and teach software engineering through projects, workshops and live coding.</p>
  <p><a href="https://glaucialemos.dev">Website</a> · <a href="https://github.com/glaucia86">GitHub</a> · <a href="https://www.linkedin.com/in/glaucialemos/">LinkedIn</a> · <a href="https://www.youtube.com/user/l32759">YouTube</a> · <a href="https://dev.to/glaucia86">DEV</a></p>
  <p><a href="#agentic-software-factory">Back to top</a></p>
</div>
