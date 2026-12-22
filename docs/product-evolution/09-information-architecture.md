# 09. Arquitetura da informação

## Decisão

De três abas (Cifras, Repertórios, Afinador) para quatro:

| Aba             | Pergunta que responde                       | Conteúdo                                                     |
| --------------- | ------------------------------------------- | ------------------------------------------------------------ |
| **Início**      | O que eu estava fazendo?                    | Última música, próximo repertório, quatro atalhos, favoritas |
| **Biblioteca**  | Onde está aquela música?                    | Busca, filtros, etiquetas, adicionar                         |
| **Repertórios** | O que vou tocar?                            | Próximos, anteriores, receber                                |
| **Praticar**    | O que vou estudar com o instrumento na mão? | Retomar treino, afinador, metrônomo, acordes, semana         |

**Configurações** não é aba: uso raro, fica no Início.

## Alternativas avaliadas

| Opção                                   | A favor                     | Contra                                                          |
| --------------------------------------- | --------------------------- | --------------------------------------------------------------- |
| Manter três abas                        | Nenhum reaprendizado        | Metrônomo, acordes e treino não têm lugar. Sem retomada         |
| Seis abas, uma por área                 | Tudo visível                | Passa do limite confortável no celular. Áreas raras pesam igual |
| Aba "Ferramentas" separada de "Treino"  | Nomes literais              | Duas abas para quem está com o instrumento na mão               |
| **Quatro abas, "Praticar" une as duas** | Organiza por momento de uso | Afinador perde a aba própria                                    |

**A perda do afinador.** De outra aba, passa de um para dois toques. Em troca, fica no Início (um toque), dentro da cifra e pode ganhar atalho no ícone do app. O nome "Praticar" e essa troca são os dois pontos a observar no teste com pessoas (**H**).

## Agrupado ou contextual?

Os dois. A ferramenta mora em Praticar e **aparece com contexto** onde é necessária:

| Onde            | Ferramenta | Contexto que já vai junto       |
| --------------- | ---------- | ------------------------------- |
| Cifra           | Afinador   | Afinação da música              |
| Cifra           | Metrônomo  | BPM e compasso                  |
| Toque no acorde | Dicionário | Acorde e instrumento            |
| Fita            | Treino     | Trecho selecionado              |
| Repertório      | Checagem   | Pedal, bateria, músicas sem tom |

## Mapa de navegação

```mermaid
flowchart TB
  subgraph Abas
    I[Início]
    B[Biblioteca]
    R[Repertórios]
    P[Praticar]
  end
  I --> C[Cifra]
  I --> PA[Palco]
  I --> AJ[Ajustes]
  I --> N[Nova cifra]
  B --> C
  B --> N
  N --> C
  C --> D[Detalhes da música]
  C --> PA
  C --> T[Treino]
  C -. contexto .-> AF[Afinador]
  C -. contexto .-> ME[Metrônomo]
  C -. folha .-> AC[Acordes]
  R --> RD[Detalhe do repertório]
  RD --> PA
  R -. folha .-> NR[Novo ou repetir]
  P --> T --> RS[Resultado] --> T
  P --> AF
  P --> ME
  P --> AC
  AJ --> BK[Cópia de segurança]
  AJ --> CAL[Calibrar latência]
  AJ --> PE[Pedal]
```

## Rotas

| Hoje                         | Proposta                                  | Compatibilidade                 |
| ---------------------------- | ----------------------------------------- | ------------------------------- |
| `(tabs)/index` (Cifras)      | `(tabs)/index` (Início)                   | Lista vai para `(tabs)/library` |
| `(tabs)/repertoires`         | igual                                     |                                 |
| `(tabs)/tuner`               | `(tabs)/practice` e `/tools/tuner`        | `/tuner` redireciona            |
| `song/[id]`                  | igual, com `song/[id]/details`            |                                 |
| Leitura oculta na mesma tela | `stage/[repertoireId]`, `stage/song/[id]` |                                 |
| `repertoire/entry`           | Folha na linha                            | Rota sai depois de uma versão   |
| Aprender dentro da cifra     | `practice/[songId]`, `practice/result`    |                                 |

## Barra da cifra conforme a situação

| Situação      | Barra                                         |
| ------------- | --------------------------------------------- |
| Parada        | Tom, Capo, Treinar, Mais, **Rolar**           |
| Rolando       | Mais lento, %, Mais rápido, **Pausar**        |
| Acorde tocado | Diagrama, outra posição, fechar               |
| Palco         | Tom, Capo, Mais, **Rolar** e a próxima música |
| Palco travado | Nada responde ao toque. O pedal funciona      |

![Wireframes](assets/wireframes/wireframes.svg)

## Tablet

A partir de 900 dp as abas viram trilho lateral, Início e Importar usam duas áreas, e a cifra abre em duas colunas que **viram página**. Rolar duas colunas obrigaria a voltar ao topo no meio da música. Com alvo no Android 17, o sistema ignora travas de orientação em telas a partir de 600 dp [42], então paisagem precisa funcionar de qualquer forma.
