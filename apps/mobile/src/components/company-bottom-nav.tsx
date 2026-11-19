import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

export type CompanyTab = 'checklists' | 'trainings' | 'home' | 'reports' | 'calendar';
export const COMPANY_BOTTOM_NAV_HEIGHT = 64;

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type TabConfig = {
  key: CompanyTab;
  label: string;
  icon: IconName;
  activeIcon: IconName;
};

const TABS: TabConfig[] = [
  {
    key: 'checklists',
    label: 'Checklists',
    icon: 'checkbox-marked-outline',
    activeIcon: 'checkbox-marked',
  },
  { key: 'trainings', label: 'Treinamentos', icon: 'school-outline', activeIcon: 'school' },
  { key: 'home', label: 'Início', icon: 'home-outline', activeIcon: 'home' },
  {
    key: 'reports',
    label: 'Relatórios',
    icon: 'file-document-outline',
    activeIcon: 'file-document',
  },
  { key: 'calendar', label: 'Agenda', icon: 'calendar-month-outline', activeIcon: 'calendar-month' },
];

export type CompanyBottomNavProps = {
  activeTab?: CompanyTab | null;
  onTabPress?: (tab: CompanyTab) => void;
  companyId?: string;
  companyName?: string;
  companyAddress?: string | null;
};

export function CompanyBottomNav({
  activeTab,
  onTabPress,
  companyId,
  companyName,
  companyAddress,
}: CompanyBottomNavProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleTabPress = (tab: CompanyTab) => {
    if (onTabPress) {
      onTabPress(tab);
      return;
    }

    if (!companyId || tab === activeTab) return;

    const baseParams: Record<string, string> = {
      ...(companyName ? { companyName } : {}),
      ...(companyAddress ? { companyAddress, address: companyAddress } : {}),
    };

    switch (tab) {
      case 'home':
        router.replace({
          pathname: '/company-home',
          params: {
            id: companyId,
            name: companyName ?? '',
            ...(companyAddress ? { address: companyAddress } : {}),
          },
        });
        break;
      case 'checklists':
        router.replace({
          pathname: `/companies/${companyId}/checklist-categories` as any,
          params: baseParams,
        } as any);
        break;
      case 'trainings':
        router.replace({
          pathname: `/companies/${companyId}/trainings` as any,
          params: baseParams,
        } as any);
        break;
      case 'reports':
        router.replace({
          pathname: `/companies/${companyId}/monthly-reports` as any,
          params: baseParams,
        } as any);
        break;
      default:
        break;
    }
  };

  return (
    <View style={styles.safeArea}>
      <View accessibilityRole="tablist" style={styles.container}>
        {TABS.map((tab) => {
          const selected = Boolean(activeTab && tab.key === activeTab);

          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected }}
              hitSlop={8}
              onPress={() => handleTabPress(tab.key)}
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
