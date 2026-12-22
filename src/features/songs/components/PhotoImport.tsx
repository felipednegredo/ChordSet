import { requireOptionalNativeModule } from 'expo';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Platform, StyleSheet, View } from 'react-native';

import { AppText, Button, IconButton, SegmentedControl } from '../../../components';
import { spacing, useTheme } from '../../../theme';
import { assemblePhotoPages, readPhotoPage, type PhotoPage, type PhotoWord } from '../photoImport';

const recognizer = requireOptionalNativeModule<{ readWords(uri: string): Promise<PhotoWord[]> }>(
  'ChordPhoto',
);

/** Reading photos needs a native module, present only in the Android app. */
export const canReadPhotos = Platform.OS === 'android' && recognizer !== null;

export type PhotoSong = ReturnType<typeof assemblePhotoPages>;

interface PageWithPhoto {
  page: PhotoPage;
  uri: string;
}

/** Reads photos of a cifra. The text is corrected in the form itself, next to the other fields. */
export function PhotoImport({ onImport }: { onImport: (song: PhotoSong) => void }) {
  const { colors } = useTheme();
  const inFlight = useRef(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [pages, setPages] = useState<PageWithPhoto[]>([]);
  const [layout, setLayout] = useState<'columns' | 'linear'>('linear');
  if (!recognizer) return null;
  const busy = progress !== null;
  const hasColumns = pages.some(({ page }) => page.columns.length > 1);

  const moveUp = (index: number) =>
    setPages((previous) => {
      const next = [...previous];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });

  const pickPhotos = async (camera: boolean) => {
    if (!camera)
      return ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        orderedSelection: true,
        quality: 1,
      });
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (permission.granted) return ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
    Alert.alert(
      'Permita o acesso à câmera',
      'Você também pode escolher uma foto da galeria.',
      permission.canAskAgain
        ? undefined
        : [
            { text: 'Voltar', style: 'cancel' },
            { text: 'Abrir ajustes', onPress: () => void Linking.openSettings() },
          ],
    );
    return null;
  };

  const read = async (camera: boolean) => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const result = await pickPhotos(camera);
      if (!result || result.canceled) return;
      const batch: PageWithPhoto[] = [];
      let failures = 0;
      for (const [index, { uri }] of result.assets.entries()) {
        setProgress({ current: index + 1, total: result.assets.length });
        try {
          const page = readPhotoPage(await recognizer.readWords(uri));
          if (page.columns.some((column) => column.trim())) batch.push({ page, uri });
          else failures += 1;
        } catch {
          failures += 1;
        }
      }
      setPages((previous) => {
        const next = [...previous, ...batch];
        if (!previous.length && next.every(({ page }) => page.number !== undefined))
          next.sort((a, b) => a.page.number! - b.page.number!);
        return next;
      });
      if (failures)
        Alert.alert(
          failures === 1 ? 'Uma foto ficou sem leitura' : `${failures} fotos ficaram sem leitura`,
          'Fotografe de novo com a folha inteira no quadro, boa luz e sem sombra.',
        );
    } catch {
      Alert.alert('Não foi possível ler a foto', 'Tente outra foto com a folha inteira e o texto em foco.');
    } finally {
      inFlight.current = false;
      setProgress(null);
    }
  };

  return (
    <View style={styles.group}>
      {pages.map(({ page, uri }, index) => (
        <View key={uri} style={[styles.page, { borderBottomColor: colors.line }]}>
          <Image source={{ uri }} style={[styles.photo, { backgroundColor: colors.raised }]} />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{`Página ${index + 1}`}</AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={2}>
              {page.metadata.title ?? page.columns[0].trim().replace(/\s+/g, ' ')}
            </AppText>
          </View>
          {index > 0 ? (
            <IconButton
              icon="arrow-up"
              onPress={() => moveUp(index)}
              disabled={busy}
              accessibilityLabel={`Mover página ${index + 1} para cima`}
            />
          ) : null}
          <IconButton
            icon="trash-outline"
            onPress={() => setPages((previous) => previous.filter((_, i) => i !== index))}
            disabled={busy}
            accessibilityLabel={`Remover página ${index + 1}`}
          />
        </View>
      ))}
      {hasColumns ? (
        <SegmentedControl
          value={layout}
          onChange={setLayout}
          options={[
            { value: 'linear', label: 'Texto corrido' },
            { value: 'columns', label: 'Colunas da foto' },
          ]}
        />
      ) : null}
      {progress ? (
        <View style={styles.progress}>
          <ActivityIndicator color={colors.text} />
          <AppText accessibilityLiveRegion="polite">
            {progress.total > 1 ? `Lendo a foto ${progress.current} de ${progress.total}` : 'Lendo a foto'}
          </AppText>
        </View>
      ) : null}
      {pages.length > 0 ? (
        <Button
          label="Usar o texto lido"
          icon="checkmark"
          disabled={busy}
          onPress={() => {
            onImport(
              assemblePhotoPages(
                pages.map(({ page }) => page),
                hasColumns && layout === 'columns',
              ),
            );
            setPages([]);
          }}
        />
      ) : (
        <AppText color="textMuted">
          Folha inteira no quadro, boa luz e sem sombra. A foto é lida no aparelho.
        </AppText>
      )}
      <View style={styles.sources}>
        <Button
          label={pages.length ? 'Mais uma' : 'Fotografar'}
          icon="camera-outline"
          variant="secondary"
          style={styles.flex}
          onPress={() => void read(true)}
          disabled={busy}
        />
        <Button
          label="Galeria"
          icon="images-outline"
          variant="secondary"
          style={styles.flex}
          onPress={() => void read(false)}
          disabled={busy}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: spacing.md },
  page: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  photo: { width: 48, height: 64 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  sources: { flexDirection: 'row', gap: spacing.md },
});
