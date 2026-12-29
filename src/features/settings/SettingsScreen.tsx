import { useState } from 'react';
import Constants from 'expo-constants';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Disclosure,
  Button,
  MAX_CONTENT_WIDTH,
  SegmentedControl,
  Stepper,
  SwitchRow,
} from '../../components';
import { logError } from '../../services/errors';
import { fonts, spacing, useTheme } from '../../theme';
import { BackupSection } from '../backup/components/BackupSection';
import { CHORD_INSTRUMENTS, type ChordInstrumentId } from '../chords/diagrams';
import { DEFAULT_A4, MAX_A4, MIN_A4 } from '../tuner/frequency';
import { DEFAULT_SETTINGS, FONT_SIZE_RANGE, type ThemeMode } from './settings';
import { useSettings } from './SettingsProvider';

/** Also given to Google Play. The page is `site/privacidade/index.html`. */
const PRIVACY_POLICY_URL = 'https://felipednegredo.github.io/ChordSet/privacidade/';

async function openPrivacyPolicy() {
  try {
    await Linking.openURL(PRIVACY_POLICY_URL);
  } catch (error) {
    logError('openPrivacyPolicy', error);
    Alert.alert('Não foi possível abrir o navegador', `A política está em ${PRIVACY_POLICY_URL}`);
  }
}

export function SettingsScreen() {
  const { colors } = useTheme();
  const { settings, updateSettings } = useSettings();
  const size = settings.sheetFontSize;
  const version = Constants.expoConfig?.version ?? '—';

  const confirmReset = () =>
    Alert.alert('Restaurar ajustes padrão?', 'Suas cifras e repertórios não mudam.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Restaurar', onPress: () => updateSettings(DEFAULT_SETTINGS) },
    ]);

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Section title="Tema">
        <SegmentedControl<ThemeMode>
          options={[
            { value: 'system', label: 'Sistema' },
            { value: 'dark', label: 'Escuro' },
            { value: 'light', label: 'Claro' },
          ]}
          value={settings.themeMode}
          onChange={(themeMode) => updateSettings({ themeMode })}
        />
      </Section>

      <Section title="Tamanho da letra nas cifras">
        <Stepper
          value={`${settings.sheetFontSize}`}
          onDecrement={() => updateSettings({ sheetFontSize: settings.sheetFontSize - FONT_SIZE_RANGE.step })}
          onIncrement={() => updateSettings({ sheetFontSize: settings.sheetFontSize + FONT_SIZE_RANGE.step })}
          decrementDisabled={settings.sheetFontSize <= FONT_SIZE_RANGE.min}
          incrementDisabled={settings.sheetFontSize >= FONT_SIZE_RANGE.max}
          decrementLabel="Diminuir fonte"
          incrementLabel="Aumentar fonte"
        />
        <View>
          <AppText style={[styles.sampleChord, { fontSize: size, lineHeight: size * 1.2 }]} color="chord">
            G
          </AppText>
          <AppText style={{ fontSize: size, lineHeight: size * 1.35 }}>Grande é o Senhor</AppText>
        </View>
      </Section>

      <Section title="Diagramas de acordes">
        <SegmentedControl<ChordInstrumentId>
          options={CHORD_INSTRUMENTS.map((instrument) => ({ value: instrument.id, label: instrument.name }))}
          value={settings.chordInstrument}
          onChange={(chordInstrument) => updateSettings({ chordInstrument })}
        />
        <View>
          <SwitchRow
            label="Mostrar no início da cifra"
            value={settings.showDiagrams}
            onChange={(showDiagrams) => updateSettings({ showDiagrams })}
          />
          <SwitchRow
            label="Desenhar para canhoto"
            value={settings.leftHanded}
            onChange={(leftHanded) => updateSettings({ leftHanded })}
          />
          <SwitchRow
            label="Simplificar acordes"
            value={settings.simplifyChords}
            onChange={(simplifyChords) => updateSettings({ simplifyChords })}
          />
        </View>
      </Section>

      <Section title="Afinador">
        <Stepper
          label="Referência A4"
          value={`${settings.a4Reference} Hz`}
          onDecrement={() => updateSettings({ a4Reference: settings.a4Reference - 1 })}
          onIncrement={() => updateSettings({ a4Reference: settings.a4Reference + 1 })}
          decrementDisabled={settings.a4Reference <= MIN_A4}
          incrementDisabled={settings.a4Reference >= MAX_A4}
          decrementLabel="Diminuir referência"
          incrementLabel="Aumentar referência"
        />
        {settings.a4Reference !== DEFAULT_A4 ? (
          <Button
            label="Voltar para 440 Hz"
            variant="ghost"
            onPress={() => updateSettings({ a4Reference: DEFAULT_A4 })}
          />
        ) : null}
        <SwitchRow
          label="Vibrar quando afinado"
          value={settings.tunerHaptics}
          onChange={(tunerHaptics) => updateSettings({ tunerHaptics })}
        />
      </Section>

      <Section title="Cópia de segurança">
        <BackupSection />
      </Section>

      <Button label="Restaurar ajustes padrão" variant="secondary" onPress={confirmReset} />
      <Button
        label="Política de privacidade"
        icon="open-outline"
        variant="ghost"
        onPress={() => void openPrivacyPolicy()}
      />

      <AppText variant="caption" color="textMuted" align="center">
        ChordSet {version}. Funciona sem internet. Suas cifras não passam por nenhum servidor do ChordSet.
      </AppText>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(title === 'Tema');
  return (
    <Disclosure title={title} open={open} onToggle={() => setOpen(!open)}>
      <View style={styles.section}>{children}</View>
    </Disclosure>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.sm,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingBottom: spacing.xxxl,
  },
  section: { gap: spacing.md, alignItems: 'stretch' },
  sampleChord: { fontFamily: fonts.condensed },
});
