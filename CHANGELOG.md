# Changelog

**English** · [Português do Brasil](CHANGELOG.pt-BR.md) · [Releases](https://github.com/glaucia86/agentic-software-factory/releases) · [Tags](https://github.com/glaucia86/agentic-software-factory/tags) · [Activity](https://github.com/glaucia86/agentic-software-factory/activity)

## Unreleased

### Added

- [Check the delivered build](docs/operations.md#verify-the-deployed-candidate) against the expected commit, package, environment and planned behavior. HTTP 200 from an older build keeps delivery open. A person accepts the current receipt. A new observation requires a fresh decision.

### Changed

- Contributors now start every PR, including drafts, with an open issue, declare one SemVer impact and check both changelogs and affected guides. See [how to contribute](CONTRIBUTING.md).

### Fixed

- Target checks now match the original approved criterion even when the display masks part of it, such as “password reset”. Doctor keeps evidence and acceptance requests in **Delivery** and still shows actual pauses.

## 0.4.1 private preview

This list tracks the [preview branch](https://github.com/glaucia86/agentic-software-factory/commits/feat/doctor-windows-041). For a specific `v0.4.1-preview.N` build, check the commit and notes under [Releases](https://github.com/glaucia86/agentic-software-factory/releases). The [update channel](docs/updates.md) stays on the stable release.

### Added

- Explore the local sample project in Kanban and Pipeline. Follow the current review, inspect checks for a candidate and view context and cache measurements when available.
- Choose English or Brazilian Portuguese in the core interface, choose a shell and adjust Fábio and motion settings.
- Open the optional Tauri desktop window on supported Windows, macOS and Linux builds. The CLI remains usable separately.
- Select planning providers, inspect project permissions and confirm optional MCP tool calls. Codex implementation requires its own authorization.
- Resolve conflicting approval rules in working copies. [Approve the PRD and SPEC](docs/approval-flow.md) before Factory creates implementation slices.
- Use the instruction studio to preview a rule across repositories, request a role's assessment and record a joint check.
- Read the offline bilingual handbook and private contribution and data-handling guides.

### Testing a preview

Use the [preview instructions](README.md#downloads) in a separate folder. Review [what is still in progress](docs/preview-0.4.1.md#scope).

## [0.4.0](https://github.com/glaucia86/agentic-software-factory/releases/tag/v0.4.0) · 2026-12-31

Private release with a local installation path, the private update channel and the interactive guide. [Source at the tag](https://github.com/glaucia86/agentic-software-factory/tree/v0.4.0) · [Update and rollback guide](docs/updates.md).

---

Record every update here and in Portuguese as part of each change. When a stable release is approved and published, add its link and UTC date. Follow the [release checklist](docs/releases.md).
