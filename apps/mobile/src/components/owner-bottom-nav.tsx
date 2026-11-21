import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COMPANY_BOTTOM_NAV_HEIGHT } from '@/components/company-bottom-nav';
import { colors } from '@/constants/colors';

export type OwnerTab = 'home' | 'trainings' | 'reports' | 'employees';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type OwnerTabConfig = {
  key: Exclude<OwnerTab, 'employees'>;
  label: string;
  icon: IconName;
  activeIcon: IconName;
};

const TABS: OwnerTabConfig[] = [
  { key: 'trainings', label: 'Treinamentos', icon: 'school-outline', activeIcon: 'school' },
  { key: 'home', label: 'Início', icon: 'home-outline', activeIcon: 'home' },
  {
    key: 'reports',
    label: 'Relatórios',
    icon: 'file-document-outline',
    activeIcon: 'file-document',
  },
];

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

  const ownerParams = {
    role: 'OWNER',
    ...(companyName ? { companyName } : {}),
  };

  const handleHome = () => {
    if (onPressHome) {
      onPressHome();
      return;
    }
    router.replace({
      pathname: '/home',
      params: {
        ...ownerParams,
        ...(companyId ? { id: companyId } : {}),
      },
    });
  };

  const handleTrainings = () => {
    if (onPressTrainings) {
      onPressTrainings();
      return;
    }
    if (activeTab === 'trainings' || !companyId) return;
    router.replace({
      pathname: `/companies/${companyId}/trainings` as any,
      params: ownerParams,
    } as any);
  };

  const handleReports = () => {
    if (onPressReports) {
      onPressReports();
      return;
    }
    if (activeTab === 'reports' || !companyId) return;
    router.replace({
      pathname: `/companies/${companyId}/monthly-reports` as any,
      params: ownerParams,
    } as any);
  };

  const handlers: Record<OwnerTabConfig['key'], () => void> = {
    trainings: handleTrainings,
    home: handleHome,
    reports: handleReports,
  };

  return (
    <View style={styles.safeArea}>
      <View accessibilityRole="tablist" style={styles.container}>
        {TABS.map((tab) => {
          const selected = tab.key === activeTab;

          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected }}
              hitSlop={8}
              onPress={handlers[tab.key]}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            >
              <View style={[styles.highlight, selected && styles.highlightActive]}>
                <MaterialCommunityIcons
                  name={selected ? tab.activeIcon : tab.icon}
                  size={24}
                  color={selected ? colors.brandDeep : colors.textDarkMuted}
                />
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={{ height: insets.bottom }} />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.white,
  },
  container: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderTopColor: '#E8E8E8',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    minHeight: COMPANY_BOTTOM_NAV_HEIGHT,
    paddingVertical: 12,
  },
  tab: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  highlight: {
    alignItems: 'center',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  highlightActive: {
    backgroundColor: colors.brandLime,
  },
  pressed: {
    opacity: 0.6,
  },
});