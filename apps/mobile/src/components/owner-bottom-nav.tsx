import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

export type OwnerTab = 'home' | 'trainings' | 'reports' | 'employees';

export type OwnerBottomNavProps = {
  activeTab?: OwnerTab | null;
  companyId?: string;
  companyName?: string;
  onPressHome?: () => void;
  onPressTrainings?: () => void;
  onPressReports?: () => void;
};

export function OwnerBottomNav({
  activeTab = 'trainings',
  companyId,
  companyName,
  onPressHome,
  onPressTrainings,
  onPressReports,
}: OwnerBottomNavProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleHome = () => {
    if (onPressHome) {
      onPressHome();
      return;
    }
    router.replace({
      pathname: '/home',
      params: {
        role: 'OWNER',
        ...(companyId ? { id: companyId } : {}),
        ...(companyName ? { companyName } : {}),
      },
    });
  };

  const handleTrainings = () => {
    if (onPressTrainings) {
      onPressTrainings();
      return;
    }
    if (activeTab === 'trainings') return;
    if (companyId) {
      router.replace({
        pathname: `/companies/${companyId}/trainings` as any,
        params: {
          role: 'OWNER',
          ...(companyName ? { companyName } : {}),
        },
      } as any);
    }
  };

  const handleReports = () => {
    if (onPressReports) {
      onPressReports();
      return;
    }
    if (activeTab === 'reports') return;
    if (companyId) {
      router.replace({
        pathname: `/companies/${companyId}/monthly-reports` as any,
        params: {
          role: 'OWNER',
          ...(companyName ? { companyName } : {}),
        },
      } as any);
    }
  };

  const isHomeSelected = activeTab === 'home';
  const isTrainingsSelected = activeTab === 'trainings';
  const isReportsSelected = activeTab === 'reports';

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.navigation,
        { paddingBottom: Math.max(insets.bottom, 10) },
      ]}
    >
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel="Início"
        accessibilityState={{ selected: isHomeSelected }}
        style={styles.navItem}
        hitSlop={8}
        onPress={handleHome}
      >
        <View style={[styles.tabHighlight, isHomeSelected && styles.selectedTab]}>
          <MaterialCommunityIcons
            name={isHomeSelected ? 'home' : 'home-outline'}
            size={24}
            color={colors.brandDeep}
          />
        </View>
        <Text style={styles.navLabel}>Início</Text>
      </Pressable>

      <Pressable
        accessibilityRole="tab"
        accessibilityLabel="Treinamentos"
        accessibilityState={{ selected: isTrainingsSelected }}
        style={styles.navItem}
        hitSlop={8}
        onPress={handleTrainings}
      >
        <View style={[styles.tabHighlight, isTrainingsSelected && styles.selectedTab]}>
          <MaterialCommunityIcons
            name={isTrainingsSelected ? 'school' : 'school-outline'}
            size={24}
            color={colors.brandDeep}
          />
        </View>
        <Text style={styles.navLabel}>Treinamentos</Text>
      </Pressable>

      <Pressable
        accessibilityRole="tab"
        accessibilityLabel="Relatórios"
        accessibilityState={{ selected: isReportsSelected }}
        style={styles.navItem}
        hitSlop={8}
        onPress={handleReports}
      >
        <View style={[styles.tabHighlight, isReportsSelected && styles.selectedTab]}>
          <MaterialCommunityIcons
            name={isReportsSelected ? 'file-document' : 'file-document-outline'}
            size={24}
            color={colors.brandDeep}
          />
        </View>
        <Text style={styles.navLabel}>Relatórios</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  navigation: {
    backgroundColor: colors.white,
    borderTopColor: '#E8E8E8',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    minHeight: 56,
    paddingTop: 8,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 64,
  },
  tabHighlight: {
    alignItems: 'center',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  selectedTab: {
    backgroundColor: colors.brandLime,
  },
  navLabel: {
    color: colors.brandDeep,
    fontSize: 11,
    marginTop: 2,
  },
});