# Factory handbook · Guia da Factory

Use Node.js 24 or later from the repository root. No server or package installation is required.

```sh
node site/check.mjs
```

This rebuilds the site in `dist/handbook` and validates both languages, navigation, links and fragment targets. Open `dist/handbook/index.html` in a browser. Keep the folder together when sharing privately. Search runs locally with Ctrl+K or ⌘K. To edit the guides, change `chapters.mjs` in both languages and run the check again.

**Publication is a separate decision.** A private repository does not by itself make a Pages site private. Confirm audience, access controls, distribution rights and screenshots before enabling any hosting. Only the reviewed contents of `dist/handbook` belong in a deployment artifact. All page URLs are relative, including for a Pages project subdirectory. No workflow publishes the site.

## Português

Na raiz do repositório, execute `node site/check.mjs` com Node.js 24 ou mais recente. O comando gera e valida as duas versões. Abra `dist/handbook/index.pt-BR.html` no navegador. A busca é local e funciona com Ctrl+K ou ⌘K. Mantenha os arquivos juntos e edite os dois idiomas em `chapters.mjs`.

**Publicação depende de uma decisão separada.** Um repositório privado pode ter um site público no GitHub Pages. Antes de habilitar a hospedagem, confira o público, as permissões, os direitos de distribuição e as imagens. Use apenas o conteúdo revisado de `dist/handbook`. Este projeto não publica o site automaticamente.
