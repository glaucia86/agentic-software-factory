<!-- Before opening even a draft, verify an existing open issue in this repository.
     Replace N with its number. Keep partial work linked until acceptance is verified.
     Antes de abrir até um rascunho, confirme uma issue aberta neste repositório. Troque N pelo número. -->
Refs #N

<!-- Choose one matching label. Use semver:breaking for incompatible changes in 0.x.
     Escolha uma classificação. Use semver:breaking para mudanças incompatíveis em 0.x.
     semver:none | semver:patch | semver:minor | semver:breaking | semver:major -->
SemVer: semver:IMPACT

## User impact

Describe the problem, expected behavior and scope of this change.

## Evidence

- [ ] Added a regression check or explained why it does not apply
- [ ] Listed commands, results, platforms and any skipped checks
- [ ] Checked English, Portuguese and keyboard access for visible changes
- [ ] Checked generated files and reviewed what the package includes
- [ ] Verified the linked issue predates the PR and mapped its acceptance criteria to evidence
- [ ] Updated CHANGELOG.md and CHANGELOG.pt-BR.md
- [ ] Updated the affected commands, examples and guides in both languages
- [ ] For code targeting main, updated README.md, README.pt-BR.md, both changelogs and the bilingual site manual
- [ ] Ran `npm run check:context` and `node site/check.mjs` on the proposed commit

## Data and rollout

Describe changes to storage, providers, permissions and recovery. Use synthetic examples only. Report suspected exposures privately according to SECURITY.md.

Confirm the target branch. Deployment, release and distribution require a separate decision.
