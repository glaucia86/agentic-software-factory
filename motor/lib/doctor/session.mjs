// Gerado por TypeScript 7. Edite src/lib/doctor/session.mts.
// Viewer ownership ends at the menu. The controller owns the executor and its locks.
export function createSession(observe, wait) {
    let viewer, identity;
    async function close() {
        const current = viewer;
        viewer = undefined;
        identity = undefined;
        await current?.fechar();
    }
    async function open(options) {
        const root = options.raiz || process.cwd();
        const key = JSON.stringify([
            root,
            options.fonte,
            options.id,
            options.web,
            options.push ?? false,
            options.som ?? true,
        ]);
        if (identity !== key || !viewer?.conectado()) {
            await close();
            viewer = await observe({ ...options, raiz: root });
            identity = key;
        }
        const current = viewer;
        return {
            url: current.url,
            atualizar: current.atualizar,
            async fechar(waitForInput = false) {
                if (waitForInput && current.conectado() && current.url)
                    await wait({ fonte: options.fonte, raiz: root, url: current.url });
            },
        };
    }
    return {
        fechar: close,
        abrir: open,
        get url() {
            return viewer?.url;
        },
    };
}
export async function confirmExit(ask) {
    return (await ask('  Sair da Factory e fechar o painel local? S confirma · Enter cancela > ')) === 'S';
}
// A menu that cannot run agents. Re-check the folder after every local operation.
export async function projectLobby(ask, show, message, prepare) {
    show(message);
    show('B   Trocar projeto     D   Conferir novamente     S   Sair com confirmação');
    const key = await ask();
    if (key === 'B')
        return 'choose';
    if (key === 'S' && (await confirmExit(ask)))
        return 'exit';
    if (key === 'A' && prepare)
        await prepare();
    return 'refresh';
}
