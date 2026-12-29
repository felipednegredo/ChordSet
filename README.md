# ChordSet

Aplicativo para músicos: **cifras**, **repertórios (setlists)** e **afinador**, pensado para ensaios, cultos e apresentações. Funciona offline: a internet só é usada para importar uma cifra a partir de um link e pelo diagnóstico do ML Kit, que lê as fotos. As cifras ficam no aparelho ([política de privacidade](site/privacidade/index.html)).

- **Cifras** — biblioteca local com busca por título, artista, verso ou acordes, favoritas, recentes, transposição (maior/menor, sustenidos, bemóis, sétimas, baixo invertido), capo, tamanho de fonte, mostrar/esconder acordes, rolagem automática com velocidade ajustável e leitura com controles ocultos (toque na cifra).
- **Harmonia** — sugestão de casa do capo com menos pestanas, cifra em graus (`1 5/7 6m7`), diagramas para violão, ukulele e cavaquinho e dicionário de acordes, que mostra em quais das suas cifras cada acorde aparece.
- **Formato** — parser próprio inspirado no [ChordPro](https://www.chordpro.org/) (`[G]Grande é o Senhor`, `{title: …}`, `{soc}`/`{eoc}` …). Também aceita cifras coladas no formato "acordes em cima da letra" e converte para ChordPro sem perder compassos, repetições ou comentários.
- **Modo palco** — fundo preto, letra sem distrações, botões altos para avançar a página e passar à próxima música do repertório, rolagem e trava contra toque acidental.
- **Importação** — por link, por foto (Android), colando o texto ou pelo menu **Compartilhar** do Android. O app se identifica e não insiste quando o site recusa: oferece abrir no navegador e trazer o texto. Também abre a busca do Cifra Club no navegador, para você escolher a música e a versão e compartilhar a cifra.
- **Cópia de segurança** — em Ajustes, salva e restaura um arquivo `.chordset` com cifras, repertórios e ajustes. O que é excluído fica 30 dias na lixeira.
- **Repertórios** — músicas em ordem, com tom, capo e nota próprios (sem alterar a biblioteca), troca de tom direto na lista, cópia de um repertório inteiro, reordenação e navegação anterior/próxima dentro da cifra.
- **Afinador** — cromático (12 notas, Hz, cents, indicador abaixo/afinado/acima) e violão (E2 A2 D3 G3 B3 E4, automático ou corda fixa). Captura PCM do microfone com `expo-audio` e detecta a frequência com o algoritmo **YIN** implementado em TypeScript, sem WebView e sem bibliotecas GPL. Referência A4 ajustável (padrão 440 Hz).
- **Tema escuro e claro**, botões grandes e layout limitado em largura para tablets/estantes de partitura.

## Tecnologias

| Área        | Tecnologia                                                                                    |
| ----------- | --------------------------------------------------------------------------------------------- |
| Base        | React Native 0.86, Expo SDK 57, TypeScript 6 (strict)                                         |
| Navegação   | Expo Router 57 (abas + stack + modais)                                                        |
| Banco local | expo-sqlite (migrations via `PRAGMA user_version`) e `expo-sqlite/kv-store` para preferências |
| Áudio       | expo-audio (`useAudioStream` → PCM float32 do microfone)                                      |
| Arquivos    | expo-file-system (cópia de segurança)                                                         |
| Outros      | expo-keep-awake (tela ligada na cifra), expo-crypto (UUIDs), @expo/vector-icons               |
| Qualidade   | ESLint 9 (`eslint-config-expo` + React Compiler rules), Prettier 3, Jest (`jest-expo`)        |
| Build       | Expo prebuild + Gradle (GitHub Actions) ou EAS Build                                          |

## Requisitos

- **Node.js 20.19.4+ ou 22.13+** (o CI usa Node 22) e npm 10+
- Para rodar em aparelho/emulador Android: **Android Studio** (SDK 36, build-tools 36.0.0, NDK 27.1) e **JDK 17**
- Opcional: conta Expo + [EAS CLI](https://docs.expo.dev/build/setup/) (`npm i -g eas-cli`) para builds na nuvem

## Instalação

```bash
git clone https://github.com/felipednegredo/ChordSet.git
cd ChordSet
npm install
```

## Executar

```bash
npx expo start          # ou: npm start
```

O projeto inclui `expo-dev-client`, então o fluxo recomendado é uma **development build** (tem todos os módulos nativos exatamente nas versões do projeto):

```bash
npm run android         # = expo run:android — compila, instala e abre no aparelho/emulador
npm start               # nas próximas vezes basta iniciar o servidor
```

Para testar rapidamente no **Expo Go** (SDK 57): `npm run start:go` e escaneie o QR code. Cifras e repertórios funcionam; para o afinador prefira a development build.

### Rodar no Android

1. Ative _Opções do desenvolvedor → Depuração USB_ no aparelho (ou abra um emulador no Android Studio).
2. Confira com `adb devices`.
3. `npm run android`.
4. Na primeira vez que abrir o afinador, permita o uso do microfone.

## Scripts

| Script                                                                 | O que faz                                                           |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `npm start` / `npm run start:go`                                       | Servidor de desenvolvimento (dev build / Expo Go)                   |
| `npm run android`                                                      | Build de desenvolvimento e execução no Android (`expo run:android`) |
| `npm run typecheck`                                                    | `tsc --noEmit`                                                      |
| `npm run lint` / `lint:fix`                                            | ESLint (zero warnings)                                              |
| `npm run format` / `format:check`                                      | Prettier                                                            |
| `npm test` / `test:ci`                                                 | Jest                                                                |
| `npm run validate`                                                     | typecheck + lint + prettier + testes (o mesmo que o CI)             |
| `npm run prebuild:android`                                             | Gera a pasta `android/` a partir do `app.json`                      |
| `npm run android:apk`                                                  | Prebuild + `./gradlew assembleRelease` (APK local)                  |
| `npm run android:aab`                                                  | Prebuild + `./gradlew bundleRelease` (AAB local)                    |
| `npm run android:apk:debug`                                            | Prebuild + `./gradlew assembleDebug`                                |
| `npm run eas:build:dev` / `eas:build:preview` / `eas:build:production` | EAS Build na nuvem                                                  |
| `npm run eas:build:local`                                              | EAS Build do perfil preview na sua máquina                          |

## Estrutura de pastas

```
app/                          # Rotas (Expo Router) — só reexportam telas de src/features
  _layout.tsx                 # Providers: settings, tema, SQLite (migrations), Stack
  (tabs)/_layout.tsx          # Abas: Início | Cifras | Aprender | Listas | Kit
  (tabs)/index.tsx            # Início e treino recente
  (tabs)/library.tsx          # Biblioteca de cifras
  (tabs)/study.tsx            # Metas, domínio e calendário
  (tabs)/repertoires.tsx
  (tabs)/tools.tsx            # Ferramentas musicais
  tuner.tsx
  song/[id].tsx               # Visualização (param opcional entryId = modo repertório)
  song/new.tsx, song/edit.tsx, song/add-to-repertoire.tsx
  repertoire/[id].tsx         # Repertório
  repertoire/new.tsx, edit.tsx, add-songs.tsx, entry.tsx (tom, capo e nota da música no repertório)
  chords.tsx                  # Dicionário de acordes (param opcional chord)
  settings.tsx, trash.tsx
modules/                      # módulos nativos locais: chord-photo (OCR), shared-text (Compartilhar)
src/
  components/                 # UI reutilizável (AppText, Button, Chip, Stepper, KeyPicker, …)
  database/                   # migrations.ts, migrate.ts, rows.ts (mappers), seed.ts, useRepositories.ts
  features/
    chords/                   # Lógica pura: chord.ts, notes.ts, transpose.ts, keys.ts, parser.ts, sheet.ts,
                              # diagrams.ts (posições), degrees.ts (graus); tela do dicionário
    songs/                    # songRepository, songSearch, capoAdvisor, playback (tom/capo), hooks, componentes, telas
    repertoires/              # repertoireRepository, reorder, componentes, telas
    tuner/                    # yin.ts, frequency.ts, notes.ts, pcm.ts, analyzer.ts, guitar.ts, useTuner.ts
    backup/                   # cópia .chordset, lixeira, aviso de cópia
    rhythm/, learn/           # levada e treino
    settings/                 # preferências (tema, fonte, rolagem, A4)
  hooks/                      # useAsyncResource, useDebouncedValue
  services/                   # erros, datas, ids, normalização de texto
  theme/                      # cores (claro/escuro), tokens, ThemeProvider
  types/                      # modelos de domínio e contratos dos repositories
plugins/withAndroidReleaseSigning.js   # config plugin: assinatura release opcional via env
plugins/withAndroidVersionCode.js      # config plugin: versionCode vindo da CI
.github/workflows/ci.yml               # verificações em PR e na branch padrão
.github/workflows/android-build.yml    # APK e AAB
.github/workflows/pages.yml            # publica site/ (política de privacidade)
eas.json                               # perfis development / preview / production
```

### Decisões principais

- **Regras de negócio sem UI**: transposição, parser e toda a cadeia do afinador (`PCM → YIN → Hz → nota → cents`) são TypeScript puro e testados com Jest.
- **Repositories**: as telas usam `useRepositories()` (interfaces em `src/types/repositories.ts`). Trocar SQLite por uma implementação sincronizada com a nuvem não exige mudar telas.
- **Tom no repertório**: `repertoire_songs.key`/`capo` são `NULL` quando seguem a biblioteca. Mudar o tom dentro de um repertório só grava na entrada do repertório.
- **Capo**: o tom atual é o tom que **soa**; com capo, os acordes exibidos são as formas (ex.: soa em B com capo 2 → formas em A).
- **IDs UUID** e `created_at`/`updated_at` em ISO-8601 para facilitar sincronização futura.
- **Continuous Native Generation**: `android/` não é versionado; é gerado por `expo prebuild` a partir do `app.json` e dos config plugins.

### Banco de dados

| Tabela             | Campos                                                                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `songs`            | id, title, artist, original_key, current_key, capo, content, rhythm, tempo, source_url, favorite, last_opened_at, created_at, updated_at, deleted_at |
| `repertoires`      | id, name, date, created_at, updated_at, deleted_at                                                                                                   |
| `repertoire_songs` | id, repertoire_id → repertoires (cascade), song_id → songs (cascade), position, key, capo, note                                                      |

Para alterar o schema, **adicione** uma nova migration em `src/database/migrations.ts` com a próxima versão (nunca edite uma já publicada). Todas as pendentes rodam em uma única transação, depois de uma cópia do banco: se uma falhar, nada muda.

## Gerar APK

### Opção 1 — GitHub Actions (recomendado, sem secrets)

1. Faça push para o GitHub.
2. Abra **Actions → Android Build → Run workflow** (método `gradle`, tipo `release`).
3. Ao terminar, baixe o APK em **Artifacts → `chordset-android-apk`** no final da página da execução.

O workflow também roda em tags `v*`: o APK é anexado à _Release_ do GitHub e **exige a sua keystore** (veja Secrets). Sem ela, a execução para com um aviso.

### Opção 2 — Gradle local (sem EAS)

Requer Android SDK + JDK 17 configurados (`ANDROID_HOME`).

```bash
npm run android:apk
# APK: android/app/build/outputs/apk/release/app-release.apk
adb install android/app/build/outputs/apk/release/app-release.apk
```

Sem keystore configurada, o APK release é assinado com a **chave de debug** — instalável para testes, mas não serve para a Play Store.

### Opção 3 — EAS Build

```bash
npx eas-cli login
npx eas-cli init                # uma vez: vincula o projeto e grava o projectId no app.json (commite)
npm run eas:build:preview       # APK instalável para testes (link de download ao final)
```

Perfis em `eas.json`:

| Perfil        | Saída                                            | Uso                             |
| ------------- | ------------------------------------------------ | ------------------------------- |
| `development` | APK debug com dev client                         | desenvolvimento com `npm start` |
| `preview`     | **APK** release, distribuição interna            | testes/instalação direta        |
| `production`  | AAB (app bundle), `autoIncrement` do versionCode | Google Play                     |

## Build de produção

- **Play Store (recomendado)**: **Actions → Android Build** com tipo `bundle` gera o `.aab` assinado com a sua chave. Passo a passo, ficha da loja e declarações em [docs/play-store](docs/play-store/README.md).
- **Play Store pelo EAS**: `npm run eas:build:production` gera um `.aab`; o EAS gerencia a chave de assinatura. Envie com `npx eas-cli submit -p android`.
- **APK assinado com sua chave (Gradle/CI)**: crie uma keystore uma vez e configure os secrets abaixo; o plugin `plugins/withAndroidReleaseSigning.js` passa a usá-la automaticamente no `assembleRelease`.

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore chordset-upload.keystore \
  -alias chordset -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 chordset-upload.keystore > keystore.base64.txt   # conteúdo do secret ANDROID_KEYSTORE_BASE64
```

Guarde a keystore e as senhas fora do repositório (`*.keystore`/`*.jks` estão no `.gitignore`).

Antes de publicar, atualize `expo.version` no `app.json`. O `versionCode` cresce sozinho no GitHub Actions (número da execução × 100 + tentativa) e no EAS (`autoIncrement`). Escolha **um** dos dois caminhos para a Play Store: as numerações são independentes.

## GitHub Actions

`ci.yml` faz as verificações rápidas. `android-build.yml` gera o APK e reaproveita as mesmas verificações.

| Gatilho                              | O que acontece                                                                                           |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| pull request e push na branch padrão | `ci.yml`: verificações                                                                                   |
| `workflow_dispatch` (manual)         | `android-build.yml`: escolha `method` (`gradle`/`eas`), `build_type` (`release`/`debug`/`bundle`) e ABIs |
| push em `site/`                      | `pages.yml`: publica a política de privacidade no GitHub Pages                                           |
| tag `v*`                             | `android-build.yml`: verificações + APK e AAB assinados com a sua chave; o APK vai para a GitHub Release |

Jobs:

1. **checks** — `npm ci`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test:ci`.
2. **build-gradle** — Node 22 (cache npm), JDK 17 Temurin, Android SDK (lê `compileSdk`, `buildTools` e `ndkVersion` de `node_modules/react-native/gradle/libs.versions.toml` para ficar sempre em sincronia), cache do Gradle, `npm run prebuild:android`, `./gradlew assembleRelease` (ABIs `armeabi-v7a,arm64-v8a` por padrão para acelerar), e upload do APK.
   - **Local do APK no runner**: `android/app/build/outputs/apk/<release|debug>/app-<release|debug>.apk`
   - **Artifact**: `chordset-android-apk` → `ChordSet-<versão>-<tipo>-<sha>.apk` (retido por 30 dias)
3. **build-eas** (só manual com `method = eas`) — `eas build --profile preview --wait`, baixa o APK e publica como artifact `chordset-android-apk-eas`.

### Secrets e variáveis

Configure em **GitHub → Settings → Secrets and variables → Actions → New repository secret**. Nunca coloque tokens no código.

| Secret                      | Obrigatório?           | Uso                                                                                |
| --------------------------- | ---------------------- | ---------------------------------------------------------------------------------- |
| `EXPO_TOKEN`                | só para `method = eas` | Token de acesso da Expo (expo.dev → Account settings → Access tokens)              |
| `ANDROID_KEYSTORE_BASE64`   | tags `v*` e `bundle`   | Keystore de upload em base64; sem ele o APK manual é assinado com a chave de debug |
| `ANDROID_KEYSTORE_PASSWORD` | com a keystore         | Senha da keystore                                                                  |
| `ANDROID_KEY_ALIAS`         | com a keystore         | Alias da chave (ex.: `chordset`)                                                   |
| `ANDROID_KEY_PASSWORD`      | com a keystore         | Senha da chave                                                                     |

Não há variáveis de ambiente necessárias para rodar o app: não existe backend nesta versão.

## Testes

```bash
npm test
```

Cobrem transposição de acordes, posições dos 60 acordes mais usados, graus, sugestão de capo, busca na biblioteca, parser ChordPro (inclusive "acordes em cima da letra"), frequência ↔ nota, cents, YIN (senoides e tons com harmônicos, silêncio e ruído), pipeline de streaming do analisador, lógica de tom/capo, validação, utilitários e, com o SQLite embutido no Node (**22.13+**), migrations, lixeira, repertórios e cópia de segurança.

## Limitações conhecidas

- O afinador depende do `useAudioStream` do expo-audio (SDK 57). Em ambientes muito ruidosos a detecção automática de corda pode oscilar; use a corda fixa.
- As posições dos acordes são escolhidas por cálculo e aguardam a [revisão de um músico](docs/product-evolution/diagramas-60-acordes.md).
- A sugestão de capo conta pestanas; não avalia outras dificuldades, como aberturas grandes.
- Reordenação de músicas no repertório usa botões ↑/↓ (sem arrastar-e-soltar).
- Importação de arquivos `.cho`/`.chopro` ainda não tem tela (o parser e `toChordPro` já suportam).
- Sem sincronização entre aparelhos: use a cópia de segurança antes de desinstalar ou trocar de celular.
- Sites que recusam acesso automático não importam por link; use Compartilhar ou cole o texto.
- iOS está preparado (bundle id, permissão de microfone), mas não foi testado nesta versão.

## Próximos passos

- Importar/exportar arquivos ChordPro.
- Login e sincronização na nuvem (novas implementações dos repositories).
- Equipes/bandas e metrônomo sonoro.
- Arrastar-e-soltar no repertório e modo apresentação com pedal Bluetooth (page turner).

### Aprender uma música

Abra a cifra e toque em **Aprender**, na barra inferior. Use **Acordes** para tocar uma vez cada posição do trecho, **Cordas** para conferir o diagrama corda por corda ou **Notas** para digitar uma melodia em altura real. O treino usa o microfone localmente, sem guardar gravações. O reconhecimento de acordes compara as classes de altura e não avalia o baixo de uma inversão separadamente.

No metrônomo visual, o valor de cada entrada indica quantos pulsos esperar até a próxima. Em `2/1`, a nota soa por um pulso e o segundo é pausa. Você também pode marcar entradas e o fim do trecho por toque. Para incluir uma referência permanente no texto da cifra, use `{practice_beats_1: 2/1 2 4}` (primeiro trecho com acordes), `{tempo: 80}` e, opcionalmente, `{practice_notes: C4 D4 E4}`. O espaço entre palavras da letra não determina duração.

A nota final é a média das dimensões avaliadas: acerto, entrada no pulso, sustentação com duração indicada e periodicidade no treino de notas individuais. A clareza é uma estimativa acústica. Toque sozinho, em afinação padrão para os diagramas. A janela de análise precisa de cerca de 100 ms de som.

#### Histórico e ofensiva

Em **Aprender**, toque na chama para conferir a semana, o recorde e até 20 resultados recentes da cifra. Os dados ficam no SQLite deste aparelho e entram nas cópias de segurança a partir da versão 3 do formato. Nenhum áudio é salvo.

- Concluir uma rodada com pelo menos uma entrada avaliada conta um dia de prática, independentemente da nota. Encerrar antes do fim ou obter apenas leituras inconclusivas não conta.
- A ofensiva é comum a todas as músicas e usa a data local ao terminar. A cada sete dias praticados, o app repõe uma proteção (máximo de uma). Ela cobre uma falta sem aumentar a sequência.
- A série opcional tem três rodadas com seis segundos de intervalo. Pause a contagem para retomar manualmente. Abaixo de 80% de entradas avaliadas, a série para para você conferir o som.
- Com metrônomo, a próxima rodada sobe 5 BPM (até 240) se todas as entradas forem avaliadas e cada indicador atingir 85%. No modo livre o exercício continua sem metrônomo. A série não altera o andamento salvo na cifra.

### Estudo e ferramentas

- Em **Início**, abra a última música estudada ou o próximo compromisso. Em **Aprender**, configure uma meta de 1 a 10 rodadas. A meta é independente da ofensiva. Cada rodada concluída com leitura vale 5 XP mais até 10 pelos acertos sobre o total de passos. São 100 XP por nível.
- O domínio é por forma e instrumento. Conta dias distintos, precisão e maior BPM com acerto. Os limites para Consistente, Dominado e Fluente são 3 dias e 80%, 5 dias e 90%, 7 dias e 95% com pelo menos um acerto a 100 BPM. Só treinos novos no modo Acordes têm o detalhe de cada posição. A dificuldade da cifra é uma estimativa pelo vocabulário de acordes.
- Em **Kit**, abra o afinador, dicionário, metrônomo visual, braço interativo ou treino auditivo. Os três sons locais são tons puros isolados com referência A4 de 440 Hz.
- Durante uma pausa no treino, o microfone fica ativo e as amostras não são avaliadas. Encerre para liberar o microfone. Cada cifra guarda sua velocidade de rolagem nos ajustes.
- O formato 3 preserva treinos por identificador único. Importações das versões 1 e 2 não alteram o histórico existente. Instalações anteriores não abrem o formato 3.
