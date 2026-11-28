import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

export type OwnerTab = 'home' | 'employees' | 'checklists' | 'trainings' | 'reports';
type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const TABS: { key: OwnerTab; label: string; icon: IconName; activeIcon: IconName }[] = [
  { key: 'employees', label: 'Equipe', icon: 'account-group-outline', activeIcon: 'account-group' },
  { key: 'trainings', label: 'Treinamentos', icon: 'school-outline', activeIcon: 'school' },
  { key: 'home', label: 'Início', icon: 'home-outline', activeIcon: 'home' },
  { key: 'reports', label: 'Relatórios', icon: 'file-document-outline', activeIcon: 'file-document' },
  { key: 'checklists', label: 'Checklists', icon: 'clock-outline', activeIcon: 'clock' },
];

export type OwnerBottomNavProps = {
  activeTab?: OwnerTab | null;
  companyId?: string;
  companyName?: string;
  onPressHome?: () => void;
  onPressTrainings?: () => void;
  onPressReports?: () => void;
};

export function OwnerBottomNav({ activeTab = 'trainings', companyId, companyName, onPressHome, onPressTrainings, onPressReports }: OwnerBottomNavProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleTabPress = (tab: OwnerTab) => {
    if (tab === activeTab) return;
    if (tab === 'home' && onPressHome) return onPressHome();
    if (tab === 'trainings' && onPressTrainings) return onPressTrainings();
    if (tab === 'reports' && onPressReports) return onPressReports();
    if (tab === 'home') {
      router.replace({ pathname: '/home', params: { role: 'OWNER', ...(companyId ? { id: companyId } : {}), ...(companyName ? { companyName } : {}) } });
    } else if (tab === 'employees') {
      router.replace({ pathname: '/employees', params: { ...(companyName ? { companyName } : {}) } });
    } else if (tab === 'trainings' && !companyId) {
      router.replace('/owner-trainings');
    } else if (companyId) {
      router.replace({
        pathname: `/companies/${companyId}/${tab === 'reports' ? 'monthly-reports' : tab}` as any,
        params: { role: 'OWNER', ...(companyName ? { companyName } : {}) },
      } as any);
    }
  };

  return (
    <View style={styles.safeArea}>
      <View accessibilityRole="tablist" style={styles.container}>
        {TABS.map((tab) => {
          const selected = tab.key === activeTab;
          return (
            <Pressable key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label}
              accessibilityState={{ selected }} hitSlop={8} onPress={() => handleTabPress(tab.key)}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
              <View style={[styles.highlight, selected && styles.highlightActive]}>
                <MaterialCommunityIcons name={selected ? tab.activeIcon : tab.icon} size={24} color={colors.brandDeep} />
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
  container: { alignItems: 'center', backgroundColor: colors.white, borderTopColor: '#E8E8E8', borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-around', minHeight: 64, paddingVertical: 12 },
  tab: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  highlight: { alignItems: 'center', borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  highlightActive: { backgroundColor: colors.brandLime },
  pressed: { opacity: 0.6 },
});
