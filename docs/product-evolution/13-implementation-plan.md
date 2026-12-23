# 13. Plano de implementação

**P0 aprovado e implementado em dezembro de 2026. R14 e parte do R07 e do R08 implementados em seguida, a pedido. Depois, também a pedido: R17, R23, O5 e parte do R10 e do R11 ([capturas](assets/screenshots/p1/)). O restante do P1 em diante espera aprovação.** Cada ficha é um ou mais PRs pequenos, com `npm run validate` verde.

Caixa marcada = verificada, com o meio indicado. Caixa vazia no P0 = ainda falta conferir.

## Decisões pendentes

| #   | Decisão                                          | Recomendação                                                               |
| --- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| D1  | Aprovar o P0                                     | **Aprovado e feito**, nesta ordem                                          |
| D2  | Retirar a importação que contorna bloqueio (R04) | **Aprovado e feito**, com o P0                                             |
| D3  | Direção visual                                   | **Aprovado e feito** (R14 e fita do R07), sem o tema de palco              |
| D4  | Encerrar o PR 12                                 | Sim. Só a importação em transação única era exclusiva, e ela entrou no R01 |

## Regras de execução

1. Um tema por PR. Correção de lógica separada de mudança visual.
2. Migrations só aditivas, com teste sobre banco antigo.
3. Tela nova convive com a antiga atrás de uma opção até ser validada em aparelho.
4. Todo PR visual traz capturas em 360×640, 412×915 e 1280×800, nos dois temas.
5. Dependência nova só com a recomendação que a usa, licença conferida e tamanho do APK antes e depois.

## P0. Correções críticas

### R05. CI em todo PR e versão incremental

- **Por quê:** Hoje um PR quebrado pode entrar sem aviso, e dois APKs têm a mesma versão.
- **Evidência:** A12.
- **Arquivos:** `.github/workflows/`, `app.json`, `README.md`
- **Como:** Adicionar `pull_request` e a branch padrão real. Separar verificação (rápida) de APK. `versionCode` pelo número da execução. Falhar o release sem chave própria. Comparar e encerrar o PR 12. Atualizar o README.
- **Aceite:**
  - [ ] PR com erro de tipo fica vermelho em até 3 minutos
  - [ ] Dois APKs seguidos têm `versionCode` crescente
  - [ ] Release sem segredo falha com mensagem clara
  - [x] README lista só o que existe

### R02. Parser que não perde conteúdo

- **Por quê:** É a única falha que destrói o trabalho da pessoa sem avisar.
- **Evidência:** A1, A2, A3. `evidencias/probe.txt`.
- **Arquivos:** `src/features/chords/parser.ts`, `types.ts`, `sheet.ts`, `SongForm.tsx`, `ChordSheetView.tsx`
- **Como:** Guardar repetição, barras e itens desconhecidos como parte do modelo. Mapear `[Refrão]`, `[Ponte]`, `[Solo]`, `[Intro]` e equivalentes para o tipo de seção. Ler `label="..."`. Linha de uma letra só vira dúvida na revisão (**não feito**: fica para a revisão de importação do P1). Antes de converter, comparar texto de entrada e saída.
- **Aceite:**
  - [x] `[Intro] G D | Em C (2x)` mantém barra e repetição na ida e volta — teste automático e emulador
  - [x] `[Refrão]` colado aparece como refrão — teste automático
  - [x] 100 cifras: nenhuma perde texto — 100 cifras geradas por programa, não coletadas
  - [x] As 221 verificações atuais continuam passando — três expectativas mudaram de propósito: marcas mantidas e grafia de tons

### R03. Grafia certa de bemóis e sustenidos

- **Por quê:** Músico lê Bb, não A#, no tom de C ou F.
- **Evidência:** A4.
- **Arquivos:** `transpose.ts`, `notes.ts`, `keys.ts`, `harmony.ts`, `KeyPicker.tsx`, `ViewerToolbar.tsx`
- **Como:** Escolher a grafia pela armadura do tom de destino. Tabela para graus fora do tom (bVII, bIII, #IV). Uma única lista de tons para seletor e botões. Dados gravados não mudam: a grafia é decidida ao mostrar.
- **Aceite:**
  - [x] F em G transposto para C dá Bb — teste automático
  - [x] O controle nunca mostra D#, G# ou A# como tom maior — teste automático
  - [ ] Tabela de 24 tons revisada por músico: [tabela pronta para revisão](grafia-24-tons.md)

### R01. Cópia de segurança, lixeira e migration segura

- **Por quê:** Perder a biblioteca é o pior evento possível em um app sem conta.
- **Evidência:** A7.
- **Arquivos:** `src/database/migrate.ts`, `migrations.ts` (v4), `songRepository.ts`, `repertoireRepository.ts`, `SettingsScreen.tsx`, nova `src/features/backup/`
- **Como:** Exportar e restaurar `.chordset` com prévia. Lixeira de 30 dias e "Desfazer". Cópia do banco antes de migrar. Lembrete depois de 10 cifras novas sem cópia. Excluir não quebra repertório até a limpeza final.
- **Aceite:**
  - [ ] Exportar, reinstalar e restaurar devolve músicas, repertórios, tons e ajustes iguais
  - [x] Arquivo cortado ou de versão futura não altera nada — SQLite real em Node
  - [x] Excluir e desfazer devolve a música aos repertórios — SQLite real em Node; na tela, conferido só na biblioteca
  - [x] Falha simulada de migration volta ao banco anterior — SQLite real em Node. No emulador, o banco v3 do app antigo virou v5 sem perda

### R04. Importação que respeita bloqueios

- **Por quê:** A regra do projeto proíbe contornar bloqueio, e a loja pode recusar o app.
- **Evidência:** A6. Fontes [40] e [41].
- **Arquivos:** `webImport.ts`, `usePageLoader.tsx`, `WebImportCard.tsx`, `SongForm.tsx`, `app.json`, testes de `webImport`
- **Como:** **Só após sua decisão.** Identificar o cliente como ChordSet. Diante de 401, 403, 429 ou desafio, parar e oferecer "Abrir no navegador" e "Colar". Receber texto pelo menu Compartilhar do Android. Retirar o WebView oculto. Guardar o endereço de origem na cifra.
- **Aceite:**
  - [x] Resposta 403 nunca gera segunda tentativa por outro meio — teste automático
  - [x] Mensagens distintas para sem internet, bloqueado, não encontrado e sem cifra — teste automático
  - [ ] Selecionar texto no Chrome e compartilhar abre a revisão preenchida (envio simulado funciona no emulador, com o app aberto e fechado; falta o Chrome)
  - [x] Músicas já importadas continuam iguais — atualização sobre o app antigo no emulador

### R06. Cifra visível em qualquer orientação

- **Por quê:** É a tela mais usada, e deitada ela não mostra letra.
- **Evidência:** A10, A11, A14, A15. `comparacoes/cifra-paisagem.png`, `android/cabecalho-apos-trocar-tema.png`.
- **Arquivos:** `SongViewerScreen.tsx`, `ViewerToolbar.tsx`, `ChordSheetView.tsx`, `app/_layout.tsx`
- **Como:** Isolar e corrigir a cor do cabeçalho nativo na troca de tema. Um rótulo de acessibilidade por linha, com palavras inteiras. Cabeçalho de uma linha. "Aprender" vai para a barra. Em altura menor que 500 dp, controles em uma faixa. Trecho sem acorde não reserva altura. Colunas só acima de 600 dp.
- **Aceite:**
  - [x] Em 844×390 aparecem ao menos dois versos — três na web, quatro no emulador
  - [x] Em 360×640 a primeira seção começa até 120 px do topo — 101 px, na web
  - [x] Nenhuma linha quebrada deixa vazio maior que a entrelinha — capturas na web e no emulador
  - [x] Trocar o tema com o app aberto mantém os botões do topo legíveis — emulador Android 11, nos dois sentidos
  - [ ] TalkBack lê palavras inteiras e alcança todos os botões da barra (a descrição entregue ao Android já traz a linha inteira; falta ouvir com o TalkBack)

## P1. Melhorias essenciais

### R14. Design system v2

- **Por quê:** Sem uma regra de cor, toda melhoria visual volta a competir com o acorde.
- **Evidência:** Doc 05, contraste em doc 06.
- **Arquivos:** `src/theme/*`, `src/components/*`, estilos soltos em `LearnPanel.tsx`, `Performance.tsx`, `RepertoireListScreen.tsx`
- **Como:** Primeiro tokens com nomes antigos apontando para os novos. Depois componentes, um PR por grupo. Por fim remover os antigos. Fontes estáticas com licença.
- **Aceite:**
  - [x] Teste automático de contraste passa nos três temas
  - [x] Nenhuma cor literal em `src/features` (busca no código)
  - [x] Âmbar só em acorde, tom, pulso, favorito e contorno da parte atual na fita (busca no código)

### R16. Testes de tela, banco e fluxo

- **Por quê:** As próximas mudanças mexem em tela e banco, hoje sem proteção.
- **Evidência:** Doc 12.
- **Arquivos:** `jest`, nova `e2e/`, `src/database`
- **Como:** Banco com SQLite em Node. Seis fluxos em emulador.
- **Aceite:**
  - [ ] Migrations v1 a v4 testadas com dados
  - [ ] Os cinco fluxos rodam em até 10 minutos

### R07. Cifra com fita e barra contextual

- **Por quê:** Navegar por seção é a lacuna mais sentida na tela principal e vira a identidade do app.
- **Evidência:** Doc 04 (toques), doc 05, protótipo.
- **Arquivos:** `ChordSheetView.tsx`, `ViewerToolbar.tsx`, `useSongViewer.ts`, `useAutoScroll.ts`, novos `SongTape`, `BottomSheet`
- **Como:** Quatro PRs: layout de acordes, fita, folha de acorde e de tom, barra que muda ao rolar. Velocidade pela duração, guardada por música, em %.
- **Aceite:**
  - [x] Um toque leva a qualquer seção (navegador; falta conferir em aparelho)
  - [x] Acordes nunca se sobrepõem (teste de propriedade)
  - [ ] Tocar um acorde mostra o diagrama em até 100 ms
  - [ ] Fechar e abrir retoma a mesma posição

### R08. Modo palco e pedal

- **Por quê:** Sem ele o ChordSet é um app de estudo.
- **Evidência:** Fontes [20] a [25]. Protótipo.
- **Arquivos:** Novas rotas `app/stage/`, `src/features/stage/`, módulo local de teclas, `plugins/`
- **Como:** Começar por um teste de dois dias com pedal real. Tema preto, próxima música, trava por toque longo, brilho opcional que volta ao sair, avanço pelo último verso inteiro. Checagem antes de tocar (O3).
- **Feito:** tela de palco (`StageScreen.tsx`) com tema preto, avanço por página, próxima música, rolagem e trava por toque longo. Faltam pedal, brilho e checagem.
- **Aceite:**
  - [ ] Repertório de 10 músicas do início ao fim só com o pedal
  - [ ] Travado, nenhum toque muda a tela em 5 minutos de tentativa
  - [ ] Ao sair, o brilho volta ao valor anterior
  - [ ] Tela não apaga em 60 minutos

### R11. Repertório ágil

- **Por quê:** Tarefa semanal de quem lidera.
- **Evidência:** Doc 04 (toques).
- **Arquivos:** `RepertoireDetailScreen.tsx`, `EntryRow.tsx`, `RepertoireForm.tsx`, `RepertoireEntryScreen.tsx`, `repertoireRepository.ts`, `reorder.ts`
- **Como:** Arrastar, tom na linha, duplicar com tons, nota por música, horário, duração somada. Busca única com a biblioteca.
- **Aceite:**
  - [ ] Levar a 10ª para a 1ª com um gesto e também por TalkBack
  - [x] Mudar o tom em dois toques — navegador
  - [x] Duplicar preserva tom, capo, nota e ordem — SQLite real em Node e navegador
  - [x] A música da biblioteca não muda — SQLite real em Node
- **Falta:** arrastar, horário e duração somada.

### R12. Colar, revisar, salvar

- **Por quê:** O caminho mais usado para trazer cifras, e o que substitui o R04.
- **Evidência:** Doc 05 (Nova cifra).
- **Arquivos:** `SongForm.tsx`, `SongFormScreens.tsx`, `parser.ts`, `toChordPro`
- **Como:** Texto primeiro, prévia ao lado ou abaixo, dados detectados como sugestão, linhas em dúvida destacadas. Abrir e gravar `.cho` e `.txt`, vários por vez.
- **Aceite:**
  - [ ] Colar e salvar em até quatro toques
  - [ ] Linha ambígua aparece antes de salvar
  - [ ] `.cho` exportado e reaberto fica igual
  - [ ] 20 arquivos de uma vez, com relatório do que falhou

### R09. Início e quatro abas

- **Por quê:** Continuar é mais comum que procurar (H).
- **Evidência:** Doc 09.
- **Arquivos:** `app/(tabs)/*`, nova `src/features/home/`
- **Como:** Mover a lista para `library`. Início com três consultas. `/tuner` redireciona. Lembrar última posição.
- **Aceite:**
  - [ ] Abrir o app e voltar à última cifra: um toque
  - [ ] Próximo repertório: um toque até o palco
  - [ ] Biblioteca vazia mostra como começar

### R10. Biblioteca que encontra

- **Por quê:** Quem lembra da letra não lembra do título.
- **Evidência:** Doc 01, busca só em título e artista.
- **Arquivos:** `songRepository.ts`, `SongLibraryScreen.tsx`, migrations v5 e v6
- **Como:** Índice em memória no lugar do FTS5: a lista já carrega o texto de todas as músicas, então não há tabela duplicada para manter, e a busca acha trechos no meio da palavra. Depois, etiquetas, recentes, ordenar, seleção múltipla, aviso de possível duplicada.
- **Aceite:**
  - [x] "violao" encontra "violão" na letra e mostra o verso — teste automático e navegador
  - [ ] Resposta em até 100 ms com 2.000 músicas em aparelho de entrada (em Node: 78 ms na primeira busca, 5 a 6 ms nas seguintes; falta medir em aparelho)
  - [ ] Ação em 10 músicas de uma vez
- **Falta:** etiquetas, seleção múltipla e aviso de possível duplicada.

### R13. Metrônomo com som

- **Por quê:** O treino com metrônomo hoje é mudo.
- **Evidência:** Doc 01, nenhuma reprodução de áudio no código.
- **Arquivos:** Nova `src/features/metronome/`, `RhythmPanel.tsx`, `LearnPanel.tsx`, `src/services/audio/`
- **Como:** Teste de três dias do doc 08, depois motor único com tap tempo, compasso, tempos mudos e contagem de entrada.
- **Aceite:**
  - [ ] Desvio de até 5 ms no percentil 95 por 200 cliques em três aparelhos
  - [ ] Continua com a tela apagada se a pessoa quiser
  - [ ] Abre com o BPM da cifra

### R17. Diagramas ergonômicos e dicionário

- **Por quê:** Posição difícil afasta o iniciante.
- **Evidência:** A5. `evidencias/shapes.txt`.
- **Arquivos:** `diagrams.ts`, `ChordDiagram.tsx`, `ChordStrip.tsx`, nova tela em `src/features/chords/`
- **Como:** Custo ergonômico: dedos, pestana, cordas soltas no meio de pestana, abertura. Conferir 60 acordes com professor. Dicionário reaproveita o motor e mostra em quais músicas o acorde aparece.
- **Aceite:**
  - [x] Ab, Cm, Gm e C#7 abrem na posição usual — teste automático
  - [ ] 60 acordes aprovados por músico: [tabela pronta para revisão](diagramas-60-acordes.md)
  - [x] Vale para violão, ukulele e cavaquinho — teste automático e navegador
- **Junto com ela:** O5, calculadora de capo. Conta as pestanas da música em cada casa, até a 7ª, e sugere três.

### R15. Acessibilidade

- **Por quê:** Concorrente direto é criticado por excluir pessoas cegas.
- **Evidência:** A13. Fonte [14].
- **Arquivos:** `src/components/*`, `ChordSheetView.tsx`, `TunerGauge.tsx`
- **Como:** Alvos, leitura de linhas, fonte do sistema, redução de movimento, anúncio da afinação.
- **Aceite:**
  - [ ] Critérios do doc 12 atendidos
  - [ ] Duas pessoas usuárias de TalkBack concluem os fluxos 1 e 3

## P2. Diferenciação

### R19. Motor de áudio único e calibração

- **Por quê:** Três capturas com latências diferentes dão três respostas.
- **Evidência:** A9. Doc 08.
- **Arquivos:** `useTuner.ts`, `useRhythmPractice.ts`, `Performance.tsx`, `listener.ts`, `pcm.ts`, `streamClock.ts`
- **Como:** `AudioCapture` com assinantes. Migrar afinador primeiro, comparando resultados. Calibrar por oito cliques e guardar por aparelho e saída.
- **Aceite:**
  - [ ] Um único ponto cria o stream
  - [ ] Afinador sem piora no conjunto de testes
  - [ ] Calibração repetida varia até 10 ms

### R18. Novo reconhecedor e resultado honesto

- **Por quê:** Dizer "errado" para quem acertou destrói a confiança.
- **Evidência:** A8. `evidencias/chords.txt`.
- **Arquivos:** `learn/listener.ts`, `exercise.ts`, `LearnPanel.tsx`
- **Como:** Janela longa, croma por picos, comparação com acorde esperado e vizinhos. Três estados. Medidas separadas, sem "/100".
- **Aceite:**
  - [ ] 85% de aceite certo e até 5% indevido em gravações reais (doc 08)
  - [ ] "Sem leitura" não reduz nenhum resultado
  - [ ] Toda medida mostra unidade

### R20. Treino com histórico, loop e progressão

- **Por quê:** Sem memória não há evolução.
- **Evidência:** Doc 04, iniciante e estudante.
- **Arquivos:** `src/features/learn/*`, migration v7
- **Como:** Trecho pela fita, andamento que sobe após duas repetições boas, próximo exercício sugerido (O2), semana, meta opcional sem punição.
- **Aceite:**
  - [ ] Retomar do Início em um toque
  - [ ] Resultado de ontem visível hoje
  - [ ] Sugestão corresponde à troca mais lenta medida

### R21. Perfil musical e versões

- **Por quê:** Duração e compasso alimentam rolagem, metrônomo e repertório.
- **Evidência:** Doc 07.
- **Arquivos:** Migration v5, `songRepository.ts`, nova tela de detalhes
- **Como:** Campos opcionais. Versões ligadas. Tom por cantor (O6).
- **Aceite:**
  - [ ] Nenhum campo novo é obrigatório
  - [ ] Versão muda sem afetar a original

### R22. Pacote, QR e PDF

- **Por quê:** Texto colado é frágil e longo.
- **Evidência:** `sharing.ts`. Doc 02.
- **Arquivos:** `sharing.ts`, nova `src/features/exchange/`
- **Como:** Arquivo `.chordset`, abrir por toque no arquivo, comparar antes de gravar (O9). PDF por `expo-print`. Ler `CHORDSET:1` antigo.
- **Aceite:**
  - [ ] Receber duas vezes não duplica
  - [ ] PDF de 10 músicas sem corte de verso
  - [ ] QR só quando couber, senão sugere arquivo

### R23. Graus e Nashville

- **Por quê:** Trocar de tom sem reescrever.
- **Evidência:** Protótipo.
- **Arquivos:** `harmony.ts`, `ChordSheetView.tsx`
- **Como:** Terceira forma de escrever, na folha Exibição.
- **Aceite:**
  - [x] G D/F# Em7 em G mostra 1 5/7 6m7 — teste automático e navegador. Ficou "6m7", como na cifra brasileira, no lugar de "6-7"
  - [x] Mudar o tom não altera os graus — teste automático nos 24 tons

### R24. Tablet em duas páginas

- **Por quê:** Metade da tela vazia.
- **Evidência:** `comparacoes/cifra-tablet.png`.
- **Arquivos:** `Screen.tsx`, `ChordSheetView.tsx`, `app/(tabs)/_layout.tsx`
- **Como:** Trilho lateral, duas colunas que viram página, `useWindowDimensions`.
- **Aceite:**
  - [ ] 1280×800 mostra ao menos duas seções lado a lado
  - [ ] Girar o aparelho mantém a seção

### R25. Anotações

- **Por quê:** O combinado do ensaio se perde.
- **Evidência:** Doc 04, profissional.
- **Arquivos:** Nova tabela, `ChordSheetView.tsx`
- **Como:** Texto preso à linha, da música ou só do repertório, em cor própria.
- **Aceite:**
  - [ ] Transpor e mudar a fonte não desloca a nota
  - [ ] Nota do repertório não aparece na biblioteca

### R26. Equipe de louvor por arquivo

- **Por quê:** Pequenas equipes não precisam de servidor.
- **Evidência:** Fontes [17] a [19].
- **Arquivos:** `repertoires/*`, pacote do R22
- **Como:** Nomes e funções no repertório, ordem de seções por apresentação, resumo do que mudou ao receber.
- **Aceite:**
  - [ ] Reenviar mostra só as diferenças
  - [ ] Cada função abre na sua visão (O10)

### R28. Revisão de OCR com dúvidas marcadas

- **Por quê:** O erro de leitura precisa ser visto antes de salvar.
- **Evidência:** Doc 10, OCR.
- **Arquivos:** `modules/chord-photo`, `photoImport.ts`, `PhotoImport.tsx`
- **Como:** Conjunto de 40 fotos, regras de correção de acorde, foto ao lado do texto.
- **Aceite:**
  - [ ] Taxa de acerto publicada no doc 10
  - [ ] Todo trecho de baixa confiança aparece marcado

## P3. Experimental

### R27. Tocar junto e, depois, sincronizar

- **Por quê:** A equipe se perde quando o líder muda a ordem.
- **Evidência:** O11. Doc 03, menos conhecidos.
- **Arquivos:** A definir
- **Como:** Protótipo na rede local: um aparelho anuncia música e seção. Sem conta. Sincronização em nuvem só com demanda comprovada e estudo próprio de custo e privacidade.
- **Aceite:**
  - [ ] Quatro aparelhos, atraso de até 500 ms, sem internet
  - [ ] Quem sai da rede continua usando o app normalmente
