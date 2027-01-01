# Release checklist

[Português do Brasil](releases.pt-BR.md) · [Changelog](../CHANGELOG.md) · [Updates and rollback](updates.md)

## Public pre-release

Follow the [preview guide](agent-releases.md) after the maintainer personally merges an authorized PR into `feat/doctor-windows-041`. Require a successful **Factory PR gate** for the reviewed PR and successful **push** checks for the exact merge SHA. Verify the context check on that push and rerun `npm run check:context` in a clean checkout of the same commit. Stop if evidence is missing or differs.

Check existing tags, releases and drafts. Use one `v0.4.1-preview.N` pre-release per eligible merge. Verify the tag points to that SHA. Include notes in English and Brazilian Portuguese. Keep **Latest** on the stable release. Never run the stable publisher or attach `factory-release.json` to a preview.

## Signed stable release

Publishing a signed release can update existing installations on their next launch. The [publisher](../canal/publicar.mjs) creates the stable tag. Creating that tag in advance blocks the publisher.

### Before stable publication

- [ ] Agree on the version, intended audience, rollback owner and scope. Document the upgrade path, behavior changes and limitations in both changelogs. Review permissions, third-party notices and distribution rights.
- [ ] Check **Factory PR gate** for the approved head and the entire **push** run for the exact merge into `main`. Recheck `npm run check:context` and `node canal/preparar.mjs --conferir` on that clean SHA. Check the CLI, desktop and package versions, supported platforms, skipped tests, both READMEs, both changelogs and the bilingual site manual.
- [ ] Use the [maintainer procedure](updates.md#publisher-checklist). The publisher requires a clean local `main` at the exact public remote revision, an unused `vX.Y.Z` tag, a newer version and the configured signing identity. Keep signing material off PR runners.
- [ ] Obtain explicit publication approval. The review workflow has no publishing step.

### Stable release record

Review both languages in `docs/release-notes/vX.Y.Z.md` before merge. The publisher checks the merged PR, the final reviewed revision and the corresponding push. It adds both CI links to the notes. Verify the context check on the tag after publication.

GitHub Actions sometimes returns `pull_requests: []` after merge. Only in that case does the publisher cross-check the source branch across all base branches. The same repository, workflow, final head and merge must match one PR to `main` open throughout the run. A conflicting link, overlapping PR, incomplete history (100 or more results) or missing check stops publication. Inspect the PR and both runs before retrying. Never pre-create the tag.

For an approved stable build, the maintainer runs the existing publisher on the designated machine. It checks the target and signs and verifies the update before calling GitHub Releases. Do not use this channel for demos or temporary builds.

- [ ] Confirm the [tag](https://github.com/glaucia86/agentic-software-factory/tags) identifies the approved commit and the [release](https://github.com/glaucia86/agentic-software-factory/releases) has the intended audience and status. Check that `factory-release.json` was uploaded successfully. The initial 0.4.0 distribution predates this update procedure.
- [ ] Add user-facing release notes with the version, changes, prerequisites, known limitations and rollback instructions. Link the release from both changelogs.
- [ ] Verify an upgrade on an isolated installation, confirm the CLI version and exercise a real acceptance check. Record the outcome, including failures, without attaching credentials or private logs.

If publication stops, inspect the tag, release and attachments before retrying. Never move a published tag to a different commit. For a broken delivery, suspend rollout, follow the [rollback guide](updates.md) and prepare a higher, corrected version.
