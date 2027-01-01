# Operating guide

[README](../README.md) · [Português](operations.pt-BR.md)

For this 0.5.0 candidate use the portable ZIP in a fresh folder. The 0.4.0 Windows launcher needs a [one-time migration](updates.md) after stable publication.

## Try it offline

Open [Demonstracao.html](../Demonstracao.html) in a browser to explore 18 dashboard scenes with simulated data. **PT** switches to Brazilian Portuguese and **EN** switches back. The selector keeps the current scene and card. The demo never touches a repository.

![Factory showing parallel reviewers for the sample Aurora project](dashboard-en.png)

The [interactive terminal preview](../demo/cli/) uses the native setup renderer and animation frames. Run `npm run preview:cli` after installing development dependencies. Open `dist/Factory-CLI.html`, press **O**, or choose **Simulate AFK** to see how Fábio responds to 17 events. All fonts, images, and sample data are included in the HTML. It cannot run commands or approve work on your machine.

## Open the CLI

Extract the portable preview to a fresh folder outside your projects and any existing installation. The preview does not update an installed copy. Try a disposable, trusted clone with synthetic data and a first Git commit. Set your Git identity before running tests that record commits.

| Where you are | Open the menu | Run the offline example |
| --- | --- | --- |
| Shell chooser | `node factory.mjs` | `node factory.mjs --demo` |
| PowerShell | `.\factory.ps1` | `.\factory.ps1 --demo` |
| Bash | `bash ./factory.sh` | `bash ./factory.sh --demo` |

You can pass a quoted project directory instead of `--demo`. Paths are relative to the calling directory. To select an installed shell for one launch, pass `--shell pwsh` or `--shell bash` immediately after `node factory.mjs`. Press **Enter** in the chooser to keep your current terminal. On Windows, the chooser looks for PowerShell and Git Bash. In WSL, use the Bash command and the Linux installation of Git and Node. If local policy restricts PowerShell scripts, use `node factory.mjs --shell current`.

On Windows, run **Verificar Windows.cmd** from the extracted folder for a disposable local check. Then open **Agentic Software Factory.cmd** to choose a shell and project. The stable [Windows installer](https://github.com/glaucia86/agentic-software-factory/releases/latest) and its update channel are separate from this preview. The portable ZIP omits private controllers and account-specific update data.

### Appearance and language

Fresh installs start in English. Existing appearance files without a language field retain Brazilian Portuguese. Press **O** in the project menu or guided setup. Press **9** to switch languages, then **S** to save. The keyboard actions keep the same meaning in either language. New PRDs, specifications, card descriptions and reviews are requested in the selected language. Saved documents, quoted evidence, identifiers and commands retain their original text.

| Key | Action |
| --- | --- |
| **1–4** | Toggle the opening, Fábio, motion, and tips |
| **5** | Switch between a two-line strip and the detailed sprite |
| **6**, **←**, **→** | Preview the next or previous palette |
| **7** | Cycle bold, italic, and regular emphasis |
| **8** | Choose the shell used by the launcher on its next start |
| **9** | Switch between English and Brazilian Portuguese |
| **R**, **S**, **Enter** | Reset the draft, save, or cancel |

![Dracula preview with Fira Code, the Bash launch command and terminal settings](cli-settings.png)

The native CLI saves preferences in `~/.agentic-factory/cli-visual.json`. Custom palettes require true color. Terminals without it use their own ANSI palette. Your terminal application owns the font family and size. The HTML preview supports JetBrains Mono, Fira Code, IBM Plex Mono and your default monospace font. **Export for VS Code** downloads colors and font settings. Install the font locally and merge the relevant keys into your existing settings. The export never changes the default shell. The preview, the dashboard, and the native terminal store their choices separately.

### Fábio at work

At startup Fábio walks to the logo, turns his wrench twice, and enters through the door. Three white squares light up above the chimney. Press **Space** to skip or **Ctrl+C** to exit. The full opening takes about 2.9 seconds. Narrower terminals use a shorter opening. With `FACTORY_MOTION=0`, the opening is skipped and Fábio stands still. Use `FACTORY_VIEW=log` for a text-only event stream.

The two-line strip adapts the sprite to terminal characters. With more space, turn off two-line mode to use the full 16 × 16 design. During a run Fábio reacts to checkpoints, handoffs, reviews, CI waits, pauses, and test results. A check mark requires both recorded delivery and a passing test at the target. The animation never changes a task, grants permission, or writes frames into the event log.

## Choose where AI can process the project

Open the project and press **K**. From the project root you can also run `node /path/to/factory.mjs --connections`. A new clone starts with **On device only**, no model and no GitHub publishing. Select a model and a purpose before planning. **S** confirms and **Enter** cancels. Reopening a saved plan does not require inference.

The **shield** in the local dashboard and `/connections` in the navigation console open the same settings. Review the destination and scope, choose an approved model, switch to local processing or revoke access. Use the CLI to register a new provider or expand permissions. The offline demonstration only changes fictional data in memory.

[Provider setup and limitations](preview-0.4.1.md#connections-and-privacy) · [What leaves the computer](../SECURITY.md)

### Optional MCP tools

Type `/mcp` in the dashboard’s **Factory CLI** tab or use **K → M** at the native project menu. New clones have no servers. Add a trusted server and allow each tool individually in the native CLI. The dashboard can review arguments, run a tool once, refresh a catalog, pause a server or revoke access. Use `/` to see available shortcuts. The project shell stays separate.

[Setup, supported transports and per-call confirmation](preview-0.4.1.md#optional-mcp-tools)

## Start a sprint

Put the most advanced available document at the root of a trusted clone or under `docs/`. The guided flow accepts the interview record (`respostas-grill-me.md`), requirements (`PRD.md`), or a specification (`spec.md`). The initial native plan goes into `.factory/sprint-01/`.

1. Press **N** to inspect the stack, guides, test folders, CI and available skills. **C** can copy a Markdown file into `.factory/spec.md`. The source stays intact.
2. Check the data-sharing notice. **G** allows planning with the selected model. Remote planning can consume quota and send project context to your provider. If a plan already exists, review the saved cards without a new planning turn.
3. [Review the product and technical decisions](approval-flow.md) in the native terminal. Type **PRD** to approve the product scenarios. Resolve technical questions one at a time, then type **SPEC** to approve the consolidated specification for slicing. **Enter** pauses the review.
4. Use **1–4** to inspect the summary or cards, checks, skills and events. **E** follows a tip. Confirm planned tests, dependencies, scopes, risk and commands. A discovered skill may still need enabling in Codex.
5. Press **A** only when you intend to authorize implementation, writes to local branches and project tests. **Enter** leaves the saved plan in place. A manual pause or changed plan invalidates the decision.
6. Review the result and confirm behavior on the authorized destination. A GitHub workflow requires explicit authorization, a matching repository and required checks. Risk and approval rules still apply.

Use trusted projects only. Tests and scripts run with your account's permissions. Keep private dashboard links, local profiles, logs, documents, and candidate evidence confidential. Avoid real customer records, production credentials, or active sprints in a preview.

## Follow a change from test to delivery

In the [sample cart](../motor/exemplo/spec.md), two mugs at R$5 each must total R$10. Removing the last item must return the total to zero. Each behavior has its own acceptance check. The worker reproduces the failed check, makes a minimal change, repeats the journey and records the candidate revision.

```mermaid
flowchart TD
    P[Review product scenarios] -->|PRD approved| Q[Resolve technical questions]
    Q --> A[Review the consolidated specification]
    A -->|SPEC approved| B[Plan slices and dependencies]
    B -->|Implementation authorized| C[Create a worktree and reproduce the failure]
    C --> D[Implement and verify on the candidate]
    D --> E{Independent reviews}
    E -->|Changes requested within limit| C
    E -->|Decision or exhausted limit| F[Pause with evidence]
    E -->|Approved| G{Authorized delivery}
    G -->|Local| H[Integrate on the local sprint branch]
    G -->|GitHub| I[Open PR and check CI and policy]
    I -->|Blocked| F
    I -->|Allowed| J[Merge into the sprint branch]
    H --> K[Test the integrated result]
    J --> K
    K --> L[Next card or human acceptance]
```

Independent reviewers cover verification, code quality, security and clarity. A review belongs to a specific round, base and candidate commit. An independent preview still needs checks on the final base before delivery.

## Verify the deployed candidate

For a native sprint with planned `validacoesFinais`, the last integrated card stays in **Delivery** until the target checks pass and a person accepts that exact receipt. The executor stops at `AGUARDA_ACEITE`. Use a trusted local clone and an independently authorized test environment. The commands below only record evidence. They never open a network connection or deploy, publish or roll back code.

Doctor keeps the request visible in **Delivery** while you collect evidence or review a receipt. Copy each criterion from the approved plan. If the CLI or dashboard masks a phrase such as “password reset”, the original wording still determines whether the check matches.

With the portable ZIP, run these commands from the project root. Replace `factory` with `node "/path/to/Factory/motor/fabrica.mjs"` and use your sprint ID in place of `07`.

1. Run `factory destino 07 preparar staging PACKAGE_SHA256` with the authorized environment name and the lowercase SHA-256 from the build record. The expected commit comes from the integrated sprint tip. Keep the expected values separate from the service response.
2. Use your authorized test runner to check the served commit, package and behavior in that environment. Save the observation outside Git. Use the exact criteria in plan order, one `PASS` or `FAIL` and a short observation per check. In the JSON criterion, preserve line breaks and tabs as `\n`, `\r\n` or `\t` exactly as in the plan. Keep `observado` on one line. Replace the example values and record UTC time with milliseconds after preparation. Use `null` for a missing commit or digest. Exclude private links, personal data and credentials.

```json
{
  "ambiente": "staging",
  "sha": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "pacoteSha256": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  "http": 200,
  "observadoEm": "2027-01-01T10:00:00.000Z",
  "validacoes": [
    {"criterio": "Pending shows A", "resultado": "PASS", "observado": "Only A was visible"},
    {"criterio": "All restores both states", "resultado": "PASS", "observado": "A open, B completed"}
  ]
}
```

3. Run `factory destino 07 registrar observation.json`. Compare both full SHAs, digests and results with `factory destino 07` or reopen `factory dashboard 07` and select **Checks**. A non-2xx response, a different version or environment, or a missing or failed check leaves the card open and returns exit code 2. Malformed input returns 1 and leaves the previous record intact.
4. After review, record a human decision with `factory destino 07 aceitar RECEIPT` or `factory destino 07 recusar RECEIPT`. Use the full receipt printed for the current observation. Only a verified receipt can be accepted. A refusal returns 2. A new preparation or a newer observation reopens the card. A rollback needs fresh evidence.

The local record in `.factory/sprint-07/execucao/destino.json` preserves earlier observations and decisions. A receipt binds the recorded data to the sprint. It cannot authenticate the runner or the reviewer. The original AFK state, retry counts and local test results stay intact. Sprints without deferred checks keep their existing workflow.

## Read the dashboard

| View | What to check |
| --- | --- |
| Kanban | Which cards can move, which need a decision, and which are verified |
| Flow and delivery | Current step, PR, CI, merge confirmation and target test |
| Reviewers | Received reports, missing roles and requested changes |
| Code and checks | Diff and evidence for this exact candidate |
| Context and handoffs | Last measured usage and confirmation of handoff read |
| Card sessions | Turn duration and measured cached input |
| Doctor | Cause, recovery history and next action |

Where telemetry is available the native controller checkpoints near 50%, requests a handoff near 60%, and asks for a session change near 65%. A missing reading remains unknown. The receiving agent must confirm it read the temporary handoff.

### Catch up after a run

From the project root, run `node /path/to/factory.mjs --changes 01` with your sprint ID. Check pending decisions first, then verified results and changes to the work queue. Each result identifies the acceptance criterion for that card when evidence is available. The smoke test confirms the integrated revision. When nothing has changed, the summary points to the last card and keeps any pending acceptance visible. The portable launcher saves only hashes under `~/.agentic-factory/visits/`, separately for each clone and sprint.

### If the queue stops

After two handoffs without a new check, Factory can split an eligible local implementation into two consecutive steps. The failing regression must already be recorded and frozen. The approved plan must map each check to one of two independent files, for example `AC-001 [filter.mjs] Show only open tasks`. Each step needs a distinct local check. High risk, shared resources, parallel work or outstanding production edits prevent a split. The same card keeps its retry limit and goes through all checks and reviews.

Keep the original terminal open. Use **P** to follow the queue, **D** to inspect, **I** for recovery history and **H** for the controller's handoff when offered. Check the exact candidate and outstanding reviews. If another executor owns the work, a manual pause is active, proof is missing or a retry limit is exhausted, preserve the checkpoint and inspect the cause before resuming. Restarting a window does not reset a limit. An accepted candidate still requires separate release authorization.

## Files and integrations

| Location | Contents |
| --- | --- |
| `.factory/review-01/` | Local drafts while a review is in progress |
| `.factory/sprint-01/` | Reviewed PRD and SPEC, technical interview, approvals, `implementation-slices.md`, `dependencias.json`, `plano.json` and task cards |
| `.factory/wt/` | Git worktrees |
| `.factory/sprint-01/execucao/` | State, events, evidence and session handoffs |
| `.factory/handoff.md` | Temporary pause handoff |
| `~/.agentic-factory/` | Per-user preferences, private profiles and installed releases |

See the [cart plan](../motor/exemplo/plano.json), [retrieval checks](../motor/exemplo/contratos/rag.test.mjs), [MCP contract](../motor/exemplo/contratos/mcp.test.mjs) and [workspace example](../motor/exemplo/factory.workspace.json). Workspace planning maps dependencies across clones. Complete cross-repository execution remains under development.

## Development

```sh
npm ci --ignore-scripts
npm run build:check
npm test
npm run preview
npm run preview:cli
```

Edit the TypeScript sources under `src/` and regenerate with `npm run preparar`. The two preview commands create `dist/Agentic-Software-Factory-Preview.zip` and `dist/Factory-CLI.html`. Neither publishes a release. The [engineering notes](engineering.md), [preview matrix](preview-0.4.1.md) and [update guide](updates.md) document the existing controller and version-specific limits. Some diagnostic messages, legacy adapters, and the historical engine manuals remain in Portuguese. Machine-readable identifiers, filenames, project text and command names retain their original spelling.
