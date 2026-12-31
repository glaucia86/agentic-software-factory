# Data handling in the private preview

**English** · [Português do Brasil](SECURITY.pt-BR.md)

This is a personal development build. Use disposable clones you trust and synthetic inputs. Keep the private repository and its history private. Do not use the source archive as a portable distribution.

## Where data goes

| Action | Information involved | Default behavior |
| --- | --- | --- |
| Start the portable build | The selected folder, local Git status and local Factory profile | Opens a project picker. No updater or remote GitHub login is required. Existing personal profiles can still be found for the same clone. |
| Start the installed build | Release metadata, repository and owner IDs, active GitHub CLI account | The installer can query a private GitHub release channel. It stays separate from project delivery. |
| Attach a document | Local Markdown | C copies the input into the clone's private workspace. Keep the original safe. An existing document in the repository root or docs/ is outside this exclusion. |
| Generate a plan | Document, local context, applicable instructions, enabled skills, project files accessed by the agent | G authorizes Codex to process project material. The shortcut A can also authorize planning. Read-only means no project edits by the planner. Inference can still leave the computer. |
| Implement | Source, tests, commands, outputs, worktrees, decisions and reviews | A runs local work against an explicit base. The project can execute code under your OS account. Only use trusted inputs and dependencies. |
| Observe | Local events, titles, paths, diffs, error summaries and progress | The live server binds to loopback and requires a per-session value to return data. Do not share URLs, recordings or screenshots. Anyone with access to your desktop may see the dashboard. |
| Send alerts | Optional private notification endpoint, topic, task ID, status and a predefined hint | Configure only if intended. Browser alerts have a generic body. Local machine access and browser notification settings still matter. |
| Deliver to GitHub | Selected repository, branch, commits and their metadata, pull request, CI evidence | The native guided flow targets a local branch. GitHub publishing requires a separate explicit `--github owner/repository` start. Projects with an existing external controller follow that controller's policy. |

## Accounts belong to each operator

- Authenticate in the official clients on the device. Do not paste credentials into Factory, tickets, a prompt, an issue or a repository file. Factory does not need to implement a password form.
- Check the active GitHub CLI account with `gh auth status --hostname github.com`, without displaying a token. Environment credentials can select a different identity. Git transport, Git author email, GitHub CLI, Codex and the release signer are distinct. Use a private commit email if appropriate.
- For new native remote runs the local checkpoint binds the GitHub CLI account ID, repository ID, canonical destination and visibility to a SHA-256 fingerprint. It is pseudonymous metadata, not a credential. Before push, PR creation, PR edit or merge, the adapter rechecks the context and write permission. The assertion cannot attest which SSH key or Git credential helper will be used. It cannot prevent a race with a change on the service. Remote runs from older versions without a binding must stay on their original runtime.
- Prefer OS credential storage when available. The [GitHub CLI login documentation](https://cli.github.com/manual/gh_auth_login) explains fallback storage and [environment precedence](https://cli.github.com/manual/gh_help_environment). The [Codex authentication guide](https://developers.openai.com/codex/auth) describes the OS keyring and file options. Verify each provider's policy before using private code.
- An update digest is a file integrity check. Private repository names, numeric IDs, controller-specific code and operator decisions can identify people or projects. The preview exporter excludes the private updater and adapter. Never copy signing keys, local profiles or past decisions into a release.

## Storage and limits

`.factory/` contains documents, evidence, logs, pending decisions and working copies. Git exclusion prevents routine staging. It cannot prevent a force-add, backups, sync software or access by a process running under the same user. The guided flow refuses tracked files there. In a Git clone it uses the local exclude file when needed. Before Git initialization the folder gets its own ignore file.

Local profiles and receipts can also live under `~/.agentic-factory/`. The model client manages its own session history. Closing the viewer does not erase these records. Preserve evidence while a task is active. Review retained data separately when the project ends. This build has no automatic retention guarantee, encrypted application vault or multi-user isolation.

Known credential-shaped values can stop document intake. The display filter masks some sensitive fields, email addresses, machine-local user paths and private dashboard links. It cannot identify every name, business fact, document, typed secret or indirect disclosure. Review source content, generated text and the diff before publication. Environment allowlists narrow what native checks, the viewer and Codex receive. They do not restrict filesystem access, scripts, extensions, hooks, network access or external project controllers. Use an isolated OS account or disposable environment for unfamiliar code.

## Private review before any future publication

1. Build from an explicit set of files in a separate directory. Inspect the extracted content, examples, screenshots, author metadata, releases, artifacts, project adapters and configuration. Review repository history independently before considering any visibility change.
2. Decide on a license, redistribution rights and a neutral release channel. Keep signing material outside the codebase. Test the release as a different user with no previous Factory profile.
3. Review each model provider and source-control permission separately. For future multiple users, evaluate a [GitHub App](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/about-creating-github-apps) with selected repositories and minimal permissions. Keep service credentials off distributed clients.
4. If actual credentials have been shared, stop redistributing the material, revoke or rotate them with the provider, and investigate copies and logs. Sanitizing one file cannot retract previous copies.

Report data exposure privately to the maintainer using a synthetic reproduction. Omit tokens, full paths, session URLs, personal data and source code from unrelated projects.
