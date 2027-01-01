# Instruction studio and optional desktop preview

[Português](#atelie)

Open **Studio** on the dashboard or type `/studio` in the Factory CLI. Use `/team` for the seven roles. From a trusted Git root or the parent folder containing `factory.workspace.json`, run `node /path/to/factory.mjs --studio` or `--team`. A redirected terminal only prints the current state.

1. Describe the rule and the observable result. For example, retrying purchase A and then buying B should produce exactly two orders.
2. Select the repositories. Review their dependency order, local guide counts, stack hints and revisions. Outside dependencies are flagged. Saving a local version leaves Git, the guides and the models untouched.
3. Choose roles, then save. On the saved rule, review one consultation at a time. A role defines the question in a separate read-only session or a stateless request to the project's permitted planning model. Inspect the destination and proposed text. A confirmation expires after one minute. Codex can also read local project context. No autonomous delegation, write access or merge permissions are granted here.
4. Optionally reserve a version for the next new guided plan in one clone. This requires a configured model and a clean, available clone. The planning confirmation is still required. A saved plan keeps that version. Reopen the studio in that clone to remove a pending reservation. Changes to the base or privacy policy require a new review.
5. Record what you actually tested. For multiple repositories, report the combined behavior after the individual results. Changing a local result invalidates the joint result. These records and role recommendations cannot approve a delivery.

Local history and reservations live under the user’s private `.agentic-factory/connections` directory outside the clones. The studio works within one explicitly opened workspace. It does not distribute rules across organizations or edit `AGENTS.md`. The offline walkthrough uses synthetic data and resets on reload.

### Optional desktop

[Session architecture and Linux rendering options](desktop-design.md)

The CLI and the browser run without Tauri. The portable desktop needs Node.js 24+, Git, and the system WebView. The native host is built separately per OS. The private preview is unsigned.

| System | WebView |
| --- | --- |
| Windows | Microsoft Edge WebView2 Runtime |
| macOS | WKWebView |
| Linux | WebKitGTK 4.1, GTK 3 and a graphical session |

From a native preview, run `node factory.mjs --desktop --demo` or `node factory.mjs --desktop "/path/to/clone-or-workspace"`. Without a path, it uses the current directory. In the source tree first run `cargo build --release --locked --manifest-path desktop/Cargo.toml` with the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). Run `node desktop/check.mjs` to exercise a disposable repository and the offline walkthrough.

The window opens one local session. Only one native sprint per clone is supported here. The workspace diagram is a snapshot. Reopen to refresh its topology. The studio rechecks projects before applying changes. Use the separate CLI for shell commands, authorizing access and running work. Closing the window closes its local server and cancels pending studio requests. It does not control separate AFK processes.

<a id="atelie"></a>

## Ateliê de instruções e prévia desktop opcional

[Arquitetura da sessão e opções gráficas no Linux](desktop-design.md#pt-br)

Abra **Ateliê** no painel ou digite `/atelie` na aba Factory CLI. Use `/equipe` para conhecer os sete papéis. No terminal, a partir do clone ou da pasta com `factory.workspace.json`, rode `node /caminho/factory.mjs --studio` ou `--team`. Sem terminal interativo a saída é de leitura.

1. Escreva a regra e o resultado esperado. Por exemplo, repetir a compra A e depois fazer a B deve gerar exatamente dois pedidos.
2. Selecione os repositórios e confira dependências, guias, tecnologias e versões. Salvar uma versão é uma operação local. Os guias e os clones permanecem intactos.
3. Escolha os papéis e salve. Na regra salva, confira o destino e o texto antes de consultar um papel por vez. Cada consulta usa uma sessão de leitura ou uma requisição sem histórico ao modelo permitido naquele clone. A confirmação expira em um minuto. O Codex pode ler contexto local adicional. O parecer não inicia escrita, delegação autônoma ou merge.
4. Se quiser, reserve a versão para o próximo plano guiado de cada clone. O clone precisa estar limpo, disponível e com o modelo configurado. O planejamento exige autorização e fixa essa versão na sprint. É possível remover a reserva no próprio clone. Mudanças de base ou de privacidade exigem revisão.
5. Registre os testes realizados. Em vários repositórios, confira também a combinação das versões após os resultados individuais. Um novo resultado local invalida o conjunto anterior. Pareceres e registros manuais não aprovam entregas.

Histórico e reservas ficam na pasta privada `.agentic-factory/connections` do usuário, fora dos clones. O escopo é o workspace aberto. A prévia não distribui regras pela organização ou altera `AGENTS.md`. A demonstração usa dados fictícios e reinicia ao recarregar.

### Desktop opcional

CLI e navegador continuam independentes do Tauri. A prévia nativa é privada, portátil e sem assinatura. Requer Node.js 24+, Git e o componente de navegador do sistema, conforme a tabela acima.

Na pasta extraída, use `node factory.mjs --desktop --demo` para explorar ou `node factory.mjs --desktop "/caminho/do/projeto"` para abrir um clone ou workspace de confiança. Sem caminho, abre a pasta atual. No código-fonte, instale os [pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/) e compile com `cargo build --release --locked --manifest-path desktop/Cargo.toml`. O comando `node desktop/check.mjs` mede uma janela com clone descartável e outra com a demonstração.

A janela exibe uma sessão local com uma única sprint nativa por clone. Reabra o mapa multi-repo para atualizar a topologia. O Ateliê confere a versão a cada ação. Use o terminal separado para comandos de sistema, autorizar conexões e executar tarefas. Fechar a janela encerra seu servidor local e cancela consultas pendentes do Ateliê. Execuções AFK independentes continuam.
