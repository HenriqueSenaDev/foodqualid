import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

export type SecondaryHeaderProps = {
  companyName?: string | null;
  title: string;
  subtitle?: string | null;
  onBack?: () => void;
  showBackButton?: boolean;
  actions?: ReactNode;
  onEdit?: () => void;
  onArchive?: () => void;
};

export function SecondaryHeader({
  companyName,
  title,
  subtitle,
  onBack,
  showBackButton,
  actions,
  onEdit,
  onArchive,
}: SecondaryHeaderProps) {
  const canGoBack = Boolean(onBack) && showBackButton !== false;

  return (
    <View style={styles.container}>
      <View style={styles.contentRow}>
        {canGoBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            hitSlop={12}
            onPress={onBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.brandDeep} />
          </Pressable>
        ) : null}

        <View style={styles.titleContainer}>
          {companyName ? (
            <Text style={styles.companyName}>
              {companyName.toUpperCase()}
            </Text>
          ) : null}
          <Text style={styles.title}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {actions ? <View style={styles.actionsGroup}>{actions}</View> : null}

        {onEdit ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Editar empresa"
            hitSlop={12}
            onPress={onEdit}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons
              name="square-edit-outline"
              size={24}
              color={colors.brandDeep}
            />
          </Pressable>
        ) : null}

        {onArchive ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Arquivar empresa"
            hitSlop={12}
            onPress={onArchive}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons
              name="archive-outline"
              size={24}
              color={colors.danger}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderBottomColor: '#E2E8E7',
    borderBottomWidth: 1,
    justifyContent: 'center',
    minHeight: 64,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  contentRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: 20,
    justifyContent: 'center',
    marginLeft: -6,
    padding: 6,
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: 20,
    justifyContent: 'center',
    padding: 6,
  },
  actionsGroup: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  companyName: {
    color: colors.brandDeep,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 2,
    flexWrap: 'wrap',
  },
  title: {
    color: colors.brandDeep,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 29,
    flexShrink: 1,
    flexWrap: 'wrap',
  },
  subtitle: {
    color: colors.textDarkMuted,
    fontSize: 13,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  pressed: {
    backgroundColor: 'rgba(18, 59, 53, 0.08)',
    opacity: 0.7,
  },
});
