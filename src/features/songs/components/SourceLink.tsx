import { Linking, View } from 'react-native';

import { AppText, Button } from '../../../components';
import { hostOf } from '../webImport';

/** Where an imported song came from. */
export function SourceLink({ url }: { url: string }) {
  return (
    <View>
      <AppText color="textMuted">Importada de {hostOf(url)}</AppText>
      <Button
        label="Abrir página de origem"
        icon="open-outline"
        variant="ghost"
        onPress={() => void Linking.openURL(url).catch(() => undefined)}
      />
    </View>
  );
}
