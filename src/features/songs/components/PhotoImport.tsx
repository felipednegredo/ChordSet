import { requireOptionalNativeModule } from 'expo';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';

import { AppText, Button, TextField } from '../../../components';
import { spacing } from '../../../theme';
import { photoToSheet, type PhotoWord } from '../photoImport';

const recognizer = requireOptionalNativeModule<{ readWords(uri: string): Promise<PhotoWord[]> }>(
  'ChordPhoto',
);

export function PhotoImport({ onImport }: { onImport: (page: string) => void }) {
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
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
      const pick = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
      const result = await pick({ mediaTypes: ['images'], quality: 1 });
      if (result.canceled) return;
      const page = photoToSheet(await recognizer.readWords(result.assets[0].uri));
      if (page.trim()) setPreview(page);
      else Alert.alert('Nenhum texto encontrado', 'Enquadre uma página por vez, com boa luz e foco.');
    } catch {
      Alert.alert('Não foi possível ler a foto', 'Tente outra foto com a página inteira e o texto em foco.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  return (
    <View style={styles.group}>
      {preview === null ? (
        <>
          <Button
            label="Fotografar cifra"
            icon="camera-outline"
            variant="secondary"
            onPress={() => read(true)}
            disabled={busy}
          />
          <Button
            label="Escolher foto da galeria"
            icon="images-outline"
            variant="ghost"
            onPress={() => read(false)}
            disabled={busy}
          />
          {busy && <AppText accessibilityLiveRegion="polite">Aguardando a foto e lendo o texto…</AppText>}
        </>
      ) : (
        <>
          <TextField
            label="Revisar cifra da foto"
            hint="Confira os acordes e a posição deles sobre a letra."
            value={preview}
            onChangeText={setPreview}
            multiline
            monospace
            autoCorrect={false}
            autoCapitalize="none"
          />
          <Button
            label="Adicionar à cifra"
            onPress={() => {
              onImport(preview);
              setPreview(null);
            }}
            disabled={!preview.trim()}
          />
          <Button label="Descartar foto" variant="ghost" onPress={() => setPreview(null)} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ group: { gap: spacing.sm } });
