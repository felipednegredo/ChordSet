# Evolução do ChordSet

Estudo de produto feito em 22/12/2026 sobre o commit `5d311c1`. Nenhum código do aplicativo foi alterado.

**Comece por [15-executive-summary.md](15-executive-summary.md)** e abra o [protótipo navegável](assets/prototipos/index.html) no navegador (arquivo local, funciona sem internet).

| Documento                                                      | Responde                                              |
| -------------------------------------------------------------- | ----------------------------------------------------- |
| [01 Auditoria](01-current-state-audit.md)                      | O que existe, funciona, falha ou falta                |
| [02 Mercado](02-market-research.md)                            | Reclamações, preços e lacunas                         |
| [03 Concorrentes](03-competitor-analysis.md)                   | Matriz comparativa                                    |
| [04 Jornadas](04-user-journeys.md)                             | Nove perfis e oito situações reais                    |
| [05 UX e UI](05-ux-ui-audit.md)                                | Problemas por tela e três direções visuais            |
| [06 Design system](06-design-system.md)                        | Tokens, componentes e uso                             |
| [07 Oportunidades](07-feature-opportunities.md)                | Avaliação por área e 16 oportunidades novas           |
| [08 Áudio](08-musical-audio-research.md)                       | Técnicas, experimentos e limites                      |
| [09 Arquitetura da informação](09-information-architecture.md) | Abas e mapa de navegação                              |
| [10 Arquitetura técnica](10-technical-architecture.md)         | Dados, áudio, OCR, bibliotecas, desempenho            |
| [11 Roadmap](11-product-roadmap.md)                            | Prioridades P0 a P3 e 12 meses                        |
| [12 Testes](12-testing-strategy.md)                            | Riscos de regressão e cobertura                       |
| [13 Plano de implementação](13-implementation-plan.md)         | Ficha de cada recomendação (R01 a R28), com aceitação |
| [14 Referências](14-references.md)                             | Fontes, datas e qualidade                             |

## Como ler as afirmações

| Marca | Significado                                                   |
| ----- | ------------------------------------------------------------- |
| **E** | Evidência: lida no código, executada ou medida neste estudo   |
| **F** | Fonte externa, listada em 14. Quase todas via resumo de busca |
| **H** | Hipótese ou estimativa, ainda sem validação                   |
| **P** | Proposta                                                      |

## Pasta `assets/`

- `prototipos/`: `index.html` (atual × proposta, cinco tamanhos), `app.html` (14 telas), `direcoes.html` (três direções).
- `screenshots/`: `android/`, `atual/`, `proposta/`, `comparacoes/`, `direcoes/`.
- `wireframes/wireframes.svg`: estrutura das telas-chave.
- `evidencias/`: scripts e resultados dos experimentos (salvos como `.txt` para não entrarem no lint nem no Jest).

## Limitações do estudo

1. **O app não rodou em aparelho real.** Uma passagem pelas telas principais foi feita em emulador Android 11, sem aceleração e sem áudio (`assets/screenshots/android/`). As demais capturas são do código real rodando via `react-native-web` no Chromium. Microfone, OCR, vibração, WebView, brilho, bateria e TalkBack ligado não foram testados.
2. **Páginas oficiais dos concorrentes não abriram** (rede restrita). Preços e notas vêm de resumos de busca e às vezes divergem.
3. **Reddit e YouTube:** as buscas não devolveram tópicos utilizáveis. Não há evidência dessas fontes.
4. **Não houve entrevistas.** Perfis e jornadas são hipóteses apoiadas em avaliações públicas e na leitura do produto.
5. **Áudio testado só com som sintético.** Os números comparam algoritmos entre si e não preveem o resultado com um violão real.
6. O protótipo simula o microfone. Transposição, capo, graus, rolagem, trava, teclas de pedal, busca, conversão de texto e metrônomo funcionam nele ([23 verificações](assets/evidencias/teste-prototipo-resultado.txt)).
