# A marca da Agentic Software Factory

| Cobalto · versão principal | Grafite · estudo de cor |
| :---: | :---: |
| <img src="vidro-azul.png" width="166" alt="Fábrica branca de duas águas em vidro azul com chaminé e três pixels azul-gelo"> | <img src="vidro-grafite.png" width="166" alt="Fábrica amarela sobre vidro preto com chaminé e três pixels brancos"> |

A silhueta de uma fábrica caracteriza o produto. Os três quadrados que saem da chaminé sugerem o avanço do trabalho. O espaço livre na fachada permite reconhecer o telhado em tamanhos pequenos. Use o nome completo para o produto, **Agentic Factory** para o atalho do Windows e **Doctor** para diagnóstico e recuperação.

## Tamanho e acabamento

| Aplicação | Arquivo | Tratamento |
| --- | --- | --- |
| Windows em 40, 48, 64, 128 e 256 px | [Ícone multirresolução](../motor/ui/agentic-factory.ico) | Vidro cobalto, reflexos nas bordas, fachada clara |
| Windows em 16, 20, 24 e 32 px | Mesmo ícone, tamanhos menores | Cor sólida e silhueta ampliada |
| Painel e impressão | [Vetor compacto](factory.svg) | Fundo próprio para temas claro e escuro |
| Terminal | [Abertura](../motor/lib/doctor/abertura.mjs) | Grade de 24 × 24 pontos, brilho em movimento e três pixels em sequência |

<p>
  <img src="factory.svg" width="16" alt="16 px"> &nbsp;
  <img src="factory.svg" width="20" alt="20 px"> &nbsp;
  <img src="factory.svg" width="24" alt="24 px"> &nbsp;
  <img src="factory.svg" width="32" alt="32 px"> &nbsp;
  <img src="vidro-azul.png" width="40" alt="40 px"> &nbsp;
  <img src="vidro-azul.png" width="48" alt="48 px"> &nbsp;
  <img src="vidro-azul.png" width="64" alt="64 px">
</p>

## Comparação de cores

As razões abaixo comparam a luminância relativa dos preenchimentos sólidos em sRGB. Elas ajudam a identificar os pequenos quadrados sobre o fundo. Os reflexos na versão de vidro variam por ponto. Os números não representam certificação de acessibilidade de uma marca.

| Estudo | Fundo | Fachada | Chaminé e pixels | Fachada / fundo | Pixels / fundo |
| --- | --- | --- | --- | ---: | ---: |
| Cobalto | `#1249CC` | `#FFFFFF` | `#97E2FF` | 7,37∶1 | 5,14∶1 |
| Grafite | `#161A21` | `#FFDA30` | `#FFFFFF` | 12,73∶1 | 17,44∶1 |
| Carmim | `#A70936` | `#FFF7F9` | `#FFB9CF` | 7,28∶1 | 4,79∶1 |

O grafite tem o maior contraste. O cobalto permite usar a mesma cor nas ações do painel e reservar as cores quentes para intervenção. O carmim fica visualmente próximo da cor de reprovação. A direção escolhida é cobalto na marca e nos controles, com grafite preservado como alternativa visual.

## Cores do painel

| Função | Tema claro · texto sobre fundo | Contraste | Tema escuro · texto sobre fundo | Contraste |
| --- | --- | ---: | --- | ---: |
| Em curso | `#1249CC` sobre `#E8F0FF` | 6,43∶1 | `#90C0FF` sobre `#182F5A` | 7,01∶1 |
| Confirmado | `#00675E` sobre `#DCF5EF` | 5,92∶1 | `#75E3CF` sobre `#123837` | 8,29∶1 |
| Atenção | `#874A00` sobre `#FFF3D6` | 6,33∶1 | `#FFCF82` sobre `#443118` | 8,54∶1 |

Uma aprovação individual mantém o nome do revisor. Uma revisão pendente continua identificada por texto. Um pedido de correção e uma decisão humana têm mensagens próprias. No terminal, essas palavras sobrevivem ao modo sem cores e à cópia para um arquivo de texto.

## Referências para manutenção

- [Microsoft Design para ícones do Windows](https://learn.microsoft.com/en-us/windows/apps/design/iconography/app-icon-design) orienta a conferir a silhueta e simplificar os tamanhos menores.
- [Carbon Design System](https://www.carbondesignsystem.com/building-blocks/foundations/color/overview) organiza cores pela função que cumprem em cada tema.
- [W3C sobre uso de cor](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) e [contraste do texto](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) fundamentam a escolha de rótulos redundantes e a comparação dos pares de texto e fundo.
