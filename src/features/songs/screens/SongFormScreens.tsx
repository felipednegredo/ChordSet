import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { AppText, Button, EmptyState, ErrorState, LoadingView } from '../../../components';
import { TRASH_DAYS } from '../../../database/constants';
import { useRepositories } from '../../../database/useRepositories';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { logError, toUserMessage } from '../../../services/errors';
import type { SongInput } from '../../../types';
import { SongForm } from '../components/SongForm';
import { SourceLink } from '../components/SourceLink';
import { WebImportCard } from '../components/WebImportCard';
import { getSharedText } from '../sharedText';
import { type ImportedSong, isSharedLink, readSharedText } from '../webImport';

const EMPTY_SONG: SongInput = {
  title: '',
  artist: '',
  originalKey: 'C',
  currentKey: 'C',
  capo: 0,
  content: '',
  rhythm: '',
  tempo: null,
};

function fromImport(song: ImportedSong): SongInput {
  const key = song.key ?? EMPTY_SONG.originalKey;
  return {
    ...EMPTY_SONG,
    title: song.title,
    artist: song.artist,
    originalKey: key,
    currentKey: key,
    capo: song.capo,
    content: song.content,
    sourceUrl: song.sourceUrl,
  };
}

/** What came from the share menu: a link waits for the person to import it; a text fills the form. */
function readShared(id: string | undefined): { value: SongInput; link: string } {
  const shared = getSharedText(id);
  if (!shared?.text.trim()) return { value: EMPTY_SONG, link: '' };
  if (isSharedLink(shared.text)) return { value: EMPTY_SONG, link: shared.text.trim() };
  try {
    return { value: fromImport(readSharedText(shared.text, shared.subject)), link: '' };
  } catch (error) {
    logError('readShared', error);
    return { value: EMPTY_SONG, link: '' };
  }
}

export function NewSongScreen() {
  const { shared: sharedId } = useLocalSearchParams<{ shared?: string }>();
  const [shared] = useState(() => readShared(sharedId));
  const router = useRouter();
  const { songs } = useRepositories();
  // SongForm owns its state: a new key remounts it with the imported values.
  const [draft, setDraft] = useState({ value: shared.value, version: 0 });

  const create = async (input: SongInput) => {
    try {
      const song = await songs.create(input);
      router.replace({ pathname: '/song/[id]', params: { id: song.id } });
    } catch (error) {
      logError('createSong', error);
      Alert.alert('Não foi possível salvar', toUserMessage(error));
    }
  };

  const applyImport = (song: ImportedSong) => {
    setDraft((current) => ({ value: fromImport(song), version: current.version + 1 }));
    Alert.alert(
      'Cifra importada',
      [
        song.title || 'Sem título',
        song.key
          ? `Tom ${song.key}${song.capo ? ` · capo ${song.capo}` : ''}`
          : 'Confira o tom antes de salvar.',
      ].join('\n'),
    );
  };

  return (
    <SongForm
      key={draft.version}
      isNew
      startWithLink={!!shared.link && draft.version === 0}
      linkImport={<WebImportCard initialUrl={shared.link} onImported={applyImport} />}
      initialValue={draft.value}
      submitLabel="Salvar cifra"
      onSubmit={create}
      header={
        shared.value.content ? (
          <AppText color="textMuted" accessibilityRole="header">
            Texto recebido. Confira a cifra, o título e o tom e salve.
          </AppText>
        ) : undefined
      }
    />
  );
}

export function EditSongScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { songs } = useRepositories();
  // SongForm keeps its own state, so a refetch on focus never overwrites what is being typed.
  const {
    data: song,
    loading,
    error,
    reload,
  } = useAsyncResource(useCallback(() => songs.getById(id), [songs, id]));

  if (loading && song === undefined) return <LoadingView />;
  if (error) return <ErrorState message={toUserMessage(error)} onRetry={reload} />;
  if (!song) return <EmptyState icon="document-outline" title="Cifra não encontrada" />;

  const save = async (input: SongInput) => {
    try {
      await songs.update(song.id, input);
      router.back();
    } catch (err) {
      logError('updateSong', err);
      Alert.alert('Não foi possível salvar', toUserMessage(err));
    }
  };

  const confirmDelete = () => {
    Alert.alert(
      'Excluir cifra',
      `"${song.title}" sairá da biblioteca e dos repertórios. Você pode recuperá-la na lixeira por ${TRASH_DAYS} dias.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await songs.remove(song.id);
              router.dismissTo({ pathname: '/', params: { deletedId: song.id, deletedName: song.title } });
            } catch (err) {
              logError('deleteSong', err);
              Alert.alert('Não foi possível excluir', toUserMessage(err));
            }
          },
        },
      ],
    );
  };

  return (
    <SongForm
      key={song.id}
      initialValue={song}
      submitLabel="Salvar alterações"
      onSubmit={save}
      header={song.sourceUrl ? <SourceLink url={song.sourceUrl} /> : undefined}
      footer={<Button label="Excluir cifra" icon="trash-outline" variant="danger" onPress={confirmDelete} />}
    />
  );
}
