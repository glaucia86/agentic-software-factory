# Guia de engenharia da prévia privada

[English](engineering.md) · **Português do Brasil**

## O que a Factory precisa demonstrar

Uma entrega deve ligar o requisito à regressão, ao commit candidato, aos pareceres sobre esse commit e à prova usada na entrega. Uma pausa preserva essa sequência. O projeto mantém o controle das regras de merge.

[Orca](https://orca.dev/docs/cli/orchestration) coordena tarefas, executores supervisionados e decisões. [T3 Code](https://t3.codes/docs/workflows) oferece fluxos com etapas persistidas. Para avaliar a Factory, compare a exatidão da retomada, a invalidação de pareceres após mudanças, o tempo de atenção humana, a reprodutibilidade e a qualidade das provas. São hipóteses de produto. Use as mesmas tarefas e critérios de aceite antes de comparar as ferramentas.

## Limites dos módulos

| Responsabilidade | Fonte | Verificação |
| --- | --- | --- |
| CLI, animação e ciclo do painel | `src/lib/doctor/` | Terminal estreito, saída cancelada, redução de movimentos e um único observador |
| Idioma e preferências | `src/lib/doctor/appearance.mts`, `src/lib/doctor/locale.mts` e `src/ui/language.mts` | Teste os dois idiomas, a abertura com perfil anterior e a troca durante o uso com `node --test testes/terminal-preferences.test.mjs` |
| Preparação guiada | `src/lib/doctor/setup.mts` e `src/lib/project-context.mts` | Decisões separadas para planejar e escrever. Nenhuma operação remota na inspeção |
| Preparo de cartões | `src/lib/task-readiness.mts` e `src/lib/project-context.mts` | Use os critérios do cartão. Omita textos dos guias, caminhos e comandos do resumo |
| Métricas de sessão | `src/lib/telemetria.mts` e `src/ui/activity.mts` | Cada turno tem sua própria duração e entrada em cache. Distinga zero medido de ausência de medição |
| Dados sensíveis | `src/lib/privacy.mts` | Testes fictícios com documentos, ambientes de processos filhos e respostas locais |
| Conta do GitHub | `src/lib/github-binding.mts` | Interrompa ao mudar conta, repositório, permissão ou visibilidade |
| Kanban | `src/ui/kanban.mts` | Cada cartão aparece em uma coluna. Identifique separadamente verificação local e integração remota |
| Distribuição portátil | `tools/preview.mts` | Lista explícita de arquivos. Teste a extração fora do clone de origem |
| Diagnóstico portátil | `tools/verify-preview.mts` | Repositório temporário, cancelamento, pasta privada e pausa preservada. O Windows chama o lançador real |
| Medições do painel | `tools/soak.mts` e `tools/soak-server.mts` | Separe monitor e cliente HTTP. Confira cada versão e diff antes de aceitar uma amostra |
| Motor existente | `motor/lib/`, `motor/compat/` e `canal/` | Preserve campos persistidos, comandos, adaptadores e identidades confiáveis da instalação |

Escreva implementações e novos identificadores de domínio em inglês. O idioma oficial e padrão para novos perfis é inglês. Ofereça português do Brasil para cada mensagem nova. Perfis anteriores sem preferência de idioma continuam em português. Teste as duas opções com a mesma entrada. A escolha orienta a redação de planos e pareceres novos. Preserve documentos, provas, valores enumerados, caminhos e comandos. O observador offline de leitura mantém a escolha apenas em memória.

Mantenha compatibilidade com contratos e checkpoints gravados até migrar consumidores e testes. Inclua os módulos gerados no repositório para permitir o uso do CLI sem TypeScript instalado.

Execute `npm ci --ignore-scripts`, `npm run build`, `npm run preparar` e `npm test`. O manifesto privado inclui apenas arquivos já rastreados. Inclua os caminhos novos do motor no índice antes de prepará-lo. `npm run preview` gera o pacote local separado. A publicação, assinatura, atualização e instalação têm fluxos próprios. O teste de atalhos requer Windows. No Linux, use Node.js 24+, Git e Python 3.

## Contexto e ambiente de execução

Mantenha instruções curtas na raiz e vincule as regras por área. Antes de iniciar cada cartão, confira as instruções relevantes, as verificações e os comandos de teste. A inspeção guiada conta links e procura manifestos, pastas de teste e CI em locais convencionais. Essa inspeção pode deixar de identificar pacotes de um monorepo e não comprova cobertura. Consulte o [guia de harness](https://harness-guide.com/guide/what-is-harness/).

Use a conexão existente do Codex. Adaptadores futuros devem informar disponibilidade, capacidades, planejamento, implementação, cancelamento, métricas de sessão e resultados tipados. Autorização, configuração de provedores, política do repositório, regras de recuperação e verificação das provas ficam fora dos prompts. Não troque de provedor nem transfira sessões entre contas sem uma escolha explícita. A implementação de outros provedores continua pendente.

### Provas antes de implementar

- Conte possíveis guias no caminho de cada alvo validado e do respectivo teste de regressão. Use só metadados nessa contagem. A auditoria da raiz lê Markdown com limite de tamanho. Não siga links simbólicos. Sinalize leitura parcial se um link, permissão ou limite impedir a inspeção. Os limites são 64 arquivos por cartão mais o teste, 12 níveis e 256 diretórios distintos por plano. Recalcule ao reabrir sem mudar o plano salvo.
- Use palavras do projeto para orientar verificações compartilhadas. As recomendações por cartão consideram título, resultado, referência, falha e critérios de aceite. Recomendar, autorizar e comprovar são etapas diferentes. Localizar uma skill ou registrá-la no planejamento não comprova seu uso.
- Para exibir um limite, o observador privado exige uma pausa explícita e o marcador do cartão ativo. Uma quarta rodada isolada é insuficiente. Mantenha intervenções distintas e alertas de leitura desatualizada. O ZIP portátil exclui o adaptador privado e o vínculo do lançador.
- Use um evento de consumo válido do turno atual. Calcule a porcentagem sobre tokens de entrada. A duração do turno inclui ferramentas. Esses dados isolados não medem a economia financeira nem a latência da rede.

## Skills opcionais para avaliar

| Objetivo | Candidata | Critério |
| --- | --- | --- |
| Limites entre módulos | [improve-codebase-architecture](https://skills.sh/mattpocock/skills/improve-codebase-architecture) | Mapear duplicação e propor uma divisão testável antes das edições |
| Fatias verticais | [to-tickets](https://skills.sh/mattpocock/skills/to-tickets) | Preservar requisito, comportamento, dependências e prova em cada cartão |
| Regressão | [tdd](https://skills.sh/mattpocock/skills/tdd) | Demonstrar uma falha relevante antes da correção |
| Diagnóstico | [diagnose](https://skills.sh/mattpocock/skills/diagnose) | Reproduzir o incidente em uma cópia descartável e guardar uma regressão |
| Continuidade | [handoff](https://skills.sh/mattpocock/skills/handoff) | Retomar com provas confirmadas na mesma versão |
| Desenvolvimento seguro | [security-best-practices](https://github.com/openai/skills/blob/main/skills/.curated/security-best-practices/SKILL.md) | Conferir limites de dados e padrões dos provedores |
| Navegador | [webapp-testing](https://github.com/anthropics/skills/blob/main/skills/webapp-testing/SKILL.md) | Verificar mudanças de estado, teclado e sobreposições no Playwright |

Revise origem, autor, scripts, permissões e licença. Registre a revisão avaliada. O planejamento guiado pode recorrer às instruções internas se to-tickets estiver indisponível. Um perfil estrito pode exigir skills específicas. A Factory não instala esta lista por conta própria.

## Critérios para uma versão

Use `npm run --silent measure -- 12` para obter o relatório JSON. A contagem começa após o aquecimento. O teste prepara 350 eventos e alterna um plano estável com alterações de checkpoint e um diff real do Git. O cliente rejeita estados antigos, cartões inesperados e mudanças ausentes. O relatório compara medianas de memória residente e heap no primeiro e último quartos. Repita pela duração da sessão desejada antes de interpretar uma tendência.

No Windows, depois de instalar as dependências de desenvolvimento, execute `node --test testes/atalhos.test.mjs testes/preview.test.mjs`. O teste usa destinos temporários. O ZIP inclui `Verificar Windows.cmd` para conferir a instalação com Node e Git. Teclado, seletor de pasta e notificações exigem validação interativa.

Comece com dados fictícios e um clone descartável. Verifique que a branch original permanece intacta, a recuperação preserva provas e a interrupção de um plano não inicia escrita. Compare uma política de ferramentas em TypeScript e um exemplo de recuperação em Python com testes reais e agentes simulados. Os ensaios usam adaptadores locais. Antes de ampliar o acesso, avalie separadamente Windows, novas tecnologias, logins, mudanças de conta, visibilidade, reversão e serviços externos.
