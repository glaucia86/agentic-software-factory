# Contributing to Agentic Software Factory

**English** · [Português do Brasil](CONTRIBUTING.pt-BR.md) · [Project overview](README.md)

This repository and CI logs are public. Use synthetic examples and keep customer data, credentials and incident details out of the PR. Confirm contribution and distribution rights with the maintainer.

## Set up a development checkout

Install Git and Node.js 24 or newer with SQLite. Start on the preview branch. Keep credentials and real customers' data out of fixtures.

```bash
git switch feat/doctor-windows-041
git switch -c docs/example-guide
npm ci --ignore-scripts --no-audit --no-fund
npm run build:check
```

For the optional desktop host, follow [the native guide](docs/studio-desktop.md). The offline dashboard and local fixture tests do not require a model account.

## Choose a contribution

Read the [code of conduct](CODE_OF_CONDUCT.md). For a bug report, include the OS, version, smallest synthetic example and expected result. For documentation or translation, test the steps and keep both languages aligned. For accessibility, include the affected keyboard sequence and viewport. For code, identify the behavior and regression check. For new dependencies or artwork, provide the source, version and distribution terms.

## Start with an issue

Search open issues in this repository before opening any PR, including drafts, fixes, documentation and CI. Reuse a matching issue or [describe a new one](.github/ISSUE_TEMPLATE/change.md) first. Verify that it is open and describes the expected result and acceptance checks. For sensitive incidents follow [private reporting](SECURITY.md) and keep the tracking issue free of sensitive details.

Include `Refs #N` in the PR body with the actual issue number. Link the PR back from the issue. State which checks passed and which remain. A preview merge does not close unfinished work.

## Choose one SemVer impact

| Classification | Effect on the product |
| --- | --- |
| `semver:none` | No product contract change, for example docs, tests, CI or an internal refactor |
| `semver:patch` | Compatible fix, including security and performance corrections |
| `semver:minor` | New compatible capability |
| `semver:breaking` | Incompatible change in 0.x. Bump the minor version with explicit approval and migration steps |
| `semver:major` | Incompatible change from 1.0.0 onward |

Check commands, APIs, stored data and documented behavior. Use the highest impact since the previous stable release when grouping changes. From 0.4.0 a fix gives 0.4.1 and a feature plus that fix gives 0.5.0. Declaring 1.0.0 is a separate stability decision.

Record every update in the [English](CHANGELOG.md) and [Portuguese](CHANGELOG.pt-BR.md) changelogs. Update affected site guides, commands, README files and demos in both languages. For internal changes, explain in the PR why the user steps stay the same. Reviewers verify both languages against the issue. Follow the [release checklist](docs/releases.md) for signed publication.

## Make a focused change

- Describe the user-visible behavior and a way to reproduce it. For a defect, add a regression test that fails before the fix.
- Edit TypeScript and styles in `src/`. Regenerate tracked runtime files with `npm run preparar`. Preserve hand-written engine modules. Keep the offline walkthrough aligned with the dashboard.
- Maintain English and Brazilian Portuguese labels, keyboard access, narrow layouts, both themes and reduced motion. Keep model and shell permissions explicit.
- Use synthetic repositories, readable mock responses and disposable profiles. Never include private URLs, provider keys, full prompts or actual execution logs in a PR.

## Verify and request review

```bash
npm test
npm run check:context
node site/check.mjs
npm run preview
node canal/preparar.mjs --conferir
git diff --check
```

Use `npm run preview:cli` for terminal changes. For documentation, check relative links, heading anchors and commands from a fresh extraction. For a change to native behavior include the OS, runtime, build method and observed result. Record skipped tests explicitly.

Follow the [PR and preview guide](docs/agent-releases.md) on the exact commit. Open a focused PR against `feat/doctor-windows-041` and share your local evidence. GitHub Actions tests the proposed merge on Windows and Linux, checks the bilingual handbook and builds and tests Tauri on Windows, macOS and Linux. Look for **Factory PR gate** on the latest revision. If it fails, open the failing job under **Checks** for details.

For a release, branch from the verified preview and target `main` with an integration PR. Every code change targeting `main` must update both READMEs, both changelogs and at least one bilingual manual source in `site/chapters.mjs` or `site/operating-guide.mjs`. Cover changes to verification or compatibility there even when commands stay the same.

**Documentation & Release Gate** checks one standalone `Refs #N` line, the open issue's date and type, a single `semver:minor` or other supported impact in the PR body, version metadata and the documentation diff. Reviewers check the accuracy of both translations and the aggregate impact. **Factory PR gate** also requires a fresh portable installation and Tauri tests on all three platforms. Only preview pushes retain test builds. Maintainers can require the gate in branch rules. CI never merges or signs a release.

For a suspected exposure, stop sharing artifacts and follow the [private reporting process](SECURITY.md).
