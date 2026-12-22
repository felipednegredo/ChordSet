# 11. Roadmap

Sem dados de uso, RICE daria uma falsa precisão. A classificação é **qualitativa, de 1 a 5, e inteira hipótese (H)**. Esforço em semanas de uma pessoa. Fichas em [13](13-implementation-plan.md).

## Prioridades

Colunas: **I** impacto, **F** frequência, **G** gravidade, **D** diferencial, **Risco** de regressão, **Conf.** confiança na evidência.

### P0. Correções críticas

| ID  | Recomendação                                  | I   | F   | G   | D   | Esforço | Risco | Depende | Conf. |
| --- | --------------------------------------------- | --- | --- | --- | --- | ------- | ----- | ------- | ----- |
| R05 | CI em todo PR e versão incremental            | 3   | 5   | 4   | 1   | 0,3     | Baixo |         | Alta  |
| R02 | Parser que não perde conteúdo                 | 5   | 4   | 5   | 3   | 1       | Médio |         | Alta  |
| R03 | Grafia certa de bemóis e sustenidos           | 4   | 5   | 4   | 2   | 0,5     | Médio |         | Alta  |
| R01 | Cópia de segurança, lixeira, migration segura | 5   | 2   | 5   | 2   | 2       | Médio |         | Alta  |
| R04 | Importação que respeita bloqueios             | 3   | 3   | 5   | 1   | 1       | Baixo | Decisão | Alta  |
| R06 | Cifra visível em qualquer orientação          | 5   | 5   | 4   | 2   | 1       | Baixo |         | Alta  |

### P1. Melhorias essenciais

| ID  | Recomendação                       | I   | F   | G   | D   | Esforço | Risco | Depende       | Conf. |
| --- | ---------------------------------- | --- | --- | --- | --- | ------- | ----- | ------------- | ----- |
| R14 | Design system v2                   | 3   | 5   | 2   | 3   | 1,5     | Médio |               | Média |
| R16 | Testes de tela, banco e fluxo      | 3   | 5   | 3   | 1   | 1,5     | Baixo | R05           | Alta  |
| R07 | Cifra com fita e barra contextual  | 5   | 5   | 3   | 5   | 3       | Alto  | R02, R06, R14 | Média |
| R08 | Modo palco e pedal                 | 5   | 3   | 4   | 4   | 3       | Médio | R07           | Média |
| R11 | Repertório ágil                    | 5   | 3   | 3   | 3   | 1,5     | Médio | R14           | Alta  |
| R12 | Colar, revisar, salvar. ChordPro   | 5   | 3   | 3   | 3   | 2       | Médio | R02           | Alta  |
| R09 | Início e quatro abas               | 4   | 5   | 2   | 2   | 1,5     | Médio | R14           | Média |
| R10 | Biblioteca que encontra            | 4   | 4   | 2   | 2   | 2       | Baixo | R09           | Média |
| R13 | Metrônomo com som                  | 4   | 3   | 3   | 1   | 1,5     | Baixo |               | Alta  |
| R17 | Diagramas ergonômicos e dicionário | 4   | 4   | 3   | 2   | 1,5     | Médio |               | Alta  |
| R15 | Acessibilidade                     | 4   | 3   | 4   | 3   | 1       | Baixo | R14           | Alta  |

### P2. Diferenciação

| ID  | Recomendação                            | I   | F   | G   | D   | Esforço | Risco | Depende  | Conf. |
| --- | --------------------------------------- | --- | --- | --- | --- | ------- | ----- | -------- | ----- |
| R19 | Motor de áudio único e calibração       | 4   | 3   | 3   | 3   | 2       | Alto  | R13      | Média |
| R18 | Novo reconhecedor e resultado honesto   | 5   | 3   | 4   | 5   | 3       | Médio | R19      | Média |
| R20 | Treino com histórico, loop e progressão | 4   | 3   | 2   | 5   | 3       | Médio | R07, R18 | Média |
| R21 | Perfil musical e versões                | 3   | 2   | 1   | 3   | 1,5     | Baixo | R10      | Baixa |
| R22 | Pacote, QR e PDF                        | 4   | 2   | 3   | 4   | 2       | Médio | R01      | Média |
| R23 | Graus e Nashville                       | 3   | 2   | 1   | 3   | 0,5     | Baixo | R03      | Média |
| R24 | Tablet em duas páginas                  | 4   | 2   | 3   | 3   | 1,5     | Médio | R07      | Alta  |
| R25 | Anotações                               | 4   | 2   | 2   | 3   | 1,5     | Baixo | R07      | Média |
| R26 | Equipe de louvor por arquivo            | 4   | 2   | 2   | 4   | 2       | Médio | R11, R22 | Baixa |
| R28 | Revisão de OCR com dúvidas marcadas     | 3   | 2   | 2   | 3   | 2       | Baixo | R12      | Baixa |

### P3. Experimental

| ID  | Recomendação                                    | Esforço | Condição para começar                    |
| --- | ----------------------------------------------- | ------- | ---------------------------------------- |
| R27 | Tocar junto em rede local. Sincronização depois | 5       | Três equipes reais usando o pacote (R22) |
|     | Acompanhamento sintetizado (O14)                | 4       | R19 estável                              |
|     | Transcrição polifônica                          | 3       | Custo no APK e no celular medido         |
|     | Escalas, treino auditivo, looper                | 2 a 4   | Uso frequente de Praticar                |

## Rápidas e valiosas

Até dois dias cada, sem dependência:

1. `pull_request` na CI e fechamento do PR 12 (R05).
2. Botão "Aprender" sai do topo da cifra (R06).
3. Faixa única de controles em celular deitado (R06).
4. Desligar "Converter para ChordPro" quando houver perda, até a correção do parser (R02).
5. Bemóis conforme o tom (R03).
6. Alvos de 48 dp e verde legível no tema claro (R15).
7. Filtrar o repertório ignorando acentos e sem limite de oito (R11).
8. README fiel ao app (R05).

## Doze meses

Uma pessoa em tempo integral. As semanas somam **6 (P0)**, **20 (P1)** e **19 (P2)**. O restante é teste, correção e validação. Com meio período, dobrar os prazos.

```mermaid
gantt
  dateFormat YYYY-MM-DD
  axisFormat %b
  section Confiar
  P0, seis correções            :2027-01-04, 7w
  section Tocar
  Design, testes, cifra e palco :2027-02-22, 12w
  section Organizar
  Repertório, importação, Início, biblioteca, metrônomo :2027-05-17, 12w
  section Estudar
  Áudio, reconhecedor, treino   :2027-08-09, 11w
  section Compartilhar
  Pacote, equipe, tablet, anotações :2027-10-25, 9w
```

| Marco                  | O que a pessoa percebe                               | Critério para seguir                                              |
| ---------------------- | ---------------------------------------------------- | ----------------------------------------------------------------- |
| **Confiar** (fev)      | Nada se perde, a cifra aparece, os tons estão certos | Zero perda no teste de ida e volta. Restauração em outro aparelho |
| **Tocar** (mai)        | Um culto ou show inteiro sem tocar na tela           | Três apresentações reais com pedal                                |
| **Organizar** (ago)    | Repertório da semana em menos de cinco minutos       | Teste com cinco pessoas                                           |
| **Estudar** (out)      | O app diz qual troca treinar, e acerta               | 85% de aceite certo e até 5% indevido em gravações reais          |
| **Compartilhar** (dez) | A equipe inteira com a mesma versão                  | Duas equipes por um mês                                           |

## Visão para dezembro de 2027

> No domingo o líder repete o repertório do mês passado, troca dois tons e envia um arquivo. Durante a semana, cada um abre, vê as três trocas novas e treina no próprio ritmo. No culto, celular ou tablet na estante, pé no pedal, a fita mostra onde a música está. Sem internet, sem anúncio, sem conta.
