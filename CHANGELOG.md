# Changelog

**English** · [Português do Brasil](CHANGELOG.pt-BR.md) · [Releases](https://github.com/glaucia86/agentic-software-factory/releases) · [Tags](https://github.com/glaucia86/agentic-software-factory/tags) · [Activity](https://github.com/glaucia86/agentic-software-factory/activity)

## Unreleased

### 0.5.0 candidate for `main`

The candidate brings together changes since 0.4.0, including [preview v0.4.1-preview.14](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.1-preview.14). Version 0.5.0 remains unpublished. The repository is public. The product has no open source license yet.

- **Planning and review.** Approve the PRD and SPEC separately before slicing. Inspect evidence by commit in Kanban and Pipeline and record cross-repository checks in the instruction studio. Each clone needs its own run.
- **Local testing.** In a clean source tree, install dependencies with `npm ci --ignore-scripts --no-audit --no-fund`. Run `npm run preview` to create `dist/Agentic-Software-Factory-Preview.zip`. Follow the [instructions for your OS](README.md#downloads) to test the cart with fictional data. The optional desktop requires a separate build.
- **Distribution.** The unsigned local ZIP leaves the updater untouched. GitHub Releases has no binary downloads. To return, close the test build and reopen the previous verified version in its original folder. Publishing a signed release requires [separate approval](docs/releases.md).

### Added

- [Check the delivered build](docs/operations.md#verify-the-deployed-candidate) against the expected commit, package, environment and planned behavior. HTTP 200 from an older build keeps delivery open. A person accepts the current receipt. A new observation requires a fresh decision.

### Changed

- README badges link to CI on `main`, pull request checks, context checks on tags and the latest stable release.
- Before receiving signed updates from the public repository, [replace the old GitHub launcher](docs/updates.md). It recognizes only the former private configuration. The portable ZIP leaves it in place.
- Contributors start every PR, including drafts, with an open issue and declare one SemVer impact. For every code PR to `main`, reviewers must verify that the change updates both READMEs, both changelogs and the [site documentation](site/README.md) in English and Brazilian Portuguese. See [how to contribute](CONTRIBUTING.md).

### Fixed

- The stable publisher can verify a merged PR when GitHub Actions returns an empty PR list. It checks the source branch, commits and execution window and stops on ambiguity. Both CI runs must still pass.
- Target checks now match the original approved criterion even when the display masks part of it, such as “password reset”. Doctor keeps evidence and acceptance requests in **Delivery** and still shows actual pauses.

## 0.4.1 preview history

[Tag v0.4.1-preview.14](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.1-preview.14) identifies [commit 1d7589b](https://github.com/glaucia86/agentic-software-factory/commit/1d7589b47518b0be5188d8d0671b04a15231429b). Previews leave the [stable channel](docs/updates.md) unchanged.

### Added

- Explore the local sample project in Kanban and Pipeline. Follow the current review, inspect checks for a candidate and view context and cache measurements when available.
- Choose English or Brazilian Portuguese in the core interface, choose a shell and adjust Fábio and motion settings.
- Open the optional Tauri desktop window on supported Windows, macOS and Linux builds. The CLI remains usable separately.
- Select planning providers, inspect project permissions and confirm optional MCP tool calls. Codex implementation requires its own authorization.
- Resolve conflicting approval rules in working copies. [Approve the PRD and SPEC](docs/approval-flow.md) before Factory creates implementation slices.
- Use the instruction studio to preview a rule across repositories, request a role's assessment and record a joint check.
- Read the bilingual offline handbook, contribution guide and data-handling policy.

### Testing a preview

Use the [0.4.1 guide](docs/preview-0.4.1.md) for the historical preview. For the candidate, follow the [current instructions](README.md#downloads).

## [0.4.0](https://github.com/glaucia86/agentic-software-factory/releases/tag/v0.4.0) · 2026-12-31

Private release with a local installation path, the private update channel and the interactive guide. [Source at the tag](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.0) · [Update and rollback guide](docs/updates.md).

---

Record every update here and in Portuguese as part of each change. When a stable release is approved and published, add its link and UTC date. Follow the [release checklist](docs/releases.md).
