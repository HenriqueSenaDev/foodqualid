import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { UnderConstruction } from '@/components/under-construction';
import { colors } from '@/constants/colors';
import { listEmployees } from '@/lib/employees';
import { ApiError } from '@/lib/http-client';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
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
        {role === 'OWNER' ? (
          <View style={styles.roleContainer}>
            <View style={styles.employeeAction}>
              <Text style={styles.sectionTitle}>FUNCIONÁRIOS</Text>
              <Button
                label="Equipe"
                onPress={() => router.push('/employees')}
                icon={<MaterialCommunityIcons name="account-group-outline" size={18} color={colors.brandDeep} />}
              />
            </View>
            <View style={styles.buttonsRow}>
              {resolvedCompanyId ? (
                <Button
                  label="Checklists"
                  onPress={() => router.push({
                    pathname: `/companies/${resolvedCompanyId}/checklists` as any,
                    params: { ...(resolvedCompanyName ? { companyName: resolvedCompanyName } : {}) },
                  } as any)}
                  icon={<MaterialCommunityIcons name="checkbox-marked-outline" size={18} color={colors.brandDeep} />}
                />
              ) : companyError ? (
                <Text style={styles.errorText}>{companyError}</Text>
              ) : (
                <ActivityIndicator color={colors.brandDeep} />
              )}
              <Button
                label="Treinamentos"
                onPress={() =>
                  resolvedCompanyId
                    ? router.push({
                        pathname: `/companies/${resolvedCompanyId}/trainings` as any,
                        params: {
                          role: 'OWNER',
                          ...(resolvedCompanyName ? { companyName: resolvedCompanyName } : {}),
                        },
                      } as any)
                    : router.push('/owner-trainings' as never)
                }
                icon={<MaterialCommunityIcons name="school-outline" size={18} color={colors.brandDeep} />}
              />
            </View>
          </View>
        ) : null}
        {role === 'EMPLOYEE' ? (
          <View style={styles.roleContainer}>
            <View style={styles.employeeAction}>
              <Text style={styles.sectionTitle}>TREINAMENTOS</Text>
              <Button
                label="Treinamentos"
                onPress={() =>
                  companyId
                    ? router.push({
                        pathname: `/companies/${companyId}/trainings` as any,
                        params: {
                          role: 'EMPLOYEE',
                          ...(companyName ? { companyName } : {}),
                        },
                      } as any)
                    : router.push('/employee-trainings' as never)
                }
                icon={<MaterialCommunityIcons name="school-outline" size={18} color={colors.brandDeep} />}
              />
            </View>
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
    justifyContent: 'flex-start',
    paddingTop: 16,
  },
  roleContainer: {
    width: '100%',
    alignItems: 'center',
  },
  buttonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    paddingTop: 12,
    paddingHorizontal: 20,
    width: '100%',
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
  errorText: { color: colors.danger, flexShrink: 1, textAlign: 'right' },
});
