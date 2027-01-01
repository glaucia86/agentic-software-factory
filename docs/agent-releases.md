# PRs and release reviews

**English** · [Português do Brasil](agent-releases.pt-BR.md) · [Contributing](../CONTRIBUTING.md)

Use `feat/doctor-windows-041` for preview PRs. For a stable candidate, branch from a verified preview and target `main` by PR. Follow the [release checklist](releases.md) after maintainer approval, merge and successful checks on that exact push.

## Before submitting a PR

Start with an open issue in this repository, even for drafts. Check its scope and acceptance criteria before creating the PR. Include `Refs #N` in the body. Use the [contribution guide](../CONTRIBUTING.md) for the SemVer decision and bilingual documentation. Keep partial work linked and the issue open until acceptance is verified.

In a clean checkout of the exact commit, install the development dependencies as described in Contributing. Run the checks there, including the context check.

```sh
git status --short
git rev-parse HEAD
npm run check:context
```

Expect an empty status and the intended SHA. Record the SHA, result and any untested behavior. If the command is missing or fails, resolve that before proceeding. After submission, verify the context check in [Actions](https://github.com/glaucia86/agentic-software-factory/actions/workflows/windows-preview.yml). A local result alone is insufficient.

## Before recommending an approval order

1. Refresh open PRs. Compare their base and head SHAs, dependencies, changed files and behavior. Put prerequisites first. Flag overlapping changes and explain which PR needs another review after the first merge.
2. Keep drafts, conflicts and unresolved dependencies out of the ready list. For each candidate, link the PR and the successful **Factory PR gate** run testing that head against the current base. The temporary test merge can have its own SHA.
3. If either revision changes, recheck the diff and CI before recommending approval. An approval alone never triggers publication.

## After a maintainer merge into the preview branch

1. Confirm the public Factory repository and owner IDs. Match the merged PR's resulting commit to the **push** run on the preview branch. A direct push alone is ineligible. Wait for successful Windows, Linux and all three Tauri jobs. **Factory PR gate** runs only on PRs.
2. Before tagging, repeat the commands above in a clean checkout of that exact merge SHA. Confirm the context check in the same push run. Stop on missing, failed or mismatched evidence, even if a newer commit passed.
3. Check tags and [releases](https://github.com/glaucia86/agentic-software-factory/releases), including drafts. Use one public **pre-release** per eligible merge, tagged `v0.4.1-preview.N` at that SHA with the next unused sequence number. If already published, stop. If a tag or draft exists, confirm its SHA before resuming. Never move a tag, duplicate a preview or select **Latest**.
4. Verify the published tag resolves to the merge SHA and the stable release is unchanged. Never run `npm run publicar` or attach `factory-release.json` for a preview.

## Release notes

Use one tag and one set of notes with **English** first and **Português do Brasil** second. In each language, state who is affected, what changed, how to reproduce the result and what remains unverified. Link the PR, merge commit and successful push run. Omit logs and private data.

Explain how to roll back. Close the preview and reopen the previous verified build in its own folder. This leaves the installed runtime unchanged. Reverting a merged change requires a separate reviewed PR.
