# Publicar o ChordSet na Play Store

Situação em 23/12/2026. O que depende só do repositório está pronto; o resto precisa da sua conta.

## Identidade do app

| Item            | Valor                                                                                   |
| --------------- | --------------------------------------------------------------------------------------- |
| `applicationId` | `com.chordset.app`. **Fica definitivo no primeiro envio** ao Play Console               |
| Versão          | `1.0.0` (`expo.version` no `app.json`)                                                  |
| `versionCode`   | Cresce sozinho no GitHub Actions (execução × 100 + tentativa). Não precisa começar em 1 |
| Target SDK      | 36 (Android 16), exigido desde 31/08/2026                                               |

## Checklist

### Pronto

- [x] Target SDK 36
- [x] AAB assinado pelo GitHub Actions
- [x] Ícone, banner e 8 capturas ([`imagens/`](imagens/))
- [x] Nome, descrições e notas da versão ([ficha-da-loja.md](ficha-da-loja.md))
- [x] Respostas das declarações ([declaracoes.md](declaracoes.md))
- [x] Texto da política de privacidade e link em Ajustes
- [x] Convite, roteiro e registro do teste ([teste-fechado.md](teste-fechado.md))

### Falta fazer, nesta ordem

- [ ] Criar a conta no [Play Console](https://play.google.com/console/signup), pagar US$ 25 e verificar identidade e aparelho
- [ ] Criar a chave de upload e guardar os secrets (passo 1)
- [ ] Publicar a política de privacidade (passo 2)
- [ ] Gerar o AAB (passo 3)
- [ ] Testar o APK de release no celular: permissões, modo avião, foto, afinador, cópia e restauração
- [ ] Criar o app no Play Console e preencher a ficha e as declarações
- [ ] Enviar o AAB ao teste fechado e convidar de 16 a 20 pessoas
- [ ] Manter 12 testadores por 14 dias seguidos e registrar os retornos
- [ ] Pedir acesso à produção
- [ ] Promover a versão aprovada para produção

## 1. Chave de upload

Rode no seu computador (precisa do Java instalado):

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore chordset-upload.keystore -alias chordset -keyalg RSA -keysize 2048 -validity 10000
```

Converta para texto:

```bash
base64 -w0 chordset-upload.keystore > keystore.base64.txt
```

No macOS, use `base64 -i chordset-upload.keystore -o keystore.base64.txt`. No Windows, rode no Git Bash.

Em **GitHub → Settings → Secrets and variables → Actions**, crie:

| Secret                      | Valor                                       |
| --------------------------- | ------------------------------------------- |
| `ANDROID_KEYSTORE_BASE64`   | Conteúdo de `keystore.base64.txt`           |
| `ANDROID_KEYSTORE_PASSWORD` | Senha criada no `keytool`                   |
| `ANDROID_KEY_ALIAS`         | `chordset`                                  |
| `ANDROID_KEY_PASSWORD`      | A mesma senha (o formato PKCS12 usa uma só) |

Guarde a chave e a senha em um gerenciador de senhas, com uma segunda cópia. Depois apague o `keystore.base64.txt`. Não envie nenhum dos dois ao repositório, que é público.

No Play Console, aceite a **Assinatura de apps do Google Play**. Com ela, uma chave de upload perdida pode ser trocada.

## 2. Política de privacidade

1. Leve estas mudanças para a branch padrão.
2. Em **Settings → Pages → Source**, escolha **GitHub Actions**.
3. Em **Actions → Site**, toque em **Run workflow**. Se o GitHub recusar a branch, libere-a em **Settings → Environments → github-pages**.
4. Abra <https://felipednegredo.github.io/ChordSet/privacidade/> em uma janela anônima.

O texto fica em `site/privacidade/index.html`. Depois do passo 2, cada mudança nele é publicada sozinha.

## 3. AAB

1. Em **Actions → Android Build → Run workflow**, escolha o método `gradle` e o tipo `bundle`.
2. Baixe **chordset-play-aab** no fim da página da execução e extraia o `.aab` do zip.
3. Envie em **Testar e lançar → Teste → Teste fechado**.

Sem a chave de upload, a execução para com um aviso. Uma tag `v1.0.0` também gera o AAB, junto com o APK da Release.

O primeiro envio é manual. Automatizar o envio pela API do Google Play só é possível depois que o app existir no Play Console.

## Nas próximas versões

1. Atualize `expo.version` no `app.json`.
2. Gere o AAB. O `versionCode` já sai maior.
3. Se mudou biblioteca, permissão ou uso de dados, revise `declaracoes.md` e a política.

Três ambientes sem configurar mais nada: **desenvolvimento** é o `npm run android`, **beta** é a faixa de teste fechado e **produção** é a faixa de produção. O mesmo AAB aprovado no teste é promovido.

## Fontes

- [Teste exigido de contas pessoais novas](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Nível de API exigido](https://support.google.com/googleplay/android-developer/answer/11926878)
- [Imagens da ficha](https://support.google.com/googleplay/android-developer/answer/9866151)
- [Segurança dos dados](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Política de dados do usuário](https://support.google.com/googleplay/android-developer/answer/10144311)
- [Dados enviados pelo ML Kit](https://developers.google.com/ml-kit/android-data-disclosure)
