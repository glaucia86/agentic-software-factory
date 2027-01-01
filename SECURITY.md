# How Factory handles data

**English** · [Português do Brasil](SECURITY.pt-BR.md)

This repository and its Actions logs are public. Use trusted disposable clones and synthetic inputs. Keep incident details, project data and signing material private. For local testing, use the portable build. The source archive includes the update channel and project-specific adapters.

## Where data goes

| Action | Information involved | Default behavior |
| --- | --- | --- |
| Start the portable build | The selected folder, local Git status and local Factory profile | Opens a project picker. No updater or remote GitHub login is required. Existing personal profiles can still be found for the same clone. |
| Start the installed build | Release metadata, repository and owner IDs, active GitHub CLI account | The installer can query a private GitHub release channel. It stays separate from project delivery. |
| Attach a document | Local Markdown | C copies the input into the clone's private workspace. Keep the original safe. An existing document in the repository root or docs/ is outside this exclusion. |
| Generate a plan | Document, local context, applicable instructions, enabled skills, project files accessed by the agent | G authorizes the provider selected in K to process project material. The shortcut A can also authorize planning. Read-only means no project edits by the planner. Inference can still leave the computer. |
| Implement | Source, tests, commands, outputs, worktrees, decisions and reviews | A runs local work against an explicit base. The project can execute code under your OS account. Only use trusted inputs and dependencies. |
| Observe | Local events, titles, paths, diffs, error summaries and progress | The live server binds to loopback and requires a per-session value to return data. Do not share URLs, recordings or screenshots. Anyone with access to your desktop may see the dashboard. |
| Send alerts | Optional private notification endpoint, topic, task ID, status and a predefined hint | Configure only if intended. Browser alerts have a generic body. Local machine access and browser notification settings still matter. |
| Deliver to GitHub | Selected repository, branch, commits and their metadata, pull request, CI evidence | The native guided flow targets a local branch. GitHub publishing requires a matching project grant in K and a separate explicit `--github owner/repository` start. Projects with an existing external controller follow that controller's policy. |

## Accounts belong to each operator

- Authenticate in the official clients on the device. Do not paste credentials into Factory, tickets, a prompt, an issue or a repository file. Factory does not need to implement a password form.
- Check the active GitHub CLI account with `gh auth status --hostname github.com`, without displaying a token. Environment credentials can select a different identity. Git transport, Git author email, GitHub CLI, Codex and the release signer are distinct. Use a private commit email if appropriate.
- For new native remote runs the local checkpoint binds the GitHub CLI account ID, repository ID, canonical destination and visibility to a SHA-256 fingerprint. It is pseudonymous metadata, not a credential. Before push, PR creation, PR edit or merge, the adapter rechecks the context and write permission. The assertion cannot attest which SSH key or Git credential helper will be used. It cannot prevent a race with a change on the service. Remote runs from older versions without a binding must stay on their original runtime.
- Prefer OS credential storage when available. The [GitHub CLI login documentation](https://cli.github.com/manual/gh_auth_login) explains fallback storage and [environment precedence](https://cli.github.com/manual/gh_help_environment). The [Codex authentication guide](https://developers.openai.com/codex/auth) describes the OS keyring and file options. Verify each provider's policy before using private code.
- An update digest is a file integrity check. Private repository names, numeric IDs, controller-specific code and operator decisions can identify people or projects. The preview exporter excludes the private updater and adapter. Never copy signing keys, local profiles or past decisions into a release.

## Project connections

New clones allow no remote inference or publication. A local model requires an isolated Docker process. This mode covers native AI inference. Independently authorized GitHub operations, alerts, updates, hooks, tests and external controllers have their own network behavior. Only use trusted machines, projects and local images.

The CLI stores grant metadata under `~/.agentic-factory/connections/`, outside the clone. A receipt replaces the previous one per project. It records the latest inference attempt, policy revision, time, purpose, provider and prompt size in bytes. It cannot measure all context a client reads or prove transmission. These files persist until removed. Keep URLs, model IDs and project names free of secrets. Enter a dedicated key only at the OS prompt. The preview uses Windows user DPAPI, macOS Keychain or Linux Secret Service via `secret-tool`. An unavailable vault prevents keyed setup. Revoking a grant removes the local association and attempts credential cleanup. Also revoke the key or login at the vendor when required. Already transmitted material remains subject to the provider's terms.

The authenticated loopback session can inspect and select existing grants, suspend remote inference, revoke grants or narrow GitHub access. Anyone holding its URL on the computer could perform those actions. Keep it private. New grants and higher GitHub privileges require the CLI. The offline sample uses fictitious settings. No key entry is available on the web.

Review input documents before approving planning. To exclude a passage, cancel, edit the source and reopen the preparation flow. API planners receive text, derived documents, project summary and schema. The Codex client can read other project files. This build cannot enforce per-file exclusions for Codex, inspect a gateway's downstream provider, verify retention or isolate processes running as the same OS user. An enabled MCP server reported by Codex blocks use. This check cannot inspect all client plugins. If these conditions do not meet your requirements, keep remote processing disabled.

### MCP trust boundaries

An authenticated local dashboard link can invoke previously approved tools. Keep it private. Register only trusted endpoints and installed Docker images. HTTPS discovery sends protocol and client metadata and a dedicated bearer token if configured. Calls also send tool name and confirmed arguments. Docker stdio runs as a non-root user with networking disabled and no project mount. Factory does not import MCP configuration from a checkout or pass a model credential to a tool. Reported active MCP servers in the Codex profile still block that adapter.

The local policy stores targets, catalog metadata, fingerprints and grants. Factory keeps previews in memory for up to 60 seconds. It does not write arguments or raw results to a tool log. Terminal scrollback, explicitly shared planning data, derived documents and server logs may retain content. Credential detection and output masking are partial. Only share reviewed text. A read-only hint is a server claim. Even a declared read could have side effects. Each invocation requires human confirmation. Verify the result before another attempt. OAuth discovery, arbitrary local commands, server-initiated requests and unattended agent calls are outside this preview.

## Studio and desktop

| Step | Review before proceeding |
| --- | --- |
| Save a rule | Rule, expected result, selected targets, revisions and notes live in the local profile under `~/.agentic-factory/connections/`. Check the repository list. The workspace can include several clones. Saving alone does not contact a model. |
| Consult a role | Inspect the destination and proposed text before each confirmation. A read-only Codex session may read additional files in that project. The client and provider can retain their own records. |
| Reserve a version | The reservation belongs to one clone. The next authorized guided plan can include the rule and proof. Removing the reservation does not recall a prompt that has already been sent. |
| Open a desktop window | The host receives an ephemeral loopback address over a pipe. Keep the window and any screenshots private. Closing it ends the local viewer. Check any separate CLI process before assuming that work has stopped. |

The live dashboard denies framing and requests no camera, microphone, location, display capture, USB or payment access through its browser permissions policy. Support varies by WebView. The input filter recognizes common signed links, authorization headers, cookies and service fields. A recognized signed URL is hidden in full by the display filter. These controls apply to data passing through the filters. Existing copies, terminal history, configuration files and third-party logs can still contain the original text.

### If you suspect disclosure

1. Pause the affected work and stop sharing the artifact. Close the local viewer. If a credential may have left its intended boundary, revoke or rotate it with its issuer and review the affected sessions.
2. Note the time, preview revision, action, data categories, destinations and who had access. Preserve minimal evidence in restricted storage. Do not copy original secrets into tickets, screenshots or chat.
3. Notify the maintainer and, where applicable, your organization's incident contact privately. Check provider retention, shared artifacts, backups and access records before resuming. Use synthetic data to verify the correction.

## Storage and limits

`.factory/` contains documents, evidence, logs, pending decisions and working copies. Git exclusion prevents routine staging. It cannot prevent a force-add, backups, sync software or access by a process running under the same user. The guided flow refuses tracked files there. In a Git clone it uses the local exclude file when needed. Before Git initialization the folder gets its own ignore file.

Local profiles and receipts can also live under `~/.agentic-factory/`. The model client manages its own session history. Closing the viewer does not erase these records. Preserve evidence while a task is active. Review retained data separately when the project ends. This build has no automatic retention guarantee, encrypted application vault or multi-user isolation.

Known credential-shaped values can stop document intake. The display filter masks some sensitive fields, email addresses, machine-local user paths and private dashboard links. It cannot identify every name, business fact, document, typed secret or indirect disclosure. Review source content, generated text and the diff before publication. Environment allowlists narrow what native checks, the viewer and Codex receive. They do not restrict filesystem access, scripts, extensions, hooks, network access or external project controllers. Use an isolated OS account or disposable environment for unfamiliar code.

## Distribution review

1. Build from an explicit set of files in a separate directory. Inspect the extracted content, examples, screenshots, author metadata, releases, artifacts, project adapters and configuration. Review repository history independently before considering any visibility change.
2. Verify distribution rights and the intended audience. Public visibility alone grants no license. Keep signing material outside the codebase. Test the release as a different user with no previous Factory profile.
3. Review each model provider and source-control permission separately. For future multiple users, evaluate a [GitHub App](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/about-creating-github-apps) with selected repositories and minimal permissions. Keep service credentials off distributed clients.
4. If actual credentials have been shared, stop redistributing the material, revoke or rotate them with the provider, and investigate copies and logs. Sanitizing one file cannot retract previous copies.

Report data exposure privately to the maintainer using a synthetic reproduction. Omit tokens, full paths, session URLs, personal data and source code from unrelated projects.
