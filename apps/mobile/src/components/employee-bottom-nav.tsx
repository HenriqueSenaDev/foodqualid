import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

export type EmployeeTab = 'home' | 'stock' | 'labels' | 'trainings';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type TabConfig = {
  key: EmployeeTab;
  label: string;
  icon: IconName;
  activeIcon: IconName;
};

const TABS: TabConfig[] = [
  { key: 'home', label: 'Início', icon: 'home-outline', activeIcon: 'home-outline' },
  { key: 'stock', label: 'Estoque', icon: 'cube-outline', activeIcon: 'cube-outline' },
  { key: 'labels', label: 'Etiquetas', icon: 'tag-outline', activeIcon: 'tag-outline' },
  { key: 'trainings', label: 'Treinamentos', icon: 'school-outline', activeIcon: 'school-outline' },
];

export type EmployeeBottomNavProps = {
  activeTab?: EmployeeTab | null;
  companyId?: string;
  companyName?: string;
  onPressHome?: () => void;
  onPressLabels?: () => void;
  onPressTrainings?: () => void;
};

export function EmployeeBottomNav({ activeTab = 'home', companyId, companyName, onPressHome, onPressLabels, onPressTrainings }: EmployeeBottomNavProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleTabPress = (tab: EmployeeTab) => {
    const callback = tab === 'home' ? onPressHome : tab === 'labels' ? onPressLabels : tab === 'trainings' ? onPressTrainings : undefined;
    if (callback) {
      callback();
      return;
    }
    if (tab === activeTab) return;

    if (tab === 'home') {
      router.replace({
        pathname: '/home',
        params: {
          role: 'EMPLOYEE',
          ...(companyId ? { id: companyId } : {}),
          ...(companyName ? { companyName } : {}),
        },
      });
      return;
    }

    if (!companyId) {
      if (tab === 'trainings') router.replace('/employee-trainings' as never);
      return;
    }

    const params = {
      role: 'EMPLOYEE',
      ...(companyName ? { companyName } : {}),
    };
    const pathname =
      tab === 'stock'
        ? `/companies/${companyId}/stock`
        : tab === 'labels'
          ? `/companies/${companyId}/checklist-categories`
          : `/companies/${companyId}/trainings`;

    router.replace({ pathname: pathname as any, params } as any);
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
              onPress={() => handleTabPress(tab.key)}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            >
              <View style={[styles.highlight, selected && styles.highlightActive]}>
                <MaterialCommunityIcons
                  name={selected ? tab.activeIcon : tab.icon}
                  size={24}
                  color={colors.brandDeep}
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
  safeArea: { backgroundColor: colors.white },
  container: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderTopColor: '#E8E8E8',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    minHeight: 64,
    paddingVertical: 12,
  },
  tab: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  highlight: {
    alignItems: 'center',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  highlightActive: { backgroundColor: colors.brandLime },
  pressed: { opacity: 0.6 },
});
