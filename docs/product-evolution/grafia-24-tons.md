# Grafia dos acordes nos 24 tons

Tabela gerada pelo código do app (`src/features/chords/spelling.ts`) para **revisão por um músico**. Falta essa revisão para fechar o aceite da R03.

O que conferir: a escrita (Bb ou A#), não o som. As alturas já são testadas por programa.

Três escolhas que merecem atenção:

- **F# maior**, e não Gb. O VII grau sai como **E#°**, como pede a armadura.
- **Ebm**, e não D#m. O VI grau sai como **Cb**.
- Fora do tom, notas como Fb e E# são evitadas: em Ab, o bVI aparece como **E**. Pelo mesmo motivo, em E o baixo sai como **C#/F**, e não C#/E#.

## Tons maiores

| Tom    | I   | II  | III | IV  | V   | VI  | VII | bII | bIII | #IV° | bVI | bVII | III/baixo na 3ª | VI/baixo na 3ª |
| ------ | --- | --- | --- | --- | --- | --- | --- | --- | ---- | ---- | --- | ---- | --------------- | -------------- |
| **C**  | C   | Dm  | Em  | F   | G   | Am  | B°  | Db  | Eb   | F#°  | Ab  | Bb   | E/G#            | A/C#           |
| **Db** | Db  | Ebm | Fm  | Gb  | Ab  | Bbm | C°  | D   | E    | G°   | A   | B    | F/A             | Bb/D           |
| **D**  | D   | Em  | F#m | G   | A   | Bm  | C#° | Eb  | F    | G#°  | Bb  | C    | F#/A#           | B/D#           |
| **Eb** | Eb  | Fm  | Gm  | Ab  | Bb  | Cm  | D°  | E   | Gb   | A°   | B   | Db   | G/B             | C/E            |
| **E**  | E   | F#m | G#m | A   | B   | C#m | D#° | F   | G    | A#°  | C   | D    | G#/C            | C#/F           |
| **F**  | F   | Gm  | Am  | Bb  | C   | Dm  | E°  | Gb  | Ab   | B°   | Db  | Eb   | A/C#            | D/F#           |
| **F#** | F#  | G#m | A#m | B   | C#  | D#m | E#° | G   | A    | C°   | D   | E    | A#/D            | D#/G           |
| **G**  | G   | Am  | Bm  | C   | D   | Em  | F#° | Ab  | Bb   | C#°  | Eb  | F    | B/D#            | E/G#           |
| **Ab** | Ab  | Bbm | Cm  | Db  | Eb  | Fm  | G°  | A   | B    | D°   | E   | Gb   | C/E             | F/A            |
| **A**  | A   | Bm  | C#m | D   | E   | F#m | G#° | Bb  | C    | D#°  | F   | G    | C#/F            | F#/A#          |
| **Bb** | Bb  | Cm  | Dm  | Eb  | F   | Gm  | A°  | B   | Db   | E°   | Gb  | Ab   | D/F#            | G/B            |
| **B**  | B   | C#m | D#m | E   | F#  | G#m | A#° | C   | D    | F°   | G   | A    | D#/G            | G#/C           |

## Tons menores

| Tom     | I   | II  | III | IV  | V   | VI  | VII | V maior | VII° | bII | IV/baixo na 3ª | I/baixo na 3ª |
| ------- | --- | --- | --- | --- | --- | --- | --- | ------- | ---- | --- | -------------- | ------------- |
| **Cm**  | Cm  | D°  | Eb  | Fm  | Gm  | Ab  | Bb  | G       | B°   | Db  | F/A            | C/E           |
| **C#m** | C#m | D#° | E   | F#m | G#m | A   | B   | G#      | C°   | D   | F#/A#          | C#/F          |
| **Dm**  | Dm  | E°  | F   | Gm  | Am  | Bb  | C   | A       | C#°  | Eb  | G/B            | D/F#          |
| **Ebm** | Ebm | F°  | Gb  | Abm | Bbm | Cb  | Db  | Bb      | D°   | E   | Ab/C           | Eb/G          |
| **Em**  | Em  | F#° | G   | Am  | Bm  | C   | D   | B       | D#°  | F   | A/C#           | E/G#          |
| **Fm**  | Fm  | G°  | Ab  | Bbm | Cm  | Db  | Eb  | C       | E°   | Gb  | Bb/D           | F/A           |
| **F#m** | F#m | G#° | A   | Bm  | C#m | D   | E   | C#      | F°   | G   | B/D#           | F#/A#         |
| **Gm**  | Gm  | A°  | Bb  | Cm  | Dm  | Eb  | F   | D       | F#°  | Ab  | C/E            | G/B           |
| **G#m** | G#m | A#° | B   | C#m | D#m | E   | F#  | D#      | G°   | A   | C#/F           | G#/C          |
| **Am**  | Am  | B°  | C   | Dm  | Em  | F   | G   | E       | G#°  | Bb  | D/F#           | A/C#          |
| **Bbm** | Bbm | C°  | Db  | Ebm | Fm  | Gb  | Ab  | F       | A°   | B   | Eb/G           | Bb/D          |
| **Bm**  | Bm  | C#° | D   | Em  | F#m | G   | A   | F#      | A#°  | C   | E/G#           | B/D#          |
