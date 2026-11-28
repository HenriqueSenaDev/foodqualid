import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { OwnerDashboardScreen } from '@/components/dashboard/owner-dashboard';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { UnderConstruction } from '@/components/under-construction';
import { colors } from '@/constants/colors';

export default function HomeScreen() {
  const { role, id: companyId, companyName } = useLocalSearchParams<{
    role?: string;
    id?: string;
    companyName?: string;
  }>();

  if (role === 'OWNER') {
    return <OwnerDashboardScreen companyId={companyId} companyName={companyName} />;
  }

  return <EmployeeHome isEmployee={role === 'EMPLOYEE'} companyId={companyId} companyName={companyName} />;
}

function EmployeeHome({
  isEmployee,
  companyId,
  companyName,
}: {
  isEmployee: boolean;
  companyId?: string;
  companyName?: string;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <View style={[styles.body, { paddingBottom: insets.bottom }]}>
        <UnderConstruction />
      </View>
      {isEmployee ? (
        <EmployeeBottomNav activeTab="home" companyId={companyId} companyName={companyName} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  body: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 16,
  },
});
