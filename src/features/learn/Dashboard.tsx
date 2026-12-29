import { PracticeCue } from './PracticeCue';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View, ScrollView, Pressable, StyleSheet } from 'react-native';
import {
  AppText,
  Button,
  Screen,
  ScreenHeader,
  IconButton,
  Icon,
  LoadingView,
  ErrorState,
  Stepper,
  Disclosure,
} from '../../components';
import { useRepositories } from '../../database/useRepositories';
import { useAsyncResource } from '../../hooks/useAsyncResource';
import { toIsoDate, formatShortDate } from '../../services/dates';
import { toUserMessage } from '../../services/errors';
import { useTheme, radius, spacing } from '../../theme';
import { useSettings } from '../settings/SettingsProvider';
import { difficulty, levels } from './stats';
import { RepertoireRow } from '../repertoires/components/RepertoireRow';

export function HomeScreen() {
  return <Dashboard study={false} />;
}
export function StudyScreen() {
  return <Dashboard study />;
}

function Dashboard({ study }: { study: boolean }) {
  const { colors, scheme } = useTheme();
  const router = useRouter();
  const { settings, updateSettings } = useSettings();
  const { practice, songs, repertoires } = useRepositories();
  const [calendar, setCalendar] = useState(false);
  const [goal, setGoal] = useState(false);
  const { data, error, reload } = useAsyncResource(
    useCallback(async () => {
      const [stats, library, recent, lists] = await Promise.all([
        practice.stats(settings.chordInstrument),
        songs.list(),
        songs.list({ filter: 'recent' }),
        repertoires.list(),
      ]);
      return { stats, library, recent, lists };
    }, [practice, songs, repertoires, settings.chordInstrument]),
  );
  if (error) return <ErrorState message={toUserMessage(error)} onRetry={reload} />;
  if (!data) return <LoadingView />;
  const { stats, library, recent, lists } = data;
  const now = new Date(),
    today = toIsoDate(now);
  const byId = new Map(library.map((s) => [s.id, s]));
  const last = Array.from(stats.songs.keys())
    .map((id) => byId.get(id))
    .find(Boolean);
  const next = lists
    .filter((l) => l.date && l.date >= today)
    .sort((a, b) => a.date!.localeCompare(b.date!))[0];
  const song = last ?? recent[0] ?? library[0];
  const weak = stats.mastery[0];
  const start = (id: string) => router.push({ pathname: '/song/[id]', params: { id, learn: '1' } });
  const accent = scheme === 'dark' ? '#C1ADFF' : '#5B36AB';
  const goalMet = stats.today >= settings.dailyGoal;
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.page}>
        <ScreenHeader
          title={
            study
              ? 'Aprender'
              : now.getHours() < 12
                ? 'Bom dia'
                : now.getHours() < 18
                  ? 'Boa tarde'
                  : 'Boa noite'
          }
          summary={study ? 'Seu progresso musical' : formatShortDate(today)}
          actions={
            <IconButton
              icon="settings-outline"
              accessibilityLabel="Ajustes"
              onPress={() => router.push('/settings')}
            />
          }
        />
        {study && (
          <View style={styles.group}>
            <AppText variant="heading">Treino de hoje</AppText>
            <AppText>
              {weak && weak.level < 5
                ? `Comece por ${weak.chord}. Confira cada corda e depois treine a troca no pulso.`
                : 'Comece pelos acordes no seu ritmo. Depois, repita com o metrônomo.'}
            </AppText>
            {weak && (
              <Button
                label={'Ver posições de ' + weak.chord}
                variant="secondary"
                onPress={() => router.push({ pathname: '/chords', params: { chord: weak.chord } })}
              />
            )}
          </View>
        )}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.line}>
            <PracticeCue signal={stats.chain.current}>
              <Icon name="flame" color={stats.chain.done ? colors.success : colors.textMuted} size={25} />
            </PracticeCue>
            <AppText style={styles.flex} variant="heading">
              {stats.chain.current} {stats.chain.current === 1 ? 'dia' : 'dias'} de ofensiva
            </AppText>
            <AppText variant="bodyStrong" style={{ color: accent }}>
              {stats.xp} XP
            </AppText>
          </View>
          <View style={styles.week}>
            {stats.week.map((d) => (
              <View
                key={d.date}
                style={styles.day}
                accessible
                accessibilityLabel={
                  formatShortDate(d.date) + ', ' + d.count + ' treinos' + (d.protected ? ', protegido' : '')
                }
              >
                <AppText variant="caption" color="textMuted">
                  {formatShortDate(d.date).split(',')[0]}
                </AppText>
                <Icon
                  name={d.done ? 'checkmark-circle' : d.protected ? 'shield-checkmark' : 'ellipse-outline'}
                  size={23}
                  color={d.done ? colors.success : d.protected ? colors.bridge : colors.textMuted}
                />
              </View>
            ))}
          </View>
          <View style={[styles.track, { backgroundColor: colors.raised }]}>
            <View
              style={{
                height: 8,
                width: `${Math.min(100, (100 * stats.today) / settings.dailyGoal)}%`,
                backgroundColor: colors.success,
              }}
            />
          </View>
          <AppText variant="label">
            {goalMet ? 'Meta cumprida' : 'Meta de hoje'} · {stats.today}/{settings.dailyGoal}{' '}
            {settings.dailyGoal === 1 ? 'treino' : 'treinos'}
          </AppText>
        </View>
        {song ? (
          <View style={styles.group}>
            <AppText variant="label" color="textMuted">
              {last ? 'Última música estudada' : 'Sugestão para começar'}
            </AppText>
            <AppText variant="title">{song.title}</AppText>
            <AppText color="textMuted">
              {[song.artist, difficulty(song.content), stats.songs.get(song.id)?.exercise]
                .filter(Boolean)
                .join(' · ')}
            </AppText>
            <Button
              icon="play"
              label={last ? 'Voltar ao treino' : 'Começar treino'}
              onPress={() => start(song.id)}
            />
            <Button
              variant="secondary"
              label="Escolher outra cifra"
              onPress={() => router.push('/library')}
            />
          </View>
        ) : (
          <Button label="Adicionar sua primeira cifra" onPress={() => router.push('/song/new')} />
        )}
        {study ? (
          <>
            <AppText variant="heading">Sua jornada</AppText>
            <AppText color="textMuted">
              {stats.total === 0
                ? '1 · Complete uma rodada de acordes.'
                : stats.chain.best < 3
                  ? '2 · Pratique por três dias seguidos.'
                  : !stats.mastery.some((c) => c.level >= 3)
                    ? '3 · Alcance 80% de acertos em um acorde praticado em três dias.'
                    : '4 · Busque 90% de acertos em cinco dias de prática e experimente andamentos maiores.'}
            </AppText>
            <Disclosure
              title="Meta e conquistas"
              summary={`Nível ${1 + Math.floor(stats.xp / 100)} · ${stats.badges.length} conquistas`}
              open={goal}
              onToggle={() => setGoal(!goal)}
            >
              <Stepper
                label="Treinos por dia"
                value={String(settings.dailyGoal)}
                decrementLabel="Reduzir meta"
                incrementLabel="Aumentar meta"
                decrementDisabled={settings.dailyGoal <= 1}
                incrementDisabled={settings.dailyGoal >= 10}
                onIncrement={() => updateSettings({ dailyGoal: settings.dailyGoal + 1 })}
                onDecrement={() => updateSettings({ dailyGoal: settings.dailyGoal - 1 })}
              />
              <AppText color="textMuted">
                Uma rodada concluída com leitura mantém a ofensiva. Cada rodada vale 5 XP e até 10 extras
                pelos acertos. A cada 100 XP você sobe de nível.
              </AppText>
              <AppText>
                Recorde de {stats.chain.best} dias · Proteção {stats.chain.reserve ? '1/1' : '0/1'}
              </AppText>
              {stats.badges.map((b) => (
                <AppText key={String(b)} style={{ color: accent }}>
                  ✓ {b}
                </AppText>
              ))}
            </Disclosure>
            <Disclosure
              title="Calendário de prática"
              summary={`${stats.month} dias neste mês · ${stats.total} treinos no total`}
              open={calendar}
              onToggle={() => setCalendar(!calendar)}
            >
              <View style={styles.grid}>
                {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                  <AppText key={i} align="center" style={styles.cell}>
                    {d}
                  </AppText>
                ))}
                {Array.from({ length: new Date(now.getFullYear(), now.getMonth(), 1).getDay() }, (_, i) => (
                  <View key={'blank' + i} style={styles.cell} />
                ))}
                {Array.from({ length: days }, (_, i) => {
                  const date = today.slice(0, 8) + String(i + 1).padStart(2, '0');
                  const count = stats.days.get(date) ?? 0;
                  return (
                    <AppText
                      key={date}
                      accessibilityLabel={formatShortDate(date) + ', ' + count + ' treinos'}
                      align="center"
                      variant={count ? 'bodyStrong' : 'body'}
                      style={[
                        styles.cell,
                        {
                          backgroundColor: count ? colors.tape : 'transparent',
                          color: count ? colors.onTape : colors.textMuted,
                        },
                      ]}
                    >
                      {i + 1}
                    </AppText>
                  );
                })}
              </View>
            </Disclosure>
            <AppText variant="title">Domínio dos acordes</AppText>
            <AppText variant="caption" color="textMuted">
              Por instrumento, considerando dias de prática, acertos e andamento. Toque em um acorde para
              revisar.
            </AppText>
            {!weak && <AppText>Complete um treino de acordes para ver seu primeiro resultado.</AppText>}
            {stats.mastery.map((c) => (
              <Pressable
                key={c.chord}
                accessibilityRole="button"
                style={[styles.line, { minHeight: 60, borderBottomWidth: 1, borderColor: colors.line }]}
                onPress={() => router.push({ pathname: '/chords', params: { chord: c.chord } })}
              >
                <AppText variant="chord" color="chord">
                  {c.chord}
                </AppText>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{levels[c.level]}</AppText>
                  <AppText variant="caption" color="textMuted">
                    {c.days} d · {c.bpm ? c.bpm + ' BPM' : 'Ritmo livre'}
                  </AppText>
                </View>
                <AppText>{c.percent}%</AppText>
              </Pressable>
            ))}
          </>
        ) : (
          <>
            {next && (
              <View>
                <AppText variant="heading">Próximo compromisso</AppText>
                <RepertoireRow
                  repertoire={next}
                  onPress={(r) => router.push({ pathname: '/repertoire/[id]', params: { id: r.id } })}
                />
              </View>
            )}
            <View style={styles.line}>
              <Button
                style={styles.flex}
                label="Afinador"
                icon="pulse-outline"
                variant="secondary"
                onPress={() => router.push('/tuner')}
              />
              <Button
                style={styles.flex}
                label="Acordes"
                variant="secondary"
                onPress={() => router.push('/chords')}
              />
            </View>
            {!!recent.length && (
              <View>
                <AppText variant="heading">Cifras recentes</AppText>
                {recent.slice(0, 4).map((s) => (
                  <Button
                    key={s.id}
                    variant="ghost"
                    label={s.title}
                    onPress={() => router.push({ pathname: '/song/[id]', params: { id: s.id } })}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
const styles = StyleSheet.create({
  page: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 36 },
  card: { padding: spacing.lg, gap: spacing.md, borderRadius: radius.sheet },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  week: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
  day: { alignItems: 'center', gap: 6 },
  track: { height: 8, borderRadius: 5, overflow: 'hidden' },
  group: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.28%', paddingVertical: 6, borderRadius: 8 },
});
