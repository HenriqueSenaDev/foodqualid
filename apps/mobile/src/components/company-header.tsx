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
            style={({ pressed }) => pressed && styles.pressed}
          >
            <MaterialCommunityIcons name="arrow-left" size={26} color={colors.white} />
          </Pressable>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          {onEdit ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Editar empresa"
              hitSlop={12}
              onPress={onEdit}
              style={({ pressed }) => pressed && styles.pressed}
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
              style={({ pressed }) => pressed && styles.pressed}
            >
              <MaterialCommunityIcons name="archive-outline" size={24} color={colors.danger} />
            </Pressable>
          ) : null}
        </View>
        {address ? (
          <Text style={styles.address} numberOfLines={1}>
            {address}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.brandDeep,
  },
  headerContent: {
    paddingBottom: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  name: {
    color: colors.white,
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
  },
  address: {
    color: colors.textMuted,
    fontSize: 12,
    marginLeft: 38,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.6,
  },
});
