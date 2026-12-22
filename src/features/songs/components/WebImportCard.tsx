import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AppText, Button, TextField } from '../../../components';
import { logError, toUserMessage } from '../../../services/errors';
import { radius, spacing, useTheme } from '../../../theme';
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
  const { colors } = useTheme();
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
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <TextField
        label="Importar de um site"
        value={url}
        onChangeText={(text) => {
          setUrl(text);
          setError(null);
        }}
        error={error?.message}
        placeholder="https://www.exemplo.com/artista/musica"
        hint="Cole o link da página da música. A cifra fica salva no aparelho e funciona offline."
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
        <Button
          label="Colar texto da cifra"
          icon="clipboard-outline"
          variant={canBringText ? 'secondary' : 'ghost'}
          onPress={() => setPasted('')}
        />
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
      <AppText variant="caption" color="textSubtle">
        Só para uso pessoal. Respeite os termos do site de origem.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
});
