import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { UnderConstruction } from '@/components/under-construction';
import { colors } from '@/constants/colors';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          <Logo size={24} />
        </View>
      </View>
      <View style={[styles.body, { paddingBottom: insets.bottom }]}>
        <UnderConstruction />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  header: {
    backgroundColor: colors.brandDeep,
  },
  headerContent: {
    height: 70,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  body: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
});
