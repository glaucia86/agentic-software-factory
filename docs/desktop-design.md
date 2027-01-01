# Architecture decision · Who owns a desktop session?

**Desktop design · 0.5.0** · [Português do Brasil](#pt-br) · [Run the desktop](studio-desktop.md)

A project can open in a browser, through a native WebView, or entirely in a terminal. A second implementation of project selection, Studio permissions or execution inside the WebView would risk inconsistent decisions between clients. Keep one Node engine. Load the desktop adapter only for `--desktop`.

## Responsibilities and contracts

| Boundary | Owns | Cannot decide |
| --- | --- | --- |
| [CLI entry](../factory.mjs) | Arguments, user-facing errors and optional package selection | What an agent can read or write |
| [Session controller](../desktop/launch.mjs) | Starts one source, awaits one viewer, closes the source in `finally` | How to select a Git project or spawn Tauri |
| [Source adapter](../desktop/session.mjs) | Demo, workspace snapshot, single sprint or initial project view | Rendering settings or executable paths |
| [Engine](../motor/lib/dashboard.mjs) | Authenticated requests, state, local workers and per-project decisions | Native window lifetime |
| [Process adapter](../desktop/host.mjs) | Host lookup, filtered environment, stdin, signals and smoke metrics | Project data, providers or repository selection |
| [Native window](../desktop/src/main.rs) | WebView, navigation restrictions, permission denials and parent disconnect | Git, model access or shell commands |

```mermaid
sequenceDiagram
    participant CLI
    participant Session as Session controller
    participant Source as Local source
    participant Window as Native host
    CLI->>Session: Open a project or demo
    Session->>Source: Select and open
    Source-->>Session: Ephemeral URL and close function
    Session->>Window: Pass local URL on stdin
    Window->>Source: Request the dashboard on loopback
    Source-->>Window: Dashboard and authorized responses
    Window-->>Session: Exit, failure or smoke metrics
    Session->>Source: Close viewer and its local workers
    Session-->>CLI: Result or error
```

The source contract is `open(folder) → Promise<{ url, fechar }>`. The viewer contract is `show(url, smoke) → Promise<void | metrics>`. Both can be supplied independently in tests. A new data source can implement the existing contract. It cannot select an executable, inherit a shell, set a WebView environment variable or authorize a provider.

## Failure and isolation

- Check for the optional host before creating a live session. Stop on ambiguous sprint selection or an unsupported controller. Keep the CLI usable independently.
- Validate the canonical local endpoint in Node and again in Rust. Keep its temporary value off the command line. The window has no global Tauri bridge or native command capabilities.
- Close the source on normal exit, a synchronous startup exception or asynchronous failure. Clear signal listeners, input and the smoke deadline on exit. A native smoke check times out after 45 seconds. Discard late measurements. Allow two seconds after the stop request before forcing an unresponsive host to exit. The interactive window has no time limit. Closing the viewer does not stop an independent AFK worker.
- The workspace graph is a snapshot. Studio revalidates the selected projects before changes. Reopen the map after a topology change. A joint record is evidence for review and conveys no merge authority.

## Validation and performance

Run `node --test testes/desktop.test.mjs` without a native build. With the [native prerequisites](studio-desktop.md), run these checks from the source root.

```sh
node desktop/check.mjs
node desktop/pack.mjs
# Linux comparison for a single run
FACTORY_DESKTOP_RENDERER=software node desktop/check.mjs
```

The opt-in setting asks WebKitGTK to disable compositing for this child process. The default delegates rendering to the system. No other operating system, running window, shell or project profile is changed. Compare both modes on the same device. Reduced compositing can cost CPU time or smoothness on GPU-equipped hardware.

| Linux virtual display | System default | Compositing off |
| --- | ---: | ---: |
| Demo process tree, approximate proportional memory | 576 MiB | 257 MiB |
| Temporary project, click to next frame p95 | 78 ms | 34 ms |
| Demo, click to next frame p95 | 143 ms | 44 ms |

The initial controlled comparison used Debian 13, Xvfb at 1440 × 960, WebKitGTK 2.52.6 and software graphics. Memory is the approximate sum of proportional set size for Node, the host and descendants over 11 settled demo samples per configuration. Each p95 covers 20 switches between editing a rule and selecting projects. A separate check through the refactored launcher measured 95 ms and 21 ms in the temporary project, 120 ms and 39 ms in the demo. These values exclude process startup. Hardware, navigation, opening Studio and provider latency must be measured separately. Keep timings diagnostic until there is a representative device baseline.

<a id="pt-br"></a>

## Português do Brasil

### Quem controla uma sessão desktop?

O mesmo motor Node atende o terminal, o navegador e a janela nativa. O CLI carrega o adaptador desktop apenas com `--desktop`. A sessão escolhe uma fonte local e espera o fechamento da janela. O adaptador do projeto decide entre demonstração, mapa de repositórios, sprint e projeto inicial. O adaptador do processo encontra o executável, filtra as variáveis, valida o endereço e controla sinais e métricas. A janela Tauri recebe o endereço temporário por entrada padrão. As permissões de repositório, modelo e ferramentas continuam no motor.

A sessão fecha o servidor local mesmo quando a janela falha ao iniciar. O teste de abertura tem um limite de 45 segundos e descarta medições atrasadas. Se o processo não atender ao pedido de encerramento em dois segundos, o iniciador força sua saída. A janela interativa não tem limite de tempo. Uma execução AFK independente continua. Se houver mais de uma sprint, selecione pelo CLI. Para atualizar o mapa após uma mudança de dependências, reabra a janela. O Ateliê confere os repositórios antes de registrar alterações.

### Como comparar o desempenho

Use os comandos acima na mesma máquina. No Linux, o ajuste `FACTORY_DESKTOP_RENDERER=software` pede ao WebKitGTK que desative a composição gráfica só naquela execução. Para voltar ao padrão, abra a janela normalmente. O ajuste pode aumentar o uso de CPU em máquinas com GPU.

A tabela mostra um experimento em tela virtual no Debian 13 com gráficos por software. A memória aproxima a parcela de RAM dos processos do Node, Tauri e WebKit em 11 amostras por configuração na demonstração. O p95 considera 20 trocas entre a regra e a seleção de projetos. Em outra medição com o novo iniciador, o p95 do projeto temporário passou de 95 para 21 ms e o da demonstração, de 120 para 39 ms. A abertura do aplicativo, o carregamento do Ateliê e o tempo do provedor são métricas separadas.
