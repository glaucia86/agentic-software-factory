# Operação do Factory Doctor 0.4.1

## Primeira instalação e uso diário

1. Tenha Node.js 24 ou superior com SQLite e Git no PATH do Windows. Extraia o ZIP inteiro fora do projeto. Abra **Instalar.cmd**. A instalação local termina sem abrir projeto e sem iniciar executor.
2. Procure **Agentic Factory** no menu Iniciar. Se o nome já pertencia a outro arquivo, o instalador conserva o original. Abra o atalho em `%USERPROFILE%\.agentic-factory\app` nesse caso.
3. Selecione a raiz do projeto. Se houver um executor rodando, mantenha o terminal dele e use **P** para observar uma sprint identificada. Para uma fila livre, confira a candidata, a etapa e o escopo. Pressione **A** uma vez e mantenha a janela aberta.
4. Use **I** para conferir o histórico privado de recuperações. Na V5, **H** lê a passagem no menu ou após a devolução do terminal. **U** abre o gerenciador de atualizações no menu da versão instalada.

Na etapa LIMITE confirmada, **H** mostra a decisão pendente e **A** abre o painel em leitura. Com o terminal devolvido e o painel aberto, use **L** para ver o link privado. **Enter** ou **S** fecha a consulta.

O modo portátil em `motor` e uma instalação npm separada não usam o novo atalho. Para usar as atualizações, abra o atalho instalado. Não copie o motor para dentro de um projeto. É possível remover a pasta de extração depois de guardar o arquivo original para contingência.

**Compatibilidade com a V5**. A versão incorpora a correção de leitura da 0.3.10. Não apague versões, arquivos de pausa, recibos ou pastas de trabalho. Não execute novamente o reparador antigo. As regras de revisão, CI, integração e aceite continuam com o controlador. Uma decisão já consumida não se renova. A instalação não concede acesso a aparelho, rodada adicional ou aceite. As sessões já abertas permanecem na sua própria versão até que terminem.

## Atualizações

O atalho confere o canal na abertura, antes da seleção do projeto. Não há serviço em segundo plano nem troca de código em uma sessão que já está trabalhando. A opção **U** e o arquivo **Atualizacoes.cmd** em `%USERPROFILE%\.agentic-factory\app` controlam as próximas aberturas.

| Opção | Resultado |
| --- | --- |
| C | Configurar pasta de distribuição ou URL HTTPS direta e a chave pública do editor. |
| D | Desligar a consulta automática. |
| A no gerenciador | Ativar a consulta para a próxima abertura. |
| V no gerenciador | Pedir a confirmação VOLTAR e selecionar a versão anterior validada do aplicativo. |
| Enter | Sair mantendo as configurações. |

O **V do menu do projeto** tem outro escopo e serve para devolver caches de um recibo. Voltar a versão do aplicativo conserva os projetos, as evidências e o limite de tentativas. Uma atualização automática precisa ter versão maior que a maior já ativada. Isso impede que um pacote restaurado seja substituído na próxima abertura pela mesma versão que foi recusada.

### Escolha de origem

O padrão é a pasta privada `%USERPROFILE%\.agentic-factory\receber`. Cada instalação nova cria uma identidade de publicação local Ed25519. Somente uma release assinada por essa identidade poderá ser instalada pelo canal padrão. O pacote inicial não inclui chaves privadas ou servidor de distribuição. A instalação inicial pressupõe um ZIP de origem confiável.

Para vários computadores, escolha um editor e configure uma vez o mesmo canal de distribuição em cada instalação. O editor publica `factory-release.json` em uma pasta compartilhada localmente ou em um endereço HTTPS. Na máquina receptora, abra **U**, escolha **C** e informe o caminho absoluto da pasta ou a URL direta do arquivo. Informe a chave pública do editor em base64, formato SPKI. Confira a chave por um meio independente antes de aceitá-la. O editor autorizado pode distribuir código executável.

O compartilhamento deve conter apenas o pacote de distribuição. Mantenha a chave privada em `%USERPROFILE%\.agentic-factory\editor\assinatura.pem` fora de projetos e de pastas sincronizadas. Ela é um arquivo local, sem senha, sob as permissões da conta. Para separar a função de publicação da execução dos projetos, use outra conta de confiança como editora e fixe apenas a sua chave pública nos computadores que recebem as versões.

O cliente HTTPS faz uma requisição GET sem enviar o projeto ou o perfil. Use um endereço direto sem usuário, senha, consulta ou redirecionamento. O limite da resposta é 8 MiB e o prazo de rede é 6,5 segundos. Para trabalhar offline com uma origem remota, use D. O histórico das tentativas de atualização fica em `app\atualizacoes.jsonl`.

### Publicação pelo mantenedor

Somente o responsável pelas releases usa estas instruções. Uma conversa no ChatGPT não publica versões automaticamente. Use uma pasta de motor nova, revisada e testada, com `package.json` e `arquivos.json` compatíveis. Na raiz da pasta extraída, o comando abaixo assina o motor indicado e grava o pacote na pasta do canal do editor. Substitua os caminhos pelos do editor. O diretório de destino deve existir.

```powershell
node .\motor\lib\distribuicao\publicar.mjs "C:\Releases\NovaFactory\motor" "C:\Distribuicao\Factory"
```

Sem o último argumento, o editor grava na pasta local de recebimento. O comando mostra a chave pública necessária para os demais computadores. Não assine código sem revisão. A instalação só ocorre quando a versão numérica tiver avançado e o iniciador for compatível. Uma mudança no próprio iniciador requer migração explícita.

### Como o atalho escolhe a versão

A assinatura cobre o pacote, a versão e o manifesto. O cliente valida os caminhos, o inventário, os hashes e o carregamento dos módulos. Prepara a candidata em diretório separado, confere a seleção sob reserva SQLite do aplicativo e muda a referência ativa por renomeação. Se o canal falhar, preserva a versão instalada. Se o manifesto ativo faltar, tenta a instalação anterior íntegra ou a cópia local de resgate. O instalador mantém o iniciador reconhecido da 0.3.10 em uma cópia separada. Um iniciador desconhecido permanece intacto.

Essas verificações demonstram integridade e abertura do aplicativo. Erros de comportamento ainda podem exigir a opção **V** do gerenciador. O histórico de versões é mantido no disco. Não há exclusão automática de versões ou de evidências.

## Contrato para outros projetos

O Doctor lê adaptadores da fila nativa, da V5 e de perfis de comandos. A aplicação de regras usa os fatos validados de cada adaptador. O contrato abaixo é opcional para executores externos. Os projetos V5 existentes não precisam adotar esse formato. A V5 ainda consulta campos e trechos da passagem antiga quando o estado não fornece um motivo estruturado. Uma passagem ambígua continua protegida.

### Decisão observável

A consulta `node motor/fabrica.mjs doctor --json` usa o diretório atual como raiz do clone. Use o caminho absoluto da CLI quando estiver dentro do projeto. O campo `decisao.modo` distingue AUTOMATICA, PRONTA, MANUTENCAO, OBSERVAR, PAUSADA, SEM_EXECUTOR, CONCLUIDA e INTERVENCAO. Só A, em uma sessão autorizada, permite à supervisão entregar uma recuperação. A consulta não faz manutenção. Após a devolução do executor, o Doctor reconcilia os fatos antes de repetir uma operação elegível.

| Evidência | Comportamento |
| --- | --- |
| Cache conhecido e isolado | Guarda uma cópia fora da árvore, verifica os arquivos e o Git. Há recibo de restauração. |
| Leituras ausentes confirmadas para a mesma candidata | Usa só os papéis pendentes. Mantém os pareceres recebidos e exige novas confirmações válidas. |
| Evento de preparo previsto no perfil | Executa a prova. Só prepara se a saída estiver prevista e exige nova prova antes de retomar. |
| Indisponibilidade transitória declarada | Espera 5, 10 e 20 segundos, com nova conferência e limite de três tentativas. |
| Reserva, pausa ou decisão pendente | Não lança outro executor. Não toma posse nem remove travas. |
| Estado divergente, causa desconhecida ou orçamento esgotado | Interrompe, mostra o motivo e preserva o trabalho. |

Cada recuperação contabilizada usa a memória do clone. Há até seis recuperações por tarefa e limites menores por causa. Uma tentativa sem comprovante de encerramento exige conferência. A sessão não recomeça depois de desligar a máquina.

### Exemplo de evento de um executor

O exemplo usa um índice de busca. O mesmo contrato funciona com outros nomes e linguagens. Os arquivos e comandos do exemplo são ilustrativos. O SHA precisa corresponder ao HEAD real. O estado local é de responsabilidade do executor.

```json
{
  "id": "pedido-812",
  "stage": "gate",
  "branch": "main",
  "round": 1,
  "head": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "factoryIncident": {
    "schema": 1,
    "code": "INDEX_STALE",
    "task": "pedido-812",
    "stage": "gate",
    "round": 1,
    "head": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "requiresHuman": false
  }
}
```

A etapa deve ser `gate`, `checks` ou `ready`. O evento precisa coincidir com a tarefa, a rodada, a etapa e a candidata. O perfil precisa confirmar a raiz e a branch é conferida com o Git. Um evento não pode enviar comandos ou parâmetros. Decisões humanas, pausa, PR, operação ou merge pendente, ou a presença simultânea de `reviewRecovery` impedem essa recuperação.

### Regra privada correspondente

Use o perfil privado de comandos do clone, na pasta `projects` do aplicativo. O comando `init` da CLI informa o caminho. Preserve os campos do perfil existente, inclusive `version`, `kind` e `root`. Use apenas programas revisados e idempotentes. Não copie esta configuração para um perfil V5.

```json
{
  "state": ".factory/estado.json",
  "locks": [".factory/executor.lock"],
  "pause": [".factory/PAUSAR"],
  "checks": [
    {
      "name": "index",
      "argv": ["python", "tools/index.py", "check"],
      "prepare": {
        "onExit": [78],
        "automatic": true,
        "argv": ["python", "tools/index.py", "refresh"]
      }
    }
  ],
  "resume": {
    "stages": ["gate"],
    "argv": ["python", "tools/runner.py", "resume"]
  },
  "doctorRules": {
    "INDEX_STALE": {
      "stage": "gate",
      "check": "index",
      "mode": "repair",
      "idempotent": true
    }
  }
}
```

O código 78 é uma escolha desse exemplo. Para espera em vez de preparo, retire `prepare`, use `"mode": "retry"` e inclua `"onExit": [75]` dentro da regra. Saídas elegíveis ficam entre 2 e 125. Só uma prova pode estar associada ao nome e só ela pode habilitar preparo. O preparo deve manter o estado e o trabalho versionado inalterados. O executor remove `factoryIncident` ao resolver a causa. Uma saída zero com o evento ainda registrado falha na conferência.

O executor pode devolver a fila com saída 1 e evento novo durante a supervisão. Um perfil externo que já usa `reviewRoles` e `reviewRecovery` continua com o contrato anterior para pareceres. A ferramenta não infere autorização por texto livre nem instala programas do projeto para tentar resolver uma falha desconhecida.
