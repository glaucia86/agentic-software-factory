# Engineering guide for the private preview

**English** · [Português do Brasil](engineering.pt-BR.md)

## What the product should prove

A successful run links a requirement to its regression, the candidate commit, the reviewers that examined that commit, and the proof used to deliver it. A pause should preserve that chain. The active project keeps control of its merge rules.

[Orca](https://orca.dev/docs/cli/orchestration) already coordinates tasks, supervised workers and decision gates. [T3 Code](https://t3.codes/docs/workflows) offers workflows with persisted steps. Agent orchestration alone is a shared capability. Evaluate Factory on recovery correctness, review invalidation after code changes, operator time, reproducibility and evidence quality. This is a product hypothesis. Validate it against both tools with the same tasks and acceptance criteria before making comparative claims.

## Module boundaries

| Responsibility | Source of truth | Check |
| --- | --- | --- |
| CLI layout, animation and viewer lifetime | `src/lib/doctor/` | Narrow TTY, canceled exit, reduced motion and one observer |
| Language and preferences | `src/lib/doctor/appearance.mts`, `src/lib/doctor/locale.mts` and `src/ui/language.mts` | Exercise both languages, a saved legacy profile and a live switch. Run `node --test testes/terminal-preferences.test.mjs` |
| Guided preparation | `src/lib/doctor/setup.mts` and `src/lib/project-context.mts` | Separate planning and writing decisions. No remote operation during inspection |
| Card preparation | `src/lib/task-readiness.mts` and `src/lib/project-context.mts` | Match the card's own criteria. Keep raw guide text, paths and commands out of the new summary |
| Session metrics | `src/lib/telemetria.mts` and `src/ui/activity.mts` | A new turn cannot inherit cached input or duration. Missing measurements differ from a measured zero |
| Handling sensitive data | `src/lib/privacy.mts` | Synthetic fixtures for documents, child environments and local responses |
| GitHub account context | `src/lib/github-binding.mts` | Stop when account, repository, permission or visibility changes |
| Board | `src/ui/kanban.mts` | A card belongs to one lane. Local verification and remote integration have different labels |
| Portable distribution | `tools/preview.mts` | Explicit allowlist. Test re-extraction outside the original checkout |
| Portable diagnostics | `tools/verify-preview.mts` | A disposable Git repository, canceled input, private workspace and preserved manual pause. Windows invokes the actual batch launcher |
| Dashboard measurements | `tools/soak.mts` and `tools/soak-server.mts` | Run the packaged monitor separately from the HTTP client. Validate every revision and diff before accepting a sample |
| Existing runtime | `motor/lib/`, `motor/compat/` and `canal/` | Preserve on-disk field names, commands, adapters and installed trust anchors |

Write new implementations and domain identifiers in English. English is the official language and the default for new profiles. Provide Brazilian Portuguese for each new user-facing message. Existing profiles without a language preference retain Portuguese. Test both languages with the same inputs. The language setting applies to new prose in plans and reviews. Keep user documents, console evidence, enum values, paths and commands unchanged. The read-only offline observer keeps its selection in memory. Legacy wire names, generated code and project-facing contracts are migration boundaries. Preserve a compatibility facade until all consumers and saved-state tests migrate. Never mechanically rename existing project checkpoints. Check in generated runtime modules so a user can run the CLI without a TypeScript toolchain.

Run `npm ci --ignore-scripts`, `npm run build`, `npm run preparar` and `npm test`. The private runtime manifest includes tracked files only. Stage new runtime paths before preparing it. `npm run preview` builds a separate test bundle locally. It does not publish, sign, update or install a release. The Windows shortcut test needs Windows. Linux tests use Node 24+, Git and Python 3.

## Context and harness

Keep root instructions short and link to scoped rules. Review applicable instructions before a card. Map likely test commands and checks before starting implementation. The guided inspection counts links and checks for conventional manifests, test directories and CI locations. A hint cannot prove coverage or discover every package in a monorepo. See the [harness guide](https://harness-guide.com/guide/what-is-harness/).

Use the existing Codex connection for now. New provider adapters should expose availability, capabilities, planning, implementation, cancellation, session metrics and typed outcomes. Keep authorization, provider configuration, repository policy, eligibility for recovery and proof checks outside prompts. Never silently switch providers or transfer session content between accounts. Multiple providers remain future work.

### Evidence before implementation

- Count candidate guide files along each validated target path, including the regression test. Only inspect metadata for this count. The separate root guide audit still reads bounded Markdown. Never descend through symlinks. Report an incomplete scan when a link, unreadable directory or budget prevents inspection. Bounds are 64 target files per card plus its test, 12 directory levels and 256 distinct directories across the plan. Recompute on reopening without changing the saved plan.
- Project keywords may inform the shared harness. Per-card checks use the title, intended result, reference, failure and acceptance criteria. Recommendations do not authorize commands or imply passage. Skill presence, an unambiguous request recorded during planning and verified execution are separate facts. Never infer the third from the first two.
- The private observer needs an explicit paused state and the active card's limit marker. A fourth round by itself is insufficient. Preserve separate interventions and stale-reading warnings. The portable ZIP excludes the private adapter and launcher binding.
- Cache metrics use a single valid usage event from the current turn. The percentage uses input tokens as its denominator. Elapsed turn time includes tool work. Avoid estimating cost savings or network latency from either measure.

## Optional skills to evaluate

| Purpose | Candidate | Acceptance check |
| --- | --- | --- |
| Module boundaries | [improve-codebase-architecture](https://skills.sh/mattpocock/skills/improve-codebase-architecture) | Map duplicated responsibilities and propose a testable boundary before changing files |
| Vertical slices | [to-tickets](https://skills.sh/mattpocock/skills/to-tickets) | Preserve the requirement, observable behavior, dependencies and proof per card |
| Regression tests | [tdd](https://skills.sh/mattpocock/skills/tdd) | Demonstrate a meaningful failure before the fix |
| Incident diagnosis | [diagnose](https://skills.sh/mattpocock/skills/diagnose) | Reproduce the incident in a disposable fixture and retain a regression |
| Continuity | [handoff](https://skills.sh/mattpocock/skills/handoff) | Resume from confirmed evidence on the same version |
| Secure development | [security-best-practices](https://github.com/openai/skills/blob/main/skills/.curated/security-best-practices/SKILL.md) | Review data boundaries and provider-specific defaults |
| Browser behavior | [webapp-testing](https://github.com/anthropics/skills/blob/main/skills/webapp-testing/SKILL.md) | Verify status changes, keyboard operation and overlays in Playwright |

Review the source, publisher, scripts, permissions and license before enabling a skill. Record the reviewed revision. The guided planner can use internal instructions when to-tickets is unavailable. A requested skill is not proof of execution. A strict project profile can still require particular skills. The application does not automatically install this list.

## Release criteria

Use `npm run --silent measure -- 12` for a JSON report. The timer starts after warming up each path. The fixture seeds 350 events, then alternates a stable plan with checkpoint updates and a real Git diff. The client fails on a stale response, an unexpected card or a missing change. The report compares median RSS and heap use in the first and last quarters. Repeat at the intended session length before interpreting a trend.

On Windows, run `node --test testes/atalhos.test.mjs testes/preview.test.mjs` after installing development dependencies. The shortcut test uses temporary destinations. The ZIP also supports a standalone check with Node and Git via `Verificar Windows.cmd`. Redirected input cannot establish interactive keyboard, folder picker or notification behavior.

Start from synthetic data and a disposable clone. Verify that local mode leaves the original branch unchanged, recovery preserves evidence and interrupted planning starts no writer. Compare a TypeScript tool policy and a Python retrieval example with real tests and simulated agents. These tests exercise local adapters, not a live MCP server or vector store. Test Windows, additional stacks, provider logins, remote identity changes, repository visibility and rollback independently before widening access.
