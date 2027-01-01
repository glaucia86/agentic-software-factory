# How Factory runs a sprint

**English** · [Português do Brasil](ARCHITECTURE.pt-BR.md) · [Overview](README.md) · [Operating guide](docs/operations.md) · [Data handling](SECURITY.md)

**Release candidate 0.5.0 · Native controller**

Factory keeps a sprint in the Git clone you opened. A card links a requirement to a test, a candidate commit, four reviews and a check after integration. You can inspect that chain even after the model session ends.

## Components and trust boundaries

Solid lines show local control and data flow. Dotted lines cross a separate permission boundary. A model or tool can run locally or use a remote service.

```mermaid
flowchart TB
    subgraph device["On your computer"]
        cli["CLI and Doctor"] --> control["Native controller"]
        profile[("User settings and grants")] --> control
        control <--> work["Git worktrees and tests"]
        control <--> state[("Sprint state and evidence")]
        state --> ui["Local dashboard or desktop"]
    end
    control -.-> model["Planning model or Codex"]
    control -.-> remote["GitHub pull request and CI"]
    ui -.-> tool["Approved MCP tool"]
    classDef controller fill:#153C54,stroke:#153C54,color:#FFFFFF,stroke-width:2px
    classDef storage fill:#E7F5F0,stroke:#237660,color:#103D32
    classDef adapter fill:#FFF3DC,stroke:#9A651F,color:#59390D
    class control controller
    class profile,state storage
    class model,remote,tool adapter
```

| Boundary | What to check |
| --- | --- |
| [Project and operating system](motor/lib/provas.mjs) | A worktree separates files and branches. Project tests, build scripts and hooks can still use your operating system account. Use trusted clones and synthetic data. |
| [Model access](src/lib/connections.mts) | A fresh clone has no authorized model. Choose a provider and purpose in **K**. A read-only planner may send material off device. Codex can read additional project files. Native unattended implementation requires an explicit Codex grant. |
| [Live dashboard](motor/lib/dashboard.mjs) | A loopback server checks a per-session value. Keep its URL private. The session can inspect evidence, change existing access and invoke previously granted tools with confirmation. New grants require the CLI. The [desktop window](docs/studio-desktop.md) hosts a local view. Closing it leaves independent runs alone. |
| [Delivery](motor/lib/github.mjs) | Guided execution targets a local branch. A GitHub run requires an explicit destination and a matching project grant. Permission to open a PR leaves the merge to a person. Permission to merge still requires the configured reviews, CI and repository rules. |

## From a document to a decision

1. **Check the inputs.** The [guided selector](motor/lib/doctor/entrada.mjs#L59-L104) looks in the clone root, `docs/` and `.factory/`. It prefers `spec.md`, then `PRD.md`, then `respostas-grill-me.md`. Duplicate copies of one type stop selection. If both SPEC and PRD exist, Factory reads both. It checks [short, explicit approval rules](testes/source-choice.test.mjs#L127-L142) about the same subject. If a conflict appears, [choose the rule](motor/lib/doctor/entrada.mjs#L38-L56) for the working copies or cancel.
2. **Review the documents.** **G** allows the selected provider to help plan. A [manual pause](testes/plan-base.test.mjs#L187-L225) at the start of a stage blocks that request and preserves the pause marker. A person [approves the PRD, answers any technical questions and approves the SPEC](docs/approval-flow.md) in the terminal before Factory creates slices. The [review record](motor/lib/approval.mjs#L283-L298) links the versions in `aprovacoes.json`.
3. **Review the plan.** Check the base, allowed files, commands, dependencies and acceptance criteria before **A** authorizes local execution. Reopening a saved plan checks its recorded inputs.
4. **Isolate the change.** The [scheduler](motor/lib/paralelo.mjs) normally runs one card at a time. A plan can allow two compatible cards in separate worktrees. The controller reapplies the second card's test and change separately on the updated base. It repeats verification and review there.
5. **Resolve failures.** The [controller](motor/lib/fluxo.mjs#L73-L80) allows up to three rounds. The same recorded failure cause twice can stop the card earlier. A pause (`PAUSADA`) saves the checkpoint. A blocked run (`BLOQUEADA`) requires reconciliation. If `RODANDO` remains after an unexpected exit, [inspect the last run](motor/lib/fluxo.mjs#L93-L98) before starting another writer.

### What the evidence establishes

In the [cart example](motor/exemplo/spec.md), the customer should see **R$10 for two R$5 mugs**. In the [plan](motor/exemplo/plano.json), T01 uses `node cliente.mjs 2` to check the total. The [smoke test](motor/exemplo/base.test.mjs) checks only single-unit prices. Look in `execucao/T01/provas-<sha>.json` for the two-mug result.

| Stage | Evidence and limits |
| --- | --- |
| Before the fix | RED must fail for the expected reason. Factory records the test digest. A missing dependency cannot demonstrate the price bug. |
| Candidate | [Verification](motor/lib/provas.mjs#L184-L201) checks the same test passes, runs the suite and checks each criterion. `provas-<sha>.json` ties the evidence to a base and candidate. The reversal check restores the base tree in a temporary Git index. Restoring application data requires a separate test. |
| Review | `revisao-<sha>.json` records verification, code, security and clarity reviews. Four distinct sessions outside the author group must approve the same base and candidate with 5/5 and no blockers. A changed candidate needs new reviews. |
| Integration | The target is `factory-local/<id>` or the authorized GitHub sprint branch `sprint/<id>`. The [controller](motor/lib/fluxo.mjs#L419-L446) checks the target tip and compares its Git tree with the reviewed tree. It runs the smoke command **in the local card worktree**. `resultado.json` links `sha`, `integrada` and `smoke`. A merge can produce a different SHA with the same tree. |
| Acceptance | `VERIFICADA_LOCAL` means locally verified. `INTEGRADA` records remote integration. Neither status proves behavior on a deployed service or device. At `AGUARDA_ACEITE`, inspect [the final checklist](motor/lib/fluxo.mjs#L550-L555) in `CANDIDATA.md`. For deferred checks, [verify the served version and behavior](docs/operations.md#verify-the-deployed-candidate). The human decision for a receipt is stored in `execucao/destino.json`. Release requires its own authorization. |

## Where memory lives

For a guided sprint, start in `.factory/sprint-01/`. The [CLI demo](motor/lib/demo.mjs) uses `sprint-piloto` in a temporary clone with simulated agents and real Git operations.

| Location | Contents and lifecycle |
| --- | --- |
| [Sprint directory](motor/lib/base.mjs#L171-L191) | `origem.json` identifies the guided source, branch, revision and digests. `spec.md`, `plano.json`, `dependencias.json`, `implementation-slices.md` and `tickets/` describe the saved work. Derived documents depend on the starting point. |
| [Execution directory](motor/lib/fluxo.mjs#L54-L72) | `execucao/estado.json` is the current checkpoint. `HANDOFF-SESSION.md` is its readable summary. Both update as work advances. `eventos.jsonl` accumulates events. Pause records (`PAUSA-<version>.json`), card evidence and the final checklist remain after a session ends. |
| [Git and worktrees](motor/lib/base.mjs#L52-L82) | `.factory/wt/` holds working copies. Git retains branches and commits separately. Locks in the common Git directory protect active operations. Check the process, branch, tip and pending effects before retrying an interrupted run. |
| [User profile](motor/lib/perfil-io.mjs) | Under `~/.agentic-factory/`, `cli-visual.json` stores preferences. `projects/<id>/` can contain `project.json`, run receipts in `runs/` and [Doctor recovery records](motor/lib/doctor/memoria.mjs) in `incidentes/`. Some recoveries save a state copy for comparison. An incomplete receipt can prevent a repeat. [`supervisao.sqlite`](motor/lib/doctor/reserva.mjs) coordinates supervision through a process lock. |
| [Connections](src/lib/connections.mts) | `~/.agentic-factory/connections/<id>/policy.json` holds grants. `last-request.json` replaces the previous inference-attempt receipt with time, purpose, provider, policy revision and prompt byte count. It cannot establish everything the client read or sent. |
| [Instruction studio](motor/lib/studio.mjs#L71-L104) | In the connections directory, `studio.json` stores local rule versions and notes. `studio-next.json` reserves one version for a new guided plan. Saving that plan clears the reservation and keeps the selected version in the plan. Advice and recorded observations grant no delivery rights. |

### What survives a session change

- **Context use.** With valid [Codex telemetry](motor/lib/codex.mjs#L127-L142), Factory checkpoints at 50%, requests a wrap-up at 60% and requests interruption at 65%. Samples can arrive late or skip a threshold. With no valid sample the [turn result](motor/lib/codex.mjs#L212-L224) asks to release the session. A new writer starts when needed. These thresholds do not establish a performance advantage over automatic compaction.
- **Card handoff.** A `HANDOFF` result writes `execucao/<card>/<role>/handoff.md`. A different session must match the phase, round, version and worktree inventory, then confirm the reading identifier. Factory [records the receiving session, digest and time before removing the temporary file](motor/lib/troca.mjs#L25-L53). A failed confirmation preserves the file. The [recovery path](motor/lib/fluxo.mjs#L186-L213) can try a fresh reader. After [two handoffs without verified progress](motor/lib/fluxo.mjs#L222-L235) by the same role, Factory blocks the run unless the implementer qualifies for [one local split](motor/lib/subdivisao.mjs#L41-L73) within the existing budget.
- **Operator handoff.** A pause or block can create `.factory/handoff.md` and `handoff.controle.json`. The [matching resume or optional session hook](motor/lib/handoff.mjs#L61-L95) can consume this pair. The sprint summary and evidence remain.
- **Short-lived context.** An [MCP preview](src/lib/mcp.mts#L270-L320) expires after one minute. A read explicitly offered to interactive planning stays in process memory for up to five minutes and is consumed once. Derived documents can retain that content.

### Retention and external clients

Git exclusion protects against routine staging. Backups, sync tools and other processes under your account may still copy the files. Keep the original clone and receipts during active work. At closeout, review worktrees, local evidence, user profiles, backups and external records separately. This preview provides no automatic retention period for sprint records.

Codex and other clients control their own history and authentication. Dedicated API keys use [OS credential protection](src/lib/provider-access.mts) separately from the grant record. Provider retention, GitHub records and tool-server logs follow their own policies. Revoking local access cannot recall transmitted data. [Cached input](src/lib/telemetria.mts#L21-L52) counts reuse reported for a turn. Missing data stays unknown. A cache hit gives no assurance that a model retained or followed a requirement.

[Handoff tests](motor/tests/supervisao.test.mjs#L198-L226) · [Simulated threshold tests](motor/tests/fabrica.test.mjs#L36-L51) · [Engineering guide](docs/engineering.md)
