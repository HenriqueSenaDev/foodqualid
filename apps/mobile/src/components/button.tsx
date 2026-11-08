import { Children, cloneElement, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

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

type ButtonGroupProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function ButtonGroup({ children, style }: ButtonGroupProps) {
  return (
    <View style={[styles.group, style]}>
      {Children.map(children, (child) =>
        isValidElement<ButtonProps>(child)
          ? cloneElement(child as ReactElement<ButtonProps>, {
              style: [styles.groupButton, child.props.style],
            })
          : child,
      )}
    </View>
  );
}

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
  const getVariantStyle = () => {
    switch (variant) {
      case 'dark':
        return styles.dark;
      case 'danger':
        return styles.danger;
      case 'neutral':
        return styles.neutral;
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
      case 'neutral':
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
      <View collapsable={false} style={[styles.content, loading && styles.hiddenContent]}>
        {icon}
        <Text style={[styles.label, getLabelStyle()]}>{label}</Text>
      </View>
      <View
        collapsable={false}
        pointerEvents="none"
        style={[styles.spinner, !loading && styles.hiddenSpinner]}
        accessibilityElementsHidden={!loading}
        importantForAccessibility={loading ? 'yes' : 'no-hide-descendants'}
      >
        <Spinner color={getSpinnerColor()} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    alignItems: 'stretch',
    alignSelf: 'stretch',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  groupButton: {
    flexBasis: 'auto',
    flexGrow: 1,
    flexShrink: 0,
  },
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
  content: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  hiddenContent: { opacity: 0 },
  spinner: { position: 'absolute' },
  hiddenSpinner: { opacity: 0 },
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
