import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { AppHeader } from '@/components/app-header';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { UnderConstruction } from '@/components/under-construction';
import { colors } from '@/constants/colors';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { role, id: companyId, companyName } = useLocalSearchParams<{
    role?: string;
    id?: string;
    companyName?: string;
  }>();
  const isEmployee = role === 'EMPLOYEE';

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <View style={[styles.body, { paddingBottom: insets.bottom }]}>
        {role === 'OWNER' ? (
          <View style={styles.employeeAction}>
            <Text style={styles.sectionTitle}>FUNCIONÁRIOS</Text>
            <Button
              label="Equipe"
              onPress={() => router.push('/employees')}
              icon={<MaterialCommunityIcons name="account-group-outline" size={18} color={colors.brandDeep} />}
            />
          </View>
        ) : null}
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
    justifyContent: 'center',
  },
  employeeAction: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    width: '100%',
  },
  sectionTitle: { color: colors.brandDeep, fontSize: 14, fontWeight: '500' },
});
