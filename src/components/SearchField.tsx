import { StyleSheet, TextInput, View } from 'react-native';

import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { fonts, radius, spacing, useTheme } from '../theme';

export interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

export function SearchField({ value, onChangeText, placeholder = 'Buscar' }: SearchFieldProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.control }]}>
      <Icon name="search" size={20} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.text }]}
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel={placeholder}
      />
      {value ? (
        <IconButton
          icon="close-circle"
          size={20}
          onPress={() => onChangeText('')}
          accessibilityLabel="Limpar busca"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.control,
    borderWidth: 1,
    paddingLeft: spacing.lg,
    minHeight: 54,
    gap: spacing.sm,
  },
  input: { flex: 1, fontFamily: fonts.text, fontSize: 16, paddingVertical: spacing.md },
});
