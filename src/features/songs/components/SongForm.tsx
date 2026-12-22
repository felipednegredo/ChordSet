import { useMemo, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Chip,
  Disclosure,
  FormFooter,
  KeyPicker,
  MAX_CONTENT_WIDTH,
  SegmentedControl,
  Stepper,
  TextField,
} from '../../../components';
import { useDiscardGuard } from '../../../hooks/useDiscardGuard';
import { spacing, useTheme } from '../../../theme';
import type { SongInput } from '../../../types';
import {
  clampCapo,
  extractMetadata,
  hasSameText,
  isValidKey,
  MAX_CAPO,
  normalizeToChordPro,
} from '../../chords';
import { StrumPatternView } from '../../rhythm/components/StrumPatternView';
import {
  clampTempo,
  DEFAULT_TEMPO,
  normalizePatternText,
  parsePattern,
  PATTERN_PRESETS,
  TEMPO_RANGE,
} from '../../rhythm/pattern';
import { getSongFormErrors, type SongFormErrors } from '../songValidation';

import { readSharedText } from '../webImport';
import { canReadPhotos, PhotoImport, type PhotoSong } from './PhotoImport';

/** Where the text of a new song comes from. */
type Source = 'text' | 'link' | 'photo';

export interface SongFormProps {
  initialValue: SongInput;
  submitLabel: string;
  onSubmit: (value: SongInput) => Promise<void>;
  /** Offers the ways to bring a song and treats what was imported as not saved yet. */
  isNew?: boolean;
  /** Import from a web page, shown when the person picks that source. */
  linkImport?: React.ReactNode;
  startWithLink?: boolean;
  /** Rendered above the fields. */
  header?: React.ReactNode;
  footer?: React.ReactNode;
}

const CONTENT_PLACEHOLDER = `{title: Nome da música}
{key: G}

[G]Grande é o Senhor
[C]Digno de louvor`;

/** Key and capo of a cifra that says or suggests them. */
function readPasted(content: string): { key: string | null; capo: number } | null {
  try {
    return readSharedText(content);
  } catch {
    return null;
  }
}

export function SongForm({
  initialValue,
  submitLabel,
  onSubmit,
  header,
  footer,
  isNew = false,
  linkImport,
  startWithLink = false,
}: SongFormProps) {
  const { colors } = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  const [source, setSource] = useState<Source>(startWithLink ? 'link' : 'text');
  /** The key came from the pasted text, not from the person. */
  const [keyFound, setKeyFound] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [value, setValue] = useState<SongInput>(initialValue);
  const [errors, setErrors] = useState<SongFormErrors>({});
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const [sameKey, setSameKey] = useState(initialValue.currentKey === initialValue.originalKey);

  const dirty = isNew
    ? !!(value.content.trim() || value.title.trim())
    : (Object.keys(value) as (keyof SongInput)[]).some((field) => value[field] !== initialValue[field]);
  useDiscardGuard(dirty, () => submitting.current);

  const patch = (changes: Partial<SongInput>) => setValue((previous) => ({ ...previous, ...changes }));

  const setOriginalKey = (key: string) => {
    setKeyFound(false);
    patch(sameKey ? { originalKey: key, currentKey: key } : { originalKey: key });
  };

  const rhythmText = value.rhythm ?? '';
  const pattern = useMemo(() => parsePattern(rhythmText), [rhythmText]);
  const tempo = value.tempo ?? null;

  /**
   * Fills empty fields from ChordPro directives ({title}, {artist}, {key}, {capo},
   * {tempo}, {rhythm}/{ritmo}/{levada}) when content is pasted.
   */
  const setContent = (content: string) => {
    const metadata = extractMetadata(content);
    const pasted = isNew && !value.content.trim() && content.trim().includes('\n');
    const found = pasted && !metadata.key ? readPasted(content) : null;
    setKeyFound(found?.key != null);
    setValue((previous) => {
      const next = { ...previous, content };
      if (!previous.title.trim() && metadata.title) next.title = metadata.title;
      if (!previous.artist.trim() && metadata.artist) next.artist = metadata.artist;
      if (metadata.key && isValidKey(metadata.key) && previous.content.trim() === '') {
        next.originalKey = metadata.key;
        if (sameKey) next.currentKey = metadata.key;
      }
      if (metadata.capo !== undefined && previous.content.trim() === '') next.capo = clampCapo(metadata.capo);
      if (found?.key) {
        next.originalKey = found.key;
        if (sameKey) next.currentKey = found.key;
      }
      if (found?.capo && !previous.capo) next.capo = found.capo;
      const rhythm = metadata.extra.rhythm ?? metadata.extra.ritmo ?? metadata.extra.levada;
      if (!previous.rhythm?.trim() && rhythm && parsePattern(rhythm))
        next.rhythm = normalizePatternText(rhythm);
      if (previous.tempo == null && metadata.tempo !== undefined) next.tempo = clampTempo(metadata.tempo);
      return next;
    });
  };

  const convert = () => {
    const converted = normalizeToChordPro(value.content);
    // Never replace what was typed with something that lost text.
    if (hasSameText(value.content, converted)) patch({ content: converted });
    else Alert.alert('Cifra mantida como estava', 'A conversão perderia parte do texto.');
  };

  const importPhotos = ({ content, metadata }: PhotoSong) =>
    setValue((previous) => {
      const importKey =
        !previous.content.trim() && previous.originalKey === 'C' && metadata.key && isValidKey(metadata.key);
      const key = importKey ? metadata.key! : previous.originalKey;
      return {
        ...previous,
        title: previous.title.trim() ? previous.title : (metadata.title ?? previous.title),
        artist: previous.artist.trim() ? previous.artist : (metadata.artist ?? previous.artist),
        originalKey: key,
        currentKey: sameKey ? key : previous.currentKey,
        capo: previous.capo || metadata.capo || 0,
        content: previous.content.trim() ? previous.content.trimEnd() + '\n{new_page}\n' + content : content,
      };
    });

  const submit = async () => {
    const found = getSongFormErrors(value);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      if (found.title || found.artist || found.content) scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    submitting.current = true;
    setSaving(true);
    try {
      await onSubmit(value);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  const extras = [
    sameKey ? null : `tocar em ${value.currentKey}`,
    value.capo ? `capo ${value.capo}` : 'sem capo',
    pattern ? 'com levada' : 'sem levada',
  ].filter(Boolean);
  const showDetails = detailsOpen || !!errors.rhythm;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {header}
        {isNew ? (
          <SegmentedControl<Source>
            options={[
              { value: 'text', label: 'Colar texto' },
              { value: 'link', label: 'De um site' },
              ...(canReadPhotos ? [{ value: 'photo' as const, label: 'De uma foto' }] : []),
            ]}
            value={source}
            onChange={setSource}
          />
        ) : null}
        {source === 'link' ? linkImport : null}
        {source === 'photo' ? (
          <PhotoImport
            onImport={(song) => {
              importPhotos(song);
              setSource('text');
            }}
          />
        ) : null}

        <View style={styles.group}>
          <TextField
            label="Cifra"
            value={value.content}
            onChangeText={setContent}
            error={errors.content}
            multiline
            monospace
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={CONTENT_PLACEHOLDER}
            hint="Cole com os acordes em cima da letra ou escreva [Acorde] antes da sílaba."
          />
          {value.content.trim() ? (
            <Button
              label="Converter para ChordPro"
              icon="color-wand-outline"
              variant="ghost"
              onPress={convert}
            />
          ) : null}
        </View>
        <TextField
          label="Título"
          value={value.title}
          onChangeText={(title) => patch({ title })}
          error={errors.title}
          placeholder="Ex.: Grande é o Senhor"
          returnKeyType="next"
        />
        <TextField
          label="Artista"
          value={value.artist}
          onChangeText={(artist) => patch({ artist })}
          error={errors.artist}
          placeholder="Opcional"
        />

        <View style={styles.group}>
          <AppText variant="label">Tom em que a cifra está escrita</AppText>
          <KeyPicker value={value.originalKey} onChange={setOriginalKey} />
          {keyFound ? (
            <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
              Tom identificado pelos acordes. Confira antes de salvar.
            </AppText>
          ) : null}
          {errors.originalKey ? (
            <AppText variant="caption" color="danger">
              {errors.originalKey}
            </AppText>
          ) : null}
        </View>

        <Disclosure
          title="Tom para tocar, capo e levada"
          summary={extras.join(', ')}
          open={showDetails}
          onToggle={() => setDetailsOpen(!showDetails)}
        >
          <View style={styles.group}>
            <AppText variant="label">Tom para tocar</AppText>
            <View style={styles.row}>
              <Chip
                label="Igual ao escrito"
                selected={sameKey}
                onPress={() => {
                  setSameKey(true);
                  patch({ currentKey: value.originalKey });
                }}
              />
              <Chip label="Outro tom" selected={!sameKey} onPress={() => setSameKey(false)} />
            </View>
            {!sameKey ? (
              <KeyPicker value={value.currentKey} onChange={(currentKey) => patch({ currentKey })} />
            ) : null}
          </View>

          <View style={styles.group}>
            <AppText variant="label">Capotraste</AppText>
            <Stepper
              value={value.capo === 0 ? 'Sem capo' : `Casa ${value.capo}`}
              onDecrement={() => patch({ capo: clampCapo(value.capo - 1) })}
              onIncrement={() => patch({ capo: clampCapo(value.capo + 1) })}
              decrementDisabled={value.capo <= 0}
              incrementDisabled={value.capo >= MAX_CAPO}
              decrementLabel="Diminuir capo"
              incrementLabel="Aumentar capo"
            />
          </View>

          <View style={styles.group}>
            <TextField
              label="Levada (ritmo)"
              value={rhythmText}
              onChangeText={(rhythm) => patch({ rhythm })}
              onBlur={() => patch({ rhythm: normalizePatternText(rhythmText) })}
              error={errors.rhythm}
              monospace
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="Ex.: D- DU -U DU"
              hint="D = baixo, U = cima, X = abafado, - = pausa. Cada letra é meio tempo; some x2 no fim para repetir."
            />
            <View style={styles.row}>
              {PATTERN_PRESETS.map((preset) => (
                <Chip
                  key={preset.name}
                  label={preset.name}
                  selected={pattern !== null && normalizePatternText(rhythmText) === preset.pattern}
                  onPress={() => patch({ rhythm: preset.pattern, tempo: tempo ?? preset.tempo })}
                />
              ))}
            </View>
            {pattern ? <StrumPatternView pattern={pattern} /> : null}
            {pattern ? (
              <Stepper
                label="Andamento"
                value={tempo === null ? `${DEFAULT_TEMPO} BPM` : `${tempo} BPM`}
                onDecrement={() => patch({ tempo: clampTempo((tempo ?? DEFAULT_TEMPO) - 2) })}
                onIncrement={() => patch({ tempo: clampTempo((tempo ?? DEFAULT_TEMPO) + 2) })}
                decrementDisabled={(tempo ?? DEFAULT_TEMPO) <= TEMPO_RANGE.min}
                incrementDisabled={(tempo ?? DEFAULT_TEMPO) >= TEMPO_RANGE.max}
                decrementLabel="Diminuir andamento"
                incrementLabel="Aumentar andamento"
              />
            ) : null}
          </View>
        </Disclosure>
        {footer}
      </ScrollView>
      <FormFooter>
        <Button label={submitLabel} icon="checkmark" onPress={submit} loading={saving} />
      </FormFooter>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  group: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
});
