import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';

import { colors } from '@/constants/colors';

import { Spinner } from './spinner';

type ButtonVariant = 'primary' | 'outline' | 'outlineDark' | 'danger';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
}: ButtonProps) {
  const variantStyle = variantStyles[variant];
  const isBlocked = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: isBlocked }}
      accessibilityLabel={label}
      disabled={isBlocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variantStyle.container,
        pressed && styles.pressed,
        isBlocked && styles.blocked,
        style,
      ]}
    >
      {loading ? (
        <Spinner color={variantStyle.spinner} />
      ) : (
        <>
          {icon}
          <Text style={[styles.label, variantStyle.label]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  primary: {
    backgroundColor: colors.brandLime,
  },
  outline: {
    backgroundColor: 'transparent',
    borderColor: colors.brandLime,
    borderWidth: 1,
  },
  outlineDark: {
    backgroundColor: 'transparent',
    borderColor: colors.brandDeep,
    borderWidth: 1,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  pressed: {
    opacity: 0.85,
  },
  blocked: {
    opacity: 0.6,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
  primaryLabel: {
    color: colors.textDark,
  },
  outlineLabel: {
    color: colors.brandLime,
  },
  outlineDarkLabel: {
    color: colors.brandDeep,
  },
  dangerLabel: {
    color: colors.white,
  },
});

const variantStyles = {
  primary: { spinner: colors.brandDeep, container: styles.primary, label: styles.primaryLabel },
  outline: { spinner: colors.brandLime, container: styles.outline, label: styles.outlineLabel },
  outlineDark: { spinner: colors.brandDeep, container: styles.outlineDark, label: styles.outlineDarkLabel },
  danger: { spinner: colors.white, container: styles.danger, label: styles.dangerLabel },
} as const;
