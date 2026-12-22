import { useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { Alert } from 'react-native';

/** Ways of leaving that can lose text by accident; saving and deleting use other actions or `isSaving`. */
const LEAVING = new Set(['GO_BACK', 'POP']);

/** Asks before going back while there is unsaved text. */
export function useDiscardGuard(dirty: boolean, isSaving: () => boolean) {
  const navigation = useNavigation();
  usePreventRemove(dirty, ({ data: { action } }) => {
    if (isSaving() || !LEAVING.has(action.type)) {
      navigation.dispatch(action);
      return;
    }
    Alert.alert('Sair sem salvar?', 'O que você digitou será perdido.', [
      { text: 'Continuar editando', style: 'cancel' },
      { text: 'Sair sem salvar', style: 'destructive', onPress: () => navigation.dispatch(action) },
    ]);
  });
}
