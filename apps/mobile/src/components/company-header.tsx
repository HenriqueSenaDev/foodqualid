import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

type CompanyHeaderProps = {
  name: string;
  address?: string | null;
  onBack: () => void;
  onEdit?: () => void;
  onArchive?: () => void;
};

export function CompanyHeader({ name, address, onBack, onEdit, onArchive }: CompanyHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <View style={styles.headerContent}>
        <View style={styles.titleRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            hitSlop={12}
            onPress={onBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.white} />
          </Pressable>
          <View style={styles.titleContainer}>
            <Text style={styles.name} numberOfLines={1}>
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
              <MaterialCommunityIcons name="square-edit-outline" size={24} color={colors.white} />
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
              <MaterialCommunityIcons name="archive-outline" size={24} color={colors.danger} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.brandDeep,
  },
  headerContent: {
    justifyContent: 'center',
    minHeight: 70,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: 20,
    justifyContent: 'center',
    padding: 6,
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: 20,
    justifyContent: 'center',
    padding: 6,
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  name: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '600',
  },
  address: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  pressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    opacity: 0.7,
  },
});
