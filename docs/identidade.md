# A marca da Agentic Software Factory

[English](identity.md) · **Português do Brasil**

<p><img src="vidro-grafite.png" width="132" alt="Fábrica amarela em vidro grafite, chaminé e três quadrados brancos"> &nbsp; <img src="fabio.png" width="128" alt="Fábio com capacete amarelo, uniforme verde e chave de boca"></p>

A marca principal é a fábrica amarela em vidro grafite. Use **Agentic Software Factory** como nome do produto, **Agentic Factory** no atalho do Windows e **Doctor** no diagnóstico.

## O Fábio na preparação guiada

O [retrato do Fábio](fabio.png) usa capacete amarelo, mangas turquesa e uma chave de boca. No terminal, o desenho ocupa uma grade de 16 × 16 pixels. O passo alterna três poses. Fábio sorri ao parar, se agacha e gira a chave com a ponta apoiada. A animação é decorativa. Consulte os rótulos para conferir o estado da tarefa.

Na abertura em cores de 24 bits, o Fábio caminha até a fachada, se agacha, gira a chave duas vezes e entra na fábrica. A porta se fecha e os três quadrados da chaminé sobem. **Espaço** pula a abertura. O retrato aparece nos ajustes da simulação. Na abertura e na faixa da simulação, o desenho vem da mesma grade de 16 × 16 pixels.

Por padrão, o CLI nativo adapta o personagem a uma faixa de duas linhas com blocos e símbolos. **O → 5 → S** alterna para o desenho detalhado quando há espaço. Durante a execução, os [eventos do motor](../src/lib/doctor/afk-view.mts) selecionam [17 reações](../src/lib/doctor/afk-art.mts). Uma passagem rende um envelope, a espera pelo CI vira uma ampulheta e a pausa rende um café. A confirmação exige entrega registrada e teste aprovado no destino. A animação acompanha os eventos assíncronos e pode ficar parada enquanto um comando síncrono é executado.

As dicas usam dados já disponíveis no diagnóstico local. **E** abre a aba sugerida. Em uma revisão de alto risco, a dica encaminha para as provas previstas. A presença de uma pasta de testes ou de uma skill em disco deixa em aberto se ela foi usada. Avisos de privacidade, risco, pausa e autorização permanecem independentes do mascote.

## Tamanho e acabamento

| Aplicação | Arquivo | Tratamento |
| --- | --- | --- |
| Windows | [Ícone multirresolução](../motor/ui/agentic-factory.ico) | 16, 20, 24, 32, 40, 48, 64, 128 e 256 px |
| Painel e demonstração | [Marca em vidro](vidro-grafite.png) | PNG incorporado de 64 px para o cabeçalho e a aba |
| Vetor compacto | [Marca plana](factory.svg) | Fundo `#090C12`, fachada `#FFDF00`, chaminé e quadrados brancos |
| CLI | [Abertura](../src/lib/doctor/splash.mts) | Duas linhas de pixels por célula, com alternativa compacta de 12 × 10 pontos |
| Mascote | [Fábio em pixel art](fabio.png) e [quadros do terminal](../src/lib/doctor/companion.mts) | Duas linhas na versão compacta. Em detalhe, 16 × 16 pixels em oito linhas ou 16 × 12 em seis linhas |

Use **O** para personalizar a aparência. O painel mantém as cores de estado. A marca amarela não substitui os rótulos de atenção.

## Cores do painel

| Função | Tema claro · texto sobre fundo | Contraste | Tema escuro · texto sobre fundo | Contraste |
| --- | --- | ---: | --- | ---: |
| Em curso | `#1249CC` sobre `#E8F0FF` | 6,43∶1 | `#90C0FF` sobre `#182F5A` | 7,01∶1 |
| Confirmado | `#00675E` sobre `#DCF5EF` | 5,92∶1 | `#75E3CF` sobre `#123837` | 8,29∶1 |
| Atenção | `#874A00` sobre `#FFF3D6` | 6,33∶1 | `#FFCF82` sobre `#443118` | 8,54∶1 |

Uma aprovação individual mantém o nome do revisor. Uma revisão pendente continua identificada por texto. Um pedido de correção e uma decisão humana têm mensagens próprias. No terminal, essas palavras sobrevivem ao modo sem cores e à cópia para um arquivo de texto.

## Referências para manutenção

- [Entrevista de Shigeru Miyamoto à Nintendo](https://www.nintendo.com/en-gb/Iwata-Asks/Iwata-Asks-New-Super-Mario-Bros-Wii/Volume-1/2-The-Reason-Mario-Wears-Overalls/2-The-Reason-Mario-Wears-Overalls-210759.html) sobre as proporções do personagem, o contraste das mangas e a legibilidade da corrida em três quadros.

- [Microsoft Design para ícones do Windows](https://learn.microsoft.com/en-us/windows/apps/design/iconography/app-icon-design) orienta a conferir a silhueta e simplificar os tamanhos menores.
- [Carbon Design System](https://www.carbondesignsystem.com/building-blocks/foundations/color/overview) organiza cores pela função que cumprem em cada tema.
- [W3C sobre uso de cor](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) e [contraste do texto](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) fundamentam a escolha de rótulos redundantes e a comparação dos pares de texto e fundo.
