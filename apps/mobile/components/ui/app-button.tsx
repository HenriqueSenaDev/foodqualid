import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';

import { colors } from '@/constants/colors';

import { Spinner } from './spinner';

type AppButtonVariant = 'primary' | 'outline';

type AppButtonProps = {
  label: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
}: AppButtonProps) {
  const isPrimary = variant === 'primary';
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
        isPrimary ? styles.primary : styles.outline,
        pressed && styles.pressed,
        isBlocked && styles.blocked,
        style,
      ]}
    >
      {loading ? (
        <Spinner color={isPrimary ? colors.brandDeep : colors.brandLime} />
      ) : (
        <>
          {icon}
          <Text style={[styles.label, isPrimary ? styles.primaryLabel : styles.outlineLabel]}>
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
    minHeight: 44,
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
    color: colors.brandDeep,
  },
  outlineLabel: {
    color: colors.brandLime,
  },
});
