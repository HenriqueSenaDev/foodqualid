import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

export type CompanyHeaderProps = {
  name: string;
  address?: string | null;
  onBack?: () => void;
  onEdit?: () => void;
  onArchive?: () => void;
};

export function CompanyHeader({ name, address, onBack, onEdit, onArchive }: CompanyHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.contentRow}>
        {onBack ? (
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
          <Text style={styles.companyName} numberOfLines={1}>
            {name}
          </Text>
          {address ? (
            <Text style={styles.address} numberOfLines={1}>
              {address}
            </Text>
          ) : null}
        </View>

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
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  companyName: {
    color: colors.brandDeep,
    fontSize: 20,
    fontWeight: '700',
  },
  address: {
    color: colors.textDarkMuted,
    fontSize: 13,
    marginTop: 2,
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
  pressed: {
    backgroundColor: 'rgba(18, 59, 53, 0.08)',
    opacity: 0.7,
  },
});
