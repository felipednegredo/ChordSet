# 01. Auditoria do estado atual

> **Situação:** este é o retrato de antes do P0. Os achados ligados a R01 a R06 foram tratados; o que foi conferido e o que falta está no [plano](13-implementation-plan.md).

## Repositório

- **Código mais atual:** `claude/chordset-musicians-app-27b9dh` (branch padrão), commit `5d311c1`, 03/12/2026. São 27 commits desde 23/09/2026. **E**
- **PR aberto:** o [PR 12](https://github.com/felipednegredo/ChordSet/pull/12) repete quase tudo do [PR 13](https://github.com/felipednegredo/ChordSet/pull/13), já incorporado. Precisa ser comparado e encerrado. **E**
- Sem releases, tags ou issues. **E**

## Verificações executadas

| Verificação                | Resultado                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------- |
| `tsc --noEmit`             | Sem erros                                                                             |
| `eslint --max-warnings=0`  | Sem avisos                                                                            |
| `prettier --check .`       | Sem diferenças                                                                        |
| `jest --ci`                | 18 suítes, 221 testes, todos passam                                                   |
| App via `react-native-web` | Fluxos principais percorridos, sem erro de página                                     |
| Build de release (x86_64)  | Compila. APK de 63,7 MB, assinado com a chave de debug                                |
| App em emulador Android 11 | Biblioteca, cifra, tom, afinador (sem áudio), repertórios e ajustes abrem, sem travar |

## Retrato por área

| Área                  | Estado                     | Observação                                                                                      |
| --------------------- | -------------------------- | ----------------------------------------------------------------------------------------------- |
| Biblioteca            | Funciona                   | Busca só título e artista. Sem histórico, etiquetas ou seleção múltipla                         |
| Edição de cifra       | Funciona, com problemas    | Conversão perde conteúdo (A1)                                                                   |
| Parser ChordPro       | Funciona, com problemas    | A1, A2, A3                                                                                      |
| Transposição e capo   | Funciona, com problemas    | Som certo, grafia às vezes errada (A4)                                                          |
| Diagramas             | Funciona, com problemas    | Violão, ukulele, cavaquinho e canhoto. Primeira posição às vezes incomum (A5)                   |
| Simplificar acordes   | Funciona                   |                                                                                                 |
| Rolagem automática    | Funciona                   | Dez velocidades globais. Não usa BPM nem duração                                                |
| Levadas e ritmo       | Funciona                   | Grade visual e correção pelo microfone. **Microfone não testado aqui**                          |
| Repertórios           | Funciona                   | Tom e capo próprios. Reordenação só por setas                                                   |
| Compartilhar          | Parcial                    | Mensagem com JSON que a outra pessoa copia e cola                                               |
| Importar por URL      | Implementado, com problema | Contorna bloqueio de site (A6). **Não testado aqui**                                            |
| Importar por foto     | Implementado               | Só Android, ML Kit embutido, várias páginas e colunas. **Não testado aqui**                     |
| Afinador              | Funciona no teste offline  | Cinco instrumentos e afinações alternativas. Sem afinação própria                               |
| Aprender              | Parcial                    | Três modos. Reconhecimento de acorde falha muito no teste sintético (A8). Resultado não é salvo |
| Modo palco            | Parcial                    | Só oculta controles                                                                             |
| Metrônomo             | Parcial                    | Só visual, dentro do treino. Não há reprodução de áudio no app                                  |
| Backup                | Ausente                    |                                                                                                 |
| Dicionário de acordes | Ausente                    | O motor de diagramas já existe                                                                  |
| Exportar ChordPro/PDF | Ausente                    | `toChordPro` existe sem tela                                                                    |
| Pedal, anotações      | Ausente                    |                                                                                                 |

**Documentação desatualizada (E):** o `README.md` lista diagramas como próximo passo, embora existam. Cita `guitar.ts`, que não existe. Não menciona importação por foto nem "Aprender". **Duplicação:** três pipelines de microfone separados (`useTuner.ts`, `useRhythmPractice.ts`, `Performance.tsx`).

## Problemas encontrados

Gravidade: **alta** = perda de dados, erro musical ou risco de publicação. Recomendações em [13](13-implementation-plan.md).

### A1. Converter para ChordPro apaga conteúdo. Alta, E

`[Intro] G D | Em C (2x)` vira `[G] [D] [Em] [C]`: some a repetição, a barra e os comentários com `#`. O botão "Converter para ChordPro" grava essa perda.
Arquivos: `src/features/chords/parser.ts` (`parseChordLine`), `src/features/songs/components/SongForm.tsx`. Evidência: `evidencias/probe.txt`. → R02

### A2. Refrão colado não é tratado como refrão. Média, E

`[Refrão]` vira rótulo comum. O destaque de `ChordSheetView.tsx` só aparece com `{soc}`. → R02

### A3. Formatos comuns não reconhecidos. Média, E

`{start_of_chorus label="..."}` aparece como letra. `||: G D :||`, `(G D)` e `G|D|Em` não viram acordes. Uma linha de letra só com "E" ou "A" vira acorde. → R02

### A4. Grafia enarmônica. Alta para quem lê, E

De G para C, o acorde de fá com sétima abaixada sai **A#** em vez de **Bb**. O controle de tom passa por D#, G# e A#, enquanto o seletor usa Eb, Ab e Bb. Arquivos: `transpose.ts`, `notes.ts`, `keys.ts`. → R03

### A5. Primeira posição pouco idiomática. Média, E

| Acorde | App mostra    | Usual         |
| ------ | ------------- | ------------- |
| Ab     | `4 3 1 1 1 4` | `4 6 6 5 4 4` |
| Cm     | `x 3 1 0 1 3` | `x 3 5 5 4 3` |
| Gm     | `3 1 0 0 3 3` | `3 5 5 3 3 3` |
| C#7    | `x 4 3 1 0 1` | `x 4 6 4 6 4` |

As notas estão certas, a ergonomia não. Os acordes abertos comuns estão corretos. Arquivo: `diagrams.ts`. Evidência: `evidencias/shapes.txt`. → R17

### A6. Importação contorna bloqueio de acesso. Alta, E

`webImport.ts` se identifica como navegador comum. Se o site recusa (HTTP 403), `usePageLoader.tsx` abre a página em um WebView oculto para passar pela proteção. Isso **contraria a regra deste projeto** de não contornar bloqueios e traz risco de política de loja e direito autoral. → R04, **exige decisão sua**

### A7. Os dados não têm proteção. Alta, E

Não há backup nem exportação. Excluir uma música a remove de todos os repertórios, sem desfazer. Se uma migration falhar, a pessoa vê uma tela de erro sem saída para os dados. A importação de repertório não usa uma transação única. Arquivos: `songRepository.ts`, `migrate.ts`, `sharing.ts`. → R01

### A8. Reconhecimento de acordes rejeita execuções corretas. Alta no treino, E (sintético)

Aceita de 13% a 58% dos acordes certos, conforme a velocidade da batida. A janela de 95 ms não separa notas graves. Um protótipo com 341 ms aceitou de 89% a 94%. Detalhes em [08](08-musical-audio-research.md). → R18

### A9. Nota única mistura medidas diferentes. Média, E

`LearnPanel.tsx` faz a média de afinação, tempo, clareza e sustentação em "/100". A latência é 0 ms em `Performance.tsx` e 40 ms fixos em `useRhythmPractice.ts`. → R18, R19

### A10. A cifra demora a aparecer. Alta, E

Em 360×640, a primeira seção começa a 285 px do topo e a barra a 576 px: cerca de metade da tela é cabeçalho. Em celular deitado (844×390), **nenhuma linha de letra aparece**.

![Celular deitado: atual e proposta](assets/screenshots/comparacoes/cifra-paisagem.png)

Confirmado no Android: deitado, a tela mostra título, botão e barra, sem letra ([captura](assets/screenshots/android/cifra-paisagem.png)).

Arquivo: `SongViewerScreen.tsx`. → R06

### A11. Acordes largos abrem buracos na letra. Média, E

"Me ensinou" sob `Am7(11)`. Trechos quebrados sem acorde ainda reservam a altura do acorde. Colunas do ChordPro ficam lado a lado mesmo em 360 px. Arquivo: `ChordSheetView.tsx`. → R06, R07

### A12. A CI não protege o que é incorporado. Alta, E

O gatilho `push` do workflow observa `main`, que não existe no remoto, e não há gatilho `pull_request`. O `versionCode` fica em 1 no APK via Gradle. Sem os segredos de assinatura, o release usa a chave de debug. Não há registro de AAB gerado com sucesso. Arquivos: `.github/workflows/`, `app.json`. → R05

### A13. Inconsistências menores. Baixa, E

- `RepertoireForm.tsx`: a busca ignora acentos de outro jeito que a biblioteca e mostra só oito músicas.
- `sharing.ts` aceita capo 12, enquanto o máximo é 11 (depois é limitado).
- Chips têm 40 px e o controle segmentado 44 px, abaixo dos 48 dp recomendados. → R15
- Nenhum uso de `AccessibilityInfo`, redução de movimento ou `useWindowDimensions`. → R15, R24

### A14. Trocar o tema com o app aberto esconde os botões do topo. Alta, E

Visto no emulador Android 11. Em Ajustes, ao escolher "Escuro", o conteúdo muda e o cabeçalho continua claro. Os ícones favoritar, adicionar ao repertório e editar ficam claros sobre fundo claro, quase invisíveis. Acontece também quando o sistema troca de tema. Reiniciar o app corrige.

![Depois da troca (esquerda) e depois de reiniciar (direita)](assets/screenshots/android/cabecalho-apos-trocar-tema.png)

Arquivo: `app/_layout.tsx` (`headerStyle` do `Stack`). Causa isolada: o `SQLiteProvider` do Expo ignora filhos novos, então as cores passadas de cima ficavam congeladas. Corrigido no P0. → R06

### A15. A cifra chega partida ao leitor de tela. Alta para quem usa TalkBack, E

A descrição que o Android recebe corta palavras no ponto do acorde: "Tudo, é, trans, Dm, posto, automati, G7(4), camente". Correção de dezembro de 2026: a área 0×0 dos botões da barra era limite da ferramenta de medição, que recorta tudo abaixo de 2072 px. As abas nativas aparecem igual. Falta conferir com TalkBack ligado. Arquivos: `ChordSheetView.tsx`, `ViewerToolbar.tsx`. → R06, R15

### A16. Teclas de pedal têm efeito imprevisível. Média, E

No emulador, com a cifra aberta: Page Down e seta direita não rolam a cifra. Seta para baixo rolou um trecho. Espaço acionou o item em foco e recolheu os controles. Testado com teclas simuladas, não com pedal real ([captura](assets/screenshots/android/teclas-de-pedal.png)). → R08

## Desempenho

| Medição                                     | Resultado      | Onde                                                |
| ------------------------------------------- | -------------- | --------------------------------------------------- |
| Interpretar 500 linhas / transpor           | 1 ms / 18 ms   | Node                                                |
| Interpretar 3.000 linhas / transpor         | 10 ms / 35 ms  | Node                                                |
| Buscar posições de um acorde (primeira vez) | 12 ms          | Node                                                |
| Uma análise YIN                             | 0,7 a 1,0 ms   | Node                                                |
| Artefato de APK (duas arquiteturas ARM)     | cerca de 48 MB | CI                                                  |
| Partida a frio                              | 5,4 a 6,5 s    | Emulador sem aceleração; não representa um aparelho |
| Memória, bateria, fluidez                   | **Não medido** | Android                                             |

O texto não é o gargalo. A lista recarrega a biblioteca inteira ao ganhar foco e não usa `getItemLayout`, o que deve servir para centenas de músicas. Milhares precisam de medição (**H**).

## Pontos fortes a preservar

Lógica musical pura e testada, separada da interface. Repositórios que isolam o SQL. Tom e capo do repertório independentes da biblioteca. Offline de verdade. Afinador preciso no teste sintético (erro mediano abaixo de 1 cent entre E2 e E5). Diagramas de cavaquinho e modo canhoto.
