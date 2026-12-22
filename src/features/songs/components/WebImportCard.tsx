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
  readSharedText,
} from '../webImport';

export interface WebImportCardProps {
  initialUrl?: string;
  onImported: (song: ImportedSong) => void;
}

/** Failures in which the page exists and the person can bring the text themselves. */
const CAN_BRING_TEXT = new Set<ImportFailure>(['blocked', 'no-sheet', 'server']);

/**
 * Link field that downloads a cifra. When the site refuses, it does not insist:
 * it offers the browser and a place to paste the text.
 */
export function WebImportCard({ initialUrl = '', onImported }: WebImportCardProps) {
  const [url, setUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; reason?: ImportFailure } | null>(null);
  const [pasted, setPasted] = useState<string | null>(null);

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

  const review = () => {
    try {
      const song = readSharedText(pasted ?? '');
      onImported({ ...song, sourceUrl: song.sourceUrl || (normalizeImportUrl(url) ?? '') });
      setPasted(null);
      setError(null);
    } catch (err) {
      setError({ message: toUserMessage(err) });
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
        </>
      ) : (
        <Button
          label="Importar cifra"
          icon="cloud-download-outline"
          variant="secondary"
          loading={loading}
          disabled={!url.trim()}
          onPress={submit}
        />
      )}
      {pasted === null ? (
        canBringText ? (
          <Button
            label="Colar texto da cifra"
            icon="clipboard-outline"
            variant="secondary"
            onPress={() => setPasted('')}
          />
        ) : null
      ) : (
        <>
          <TextField
            label="Texto da cifra"
            value={pasted}
            onChangeText={setPasted}
            multiline
            monospace
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            hint="Toque e segure para colar."
          />
          <Button label="Revisar cifra" icon="checkmark" onPress={review} disabled={!pasted.trim()} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
});
