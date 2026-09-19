import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

export function UnderConstruction() {
  return (
    <View style={styles.container}>
      <MaterialCommunityIcons name="hammer-wrench" size={48} color={colors.brandDeep} />
      <Text style={styles.title}>Em construção</Text>
      <Text style={styles.description}>Esta área ainda está sendo preparada.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 30,
  },
  title: {
    color: colors.textDark,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 8,
  },
  description: {
    color: colors.textDarkMuted,
    fontSize: 13,
    textAlign: 'center',
  },
});
