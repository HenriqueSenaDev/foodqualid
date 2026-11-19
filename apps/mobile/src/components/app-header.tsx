import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

import { Logo } from './logo';
import { UserMenu } from './user-menu';

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const { role, id, companyName } = useLocalSearchParams<{
    role?: string;
    id?: string;
    companyName?: string;
  }>();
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
            accessibilityLabel={role === 'EMPLOYEE' || role === 'OWNER' ? 'Voltar ao início' : 'Voltar à lista de empresas'}
            onPress={() => router.replace(role === 'EMPLOYEE' || role === 'OWNER'
              ? { pathname: '/home', params: { role, ...(id ? { id } : {}), ...(companyName ? { companyName } : {}) } }
              : '/consultant-home')}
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
