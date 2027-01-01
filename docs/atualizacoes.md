# Atualizações da Factory

[English](updates.md) · **Português do Brasil**

[Voltar ao início](../README.pt-BR.md) · [Releases](https://github.com/glaucia86/agentic-software-factory/releases)

A **0.4.0** é a instalação inicial. O ZIP do GitHub contém o motor original, uma demonstração offline e o iniciador do canal privado. O hash do manifesto do motor é o mesmo do pacote 0.4.0 distribuído antes do repositório.

O canal atualiza **o motor da Factory** na abertura do atalho. Não abre o projeto, troca o processo de uma sessão ativa ou autoriza tarefas. Mudanças incompatíveis no iniciador exigem uma migração explícita.

## Migração do iniciador antigo do Windows

O iniciador original exige um repositório privado e não consegue consultar as atualizações do repositório público. Aguarde a **publicação da 0.5.0 estável assinada**. Confira a release e a tag de origem, feche a Factory e execute `Instalar.cmd` uma vez no código-fonte estável totalmente extraído. Isso atualiza o iniciador do GitHub e preserva a identidade do editor e os canais personalizados ou desativados. Consulte o estado do canal e confirme a chave pública por uma via independente antes de aceitar atualizações. Para testar candidatas, use o ZIP portátil em outra pasta. O instalador guarda o iniciador oficial anterior em `github-040.cjs` e interrompe a migração se encontrar uma cópia personalizada.

## Qual atalho usar

| Arquivo | Função |
| --- | --- |
| `Instalar.cmd` | Instalar uma vez a partir de uma pasta extraída completa |
| **Agentic Factory** | Atalho do menu Iniciar e da Área de Trabalho a partir da 0.4.1 |
| `Agentic Factory.cmd` | Consultar o GitHub, validar a atualização e abrir o Doctor |
| `Factory Doctor.cmd` | Iniciador anterior. Usa o canal local ou HTTPS configurado, sem consultar diretamente o GitHub |
| `Atualizacoes.cmd` | Conferir a origem e a chave pública, desativar, reativar ou voltar uma versão |

Os atalhos permanentes ficam em `%USERPROFILE%\.agentic-factory\app`. A partir da 0.4.1, o instalador ou a primeira abertura interativa após uma atualização procura as pastas do usuário no Windows. O atalho `.lnk` aponta para o lançador permanente. O ícone fica no perfil, fora dos projetos.

Se a Área de Trabalho tiver um `.cmd` idêntico ao distribuído, o instalador tenta guardá-lo em `app\atalho-anterior-*` depois de confirmar o novo atalho. Arquivos personalizados ficam onde estão. Se o Windows impedir a criação, abra o `Agentic Factory.cmd` no perfil. O comando preserva a consulta ao GitHub.

## Conferir sem abrir o Doctor

Use o PowerShell. `--verificar` consulta o canal e pode instalar um motor mais recente, sem selecionar um projeto. A opção `--canal status` apenas exibe a configuração local.

```powershell
$canal = Join-Path $HOME '.agentic-factory\app\github.cjs'
node $canal --canal status
node $canal --verificar
```

| Resultado | O que significa |
| --- | --- |
| `ATUAL` | A release é igual ou anterior à maior versão já aceita, inclusive após restauração |
| `PRONTA` | Um pacote assinado está disponível para os autotestes. Confira a versão que aparece ao final |
| `LOCAL` | A origem escolhida é outra, a consulta está desligada ou o motor anterior não tem a interface do canal |
| `consulta adiada` | A consulta falhou. Confira `gh auth status`, o acesso ao repositório e a assinatura do editor |
| `AUTOTESTE` | A candidata falhou ao abrir. A versão anterior continua instalada |

Sem rede, uma entrega já recebida na pasta local ainda pode ser validada. Para abrir o Doctor sem consultar nenhum canal nesta sessão, use `node $canal --offline`.

## Como uma atualização chega

1. O [iniciador](../canal/github.cjs) confere o nome, a visibilidade pública, o ID do repositório e o ID da proprietária com o GitHub CLI. Ele consulta a última release estável, sem baixar o código da branch.
2. Para uma tag `vX.Y.Z` mais recente, ele procura um único anexo `factory-release.json` de até 8 MiB. Verifica tamanho, digest quando anunciado, assinatura Ed25519, manifesto, hashes e versão. A chave confiável já está no perfil do usuário.
3. Sob a reserva local da aplicação, o iniciador confere se a versão e o canal continuam os mesmos. Só então coloca o pacote na pasta dedicada.
4. O [cliente do motor](../motor/lib/distribuicao/cliente.mjs) valida a assinatura outra vez, cria uma pasta de candidata e testa a versão, o Doctor e o painel. Após nova conferência sob reserva, a referência ativa passa a apontar para a nova pasta.

O acesso do `gh` é para leitura na máquina que recebe. A ferramenta usa a autenticação existente do CLI. Nunca inclua tokens, chaves privadas, perfis ou estado de projetos no repositório.

## Primeira instalação, outros computadores e recuperação

Na primeira instalação, o motor cria uma chave de editor local. O computador que assinará as releases futuras precisa manter a respectiva chave privada em `%USERPROFILE%\.agentic-factory\editor\assinatura.pem`. Guarde uma cópia protegida fora do Git. O instalador reaproveita a configuração existente. A publicação é uma ação explícita do editor.

**Em outro computador**, confira com o editor o valor da chave **pública** exibida por `--canal status` na máquina de publicação. Ela é diferente em cada instalação independente. O consumidor precisa cadastrar a chave pública do editor uma vez. Não copie a chave privada para consumidores.

```powershell
$canal = Join-Path $HOME '.agentic-factory\app\github.cjs'
$pasta = Join-Path $HOME '.agentic-factory\github\1518911089'
$publica = Read-Host 'Chave pública Ed25519 conferida com o editor'
node $canal --canal usar $pasta $publica
```

A pasta dedicada já existe numa instalação limpa. Se o instalador preservou uma origem personalizada, uma entrega local pendente ou um canal desativado, confira a configuração antes de migrar. Para uma migração intencional, crie a pasta indicada no perfil se ela estiver ausente e confira que está vazia. O comando `usar` ativa o canal escolhido.

**Para voltar uma versão**, abra `Atualizacoes.cmd`, escolha **V** e confirme a operação. Também é possível usar `node $canal --voltar`. A versão restaurada vale para as próximas aberturas. O limite de versão impede que a mesma atualização volte automaticamente. Os registros do cliente ficam em `%USERPROFILE%\.agentic-factory\app\atualizacoes.jsonl`.

## Publicar uma versão posterior à 0.4.0

A instalação inicial vem do ZIP da tag `v0.4.0`. Atualizações automáticas seguintes requerem o pacote assinado. Criar um commit, abrir um PR ou publicar apenas o ZIP do código-fonte não entrega uma atualização aos usuários.

Na máquina do editor, trabalhe no clone da **Factory**. Use uma branch de desenvolvimento e revise o código que será assinado. Atualize a versão em ambos os `package.json` e nas referências de versão do motor. Verifique se a versão impressa pela CLI acompanha a mudança.

```sh
git add motor package.json
npm run preparar
git add motor/arquivos.json canal/pacote.json
npm test
```

Confira `git diff --cached`, revise os arquivos novos, inclua as demais alterações pretendidas e integre a revisão à `main` da Factory. O gerador considera somente caminhos já rastreados do motor. O teste completo requer Git, Node.js e Python, com Linux para algumas simulações. O gerador bloqueia a regravação do motor 0.4.0 com bytes diferentes.

Quando a `main` estiver limpa, sincronizada e aprovada, publique informando a versão exata. O exemplo abaixo pressupõe que a próxima versão já foi preparada como 0.5.0.

```sh
node canal/preparar.mjs --conferir
npm run publicar -- 0.5.0
```

O [publicador](../canal/publicar.mjs) exige acesso de escrita, a mesma revisão local e remota, versão superior à release atual e tag inédita. Assina o motor localmente, verifica a assinatura, publica a release e confere a presença do anexo. Se houver interrupção, inspecione tags e releases antes de tentar de novo. A próxima abertura online atualiza computadores com iniciador compatível, canal GitHub ativo e chave pública conferida.
