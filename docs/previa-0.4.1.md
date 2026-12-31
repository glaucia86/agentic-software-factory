# O que já dá para ver na 0.4.1

**Prévia privada em validação.** O atalho instalado pela 0.4.0 acompanha as releases. Um commit nesta branch não troca a versão instalada. Para observar uma sprint já ativa, mantenha o processo original aberto e use o painel de leitura da versão em uso.

[Terminal](#terminal) · [Painel](#painel) · [Escopo e limites](#escopo-e-limites) · [Medições](#medições) · [Testes](#testes)

## Terminal

![O ícone da fábrica se ilumina no centro do terminal. O menu apresenta a preparação guiada e o relatório indica quais dados o Codex poderá receber.](cli-0.4.1.gif)

*Reprodução da abertura e do menu com o código da prévia. A última cena usa a saída capturada em um terminal de 96 colunas com o projeto fictício Aurora. As cores e a fonte dependem do terminal.*

A abertura dura cerca de 1,2 segundo em terminais compatíveis. **Espaço** pula a animação. Para abrir direto no menu, use `FACTORY_MOTION=0`. [Ver os eventos sem animação](cli-eventos.png).

| Onde você está | Como continuar | Como voltar |
| --- | --- | --- |
| Menu interativo | **N** prepara um projeto novo. **B** permite escolher outro projeto | Cancelar a seleção mantém o projeto atual |
| Preparação sem entrada | **C** permite escolher uma SPEC local. A cópia fica em `.factory/` | **Enter** antes da seleção volta ao menu |
| Documento identificado | **G** autoriza o planejamento com Codex. Confira o aviso sobre o envio de dados | **Enter** volta sem iniciar o planejamento |
| Kanban e provas | **A** autoriza a implementação em branches locais e os testes | **Enter** conserva o plano |
| Pausa após devolução do terminal | Consulte a causa e as opções daquela tela. **H** lê a passagem quando disponível | **Enter** volta ao menu interativo. Para sair pelo menu, pressione **S** e confirme com outro **S** |

### Retomar uma decisão de planejamento

- **Quer decidir depois?** Na revisão dos cartões, pressione **Enter**. Quando quiser voltar, use **N**. A Factory confere o plano salvo localmente e pede uma nova decisão. Não há outra chamada de planejamento ao Codex.
- **A pausa chegou enquanto você decidia?** Ao confirmar, o terminal e o painel mostram **Confirmação suspensa**. A pausa permanece no disco. Depois que a pausa terminar, pressione **D** e **N** no menu. A escolha anterior não fica na fila.
- **O plano foi trocado ou removido?** A escolha vale apenas para a versão conferida. Mesmo com a mesma SPEC e a mesma base, outro plano precisa de nova conferência. A tentativa rejeitada não gera um plano substituto.
- **Apareceu “Plano salvo para conferência”?** Os cartões continuam disponíveis. Use **G** no menu para consultá-los. Revise o escopo, o preparo e os comandos em `plano.json` e `implementation-slices.md`. A implementação automática com **A** fica indisponível para esse plano.

Essas regras se aplicam à preparação nativa antes da primeira execução. Uma sprint já iniciada segue as regras de retomada do seu controlador.

O assistente repete uma pergunta se a tecla for inválida. Quando um controlador externo está usando o teclado, valem as teclas dele. **A** diretamente no menu de um projeto novo pode autorizar plano e implementação juntos. Escolha **N** para separar essas decisões.

## Painel

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="preparo-escuro.png">
  <img src="preparo-claro.png" width="100%" alt="No projeto Aurora, o painel identifica Python e RAG, orienta a verificação de fontes e aguarda G no terminal para planejar.">
</picture>

[Ver em tema claro](preparo-claro.png) · [Ver em tema escuro](preparo-escuro.png) · [Exemplo de revisão em paralelo](painel-escuro.png)

O exemplo mostra a pergunta antes do planejamento. A tela acompanha o terminal em leitura. O painel indica o que foi identificado, o que precisa de confirmação e qual tecla usar. Ver uma pasta de testes só confirma a presença dela. O resultado dos testes depende da execução.

## Escopo e limites

| Pedido | Na prévia | O que ainda exige validação ou implementação |
| --- | --- | --- |
| CLI e marca | Fábrica azul, abertura centralizada, menu persistente, colunas de eventos e continuação alinhada. Saída compacta em telas estreitas | Conferir o atalho, a fonte e o teclado no Windows real. Alguns controladores ainda imprimem a própria saída |
| Preparar projetos | A pasta `.factory/` tem exclusão local. O assistente protege conteúdo já rastreado e pode preparar uma pasta sem commit | O planejamento e a implementação exigem base Git válida. Uma exclusão não impede inclusão forçada |
| Da entrevista aos cartões | O fluxo reconhece `respostas-grill-me.md`, `PRD.md` e `spec.md`. Gera o plano, `implementation-slices.md`, `implementation.md`, cartões, provas e dependências | A qualidade das fatias geradas por um modelo precisa de avaliação em projetos reais |
| Contexto e regras | Mapeia stack, guias, indícios de CI e testes. Confere até 64 referências Markdown simples por guia local e sugere provas para sinais de RAG e MCP | O mapa indica documentos ausentes ou não verificados. Não atesta a qualidade de todas as regras nem a correção do sistema |
| Skills | Mostra as cópias locais e alerta sobre ambiguidades. O planejamento solicita `to-tickets` se houver uma cópia habilitada inequívoca. Há instruções internas de reserva | Encontrar um arquivo não comprova que o agente o usou. Instalação automática de terceiros e seleção confiável por stack seguem pendentes |
| Kanban e entrega | Cartões acompanham os registros. O painel mostra revisões, diff, PR, CI, merge e próxima tarefa conforme os dados disponíveis | A entrega no GitHub depende de configuração e autorização. O preparo guiado usa o fluxo local |
| Decisão do plano | CLI e painel distinguem plano salvo, revisão, pausa manual e conferência obrigatória. A confirmação fica vinculada à versão do plano | A validação da pausa interativa no Windows ainda está pendente |
| Continuidade | Telemetria disponível orienta a passagem perto de 60% e a troca perto de 65%. A passagem temporária do motor nativo é retirada após confirmação de leitura | Uma sessão sem telemetria não ganha um percentual presumido. A abertura de outra sessão depende do adaptador |
| Verificação | Regressão, provas locais e revisão da candidata pelo SHA. O fluxo suporta até quatro revisores. O Doctor preserva pareceres válidos e limita as tentativas | Continua necessária evidência independente em cada projeto. Uma decisão de produto ou limite esgotado pode parar a fila |
| Paralelismo e múltiplos repositórios | A preparação mostra grupos de tarefas compatíveis. O motor admite até duas tarefas simultâneas com autorização e recursos separados | O mapa de vários repositórios não orquestra alterações e merges entre repositórios |
| Alertas | Acompanhamento local com som configurável e alertas do navegador quando permitidos | Validar entrega no Windows e em segundo plano. Não há garantia de aviso remoto no celular |
| Linguagens e provedores | TypeScript 7 com nomes em inglês nos módulos novos e testes com projetos de stacks diferentes. Codex como executor | Há JavaScript legado. Ainda faltam uma matriz maior de projetos reais e seleção de outros provedores |
| Dados e memória | O resumo de preparação omite o corpo dos guias e da SPEC. O planejamento avisa sobre o provedor. As evidências ficam no projeto | A análise de exposição de dados antes de abrir o repositório, a medição de cache de prompts e os ensaios prolongados seguem pendentes |

Consulte o [guia de engenharia](engineering.md), os [limites de privacidade](../SECURITY.md) e o [fluxo de entrega](../README.md#uma-tarefa-de-ponta-a-ponta).

## Medições

Ensaio local curto em Linux, Node.js 24.24.0 e Chromium 141 sem interface gráfica. O projeto de teste não executou agentes, builds ou CI. A abertura recebeu a pasta como argumento com animação e cores desativadas.

| Indicador | Resultado observado |
| --- | --- |
| Início até o menu, 5 aberturas | Mediana de 174 ms. Intervalo de 153 a 218 ms |
| CLI e servidor do painel, processos medidos separadamente | 51,7 MiB e 45,4 MiB de memória residente (RSS) |
| Navegador de teste, incluindo processos auxiliares | 185,5 MiB de memória proporcional (PSS) |
| Primeira tela do painel | 106 ms em uma abertura |
| Consulta local de estado, 30 amostras | Mediana de 1,35 ms |
| Espera sem mudança de estado por cerca de 12 s | 6 consultas e 0 redesenhos do conteúdo |

RSS e PSS medem coisas diferentes. Não some os valores. Uma sessão longa no Windows com Codex e builds em execução pode ter custos muito diferentes. Essas amostras não permitem concluir se vale migrar o motor para outra linguagem.

## Testes

Em 31/12/2026, cinco testes adicionais cobriram a reabertura do plano, uma pausa durante a decisão, a substituição e remoção do plano e comandos que exigem conferência. O ensaio com a prévia extraída do ZIP usou uma CLI em pseudoterminal Linux, um projeto sintético e o painel local no Chromium a 360, 768 e 1120 px. O mesmo painel acompanhou o ciclo de plano salvo, revisão, pausa, nova revisão e plano salvo. O atalho para implementar apareceu apenas durante a revisão. Em um segundo projeto sintético, o plano exigia preparo manual. O painel mostrou a orientação de conferência, a CLI recusou **A** e **G** permaneceu disponível para consulta. Nenhum agente real foi iniciado.

Nesta revisão, `npm test` aprovou 50 testes do pacote e 252 do motor em Linux. Para reproduzir o caso de uma pasta sem Git, use um diretório temporário fora de qualquer repositório. O teste da criação e leitura de um atalho pelo Shell do Windows ficou pendente. O build com TypeScript 7, a conferência do manifesto e `npm run preview` passaram. A prévia gerada contém 80 arquivos e a demonstração preserva as 13 cenas.

- [Sessão interativa em terminal de teste](../testes/terminal_session.py) cobre teclado, troca de projeto, saída e cancelamento sem iniciar trabalho.
- [Preparação e stacks](../testes/stacks.test.mjs) cobre seleção da entrada, cartões, contexto, skills e a separação entre planejamento e execução.
- [Experiência do terminal](../testes/experiencia.test.mjs) cobre abertura, alinhamento e adaptação de largura.

Um ensaio separado conectou a CLI ao Chromium em dez larguras de 320 a 1380 px, nos temas claro e escuro. O terminal e o painel exibiram a mesma decisão, sem mostrar os textos privados de teste. A tecla inválida manteve a pergunta aberta e Enter cancelou antes do Codex. Esse ensaio usou entradas sintéticas e nenhum repositório de produto.
