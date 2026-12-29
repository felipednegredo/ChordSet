import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppText, Icon } from '../../components';
import { radius, spacing, useTheme } from '../../theme';
import { formatIsoDate, formatShortDate } from '../../services/dates';
import type { createPracticeRepository } from './practiceRepository';

type Progress = Awaited<ReturnType<ReturnType<typeof createPracticeRepository>['progress']>>;

export function ProgressCard({
  progress,
  onToggle,
}: {
  progress: Progress;
  onToggle: (open: boolean) => void;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const { current, best, week, done, reserve } = progress.streak;
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.sheet,
        padding: spacing.md,
        gap: spacing.sm,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          setOpen(!open);
          onToggle(!open);
        }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 52 }}
      >
        <Icon name={done ? 'flame' : 'flame-outline'} color={done ? colors.success : colors.text} size={30} />
        <View style={{ flex: 1 }}>
          <AppText variant="heading">
            Ofensiva · {current} {current === 1 ? 'dia' : 'dias'}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {done
              ? 'Meta de hoje cumprida'
              : current
                ? 'Treine hoje para continuar'
                : 'Conclua um treino hoje'}{' '}
            · Histórico
          </AppText>
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
      </Pressable>
      {open && (
        <>
          <AppText variant="label">Últimos 7 dias · Todas as músicas</AppText>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            {week.map((d) => (
              <View
                key={d.date}
                accessible
                accessibilityLabel={
                  formatIsoDate(d.date) +
                  ', ' +
                  (d.done ? 'treinou' : d.protected ? 'dia protegido' : 'sem treino')
                }
                style={{ alignItems: 'center', gap: 4 }}
              >
                <AppText variant="caption">{formatShortDate(d.date).split(',')[0]}</AppText>
                <Icon
                  name={d.done ? 'checkmark-circle' : d.protected ? 'shield-checkmark' : 'ellipse-outline'}
                  color={d.done ? colors.success : d.protected ? colors.bridge : colors.textMuted}
                  size={24}
                />
              </View>
            ))}
          </View>
          <AppText variant="label">
            Recorde: {best} {best === 1 ? 'dia' : 'dias'} · Proteção: {reserve ? '1/1' : '0/1'}
          </AppText>
          <AppText variant="caption" color="textMuted">
            Conclua um treino com pelo menos uma entrada avaliada. Cada dia vale uma vez. A cada 7 dias de
            prática, ganhe uma proteção automática contra uma falta. O dia protegido mantém a sequência sem
            somar pontos.
          </AppText>
          <AppText variant="heading">Treinos desta música</AppText>
          {!progress.recent.length && (
            <AppText color="textMuted">Seu primeiro resultado aparecerá aqui.</AppText>
          )}
          {progress.recent.map((r) => (
            <View key={r.id} style={{ borderTopWidth: 1, borderColor: colors.line, paddingTop: 8 }}>
              <AppText variant="label">
                {formatShortDate(r.day)} · {r.exercise}
                {r.bpm ? ' · ' + r.bpm + ' BPM' : ''}
              </AppText>
              <AppText variant="caption" color="textMuted">
                {!r.completed ? 'Parcial · ' : ''}
                {r.score === null ? 'Sem nota' : r.score + '/100'} · {r.hits} acertos · {r.evaluated}/
                {r.total} avaliados
              </AppText>
            </View>
          ))}
          <AppText variant="caption" color="textMuted">
            Até 20 treinos recentes. Histórico local, fora da cópia de cifras.
          </AppText>
        </>
      )}
    </View>
  );
}
