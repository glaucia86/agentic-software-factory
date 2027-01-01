# Review a sprint before Factory writes code

[Operating guide](operations.md#start-a-sprint) · [Português do Brasil](fluxo-aprovacao.md)

The product requirements document (PRD) describes what someone should be able to do. The specification (SPEC) defines how the team will implement and check it. **A person approves both versions in the native terminal before Factory generates any slices.** Starting implementation takes a separate decision.

## Walk through a decision

Suppose the playground has two tasks. A is open and B is done. Someone wants to hide completed tasks. If the implementation deletes B, the first view looks right. Only the return to **All** reveals the mistake.

| In the terminal | What to check | How to continue |
| --- | --- | --- |
| **K** then **N** | Check which provider can receive project context, drafts and interview answers. Inspect the project and its guides. | Press **G** to allow planning. |
| Product review | **AC-001** shows only A under Pending. **AC-002** brings back A and B under All, with their original status. | Type **PRD** after reading the displayed version. |
| Technical interview | How should the filter preserve the collection? A derived view keeps B available. | Answer in your own words. Factory asks one question at a time, with a recommendation and its reason. |
| Technical review | Check that the revised SPEC covers both the filtered list and the return to All. Check scope, error cases, contracts and evidence. | Type **SPEC** to allow slicing. |
| Plan | Check the permitted files, dependencies, risk and test commands on each card. | Press **Enter** to save the plan for later, or **A** to authorize local implementation and tests when available. |

Check the displayed path and SHA-256 before approving. If the terminal masks part of a document, read the local file. In a review or question, **Enter** pauses. Edit the draft at the path shown, then reopen the guide. Factory checks the versions again. Changing an approved PRD means reviewing the product decision and the technical work that depends on it again.

## Start with what you have

Use one copy of each available file in the project root, `docs/` or `.factory/`. Keep the original interview private. A disposable clone with synthetic examples is a good starting point.

- With `respostas-grill-me.md`, Factory asks for a PRD with acceptance scenarios in Gherkin.
- With `PRD.md`, start at product review. Factory drafts the SPEC after approval.
- With `spec.md`, Factory reuses the technical draft. If you have no PRD, review the proposed product requirements derived from the SPEC. An existing pair still needs both approvals.

In a fresh clone, if these untracked documents are the only changes, `doctor` can show **WAITING · DOCUMENTO_LOCAL**. Press **N** in the project menu to check the contents. This diagnosis grants no permission to edit or run the project. If you also have code changes, preserve them before starting.

For an explicit acceptance conflict between the two documents, compare the two excerpts and choose the rule that applies. That choice resolves the planning copy. You still approve the documents separately.

For a different sprint ID, run `node /path/to/motor/fabrica.mjs planejar 07 ./spec.md` from the project root in an interactive terminal. To import an existing plan, place `PRD.md` next to the SPEC and use `node /path/to/motor/fabrica.mjs importar 07 ./spec.md ./plano.json`. The import requires both local reviews and skips the model interview. Inspect the commands in the imported plan before authorizing execution.

The planning stages can request `to-prd`, [`create-specification`](https://github.com/github/awesome-copilot/tree/main/skills/create-specification), [`grill-me`](https://github.com/mattpocock/skills) and `to-tickets`. Generated specifications use a YAML header and eleven numbered sections. The technical interview looks for unresolved decisions and may finish without a question. The review allows up to 16 questions and 2,000 characters per answer.

For Codex, Factory only requests a skill when a single enabled catalog entry matches the stage. Other planning providers and missing or ambiguous skills use the built-in instructions. A skill request records intent. It does not prove that a provider followed the skill. Planning installs no skills and publishes no issues.

## Check the evidence

The first guided sprint uses `.factory/review-01/` for local review and `.factory/sprint-01/` for the saved plan. Treat both as private. The selected planning provider can receive material you authorize with **G**.

| Saved file | What it tells you |
| --- | --- |
| `PRD.md`, `spec.md`, `respostas-grill-me-tech.md` | What you reviewed and which technical decisions informed it |
| `aprovacoes.json` | Which document versions you approved |
| `contexto.json` | Which planning stages requested skills or used built-in instructions |
| `implementation-slices.md`, `tickets/T01.md`, `dependencias.json` | Which card covers each requirement and what can safely run together |

If the PRD or SPEC links to a missing `respostas-grill-me.md`, the sprint's `LEIA-ME.md` explains how to check the original. Factory leaves the link intact. It does not fetch an interview just because a document links to it.

Follow a scenario from `AC-001` to `REQ-001`, `TEST-001` and the corresponding card. These links show coverage in the plan. To verify an implementation, look for a test that fails for the intended reason on the base, passes on the candidate and is backed by a check of the integrated result. A local check grants no permission to publish or merge.

For a Node.js smoke check, the evidence can display up to three passing test names. If the runner only lists files, the summary flags the missing behavior description. Use the acceptance checks and observed outputs to confirm the result.

For direct `node --test` runs using the built-in spec or TAP reporter, include a unique acceptance ID in the test name. If the run includes skipped or pending cases, Factory matches that ID against an executed test with the expected outcome. A suite heading or a skipped case cannot prove the behavior. A successful exit with zero passing tests cannot satisfy a green check. Other runners may need their own evidence checks.

If Git reports only trailing whitespace in editable application files, the author receives the locations and can correct them within the original attempt limit. The checks run again before the commit. Repeating the same issue in the same files blocks the card. Frozen test files and other Git failures still require investigation.

From a source checkout with Node.js 24+ and Git, run the [isolated rehearsal](../testes/approval-journey.test.mjs) with `node --test testes/approval-journey.test.mjs`. It scripts the provider and human inputs. Real Git and Node checks exercise the filter in a temporary clone, including the return to All. The rehearsal leaves final acceptance pending.
