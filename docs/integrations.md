# Connections and optional tools · 0.4.1

[README](../README.md) · [Português do Brasil](integrations.pt-BR.md) · [Data handling](../SECURITY.md)

A new clone starts in **On device only** mode with no model, MCP server or GitHub delivery permission. Configure only what the project needs. You can try a local MCP tool without authorizing a model.

[Commands](#commands) · [MCP](#mcp) · [Providers](#providers) · [GitHub](#github) · [Troubleshooting](#troubleshooting)

## Commands

Replace the sample paths. Use a trusted test clone with a first commit and synthetic data.

| Where | What to use |
| --- | --- |
| PowerShell or Bash in the extracted Factory folder | `node factory.mjs "/path/to/clone"` opens the project. `node factory.mjs --help` lists engine commands. |
| Native project menu | **K** opens Connections & privacy. **K → M** or `/mcp` opens the server list. **Enter** goes back at a menu. |
| Terminal at the root of the target clone | `node "/path/to/factory.mjs" --connections` opens settings directly. Use `--studio` or `--team` instead for [rules or roles](studio-desktop.md). Changes require an interactive terminal. |
| Local dashboard, **Factory CLI** tab | `/connections` reviews access. `/mcp` opens tools. `/kanban`, `/pipeline` and `/checks` follow the run. Use your system terminal for shell commands. |

## MCP

**Try it offline first.** Open the downloaded [demo](../Demonstracao.html). In **Factory CLI**, type `/mcp`. Choose **docs → docs.search**, enter `{"query":"demo"}`, then choose **Review request → Send once**. Expect **Simulated result · No data sent**. Reload to reset. The servers in this demo are fictional.

For a real connection, open the native project menu. Choose **one** transport below. After discovery, all tools start blocked. Only the native CLI can add a server, grant a tool or resume a paused server.

### Docker

1. Use a trusted, already installed image whose default command speaks newline-delimited MCP over standard input and output. In your system terminal, run `docker image ls --no-trunc` and copy its full image ID (`sha256:` plus 64 lowercase hex digits).
2. Choose **K → M → A → D**. Enter a short, unique alias such as `docs-local`, then the full image ID.
3. Check the image and press **S** to discover its tools. Factory runs the image without network access or a project mount. It never pulls an image. Check that the catalog lists the tool you expect.

### HTTPS

1. In **K**, select an approved [remote planning provider](#providers). Check that **K → M** shows **Project allowlist**. Switching to remote AI leaves previously paused servers paused.
2. Choose **A → H**, enter an alias such as `docs-remote`, then the trusted server’s Streamable HTTP endpoint. Replace the example `https://mcp.example.org/mcp`. Use a DNS name without credentials, query parameters or a fragment.
3. Choose **V** for a dedicated bearer token or **Enter** for a public endpoint. Verify the destination and press **S**. Enter any token only in the OS vault prompt. Discovery sends client metadata and the configured credential to that server.

### Approve and test one tool

1. In **K → M**, select the server by number if its catalog is not already open. Choose **A**, enter the tool number, inspect the name and fields, then press **S**. A check mark shows permission. A read label is the server’s own claim.
2. Choose **E** and the tool number. Enter one JSON object matching the displayed fields. Use `{}` for no arguments. The offline example works only with a tool accepting a string named `query`. Keep secrets out of arguments.
3. Review the destination and exact JSON. Within 60 seconds, press **S** for a declared read. For a possible write, type the full tool name to confirm. Each confirmation works once. Treat the returned text as untrusted.
4. With a model selected, the interactive project menu offers **U** after a read that returns text. Choose **U** to share it once with the displayed model on the next planning request in this session. **Enter** skips sharing. The queued text expires after five minutes or a policy change. The dashboard and standalone `--connections` do not forward results. AFK runs cannot invoke MCP automatically.

| In the server menu | Effect |
| --- | --- |
| **P → S** | Pause or resume. HTTPS requires project allowlist mode to resume. |
| **D → S** | Refresh the catalog. Review changed definitions before granting access again. |
| **X → tool number → S** | Revoke one tool. |
| **R → S** | Remove the server and grants. Check for any remaining vault entry. |

## Providers

In **K**, choose a row below. Review the destination and model, then press **S** to save and select. Enter dedicated API keys only at the OS prompt. Check cost and retention before sending project material.

| Key | Setup |
| --- | --- |
| **2** | Run `codex login` in a separate terminal with the official Codex CLI. Press **V**, verify the account, enter the exact model ID and choose **1** for planning or **2** for planning and AFK. Codex can read additional project files. |
| **3 / 4** | Choose Anthropic Messages or OpenCode Inference. Enter the model ID and use a dedicated API key. Interactive Claude Code and OpenCode sessions stay in their clients. |
| **5 / 6** | Choose a private or free API. Supply `https://host/v1/chat/completions` and a model ID. Choose **1** for the OS vault or **2** if the endpoint accepts requests without a key. |
| **9** | Enter an installed llama.cpp Docker image ID and the absolute path to a readable `.gguf` file. The image needs `/bin/sh` and `/app/llama-cli`. |

Check the **AI** line in **K**. Only Codex with AFK permission can implement. In guided setup, **N** inspects the project, **G** authorizes planning and **A** at plan review authorizes local writes and tests. Press **Enter** there to defer.

Use **K → 8 → provider number → A** to select or **R** to revoke, then **S**. **K → 1 → S** suspends remote AI and HTTPS tools. GitHub delivery stays separate.

## GitHub

1. In a system terminal, use `gh auth login --web --hostname github.com` and verify the account with `gh auth status --hostname github.com`.
2. In the native project menu, choose **K → 7 → V**. Check the account, `origin` repository and visibility. Choose **1** for up to a PR or **2** for merge by rules, then **S**. **K → 7 → R → S** removes delivery access.
3. Guided execution stays local. For a separate, approved remote run, inspect the saved plan from the clone root with `node "/path/to/motor/fabrica.mjs" conferir 01`. Check the base and required CI checks.
4. **Only to start a real run that can push commits and open PRs**, use `node "/path/to/motor/fabrica.mjs" iniciar 01 --github owner/repo` with the approved sprint and repository. The target is `sprint/01` for this example. CI, risk and review rules still apply. Resuming keeps the original destination.

## Troubleshooting

| Symptom | Next step |
| --- | --- |
| HTTPS is missing | Check **K** for local mode. Use Docker if remote processing is not permitted. |
| MCP unavailable | Check the Docker daemon, full image ID and stdio support, or the exact HTTPS endpoint. Redirects are refused. |
| Definition changed or preview expired | Refresh the catalog, review permissions, then create a new preview. |
| Unknown result after a call | Inspect the destination before retrying. A write may already have happened. |
| Codex access denied | Verify the ChatGPT account, model and official provider. Use a Codex profile without active MCP servers. Register tools separately in Factory. |
| Key storage unavailable | Check Windows user DPAPI, macOS Keychain or Linux Secret Service with `secret-tool`. Never put a key in a command or project file. |
| GitHub verification failed | Check write access and that the fetch and push URLs for `origin` identify the same approved GitHub repository. |

Keep dashboard URLs private. Removing local permission does not invalidate an external key. Revoke it at the provider if needed. See the [operating guide](operations.md) for recovery.
