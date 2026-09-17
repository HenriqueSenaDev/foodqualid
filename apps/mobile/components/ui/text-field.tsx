import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

import { colors } from '@/constants/colors';

type TextFieldProps = TextInputProps & {
  label: string;
  required?: boolean;
  error?: string;
};

export function TextField({ label, required = false, error, style, ...inputProps }: TextFieldProps) {
  const hasError = Boolean(error);

  return (
    <View style={styles.wrapper}>
      <View style={[styles.field, hasError && styles.fieldWithError]}>
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.asterisk}> *</Text> : null}
        </Text>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.fieldValue}
          style={[styles.input, style]}
          {...inputProps}
        />
      </View>
      {hasError ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 17,
  },
  field: {
    backgroundColor: colors.fieldBg,
    borderColor: colors.fieldBorder,
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 45,
    paddingBottom: 6,
    paddingHorizontal: 11,
    paddingTop: 7,
  },
  fieldWithError: {
    borderColor: colors.danger,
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
    fontSize: 14,
    lineHeight: 18,
    marginTop: 2,
    padding: 0,
  },
  error: {
    color: colors.danger,
    fontSize: 11,
    marginTop: 6,
  },
});
