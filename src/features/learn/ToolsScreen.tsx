import { useAudioPlayer } from 'expo-audio';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View, Pressable } from 'react-native';
import {
  AppText,
  Screen,
  ScreenHeader,
  Button,
  Chip,
  Stepper,
  Disclosure,
  SegmentedControl,
} from '../../components';
import { useTheme } from '../../theme';
import {
  getChordInstrument,
  MAJOR_KEYS,
  spellRoot,
  mod12,
  semitoneToNote,
  CHORD_INSTRUMENTS,
} from '../chords';
import { useSettings } from '../settings/SettingsProvider';
import { RhythmPanel } from '../rhythm/components/RhythmPanel';

const wrap = { flexDirection: 'row', gap: 8, flexWrap: 'wrap' } as const;
const intervals = [0, 2, 4, 5, 7, 9, 11];
const qualities = ['', 'm', 'm', '', '', 'm', '°'];
function Neck() {
  const { colors } = useTheme();
  const { settings, updateSettings } = useSettings();
  const [root, setRoot] = useState(0);
  const [capo, setCapo] = useState(0);
  const [picked, setPicked] = useState('');
  const { strings } = getChordInstrument(settings.chordInstrument);
  const router = useRouter();
  const scale = intervals.map((i) => spellRoot(mod12(i + root), MAJOR_KEYS[root]));
  const frets = Array.from({ length: 13 }, (_, i) => (settings.leftHanded ? 12 - i : i));
  return (
    <>
      <SegmentedControl
        options={CHORD_INSTRUMENTS.map((i) => ({ value: i.id, label: i.name }))}
        value={settings.chordInstrument}
        onChange={(chordInstrument) => {
          setPicked('');
          updateSettings({ chordInstrument });
        }}
      />
      <Stepper
        label="Tom maior"
        value={scale[0]}
        decrementLabel="Descer semitom"
        incrementLabel="Subir semitom"
        onDecrement={() => setRoot(mod12(root - 1))}
        onIncrement={() => setRoot(mod12(root + 1))}
      />
      <AppText variant="label">Campo harmônico · Toque para ver o acorde</AppText>
      <View style={wrap}>
        {scale.map((n, i) => {
          const chord = n + qualities[i];
          return (
            <Chip
              key={n}
              label={chord}
              onPress={() => router.push({ pathname: '/chords', params: { chord } })}
            />
          );
        })}
      </View>
      <Stepper
        label="Capotraste"
        value={capo ? 'Casa ' + capo : 'Sem capo'}
        decrementDisabled={!capo}
        incrementDisabled={capo === 10}
        decrementLabel="Diminuir capo"
        incrementLabel="Aumentar capo"
        onDecrement={() => setCapo(capo - 1)}
        onIncrement={() => {
          setPicked('');
          setCapo(capo + 1);
        }}
      />
      <AppText>
        Para soar em {scale[0]}, use formas de {MAJOR_KEYS[mod12(root - capo)]}. As casas abaixo mostram as
        notas reais.
      </AppText>
      <ScrollView horizontal>
        <View>
          <View style={wrap}>
            {frets.map((f) => (
              <AppText variant="label" align="center" key={f} style={{ width: 48 }}>
                {f === 0 ? 'Solta' : f}
              </AppText>
            ))}
          </View>
          {[...strings].reverse().map((midi, i) => (
            <View key={i} style={{ ...wrap, marginTop: 4 }}>
              {frets.map((f) => {
                const degree = intervals.indexOf(mod12(midi + f - root)),
                  n = scale[degree] ?? semitoneToNote(midi + f, 'flat'),
                  active = degree >= 0,
                  label = `${i + 1}ª corda · ${f ? 'casa ' + f : 'solta'} · ${n}`;
                return (
                  <Pressable
                    key={f}
                    disabled={f < capo}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    onPress={() => setPicked(label)}
                    style={{
                      width: 48,
                      minHeight: 48,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 8,
                      backgroundColor:
                        n === scale[0] ? colors.chord : active ? colors.raised : colors.surface,
                      opacity: f < capo ? 0.2 : 1,
                      borderWidth: 1,
                      borderColor: picked === label ? colors.text : 'transparent',
                    }}
                  >
                    <AppText
                      variant="label"
                      color={n === scale[0] ? 'onTape' : active ? 'text' : 'textMuted'}
                    >
                      {n}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
      <AppText accessibilityLiveRegion="polite">
        {picked || 'Toque em uma casa. A tônica aparece em âmbar.'}
      </AppText>
    </>
  );
}
function Ear() {
  const players = [
    useAudioPlayer(require('../../../assets/reference.wav')),
    useAudioPlayer(require('../../../assets/third.wav')),
    useAudioPlayer(require('../../../assets/fifth.wav')),
  ];
  const [target, setTarget] = useState(() => Math.floor(Math.random() * 3));
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const labels = ['Dó', 'Mi', 'Sol'];
  async function play(index: number) {
    setBusy(true);
    try {
      players.forEach((p) => p.pause());
      const player = players[index];
      await player.seekTo(0);
      player.play();
    } catch {
      setAnswer('Não foi possível tocar o som.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <AppText>Ouça o dó de referência e identifique a segunda nota.</AppText>
      <Button label="Referência · Dó" variant="secondary" disabled={busy} onPress={() => play(0)} />
      <Button label="Ouvir desafio" disabled={busy} onPress={() => play(target)} />
      <View style={wrap}>
        {labels.map((n, i) => (
          <Chip
            key={n}
            label={n}
            onPress={() =>
              setAnswer(i === target ? 'Acertou! Era ' + n + '.' : 'Tente outra vez. Compare as alturas.')
            }
          />
        ))}
      </View>
      <AppText accessibilityLiveRegion="polite">{answer}</AppText>
      <Button
        label="Novo desafio"
        variant="ghost"
        onPress={() => {
          setTarget(Math.floor(Math.random() * 3));
          setAnswer('');
        }}
      />
    </>
  );
}
export function ToolsScreen() {
  const router = useRouter();
  const [panel, setPanel] = useState('');
  const [rhythm, setRhythm] = useState('D- D- D- D-');
  const [tempo, setTempo] = useState<number | null>(80);
  useFocusEffect(useCallback(() => () => setPanel(''), []));
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <ScreenHeader title="Ferramentas" />
        <Button label="Afinador" icon="pulse-outline" onPress={() => router.push('/tuner')} />
        <Button
          label="Dicionário de acordes"
          icon="book-outline"
          variant="secondary"
          onPress={() => router.push('/chords')}
        />
        {['Metrônomo e ritmo', 'Braço interativo', 'Treino auditivo'].map((name, i) => (
          <Disclosure
            key={name}
            title={name}
            summary={
              ['Pulso visual e levadas', 'Escala maior, campo harmônico e capo', 'Reconhecer notas'][i]
            }
            open={panel === name}
            onToggle={() => setPanel(panel === name ? '' : name)}
          >
            {panel === name &&
              (i === 0 ? (
                <RhythmPanel
                  rhythm={rhythm}
                  tempo={tempo}
                  onChange={(r, b) => {
                    setRhythm(r);
                    setTempo(b);
                  }}
                />
              ) : i === 1 ? (
                <Neck />
              ) : (
                <Ear />
              ))}
          </Disclosure>
        ))}
      </ScrollView>
    </Screen>
  );
}
