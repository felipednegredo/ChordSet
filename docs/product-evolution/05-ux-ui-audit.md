# 05. Auditoria de UX e UI

Telas capturadas do app real em 360×640, 390×844, 844×390 e 1280×800 (`assets/screenshots/atual/`).

## Diagnóstico geral

| Critério       | Avaliação                                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| Hierarquia     | **Fraca.** Âmbar marca acorde, seção, etiqueta, botão e filtro. Se tudo é destaque, o acorde deixa de ser       |
| Espaço         | **Fraco na cifra.** Título, etiqueta de tom e botão vêm antes da primeira nota                                  |
| Tipografia     | Correta, genérica. Acorde largo na mesma fonte da letra causa os buracos de A11                                 |
| Texto          | Subtítulos repetem o óbvio ("Suas músicas, prontas para tocar."). Rótulos em maiúsculas sobre cada título       |
| Contraste      | **Bom no texto**, exceto o verde no tema claro (3,45:1). Bordas de controle ficam em 1,3 a 1,4:1, abaixo de 3:1 |
| Toque          | Bom, exceto chips (40) e segmentado (44)                                                                        |
| Tablet         | **Fraco.** Coluna central com metade da tela vazia                                                              |
| Tema claro     | Consistente, mas creme com laranja queimado o distancia do escuro e é um visual muito comum                     |
| Estados vazios | Bons: explicam e oferecem ação                                                                                  |
| Coerência      | Boa nos componentes. "Aprender" e a lista de repertórios usam estilos soltos, fora dos tokens                   |

## Por tela

| Tela              | Problema                                                                                          | Mudança proposta                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Biblioteca        | Ícone de nota idêntico em todas as linhas não informa nada. Tom em caixa cinza, longe do olhar    | Tom grande à esquerda. A fita mostra a forma da música            |
| Cifra             | A10 e A11. "Aprender" é o elemento mais forte da tela. Seis botões iguais. Tom aparece duas vezes | Uma linha de topo, cifra logo abaixo, mapa de seções, cinco ações |
| Exibir            | Mistura modo de leitura, conteúdo e instrumento                                                   | Folha única: tamanho, o que mostrar, como escrever                |
| Ler sem controles | "Mostrar controles" ocupa uma barra fixa. Um toque sem querer traz tudo de volta                  | Modo palco com trava                                              |
| Nova cifra        | A cifra fica no fim, depois de dois seletores de 12 tons                                          | Colar primeiro. O app preenche e a pessoa confere                 |
| Repertório        | "Compartilhar" pesa tanto quanto a lista. Tom exige outra tela. Título cortado ao organizar       | Tom na linha, alça de arrastar, ações no topo                     |
| Novo repertório   | "Prepare sua próxima apresentação" aparece também ao editar. Lista mostra só oito músicas         | Nome, data, músicas. Opção de copiar um anterior                  |
| Aprender          | Sem barra de topo padrão. Link de ajuda compete com a tarefa                                      | Trecho escolhido na fita, objetivo e andamento em uma tela        |
| Afinador          | Três leituras numéricas antes de qualquer som. Mostrador pequeno                                  | Nota enorme, corda que se desloca, instrução "aperte" ou "solte"  |
| Ajustes           | Sem dados do usuário                                                                              | Cópia de segurança visível, com a data da última                  |

## Atual e proposta

![Cifra](assets/screenshots/comparacoes/cifra-celular.png)
![Biblioteca](assets/screenshots/comparacoes/biblioteca.png)
![Nova cifra](assets/screenshots/comparacoes/nova-cifra.png)
![Repertório](assets/screenshots/comparacoes/repertorio.png)
![Leitura sem controles e modo palco](assets/screenshots/comparacoes/palco.png)
![Afinador](assets/screenshots/comparacoes/afinador.png)
![Tablet](assets/screenshots/comparacoes/cifra-tablet.png)

## Três direções visuais

Todas em [direcoes.html](assets/prototipos/direcoes.html), com as mesmas quatro telas.

### A. Fita (recomendada)

![Direção A](assets/screenshots/direcoes/direcao-a.png)

Vem da fita que marca o chão do palco. Cada seção é um pedaço de fita e a música vira um **mapa proporcional**, que identifica a música na lista, navega na cifra, orienta no palco e escolhe o trecho no treino. Âmbar fica exclusivo de acorde e tom.

### B. Caderno

![Direção B](assets/screenshots/direcoes/direcao-b.png)

Margem para seções, caneta azul para acordes, vermelha para anotações. Ótima de dia e para estudar. Perde a cor já associada ao app e a margem custa 44 px no celular.

### C. Painel

![Direção C](assets/screenshots/direcoes/direcao-c.png)

Tom, capo e BPM sempre à vista, com chaves grandes. Forte no palco, mas ocupa mais de um terço da tela com controles.

### Escolha

| Critério (1 a 5, julgamento da equipe) | A   | B   | C   |
| -------------------------------------- | --- | --- | --- |
| Leitura no palco                       | 5   | 3   | 4   |
| Espaço para a cifra                    | 4   | 4   | 2   |
| Reconhecível                           | 5   | 4   | 4   |
| Continuidade com o app atual           | 5   | 2   | 3   |
| Esforço no código existente            | 4   | 3   | 2   |
| **Total**                              | 23  | 16  | 15  |

Vale trazer da B a **cor própria para anotações** e da C os **botões altos no palco**.

## Validação do protótipo

Capturado em 360×640, 412×915, 844×390, 1280×800 e 800×1280. Sem erro de script, sem rolagem lateral indevida e com alvos de pelo menos 44 px fora do texto da cifra (padrão 48). Os acordes dentro da letra têm área de toque ampliada, mas acordes vizinhos podem ficar próximos. Isso precisa de teste com dedos reais.
