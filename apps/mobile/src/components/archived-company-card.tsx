import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { formatShortDate } from '@/lib/format-date';

import { Spinner } from './spinner';

type ArchivedCompanyCardProps = {
  name: string;
  address: string | null;
  archivedAt: string;
  reactivating: boolean;
  onReactivate: () => void;
};

export function ArchivedCompanyCard({
  name,
  address,
  archivedAt,
  reactivating,
  onReactivate,
}: ArchivedCompanyCardProps) {
  const archivedLabel = `Arquivada em: ${formatShortDate(archivedAt)}`;

  return (
    <View style={styles.card}>
      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.details}>
          {address ? `${address} · ${archivedLabel}` : archivedLabel}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Reativar ${name}`}
        accessibilityState={{ busy: reactivating, disabled: reactivating }}
        disabled={reactivating}
        hitSlop={8}
        onPress={onReactivate}
        style={styles.action}
      >
        {reactivating ? (
          <Spinner color={colors.brandDeep} />
        ) : (
          <MaterialCommunityIcons name="tray-arrow-up" size={24} color={colors.brandDeep} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 12,
    marginHorizontal: 20,
    padding: 16,
  },
  info: {
    flex: 1,
  },
  name: {
    color: colors.textDark,
    fontSize: 16,
    fontWeight: '700',
  },
  details: {
    color: colors.textDarkMuted,
    fontSize: 13,
    marginTop: 4,
  },
  action: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    marginVertical: -12,
    width: 44,
  },
});
