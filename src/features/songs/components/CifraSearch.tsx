import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Button, TextField } from '../../../components';
import { logError } from '../../../services/errors';
import { spacing } from '../../../theme';
import { cifraClubSearchUrl } from '../webImport';

/**
 * Opens the search of Cifra Club in the browser. The site refuses to answer apps, so the person
 * chooses the song and the version there and shares the text with ChordSet.
 */
export function CifraSearch({ initialText = '' }: { initialText?: string }) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState<string>();
  const url = cifraClubSearchUrl(text);

  const open = async () => {
    if (!url) return;
    try {
      await Linking.openURL(url);
    } catch (err) {
      logError('openCifraSearch', err);
      setError('Não foi possível abrir o navegador.');
    }
  };

  return (
    <View style={styles.group}>
      <TextField
        label="Música e artista"
        value={text}
        onChangeText={(next) => {
          setText(next);
          setError(undefined);
        }}
        error={error}
        placeholder="Ex.: Tempo Perdido Legião Urbana"
        hint="No navegador, escolha a versão, selecione a cifra e toque em Compartilhar para enviar ao ChordSet."
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={() => void open()}
      />
      <Button
        label="Procurar no Cifra Club"
        icon="search-outline"
        disabled={!url}
        onPress={() => void open()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
});
