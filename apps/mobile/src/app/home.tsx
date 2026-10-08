import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { Button } from '@/components/button';
import { UnderConstruction } from '@/components/under-construction';
import { colors } from '@/constants/colors';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { role } = useLocalSearchParams<{ role?: string }>();

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          <Logo size={24} />
        </View>
      </View>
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
