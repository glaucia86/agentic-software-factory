# Factory CLI preview

[English](#english) · [Português do Brasil](#português-do-brasil)

## English

Run `npm run preview:cli` from the repository root after `npm ci --ignore-scripts`. Open `dist/Factory-CLI.html`. Everything needed to run the simulation lives in the file, including fonts and their licenses. It does not connect to your computer's shell, a provider, a project or the GitHub API. The simulated project is called Aurora.

- **O** opens settings. Choose a theme, font family, size, emphasis and preferred launch command. Copy a command to use it in the extracted portable preview. The browser cannot select a real shell on the machine.
- **PT** switches to Brazilian Portuguese. **EN** restores English. Browser storage, when available, is separate from the native CLI configuration.
- **E** follows a suggestion. **G** simulates planning. **A** simulates an implementation after planning. **Simulate AFK** opens the 17 reactions directly. Use the play button to repeat the opening or **Space** to skip.
- **Export for VS Code** creates a JSON snippet with terminal colors and font settings. Review and merge its keys into your current settings. Install the font on your system to use it outside this preview. The snippet never modifies your shell profile.

## Português do Brasil

Na raiz do repositório, execute `npm ci --ignore-scripts` e `npm run preview:cli`. Abra `dist/Factory-CLI.html`. A simulação do projeto fictício Aurora funciona offline. O arquivo contém as fontes e suas licenças. Ele não abre um shell, projeto, provedor ou conexão com o GitHub.

- **O** abre os ajustes. Escolha tema, fonte, tamanho, destaque e o comando para abrir a prévia portátil. Copie o comando para o shell desejado na pasta extraída.
- **PT** muda o idioma para português e **EN** retorna ao inglês. O navegador e o CLI real salvam suas configurações separadamente.
- **E** segue uma sugestão. **G** simula o planejamento e **A** simula a implementação após o plano. **Simular AFK** leva às 17 reações. Use o botão de reprodução para rever a entrada do Fábio ou **Espaço** para pular.
- **Exportar para VS Code** gera um trecho JSON com cores e fonte. Mescle as chaves desejadas nas configurações atuais. A fonte precisa estar instalada no computador. O arquivo preserva o perfil de shell.

## Fonts / Fontes

SIL Open Font License 1.1. Latin WOFF2 subsets in regular and bold, distributed by Fontsource.

- [JetBrains Mono](fonts/jetbrains-mono/LICENSE), @fontsource/jetbrains-mono 6.0.2
- [Fira Code](fonts/fira-code/LICENSE), @fontsource/fira-code 6.0.1
- [IBM Plex Mono](fonts/ibm-plex-mono/LICENSE), @fontsource/ibm-plex-mono 6.0.2
