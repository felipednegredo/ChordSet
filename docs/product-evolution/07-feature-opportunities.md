# 07. Oportunidades de produto

Complexidade: **B** baixa, **M** média, **A** alta. Custo em semanas de uma pessoa (**H**).

## Parte 1. O que o pedido listou

### Biblioteca

| Item                         | Avaliação                                                                          | Decisão    |
| ---------------------------- | ---------------------------------------------------------------------------------- | ---------- |
| Busca na letra e nos acordes | FTS5 já vem no `expo-sqlite`. Índice com texto sem acento                          | P1, R10    |
| Tolerância a erro            | Começar com prefixo e trigramas do FTS5. `minisearch` (MIT) só se medir falha      | P1, R10    |
| Etiquetas, histórico         | Tabelas novas                                                                      | P1, R10    |
| Pastas                       | Etiqueta resolve. Pasta cria um segundo lugar para procurar                        | Não fazer  |
| Duplicadas                   | Título e artista normalizados mais semelhança da letra. Avisa, nunca junta sozinho | P1, R10    |
| Versões                      | Cópia ligada à mesma música                                                        | P2, R21    |
| Perfil musical               | Compasso, duração, afinação, nível, além do que já existe                          | P1/P2, R21 |
| Importar em lote             | Vários `.cho` e `.txt` de uma vez                                                  | P1, R12    |

### Visualizador

| Item                     | Avaliação                                                                                  | Decisão         |
| ------------------------ | ------------------------------------------------------------------------------------------ | --------------- |
| Alinhamento              | Acorde solto sobre a letra. Só pede espaço quando encosta no próximo. Provado no protótipo | P0/P1, R06, R07 |
| Seções e repetições      | Fita e "2 vezes" preservado                                                                | P0/P1, R02, R07 |
| Graus e Nashville        | Determinístico, a partir do tom. Romano é outra grafia do mesmo dado                       | P2, R23         |
| Substituições harmônicas | Tabela com função tonal, na folha do acorde. Precisa revisão de um músico                  | P3              |
| Diagramas ao tocar       | Motor já existe                                                                            | P1, R07         |
| Duas colunas             | Só a partir de 900 dp, virando página                                                      | P2, R24         |
| Rolagem por BPM          | Pela **duração**, ajustável em %. BPM sozinho não diz quantas linhas passam                | P1, R07         |
| Anotações                | Texto preso à linha primeiro. Desenho livre depois                                         | P2, R25         |

### Importação

| Item             | Avaliação                                                                       | Decisão |
| ---------------- | ------------------------------------------------------------------------------- | ------- |
| Site             | Colar, compartilhar ou navegador visível. Sem contornar bloqueio                | P0, R04 |
| ChordPro         | Ler e escrever arquivos                                                         | P1, R12 |
| Foto             | Manter ML Kit. Investir na **revisão** e em marcar trechos duvidosos            | P2, R28 |
| PDF              | Exportar com `expo-print`. Importar como imagem de cada página para o mesmo OCR | P2 / P3 |
| Título, tom, BPM | Título e tom sim, como sugestão. BPM só se estiver escrito                      | P1, R12 |

### Repertórios e equipes

| Item                              | Avaliação                                                                  | Decisão |
| --------------------------------- | -------------------------------------------------------------------------- | ------- |
| Arrastar, duplicar, duração, nota | Uso semanal, risco baixo                                                   | P1, R11 |
| Ordem de seções por repertório    | Guardar a sequência no item do repertório. A cifra original não muda       | P2, R26 |
| Arquivo, QR, PDF                  | Arquivo para tudo. QR só para listas pequenas ou para apontar a rede local | P2, R22 |
| Equipe com papéis                 | Sem servidor: nomes e funções dentro do arquivo                            | P2, R26 |
| Sincronização e permissões        | Exige conta e servidor. Só com demanda comprovada                          | P3, R27 |

### Ferramentas

| Ferramenta                           | Valor | Viabilidade offline | Decisão                                                   |
| ------------------------------------ | ----- | ------------------- | --------------------------------------------------------- |
| Afinador e afinações próprias        | Alto  | Total               | Existe. Próprias em P2                                    |
| Metrônomo e tap tempo                | Alto  | Total               | P1, R13                                                   |
| Dicionário de acordes                | Alto  | Total               | P1, R17                                                   |
| Campo harmônico                      | Médio | Total               | P2, dentro do dicionário                                  |
| Escalas e braço virtual              | Médio | Total               | P3, uma tela só                                           |
| Círculo das quintas                  | Baixo | Total               | Só como ajuda ao escolher tom                             |
| Identificar tonalidade               | Médio | Total               | P1, a partir dos **acordes escritos**                     |
| Gerador e transposição de progressão | Baixo | Total               | Uma cifra só de acordes já faz isso. Não criar ferramenta |
| Treino auditivo                      | Médio | Total               | P3                                                        |
| Looper                               | Médio | Depende da latência | P3, só depois de medir em aparelhos                       |

### Recursos inteligentes

| Recurso                           | Solução escolhida                                          | IA? | Onde      |
| --------------------------------- | ---------------------------------------------------------- | --- | --------- |
| Sugerir tom                       | Pontuar acordes contra os 24 campos harmônicos             | Não | Local     |
| Organizar cifra e achar estrutura | Regras e repetição de blocos                               | Não | Local     |
| Simplificar e sugerir digitação   | Regras com custo ergonômico                                | Não | Local     |
| Sugerir exercício                 | Troca mais lenta do histórico                              | Não | Local     |
| Música por nível                  | Número de acordes, pestanas e trocas por minuto            | Não | Local     |
| Reconhecer acorde ao vivo         | Croma com janela longa, limitado ao acorde esperado        | Não | Local     |
| Transcrever áudio polifônico      | Basic Pitch (Apache 2.0, modelo de cerca de 1 MB) [31][32] | Sim | Local, P3 |
| Cifra muito desorganizada         | Modelo de linguagem, opcional                              | Sim | Externo   |
| Separar instrumentos              | Modelos grandes, GPU                                       | Sim | Externo   |

**Serviços externos (H, sem cotação):** limpar uma cifra por modelo de linguagem deve custar frações de centavo de dólar e levar segundos. Separar uma faixa deve custar centavos de dólar e levar de dezenas de segundos a minutos. Ambos exigem servidor próprio para guardar chaves, consentimento antes do envio e cuidado com letras protegidas. **Recomendação:** nenhum dos dois em 2027. Bases de acompanhamento podem ser geradas localmente por síntese a partir da cifra (O14).

## Parte 2. Dezesseis oportunidades novas

| #   | Oportunidade                                                                       | Problema                                | Público                   | Diferencial                                | Compl. | Custo | Depende de | Offline | Impacto | Evidência                                            |
| --- | ---------------------------------------------------------------------------------- | --------------------------------------- | ------------------------- | ------------------------------------------ | ------ | ----- | ---------- | ------- | ------- | ---------------------------------------------------- |
| O1  | **Fita da música**: mapa proporcional tocável                                      | Achar o refrão rolando                  | Todos                     | Navegação e identidade no mesmo elemento   | M      | 2     | R02        | Sim     | Alto    | E: sem navegação por seção                           |
| O2  | **Do erro ao exercício**: resultado abre só a troca lenta, 10% mais devagar        | Nota não diz o que fazer                | Iniciante, intermediário  | Treina a **sua** cifra                     | M      | 2     | R18, R20   | Sim     | Alto    | E: A9                                                |
| O3  | **Checagem antes do palco**: bateria, brilho, não perturbe, pedal, músicas sem tom | Surpresa ao vivo                        | Profissional, louvor      | Lista em 10 segundos                       | B      | 1     | R08        | Sim     | Alto    | F [20][21]: tela apaga, notificações, pedal dorme    |
| O4  | **Página pelo último verso**: o pedal nunca corta uma linha                        | Virar página perde o fio                | Pedal, tablet             | Avanço por conteúdo, não por altura fixa   | B      | 0,5   | R08        | Sim     | Alto    | Protótipo funcional. F [9]: meia página é valorizada |
| O5  | **Calculadora de capo**: qual capo dá as formas mais fáceis neste tom              | Tom da voz cai em pestanas              | Cantor, iniciante         | Junta tom, capo e dificuldade              | B      | 1     | R17        | Sim     | Alto    | E: capo hoje exige tentativa                         |
| O6  | **Tom de cada voz**: guarda "Ana em A, João em E" por música                       | Troca de cantor muda tudo               | Louvor, banda             | Escolher a pessoa ajusta o tom             | B      | 1     | R21        | Sim     | Alto    | H, a validar em entrevista                           |
| O7  | **Lista de trocas novas** do próximo repertório                                    | Não saber o que estudar                 | Louvor, estudante         | Liga repertório e treino                   | M      | 1,5   | R11, R20   | Sim     | Alto    | Lacuna 2 do doc 02                                   |
| O8  | **Pasta aberta**: cópia automática em pasta escolhida, em ChordPro legível         | Medo de perder tudo                     | Todos                     | Dados do usuário, sem conta                | M      | 2     | R01        | Sim     | Alto    | E: A7. F [1]: listas duplicadas                      |
| O9  | **Receber sem duplicar**: compara e pergunta "manter a sua ou a nova?"             | Importar cria cópias                    | Banda                     | Histórico simples do que mudou             | M      | 2     | R22        | Sim     | Médio   | E: `sharing.ts` sempre duplica                       |
| O10 | **Leitura por função**: cantor vê letra, baixista vê baixos, violão vê tudo        | A mesma folha não serve a todos         | Banda                     | Uma cifra, várias visões                   | B      | 1     | R07        | Sim     | Médio   | E: "só letra" já existe                              |
| O11 | **Tocar junto** na rede local, sem internet                                        | Líder pula o refrão e a equipe se perde | Banda, louvor             | Seção atual em todos os aparelhos          | A      | 5     | R07, R27   | Sim*    | Alto    | F: SongBook oferece algo parecido                    |
| O12 | **Cavaquinho e cordas brasileiras** de primeira classe                             | Apps tratam só violão                   | Samba, choro, professores | Diagramas, afinações e levadas próprias    | M      | 2     | R17        | Sim     | Médio   | E: já há base de cavaquinho. H: tamanho do público   |
| O13 | **Tarefa do professor**: arquivo com trecho, andamento e meta                      | Exercício se perde na mensagem          | Professor, estudante      | Volta com o resultado                      | M      | 2     | R20, R22   | Sim     | Médio   | H, a validar                                         |
| O14 | **Acompanhamento da sua cifra**: baixo e bateria simples sintetizados              | Praticar sozinho é seco                 | Todos que estudam         | Original e local, sem direito de terceiros | A      | 4     | R19        | Sim     | Médio   | F [5]: tocar com base é o apelo do Moises            |
| O15 | **Diário do ensaio**: nota de voz ou texto presa a uma seção                       | "O que a gente combinou?"               | Banda, louvor             | Anotação volta na hora certa               | M      | 2     | R25        | Sim     | Médio   | H, a validar                                         |
| O16 | **Acesso sem ver a tela**: treino e afinador por som e TalkBack                    | Afinadores excluem pessoas cegas        | Baixa visão, cegos        | Guia sonora de afinação                    | M      | 2     | R15        | Sim     | Médio   | F [14]: reclamação explícita                         |

\* Precisa de rede local, não de internet.

## A combinação que diferencia

**Fita + repertório + treino.** O repertório de domingo gera a lista de trocas novas (O7), cada uma abre o trecho certo pela fita (O1), o resultado vira o próximo exercício (O2), e no palco a mesma fita mostra onde você está. Nenhuma fonte lida mostra concorrente com esse caminho completo (**H**).
