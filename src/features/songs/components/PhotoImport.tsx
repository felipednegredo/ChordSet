import { requireOptionalNativeModule } from 'expo';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Alert, Linking, Platform, StyleSheet, View } from 'react-native';

import { AppText, Button, SegmentedControl, TextField } from '../../../components';
import { spacing } from '../../../theme';
import { assemblePhotoPages, readPhotoPage, type PhotoPage, type PhotoWord } from '../photoImport';

const recognizer = requireOptionalNativeModule<{ readWords(uri: string): Promise<PhotoWord[]> }>(
  'ChordPhoto',
);

/** Reading photos needs a native module, present only in the Android app. */
export const canReadPhotos = Platform.OS === 'android' && recognizer !== null;

export type PhotoSong = ReturnType<typeof assemblePhotoPages>;

export function PhotoImport({ onImport }: { onImport: (song: PhotoSong) => void }) {
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [pages, setPages] = useState<PhotoPage[]>([]);
  const [layout, setLayout] = useState<'columns' | 'linear'>('linear');
  const move = (from: number, to: number) =>
    setPages((previous) => {
      const next = [...previous];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  const song = assemblePhotoPages(pages, layout === 'columns');
  if (!recognizer) return null;
  const read = async (camera: boolean) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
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
          return;
        }
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            quality: 1,
          });
      if (result.canceled) return;
      const batch: PhotoPage[] = [];
      let failures = 0;
      for (const asset of result.assets) {
        try {
          const page = readPhotoPage(await recognizer.readWords(asset.uri));
          if (page.columns.some((c) => c.trim())) batch.push(page);
          else failures++;
        } catch {
          failures++;
        }
      }
      setPages((previous) => {
        const next = [...previous, ...batch];
        if (!previous.length && next.every((p) => p.number !== undefined))
          next.sort((a, b) => a.number! - b.number!);
        return next;
      });
      if (failures)
        Alert.alert(
          'Fotos sem leitura',
          `${failures} foto(s) sem texto legível. Você pode fotografar essas páginas novamente.`,
        );
    } catch {
      Alert.alert('Não foi possível ler a foto', 'Tente outra foto com a página inteira e o texto em foco.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  return (
    <View style={styles.group}>
      <Button
        label={pages.length ? 'Fotografar próxima página' : 'Fotografar cifra'}
        icon="camera-outline"
        variant="secondary"
        onPress={() => read(true)}
        disabled={busy}
      />
      <Button
        label="Escolher fotos da galeria"
        icon="images-outline"
        variant="ghost"
        onPress={() => read(false)}
        disabled={busy}
      />
      {busy && <AppText accessibilityLiveRegion="polite">Lendo as páginas…</AppText>}
      {pages.length > 0 && (
        <>
          {song.metadata.title && <AppText>Título: {song.metadata.title}</AppText>}
          {song.metadata.artist && <AppText>Artista: {song.metadata.artist}</AppText>}
          {song.metadata.key && <AppText>Tom: {song.metadata.key}</AppText>}
          {song.metadata.capo !== undefined ? (
            <AppText>Capo: {song.metadata.capo}</AppText>
          ) : (
            pages.some((page) => page.checkCapo) && (
              <AppText>Confira a casa do capo no formulário. O número ficou ilegível na foto.</AppText>
            )
          )}
          <SegmentedControl
            value={layout}
            onChange={setLayout}
            options={[
              { value: 'linear', label: 'Texto corrido' },
              { value: 'columns', label: 'Colunas da foto' },
            ]}
          />
          {pages.map((page, i) => (
            <View key={i} style={styles.group}>
              <AppText variant="bodyStrong">
                Página {i + 1} de {pages.length}
              </AppText>
              {page.columns.map((col, j) => (
                <TextField
                  key={j}
                  label={page.columns.length > 1 ? `Revisar coluna ${j + 1}` : 'Revisar texto'}
                  value={col}
                  multiline
                  monospace
                  autoCorrect={false}
                  autoCapitalize="none"
                  onChangeText={(text) =>
                    setPages((previous) =>
                      previous.map((p, n) =>
                        n === i ? { ...p, columns: p.columns.map((c, k) => (k === j ? text : c)) } : p,
                      ),
                    )
                  }
                />
              ))}
              {i > 0 && (
                <Button
                  label="Mover página para antes"
                  variant="ghost"
                  disabled={busy}
                  onPress={() => move(i, i - 1)}
                />
              )}
              {i + 1 < pages.length && (
                <Button
                  label="Mover página para depois"
                  variant="ghost"
                  disabled={busy}
                  onPress={() => move(i, i + 1)}
                />
              )}
              <Button
                label="Remover página"
                variant="ghost"
                disabled={busy}
                onPress={() => setPages((previous) => previous.filter((_, n) => n !== i))}
              />
            </View>
          ))}
          <Button
            label="Usar este texto"
            disabled={busy || !song.content.trim()}
            onPress={() => {
              onImport(song);
              setPages([]);
            }}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ group: { gap: spacing.sm } });
