# 06. Design system

Evolução dos arquivos `src/theme/colors.ts` e `tokens.ts`, sem trocar a estrutura. Direção **A. Fita**.

## Princípios

1. **Âmbar é música.** Só acorde, tom e pulso do metrônomo (mais a estrela de favorito). Ação principal usa marfim sobre escuro.
2. **A cifra vem primeiro.** Nada entre o título e a primeira nota.
3. **Linha antes de cartão.** Listas usam divisória. Superfície só para agrupar algo diferente do resto.
4. **Cor nunca sozinha.** Seção tem nome, afinação tem texto, estado tem forma.
5. **Frase simples.** Sem subtítulo decorativo e sem rótulo em maiúsculas sobre título.

## Cores semânticas

| Token             | Escuro                | Claro                 | Uso                                     | Hoje                |
| ----------------- | --------------------- | --------------------- | --------------------------------------- | ------------------- |
| `background`      | `#0F1115`             | `#FBFCFD`             | Fundo                                   | igual / creme       |
| `surface`         | `#171A21`             | `#EEF1F4`             | Folhas, campo                           | igual / branco      |
| `raised`          | `#232833`             | `#E0E5EA`             | Pressionado                             | `surfaceAlt`        |
| `line`            | `#2B303B`             | `#D3D9E0`             | Divisória, só decorativa                | `border`            |
| `control` (novo)  | `#727A8A`             | `#6D7684`             | Contorno de controle, 3:1 ou mais       | usa `border`, 1,4:1 |
| `text`            | `#F3F1EC`             | `#14161A`             | Texto                                   | igual / `#1C1B19`   |
| `textMuted`       | `#A3A9B6`             | `#535B67`             | Texto secundário (absorve `textSubtle`) | igual / marrom      |
| `chord`           | `#F2B544`             | `#8A4A00`             | Acorde e tom                            | igual / `#B4490A`   |
| `tape` (novo)     | `#F3F1EC`             | `#14161A`             | Ação principal, refrão                  | ação usa `accent`   |
| `tapeSoft` (novo) | `#3A4150`             | `#D3D9E0`             | Verso                                   |                     |
| `bridge` (novo)   | `#7DB8FF`             | `#1D5FB4`             | Ponte                                   |                     |
| `success`         | `#3DD68C`             | `#0C7A42`             | Afinado                                 | igual / `#1E9E5A`   |
| `flat` / `sharp`  | `#7DB8FF` / `#FF8A6B` | `#1D5FB4` / `#B83A1B` | Baixo e alto                            | próximos            |
| `danger`          | `#FF7B7B`             | `#B3261E`             | Excluir, erro                           | próximos            |

**Tema `stage` (novo):** fundo `#000000`, texto `#FFFFFF`, acorde `#FFC94D`.

### Contraste calculado (WCAG 2)

| Par                     | Escuro | Claro | Palco  | Mínimo |
| ----------------------- | ------ | ----- | ------ | ------ |
| Texto / fundo           | 16,7   | 17,6  | 21,0   | 4,5    |
| Secundário / superfície | 7,4    | 6,1   | 10,7 * | 4,5    |
| Acorde / fundo          | 10,3   | 6,7   | 13,7   | 4,5    |
| Controle / fundo        | 4,4    | 4,5   |        | 3      |
| Sucesso / fundo         | 10,1   | 5,3   |        | 4,5    |
| Texto da ponte          | 8,7    | 6,3   |        | 4,5    |

\* sobre o fundo preto.

## Tipografia

| Papel                       | Fonte                              | Tamanho/linha | Motivo                                                               |
| --------------------------- | ---------------------------------- | ------------- | -------------------------------------------------------------------- |
| Título, acorde, tom, número | Barlow Condensed 600/700           | 22 a 44       | Estreita: `C#m7(b5)` ocupa menos espaço que a letra, o que ataca A11 |
| Letra da cifra, interface   | Atkinson Hyperlegible Next 400/700 | 14 a 20       | Feita para baixa visão: distingue I, l, 1, O e 0                     |
| Texto bruto da cifra        | Monoespaçada do sistema            | 15            | Mantém o alinhamento por colunas                                     |

Ambas são OFL 1.1 (uso comercial permitido, com a licença incluída). Os quatro arquivos estáticos em TTF devem somar algumas centenas de KB (**H**, medir). Usar arquivos estáticos com `expo-font`: fontes variáveis têm suporte desigual no Android (**H**).

Texto respeita o tamanho do sistema. A cifra tem controle próprio, de 14 a 40, e gesto de pinça.

## Espaço, forma e toque

- `spacing` e a grade atual ficam (2, 4, 8, 12, 16, 24, 32, 48).
- `radius`: fita e mapa **0**, controle **10**, folha inferior **18** no topo. Saem 28 e a pílula.
- Sem sombra. Profundidade vem de `surface`.
- Toque mínimo **48 dp**. No palco, 60.

## Componentes: do token ao código existente

| Componente existente                         | Mudança                                                          |
| -------------------------------------------- | ---------------------------------------------------------------- |
| `AppText`                                    | Novas variantes `chord`, `number`. Remover `label` em maiúsculas |
| `Button`                                     | `primary` passa a `tape`. `secondary` ganha contorno `control`   |
| `Chip`                                       | Altura 48, raio 10, selecionado em `tape`                        |
| `SegmentedControl`                           | Altura 48                                                        |
| `Fab`                                        | Sai. A ação vira "+" no topo e atalho no Início                  |
| `ScreenHeader`                               | Só título e ações. Saem sobretítulo e subtítulo                  |
| `KeyPicker`                                  | Grade 6×2 única para editar, transpor e repertório               |
| `KeyBadge`                                   | Tom sem caixa, em `chord`, à esquerda da linha                   |
| `SongListItem`, `EntryRow`, `RepertoireCard` | Linha com divisória. Alça de arrastar em `EntryRow`              |
| `ViewerToolbar`                              | Vira `ContextBar`                                                |
| `ChordSheetView`                             | Novo cálculo de espaço e etiquetas de seção                      |
| `ChordDiagram`                               | Cores por token. Número da casa sempre visível fora da pestana   |
| `TunerGauge`                                 | Vira a corda deslocada                                           |
| **Novos**                                    | `SongTape` (fita), `BottomSheet`, `BeatRow`, `UndoBar`           |

## Controles musicais

| Elemento     | Regra                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| **Fita**     | Largura de cada parte = número de linhas. Refrão claro, verso médio, ponte azul, intro e solo vazados  |
| **Acorde**   | Tocável, sempre. Abre diagrama, próxima posição e som (quando houver)                                  |
| **Afinação** | Corda abaixo da faixa = baixa, acima = alta. Texto "Aperte" ou "Solte". Verde e vibração a até 3 cents |
| **Pulso**    | Blocos iguais, bloco ativo em `chord`. Toque silencia o tempo                                          |
| **Medida**   | Valor com unidade e condição. Sem leitura aparece como "Sem leitura", nunca como zero                  |

## Estados

| Estado      | Tratamento                                                                  |
| ----------- | --------------------------------------------------------------------------- |
| Pressionado | Fundo `raised`, sem escala                                                  |
| Foco        | Contorno de 3 px em `chord` (teclado, pedal, TalkBack)                      |
| Desativado  | 45% de opacidade e motivo por perto quando não for óbvio                    |
| Carregando  | Só depois de 300 ms, no lugar do conteúdo                                   |
| Erro        | O que houve e o que fazer. Texto digitado nunca se perde                    |
| Excluído    | Barra "Desfazer" por 8 segundos e lixeira de 30 dias                        |
| Movimento   | Até 200 ms, só como resposta a uma ação. Desligado com redução de movimento |

## Exemplo de uso

```tsx
<SongTape sections={song.sections} current={index} onSelect={goTo} />
<AppText variant="chord">{chord}</AppText>
<Button variant="primary" label="Rolar" />
```
