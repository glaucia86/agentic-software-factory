<p align="center">
  <picture>
    <source srcset="docs/vidro-grafite.png">
    <img src="docs/factory.svg" width="88" height="88" alt="Agentic Software Factory">
  </picture>
</p>
<h1 align="center">Agentic Software Factory</h1>
<p align="center"><strong>Take a requirement from a failing test to a reviewed change.</strong></p>

<p align="center">
  <a href="https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=branch%3Amain+event%3Apush"><img alt="Main branch CI on Windows, macOS and Linux" src="https://img.shields.io/github/actions/workflow/status/glaucia86/agentic-software-factory/windows-preview.yml?branch=main&amp;event=push&amp;label=CI%20%C2%B7%20main&amp;logo=githubactions&amp;logoColor=white" height="20"></a>
  <a href="https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml?query=event%3Apull_request"><img alt="Latest pull request checks" src="https://img.shields.io/github/actions/workflow/status/glaucia86/agentic-software-factory/windows-preview.yml?event=pull_request&amp;label=PR%20checks&amp;logo=githubactions&amp;logoColor=white" height="20"></a>
  <a href="https://github.com/glaucia86/agentic-software-factory/actions/workflows/context.yml?query=event%3Apush"><img alt="Context checks for the latest tag" src="https://img.shields.io/github/actions/workflow/status/glaucia86/agentic-software-factory/context.yml?event=push&amp;label=Context%20%C2%B7%20tags&amp;logo=githubactions&amp;logoColor=white" height="20"></a>
  <a href="https://github.com/glaucia86/agentic-software-factory/releases/latest"><img alt="Latest stable release" src="https://img.shields.io/github/v/release/glaucia86/agentic-software-factory?display_name=tag&amp;label=Release&amp;logo=github&amp;logoColor=white" height="20"></a>
  <a href="#downloads"><img alt="Node.js 24 or newer" src="docs/images/runtime.svg" height="20"></a>
</p>

**English** · [Português do Brasil](README.pt-BR.md) · [GitHub Actions](https://github.com/glaucia86/agentic-software-factory/actions) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md)

[Architecture](ARCHITECTURE.md) · [Memory](ARCHITECTURE.md#where-memory-lives) · [MCP](docs/integrations.md#mcp) · [Changelog](CHANGELOG.md) · [Releases](https://github.com/glaucia86/agentic-software-factory/releases) · [Activity](https://github.com/glaucia86/agentic-software-factory/activity)

Agentic Software Factory turns a specification into testable changes in a Git clone. You review the plan in the CLI. Factory works in separate Git worktrees and records tests and independent reviews against each candidate commit. The dashboard shows which card can move next and why.

**0.5.0 candidate for `main`** · [What’s new](CHANGELOG.md) · [Offline handbook](site/README.md)

This candidate incorporates [preview v0.4.1-preview.14](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.1-preview.14). Version 0.5.0 is still unpublished. The repository is public. The product has no open source license yet.

You can now approve the PRD and SPEC separately, follow checks in Kanban and Pipeline and verify that the expected commit and package reached the target environment. HTTP 200 from an older build leaves delivery pending. A person decides whether to accept the current receipt. [Learn how to verify delivery](docs/operations.md#verify-the-deployed-candidate).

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
- **Coordinate repositories** in the [Instruction studio](docs/studio-desktop.md). Map dependencies, consult a role and record a joint check. Each clone still needs its own run. This candidate cannot merge several repositories as one operation.

## Downloads

To explore the dashboard without installing anything, download the [offline demo](Demonstracao.html). To try the CLI, start from source. [GitHub Releases](https://github.com/glaucia86/agentic-software-factory/releases) has no binary downloads. The portable ZIP is an unsigned local preview. Building it does not publish a signed release or change the [update channel](docs/updates.md).

### Build the portable ZIP

1. Install [Node.js 24 or later](https://nodejs.org/en/download) with SQLite, npm and [Git](https://git-scm.com/downloads). Use Git for Windows on Windows. On macOS, `xcode-select --install` installs Git tools.
2. On GitHub, open the candidate commit and select **Browse files → Code → Download ZIP**. Extract the source into a fresh folder. If using a clone, check the SHA with `git rev-parse HEAD` and a clean working tree with `git status --short`. The [preview tag](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.1-preview.14) reproduces the 0.4.1 baseline. The tip of `main` may differ.
3. Run these commands in the clean source root alongside `package.json`. In PowerShell, use `npm.cmd` in place of `npm` if local policy restricts scripts.

```sh
node --version
git --version
npm ci --ignore-scripts --no-audit --no-fund
npm run preview
```

The result is `dist/Agentic-Software-Factory-Preview.zip`. Choose **one** of the following procedures from the same directory. Each extracts the CLI to a new folder beside the source. Keep it outside your projects and any existing installation. Expect `0.5.0` for this candidate, then [check the cart results](#cart-example). Once extracted, the CLI demo runs without npm or a model account.

### Windows

Use PowerShell. The Windows check uses a temporary project. After it confirms cancellation, local Git exclusion and a preserved manual pause, press a key to continue.

```powershell
Expand-Archive .\dist\Agentic-Software-Factory-Preview.zip -DestinationPath ..\Factory-050
Set-Location ..\Factory-050
node .\factory.mjs --shell current --version
& ".\Verificar Windows.cmd"
node .\factory.mjs --shell current --demo
```

### macOS

Use Terminal. The CLI works without the native window.

```bash
ditto -x -k dist/Agentic-Software-Factory-Preview.zip ../Factory-050
cd ../Factory-050
node factory.mjs --shell current --version
bash ./factory.sh --demo
```

### Linux

Use Bash and install `unzip` with your distribution’s package manager. The CLI works without a graphical session.

```bash
unzip dist/Agentic-Software-Factory-Preview.zip -d ../Factory-050
cd ../Factory-050
node factory.mjs --shell current --version
bash ./factory.sh --demo
```

**Optional desktop.** The ZIP contains only the CLI and its supporting files. For the native window, [build Tauri](docs/studio-desktop.md) with the system WebView in the source root, then run `node factory.mjs --desktop --demo` there.

**Windows updates.** Before receiving signed updates from the public repository, [replace the old GitHub launcher](docs/updates.md). It recognizes only the former private configuration. The portable ZIP leaves it in place.

**Verify a stable release.** Open the two CI links in its notes. The first covers the reviewed PR and the second covers the exact commit on `main`. If GitHub drops the PR link after merge, the [publisher](docs/releases.md#stable-release-record) checks the branch history and stops if more than one PR could match.

**Return to the previous version.** Exit the test. Reopen your last verified build in its original folder and check `node factory.mjs --shell current --version`. Preserve the process and files of any running sprint. Keep using the build that started it.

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

| Connection | Available in the 0.5.0 candidate |
| --- | --- |
| Codex CLI with App Server | Planning and, with explicit permission, unattended implementation and reviews (AFK). Sign in with `codex login`. |
| Claude through Anthropic Messages, OpenCode Inference | Planning and individual Studio consultations with a dedicated API key. |
| Private or free API | Planning and Studio via `https://host/v1/chat/completions`. Check pricing and retention with the provider. |
| Local llama.cpp | Planning and Studio with a GGUF model and a preinstalled Docker image. The container has no network access or project mount. |
| GitHub CLI | Separate permission for PRs or policy-based merges. Remote runs also require an explicit `--github owner/repository` start. |
| Optional MCP tools | Local Docker or HTTPS. Authorize each tool and confirm each call. No unattended MCP calls. |

**Under consideration.** Native sessions for Claude Code, OpenCode CLI, GitHub Copilot, Devin and Antigravity are unavailable in this candidate. API planning does not connect a subscription or enable AFK execution.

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
| Missing ZIP | Confirm that both npm commands succeeded in the clean source root. Look in `dist/` and keep the previous installation intact. |
| Shell blocked or unavailable | Run `node factory.mjs --shell current` in the Factory folder. |
| Plan saved, no implementation option | In **K**, check Codex AFK access. If manual review is required, inspect `plano.json` and `implementation-slices.md`. |
| Queue stopped | Keep the original terminal open. Use **D** for diagnostics and **I** for recovery history when available. Preserve the checkpoint and resolve the reported cause before resuming. |

## Privacy

Review [data handling and private reporting](SECURITY.md) before connecting a real project. Keep dashboard URLs, session files, credentials and evidence private. A model grant gives no publishing rights. A new clone has no approved GitHub destination or MCP servers.

## Development

Read [Contributing](CONTRIBUTING.md) first. Start every PR, including drafts, with an open issue in this repository. Include `Refs #N` with the actual issue number and select one SemVer impact. Every code PR to `main` must update both READMEs, both changelogs and the site documentation in English and Brazilian Portuguese. Run `node site/check.mjs` and `npm run check:context` on the proposed revision.

Public access grants no general permission to redistribute the product. Third-party notices continue to apply.

[Operating guide](docs/operations.md) · [0.4.1 preview history](docs/preview-0.4.1.md) · [Engineering](docs/engineering.md) · [Studio and desktop](docs/studio-desktop.md) · [Updates](docs/updates.md)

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
