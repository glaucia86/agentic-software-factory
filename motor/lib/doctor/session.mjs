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
