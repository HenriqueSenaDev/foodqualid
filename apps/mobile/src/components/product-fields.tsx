import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, ButtonGroup } from '@/components/button';
import { DropdownField } from '@/components/dropdown-field';
import { TextField } from '@/components/text-field';
import { unitOfMeasureOptions } from '@/lib/product-units';
import { ProductGroup, PRODUCT_GROUPS } from '@/lib/products';
import { colors } from '@/constants/colors';

type ProductFieldsProps = {
  name: string;
  group: ProductGroup | null;
  unitOfMeasure: string;
  observations: string;
  errorMessage: string | null;
  isSubmitting: boolean;
  onNameChange: (value: string) => void;
  onGroupChange: (value: ProductGroup) => void;
  onUnitOfMeasureChange: (value: string) => void;
  onObservationsChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
};

export function ProductFields({
  name,
  group,
  unitOfMeasure,
  observations,
  errorMessage,
  isSubmitting,
  onNameChange,
  onGroupChange,
  onUnitOfMeasureChange,
  onObservationsChange,
  onSubmit,
  onCancel,
}: ProductFieldsProps) {
  const scrollRef = useRef<ScrollView>(null);
  const observationsFocused = useRef(false);
  const [openDropdown, setOpenDropdown] = useState<'group' | 'unit' | null>(null);

  const scrollToObservations = useCallback(() => {
    if (!observationsFocused.current) return;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', scrollToObservations);
    return () => subscription.remove();
  }, [scrollToObservations]);

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        onContentSizeChange={scrollToObservations}
        onLayout={scrollToObservations}
        showsVerticalScrollIndicator={false}
      >
          {errorMessage ? (
            <View style={styles.errorBox}>
              <MaterialCommunityIcons name="alert-circle-outline" size={20} color={colors.danger} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>INFORMAÇÕES</Text>
            <TextField
              label="Nome do produto"
              required
              variant="light"
              value={name}
              onChangeText={onNameChange}
              onFocus={() => setOpenDropdown(null)}
              maxLength={120}
              showLimitReached
              placeholder="Ex: Requeijão"
            />

            <DropdownField
              label="Grupo de armazenamento"
              required
              value={group}
              options={PRODUCT_GROUPS}
              open={openDropdown === 'group'}
              onOpenChange={(open) => setOpenDropdown(open ? 'group' : null)}
              onChange={(value) => onGroupChange(value as ProductGroup)}
              placeholder="Selecione o grupo de armazenamento"
            />

            <DropdownField
              label="Unidade de medida"
              required
              value={unitOfMeasure || null}
              options={unitOfMeasureOptions(unitOfMeasure)}
              open={openDropdown === 'unit'}
              onOpenChange={(open) => setOpenDropdown(open ? 'unit' : null)}
              onChange={onUnitOfMeasureChange}
              placeholder="Selecione a unidade de medida"
            />

            <TextField
              label="Observações"
              variant="light"
              value={observations}
              onChangeText={onObservationsChange}
              maxLength={500}
              showLimitReached
              multiline
              scrollEnabled={false}
              textAlignVertical="top"
              placeholder="Instruções/dicas de manuseio e armazenamento"
              style={styles.observationsInput}
              onFocus={() => {
                setOpenDropdown(null);
                observationsFocused.current = true;
                scrollToObservations();
              }}
              onBlur={() => {
                observationsFocused.current = false;
              }}
            />
          </View>

          <ButtonGroup style={styles.actions}>
            <Button
              label="Cancelar"
              variant="outline-dark"
              disabled={isSubmitting}
              onPress={onCancel}
            />
            <Button
              label="Salvar produto"
              variant="dark"
              loading={isSubmitting}
              onPress={onSubmit}
            />
          </ButtonGroup>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 48,
  },
  section: {
    marginBottom: 4,
    zIndex: 1,
  },
  sectionTitle: {
    color: colors.brandDeep,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  observationsInput: {
    minHeight: 72,
  },
  actions: { marginTop: 4 },
  errorBox: {
    alignItems: 'center',
    backgroundColor: '#FFF0ED',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    padding: 12,
  },
  errorText: {
    color: colors.danger,
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
});
