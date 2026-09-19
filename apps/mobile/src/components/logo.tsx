import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

type LogoProps = {
  size?: number;
  color?: string;
};

export function Logo({ size = 24, color = colors.white }: LogoProps) {
  const glyphSize = size * 1.35;

  return (
    <View style={styles.container}>
      <View style={[styles.glyph, { width: glyphSize, height: glyphSize }]}>
        <MaterialCommunityIcons
          name="silverware-fork"
          size={glyphSize * 0.66}
          color={color}
          style={styles.fork}
        />
        <MaterialCommunityIcons
          name="check"
          size={glyphSize * 0.9}
          color={color}
          style={styles.check}
        />
      </View>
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
  glyph: {
    justifyContent: 'center',
  },
  fork: {
    left: 0,
    position: 'absolute',
    top: 0,
  },
  check: {
    bottom: 0,
    position: 'absolute',
    right: 0,
  },
  wordmark: {
    fontWeight: '700',
    letterSpacing: -0.2,
  },
});
