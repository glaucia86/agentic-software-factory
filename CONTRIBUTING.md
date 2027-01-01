# Contributing to Agentic Software Factory

**English** · [Português do Brasil](CONTRIBUTING.pt-BR.md) · [Project overview](README.md)

This guide is for authorized collaborators. Keep branches, code and review material inside the private repository. Confirm the terms of participation with the maintainer before contributing. Repository access alone grants no distribution rights.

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

Record user-visible changes in the [English](CHANGELOG.md) and [Portuguese](CHANGELOG.pt-BR.md) changelogs. Follow the [release checklist](docs/releases.md) when preparing a release.

## Make a focused change

- Describe the user-visible behavior and a way to reproduce it. For a defect, add a regression test that fails before the fix.
- Edit TypeScript and styles in `src/`. Regenerate tracked runtime files with `npm run preparar`. Preserve hand-written engine modules. Keep the offline walkthrough aligned with the dashboard.
- Maintain English and Brazilian Portuguese labels, keyboard access, narrow layouts, both themes and reduced motion. Keep model and shell permissions explicit.
- Use synthetic repositories, readable mock responses and disposable profiles. Never include private URLs, provider keys, full prompts or actual execution logs in a PR.

## Verify and request review

```bash
npm test
npm run check:context
npm run preview
node canal/preparar.mjs --conferir
git diff --check
```

Use `npm run preview:cli` for terminal changes. For documentation, check relative links, heading anchors and commands from a fresh extraction. For a change to native behavior include the OS, runtime, build method and observed result. Record skipped tests explicitly.

Follow the [PR and preview guide](docs/agent-releases.md) on the exact commit. Open a focused PR against `feat/doctor-windows-041` and share your local evidence. GitHub Actions tests the proposed merge on Windows and Linux, checks the bilingual handbook and builds and tests Tauri on Windows, macOS and Linux. Look for **Factory PR gate** on the latest revision. If it fails, open the failing job under **Checks** for details.

Only pushes to the preview branch retain private desktop builds. To enforce the check before merging, a maintainer can require **Factory PR gate** in the rules for `feat/doctor-windows-041`. This workflow does not merge, deploy or publish releases.

For a suspected exposure, stop sharing artifacts and follow the [private reporting process](SECURITY.md).
