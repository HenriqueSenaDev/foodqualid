import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

import { Logo } from './logo';

export function BrandHeader() {
  return (
    <View style={styles.container}>
      <Logo size={24} />
      <Text style={styles.tagline}>Qualidade alimentar, sem papel e sem ruído.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 8,
  },
  tagline: {
    color: colors.white,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
});
