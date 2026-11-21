import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

export type DropdownOption = { value: string; label: string; shortLabel?: string };

type DropdownFieldProps = {
  label: string;
  value: string | null;
  options: DropdownOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
};

const FIELD_HEIGHT = 52;

export function DropdownField({
  label,
  value,
  options,
  open,
  onOpenChange,
  onChange,
  placeholder = 'Selecione uma opção',
  required = false,
}: DropdownFieldProps) {
  const selectedOption = options.find((option) => option.value === value);

  return (
    <View style={[styles.wrapper, open && styles.wrapperOpen]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selectedOption?.label ?? placeholder}`}
        accessibilityState={{ expanded: open }}
        onPress={() => onOpenChange(!open)}
        style={({ pressed }) => [
          styles.field,
          open && styles.fieldOpen,
          pressed && styles.fieldPressed,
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
        <MaterialCommunityIcons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={22}
          color={colors.brandDeep}
        />
      </Pressable>

      {open ? (
        <View style={styles.list}>
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  onChange(option.value);
                  onOpenChange(false);
                }}
                style={({ pressed }) => [
                  styles.option,
                  isSelected && styles.optionSelected,
                  pressed && !isSelected && styles.optionPressed,
                ]}
              >
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 12, zIndex: 0 },
  wrapperOpen: { elevation: 10, zIndex: 10 },
  field: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: 'transparent',
    borderRadius: 7,
    borderWidth: 2,
    flexDirection: 'row',
    height: FIELD_HEIGHT,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  fieldOpen: { borderColor: colors.brandDeep },
  fieldPressed: { backgroundColor: '#F9FAFB' },
  control: { flex: 1 },
  label: { color: colors.brandDeep, fontSize: 12, fontWeight: '600', lineHeight: 16 },
  asterisk: { color: colors.danger, fontSize: 12 },
  value: { color: colors.brandDeep, fontSize: 15, lineHeight: 21, marginTop: 3 },
  placeholder: { color: '#878787' },
  list: {
    backgroundColor: colors.white,
    borderColor: '#E5E7EB',
    borderRadius: 7,
    borderWidth: 1,
    boxShadow: '0px 1px 3px rgba(166, 175, 195, 0.4)',
    elevation: 10,
    gap: 5,
    left: 0,
    paddingVertical: 10,
    position: 'absolute',
    right: 0,
    top: FIELD_HEIGHT + 4,
  },
  option: {
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  optionSelected: { backgroundColor: '#0E2F2A' },
  optionPressed: { backgroundColor: '#F4F4F4' },
  optionText: { color: '#878787', fontSize: 14, lineHeight: 24 },
  optionTextSelected: { color: colors.white },
});
