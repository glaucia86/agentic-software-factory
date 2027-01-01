# What you can try in 0.4.1

**English** · [Português do Brasil](previa-0.4.1.md)

This private preview is under validation. The 0.4.0 shortcut follows releases. Changes on the development branch leave that installation intact. To observe an active sprint, keep its original process open and use that version's read-only viewer.

[Windows](#windows) · [Terminal](#terminal) · [Dashboard](#dashboard) · [Scope](#scope) · [Measurements](#measurements) · [Tests](#tests)

## Windows

This bilingual build with a shell chooser and new animations still needs native Windows validation. An [earlier Windows Server 2025 run](https://github.com/glaucia86/agentic-software-factory/actions/runs/53006107107) passed 14 launcher and portable-package tests with Node.js 24.24.0. That run created and reopened a `.lnk` in temporary folders, drove both batch launchers with simulated input and left the installed version untouched.

1. With Node.js 24+ and Git on PATH, extract the preview into a new folder outside projects and the existing installation.
2. Open **Verificar Windows.cmd** for an automated check in a temporary folder with spaces, accents and special characters. It supplies its own input.
3. Look for cancellation, local exclusion, a preserved manual pause and **Lançador do Windows confirmado com entrada simulada**. If a check fails, follow the message for that stage and keep your installed version.
4. For keyboard testing, use **Agentic Software Factory.cmd** or `node factory.mjs`. Choose an installed shell and a disposable, trusted clone with an initial Git commit. Use synthetic data. [Review the data flow](../SECURITY.md) before authorizing planning or implementation.

## Terminal

![Settings with terminal preview and Fábio](cli-settings.png)

New profiles start in English. Previous profiles without a language setting retain Brazilian Portuguese. Press **O → 9 → S** to switch and save. **O → 8** selects a preferred shell for the next launch. **Enter** cancels settings. The [CLI guide](operations.md#appearance-and-language) describes themes, text emphasis and fonts.

At startup [Fábio](identity.md) walks into the factory. The full opening lasts about 2.9 seconds on a sufficiently large true-color display. The compact version takes about 1.35 seconds. Press **Space** to skip. In the native terminal he walks in a two-line strip by default. Use **O → 5 → S** for a detailed sprite when space allows.

| Current step | Action | How to back out |
| --- | --- | --- |
| Project menu | **N** starts guided preparation. **B** selects another project | Cancel selection to keep the current project |
| Missing document | **C** selects a local SPEC and saves a copy in `.factory/` | **Enter** before selecting returns to the menu |
| Document found | **G** authorizes planning with the chosen model after the data notice | **Enter** returns without planning |
| Product review | Check the draft and its SHA-256. Type **PRD** to approve this version | **Enter** pauses for editing |
| Technical interview | Answer one question at a time. Check the recommendation and its reasoning | **Enter** pauses the interview |
| Technical review | Check the revised contracts and evidence. Type **SPEC** to allow slicing | **Enter** pauses for editing |
| Board and checks | **A** authorizes implementation on local branches and tests | **Enter** preserves the plan |
| Paused after control returns | Inspect the cause. **H** reads the handoff when available | **Enter** returns to the interactive menu. **S** then **S** confirms exit |

During guided preparation, **1** shows the summary or cards, **2** the planned checks, **3** the skills and **4** the events. The arrow keys change tabs and pages. **E** follows Fábio's suggestion. **?** shows help. These navigation keys leave authorization unchanged. Use `FACTORY_VIEW=log` for continuous text output.

**G** allows the selected provider to receive project context, documents and answers for planning. Review the [two approval steps](approval-flow.md) before starting. To resume an unfinished review, press **G**. **A** becomes available for implementation only after a plan is ready. An external controller may have its own keyboard actions.

### Returning to a planning decision

- Press **Enter** to defer a decision, then **N** to reopen the plan. Factory checks the saved version locally before asking again.
- A manual pause suspends confirmation. The pause file stays on disk. Once the authorized controller clears it, reopen the plan and check the current state.
- A replacement plan requires a fresh review even with identical source and base. A missing plan cannot turn an old implementation choice into a new planning request.
- If a plan requires manual inspection, use **G** to view its cards. Check the scope, preparation and commands in the saved plan before proceeding. The automatic implementation option stays unavailable while review is required.

### What changed while you were away?

Run `node /path/to/factory.mjs --changes 01` from the **root of your project clone**. Use the launcher from the extracted preview and replace `01` with a sprint ID that already has a local run. The command reads that sprint once. You can use it in Bash or PowerShell without starting a model or changing the queue.

The first visit lists pending decisions, verified results and work still in the queue. A local check and a verified integration have distinct labels. A result needs a passing smoke test tied to the same revision. On your next visit you see new or changed items only. If nothing changed, the CLI points to the paused or active card first, then the latest delivery, even if tasks finished out of order.

The launcher remembers visits per clone and sprint using hashes in `~/.agentic-factory/visits`. Changing the language keeps your place. Set `FACTORY_LANG` to `en` or `pt-BR` for a temporary override. Opening `--help` keeps unread changes available.

## Connections and privacy

Use **K** on a trusted clone. Verify each destination first. **S** saves the grant for this checkout and selects the provider. Planning still needs **G**. The CLI can show the effective selection in a script, but changes require an interactive terminal.

| Key | What you set up | Limits |
| --- | --- | --- |
| **1** or **9** | Suspend remote inference or choose an already installed llama.cpp Docker image by immutable `sha256:…` ID and a readable GGUF file | Planning only. Requires a local Docker engine, `/bin/sh` and `/app/llama-cli` in the image. No image pull, network or checkout mount. No cloud fallback. |
| **2** | Use `codex login` in the official CLI, then **V** to check account metadata. Enter the model ID | Choose planning or planning and AFK. Account changes require revalidation. An active MCP server reported by the client blocks this connection. |
| **3** or **4** | Enter a model ID and dedicated key for Anthropic Messages or OpenCode Inference | Planning through the API. Interactive Claude Code and OpenCode sessions stay with their clients. These adapters do not run skills or tools. |
| **5** or **6** | Approve a private or free Chat Completions API at `https://host/v1/chat/completions` | Planning only. No key or an OS-protected key. Verify the service behind the endpoint, its costs and retention. Redirects are rejected. |
| **7** | Use `gh auth login --web --hostname github.com`. **V** reads the GitHub account and origin repository. Choose up to PR or merge by rules | Separate from AI. A new remote run also needs `--github owner/repository`. CI, risk and human approval rules still apply. **R** disconnects. |
| **8** | Use or revoke an approved connection | Revoking the selected provider returns AI to local mode. Replacing a grant for the same provider replaces its model and destination. |

The dashboard shield, **Ctrl+K** search and `/connections` open the review. Refresh to see CLI changes. A stale confirmation cannot overwrite newer settings. The next operation must use the current policy. Check the [privacy limits](../SECURITY.md) before testing with your own material.

## Optional MCP tools

1. From the native project menu use **K → M** or `/mcp`. **A** adds a trusted server. **D** takes the full installed image ID (`sha256:…`) of a Docker image whose entrypoint speaks newline-delimited MCP over stdio. No image is pulled. **H** takes a canonical HTTPS Streamable HTTP URL on an approved network project. Configure a remote model first to leave on-device mode. **V** uses a dedicated bearer credential through the system vault. Never put credentials in the URL.
2. **S** connects for discovery only. Choose a server by number. Inspect the tool name and inputs, then **A** and the tool number to allow an individual tool. **D** refreshes the catalog, **P** pauses or resumes, **X** revokes a tool, and **R** removes the server. Review changed tools again. Switching to local processing pauses remote MCP until explicit reactivation.
3. **E** in the server menu or `/mcp` in the dashboard lets you review a single JSON object. Use `{}` for no arguments. Each request requires a new confirmation within 60 seconds. For possible writes, type the exact tool name. After an uncertain result, check the destination before trying again. The preview supports named top-level fields, checks common JSON types and required fields, and displays text only. It does not implement a full JSON Schema validator.
4. **U** after a read in the interactive project CLI explicitly shares the visible text with the selected model on the next planning request in the same process. It expires after five minutes or a policy change. Skip to keep the result out of the model. The standalone `--connections` command and the dashboard do not forward results to the model. AFK has no automatic MCP permissions.

Type `/` for contextual shortcuts in the project menu or the dashboard’s **Factory CLI** tab. In the dashboard use the arrow keys and Enter, Tab to complete, or Esc to close suggestions. Try `/kanban`, `/proofs`, `/context` and `/fabio`. The native `/fabio` opens appearance settings when available. The dashboard toggles the companion. The offline demo uses fictional servers only.

## Dashboard

The first number shows the current decision, a blocked task, requested changes, review progress or completed tasks. Two reviewers can request changes for one defect. A request for changes does not itself require a human decision.

**Kanban** reads the local server every 1.8 seconds. Each card appears once in its latest recorded lane. Unresolved dependencies keep a card in Backlog. When a fix starts, the card returns to In progress. Completed cards distinguish local verification from integration. Open a card to inspect it without changing the run.

**Pipeline** follows the active stage and four parallel reviews. Select a job to inspect the code, checks or reviews. **Automatic** resumes tracking. An outlined green check marks a previous stage. A solid check indicates recorded confirmation. **Overview** retains the diagram and context gauge.

During the offline walkthrough, choose **Play** in Kanban or Pipeline to follow the review through to the next task. Overview also plays the handoff and setup scenes. In the console, Fábio walks and reacts to the running task. Use the wrench to hide him. Reduced motion preserves status updates. A lost connection freezes movement and preserves the last snapshot.

**Ctrl K** finds cards and commands. Use the terminal icon to open a navigation console. Type `/help`, `/kanban`, `/pipeline`, `/task T07`, `/reviews` or `/checks`. Drag the divider or use its arrow keys. On a wide screen, move the console to the right. **Project terminal** copies a PowerShell or Bash command for a separate terminal. The browser cannot execute shell commands, approve plans or merge changes.

The menu beside the sun or moon offers light, dark, system and ambient themes. Ambient uses local time, with the light theme from 07:00 until 19:00. It needs no location or external resources. The standalone demo was checked across 18 scenes, six widths from 320 to 1440 pixels and both colour schemes in Chromium.

![Aurora sample board](dashboard-en.png)

Open [the offline demonstration](../Demonstracao.html) to inspect 18 scenes. **PT** and **EN** change the language without changing the current scene. Task navigation leaves execution intact. The shield opens project permissions on a live native dashboard. The offline folder observer keeps its language choice in memory for the current session.

### Before implementation

- A card lists declared dependencies, file count, planned checks and the count of `AGENTS.md` and `AGENTS.override.md` guides along target paths. A partial scan leaves some paths unconfirmed.
- Retrieval tasks suggest checking sources, missing evidence and data separation. Tool integrations suggest local mock servers, denied actions and retries. Persistence changes need evidence of rollback. Recommendations do not grant execution rights.
- Separate a local skill file, an unambiguous planning request and verified use. Duplicates need inspection. If no single enabled to-tickets skill can be chosen, the planner can use built-in instructions.

### Reviews, limits and cache

Follow the candidate commit in the code, checks, reviews and delivery tabs. A requested correction stays visible when another review arrives. When an exceptional round has exhausted its limit, do not repeat the build. Preserve evidence and inspect the handoff. The observer remains available.

**Card sessions** shows the cached fraction of input in the current turn. For example, 40 out of 100 input tokens means 40%. A measured zero stays zero. On completed turns the dashboard labels missing read and write counts separately. Codex supplies read counts when available. The adapter cannot infer cache writes by subtraction. **First text** measures elapsed time to the first nonempty text delta when available, without storing the text. Total duration includes tool work. These timings alone cannot establish network latency or savings. No extra requests warm the cache.

## Scope

| Area | Available | Remaining work |
| --- | --- | --- |
| Appearance and language | English and Brazilian Portuguese in core screens, themes, Fábio and choice of shell | Native Windows interaction, older diagnostics and historical manuals |
| Project preparation | Local Git exclusion and setup before the first commit | Planning and implementation need a valid Git base. Exclusion cannot prevent force-adding files |
| Planning | Interview record, PRD or SPEC to slices, cards, checks and dependency records | Evaluate model-generated slices and language with real projects |
| Context and skills | Stack, CI, tests, guide links, per-card checks and requested method | A local inventory cannot prove skill use or coverage |
| Delivery | Kanban, review, diff, PR, CI and merge state when available | GitHub delivery requires separate authorization. Guided setup uses local branches |
| Continuity | Handoff near 60% of measured context and session change near 65%. Remove the temporary handoff after confirmed reading | Missing telemetry stays unknown. Test the full cycle across providers |
| Verification | Regression and checks tied to the candidate, up to four reviewers and bounded attempts | Each project still needs independent evidence at its intended destination |
| Parallel work | Compatible groups and up to two authorized tasks with separate resources | Multi-repository planning currently maps dependencies. Full cross-repository orchestration is pending |
| Alerts | Local sound and browser notifications when allowed | Native background delivery and paired mobile decisions |
| Runtime | TypeScript 7 in new modules, multiple sample stacks, Codex executor | Legacy JavaScript, more providers and sustained workload tests |

See [engineering guidance](engineering.md), [data handling](../SECURITY.md) and [the delivery walkthrough](operations.md#follow-a-change-from-test-to-delivery).

## Measurements

These historical measurements describe specific builds and environments. They cannot predict the performance of the current bilingual preview.

| Dashboard request | Samples | Median | 95th percentile | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Windows Server 2025, stable plan | 20 | 4.59 ms | 7.00 ms | 7.02 ms |
| Windows Server 2025, updated checkpoint and diff | 14 | 201.04 ms | 244.97 ms | 244.97 ms |
| Linux, stable plan | 200 | 4.23 ms | 7.70 ms | 12.86 ms |
| Linux, updated checkpoint and diff | 200 | 15.38 ms | 22.43 ms | 37.08 ms |

The [Windows sample](medicao-painel-windows-0.4.1.json) covered 34 responses in 59.61 seconds. The [Linux sample](medicao-painel-linux-0.4.1.json) covered 400 responses in 718.22 seconds. Median resident memory rose from 70.13 MiB in the first 100 Linux samples to 74.13 MiB in the final 100, with a 74.50 MiB peak. Repeat at the intended duration before interpreting a trend. The [measurement tool](../tools/soak.mts) accepts minutes, with a default of 15 and maximum of 1,440. Use `npm run --silent measure -- 12` to reproduce the Linux duration.

A separate short Linux sample with Node.js 24.24.0 and headless Chromium 141 measured five launches without the opening animation. The menu appeared in 153–218 ms, with a median of 174 ms. CLI and dashboard server RSS were 51.7 and 45.4 MiB respectively. Browser PSS was 185.5 MiB including children. RSS and PSS use different accounting. First render took 106 ms in one run. Median local state request time was 1.35 ms over 30 samples. Six unchanged polls in roughly 12 seconds caused no content redraws. There were no live agents, builds or CI in this measurement.

## Tests

For the bilingual preview, run `npm test`, `npm run preview`, `npm run preview:cli` and `node canal/preparar.mjs --conferir`. The no-Git case requires a temporary directory with no ancestor named `.git`. Even an empty marker from a sandbox changes the scenario.

The [interactive terminal test](../testes/terminal_session.py) covers keyboard input, switching projects, canceling and exiting. [Language and terminal tests](../testes/terminal-preferences.test.mjs) cover both language settings, preserved user input, the shell launcher and model requests using a test double. [Stack tests](../testes/stacks.test.mjs) cover input selection, card context, skills and the separation of planning from implementation. [Fábio tests](../testes/afk-companion.test.mjs) cover reactions, reduced motion, two-line rendering and timer cleanup. The native Windows shortcut requires Windows.
