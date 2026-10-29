import { ReactNode, useRef, useState } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

import { colors } from '@/constants/colors';

export type TextFieldVariant = 'dark' | 'light';

export type TextFieldProps = TextInputProps & {
  label: string;
  required?: boolean;
  error?: string;
  variant?: TextFieldVariant;
  rightAccessory?: ReactNode;
  showLimitReached?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

export function TextField({
  label,
  required = false,
  error,
  variant = 'dark',
  rightAccessory,
  showLimitReached = false,
  style,
  containerStyle,
  placeholderTextColor,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const inputRef = useRef<TextInput>(null);
  const [isFocused, setIsFocused] = useState(false);
  const hasError = Boolean(error);
  const isLight = variant === 'light';
  const { maxLength, value } = inputProps;
  const limitReached =
    showLimitReached && maxLength !== undefined && (value?.length ?? 0) >= maxLength;
  const message = error ?? (limitReached ? 'Limite de caracteres atingido.' : undefined);

  const defaultPlaceholderColor = isLight ? '#878787' : colors.textMuted;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <Pressable
        accessible={false}
        onPress={() => inputRef.current?.focus()}
        style={[
          styles.field,
          isLight ? styles.fieldLight : styles.fieldDark,
          hasError && styles.fieldWithError,
          isFocused && !hasError && (isLight ? styles.fieldFocusedLight : styles.fieldFocusedDark),
        ]}
      >
        <View style={styles.control}>
          <Text style={[styles.label, isLight ? styles.labelLight : styles.labelDark]}>
            {label}
            {required ? <Text style={styles.asterisk}> *</Text> : null}
          </Text>
          <TextInput
            ref={inputRef}
            accessibilityLabel={label}
            includeFontPadding={false}
            placeholderTextColor={placeholderTextColor ?? defaultPlaceholderColor}
            style={[styles.input, isLight ? styles.inputLight : styles.inputDark, style]}
            onFocus={(event) => {
              setIsFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setIsFocused(false);
              onBlur?.(event);
            }}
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
    marginBottom: 12,
  },
  field: {
    alignItems: 'center',
    borderRadius: 7,
    borderWidth: 2,
    flexDirection: 'row',
    height: 52,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  fieldDark: {
    backgroundColor: colors.fieldBg,
    borderColor: 'transparent',
  },
  fieldLight: {
    backgroundColor: colors.white,
    borderColor: 'transparent',
  },
  fieldWithError: {
    borderColor: colors.danger,
  },
  fieldFocusedDark: {
    borderColor: '#A8CE4D',
  },
  fieldFocusedLight: {
    borderColor: colors.brandDeep,
  },
  control: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
  labelDark: {
    color: colors.fieldLabel,
  },
  labelLight: {
    color: colors.brandDeep,
    fontWeight: '600',
  },
  asterisk: {
    color: colors.danger,
    fontSize: 12,
  },
  input: {
    fontSize: 15,
    lineHeight: 21,
    marginTop: 3,
    padding: 0,
  },
  inputDark: {
    color: colors.fieldValue,
  },
  inputLight: {
    color: colors.brandDeep,
  },
  error: {
    color: colors.danger,
    fontSize: 11,
    marginTop: 4,
  },
});
