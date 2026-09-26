import { ReactNode, useRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

import { colors } from '@/constants/colors';

export type TextFieldProps = TextInputProps & {
  label: string;
  required?: boolean;
  error?: string;
  rightAccessory?: ReactNode;
  showLimitReached?: boolean;
};

export function TextField({
  label,
  required = false,
  error,
  rightAccessory,
  showLimitReached = false,
  style,
  ...inputProps
}: TextFieldProps) {
  const inputRef = useRef<TextInput>(null);
  const hasError = Boolean(error);
  const { maxLength, value } = inputProps;
  const limitReached =
    showLimitReached && maxLength !== undefined && (value?.length ?? 0) >= maxLength;
  const message = error ?? (limitReached ? 'Limite de caracteres atingido.' : undefined);

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessible={false}
        onPress={() => inputRef.current?.focus()}
        style={[styles.field, hasError && styles.fieldWithError]}
      >
        <View style={styles.control}>
          <Text style={styles.label}>
            {label}
            {required ? <Text style={styles.asterisk}> *</Text> : null}
          </Text>
          <TextInput
            ref={inputRef}
            accessibilityLabel={label}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, style]}
            {...inputProps}
          />
        </View>
        {rightAccessory}
      </Pressable>
      {message ? <Text style={styles.error}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 19,
  },
  field: {
    alignItems: 'center',
    backgroundColor: colors.fieldBg,
    borderColor: colors.fieldBorder,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 43,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  fieldWithError: {
    borderColor: colors.danger,
  },
  control: {
    flex: 1,
  },
  label: {
    color: colors.fieldLabel,
    fontSize: 10,
    lineHeight: 12,
  },
  asterisk: {
    color: colors.danger,
    fontSize: 10,
  },
  input: {
    color: colors.fieldValue,
    fontSize: 13,
    lineHeight: 17,
    marginTop: 1,
    padding: 0,
  },
  error: {
    color: colors.danger,
    fontSize: 11,
    marginTop: 6,
  },
});
