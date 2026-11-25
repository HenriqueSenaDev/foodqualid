import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ComponentProps, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COMPANY_BOTTOM_NAV_HEIGHT } from '@/components/company-bottom-nav';
import { colors } from '@/constants/colors';

const AUTO_DISMISS_DELAY = 4000;
const BOTTOM_GAP = 20;

type ToastProps = {
  message: string;
  visible: boolean;
  onDismiss: () => void;
  aboveBottomNavigation?: boolean;
  icon?: ComponentProps<typeof MaterialCommunityIcons>['name'];
  inline?: boolean;
};

export function Toast({
  message,
  visible,
  onDismiss,
  aboveBottomNavigation = false,
  icon = 'checkbox-marked-outline',
  inline = false,
}: ToastProps) {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!visible) {
      return;
    }

    const timeout = setTimeout(onDismiss, AUTO_DISMISS_DELAY);
    return () => clearTimeout(timeout);
  }, [visible, onDismiss]);

  if (!visible) {
    return null;
  }

  if (inline) {
    return (
      <View accessibilityLiveRegion="polite" style={[styles.container, styles.inline]}>
        <MaterialCommunityIcons name={icon} size={20} color={colors.toastText} />
        <Text style={styles.message}>{message}</Text>
      </View>
    );
  }

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        {
          bottom:
            insets.bottom +
            BOTTOM_GAP +
            (aboveBottomNavigation ? COMPANY_BOTTOM_NAV_HEIGHT : 0),
        },
      ]}
    >
      <MaterialCommunityIcons name={icon} size={20} color={colors.toastText} />
      <Text style={styles.message}>{message}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fechar aviso"
        hitSlop={12}
        onPress={onDismiss}
        style={styles.close}
      >
        <MaterialCommunityIcons name="close" size={20} color={colors.toastText} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: colors.toastBg,
    borderRadius: 8,
    flexDirection: 'row',
    gap: 12,
    left: 20,
    minHeight: 45,
    paddingHorizontal: 14,
    paddingVertical: 12,
    position: 'absolute',
    right: 20,
  },
  inline: {
    left: 0,
    position: 'relative',
    right: 0,
  },
  message: {
    color: colors.toastText,
    flex: 1,
    fontSize: 13,
  },
  close: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    marginVertical: -12,
    width: 44,
  },
});