import { ReactNode } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';

import { colors } from '@/constants/colors';

import { Spinner } from './spinner';

type ButtonVariant = 'primary' | 'outline' | 'neutral' | 'danger';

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
        styles[variant],
        pressed && styles.pressed,
        isBlocked && styles.blocked,
        style,
      ]}
    >
      {loading ? (
        <Spinner
          color={
            variant === 'danger'
              ? colors.white
              : isPrimary || variant === 'neutral'
                ? colors.brandDeep
                : colors.brandLime
          }
        />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.label,
              variant === 'danger'
                ? styles.dangerLabel
                : variant === 'neutral' || isPrimary
                  ? styles.primaryLabel
                  : styles.outlineLabel,
            ]}
          >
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
  neutral: {
    backgroundColor: 'transparent',
    borderColor: colors.brandDeep,
    borderWidth: 1,
  },
  danger: { backgroundColor: colors.danger },
  dangerLabel: { color: colors.white },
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
});
