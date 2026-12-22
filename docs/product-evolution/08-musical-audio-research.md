# 08. Pesquisa de áudio

## Resumo

- **YIN atende bem o afinador.** Manter.
- **YIN não reconhece acordes.** Ele procura uma única frequência. Acorde exige várias ao mesmo tempo.
- O reconhecedor de acordes atual já usa outra técnica (croma por Goertzel), mas com janela curta demais. **Trocar a janela resolve a maior parte do problema no teste sintético.**
- Nenhuma dependência nova é necessária para esse passo.

## Experimentos

Código e resultados em `assets/evidencias/`. Sinais de corda sintetizados (Karplus-Strong). Medem **algoritmo**, não aparelho.

### Afinador (YIN de `yin.ts`)

| Medida                | Resultado                        |
| --------------------- | -------------------------------- |
| Erro mediano, E2 a G3 | até 0,12 cent                    |
| Erro mediano, B3 e E4 | até 0,32 cent                    |
| Erro mediano, E5      | até 0,74 cent                    |
| Percentil 95          | até 2,3 cents                    |
| Erro de oitava        | 2 quadros em todo o teste        |
| Custo                 | 0,7 a 1,0 ms por análise em Node |

### Acordes: atual e protótipo

Dezoito acordes, dez repetições por condição. "Batida" é o intervalo entre cordas.

| Condição (relação sinal-ruído) | Batida         | Aceita certo: **atual** | Aceita certo: **protótipo** |
| ------------------------------ | -------------- | ----------------------- | --------------------------- |
| 40 dB                          | 3 ms           | 58%                     | 93%                         |
| 40 dB                          | 12 ms          | 36%                     | 92%                         |
| 40 dB                          | 25 ms          | 13%                     | 92%                         |
| 25 dB                          | 3 / 12 / 25 ms | 52 / 38 / 14%           | 93 / 91 / 89%               |
| 15 dB                          | 3 / 12 / 25 ms | 56 / 33 / 16%           | 91 / 90 / 94%               |
| **Aceite indevido** (25 dB)    | variado        | 10 de 586 (1,7%)        | 2 de 586 (0,3%)             |

**Por quê.** A janela atual tem cerca de 95 ms (1.140 amostras a 12 kHz), com resolução próxima de 42 Hz. Na sexta corda, um semitom são 5 Hz. As notas graves se misturam e a regra exige todas presentes.

**Protótipo:** 341 ms, croma por picos espectrais, 60 modelos de acorde. **Ressalvas:** o início de cada acorde foi informado ao protótipo, o que o favorece. Ele ainda erra G7 e D/F# em mais da metade ou perto disso das vezes. A resposta sai cerca de 350 ms após o ataque, não 100. Falta violão real, microfone de celular e sala.

## O que cada técnica permite

| Técnica                           | Mede                  | Precisão                     | Latência típica       | Custo | Uso no ChordSet                                 |
| --------------------------------- | --------------------- | ---------------------------- | --------------------- | ----- | ----------------------------------------------- |
| Autocorrelação                    | 1 nota                | Erra mais oitava             | 50 a 90 ms            | Baixo | Não                                             |
| **YIN**                           | 1 nota                | Muito boa                    | 50 a 90 ms            | Baixo | **Afinador, notas, cordas**                     |
| McLeod (MPM) [29]                 | 1 nota                | Comparável                   | Um pouco menor        | Baixo | Alternativa, sem ganho comprovado aqui          |
| pYIN [26][27]                     | 1 nota com histórico  | Menos erro de oitava         | Maior (decide depois) | Médio | Resultado após o treino, se faltar estabilidade |
| **FFT/STFT**                      | Espectro              | Depende da janela            | 90 a 350 ms           | Médio | **Base única do novo motor**                    |
| CQT [30]                          | Espectro por semitom  | Melhor no grave              | Maior no grave        | Alto  | Só se a FFT longa não bastar                    |
| **Croma/HPCP**                    | 12 classes de nota    | Boa para acorde **esperado** | 250 a 700 ms          | Baixo | **Treino de acordes**                           |
| **Onset**                         | Momento do ataque     | Boa com volume suficiente    | 10 a 30 ms            | Baixo | **Ritmo.** Já existe                            |
| Beat tracking                     | Pulso de uma gravação | Boa em música marcada        | Segundos              | Médio | Não. O app já conhece o BPM do treino           |
| Polifônico (Basic Pitch) [31][32] | Várias notas          | Boa com um instrumento       | Janela longa          | Alto  | P3, análise depois de gravar                    |
| Modelos de altura (SwiftF0) [28]  | 1 nota                | Melhor com muito ruído       | Baixa                 | Médio | Não por enquanto                                |

Latências são ordens de grandeza (**H**), exceto as medidas acima.

## O que dá para avaliar

| Aspecto        | Viável?                    | Como                                       | Com YIN?    | Limite honesto na tela                            |
| -------------- | -------------------------- | ------------------------------------------ | ----------- | ------------------------------------------------- |
| Nota certa     | Sim                        | YIN mais tolerância                        | Sim         | Uma corda por vez                                 |
| Acorde certo   | Sim, contra o **esperado** | Croma com janela longa                     | **Não**     | Não garante cada corda. C e Am7 dividem notas     |
| Ritmo          | Sim, após calibrar         | Onset contra o relógio do áudio            | Não precisa | Cerca de ± 30 ms sem calibração (**H**)           |
| Tempo de troca | Parcial                    | Do último som do acorde A ao primeiro de B | Não         | Mede som, não dedos                               |
| Sustentação    | Parcial                    | Energia harmônica até o próximo ataque     | Só em notas | Eco parece sustentação                            |
| Regularidade   | Sim                        | Dispersão entre ataques                    | Não precisa | Não depende da latência absoluta                  |
| Afinação       | Sim em nota isolada        | YIN                                        | Sim         | Em acorde, só tendência geral                     |
| Clareza        | Fraca                      | Ataque sem harmônicos sugere corda abafada | Não         | Mostrar só com sinal bom. Nunca reprovar por isso |

**Regras de tela (P):** separar as medidas e nunca somar em "/100". Três estados: _reconhecido_, _não bateu_, _sem leitura_. "Sem leitura" não conta como erro. Mostrar a frase de limite no resultado.

## Fontes de erro

- **Latência:** a média de ida e volta no Android era 39 ms em aparelhos populares de 2021 [33]. Sem o modo de baixa latência pode passar de 200 ms [34]. Bluetooth piora muito. Por isso a calibração é por aparelho e por saída de som.
- **Tratamento do microfone:** o `AudioStream` do `expo-audio` usa a fonte `MIC`, em que o fabricante pode aplicar ganho automático e redução de ruído. Não há opção para mudar isso na versão instalada (**E**).
- **Som do próprio metrônomo** entra no microfone. Usar fone, clique em frequência alta ou descartar a janela do clique.
- Ruído, reverberação, cordas velhas e afinação geral diferente de 440 Hz. O treino deve aplicar a referência do afinador.

## Arquitetura de áudio proposta

```mermaid
flowchart LR
  MIC[Microfone<br/>useAudioStream] --> CAP[AudioCapture<br/>uma sessão, buffer circular, relógio]
  CAP --> Y[YIN] --> AF[Afinador]
  Y --> NT[Treino de notas]
  CAP --> O[Onset] --> RT[Ritmo]
  CAP --> F[FFT + croma] --> AC[Treino de acordes]
  O --> AC
  CLK[Relógio do metrônomo] --> RT
  CLK --> SOM[Clique] --> CAL[Calibração] --> RT
```

- **`AudioCapture`** substitui as três capturas atuais. Só uma tela escuta por vez. Para em segundo plano.
- **Analisadores** são funções puras: entram amostras, saem medidas. Já é o estilo do projeto e mantém os testes.
- **Metrônomo:** ver a comparação abaixo.

| Opção para o clique                 | A favor                                           | Contra                                   | Decisão              |
| ----------------------------------- | ------------------------------------------------- | ---------------------------------------- | -------------------- |
| `expo-audio` com clique por timer   | Já instalado                                      | O timer do JavaScript oscila (**H**)     | Só como comparação   |
| `expo-audio` com compasso em loop   | Já instalado, o áudio dita o tempo                | Trocar o BPM exige gerar outro arquivo   | **Testar primeiro**  |
| `react-native-audio-api` 1.0.2 [35] | MIT, agenda com precisão, serve ao acompanhamento | Módulo nativo, tamanho do APK não medido | Se o loop não bastar |

**Teste de decisão (3 dias):** gravar 200 cliques a 120 BPM em três aparelhos. Aceitar desvio de até 5 ms no percentil 95.

## Antes de publicar o novo reconhecedor

Gravar, com autorização, ao menos 3 violões, 3 celulares, 2 ambientes e os 24 acordes mais comuns, com erros propositais. Publicar só se aceitar **85%** dos certos e no máximo **5%** dos errados. Abaixo disso, o treino mostra a medida como experimental.
