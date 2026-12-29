# Declarações do Play Console

Respostas para **Conteúdo do app**, conferidas com o código da versão 1.0.0. Quem envia as respostas responde por elas: releia cada uma no formulário e revise esta página quando entrar uma biblioteca ou permissão nova.

## Respostas diretas

| Declaração              | Resposta                                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------- |
| Política de privacidade | <https://felipednegredo.github.io/ChordSet/privacidade/> (no app: Ajustes → Política de privacidade) |
| Anúncios                | Não contém anúncios                                                                                  |
| Acesso ao app           | Tudo disponível sem acesso especial. Não há login                                                    |
| ID de publicidade       | Não usa                                                                                              |
| Público-alvo            | 13 anos ou mais. Marcar faixas menores ativa as regras do programa para famílias                     |
| App de notícias         | Não                                                                                                  |
| App governamental       | Não                                                                                                  |
| Recursos financeiros    | Nenhum                                                                                               |
| Saúde                   | Nenhum recurso de saúde                                                                              |
| Exclusão de conta       | Não se aplica: o app não cria contas                                                                 |

## Classificação indicativa

Categoria **Todos os outros tipos de app**. Responda **não** para violência, sexo, linguagem, drogas, jogos de azar, compras, localização e interação entre usuários. O app não tem chat, perfil nem área pública; o repertório é enviado por outro aplicativo, escolhido pela pessoa.

## Segurança dos dados

**O app coleta dados? Sim.** O ChordSet não tem servidor, mas a leitura de fotos e QR Codes usa o **ML Kit** (`modules/chord-photo` e `expo-camera`), que envia dados técnicos ao Google. Para o Play, coleta feita por biblioteca conta como coleta do app. Responder "não coleta" deixaria a declaração errada.

| Pergunta                               | Resposta                                                            |
| -------------------------------------- | ------------------------------------------------------------------- |
| Dados criptografados em trânsito       | Sim                                                                 |
| A pessoa pode pedir a exclusão         | Não. O desenvolvedor não recebe os dados nem tem como localizá-los  |
| Tipo: informações e desempenho do app  | **Diagnóstico**                                                     |
| Tipo: IDs do dispositivo ou outros IDs | **IDs do dispositivo ou outros IDs** (identificador por instalação) |
| Coletado ou compartilhado              | Coletado. Não compartilhado                                         |
| Processamento temporário               | Não                                                                 |
| Obrigatório ou opcional                | Obrigatório: não há chave no app para desligar                      |
| Finalidade                             | Análise                                                             |

Antes de enviar, compare com a [página do ML Kit sobre este formulário](https://developers.google.com/ml-kit/android-data-disclosure), que o Google atualiza.

O que **não** entra como coleta:

- **Som do microfone, fotos e texto lido**: processados só no aparelho.
- **QR Code e envio de cifras**. Leitura local com expo-camera. O expo-sharing abre o menu do sistema para enviar o arquivo selecionado, sem acesso direto a Bluetooth ou Wi-Fi.
- **Cifras, repertórios e ajustes**: ficam no aparelho. Cópia de segurança, compartilhamento e backup do Android são ações ou ajustes da pessoa.
- **Importação por link**: o app abre a página que a pessoa informou, como um navegador.

## Permissões

| Permissão                                       | Uso                                                                         | Quando é pedida           |
| ----------------------------------------------- | --------------------------------------------------------------------------- | ------------------------- |
| `RECORD_AUDIO`                                  | Afinador, ritmo e treino                                                    | Ao iniciar o microfone    |
| `CAMERA`                                        | Fotografar uma cifra ou ler QR Code                                         | Ao fotografar ou escanear |
| `INTERNET`, `ACCESS_NETWORK_STATE`              | Importar por link; ML Kit                                                   | Não é pedida              |
| `MODIFY_AUDIO_SETTINGS`, `VIBRATE`, `WAKE_LOCK` | Sessão de áudio do afinador; vibrar quando afinado; incluída por biblioteca | Não é pedida              |

Lista conferida no manifesto final da versão de release. Por causa de `CAMERA` e `RECORD_AUDIO`, o Play não oferece o app a aparelhos sem câmera traseira ou sem microfone.

## Direitos autorais

É o maior risco de reprovação ou de remoção depois de publicado: letras e cifras são obras protegidas.

- O app não traz catálogo. As únicas músicas incluídas são de domínio público ou texto próprio (`src/database/seed.ts`).
- Não use nomes, logotipos ou telas de sites de cifras na ficha, nem músicas protegidas nas imagens.
- O app se identifica ao importar e para quando o site recusa. Mantenha assim.
- O botão **Procurar no Cifra Club** abre a busca no navegador e usa a marca de terceiros dentro do app. Se quiser reduzir o risco, troque o texto por "Procurar no navegador".
