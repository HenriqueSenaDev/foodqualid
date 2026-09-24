import { Image, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import iconPng from '../../assets/images/brand/icon.png';

type LogoProps = {
  size?: number;
  color?: string;
};

export function Logo({ size = 24, color = colors.white }: LogoProps) {
  const glyphSize = size * 1.35;

  return (
    <View style={styles.container}>
      <Image
        source={iconPng}
        style={{ width: glyphSize, height: glyphSize }}
        resizeMode="contain"
      />
      <Text style={[styles.wordmark, { fontSize: size, color }]}>FoodQualid</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  wordmark: {
    fontWeight: '700',
    letterSpacing: -0.2,
  },
});
