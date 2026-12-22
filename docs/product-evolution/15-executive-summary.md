# 15. Resumo executivo

**O ChordSet tem um motor musical bom dentro de uma experiência ainda incompleta.** Antes de crescer, precisa parar de perder conteúdo, mostrar a cifra e proteger os dados. Depois disso, tem espaço real em uma combinação que os concorrentes pesquisados não mostram: trazer a cifra, estudar o trecho difícil e tocar no palco, tudo sem internet.

![Cifra atual e proposta](assets/screenshots/comparacoes/cifra-celular.png)

## 1. Onde está

Versão 1.0.0, Android primeiro, 27 commits desde setembro. Biblioteca, transposição, repertórios e afinador funcionam. Treino e modo palco são parciais. Verificação automática toda verde (221 testes), mas só de lógica. O build de release compila e o app abre em emulador Android 11, onde apareceu um defeito novo: trocar o tema com o app aberto esconde os botões do topo. **Não foi testado em aparelho real.**

## 2. Pontos fortes

- Offline de verdade, sem conta e sem anúncio.
- Tom e capo por repertório sem tocar na biblioteca.
- Afinador preciso no teste sintético: erro mediano abaixo de 1 cent.
- Código organizado, com a lógica musical separada das telas.
- Cavaquinho, ukulele e modo canhoto.

## 3. O que corrigir primeiro

| Problema                                                                | Ação |
| ----------------------------------------------------------------------- | ---- |
| Converter para ChordPro apaga repetições, barras e comentários          | R02  |
| Sem cópia de segurança. Excluir remove a música de todos os repertórios | R01  |
| Transpor mostra A# onde o músico espera Bb                              | R03  |
| Importação por site contorna bloqueio, contra a regra do projeto        | R04  |
| Celular deitado não mostra nenhuma linha de letra                       | R06  |
| PRs entram sem verificação automática                                   | R05  |

No treino, o reconhecedor aceita só **13% a 58%** dos acordes certos no teste sintético. O protótipo com janela maior chegou a **89% a 94%**. Falta confirmar com violão real (R18).

## 4. O que falta

Backup, pedal, navegação por seção, metrônomo com som, busca na letra, dicionário de acordes, anotações, arquivos ChordPro e PDF, histórico de estudo, layout de tablet.

## 5. Identidade

**Fita.** Cada seção é um pedaço de fita de palco e a música vira um mapa tocável, o mesmo na lista, na cifra, no palco e no treino. Âmbar passa a significar só acorde e tom. [Ver as três direções](assets/prototipos/direcoes.html).

## 6. Simplificar

| Tarefa                             | Hoje         | Proposta |
| ---------------------------------- | ------------ | -------- |
| Tocar o próximo repertório         | 3 toques     | 1        |
| Ir ao refrão                       | rolar à mão  | 1        |
| Mudar o tom de uma música da lista | 5 toques     | 2        |
| Ver um acorde                      | 2 e procurar | 1        |

## 7. Tecnologia

**Manter:** Expo 57, SQLite, YIN no afinador, ML Kit, parser próprio. **Evoluir:** uma captura de áudio única, croma com janela longa, parser que preserva tudo. **Evitar por ora:** servidor, conta, IA externa e reescrita.

## 8. O que torna competitivo

1. Modo palco com pedal, para Android e em português.
2. Treino da **própria** cifra, que aponta a troca mais lenta.
3. Repertório que gera a lista do que estudar.
4. Dados na mão da pessoa, em formato aberto.

São [16 oportunidades](07-feature-opportunities.md) avaliadas.

## 9. Em doze meses

O líder repete o repertório do mês passado, troca dois tons e envia um arquivo. A equipe treina só as trocas novas. No domingo, tocam com o pé no pedal e a fita mostrando onde estão.

## 10. Sequência

| Etapa                        | Entrega                                               | Esforço (H) |
| ---------------------------- | ----------------------------------------------------- | ----------- |
| **Confiar** (jan a fev)      | P0                                                    | 6 semanas   |
| **Tocar** (fev a mai)        | Design, cifra com fita, palco                         | 12 semanas  |
| **Organizar** (mai a ago)    | Repertório, importação, Início, biblioteca, metrônomo | 12 semanas  |
| **Estudar** (ago a out)      | Áudio único, reconhecedor, histórico                  | 11 semanas  |
| **Compartilhar** (out a dez) | Pacote, equipe, tablet, anotações                     | 9 semanas   |

## O que preciso de você

1. Aprovar o P0.
2. Decidir sobre a importação por site (R04).
3. Escolher a direção visual.

Detalhes em [13](13-implementation-plan.md). Protótipo em [assets/prototipos/index.html](assets/prototipos/index.html).
