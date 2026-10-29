import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button } from './button';
import { colors } from '@/constants/colors';
import {
  ChecklistDetail,
  formatChecklistDate,
  getChecklistDetail,
  listChecklists,
} from '@/lib/checklists';

export function useChecklistRead<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const version = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++version.current;
    setLoading(true);
    setError(undefined);
    try {
      const next = await load();
      if (current === version.current) setData(next);
    } catch (err) {
      if (current === version.current)
        setError(
          err instanceof Error ? err.message : 'Não foi possível carregar.',
        );
    } finally {
      if (current === version.current) setLoading(false);
    }
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      void refresh();
      return () => {
        version.current++;
      };
    }, [refresh]),
  );
  return { data, error, loading, refresh };
}

export function ReadState({
  loading,
  error,
  retry,
}: {
  loading: boolean;
  error?: string;
  retry: () => void;
}) {
  if (loading)
    return (
      <View style={styles.state}>
        <ActivityIndicator />
        <Text>Carregando checklists...</Text>
      </View>
    );
  if (error)
    return (
      <View style={styles.state}>
        <Text accessibilityRole="alert">{error}</Text>
        <Button label="Tentar novamente" onPress={retry} />
      </View>
    );
  return null;
}

export function ChecklistHistory({
  companyId,
  companyName,
}: {
  companyId: string;
  companyName: string;
}) {
  const router = useRouter();
  const load = useCallback(() => listChecklists(companyId), [companyId]);
  const state = useChecklistRead(load);
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={state.loading} onRefresh={state.refresh} />
      }
    >
      <Text style={styles.title}>{companyName}</Text>
      <Text style={styles.heading}>Histórico de checklists</Text>
      <Text>Somente leitura</Text>
      <ReadState
        loading={state.loading}
        error={state.error}
        retry={state.refresh}
      />
      {!state.loading && !state.error && state.data?.length === 0 ? (
        <Text>Nenhum checklist registrado ainda.</Text>
      ) : null}
      {!state.loading && !state.error &&
        state.data?.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`Abrir checklist de ${formatChecklistDate(item.createdAt)}`}
            style={styles.card}
            onPress={() =>
              router.push({
                pathname: '/companies/[id]/checklists/[checklistId]',
                params: { id: companyId, checklistId: item.id },
              } as never)
            }
          >
            <Text style={styles.heading}>
              {formatChecklistDate(item.createdAt)}
            </Text>
            <Text>
              {item.categoriesCount}{' '}
              {item.categoriesCount === 1 ? 'categoria' : 'categorias'}
            </Text>
          </Pressable>
        ))}
      <Button
        label="Atualizar histórico"
        onPress={state.refresh}
        disabled={state.loading}
      />
      <Button
        label="Voltar"
        variant="outline-dark"
        onPress={() => router.replace('/owner-checklists' as never)}
      />
    </ScrollView>
  );
}

function AnswerPhoto({
  photo,
  statement,
  retry,
}: {
  photo: NonNullable<
    ChecklistDetail['categories'][number]['items'][number]['photo']
  >;
  statement: string;
  retry: () => void;
}) {
  const [failed, setFailed] = useState(false);
  if (photo.unavailable || !photo.url || failed)
    return (
      <View>
        <Text accessibilityRole="alert">Não foi possível carregar a foto.</Text>
        <Button
          label="Tentar carregar foto novamente"
          onPress={() => {
            setFailed(false);
            retry();
          }}
        />
      </View>
    );
  return (
    <Image
      source={{ uri: photo.url }}
      accessibilityLabel={`Foto: ${statement}`}
      style={styles.photo}
      resizeMode="contain"
      onError={() => setFailed(true)}
    />
  );
}
const labels = {
  COMPLIANT: 'Conforme',
  NON_COMPLIANT: 'Não conforme',
  NOT_APPLICABLE: 'N/A',
};
export function ChecklistDetails({
  companyId,
  checklistId,
}: {
  companyId: string;
  checklistId: string;
}) {
  const router = useRouter();
  const load = useCallback(
    () => getChecklistDetail(companyId, checklistId),
    [companyId, checklistId],
  );
  const state = useChecklistRead(load);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Detalhe do checklist</Text>
      <ReadState
        loading={state.loading}
        error={state.error}
        retry={state.refresh}
      />
      {!state.loading && !state.error && state.data ? (
        <>
          <Text style={styles.heading}>{state.data.company.name}</Text>
          <Text>
            {formatChecklistDate(state.data.createdAt)} · Somente leitura
          </Text>
          <Text accessibilityRole="text">
            Relatório PDF ainda não disponível.
          </Text>
          {state.data.categories.length === 0 ? (
            <Text>Nenhum item disponível neste checklist.</Text>
          ) : null}
          {state.data.categories.map((category) => (
            <View key={category.id} style={styles.card}>
              <Text style={styles.heading}>{category.name}</Text>
              {category.items.map((item) => (
                <View key={item.id} style={styles.item}>
                  <Text style={styles.heading}>{item.statement}</Text>
                  <Text>{labels[item.answer]}</Text>
                  {item.notes ? <Text>Observações: {item.notes}</Text> : null}
                  {item.photo ? (
                    <AnswerPhoto
                      photo={item.photo}
                      statement={item.statement}
                      retry={state.refresh}
                    />
                  ) : null}
                </View>
              ))}
            </View>
          ))}
        </>
      ) : null}
      <Button
        label="Voltar ao histórico"
        variant="outline-dark"
        onPress={() =>
          router.replace({
            pathname: '/companies/[id]/checklist-categories',
            params: { id: companyId },
          } as never)
        }
      />
    </ScrollView>
  );
}
export const checklistReadStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: 20, paddingTop: 40, paddingBottom: 48, gap: 16 },
  title: { fontSize: 22, fontWeight: '700', color: colors.brandDeep },
  heading: { fontSize: 16, fontWeight: '600', color: colors.textDark },
  card: {
    backgroundColor: colors.white,
    borderRadius: 8,
    padding: 16,
    gap: 12,
  },
  item: {
    gap: 8,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
  },
  state: { padding: 20, gap: 12 },
  photo: { width: '100%', height: 220 },
});
const styles = checklistReadStyles;
