import { useRouter } from 'expo-router';
import { Image, ImageSourcePropType, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';

import agendaIcon from '../../assets/images/nav/tab-agenda.png';
import homeIcon from '../../assets/images/nav/tab-home.png';
import reportsIcon from '../../assets/images/nav/tab-reports.png';
import teamIcon from '../../assets/images/nav/tab-team.png';
import trainingsIcon from '../../assets/images/nav/tab-trainings.png';

export type OwnerTab = 'home' | 'employees' | 'checklists' | 'trainings' | 'reports';
const TABS: { key: OwnerTab; label: string; icon: ImageSourcePropType }[] = [
  { key: 'employees', label: 'Equipe', icon: teamIcon },
  { key: 'trainings', label: 'Treinamentos', icon: trainingsIcon },
  { key: 'home', label: 'Início', icon: homeIcon },
  { key: 'reports', label: 'Relatórios', icon: reportsIcon },
  { key: 'checklists', label: 'Checklists', icon: agendaIcon },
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
                <Image source={tab.icon} resizeMode="contain" style={styles.icon} tintColor={colors.brandDeep} />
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
  icon: { height: 24, width: 24 },
  pressed: { opacity: 0.6 },
});
