import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import {
  AppText,
  Button,
  Chip,
  Icon,
  type IconName,
  IconButton,
  KeyPicker,
  Stepper,
} from '../../../components';
import { radius, spacing, TOUCH_TARGET, useTheme } from '../../../theme';
import { CHORD_INSTRUMENTS, type ChordInstrumentId, MAX_CAPO, semitonesBetweenKeys } from '../../chords';
import { FONT_SIZE_RANGE, SCROLL_SPEED_RANGE } from '../../settings/settings';

export type ToolbarPanel = 'chord' | 'key' | 'capo' | 'scroll' | 'rhythm' | 'more' | 'view' | null;

export interface ViewOptions {
  showChords: boolean;
  showDiagrams: boolean;
  simplifyChords: boolean;
  showDegrees: boolean;
  leftHanded: boolean;
  chordInstrument: ChordInstrumentId;
}

export interface ViewerToolbarProps {
  /** Short screens (phone lying down): everything in a single strip. */
  compact: boolean;
  onStage: () => void;
  onLearn: () => void;
  panel: ToolbarPanel;
  onPanelChange: (panel: ToolbarPanel) => void;
  soundingKey: string;
  shapesKey: string;
  canResetKey: boolean;
  resetKeyLabel: string;
  onTranspose: (delta: number) => void;
  onResetKey: () => void;
  capo: number;
  onCapoChange: (capo: number) => void;
  /** Where the capo makes the song easier, rendered only while its panel is open. */
  capoAdvice: React.ReactNode;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  view: ViewOptions;
  onViewChange: (patch: Partial<ViewOptions>) => void;
  isScrolling: boolean;
  onToggleScroll: () => void;
  scrollSpeed: number;
  onScrollSpeedChange: (speed: number) => void;
  hasRhythm: boolean;
  /** Content of the strumming panel, rendered only while it is open. */
  rhythmPanel: React.ReactNode;
  /** Diagram of the chord that was tapped on the sheet. */
  chordPanel: React.ReactNode;
  /** Map of the song, above the tools. Left out on short screens. */
  sectionMap?: React.ReactNode;
}

interface ToolProps {
  icon: IconName;
  label: string;
  value?: string;
  /** The value is a key: shown in the colour of the music. */
  musical?: boolean;
  active?: boolean;
  primary?: boolean;
  compact: boolean;
  onPress: () => void;
}

function Tool({ icon, label, value, musical, active, primary, compact, onPress }: ToolProps) {
  const { colors } = useTheme();
  const color = primary ? colors.onTape : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={value ? `${label}: ${value}` : label}
      style={({ pressed }) => [
        styles.tool,
        compact && styles.compactTool,
        primary
          ? { backgroundColor: colors.tape, opacity: pressed ? 0.8 : 1 }
          : { backgroundColor: active || pressed ? colors.raised : 'transparent' },
      ]}
    >
      {value ? (
        <AppText variant="heading" style={{ color: musical ? colors.chord : color }} numberOfLines={1}>
          {value}
        </AppText>
      ) : (
        <Icon name={icon} size={24} color={color} />
      )}
      <AppText
        variant={primary || active ? 'label' : 'caption'}
        style={[styles.toolLabel, { color: primary || active ? color : colors.textMuted }]}
        numberOfLines={2}
        align="center"
      >
        {label}
      </AppText>
    </Pressable>
  );
}

/** Bottom control bar: one row of tools, one expandable panel above it. */
export function ViewerToolbar(props: ViewerToolbarProps) {
  const { colors } = useTheme();
  const { height, width, fontScale } = useWindowDimensions();
  const narrow = width / fontScale < 450;
  const { panel, onPanelChange, compact } = props;
  const togglePanel = (next: Exclude<ToolbarPanel, null>) => onPanelChange(panel === next ? null : next);

  const renderPanel = () => {
    switch (panel) {
      case 'more':
        return (
          <View style={styles.options}>
            <Button label={`Capo · ${props.capo}`} variant="secondary" onPress={() => togglePanel('capo')} />
            <Button label="Ritmo" variant="secondary" onPress={() => togglePanel('rhythm')} />
            <Button label="Exibir" variant="secondary" onPress={() => togglePanel('view')} />
            <Button label="Palco" variant="secondary" onPress={props.onStage} />
          </View>
        );
      case 'key':
        return (
          <View style={styles.keyPanel}>
            <KeyPicker
              keepMode
              value={props.soundingKey}
              onChange={(key) => props.onTranspose(semitonesBetweenKeys(props.soundingKey, key))}
            />
            {props.capo > 0 || props.canResetKey ? (
              <View style={styles.keyInfo}>
                <AppText variant="caption" color="textMuted" style={styles.flex}>
                  {props.capo > 0 ? `Com capo ${props.capo}, as formas são de ${props.shapesKey}` : ''}
                </AppText>
                {props.canResetKey ? (
                  <Button label={props.resetKeyLabel} variant="ghost" onPress={props.onResetKey} />
                ) : null}
              </View>
            ) : null}
          </View>
        );
      case 'capo':
        return (
          <View style={compact ? styles.compactCapo : styles.capoPanel}>
            <View style={styles.panelRow}>
              <Stepper
                label="Capotraste"
                value={props.capo === 0 ? 'Sem' : `${props.capo}ª`}
                onDecrement={() => props.onCapoChange(props.capo - 1)}
                onIncrement={() => props.onCapoChange(props.capo + 1)}
                decrementDisabled={props.capo <= 0}
                incrementDisabled={props.capo >= MAX_CAPO}
                decrementLabel="Diminuir capo"
                incrementLabel="Aumentar capo"
              />
              {compact ? null : (
                <AppText variant="caption" color="textMuted" style={styles.hint}>
                  Formas em {props.shapesKey}
                </AppText>
              )}
            </View>
            <View style={compact && styles.flex}>{props.capoAdvice}</View>
          </View>
        );
      case 'scroll':
        return (
          <View style={styles.panelRow}>
            <Stepper
              label="Velocidade nesta cifra"
              value={`${props.scrollSpeed}`}
              onDecrement={() => props.onScrollSpeedChange(props.scrollSpeed - 1)}
              onIncrement={() => props.onScrollSpeedChange(props.scrollSpeed + 1)}
              decrementDisabled={props.scrollSpeed <= SCROLL_SPEED_RANGE.min}
              incrementDisabled={props.scrollSpeed >= SCROLL_SPEED_RANGE.max}
              decrementLabel="Rolar mais devagar"
              incrementLabel="Rolar mais rápido"
            />
          </View>
        );
      case 'chord':
        return props.chordPanel;
      case 'rhythm':
        return props.rhythmPanel;
      case 'view': {
        const { view, onViewChange } = props;
        return (
          <View style={styles.viewPanel}>
            <View style={[styles.panelRow, styles.tightRow]}>
              <Stepper
                label="Letra"
                value={`${props.fontSize}`}
                onDecrement={() => props.onFontSizeChange(props.fontSize - FONT_SIZE_RANGE.step)}
                onIncrement={() => props.onFontSizeChange(props.fontSize + FONT_SIZE_RANGE.step)}
                decrementDisabled={props.fontSize <= FONT_SIZE_RANGE.min}
                incrementDisabled={props.fontSize >= FONT_SIZE_RANGE.max}
                decrementLabel="Diminuir letra"
                incrementLabel="Aumentar letra"
              />
              <Button variant="secondary" label="Palco" onPress={props.onStage} />
            </View>
            <View style={styles.options}>
              <Chip
                label="Acordes"
                icon={view.showChords ? 'eye-outline' : 'eye-off-outline'}
                selected={view.showChords}
                onPress={() => onViewChange({ showChords: !view.showChords })}
              />
              <Chip
                label="Diagramas"
                icon="grid-outline"
                selected={view.showDiagrams}
                onPress={() => onViewChange({ showDiagrams: !view.showDiagrams })}
              />
              <Chip
                label="Simplificar"
                icon="leaf-outline"
                selected={view.simplifyChords}
                onPress={() => onViewChange({ simplifyChords: !view.simplifyChords })}
                accessibilityLabel="Simplificar acordes"
              />
              <Chip
                label="Graus"
                icon="podium-outline"
                selected={view.showDegrees}
                onPress={() => onViewChange({ showDegrees: !view.showDegrees })}
                accessibilityLabel="Mostrar os acordes em graus"
              />
            </View>
            {view.showDiagrams ? (
              <View style={styles.options}>
                {CHORD_INSTRUMENTS.map((instrument) => (
                  <Chip
                    key={instrument.id}
                    label={instrument.name}
                    selected={view.chordInstrument === instrument.id}
                    onPress={() => onViewChange({ chordInstrument: instrument.id })}
                  />
                ))}
                <Chip
                  label="Canhoto"
                  icon="hand-left-outline"
                  selected={view.leftHanded}
                  onPress={() => onViewChange({ leftHanded: !view.leftHanded })}
                  accessibilityLabel="Diagramas para canhoto"
                />
              </View>
            ) : null}
          </View>
        );
      }
      default:
        return null;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, borderColor: colors.line }]}>
      {panel && compact ? (
        <View style={styles.compactPanel}>
          <IconButton
            icon="chevron-back"
            onPress={() => onPanelChange(null)}
            accessibilityLabel="Voltar aos controles"
          />
          <ScrollView
            style={{ maxHeight: height * 0.45 }}
            contentContainerStyle={styles.compactPanelContent}
            keyboardShouldPersistTaps="handled"
          >
            {renderPanel()}
          </ScrollView>
        </View>
      ) : panel ? (
        <View style={[styles.panel, { borderBottomColor: colors.line }]}>{renderPanel()}</View>
      ) : null}
      {compact ? null : props.sectionMap}
      <View
        style={[styles.tools, compact && styles.compactTools, compact && panel !== null && styles.hidden]}
      >
        <Tool
          compact={compact}
          icon="swap-vertical"
          label="Tom"
          value={props.soundingKey}
          musical
          active={panel === 'key'}
          onPress={() => togglePanel('key')}
        />
        {narrow ? (
          <Tool
            compact={false}
            icon="options-outline"
            label="Mais"
            active={!!panel && panel !== 'key'}
            onPress={() => togglePanel('more')}
          />
        ) : (
          <>
            <Tool
              compact={compact}
              icon="git-commit-outline"
              label="Capo"
              value={props.capo === 0 ? 'Sem' : `${props.capo}`}
              active={panel === 'capo'}
              onPress={() => togglePanel('capo')}
            />
            <Tool
              compact={compact}
              icon={props.hasRhythm ? 'pulse' : 'pulse-outline'}
              label="Ritmo"
              active={panel === 'rhythm'}
              onPress={() => togglePanel('rhythm')}
            />
            <Tool
              compact={compact}
              icon={props.view.showChords ? 'options-outline' : 'eye-off-outline'}
              label={props.view.showChords ? 'Exibir' : 'Só letra'}
              active={panel === 'view' || !props.view.showChords}
              onPress={() => togglePanel('view')}
            />
          </>
        )}
        <Tool compact={compact && !narrow} icon="school-outline" label="Aprender" onPress={props.onLearn} />
        <Tool
          compact={compact}
          primary
          icon={props.isScrolling ? 'pause' : 'play'}
          label={props.isScrolling ? 'Pausar' : 'Rolar'}
          onPress={() => {
            // One tap plays; the speed is at hand only while it scrolls.
            onPanelChange(props.isScrolling ? null : 'scroll');
            props.onToggleScroll();
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderTopWidth: 1 },
  panel: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  panelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  flex: { flex: 1 },
  keyPanel: { gap: spacing.sm, width: '100%', maxWidth: 480, alignSelf: 'center' },
  keyInfo: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  tightRow: { gap: spacing.md },
  options: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  compactPanel: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm },
  compactPanelContent: { flexGrow: 1, justifyContent: 'center', paddingVertical: spacing.xs },
  compactTools: { paddingVertical: 0 },
  compactTool: { flexDirection: 'row', minHeight: TOUCH_TARGET, gap: spacing.sm },
  hidden: { display: 'none' },
  hint: { maxWidth: 140 },
  capoPanel: { gap: spacing.md },
  compactCapo: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingRight: spacing.sm },
  viewPanel: { gap: spacing.md },
  tools: {
    flexDirection: 'row',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
    paddingTop: spacing.xs,
  },
  tool: {
    flex: 1,
    minHeight: TOUCH_TARGET + 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    gap: 2,
  },
  toolLabel: { fontSize: 13, lineHeight: 17 },
});
