# 12. Estratégia de testes

## Hoje

221 testes, todos de lógica pura. **Não há** teste de tela, de banco, de migration nem de ponta a ponta. A CI não roda em PR.

## Pirâmide proposta

| Nível         | Ferramenta                                            | Cobre                                          | Quando roda           |
| ------------- | ----------------------------------------------------- | ---------------------------------------------- | --------------------- |
| Unidade       | Jest (atual)                                          | Parser, transposição, layout, áudio, pacote    | Todo PR               |
| Banco         | Jest com SQLite em Node, atrás da mesma interface     | Migrations de v1 a vN, lixeira, importação     | Todo PR               |
| Tela          | React Native Testing Library                          | Barra contextual, repertório, estados          | Todo PR               |
| Ponta a ponta | Maestro em emulador                                   | Seis fluxos abaixo                             | Todo dia e em release |
| Áudio         | Gravações autorizadas, fora do repositório se grandes | Aceite certo e indevido, por acorde            | Mudança em `learn/`   |
| Visual        | Capturas em cinco tamanhos e dois temas               | Corte, sobreposição                            | Release               |
| Manual        | Roteiro em aparelho                                   | Pedal, brilho, TalkBack, calibração, Bluetooth | Release               |

Maestro e a Testing Library são sugestões. Conferir compatibilidade com o SDK na hora de instalar.

## Testes que faltam para cada risco

| Risco de regressão                 | Teste que impede                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Cifra antiga muda ao reinterpretar | Ida e volta com 100 cifras reais anonimizadas ou originais: todo texto continua lá                   |
| Grafia errada                      | Tabela: 12 tons maiores e 12 menores × graus, conferida por músico                                   |
| Migration estraga dados            | Bancos de exemplo em v1, v2 e v3 atualizam e mantêm contagem e conteúdo. Falha forçada volta à cópia |
| Repertório altera a biblioteca     | Mudar tom, capo e nota no repertório e comparar a música antes e depois                              |
| Backup não restaura                | Exportar, apagar, restaurar e comparar. Arquivo cortado ou de versão futura não grava nada           |
| Layout sobrepõe acordes            | Propriedade: nenhum par de acordes se cruza, para fontes de 14 a 40 e larguras de 320 a 1280         |
| Áudio piora em silêncio            | Conjunto fixo de gravações com limites mínimos                                                       |
| Pedal rouba teclas do texto        | Digitar em campo com o pedal ligado                                                                  |

## Fluxos de ponta a ponta

1. Colar cifra → revisar → salvar → encontrar pela letra.
2. Abrir → mudar tom → fechar o app → reabrir no mesmo tom.
3. Criar repertório → arrastar → mudar um tom → biblioteca intacta.
4. Palco → avançar por tecla até a próxima música → sair.
5. Exportar → excluir → desfazer → restaurar.
6. Trocar o tema com o app aberto → abrir uma cifra → ver os botões do topo.

Rodar também **em modo avião**.

## Acessibilidade: critério de aprovação

- TalkBack lê a linha como frase e depois os acordes, na ordem: "Quando a noite chegar devagar. Sol em Quando, Ré com Fá sustenido em chegar".
- Fonte do sistema em 200% sem corte nos fluxos 1 a 4.
- Contraste de 4,5:1 em texto e 3:1 em controle, verificado por teste sobre os tokens.
- Alvos de 48 dp.
- Tudo que se arrasta também se move por botão ou ação de acessibilidade.
- Com redução de movimento, nada desliza sozinho, exceto a rolagem que a pessoa ligou.

## Aparelhos

Android 7 (API 24, mínimo do app), Android 10 com 3 GB de memória, um atual e um tablet. O app só pode ser dado como verificado em Android depois dessa rodada. **Este estudo não a fez**: houve só uma passagem pelas telas principais em emulador Android 11 (achados A14 a A16).
