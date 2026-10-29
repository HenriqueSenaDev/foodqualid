import { Pressable, StyleSheet, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

import { Logo } from './logo';
import { UserMenu } from './user-menu';

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const isConsultantScreen =
    pathname === '/consultant-home' ||
    pathname === '/create-company' ||
    pathname === '/company-home' ||
    pathname.startsWith('/companies/');

  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <View style={styles.headerContent}>
        {isConsultantScreen ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar à lista de empresas"
            onPress={() => router.replace('/consultant-home')}
          >
            <Logo size={24} />
          </Pressable>
        ) : (
          <Logo size={24} />
        )}
        <UserMenu />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.brandDeep,
    elevation: 20,
    overflow: 'visible',
    zIndex: 20,
  },
  headerContent: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 70,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
});
