import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

type CompanyCardProps = {
  name: string;
  address: string | null;
};

export function CompanyCard({ name, address }: CompanyCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.name}>{name}</Text>
      {address ? <Text style={styles.address}>{address}</Text> : null}
    </View>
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
    padding: 16,
  },
  name: {
    color: colors.textDark,
    fontSize: 16,
    fontWeight: '700',
  },
  address: {
    color: colors.textDarkMuted,
    fontSize: 13,
    marginTop: 4,
  },
});
