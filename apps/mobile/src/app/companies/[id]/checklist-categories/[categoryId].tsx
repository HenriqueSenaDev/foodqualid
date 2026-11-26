import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button, ButtonGroup } from '@/components/button';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { TextField } from '@/components/text-field';
import { colors } from '@/constants/colors';
import {
  ChecklistCategoryDetail,
  getChecklistCategory,
  updateChecklistCategory,
} from '@/lib/checklist-categories';
import { ApiError } from '@/lib/http-client';
import { useKeyboardAwareScroll } from '@/lib/use-keyboard-aware-scroll';

type ItemFormValue = { id?: string; statement: string };

export default function EditChecklistCategoryScreen() {
  const router = useRouter();
  const {
    scrollViewRef,
    viewportRef,
    onInputFocus,
    onScroll,
    onViewportLayout,
    bottomPadding,
  } = useKeyboardAwareScroll();
  const { id: companyId, categoryId, companyName } = useLocalSearchParams<{
    id: string;
    categoryId: string;
    companyName?: string;
  }>();
  const [category, setCategory] = useState<ChecklistCategoryDetail | null>(null);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<ItemFormValue[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const goBack = useCallback(() => {
    router.dismissTo({
      pathname: `/companies/${companyId}/checklist-categories` as any,
      params: companyName ? { companyName } : {},
    } as any);
  }, [companyId, companyName, router]);

  useEffect(() => {
    if (!companyId || !categoryId) return;
    let active = true;
    getChecklistCategory(companyId, categoryId)
      .then((result) => {
        if (!active) return;
        setCategory(result);
        setName(result.name);
        setNotes(result.notes ?? '');
        setItems(result.items.map((item) => ({ id: item.id, statement: item.statement })));
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(error instanceof ApiError ? error.message : 'Não foi possível carregar a categoria.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryId, companyId, attempt]);

  const loadCategory = useCallback(() => {
    setLoading(true);
    setErrorMessage(null);
    setAttempt((current) => current + 1);
  }, []);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack();
        return true;
      });
      return () => subscription.remove();
    }, [goBack]),
  );

  const handleRemoveItem = (index: number) => {
    setErrorMessage(null);
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleSave = async () => {
    if (!companyId || !categoryId) return;
    if (!name.trim()) {
      setErrorMessage('Informe o nome da categoria.');
      return;
    }
    const validItems = items
      .map((item) => ({ ...item, statement: item.statement.trim() }))
      .filter((item) => item.statement.length > 0);
    if (validItems.length === 0) {
      setErrorMessage('A categoria precisa ter pelo menos um item.');
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    try {
      await updateChecklistCategory(companyId, categoryId, {
        name: name.trim(),
        notes,
        items: validItems,
      });
      goBack();
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? error.message : 'Não foi possível atualizar a categoria.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddItem = () => {
    setErrorMessage(null);
    setItems((current) => [...current, { statement: '' }]);
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader companyName={companyName} title="Editar Categoria" onBack={goBack} />
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.bodyText}>Carregando categoria...</Text>
        </View>
      ) : errorMessage && !category ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={loadCategory} />
        </View>
      ) : (
        <View ref={viewportRef} onLayout={onViewportLayout} style={styles.formArea}>
        <ScrollView
          ref={scrollViewRef}
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[styles.content, { paddingBottom: bottomPadding }]}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
        >
          {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>INFORMAÇÕES</Text>
            <TextField
              label="Nome da categoria"
              variant="light"
              value={name}
              onChangeText={setName}
              onFocus={onInputFocus}
              maxLength={60}
              showLimitReached
              placeholder="Ex: Higiene e manipulação"
            />
            <TextField
              label="Observações (opcional)"
              variant="light"
              value={notes}
              onChangeText={setNotes}
              onFocus={onInputFocus}
              maxLength={255}
              showLimitReached
              placeholder="Observações sobre a categoria..."
            />
          </View>

          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>CHECKLIST</Text>
            {items.map((item, index) => (
              <View key={item.id ?? `new-${index}`} style={styles.itemRow}>
                <TextField
                  containerStyle={styles.itemField}
                  label={`Item ${index + 1}`}
                  variant="light"
                  value={item.statement}
                  onChangeText={(statement) =>
                    setItems((current) =>
                      current.map((entry, itemIndex) =>
                        itemIndex === index ? { ...entry, statement } : entry,
                      ),
                    )
                  }
                  onFocus={onInputFocus}
                  maxLength={150}
                  showLimitReached
                  placeholder="Descreva o item de verificação..."
                  rightAccessory={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remover item ${index + 1}`}
                      hitSlop={8}
                      onPress={() => handleRemoveItem(index)}
                      style={styles.removeItemButton}
                    >
                      <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.danger} />
                    </Pressable>
                  }
                />
              </View>
            ))}
            <Button
              label="Novo item"
              variant="primary"
              onPress={handleAddItem}
              icon={<MaterialCommunityIcons name="plus" size={18} color={colors.brandDeep} />}
              style={styles.addItemButton}
            />
          </View>

          <ButtonGroup style={styles.actions}>
            <Button label="Cancelar" variant="outline-dark" disabled={saving} onPress={goBack} />
            <Button label="Salvar alterações" variant="dark" loading={saving} onPress={() => void handleSave()} />
          </ButtonGroup>
        </ScrollView>
        </View>
      )}
      {companyId ? (
        <CompanyBottomNav companyId={companyId} companyName={companyName} activeTab="checklists" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  formArea: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16 },
  centered: { alignItems: 'center', flex: 1, gap: 12, justifyContent: 'center', paddingHorizontal: 28 },
  bodyText: { color: colors.textDark, fontSize: 14 },
  errorText: { color: colors.danger, fontSize: 13 },
  sectionContainer: { marginBottom: 20 },
  sectionTitle: { color: colors.brandDeep, fontSize: 15, fontWeight: '600', letterSpacing: 0.2, marginBottom: 8 },
  addItemButton: { alignSelf: 'flex-start', marginTop: 8 },
  itemRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  itemField: { flex: 1, marginBottom: 4 },
  removeItemButton: { alignItems: 'center', height: 44, justifyContent: 'center', width: 36 },
  actions: { marginTop: 14 },
});
