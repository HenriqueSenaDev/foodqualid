import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/constants/colors';

type CompanyCardProps = {
  name: string;
  address: string | null;
  onPress?: () => void;
};

export function CompanyCard({ name, address, onPress }: CompanyCardProps) {
  const normalizedAddress = address?.trim();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${normalizedAddress || 'Endereço não informado'}`}
      android_ripple={{ color: '#E8E8E8' }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
        {name}
      </Text>
      <Text
        style={[styles.address, !normalizedAddress && styles.missingAddress]}
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        {normalizedAddress || 'Endereço não informado'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    marginHorizontal: 20,
    overflow: 'hidden',
    padding: 16,
  },
  cardPressed: {
    opacity: 0.7,
  },
  name: {
    color: colors.textDark,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  address: {
    color: colors.textDarkMuted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  missingAddress: {
    fontStyle: 'italic',
  },
});
