import { CameraView, useCameraPermissions } from 'expo-camera';
import { File, Paths } from 'expo-file-system';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useRef, useState } from 'react';
import { Alert, FlatList, ScrollView, View, StyleSheet } from 'react-native';

import {
  AppText,
  Button,
  Screen,
  SearchField,
  SegmentedControl,
  ErrorState,
  LoadingView,
} from '../../../components';
import { useRepositories } from '../../../database/useRepositories';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { AppError, toUserMessage } from '../../../services/errors';
import { spacing } from '../../../theme';
import type { SongInput } from '../../../types';
import { PickSongRow } from '../../repertoires/components/PickSongRow';
import { SongQr } from '../components/SongQr';
import { maxBytes, packSongs, unpackSongs, qrReader, qrFrames } from '../songTransfer';

export function ShareSongsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { songs } = useRepositories();
  const [mode, setMode] = useState<'send' | 'receive'>('send');
  const [selected, setSelected] = useState<string[]>(id ? [id] : []);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [frames, setFrames] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [preview, setPreview] = useState<SongInput[]>([]);
  const [, askCamera] = useCameraPermissions();
  const reader = useRef<ReturnType<typeof qrReader> | null>(null);
  const [progress, setProgress] = useState('');
  const { data, error, reload, loading } = useAsyncResource(
    useCallback(() => songs.list({ text }), [songs, text]),
  );
  const toggle = useCallback(
    (key: string) => setSelected((ids) => (ids.includes(key) ? ids.filter((i) => i !== key) : [...ids, key])),
    [],
  );

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await task();
    } catch (err) {
      Alert.alert(
        'Compartilhar cifras',
        toUserMessage(err, 'Não foi possível concluir. Confira o arquivo ou tente novamente.'),
      );
    } finally {
      setBusy(false);
    }
  }

  function send(qr: boolean) {
    return run(async () => {
      const inputs = [];
      for (const key of selected) {
        const song = await songs.getById(key);
        if (!song) throw new AppError('Uma das cifras não está mais disponível. Selecione novamente.');
        inputs.push(song);
      }
      const packet = packSongs(inputs);
      if (qr) {
        setPage(0);
        setFrames(qrFrames(packet));
        return;
      }
      if (!(await Sharing.isAvailableAsync()))
        throw new AppError('O menu de compartilhamento está indisponível. Use o QR Code.');
      const file = new File(Paths.cache, `ChordSet-${Date.now()}.txt`);
      file.create();
      file.write(packet);
      await Sharing.shareAsync(file.uri, {
        mimeType: 'text/plain',
        dialogTitle: 'Enviar cifras por Bluetooth ou Quick Share',
      });
    });
  }

  function stop() {
    reader.current = null;
    setProgress('');
  }
  function scan(value: string) {
    if (!reader.current) return;
    try {
      const result = reader.current(value);
      if (result.songs) {
        stop();
        setPreview(result.songs);
      } else setProgress(result.progress);
    } catch (err) {
      stop();
      Alert.alert('Não foi possível ler', toUserMessage(err, 'Use um QR Code gerado pelo ChordSet.'));
    }
  }

  async function open() {
    const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
    if (picked.canceled) return;
    if (picked.result.size > maxBytes)
      throw new AppError('Arquivo muito grande. Peça o envio em grupos menores.');
    setPreview(unpackSongs(await picked.result.text()));
  }

  if (frames.length)
    return (
      <Screen edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.content}>
          <AppText align="center" variant="bodyStrong">
            Código {page + 1} de {frames.length}
          </AppText>
          <SongQr value={frames[page]} />
          <AppText>
            No outro aparelho, abra Cifras → Compartilhar → Receber → Ler QR Code.
            {frames.length > 1 ? ' Avance após cada leitura.' : ''}
          </AppText>
          {frames.length > 1 && (
            <View style={styles.row}>
              <Button
                style={styles.flex}
                variant="secondary"
                disabled={!page}
                label="Anterior"
                onPress={() => setPage(page - 1)}
              />
              <Button
                style={styles.flex}
                disabled={page === frames.length - 1}
                label="Próximo"
                onPress={() => setPage(page + 1)}
              />
            </View>
          )}
          <Button variant="ghost" label="Voltar à seleção" onPress={() => setFrames([])} />
        </ScrollView>
      </Screen>
    );

  if (progress)
    return (
      <Screen edges={['bottom']}>
        <View style={[styles.flex, styles.content]}>
          <CameraView
            style={styles.flex}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => scan(data)}
            onMountError={() => {
              stop();
              Alert.alert('Câmera indisponível', 'Receba as cifras por arquivo.');
            }}
          />
          <AppText accessibilityLiveRegion="polite">{progress}</AppText>
          <Button label="Cancelar" variant="secondary" onPress={stop} />
        </View>
      </Screen>
    );

  if (preview.length)
    return (
      <Screen edges={['bottom']}>
        <View style={[styles.flex, styles.content]}>
          <AppText variant="bodyStrong">Conferir cifras ({preview.length})</AppText>
          <AppText>As cifras serão salvas como cópias. As versões que você já tem serão mantidas.</AppText>
          <FlatList
            data={preview}
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item }) => (
              <View style={styles.item}>
                <AppText variant="bodyStrong">{item.title}</AppText>
                <AppText color="textMuted">
                  {[item.artist, 'Tom ' + item.currentKey].filter(Boolean).join(' · ')}
                </AppText>
              </View>
            )}
          />
          <Button
            label="Adicionar à biblioteca"
            loading={busy}
            onPress={() =>
              run(async () => {
                await songs.importCopies(preview);
                router.back();
                Alert.alert('Cifras adicionadas', `Total na importação: ${preview.length}`);
              })
            }
          />
          <Button label="Cancelar" variant="ghost" disabled={busy} onPress={() => setPreview([])} />
        </View>
      </Screen>
    );

  return (
    <Screen edges={['bottom']}>
      <View style={styles.content}>
        <SegmentedControl<'send' | 'receive'>
          options={[
            { value: 'send', label: 'Enviar' },
            { value: 'receive', label: 'Receber' },
          ]}
          value={mode}
          onChange={(v) => {
            if (!busy) setMode(v);
          }}
        />
      </View>
      {mode === 'receive' ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Button
            label="Ler QR Code"
            icon="qr-code-outline"
            disabled={busy}
            onPress={() =>
              run(async () => {
                if (!(await askCamera()).granted)
                  throw new AppError(
                    'Permita o uso da câmera nos ajustes do aparelho ou abra o arquivo recebido.',
                  );
                reader.current = qrReader();
                setProgress('Aponte a câmera para o QR Code do ChordSet.');
              })
            }
          />
          <AppText>Se recebeu por Bluetooth ou Quick Share, procure o arquivo ChordSet em Downloads.</AppText>
          <Button
            label="Abrir arquivo recebido"
            variant="secondary"
            icon="folder-open-outline"
            disabled={busy}
            onPress={() => run(open)}
          />
        </ScrollView>
      ) : (
        <>
          <View style={styles.search}>
            <SearchField value={text} onChangeText={setText} placeholder="Buscar cifra ou artista" />
          </View>
          {error ? (
            <ErrorState message={toUserMessage(error)} onRetry={reload} />
          ) : loading ? (
            <LoadingView />
          ) : (
            <FlatList
              style={styles.flex}
              data={data}
              keyboardShouldPersistTaps="handled"
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <PickSongRow song={item} order={selected.indexOf(item.id)} onToggle={toggle} />
              )}
              ListEmptyComponent={<AppText align="center">Nenhuma cifra encontrada.</AppText>}
            />
          )}
          <View style={styles.content}>
            <AppText variant="bodyStrong" accessibilityLiveRegion="polite">
              {selected.length ? `Cifras selecionadas: ${selected.length}` : 'Escolha uma ou mais cifras'}
            </AppText>
            <Button
              label="Gerar QR Code"
              icon="qr-code-outline"
              disabled={!selected.length || busy}
              onPress={() => send(true)}
            />
            <Button
              label="Bluetooth ou Wi-Fi"
              variant="secondary"
              icon="share-social-outline"
              disabled={!selected.length || busy}
              onPress={() => send(false)}
            />
            <AppText variant="caption" color="textMuted">
              No menu do aparelho, escolha Bluetooth ou Quick Share, se disponível.
            </AppText>
          </View>
        </>
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.sm },
  search: { paddingHorizontal: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  item: { paddingVertical: spacing.sm },
});
