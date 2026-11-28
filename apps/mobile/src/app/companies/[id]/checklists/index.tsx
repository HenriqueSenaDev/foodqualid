import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { AppHeader } from '@/components/app-header';
import { ChecklistHeader } from '@/components/checklist-header';
import { OwnerBottomNav } from '@/components/owner-bottom-nav';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import {
  ChecklistHistoryItem,
  formatChecklistDate,
  listChecklists,
} from '@/lib/checklists';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; checklists: ChecklistHistoryItem[] };

export default function OwnerChecklistsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id: companyId, companyName } = useLocalSearchParams<{
    id: string;
    companyName?: string;
  }>();
  const [state, setState] = useState<ScreenState>({ status: 'loading' });

  const load = useCallback(async () => {
    if (!companyId) {
      setState({ status: 'error', message: 'Empresa não informada.' });
      return;
    }
    setState((current) => current.status === 'ready' ? current : { status: 'loading' });
    try {
      setState({ status: 'ready', checklists: await listChecklists(companyId) });
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof ApiError
          ? error.message
          : 'Não foi possível carregar os checklists. Tente novamente.',
      });
    }
  }, [companyId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const goHome = useCallback(() => {
    router.replace({ pathname: '/home', params: { role: 'OWNER' } });
  }, [router]);

  const currentCompanyName = companyName || undefined;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader companyName={currentCompanyName} title="Checklists" onBack={goHome} showBackButton={false} />
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>HISTÓRICO DE CHECKLISTS</Text>
      </View>

      {state.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.secondaryText}>Carregando checklists...</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="alert-circle-outline" size={42} color={colors.danger} />
          <Text style={styles.message}>{state.message}</Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={() => void load()} />
        </View>
      ) : state.checklists.length === 0 ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="clipboard-text-outline" size={48} color={colors.textDarkMuted} />
          <Text style={styles.message}>Nenhum checklist registrado ainda.</Text>
        </View>
      ) : (
        <FlatList
          data={state.checklists}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(20, insets.bottom + 12) }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Abrir checklist de ${formatChecklistDate(item.createdAt)}`}
              onPress={() => router.push({
                pathname: `/companies/${companyId}/checklists/${item.id}` as any,
                params: { role: 'OWNER', ...(currentCompanyName ? { companyName: currentCompanyName } : {}) },
              } as any)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>Checklist operacional da unidade</Text>
                <Text style={styles.cardSubtitle}>
                  {formatChecklistDate(item.createdAt)} · {item.categoriesCount}{' '}
                  {item.categoriesCount === 1 ? 'categoria' : 'categorias'}
                </Text>
              </View>
              <MaterialCommunityIcons name="eye-outline" size={20} color={colors.brandDeep} />
            </Pressable>
          )}
        />
      )}
      <OwnerBottomNav activeTab="checklists" companyId={companyId} companyName={currentCompanyName} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  sectionHeading: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  sectionTitle: { color: colors.brandDeep, fontSize: 13, fontWeight: '600', letterSpacing: 0.8 },
  list: { gap: 10, paddingHorizontal: 20 },
  card: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: '#F4F4F4',
    borderRadius: 7,
    borderWidth: 1,
    elevation: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 62,
    paddingHorizontal: 11,
    paddingVertical: 13,
  },
  cardText: { flex: 1, gap: 4 },
  cardTitle: { color: colors.textDark, fontSize: 14, fontWeight: '600', flexWrap: 'wrap' },
  cardSubtitle: { color: colors.textDarkMuted, fontSize: 11, lineHeight: 16, flexWrap: 'wrap' },
  pressed: { opacity: 0.75 },
  centered: { alignItems: 'center', flex: 1, gap: 14, justifyContent: 'center', paddingHorizontal: 28 },
  secondaryText: { color: colors.textDarkMuted, fontSize: 14 },
  message: { color: colors.textDark, fontSize: 15, textAlign: 'center' },
});
