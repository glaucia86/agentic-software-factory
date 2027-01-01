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

[Architecture](ARCHITECTURE.md) · [Memory](ARCHITECTURE.md#where-memory-lives) · [MCP](docs/integrations.md#mcp) · [Changelog](CHANGELOG.md) · [Releases](https://github.com/glaucia86/agentic-software-factory/releases) · [Activity](https://github.com/glaucia86/agentic-software-factory/activity)

Agentic Software Factory turns a specification into testable changes in a Git clone. You review the plan in the CLI. Factory works in separate Git worktrees and records tests and independent reviews against each candidate commit. The dashboard shows which card can move next and why.

**[Download the offline demo](Demonstracao.html)** · [Run the cart example](#cart-example) · [Set up a project](#first-sprint)

## Contents

[Try it](#try-it) · [How it works](#how-it-works) · [When to use it](#when-to-use-it) · [Downloads](#downloads) · [Windows](#windows) · [macOS](#macos) · [Linux](#linux) · [First sprint](#first-sprint) · [Integrations](#integrations) · [Commands](#commands) · [Troubleshooting](#troubleshooting) · [Privacy](#privacy) · [Development](#development) · [About the creator](#about-the-creator)

## Try it

On the [demo file](Demonstracao.html) page, select **Download raw file** and open the saved HTML in a browser. No installation or model account is required. The demo uses fictional data and resets when you reload.

1. In **Kanban**, find **Order drafts**. The first scene shows two requests for changes and one missing review.
2. Open **Pipeline** to see why the card is still in review. Type `/reviews` in the **Factory CLI** tab to inspect the reports.
3. Select **Play** to follow the next events. Return to **Kanban** to see the cards move.

![Aurora demo with Order drafts in review, three of four reports received and two requests for changes](docs/dashboard-en.png)

### Cart example

Want to inspect the evidence on disk? With [the CLI](#downloads) extracted, run this in the Factory folder.

```sh
node factory.mjs --demo
```

This separate demo creates a temporary Git repository. It runs **real tests and Git operations** with simulated implementation, telemetry and reviewers. It uses no model account and publishes nothing.

The [specification](motor/exemplo/spec.md) describes a cart that charges R$5 for two R$5 mugs. The [plan](motor/exemplo/plano.json) splits the fix into two cards. Factory reproduces each failure, applies the sample change and checks the result through the [customer CLI](motor/exemplo/cliente.mjs).

| Step | Check run by Factory | Expected output after the fix |
| --- | --- | --- |
| 1. Count both mugs (T01) | `node cliente.mjs 2` | `Total R$ 10.00` |
| 2. Preserve the unit price (both cards) | `node cliente.mjs 1` | `Total R$ 5.00` |
| 3. Remove the last mug (T02, after T01) | `node cliente.mjs 0` | `Total R$ 0.00` |

**Check the result.** Open the directory printed at the end. In `CANDIDATA.md`, both cards should say `VERIFICADA_LOCAL`. In `estado.json`, the sprint should say `AGUARDA_ACEITE` (awaiting human acceptance).

<details>
<summary><strong>Trace a check back to its commit</strong></summary>

The demo writes the following files under the temporary repository. A first guided project uses `sprint-01` instead of `sprint-piloto`.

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

Find the T01 commit in `CANDIDATA.md`. Open the matching `provas-<sha>.json` and compare `esperado` (expected) with `observado` (observed). Use the same SHA for the four reviews. The `smoke` field in `resultado.json` records the integration check.

</details>

## How it works

The four stages follow [Shubh Jain’s software factory workbook](https://x.com/shubh19/status/2136804880820142381). The cart example shows what to check at each stage.

| Stage | What happens | What to inspect |
| --- | --- | --- |
| Isolate | Each card gets a worktree based on a recorded Git revision. | Approved scope, base commit and dependencies. |
| Build | Reproduce the wrong total and fix how the cart counts mugs. | The failing check and the change on the candidate branch. |
| Prove | Run the acceptance checks and collect independent reviews of the same revision. | Expected and observed totals, review results and commit IDs. |
| Deliver | Follow the approved integration policy. Check the result where it matters. | Which target was verified, what remains untested and who can accept the sprint. |

A local check proves only the behavior it exercised. For a live service, define a separate check on the approved environment and decide who will watch for regressions. Read the [architecture and evidence guide](ARCHITECTURE.md) or [run the offline guides](site/README.md).

## When to use it

- **Fix a regression** when you can describe the current failure, the desired result and behavior that must stay intact.
- **Leave a bounded task running** when you can approve the files, tests and delivery target in advance. A missing check or unresolved decision can pause the run.
- **Coordinate repositories** in the [Instruction studio](docs/studio-desktop.md). Map dependencies, consult a role and record a joint check. Each clone still needs its own run. This preview cannot merge several repositories as one operation.

## Downloads

This is a private preview. Sign in with an account that already has repository access.

| Choose | Get it | What you need |
| --- | --- | --- |
| Offline dashboard | [Demo file](Demonstracao.html) → **Download raw file** | A browser |
| CLI | [Branch archive](https://github.com/glaucia86/agentic-software-factory/archive/refs/heads/feat/doctor-windows-041.zip) → extract to a new folder | Node.js 24+ with SQLite and Git |
| Desktop + CLI | [Actions](https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=branch%3Afeat%2Fdoctor-windows-041+event%3Apush) → latest successful run → **Artifacts** | Same tools plus the system WebView |
| Installed Windows channel | [Latest stable release](https://github.com/glaucia86/agentic-software-factory/releases/latest) | Follow the [installation and update guide](docs/updates.md) for that release |

**Private builds.** Successful pushes to the preview branch provide unsigned desktop archives for seven days. If a build has expired, use the CLI or [build the window locally](docs/studio-desktop.md).

**Private pre-releases.** Look for `v0.4.1-preview.N` in [Releases](https://github.com/glaucia86/agentic-software-factory/releases). Each [verified preview](docs/agent-releases.md) points to a specific merge commit. Check its notes and SHA before testing. The branch archive can include later changes. Use a separate folder to keep the installed Windows version intact.

Extract the downloaded ZIP outside your project. For a desktop artifact, also extract its `.tar.gz`, then open the `Factory` folder. Check `node --version` and `git --version`. The commands below run in the extracted folder. The runtime uses the included JavaScript files. Only contributors need `npm ci`.

For a desktop build in Actions, choose a successful **push** run for the preview branch. The first command for each OS runs the cart demo. The second opens the offline dashboard and needs the desktop package.

### Windows

Use PowerShell with [Node.js](https://nodejs.org/en/download) and [Git for Windows](https://git-scm.com/downloads/win). For desktop, choose `Factory-Windows-X64`, check [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) and run `Verificar Windows.cmd` in the portable package.

```powershell
node .\factory.mjs --demo
node .\factory.mjs --desktop --demo
```

### macOS

Install [Node.js](https://nodejs.org/en/download) and Git (`xcode-select --install`). Apple silicon users can choose `Factory-macOS-ARM64`. macOS includes WKWebView. On Intel Macs, use the CLI or build locally. Follow your device policy for unsigned apps.

```bash
bash ./factory.sh --demo
node factory.mjs --desktop --demo
```

### Linux

Install [Node.js](https://nodejs.org/en/download) and Git. Use the CLI on headless systems. For desktop, choose `Factory-Linux-X64` on a compatible x86-64 distribution. The build targets Ubuntu 24.04 with `libwebkit2gtk-4.1-0`, GTK 3 and a graphical session.

```bash
bash ./factory.sh --demo
node factory.mjs --desktop --demo
```

## First sprint

Use a trusted, disposable Git clone with synthetic data and at least one commit. Start on a branch such as `trial-local`. Factory reserves `feat/`, `factory-local/` and `sprint/`. Keep one copy of each available input in the root, `docs/` or `.factory/`. Factory checks `spec.md` first, then `PRD.md`, then `respostas-grill-me.md`. Save unrelated edits before you start.

From the Factory folder, replace the example path and run the command in an interactive terminal.

```sh
node factory.mjs "/path/to/clone"
```

1. **K · Connections.** Choose the provider, model and access level for this clone. Confirm with **S**. New clones start without a model.
2. **N · Guided setup.** Check the branch, source, stack, guides and skills. If Factory flags conflicting approval rules, check that both excerpts concern the same decision. Choose **S** for the SPEC or **P** for the PRD. **Enter** cancels. The choice affects only the working copies.
3. **G** authorizes planning. The selected provider may receive project material and use quota. In the terminal, check the path and SHA-256 of each draft. Review the product scenarios and type **PRD** to approve that version.
4. **Review the specification.** For open technical questions, review each recommendation and its rationale before answering. Read the consolidated specification and type **SPEC**. Factory needs [both approvals](docs/approval-flow.md) before it creates slices. **Enter** pauses a review or interview.
5. **Review the plan.** Inspect the cards, acceptance criteria, allowed files, test commands and dependencies in `.factory/sprint-01/`. Press **Enter** to defer implementation and **N** to reopen the saved plan.
6. **A · Implement.** When available at plan review, this separate action authorizes Codex to write local branches and run tests as your OS user. Follow the checks and reviews on the dashboard. Confirm the final behavior on the authorized target before accepting the candidate.

## Integrations

[Configure a provider](docs/integrations.md) · [Test an MCP tool](docs/integrations.md#mcp) · [Authorize GitHub](docs/integrations.md#github)

| Connection | Available in 0.4.1 |
| --- | --- |
| Codex CLI with App Server | Planning and, with explicit permission, unattended implementation and reviews (AFK). Sign in with `codex login`. |
| Claude through Anthropic Messages, OpenCode Inference | Planning and individual Studio consultations with a dedicated API key. |
| Private or free API | Planning and Studio via `https://host/v1/chat/completions`. Check pricing and retention with the provider. |
| Local llama.cpp | Planning and Studio with a GGUF model and a preinstalled Docker image. The container has no network access or project mount. |
| GitHub CLI | Separate permission for PRs or policy-based merges. Remote runs also require an explicit `--github owner/repository` start. |
| Optional MCP tools | Local Docker or HTTPS. Authorize each tool and confirm each call. No unattended MCP calls. |

**Under consideration.** Native sessions for Claude Code, OpenCode CLI, GitHub Copilot, Devin and Antigravity are unavailable in this preview. API planning does not connect a subscription or enable AFK execution.

## Commands

| Where | Action |
| --- | --- |
| Factory folder | `node factory.mjs --version` checks the build. `node factory.mjs --help` lists engine commands. |
| Project menu | **O → 9 → S** switches language. **O → 8 → S** saves the preferred shell. |
| Dashboard, Factory CLI tab | `/help` lists shortcuts. `/checks` shows evidence. `/context` shows session usage. `/studio` and `/team` open rules and roles. |

<details>
<summary><strong>Open project settings directly from the clone</strong></summary>

Replace the path with the full location of the launcher. Run one command at a time from the root of the target clone.

```sh
node "/path/to/factory.mjs" --connections
node "/path/to/factory.mjs" --studio
node "/path/to/factory.mjs" --team
```

The dashboard console handles navigation. Use your own terminal for shell commands.

</details>

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| No desktop artifact | Check the event type and date of the run. The CLI archive works without a desktop host. |
| Shell blocked or unavailable | Run `node factory.mjs --shell current` in the Factory folder. |
| Plan saved, no implementation option | In **K**, check Codex AFK access. If manual review is required, inspect `plano.json` and `implementation-slices.md`. |
| Queue stopped | Keep the original terminal open. Use **D** for diagnostics and **I** for recovery history when available. Preserve the checkpoint and resolve the reported cause before resuming. |

## Privacy

Review [data handling and private reporting](SECURITY.md) before connecting a real project. Keep dashboard URLs, session files, credentials and evidence private. A model grant gives no publishing rights. A new clone has no approved GitHub destination or MCP servers.

## Development

Read [Contributing](CONTRIBUTING.md) before preparing a change. This repository is private. Access to the preview does not grant permission to redistribute it. Third-party notices continue to apply.

[Operating guide](docs/operations.md) · [Preview scope](docs/preview-0.4.1.md) · [Engineering](docs/engineering.md) · [Studio and desktop](docs/studio-desktop.md) · [Updates](docs/updates.md)

[Code of conduct](CODE_OF_CONDUCT.md) · [Release checklist](docs/releases.md) · [Changelog](CHANGELOG.md)

## About the creator

<div align="center">
  <a href="https://github.com/glaucia86"><img src="docs/images/glaucia-lemos.png" width="144" height="144" alt="Glaucia Lemos"></a>
  <h3>Glaucia Lemos</h3>
  <p><strong>Principal Software Engineer · Microsoft MVP · Codex &amp; Devin Ambassador</strong></p>
  <p>I build AI applications and teach software engineering through projects, workshops and live coding.</p>
  <p><a href="https://glaucialemos.dev">Website</a> · <a href="https://github.com/glaucia86">GitHub</a> · <a href="https://www.linkedin.com/in/glaucialemos/">LinkedIn</a> · <a href="https://www.youtube.com/user/l32759">YouTube</a> · <a href="https://dev.to/glaucia86">DEV</a></p>
  <p><a href="#agentic-software-factory">Back to top</a></p>
</div>
