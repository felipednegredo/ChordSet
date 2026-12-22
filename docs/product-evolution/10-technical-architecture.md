# 10. Arquitetura técnica

## O que manter, evoluir e evitar

| Parte                                | Decisão           | Motivo                                          |
| ------------------------------------ | ----------------- | ----------------------------------------------- |
| Expo 57, RN 0.86, Router, TypeScript | **Manter**        | Atual e bem usado                               |
| Repositórios sobre `expo-sqlite`     | **Manter**        | Isolam SQL. Base para migrations novas          |
| Lógica musical pura                  | **Manter**        | 221 testes já protegem                          |
| Modelo da cifra (texto ChordPro)     | **Evoluir**       | Preservar o que não entende em vez de descartar |
| Áudio                                | **Evoluir**       | Uma captura só (doc 08)                         |
| `react-native-webview` oculto        | **Substituir**    | R04, depende da sua decisão                     |
| Biblioteca de estado global          | **Não adicionar** | Contexto e hooks bastam no tamanho atual        |
| Servidor e contas                    | **Não adicionar** | Sem necessidade comprovada                      |

## Dados

Só migrations novas e aditivas. As versões 1 a 3 não mudam.

```sql
-- v4: proteção e continuidade
ALTER TABLE songs ADD COLUMN deleted_at TEXT;
ALTER TABLE songs ADD COLUMN last_opened_at TEXT;
ALTER TABLE songs ADD COLUMN last_position INTEGER;
ALTER TABLE repertoires ADD COLUMN deleted_at TEXT;
ALTER TABLE repertoires ADD COLUMN time TEXT;
ALTER TABLE repertoire_songs ADD COLUMN note TEXT NOT NULL DEFAULT '';

-- v5: perfil e etiquetas
ALTER TABLE songs ADD COLUMN meter TEXT;
ALTER TABLE songs ADD COLUMN duration_s INTEGER;
ALTER TABLE songs ADD COLUMN tuning TEXT;
ALTER TABLE songs ADD COLUMN level INTEGER;
ALTER TABLE songs ADD COLUMN version_of TEXT;
CREATE TABLE tags (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL UNIQUE COLLATE NOCASE);
CREATE TABLE song_tags (song_id TEXT NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
                        tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
                        PRIMARY KEY (song_id, tag_id));

-- v6: busca. Conteúdo gravado já sem acordes e sem acento
CREATE VIRTUAL TABLE song_search USING fts5(song_id UNINDEXED, title, artist, lyrics, chords,
                                            tokenize = 'unicode61 remove_diacritics 2');

-- v7: treino
CREATE TABLE practice_sessions (id TEXT PRIMARY KEY NOT NULL, song_id TEXT, section_key TEXT,
  mode TEXT NOT NULL, bpm INTEGER, started_at TEXT NOT NULL, duration_s INTEGER NOT NULL,
  metrics_json TEXT NOT NULL, algo_version INTEGER NOT NULL);
```

**Independência preservada:** o repertório continua guardando só o que difere da biblioteca (`NULL` = igual à biblioteca). Nota e ordem de seções seguem a mesma regra.

**Lixeira:** consultas passam a filtrar `deleted_at IS NULL`. A limpeza após 30 dias é a única exclusão definitiva.

**Migration segura:** antes de aplicar, copiar o banco com `backupDatabaseAsync`. Se falhar, voltar à cópia e oferecer exportação na tela de erro. A função existe na versão instalada (**E**).

## Formato `.chordset`

JSON com `format`, `version`, `exportedAt`, `songs`, `repertoires`, `settings`. Serve para backup, envio e tarefa. Regras: identificadores estáveis, versão desconhecida nunca é gravada em parte, limites de tamanho, importação em `withExclusiveTransactionAsync`, prévia antes de gravar. O formato antigo `CHORDSET:1` continua sendo lido.

## Cifra: do texto à tela

```mermaid
flowchart LR
  T[Texto original] --> P[Parser] --> S[Seções, linhas, trechos<br/>+ itens preservados] --> X[Transposição<br/>com grafia do tom]
  X --> L[Layout: medir, evitar colisão, quebrar] --> V[Lista por seção]
```

- **Preservar:** tudo que o parser não entende vira item `raw`, exibido e regravado igual. Teste: `texto → modelo → texto` não perde conteúdo.
- **Grafia:** a escolha de bemol ou sustenido vem da armadura do **tom de destino**, com tratamento próprio para acordes fora do tom.
- **Layout no React Native:** medir a largura dos trechos com `onTextLayout` e guardar por fonte e tamanho. O acorde fica posicionado sobre a letra. O protótipo provou a regra no navegador, não no Android (**H**).
- **Cifra longa:** uma seção por item de `FlatList`. Medir antes de adotar outra lista.

## Pedal e teclado

O React Native não oferece evento geral de tecla. Proposta: módulo Expo local com config plugin que observa `dispatchKeyEvent` na atividade principal e envia só teclas mapeadas, somente no modo palco. Pedais comuns se comportam como teclado e enviam setas, Page Up/Down, espaço ou Enter [24][25]. **Precisa de teste com um pedal real** (**H**). Se um campo de texto tiver foco, nada é interceptado.

## Importação por site (R04)

| Opção                                                         | Conformidade | Experiência      | Decisão               |
| ------------------------------------------------------------- | ------------ | ---------------- | --------------------- |
| Atual: finge ser navegador e usa WebView oculto após recusa   | **Não**      | Ótima            | Retirar               |
| Requisição identificada como ChordSet, que respeita a recusa  | Sim*         | Boa onde permite | Adotar                |
| Compartilhar do navegador para o ChordSet (texto selecionado) | Sim*         | Dois passos      | Adotar                |
| Colar com conversão imediata                                  | Sim*         | Simples          | **Caminho principal** |

\* Os termos de cada site ainda valem. Não pude ler os do Cifra Club. Isto não é parecer jurídico. A Lei 9.610/98 trata a cópia privada de forma restrita [41], e a política do Google Play exige direito sobre o conteúdo distribuído [40].

## OCR local

| Solução                     | Precisão em cifra | Tamanho                                            | Licença               | Integração                         |
| --------------------------- | ----------------- | -------------------------------------------------- | --------------------- | ---------------------------------- |
| **ML Kit embutido (atual)** | Não medida        | cerca de 4 MB por arquitetura [36]                 | Termos Google, grátis | Pronta, Android                    |
| ML Kit via Play Services    | Igual             | cerca de 260 KB [36]                               | Idem                  | Baixa o modelo, exige rede uma vez |
| Tesseract                   | Não medida        | App de teste com 23 MB contra 10 MB do ML Kit [37] | Apache 2.0            | Módulo nativo                      |
| PaddleOCR em ONNX           | Não medida        | Não medido. Usado pelo Ente [39]                   | Apache 2.0            | Trabalho alto                      |

**Decisão:** manter o ML Kit e **medir**: 40 fotos (impressa, tela, manuscrita, duas colunas), taxa de acorde certo e de alinhamento. Só trocar se ficar abaixo de 90% em cifra impressa. O ganho maior está em corrigir com regras ("Arn" → "Am", "D/F#" quebrado) e destacar dúvidas.

## Bibliotecas verificadas

Versões do Expo lidas em `bundledNativeModules.json` do SDK 57 instalado. As demais no npm em 22/12/2026.

| Necessidade       | Pacote                                             | Versão     | Licença | Nota                                                                             |
| ----------------- | -------------------------------------------------- | ---------- | ------- | -------------------------------------------------------------------------------- |
| Arquivos          | `expo-file-system`, `-document-picker`, `-sharing` | ~57        | MIT     | R01, R12, R22                                                                    |
| PDF               | `expo-print`                                       | ~57.0.2    | MIT     | R22                                                                              |
| Brilho            | `expo-brightness`                                  | ~57.0.2    | MIT     | Só a janela do app                                                               |
| Gestos e animação | `gesture-handler` 2.32, `reanimated` 4.5.1         | par do SDK | MIT     | Arrastar, pinça                                                                  |
| Arrastar          | `react-native-reanimated-dnd`                      | 2.0.0      | MIT     | Comparar com solução própria. `draggable-flatlist` sem atualização desde 05/2025 |
| Diagramas         | `react-native-svg`                                 | 15.15.4    | MIT     | Só se o desenho atual com Views não bastar                                       |
| QR                | `react-native-qrcode-svg`                          | 6.3.59     | MIT     | R22                                                                              |
| Busca com erro    | `minisearch`                                       | 7.2.0      | MIT     | Só se o FTS5 não bastar                                                          |
| Agenda de áudio   | `react-native-audio-api`                           | 1.0.2      | MIT     | Ver doc 08                                                                       |

Cada uma entra pelo `npx expo install` e só junto da recomendação que a usa.

## Desempenho, bateria e recuperação

| Risco                    | Medida (P)                                                                | Meta (H)                 |
| ------------------------ | ------------------------------------------------------------------------- | ------------------------ |
| Início                   | Medir em aparelho de entrada. Carregar Início com três consultas pequenas | Tela útil em até 2 s     |
| Rolagem automática no JS | Medir quadros perdidos. Mover para `reanimated` se passar de 5%           | 95% dos quadros a tempo  |
| Lista grande             | `getItemLayout`, altura fixa, atualizar só o que mudou                    | 2.000 músicas sem travar |
| Áudio contínuo           | Parar em segundo plano. Analisar só o necessário para a tela              | Medir uma hora de uso    |
| Tela ligada              | `keep-awake` só em cifra, palco, afinador e treino                        |                          |
| Falha silenciosa         | Registro local de erros, exportável pela pessoa. Sem envio automático     |                          |

## Privacidade

Tudo fica no aparelho. Microfone só com a tela de escuta aberta e com indicação visível. Nada é gravado, exceto se a pessoa pedir. Câmera só para foto da cifra e QR.
