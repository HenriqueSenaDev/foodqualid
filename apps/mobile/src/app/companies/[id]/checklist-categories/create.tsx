import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { SecondaryHeader } from '@/components/secondary-header';
import { TextField } from '@/components/text-field';
import { colors } from '@/constants/colors';
import { createChecklistCategory } from '@/lib/checklist-categories';
import { ApiError } from '@/lib/http-client';

export default function CreateChecklistCategoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id: companyId, companyName } = useLocalSearchParams<{
    id: string;
    companyName?: string;
  }>();

  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<string[]>(['', '']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAddItem = () => {
    setItems((prev) => [...prev, '']);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, text: string) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = text;
      return copy;
    });
  };

  const handleSubmit = async () => {
    if (!companyId) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('Informe o nome da categoria.');
      return;
    }

    const validItems = items
      .map((item) => item.trim())
      .filter((statement) => statement.length > 0);

    if (validItems.length === 0) {
      setErrorMessage('Adicione pelo menos um item à categoria.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await createChecklistCategory(companyId, {
        name: trimmedName,
        notes: notes.trim() || undefined,
        items: validItems.map((statement) => ({ statement })),
      });

      router.dismissTo({
        pathname: `/companies/${companyId}/checklist-categories` as any,
        params: {
          created: Date.now().toString(),
          ...(companyName ? { companyName } : {}),
        },
      });
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Não foi possível cadastrar a categoria. Tente novamente.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = useCallback(() => {
    if (!companyId) return;
    router.dismissTo({
      pathname: `/companies/${companyId}/checklist-categories` as any,
      params: companyName ? { companyName } : {},
    } as any);
  }, [companyId, companyName, router]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          handleBack();
          return true;
        },
      );

      return () => subscription.remove();
    }, [handleBack]),
  );

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader
        companyName={companyName}
        title="Nova Categoria"
        onBack={handleBack}
      />

      <ScrollView
        contentContainerStyle={[
          styles.formContent,
          { paddingBottom: Math.max(48, insets.bottom + 24) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {errorMessage ? (
          <View style={styles.errorBox}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={20}
              color={colors.danger}
            />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* INFORMATION SECTION */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>INFORMAÇÕES</Text>

          <TextField
            label="Nome da categoria"
            variant="light"
            value={name}
            onChangeText={setName}
            maxLength={60}
            showLimitReached
            placeholder="Ex: Higiene e manipulação"
            containerStyle={styles.inputSpacing}
          />

          <TextField
            label="Observações (opcional)"
            variant="light"
            value={notes}
            onChangeText={setNotes}
            maxLength={255}
            showLimitReached
            placeholder="Observações sobre a categoria..."
            containerStyle={styles.inputSpacingLast}
          />
        </View>

        {/* ITEMS SECTION */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>ITENS DA CATEGORIA</Text>

          <View style={styles.itemsList}>
            {items.map((itemValue, index) => (
              <View key={index} style={styles.itemRow}>
                <View style={styles.itemInputFlex}>
                  <TextField
                    label={`Item ${index + 1}`}
                    variant="light"
                    value={itemValue}
                    onChangeText={(text) => handleItemChange(index, text)}
                    maxLength={150}
                    showLimitReached
                    placeholder="Descreva o item de verificação..."
                    containerStyle={styles.itemInputMargin}
                  />
                </View>

                {items.length > 1 ? (
                  <Pressable
                    onPress={() => handleRemoveItem(index)}
                    style={({ pressed }) => [
                      styles.deleteButton,
                      pressed && styles.deleteButtonPressed,
                    ]}
                    accessibilityLabel={`Remover item ${index + 1}`}
                  >
                    <MaterialCommunityIcons
                      name="trash-can-outline"
                      size={20}
                      color={colors.danger}
                    />
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>

          <View style={styles.addItemRow}>
            <Button
              label="Novo item"
              variant="primary"
              onPress={handleAddItem}
              icon={
                <MaterialCommunityIcons
                  name="plus"
                  size={18}
                  color={colors.brandDeep}
                />
              }
            />
          </View>
        </View>

        {/* ACTION BUTTONS */}
        <View style={styles.buttonRow}>
          <View style={styles.cancelButtonWrapper}>
            <Button
              label="Cancelar"
              variant="outline-dark"
              onPress={handleBack}
              disabled={isSubmitting}
            />
          </View>
          <View style={styles.saveButtonWrapper}>
            <Button
              label="Salvar categoria"
              variant="dark"
              onPress={handleSubmit}
              loading={isSubmitting}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  formContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  sectionContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: colors.brandDeep,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  inputSpacing: {
    marginBottom: 10,
  },
  inputSpacingLast: {
    marginBottom: 0,
  },
  errorBox: {
    alignItems: 'center',
    backgroundColor: '#FDE8E8',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    padding: 12,
  },
  errorText: {
    color: colors.danger,
    flex: 1,
    fontSize: 13,
  },
  itemsList: {
    gap: 6,
  },
  itemRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  itemInputFlex: {
    flex: 1,
  },
  itemInputMargin: {
    marginBottom: 0,
  },
  deleteButton: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: '#DFE4EA',
    borderRadius: 7,
    borderWidth: 1,
    height: 45,
    justifyContent: 'center',
    width: 44,
  },
  deleteButtonPressed: {
    opacity: 0.7,
    backgroundColor: '#F9FAFB',
  },
  addItemRow: {
    alignItems: 'flex-start',
    marginTop: 10,
  },
  buttonRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  cancelButtonWrapper: {
    flexShrink: 1,
    minWidth: 100,
  },
  saveButtonWrapper: {
    flexGrow: 1,
    flexShrink: 0,
  },
});
