import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { OwnerBottomNav } from '@/components/owner-bottom-nav';
import { UnderConstruction } from '@/components/under-construction';
import { colors } from '@/constants/colors';
import { listEmployees } from '@/lib/employees';
import { ApiError } from '@/lib/http-client';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { role, id: companyId, companyName } = useLocalSearchParams<{
    role?: string;
    id?: string;
    companyName?: string;
  }>();
  const isEmployee = role === 'EMPLOYEE';
  const [company, setCompany] = useState<{ id: string; name: string } | null>(null);
  const [companyError, setCompanyError] = useState<string | null>(null);

  useEffect(() => {
    if (role !== 'OWNER' || companyId) return;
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
  }, [role, companyId]);

  const resolvedCompanyId = companyId || company?.id;
  const resolvedCompanyName = companyName || company?.name;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <View style={[styles.body, { paddingBottom: insets.bottom }]}>
        {companyError ? <Text style={styles.errorText}>{companyError}</Text> : null}
        <UnderConstruction />
      </View>
      {isEmployee ? (
        <EmployeeBottomNav activeTab="home" companyId={companyId} companyName={companyName} />
      ) : role === 'OWNER' ? (
        <OwnerBottomNav activeTab="home" companyId={resolvedCompanyId} companyName={resolvedCompanyName} />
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
  errorText: { color: colors.danger, flexShrink: 1, textAlign: 'right' },
});
