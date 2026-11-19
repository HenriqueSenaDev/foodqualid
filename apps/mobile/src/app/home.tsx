import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { AppHeader } from '@/components/app-header';
import { UnderConstruction } from '@/components/under-construction';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import { listEmployees } from '@/lib/employees';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { role } = useLocalSearchParams<{ role?: string }>();
  const [company, setCompany] = useState<{ id: string; name: string } | null>(null);
  const [companyError, setCompanyError] = useState<string | null>(null);

  useEffect(() => {
    if (role !== 'OWNER') return;
    let active = true;
    listEmployees()
      .then(({ company: ownerCompany }) => {
        if (active) setCompany(ownerCompany);
      })
      .catch((error: unknown) => {
        if (active) {
          setCompanyError(
            error instanceof ApiError
              ? error.message
              : 'Não foi possível carregar a empresa.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [role]);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <View style={[styles.body, { paddingBottom: insets.bottom }]}>
        {role === 'OWNER' ? (
          <View style={styles.ownerActions}>
            <View style={styles.actionRow}>
              <Text style={styles.sectionTitle}>FUNCIONÁRIOS</Text>
              <Button
                label="Equipe"
                onPress={() => router.push('/employees')}
                icon={<MaterialCommunityIcons name="account-group-outline" size={18} color={colors.brandDeep} />}
              />
            </View>
            <View style={styles.actionRow}>
              <Text style={styles.sectionTitle}>CHECKLISTS</Text>
              {company ? (
                <Button
                  label="Ver checklists"
                  onPress={() => router.push({
                    pathname: `/companies/${company.id}/checklists` as any,
                    params: { companyName: company.name },
                  } as any)}
                  icon={<MaterialCommunityIcons name="checkbox-marked-outline" size={18} color={colors.brandDeep} />}
                />
              ) : companyError ? (
                <Text style={styles.errorText}>{companyError}</Text>
              ) : (
                <ActivityIndicator color={colors.brandDeep} />
              )}
            </View>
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
  body: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  ownerActions: {
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 20,
    width: '100%',
  },
  actionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionTitle: { color: colors.brandDeep, fontSize: 14, fontWeight: '500' },
  errorText: { color: colors.danger, flexShrink: 1, textAlign: 'right' },
});
