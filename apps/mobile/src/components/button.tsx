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

export type ButtonVariant = 'primary' | 'outline' | 'dark' | 'neutral' | 'outline-dark' | 'danger';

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
  const isBlocked = disabled || loading;
  const isPrimary = variant === 'primary';

  const getVariantStyle = () => {
    switch (variant) {
      case 'dark':
        return styles.dark;
      case 'danger':
        return styles.danger;
      case 'neutral':
        return styles;
      case 'outline-dark':
        return styles.outlineDark;
      case 'outline':
        return styles.outline;
      case 'primary':
      default:
        return styles.primary;
    }
  };

  const getLabelStyle = () => {
    switch (variant) {
      case 'dark':
        return styles.darkLabel;
      case 'danger':
        return styles.dangerLabel;
      case 'outline-dark':
        return styles.outlineDarkLabel;
      case 'outline':
        return styles.outlineLabel;
      case 'primary':
      default:
        return styles.primaryLabel;
    }
  };

  const getSpinnerColor = () => {
    switch (variant) {
      case 'dark':
      case 'danger':
        return colors.white;
      case 'outline-dark':
        return colors.brandDeep;
      case 'outline':
        return colors.brandLime;
      case 'primary':
      default:
        return colors.brandDeep;
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: isBlocked }}
      accessibilityLabel={label}
      disabled={isBlocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        getVariantStyle(),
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
    borderRadius: 7,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 18,
    paddingVertical: 11,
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
  dark: {
    backgroundColor: colors.brandDeep,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  outlineDark: {
    backgroundColor: 'transparent',
    borderColor: colors.brandDeep,
    borderWidth: 1,
  },
  danger: { 
    backgroundColor: colors.danger 
  },
  dangerLabel: { 
    color: colors.white 
  },
  pressed: {
    opacity: 0.85,
  },
  blocked: {
    opacity: 0.6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  primaryLabel: {
    color: colors.textDark,
  },
  outlineLabel: {
    color: colors.brandLime,
  },
  dangerLabel: {
    color: colors.white,
  },
  darkLabel: {
    color: colors.white,
  },
  outlineDarkLabel: {
    color: colors.brandDeep,
  },
});
