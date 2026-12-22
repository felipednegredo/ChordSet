import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AppText, Button, TextField } from '../../../components';
import { logError, toUserMessage } from '../../../services/errors';
import { spacing } from '../../../theme';
import {
  type ImportedSong,
  ImportError,
  type ImportFailure,
  importSongFromUrl,
  normalizeImportUrl,
} from '../webImport';

export interface WebImportCardProps {
  initialUrl?: string;
  onImported: (song: ImportedSong) => void;
  /** The person will copy the text from this page and paste it in the form. */
  onPaste: (sourceUrl: string) => void;
}

/** Failures in which the page exists and the person can bring the text themselves. */
const CAN_BRING_TEXT = new Set<ImportFailure>(['blocked', 'no-sheet', 'server']);

/**
 * Link field that downloads a cifra. When the site refuses, it does not insist:
 * it offers the browser and the field to paste the text.
 */
export function WebImportCard({ initialUrl = '', onImported, onPaste }: WebImportCardProps) {
  const [url, setUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; reason?: ImportFailure } | null>(null);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const song = await importSongFromUrl(url);
      setUrl('');
      onImported(song);
    } catch (err) {
      logError('importSongFromUrl', err);
      setError({ message: toUserMessage(err), reason: err instanceof ImportError ? err.reason : undefined });
    } finally {
      setLoading(false);
    }
  };

  const address = normalizeImportUrl(url);
  const canBringText = !!address && !!error?.reason && CAN_BRING_TEXT.has(error.reason);

  return (
    <View style={styles.group}>
      <TextField
        label="Endereço da página"
        value={url}
        onChangeText={(text) => {
          setUrl(text);
          setError(null);
        }}
        error={error?.message}
        placeholder="https://www.exemplo.com/artista/musica"
        hint="A cifra fica salva no aparelho. Só para uso pessoal: respeite os termos do site."
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        returnKeyType="go"
        onSubmitEditing={() => url.trim() && !loading && void submit()}
      />
      {canBringText ? (
        <>
          <AppText>
            Abra a página no navegador, selecione a cifra e toque em Compartilhar para enviar ao ChordSet. Se
            preferir, copie e cole aqui.
          </AppText>
          <Button
            label="Abrir no navegador"
            icon="open-outline"
            onPress={() => void Linking.openURL(address).catch(() => undefined)}
          />
          <Button
            label="Colar o texto"
            icon="clipboard-outline"
            variant="secondary"
            onPress={() => onPaste(address)}
          />
        </>
      ) : (
        <Button
          label="Importar cifra"
          icon="cloud-download-outline"
          loading={loading}
          disabled={!url.trim()}
          onPress={submit}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
});
