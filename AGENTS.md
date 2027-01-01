# Agentic Software Factory

Start with the requested outcome, authorized repository, branch and a failing example. Check `git status --short --branch`. Preserve existing work and project permissions.

## Load only the context you need

Read the nearest applicable instructions, the relevant symbol and its test. Follow **one** route in your language when needed. Keep raw logs, credentials and other cards out of prompts. Return the changed paths, evidence and remaining uncertainty.

- Changing behavior or selecting skills? [Context and verification](docs/agent-context.md) · [Português](docs/agent-context.pt-BR.md)
- Submitting, reviewing or releasing? [PRs and previews](docs/agent-releases.md) · [Português](docs/agent-releases.pt-BR.md)

## Before opening any PR, including a draft

Find an open issue for this outcome in the same repository. If none exists, create one with authorization before opening the PR. Verify the issue number and acceptance criteria. Stop if the issue is missing, closed or itself a PR. Include `Refs #N` in the PR body, select one SemVer impact and update both changelogs and the affected bilingual guides. Reviewers check these against the issue.

For code going to `main`, update both READMEs, both changelogs and the bilingual site manual in the same PR. Verify the generated guides with `node site/check.mjs`. Keep release approval, merge and signed publication separate.

## Before handing off

Keep English and pt-BR behavior aligned. Reproduce the failure with synthetic data, fix the source, run the focused regression and check the delivered behavior. Record any missing proof.

Before **every PR and release tag**, run `npm run check:context` on the exact revision. Check dependencies, the current base, CI and the release channel. Keep preview tags on verified merges, with bilingual notes. Never promote a preview to the stable updater.
