# Private release checklist

[Português do Brasil](releases.pt-BR.md) · [Changelog](../CHANGELOG.md) · [Updates and rollback](updates.md)

A preview build lets reviewers test a candidate. Publishing a signed release can update existing installations on their next launch. The [publisher](../canal/publicar.mjs) creates the tag as part of the release. Creating the tag in advance blocks the publisher.

## Before publication

- [ ] Agree on the version, intended audience, rollback owner and scope. Document the upgrade path, behavior changes and limitations in both changelogs. Review permissions, third-party notices and distribution rights.
- [ ] Confirm that the approved revision passed the relevant checks. Compare the manifest, CLI version and package versions. Record the tested commit, operating systems, evidence and any skipped checks.
- [ ] Use the [maintainer procedure](updates.md#publisher-checklist). The publisher requires a clean local `main` at the exact private remote revision, an unused `vX.Y.Z` tag, a newer version and the configured signing identity. Keep signing material off PR runners.
- [ ] Obtain explicit publication approval. The review workflow has no publishing step.

## Release record

For an approved stable build, the maintainer runs the existing publisher on the designated machine. It checks the target and signs and verifies the update before calling GitHub Releases. Do not use this channel for demos or temporary builds.

- [ ] Confirm the [tag](https://github.com/glaucia86/agentic-software-factory/tags) identifies the approved commit and the [release](https://github.com/glaucia86/agentic-software-factory/releases) has the intended audience and status. Check that `factory-release.json` was uploaded successfully. The initial 0.4.0 distribution predates this update procedure.
- [ ] Add user-facing release notes with the version, changes, prerequisites, known limitations and rollback instructions. Link the release from both changelogs.
- [ ] Verify an upgrade on an isolated installation, confirm the CLI version and exercise a real acceptance check. Record the outcome, including failures, without attaching credentials or private logs.

If publication stops, inspect the tag, release and attachments before retrying. Never move a published tag to a different commit. For a broken delivery, suspend rollout, follow the [rollback guide](updates.md) and prepare a higher, corrected version.
