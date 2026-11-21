import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

export type SelectOption = { value: string; label: string; shortLabel?: string };

type SelectFieldProps = {
  label: string;
  value: string | null;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  disabled?: boolean;
};

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Selecione uma opção',
  required = false,
  error,
  disabled = false,
}: SelectFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find((option) => option.value === value);

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selectedOption?.label ?? placeholder}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setIsOpen(true)}
        style={({ pressed }) => [
          styles.field,
          error && styles.fieldWithError,
          isOpen && !error && styles.fieldFocused,
          pressed && !disabled && styles.fieldPressed,
          disabled && styles.disabled,
        ]}
      >
        <View style={styles.control}>
          <Text style={styles.label}>
            {label}
            {required ? <Text style={styles.asterisk}> *</Text> : null}
          </Text>
          <Text style={[styles.value, !selectedOption && styles.placeholder]} numberOfLines={1}>
            {selectedOption?.shortLabel ?? selectedOption?.label ?? placeholder}
          </Text>
        </View>
        <MaterialCommunityIcons name="chevron-down" size={22} color={colors.brandDeep} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal
        transparent
        animationType="fade"
        visible={isOpen}
        onRequestClose={() => setIsOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setIsOpen(false)}>
          <Pressable style={styles.optionsCard} accessibilityViewIsModal onPress={() => undefined}>
            <Text style={styles.optionsTitle}>{label}</Text>
            {options.map((option, index) => (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected: option.value === value }}
                onPress={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                style={({ pressed }) => [
                  styles.option,
                  index === options.length - 1 && styles.lastOption,
                  pressed && styles.optionPressed,
                ]}
              >
                <Text style={styles.optionText}>{option.label}</Text>
                {option.value === value ? (
                  <MaterialCommunityIcons name="check" size={20} color={colors.brandDeep} />
                ) : null}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  field: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: 'transparent',
    borderRadius: 7,
    borderWidth: 2,
    flexDirection: 'row',
    height: 52,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  fieldWithError: { borderColor: colors.danger },
  fieldFocused: { borderColor: colors.brandDeep },
  fieldPressed: { backgroundColor: '#F9FAFB' },
  disabled: { opacity: 0.55 },
  control: { flex: 1 },
  label: { color: colors.brandDeep, fontSize: 12, fontWeight: '600', lineHeight: 16 },
  asterisk: { color: colors.danger, fontSize: 12 },
  value: { color: colors.brandDeep, fontSize: 15, lineHeight: 21, marginTop: 3 },
  placeholder: { color: '#878787' },
  error: { color: colors.danger, fontSize: 11, marginTop: 4 },
  overlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  optionsCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    maxWidth: 360,
    padding: 16,
    width: '100%',
  },
  optionsTitle: { color: colors.brandDeep, fontSize: 16, fontWeight: '600', marginBottom: 8 },
  option: {
    alignItems: 'center',
    borderBottomColor: '#E8E8E8',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  optionPressed: { opacity: 0.65 },
  lastOption: { borderBottomWidth: 0 },
  optionText: { color: colors.textDark, fontSize: 14 },
});
